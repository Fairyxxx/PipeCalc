var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块4：管道压降（沿程 + 局部 + 总压降 + 允许压降校核）
// 内部复用 Re / λ 计算（同样的有界迭代，保证收敛）
PC.modules.push({
  id: 'pressureDrop', cat: '基础计算', name: '管道压降与阻力损失',
  formula: '沿程 Δp_f=λ·(L/d)·ρv²/2；局部 Δp_l=ΣK·ρv²/2（或 λ·ΣLe/d·ρv²/2）；总 Δp=Δp_f+Δp_l。',
  inputs: [
    { key: 'Q', label: '体积流量 Q', unit: 'm³/h', def: 10 },
    { key: 'd', label: '管径 d', unit: 'mm', def: 50 },
    { key: 'L', label: '管长 L', unit: 'm', def: 100 },
    { key: 'rho', label: '密度 ρ', unit: 'kg/m³', def: 998 },
    { key: 'mu', label: '动力粘度 μ', unit: 'Pa·s', def: 0.001 },
    { key: 'eps', label: '绝对粗糙度 ε', unit: 'mm', def: 0.045 },
    { key: 'localMode', label: '局部损失', type: 'select', options: [['K', '阻力系数 ΣK'], ['Le', '当量长度 ΣLe']], def: 'K' },
    { key: 'K', label: 'ΣK (阻力系数和)', unit: '', def: 5 },
    { key: 'Le', label: 'ΣLe (当量长度和)', unit: 'm', def: 30 },
    { key: 'allow', label: '允许压降(可选)', unit: 'kPa', def: '' },
    { key: 'vEco', label: '经济流速(选径参考)', unit: 'm/s', def: 1.5 }
  ],
  compute: function (v) {
    var Q = v.Q, dd = v.d, L = v.L, rho = v.rho, mu = v.mu, eps = v.eps;
    if (!isFinite(Q) || Q <= 0) return { ok: false, error: '流量 Q 必须为正' };
    if (!isFinite(dd) || dd <= 0) return { ok: false, error: '管径 d 必须为正' };
    if (!isFinite(L) || L <= 0) return { ok: false, error: '管长 L 必须为正' };
    if (!isFinite(rho) || rho <= 0) return { ok: false, error: '密度 ρ 必须为正' };
    if (!isFinite(mu) || mu <= 0) return { ok: false, error: '动力粘度 μ 必须为正' };
    if (!isFinite(eps) || eps < 0) return { ok: false, error: '粗糙度 ε 必须非负' };

    var dm = PC.units.mmToM(dd);
    var Qs = PC.units.m3hToM3s(Q);
    var A = Math.PI / 4 * dm * dm;
    var vel = Qs / A;
    var Re = rho * vel * dm / mu;

    var relR = PC.units.mmToM(eps) / dm, lambda, method;
    if (Re < 2300) { lambda = 64 / Re; method = '层流'; }
    else {
      var denom = Math.pow(relR / 3.7, 1.11) + 6.9 / Re;
      var haaland = 1 / Math.pow(-1.8 * Math.log10(denom), 2);
      var x = (haaland > 0) ? haaland : 0.02, conv = false;
      for (var i = 0; i < 60; i++) {
        var rhs = -2 * Math.log10(relR / 3.7 + 2.51 / (Re * Math.sqrt(x)));
        var xn = 1 / (rhs * rhs);
        if (!isFinite(xn) || xn <= 0) break;
        if (Math.abs(xn - x) < 1e-8) { x = xn; conv = true; break; }
        x = xn;
      }
      if (conv && isFinite(x)) { lambda = x; method = 'Colebrook'; }
      else { lambda = haaland; method = 'Haaland(回退)'; }
    }

    var rhoV2_2 = rho * vel * vel / 2;
    var dpF = lambda * (L / dm) * rhoV2_2;
    var dpL;
    if (v.localMode === 'K') {
      if (!isFinite(v.K) || v.K < 0) return { ok: false, error: 'ΣK 必须非负' };
      dpL = v.K * rhoV2_2;
    } else {
      if (!isFinite(v.Le) || v.Le < 0) return { ok: false, error: 'ΣLe 必须非负' };
      dpL = lambda * (v.Le / dm) * rhoV2_2;
    }
    var dpTotal = dpF + dpL;

    var rows = [
      { label: '流速 v', value: vel, unit: 'm/s', disp: PC.fmt(vel, 4) + ' m/s' },
      { label: '雷诺数 Re', value: Re, unit: '', disp: PC.fmt(Re, 0) },
      { label: '摩擦系数 λ', value: lambda, unit: '', disp: PC.fmt(lambda, 5) + ' (' + method + ')' },
      { label: '沿程压降', value: PC.units.PaToKPa(dpF), unit: 'kPa', disp: PC.fmt(PC.units.PaToKPa(dpF), 3) + ' kPa' },
      { label: '局部压降', value: PC.units.PaToKPa(dpL), unit: 'kPa', disp: PC.fmt(PC.units.PaToKPa(dpL), 3) + ' kPa' },
      { label: '总压降', value: PC.units.PaToKPa(dpTotal), unit: 'kPa', disp: PC.fmt(PC.units.PaToKPa(dpTotal), 3) + ' kPa (' + PC.fmt(PC.units.PaToMPa(dpTotal), 5) + ' MPa)' }
    ];
    var lines = ['方法: ' + method];
    if (v.allow !== '' && isFinite(v.allow)) {
      var okA = dpTotal <= PC.units.kPaToPa(v.allow);
      rows.push({ label: '允许压降校核', value: okA ? '满足' : '不满足', unit: '', disp: (okA ? '满足 ✅' : '不满足 ❌') + ' (允许 ' + PC.fmt(v.allow, 2) + ' kPa)' });
      lines.push('总压降 ' + (okA ? '≤' : '>') + ' 允许压降，' + (okA ? '满足要求' : '需增大管径或降低流速'));
    }
    if (PC.pipes && PC.pipes.recommendDN && isFinite(v.vEco) && v.vEco > 0) {
      var QsE = PC.units.m3hToM3s(Q);
      var dEco = Math.sqrt(4 * QsE / (Math.PI * v.vEco)) * 1000;   // mm
      var rec = PC.pipes.recommendDN(dEco);
      rows.push({ label: '推荐公称直径(经济流速)', value: 0, unit: '', disp: (rec == null ? '—' : 'DN' + rec) + ' (按 v=' + PC.fmt(v.vEco, 2) + ' m/s)' });
      if (vel > 3.5) lines.push('当前流速 ' + PC.fmt(vel, 2) + ' m/s 偏高，建议参考推荐管径或降低流速。');
      else if (vel < 0.3) lines.push('当前流速 ' + PC.fmt(vel, 2) + ' m/s 偏低，可能偏保守。');
    }
    return { ok: true, rows: rows, lines: lines };
  }
});
