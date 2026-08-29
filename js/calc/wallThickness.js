var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块5：直管壁厚·强度校核（支持 ASME B31.3 / GB/T 20801 / SH/T 3059 切换）
PC.modules.push({
  id: 'wallThickness', cat: '基础计算', name: '直管壁厚·强度校核',
  formula: 't = P·D / [2·(S·weld + P·Y)] + C（三标准同型，weld 取 E·W 或 φ，Y、C 取值不同）。',
  inputs: [
    { key: 'std', label: '标准', type: 'select', options: [['ASME', 'ASME B31.3'], ['GB', 'GB/T 20801'], ['SHT', 'SH/T 3059']], def: 'ASME' },
    { key: 'P', label: '设计压力 P', unit: 'MPa', def: 1.6 },
    { key: 'D', label: '管子外径 D', unit: 'mm', def: 57 },
    { key: 'T', label: '设计温度 T', unit: '℃', def: 100 },
    { key: 'mat', label: '材料', type: 'selectMat', def: '20#' },
    { key: 'S', label: '许用应力 S(留空按材料温取)', unit: 'MPa', def: '' },
    { key: 'weld', label: '焊接/质量系数(留空取默认)', unit: '', def: '' },
    { key: 'Y', label: 'Y 系数(留空按标准温取)', unit: '', def: '' },
    { key: 'C', label: '腐蚀/厚度附加量 C(留空取默认)', unit: 'mm', def: '' },
    { key: 'tn', label: '选用名义厚度 t_n(可选)', unit: 'mm', def: 3.5 },
    { key: 'dn', label: '标准公称直径 DN(可选)', unit: '', type: 'select', def: 'custom',
      options: PC.pipes.dnSeries.map(function (x) { return [String(x), 'DN' + x]; }).concat([['custom', '自定义外径']]) },
    { key: 'sch', label: '标准壁厚 SCH(可选)', unit: '', type: 'select', def: 'custom',
      options: [['custom', '自定义']].concat(PC.pipes.schOrder.map(function (k) { return [k, PC.pipes.schLabel(k)]; })) }
  ],
  compute: function (v) {
    var std = PC.standards.byId(v.std);
    if (!std) return { ok: false, error: '未知标准' };
    var P = v.P, D = v.D, T = v.T;
    if (v.dn && v.dn !== 'custom') { var od = PC.pipes.odOf(v.dn); if (od != null) D = od; }
    if (v.sch && v.sch !== 'custom') { var th = PC.pipes.thkOf(v.dn, v.sch); if (th != null) v = Object.assign({}, v, { tn: th }); }
    if (!isFinite(P) || P <= 0) return { ok: false, error: '设计压力 P 必须为正' };
    if (!isFinite(D) || D <= 0) return { ok: false, error: '外径 D 必须为正' };
    if (!isFinite(T)) return { ok: false, error: '设计温度 T 必须有限' };

    var S = (v.S !== '' && isFinite(v.S)) ? v.S : PC.materials.getS(v.mat, T);
    if (S === null || !isFinite(S) || S <= 0) return { ok: false, error: '许用应力 S 无效（请选择材料或手填）' };
    var weld = (v.weld !== '' && isFinite(v.weld)) ? v.weld : std.weldDefault;
    if (!isFinite(weld) || weld <= 0) return { ok: false, error: '焊接/质量系数必须为正' };
    var Y = (v.Y !== '' && isFinite(v.Y)) ? v.Y : PC.standards.getY(v.std, T);
    if (!isFinite(Y) || Y < 0) return { ok: false, error: 'Y 系数无效' };
    var C = (v.C !== '' && isFinite(v.C)) ? v.C : std.corrDefault;
    if (!isFinite(C) || C < 0) return { ok: false, error: '附加量 C 必须非负' };

    var t = P * D / (2 * (S * weld + P * Y)) + C; // mm
    if (!isFinite(t) || t <= 0) return { ok: false, error: '壁厚计算出错（检查输入量级）' };

    var rows = [
      { label: '所需壁厚 t', value: t, unit: 'mm', disp: PC.fmt(t, 3) + ' mm' },
      { label: '采用许用应力 S', value: S, unit: 'MPa', disp: PC.fmt(S, 1) + ' MPa @' + PC.fmt(T, 0) + '℃' },
      { label: '焊接/质量系数(' + std.weldLabel + ')', value: weld, unit: '', disp: PC.fmt(weld, 2) },
      { label: 'Y 系数', value: Y, unit: '', disp: PC.fmt(Y, 3) },
      { label: '附加量 C', value: C, unit: 'mm', disp: PC.fmt(C, 2) + ' mm' }
    ];
    if (v.tn !== '' && isFinite(v.tn)) {
      var tn = v.tn;
      var ok = tn >= t;
      rows.push({ label: '强度校核 (t_n vs t)', value: ok ? '满足' : '不满足', unit: '', disp: (ok ? '满足 ✅' : '不满足 ❌') + ' t_n=' + PC.fmt(tn, 2) + 'mm, 余量 ' + (ok ? PC.fmt(tn - t, 2) : PC.fmt(t - tn, 2)) + 'mm' });
    }
    if (v.dn && v.dn !== 'custom' && PC.pipes.recommendSCH) {
      var recSCH = PC.pipes.recommendSCH(v.dn, t);
      if (recSCH) rows.push({ label: '推荐最小标准壁厚', value: 0, unit: '', disp: 'DN' + v.dn + ' → ' + recSCH + ' (需 t≥' + PC.fmt(t, 2) + 'mm)' });
    }
    return { ok: true, rows: rows, lines: [std.formula, std.note] };
  }
});
