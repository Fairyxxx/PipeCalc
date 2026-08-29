var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块7：保温·热损失（圆管一维稳态导热 + 外壁对流；含临界半径与伴热估算）
PC.modules.push({
  id: 'insulation', cat: '扩展计算', name: '保温·热损失',
  formula: '圆管多层导热 q=2π(T1-T2)/Σ[ln(ro/ri)/λ]；外壁对流 q=h·2πr·(Ts-T∞)。可估算伴热功率。',
  inputs: [
    { key: 'dPipe', label: '管子外径 d', unit: 'mm', def: 57 },
    { key: 'thick', label: '保温层厚度', unit: 'mm', def: 50 },
    { key: 'lambda', label: '保温导热系数 λ', unit: 'W/(m·K)', def: 0.04 },
    { key: 'T1', label: '介质温度 T1', unit: '℃', def: 120 },
    { key: 'Tinf', label: '环境温度 T∞', unit: '℃', def: 20 },
    { key: 'ho', label: '外表面换热系数 h', unit: 'W/(m²·K)', def: 8 },
    { key: 'L', label: '管长 L(可选)', unit: 'm', def: 10 }
  ],
  compute: function (v) {
    var dP = v.dPipe, th = v.thick, lam = v.lambda, T1 = v.T1, Tinf = v.Tinf, ho = v.ho, L = v.L;
    if (!isFinite(dP) || dP <= 0) return { ok: false, error: '管外径必须为正' };
    if (!isFinite(th) || th <= 0) return { ok: false, error: '保温厚度必须为正' };
    if (!isFinite(lam) || lam <= 0) return { ok: false, error: '导热系数 λ 必须为正' };
    if (!isFinite(T1) || !isFinite(Tinf)) return { ok: false, error: '温度必须有限' };
    if (!isFinite(ho) || ho <= 0) return { ok: false, error: '换热系数 h 必须为正' };

    var rPipe = PC.units.mmToM(dP) / 2;
    var rOut = rPipe + PC.units.mmToM(th);
    if (rOut <= rPipe) return { ok: false, error: '保温层外径不合法' };
    var Rcond = Math.log(rOut / rPipe) / (2 * Math.PI * lam);
    var Router = 1 / (ho * 2 * Math.PI * rOut);
    var Rtot = Rcond + Router;
    var q = (T1 - Tinf) / Rtot; // W/m
    if (!isFinite(q) || q < 0) q = 0;
    var Ts = T1 - q * Rcond; // 外表面温度
    var rCrit = lam / ho;     // 临界保温半径

    var rows = [
      { label: '每米热损失 q', value: q, unit: 'W/m', disp: PC.fmt(q, 2) + ' W/m' }
    ];
    if (isFinite(L) && L > 0) rows.push({ label: '总长热损失', value: q * L, unit: 'W', disp: PC.fmt(q * L, 1) + ' W' });
    rows.push({ label: '保温层外表面温度', value: Ts, unit: '℃', disp: PC.fmt(Ts, 1) + ' ℃' });
    rows.push({ label: '临界保温半径 r_cr', value: PC.units.mToMm(rCrit), unit: 'mm', disp: PC.fmt(PC.units.mToMm(rCrit), 1) + ' mm (r_out=' + PC.fmt(PC.units.mToMm(rOut), 1) + 'mm)' });

    var lines = [];
    lines.push('若 r_out < r_cr，加厚反而热损增大（尚未越过临界半径）。');
    lines.push('维持该温度的伴热功率估算 ≈ 热损失 ' + (isFinite(L) && L > 0 ? PC.fmt(q * L, 0) + ' W' : 'q W/m') + '（未计效率损耗）。');
    return { ok: true, rows: rows, lines: lines };
  }
});
