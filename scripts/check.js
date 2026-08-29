'use strict';
// 静态校验 + 计算引擎冒烟测试（不依赖浏览器，CI 中可直接 `node scripts/check.js` 运行）
// 验证：模块加载、计算契约良构、关键工况数值合理、边界输入返回 ok=false、
//       标准数据导入/导出往返、介质饱和性质与管径选型反推。

const fs = require('fs');
const path = require('path');

// ---- 浏览器全局桩 ----
global.window = {};
const _store = {};
global.localStorage = {
  getItem: (k) => (k in _store ? _store[k] : null),
  setItem: (k, v) => { _store[k] = String(v); },
  removeItem: (k) => { delete _store[k]; }
};

const ROOT = path.resolve(__dirname, '..');
const FILES = [
  'js/utils/units.js', 'js/utils/format.js',
  'js/data/materials.js', 'js/data/fluids.js', 'js/data/standards.js',
  'js/data/schema.js', 'js/data/dataManager.js', 'js/data/satProps.js', 'js/data/pipes.js',
  'js/calc/diameter.js', 'js/calc/reynolds.js', 'js/calc/friction.js',
  'js/calc/pressureDrop.js', 'js/calc/wallThickness.js', 'js/calc/insulation.js',
  'js/calc/pump.js', 'js/calc/expansion.js', 'js/calc/relief.js'
];
FILES.forEach((f) => require(path.join(ROOT, f)));
const PC = global.window.PC;

// ---- 断言工具 ----
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✅ ' + name + (extra ? '  (' + extra + ')' : '')); }
  else { fail++; console.log('  ❌ ' + name + (extra ? '  (' + extra + ')' : '')); }
}
// 仅数值行要求有限；字符串/布尔状态值（如「满足」）合法
function finiteRows(out) {
  if (!out || !out.ok || !Array.isArray(out.rows)) return false;
  return out.rows.every((r) => {
    if (r.value === undefined || r.value === null) return true;
    if (typeof r.value === 'number') return isFinite(r.value);
    return true;
  });
}

console.log('== 1. 模块加载与计算契约 ==');
ok('PC 命名空间已建立', !!(PC && PC.modules && PC.modules.length === 9), 'modules=' + (PC.modules ? PC.modules.length : 0));
PC.modules.forEach((m) => {
  const v = {};
  m.inputs.forEach((inp) => { v[inp.key] = inp.def; });
  let out;
  try { out = m.compute(v); } catch (e) { out = { ok: false, error: e.message }; }
  const wellFormed = out && typeof out.ok === 'boolean' &&
    (out.ok ? finiteRows(out) : (typeof out.error === 'string'));
  ok('模块[' + m.name + '] 计算契约良构(不抛异常)', wellFormed,
    out && out.ok ? '' : (out && out.error ? out.error : 'no-output'));
});

console.log('== 2. 关键工况数值合理性 ==');
const diam = PC.modules.find((m) => m.id === 'diameter');
let r = diam.compute({ mode: 'd', Q: 10, v: 1.5, d: 50 });
ok('管径互算 d≈48.5mm', r.ok && r.rows[0].value > 48 && r.rows[0].value < 49, 'd=' + PC.fmt(r.rows[0].value, 2));

const fr = PC.modules.find((m) => m.id === 'friction');
r = fr.compute({ Re: fr.inputs[0].def, eps: fr.inputs[1].def, d: fr.inputs[2].def });
ok('摩擦系数 λ 有限且在 (0.005,0.1)', r.ok && r.rows[0].value > 0.005 && r.rows[0].value < 0.1, 'λ=' + PC.fmt(r.rows[0].value, 5));

const relief = PC.modules.find((m) => m.id === 'relief');
const rv = {}; relief.inputs.forEach((i) => rv[i.key] = i.def);
r = relief.compute(rv);
ok('安全阀 默认(vapor) 面积有限', r.ok && isFinite(r.rows[0].value), 'A=' + PC.fmt(r.rows[0].value, 2));
ok('安全阀 推荐口径为字符串', typeof r.rows[r.rows.length - 1].disp === 'string', r.rows[r.rows.length - 1].disp);

console.log('== 3. 边界输入返回 ok=false（不抛异常/不挂起）==');
const pump = PC.modules.find((m) => m.id === 'pump');
const pv = {}; pump.inputs.forEach((i) => pv[i.key] = i.def); pv.Q = -10;
ok('泵 负流量 → ok=false', pump.compute(pv).ok === false);
const dv = {}; diam.inputs.forEach((i) => dv[i.key] = i.def); dv.Q = -1;
ok('管径 负流量 → ok=false', diam.compute(dv).ok === false);

console.log('== 4. 标准数据导入/导出往返 ==');
ok('dataManager 支持 5 类数据集', PC.dataManager.order.length === 5 &&
  ['materials', 'fluids', 'standards', 'pipes', 'satProps'].every((n) => PC.dataManager.order.indexOf(n) >= 0));
const expMaterials = PC.dataManager.export('materials');
let parsed;
try { parsed = JSON.parse(expMaterials); } catch (e) { parsed = null; }
ok('材料数据 导出为合法 JSON', !!parsed && parsed.dataset === 'materials' && Array.isArray(parsed.list));
const imp = PC.dataManager.import('materials', parsed);
ok('材料数据 导入成功(覆盖内置)', imp.ok === true, imp.msg || imp.error);
const reExp = JSON.parse(PC.dataManager.export('materials'));
ok('导入后导出一致', JSON.stringify(reExp.list) === JSON.stringify(parsed.list));

console.log('== 5. 介质饱和性质 / 管径选型 ==');
const sp = PC.satProps.props('water', 1013.25);
ok('水@10bar 饱和温度≈453K', sp && Math.abs(sp.TsatK - 453.15) < 5, 'Tsat=' + PC.fmt(sp.TsatK, 1) + 'K');
const pp = PC.satProps.props('propane', 1013.25);
ok('丙烷@10bar 饱和温度有限', pp && isFinite(pp.TsatK) && pp.TsatK > 0, pp ? 'Tsat=' + PC.fmt(pp.TsatK, 1) + 'K' : 'null');
const dn = PC.pipes.recommendDN(48.55);
ok('推荐公称直径 = 50', dn === 50, 'DN=' + dn);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail === 0 ? 0 : 1);
