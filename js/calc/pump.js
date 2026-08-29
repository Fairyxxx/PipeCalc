var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块8：泵扬程·轴功率·电机功率·NPSH 汽蚀校核
PC.modules.push({
  id: 'pump', cat: '扩展计算', name: '泵扬程·功率·NPSH',
  formula: 'H=(Δp)/(ρg)+(Δv²)/(2g)+Δz+h_f；N=ρgQH/η；N_motor=N/η_m；NPSHa=p_in/(ρg)+v²/2g+z_s-h_f-s-p_v/(ρg)。',
  inputs: [
    { key: 'Q', label: '流量 Q', unit: 'm³/h', def: 20 },
    { key: 'p1', label: '入口压力 p1', unit: 'kPa', def: 100 },
    { key: 'p2', label: '出口压力 p2', unit: 'kPa', def: 500 },
    { key: 'z1', label: '入口标高 z1', unit: 'm', def: 0 },
    { key: 'z2', label: '出口标高 z2', unit: 'm', def: 20 },
    { key: 'v1', label: '入口流速 v1', unit: 'm/s', def: 1.5 },
    { key: 'v2', label: '出口流速 v2', unit: 'm/s', def: 1.5 },
    { key: 'hf', label: '管路总阻力 h_f', unit: 'm', def: 15 },
    { key: 'etaP', label: '泵效率 η', unit: '', def: 0.7 },
    { key: 'etaM', label: '电机效率 η_m', unit: '', def: 0.9 },
    { key: 'rho', label: '密度 ρ', unit: 'kg/m³', def: 998 },
    { key: 'pin_s', label: '泵入口压力 p_in', unit: 'kPa', def: 100 },
    { key: 'vin_s', label: '泵入口流速 v_in', unit: 'm/s', def: 1.5 },
    { key: 'zs', label: '入口液面到泵中心 z_s', unit: 'm', def: 3 },
    { key: 'pv', label: '介质饱和蒸气压 p_v', unit: 'kPa', def: 2.3 },
    { key: 'hf_s', label: '吸入管路阻力 h_f,s', unit: 'm', def: 2 },
    { key: 'npshr', label: '必需汽蚀余量 NPSHr', unit: 'm', def: 3 }
  ],
  compute: function (v) {
    var g = 9.81, Q = v.Q, rho = v.rho;
    if (!isFinite(Q) || Q <= 0) return { ok: false, error: '流量 Q 必须为正' };
    if (!isFinite(rho) || rho <= 0) return { ok: false, error: '密度 ρ 必须为正' };
    if (!isFinite(v.etaP) || v.etaP <= 0) return { ok: false, error: '泵效率 η 必须为正' };
    if (!isFinite(v.etaM) || v.etaM <= 0) return { ok: false, error: '电机效率 η_m 必须为正' };

    var p1 = PC.units.kPaToPa(v.p1), p2 = PC.units.kPaToPa(v.p2);
    var dp = (p2 - p1) / (rho * g);
    var dv2 = (v.v2 * v.v2 - v.v1 * v.v1) / (2 * g);
    var dz = v.z2 - v.z1;
    var H = dp + dv2 + dz + v.hf;
    if (!isFinite(H)) return { ok: false, error: '扬程计算出错（检查输入）' };

    var Qs = PC.units.m3hToM3s(Q);
    var N = rho * g * Qs * H / v.etaP;       // W
    if (!isFinite(N)) return { ok: false, error: '轴功率计算出错（泵效率 η 无效？）' };
    var Nmotor = N / v.etaM;

    var pin = PC.units.kPaToPa(v.pin_s), pv = PC.units.kPaToPa(v.pv);
    var NPSHa = pin / (rho * g) + v.vin_s * v.vin_s / (2 * g) + v.zs - v.hf_s - pv / (rho * g);

    var okN = NPSHa > v.npshr;
    return {
      ok: true,
      rows: [
        { label: '泵扬程 H', value: H, unit: 'm', disp: PC.fmt(H, 2) + ' m' },
        { label: '轴功率 N', value: N / 1000, unit: 'kW', disp: PC.fmt(N / 1000, 2) + ' kW' },
        { label: '电机功率 N_motor', value: Nmotor / 1000, unit: 'kW', disp: PC.fmt(Nmotor / 1000, 2) + ' kW' },
        { label: 'NPSHa', value: NPSHa, unit: 'm', disp: PC.fmt(NPSHa, 2) + ' m' },
        { label: '汽蚀校核', value: okN ? '安全' : '汽蚀风险', unit: '', disp: (okN ? '安全 ✅' : '汽蚀风险 ❌') + ' NPSHa=' + PC.fmt(NPSHa, 2) + ' > NPSHr=' + PC.fmt(v.npshr, 2) }
      ],
      lines: ['η 取 ' + PC.fmt(v.etaP, 2) + ' / ' + PC.fmt(v.etaM, 2) + '；NPSH 安全余量建议 ≥0.5 m。']
    };
  }
});
