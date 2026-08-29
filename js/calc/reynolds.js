var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];
// 模块2：雷诺数 Re 与流态判断
PC.modules.push({
  id: 'reynolds', cat: '基础计算', name: '雷诺数 Re 与流态',
  formula: 'Re = ρ·v·d / μ = v·d / ν。层流 Re<2300，过渡 2300~4000，湍流 >4000。',
  inputs: [
    { key: 'mode', label: '输入方式', type: 'select', options: [['mu', '密度+动力粘度'], ['nu', '密度+运动粘度']], def: 'mu' },
    { key: 'rho', label: '密度 ρ', unit: 'kg/m³', def: 998 },
    { key: 'v', label: '流速 v', unit: 'm/s', def: 1.5 },
    { key: 'd', label: '管径 d', unit: 'mm', def: 50 },
    { key: 'mu', label: '动力粘度 μ', unit: 'Pa·s', def: 0.001 },
    { key: 'nu', label: '运动粘度 ν', unit: 'm²/s', def: 0.000001 }
  ],
  compute: function (v) {
    var rho = v.rho, vv = v.v, dd = v.d;
    if (!isFinite(rho) || rho <= 0) return { ok: false, error: '密度 ρ 必须为正' };
    if (!isFinite(vv) || vv <= 0) return { ok: false, error: '流速 v 必须为正' };
    if (!isFinite(dd) || dd <= 0) return { ok: false, error: '管径 d 必须为正' };
    var dm = PC.units.mmToM(dd);
    var Re;
    if (v.mode === 'mu') {
      if (!isFinite(v.mu) || v.mu <= 0) return { ok: false, error: '动力粘度 μ 必须为正' };
      Re = rho * vv * dm / v.mu;
    } else {
      if (!isFinite(v.nu) || v.nu <= 0) return { ok: false, error: '运动粘度 ν 必须为正' };
      Re = vv * dm / v.nu;
    }
    var regime = Re < 2300 ? '层流' : (Re <= 4000 ? '过渡区' : '湍流');
    return {
      ok: true,
      rows: [
        { label: '雷诺数 Re', value: Re, unit: '', disp: PC.fmt(Re, 0) },
        { label: '流态', value: regime, unit: '', disp: regime }
      ],
      lines: ['临界值：Re<2300 层流，2300≤Re≤4000 过渡，Re>4000 湍流。']
    };
  }
});
