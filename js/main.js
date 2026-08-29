var PC = (window.PC = window.PC || {});
document.addEventListener('DOMContentLoaded', init);

// 结果缓存：相同(模块+输入)不重复计算（性能）
var calcCache = {};
// 输入防抖：连续输入只在停顿后计算一次（性能 + 流畅）
function debounce(fn, ms) {
  var t;
  return function () {
    var args = arguments, ctx = this;
    clearTimeout(t);
    t = setTimeout(function () { fn.apply(ctx, args); }, ms);
  };
}

function init() {
  var tabsEl = document.getElementById('tabs');
  var contentEl = document.getElementById('content');
  var cats = [];
  PC.modules.forEach(function (m) { if (cats.indexOf(m.cat) < 0) cats.push(m.cat); });
  var tabs = cats.concat(['标准数据', '方案', '历史']);

  tabs.forEach(function (t, i) {
    var b = document.createElement('button');
    b.className = 'tab' + (i === 0 ? ' active' : '');
    b.textContent = t;
    b.onclick = function () {
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      render(t, contentEl);
    };
    tabsEl.appendChild(b);
  });
  render(tabs[0], contentEl);
}

function render(tab, contentEl) {
  contentEl.innerHTML = '';
  var cats = [];
  PC.modules.forEach(function (m) { if (cats.indexOf(m.cat) < 0) cats.push(m.cat); });
  if (cats.indexOf(tab) >= 0) {
    PC.modules.filter(function (m) { return m.cat === tab; }).forEach(function (m) {
      contentEl.appendChild(buildModule(m));
    });
  } else if (tab === '标准数据') {
    contentEl.appendChild(buildDataPanel());
  } else if (tab === '方案') {
    contentEl.appendChild(buildScenariosPanel());
  } else if (tab === '历史') {
    contentEl.appendChild(buildHistoryPanel());
  }
}

function buildModule(m) {
  var card = document.createElement('section');
  card.className = 'card wide';
  var h = document.createElement('h2'); h.textContent = m.name; card.appendChild(h);
  var f = document.createElement('div'); f.className = 'formula'; f.textContent = '公式：' + m.formula; card.appendChild(f);

  var form = document.createElement('div'); form.className = 'form';
  var inputs = {};
  m.inputs.forEach(function (inp) {
    var row = document.createElement('div'); row.className = 'field';
    var lab = document.createElement('label');
    lab.textContent = inp.label + (inp.unit ? ' (' + inp.unit + ')' : '');
    row.appendChild(lab);
    var el;
    if (inp.type === 'select') {
      el = document.createElement('select');
      (inp.options || []).forEach(function (o) {
        var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; el.appendChild(op);
      });
      if (inp.def !== undefined) el.value = inp.def;
    } else if (inp.type === 'selectMat') {
      el = document.createElement('select');
      PC.materials.list.forEach(function (mat) {
        var op = document.createElement('option'); op.value = mat.id; op.textContent = mat.name; el.appendChild(op);
      });
      if (inp.def !== undefined) el.value = inp.def;
    } else {
      el = document.createElement('input'); el.type = 'number'; el.step = 'any';
      if (inp.def !== undefined && inp.def !== '') el.value = inp.def;
    }
    inputs[inp.key] = el;
    row.appendChild(el);
    form.appendChild(row);
  });
  card.appendChild(form);

  var btn = document.createElement('button'); btn.className = 'calc'; btn.textContent = '计算';
  card.appendChild(btn);

  var res = document.createElement('div'); res.className = 'result'; res.style.display = 'none';
  card.appendChild(res);

  // 壁厚模块：DN 变化时动态填充 SCH 档位选项
  var dnInp = m.inputs.filter(function (i) { return i.key === 'dn'; })[0];
  var schInp = m.inputs.filter(function (i) { return i.key === 'sch'; })[0];
  if (dnInp && schInp && inputs[dnInp.key] && inputs[schInp.key] && PC.pipes && PC.pipes.schSelectOptions) {
    var dnEl = inputs[dnInp.key], schEl = inputs[schInp.key];
    function fillSch(dn) {
      var opts = PC.pipes.schSelectOptions(dn);
      schEl.innerHTML = '';
      opts.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; schEl.appendChild(op); });
      schEl.value = 'custom';
    }
    fillSch(dnEl.value);
    dnEl.addEventListener('change', function () { fillSch(dnEl.value); });
  }

  function collectVals() {
    var vals = {};
    m.inputs.forEach(function (inp) {
      var el = inputs[inp.key];
      if (inp.type === 'select' || inp.type === 'selectMat') vals[inp.key] = el.value;
      else vals[inp.key] = (el.value.trim() === '') ? '' : parseFloat(el.value);
    });
    return vals;
  }

  function doCalc(vals) {
    var key = m.id + '|' + JSON.stringify(vals);
    if (calcCache[key]) return calcCache[key];
    var out;
    try { out = m.compute(vals); }
    catch (e) { out = { ok: false, error: '计算出错（已兜底）: ' + (e && e.message ? e.message : e) }; }
    if (!out || typeof out !== 'object') out = { ok: false, error: '计算返回异常（已兜底）' };
    calcCache[key] = out;
    return out;
  }

  function runCalc(record) {
    var vals = collectVals();
    var out = doCalc(vals);
    showResult(res, out, m, vals, record);
  }

  var liveCalc = debounce(function () { runCalc(false); }, 180);
  Object.keys(inputs).forEach(function (k) {
    var el = inputs[k];
    el.addEventListener('input', liveCalc);
    el.addEventListener('change', liveCalc);
  });
  btn.onclick = function () { runCalc(true); };

  // 初始即用默认值算一次（不写入历史），打开即见结果
  runCalc(false);

  return card;
}

function showResult(res, out, m, vals, record) {
  res.style.display = 'block';
  res.innerHTML = '';
  if (!out.ok) {
    res.className = 'result';
    var p = document.createElement('div'); p.className = 'err-msg';
    p.textContent = '⚠ ' + out.error;
    res.appendChild(p);
    return;
  }
  res.className = 'result ok';
  var tbl = document.createElement('table');
  out.rows.forEach(function (r) {
    var tr = document.createElement('tr');
    var td1 = document.createElement('td'); td1.textContent = r.label;
    var td2 = document.createElement('td'); td2.className = 'v';
    td2.textContent = (r.disp !== undefined ? r.disp : PC.fmt(r.value) + (r.unit ? (' ' + r.unit) : ''));
    tr.appendChild(td1); tr.appendChild(td2); tbl.appendChild(tr);
  });
  res.appendChild(tbl);
  if (out.lines && out.lines.length) {
    var ul = document.createElement('ul'); ul.className = 'notes';
    out.lines.forEach(function (l) { var li = document.createElement('li'); li.textContent = l; ul.appendChild(li); });
    res.appendChild(ul);
  }
  // 仅显式「计算」(record=true) 且成功时写入历史
  if (record) {
    PC.storage.add({
      module: m.name, time: new Date().toLocaleString(),
      inputs: vals,
      rows: out.rows.map(function (r) { return (r.disp !== undefined ? r.disp : PC.fmt(r.value) + (r.unit ? ' ' + r.unit : '')); })
    });
  }

  var saveBtn = document.createElement('button'); saveBtn.className = 'calc save-sc'; saveBtn.textContent = '保存为方案';
  saveBtn.onclick = function () {
    var name = prompt('方案名称（留空用默认）：', m.name + ' ' + new Date().toLocaleTimeString());
    if (name === null) return;
    if (name.trim() === '') name = m.name + ' ' + new Date().toLocaleTimeString();
    PC.scenarios.save({
      module: m.name, name: name.trim(),
      summary: out.rows.map(function (r) { return (r.disp !== undefined ? r.disp : PC.fmt(r.value) + (r.unit ? ' ' + r.unit : '')); }).join('；'),
      inputs: vals
    });
    alert('已保存为方案，可在「方案」页查看与对比。');
  };
  res.appendChild(saveBtn);
}

// 标准数据管理面板（覆盖 5 类数据集）
function buildDataPanel() {
  var card = document.createElement('section'); card.className = 'card wide';
  var h = document.createElement('h2'); h.textContent = '标准数据管理（一键更新）'; card.appendChild(h);

  PC.dataManager.order.forEach(function (name) {
    var box = document.createElement('div'); box.className = 'data-box';
    var t = document.createElement('h3');
    var meta = PC.dataManager.meta(name);
    t.textContent = name + '（版本 ' + (meta.revision || '?') + (meta.standard ? ' · ' + meta.standard : '') + '）';
    box.appendChild(t);

    var note = document.createElement('p'); note.className = 'muted';
    note.textContent = (meta && meta.note) ? meta.note : '';
    box.appendChild(note);

    var fileWrap = document.createElement('div');
    var file = document.createElement('input'); file.type = 'file'; file.accept = '.json,application/json';
    file.onchange = function (e) {
      var fl = e.target.files[0]; if (!fl) return;
      var rd = new FileReader();
      rd.onload = function () { importData(name, rd.result); };
      rd.readAsText(fl);
    };
    var lbl = document.createElement('label'); lbl.textContent = '导入 ' + name + ' JSON：';
    lbl.appendChild(file); fileWrap.appendChild(lbl); box.appendChild(fileWrap);

    var ta = document.createElement('textarea'); ta.className = 'json-edit'; ta.value = PC.dataManager.export(name);
    box.appendChild(ta);

    var btns = document.createElement('div'); btns.className = 'row';
    var bSave = document.createElement('button'); bSave.textContent = '保存编辑';
    bSave.onclick = function () {
      var obj; try { obj = JSON.parse(ta.value); } catch (err) { alert('JSON 解析失败: ' + err.message); return; }
      var r = PC.dataManager.import(name, obj);
      alert(r.ok ? r.msg : ('导入失败: ' + r.error));
      if (r.ok) location.reload();
    };
    var bExp = document.createElement('button'); bExp.textContent = '导出';
    bExp.onclick = function () { download(name + '.json', PC.dataManager.export(name)); };
    var bReset = document.createElement('button'); bReset.textContent = '恢复内置';
    bReset.onclick = function () { PC.dataManager.reset(name); alert('已恢复内置默认，刷新页面生效'); location.reload(); };
    btns.appendChild(bSave); btns.appendChild(bExp); btns.appendChild(bReset); box.appendChild(btns);

    card.appendChild(box);
  });

  var tip = document.createElement('p'); tip.className = 'muted';
  tip.textContent = '导入文件需含对应结构（材料/介质/标准为 list 数组；pipes 含 dnSeries/dims；satProps 含 list 对象）。导入后写入本地存储并即时覆盖内置数据，刷新仍生效。';
  card.appendChild(tip);
  return card;
}

// 工况方案对比面板
function buildScenariosPanel() {
  var card = document.createElement('section'); card.className = 'card wide';
  var h = document.createElement('h2'); h.textContent = '工况方案对比'; card.appendChild(h);
  var list = PC.scenarios.list();
  if (!list.length) {
    var p = document.createElement('p'); p.className = 'muted';
    p.textContent = '暂无方案。在各模块计算结果处点「保存为方案」即可命名保存，便于横向对比。';
    card.appendChild(p); return card;
  }
  var tip = document.createElement('p'); tip.className = 'muted';
  tip.textContent = '每行一个方案，可对比关键结果；点「删除」移除单项。';
  card.appendChild(tip);

  var wrap = document.createElement('div'); wrap.className = 'sc-list';
  list.forEach(function (it) {
    var d = document.createElement('div'); d.className = 'sc-item';
    var t = document.createElement('div'); t.className = 'sc-t';
    t.textContent = it.name + ' · ' + it.module + ' · ' + it.time;
    d.appendChild(t);
    var sub = document.createElement('div'); sub.className = 'sc-m'; sub.textContent = it.summary || '';
    d.appendChild(sub);
    var del = document.createElement('button'); del.className = 'sc-del'; del.textContent = '删除';
    del.onclick = function () { PC.scenarios.del(it.id); location.reload(); };
    d.appendChild(del);
    wrap.appendChild(d);
  });
  card.appendChild(wrap);

  var clr = document.createElement('button'); clr.className = 'calc'; clr.style.marginTop = '12px'; clr.textContent = '清空全部方案';
  clr.onclick = function () { if (confirm('确认清空全部方案？')) { PC.scenarios.clearAll(); location.reload(); } };
  card.appendChild(clr);
  return card;
}

function importData(name, text) {
  var obj; try { obj = JSON.parse(text); } catch (err) { alert('JSON 解析失败: ' + err.message); return; }
  var r = PC.dataManager.import(name, obj);
  alert(r.ok ? r.msg : ('导入失败: ' + r.error));
  if (r.ok) location.reload();
}

function download(filename, text) {
  var blob = new Blob([text], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function buildHistoryPanel() {
  var card = document.createElement('section'); card.className = 'card wide';
  var h = document.createElement('h2'); h.textContent = '计算历史'; card.appendChild(h);
  var list = PC.storage.list();
  if (!list.length) {
    var p = document.createElement('p'); p.className = 'muted'; p.textContent = '暂无记录。';
    card.appendChild(p); return card;
  }
  var wrap = document.createElement('div'); wrap.className = 'history';
  list.forEach(function (it) {
    var d = document.createElement('div'); d.className = 'hist-item';
    var t = document.createElement('div'); t.className = 'ht'; t.textContent = it.time + ' · ' + it.module;
    d.appendChild(t);
    var sub = document.createElement('div'); sub.className = 'hm';
    sub.textContent = (it.rows || []).join('；');
    d.appendChild(sub);
    wrap.appendChild(d);
  });
  card.appendChild(wrap);
  var clr = document.createElement('button'); clr.className = 'calc'; clr.style.marginTop = '12px';
  clr.textContent = '清空历史';
  clr.onclick = function () { PC.storage.clear(); location.reload(); };
  card.appendChild(clr);
  return card;
}
