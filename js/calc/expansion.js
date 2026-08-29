var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块9：热膨胀·自然补偿（L 型按短臂悬臂梁简化：σ=3E·δ·D/(2b²) 反算臂长）
PC.modules.push({
  id: 'expansion', cat: '扩展计算', name: '热膨胀·自然补偿',
  formula: 'ΔL=α·L·ΔT；L 型自然补偿(短臂按悬臂梁简化) b=√(3·E·D·ΔL/(2·σ_allow))。',
  inputs: [
    { key: 'alpha', label: '线胀系数 α', unit: '1/℃', def: 1.2e-5 },
    { key: 'L', label: '管长 L', unit: 'm', def: 30 },
    { key: 'dT', label: '温差 ΔT', unit: '℃', def: 100 },
    { key: 'type', label: '补偿型式', type: 'select', options: [['L', 'L 型(短臂悬臂)'], ['straight', '仅算膨胀量']], def: 'L' },
    { key: 'D', label: '管外径 D', unit: 'mm', def: 57 },
    { key: 'E', label: '弹性模量 E', unit: 'GPa', def: 206 },
    { key: 'sigma', label: '许用弯曲应力 σ_allow', unit: 'MPa', def: 80 }
  ],
  compute: function (v) {
    if (!isFinite(v.alpha) || v.alpha <= 0) return { ok: false, error: '线胀系数 α 必须为正' };
    if (!isFinite(v.L) || v.L <= 0) return { ok: false, error: '管长 L 必须为正' };
    if (!isFinite(v.dT)) return { ok: false, error: '温差 ΔT 必须有限' };
    var dL = v.alpha * v.L * v.dT; // m
    var rows = [
      { label: '热膨胀量 ΔL', value: PC.units.mToMm(dL), unit: 'mm', disp: PC.fmt(PC.units.mToMm(dL), 2) + ' mm' }
    ];
    if (v.type === 'L') {
      if (!isFinite(v.D) || v.D <= 0) return { ok: false, error: '管外径 D 必须为正' };
      if (!isFinite(v.E) || v.E <= 0) return { ok: false, error: '弹性模量 E 必须为正' };
      if (!isFinite(v.sigma) || v.sigma <= 0) return { ok: false, error: '许用弯曲应力 σ 必须为正' };
      var Dm = PC.units.mmToM(v.D);
      var EPa = v.E * 1e9;
      var sigPa = v.sigma * 1e6;
      var b = Math.sqrt(3 * EPa * Dm * dL / (2 * sigPa)); // m
      if (!isFinite(b) || b <= 0) return { ok: false, error: '补偿臂计算出错（检查输入量级）' };
      rows.push({ label: '所需补偿短臂 b', value: PC.units.mToMm(b), unit: 'mm', disp: PC.fmt(PC.units.mToMm(b), 1) + ' mm (' + PC.fmt(b, 2) + ' m)' });
      rows.push({ label: '假定', value: '', unit: '', disp: '短臂按悬臂梁、长边刚性简化，结果为保守估算' });
    }
    return { ok: true, rows: rows, lines: ['ΔL=α·L·ΔT。L 型公式按悬臂梁应力 σ=3E·δ·D/(2b²) 反算。'] };
  }
});
