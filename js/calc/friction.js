var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块3：摩擦系数 λ（层流解析；湍流 Colebrook 有界迭代 + Haaland 显式回退）
PC.modules.push({
  id: 'friction', cat: '基础计算', name: '摩擦系数 λ',
  formula: '层流 λ=64/Re；湍流 Colebrook-White 隐式（有界迭代，超限回退 Haaland）；光滑管 Blasius λ=0.3164/Re^0.25。',
  inputs: [
    { key: 'Re', label: '雷诺数 Re', unit: '', def: 50000 },
    { key: 'eps', label: '绝对粗糙度 ε', unit: 'mm', def: 0.045 },
    { key: 'd', label: '管径 d', unit: 'mm', def: 50 }
  ],
  compute: function (v) {
    var Re = v.Re, eps = v.eps, dd = v.d;
    if (!isFinite(Re) || Re <= 0) return { ok: false, error: '雷诺数 Re 必须为正' };
    if (!isFinite(eps) || eps < 0) return { ok: false, error: '粗糙度 ε 必须非负' };
    if (!isFinite(dd) || dd <= 0) return { ok: false, error: '管径 d 必须为正' };
    var dm = PC.units.mmToM(dd);
    var relR = PC.units.mmToM(eps) / dm;
    var lambda, method;
    if (Re < 2300) {
      lambda = 64 / Re; method = '层流 (64/Re)';
    } else if (Re < 4000) {
      lambda = 0.3164 / Math.pow(Re, 0.25); method = '过渡区 (Blasius 估算，仅供参考)';
    } else {
      var denom = Math.pow(relR / 3.7, 1.11) + 6.9 / Re;
      var haaland;
      if (denom > 0) haaland = 1 / Math.pow(-1.8 * Math.log10(denom), 2); else haaland = 0.02;
      // Colebrook-White 有界迭代（上限 60 次，精度 1e-8）
      var x = (haaland > 0) ? haaland : 0.02;
      var conv = false;
      for (var i = 0; i < 60; i++) {
        var rhs = -2 * Math.log10(relR / 3.7 + 2.51 / (Re * Math.sqrt(x)));
        var xn = 1 / (rhs * rhs);
        if (!isFinite(xn) || xn <= 0) break;
        if (Math.abs(xn - x) < 1e-8) { x = xn; conv = true; break; }
        x = xn;
      }
      if (conv && isFinite(x)) { lambda = x; method = 'Colebrook-White 迭代(收敛)'; }
      else { lambda = haaland; method = 'Colebrook 未收敛 → Haaland 显式回退'; }
    }
    if (!isFinite(lambda) || lambda <= 0) lambda = 0.02;
    return {
      ok: true,
      rows: [
        { label: '摩擦系数 λ', value: lambda, unit: '', disp: PC.fmt(lambda, 5) },
        { label: '相对粗糙度 ε/d', value: relR, unit: '', disp: PC.fmt(relR, 5) },
        { label: '采用方法', value: method, unit: '', disp: method }
      ],
      lines: ['迭代上限 60 次，超限自动回退显式公式，保证一定有结果。']
    };
  }
});
