var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块1：管径·流速·流量互算（已知任意两项求第三项）
PC.modules.push({
  id: 'diameter', cat: '基础计算', name: '管径·流速·流量互算',
  formula: 'Q = (π/4)·d²·v；已知任意两项求第三项。Q:m³/h，d:mm，v:m/s。',
  inputs: [
    { key: 'mode', label: '计算目标', type: 'select', options: [['d', '管径 d'], ['v', '流速 v'], ['Q', '流量 Q']], def: 'd' },
    { key: 'Q', label: '体积流量 Q', unit: 'm³/h', def: 10 },
    { key: 'v', label: '流速 v', unit: 'm/s', def: 1.5 },
    { key: 'd', label: '管径 d', unit: 'mm', def: 50 }
  ],
  compute: function (v) {
    var Q = v.Q, vv = v.v, dd = v.d;
    if (!isFinite(Q) || Q < 0) return { ok: false, error: '流量 Q 必须为非负有限值' };
    if (!isFinite(vv) || vv <= 0) return { ok: false, error: '流速 v 必须为正' };
    if (!isFinite(dd) || dd <= 0) return { ok: false, error: '管径 d 必须为正' };
    var rows = [];
    if (v.mode === 'd') {
      var Qs = PC.units.m3hToM3s(Q);
      var d = Math.sqrt(4 * Qs / (Math.PI * vv));
      var dm = PC.units.mToMm(d);
      rows.push({ label: '管径 d', value: dm, unit: 'mm', disp: PC.fmt(dm, 2) + ' mm' });
      rows.push({ label: '核算流速 v', value: vv, unit: 'm/s', disp: PC.fmt(vv, 3) + ' m/s' });
      rows.push({ label: '核算流量 Q', value: Q, unit: 'm³/h', disp: PC.fmt(Q, 3) + ' m³/h' });
    } else if (v.mode === 'v') {
      var Qs2 = PC.units.m3hToM3s(Q);
      var dm2 = PC.units.mmToM(dd);
      var vc = 4 * Qs2 / (Math.PI * dm2 * dm2);
      rows.push({ label: '流速 v', value: vc, unit: 'm/s', disp: PC.fmt(vc, 4) + ' m/s' });
      rows.push({ label: '核算管径 d', value: dd, unit: 'mm', disp: PC.fmt(dd, 2) + ' mm' });
      rows.push({ label: '核算流量 Q', value: Q, unit: 'm³/h', disp: PC.fmt(Q, 3) + ' m³/h' });
    } else {
      var dm3 = PC.units.mmToM(dd);
      var Qc = (Math.PI / 4) * dm3 * dm3 * vv;
      var Qh = PC.units.m3sToM3h(Qc);
      rows.push({ label: '流量 Q', value: Qh, unit: 'm³/h', disp: PC.fmt(Qh, 3) + ' m³/h' });
      rows.push({ label: '核算管径 d', value: dd, unit: 'mm', disp: PC.fmt(dd, 2) + ' mm' });
      rows.push({ label: '核算流速 v', value: vv, unit: 'm/s', disp: PC.fmt(vv, 3) + ' m/s' });
    }
    var baseD = (v.mode === 'd') ? dm : dd;   // 用于选径反推的基准内径
    if (PC.pipes && PC.pipes.recommendDN) {
      var rec = PC.pipes.recommendDN(baseD);
      rows.push({ label: '推荐公称直径 DN', value: 0, unit: '', disp: (rec == null ? '—' : 'DN' + rec) });
    }
    return { ok: true, rows: rows, lines: ['提示：液体经济流速一般 0.5~3 m/s，气体 10~30 m/s。'] };
  }
});
