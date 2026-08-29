var PC = (window.PC = window.PC || {});
PC.modules = PC.modules || [];

// API 526 标准泄放口径有效面积（mm²）；用于按计算面积自动反选
var ORIFICES = [
  { letter: 'D', A: 71.0 }, { letter: 'E', A: 126.5 }, { letter: 'F', A: 198.1 },
  { letter: 'G', A: 324.5 }, { letter: 'H', A: 506.5 }, { letter: 'J', A: 830.3 },
  { letter: 'K', A: 1186.1 }, { letter: 'L', A: 1841.1 }, { letter: 'M', A: 2322.6 },
  { letter: 'N', A: 2800.6 }, { letter: 'P', A: 4116.1 }
];

// 模块10：两相流·安全阀泄放（API 520 气体/液体 + DIERS ω 法两相流）
PC.modules.push({
  id: 'relief', cat: '扩展计算', name: '两相流·安全阀泄放',
  formula: '蒸气/气体(临界流,API 520)：A=W/(C·Kd·P1·Kb·Kc·√(T·Z/M))，C=520√( k·(2/(k+1))^((k+1)/(k-1)) )（k=1 时 C=315）。' +
    '液体(API 520)：A=(Q/√G)/(38·Kd·Kw·Kc·Kv·√(P1-P2))。' +
    '两相流(闪蒸,DIERS/Leung ω 法)：ω=0.5+0.288F，G=√(2·P1·ω/(v_l·(1-ω)))，A=W_dot/G。' +
    '选「水」介质时按 Antoine 自动推 T_sat 与 ρ_g(理想气体)。结果自动反选 API 526 标准口径。结果为估算值。',
  inputs: [
    { key: 'mode', label: '计算模式', unit: '', type: 'select', def: 'vapor',
      options: [['vapor', '气体/蒸气(临界流)'], ['liquid', '液体'], ['two', '两相流(闪蒸,ω法)']] },
    { key: 'medium', label: '两相介质(可自动)', unit: '', type: 'select', def: 'custom',
      options: [['custom', '自定义(手填物性)'], ['water', '水(自动饱和性质)'], ['ammonia', '氨(自动饱和性质)'], ['propane', '丙烷(自动饱和性质)']] },
    { key: 'W', label: '质量泄放量 W', unit: 'kg/h', def: 1000 },
    { key: 'Qliq', label: '液体体积流量 Q', unit: 'm³/h', def: 10 },
    { key: 'P1', label: '泄放压力 P1(绝压)', unit: 'kPa', def: 1013.25 },
    { key: 'P2', label: '背压 P2(绝压)', unit: 'kPa', def: 101.325 },
    { key: 'T1', label: '泄放温度 T1', unit: 'K', def: 373.15 },
    { key: 'Tsat', label: '该压力下饱和温度 T_sat', unit: 'K', def: 453.15 },
    { key: 'M', label: '分子量 M', unit: 'g/mol', def: 18 },
    { key: 'Z', label: '压缩因子 Z', unit: '', def: 1 },
    { key: 'k', label: '比热比 k=Cp/Cv', unit: '', def: 1.32 },
    { key: 'Kd', label: '泄放系数 Kd', unit: '', def: 0.975 },
    { key: 'Kb', label: '背压修正 Kb', unit: '', def: 1 },
    { key: 'Kc', label: '组合系数 Kc', unit: '', def: 1 },
    { key: 'Kw', label: '液体背压修正 Kw', unit: '', def: 1 },
    { key: 'Kv', label: '液体粘度修正 Kv', unit: '', def: 1 },
    { key: 'Gl', label: '液体相对密度 G', unit: '', def: 1 },
    { key: 'rhoL', label: '液相密度 ρ_l', unit: 'kg/m³', def: 958 },
    { key: 'rhoG', label: '气相密度 ρ_g', unit: 'kg/m³', def: 5 },
    { key: 'F', label: 'ω 拟合参数 F', unit: '', def: 1 }
  ],
  compute: function (v) {
    var IN2MM2 = 645.16, KGPH_LBPH = 2.20462, KPA_PSI = 0.145038, K_R = 1.8, M3H_GPM = 4.40287;

    function fin(x) { return typeof x === 'number' && isFinite(x); }
    function guard(cond, msg) { if (!cond) return { ok: false, error: msg }; return null; }
    function recommendOrifice(A_mm2) {
      for (var i = 0; i < ORIFICES.length; i++)
        if (ORIFICES[i].A >= A_mm2)
          return '≥ ' + ORIFICES[i].letter + ' 型（' + PC.fmt(ORIFICES[i].A, 1) + ' mm²）';
      return '超出 P 型（' + PC.fmt(ORIFICES[ORIFICES.length - 1].A, 0) + ' mm²），需多阀并联或非标';
    }

    var mode = v.mode;
    if (mode !== 'vapor' && mode !== 'liquid' && mode !== 'two')
      return { ok: false, error: '未知计算模式' };

    if (mode === 'vapor') {
      var g1 = guard(fin(v.W) && v.W > 0, '质量泄放量 W 必须为正 (kg/h)'); if (g1) return g1;
      g1 = guard(fin(v.P1) && v.P1 > 0, '泄放压力 P1 必须为正 (kPa, 绝压)'); if (g1) return g1;
      g1 = guard(fin(v.T1) && v.T1 > 0, '泄放温度 T1 必须为正 (K)'); if (g1) return g1;
      g1 = guard(fin(v.M) && v.M > 0, '分子量 M 必须为正 (g/mol)'); if (g1) return g1;
      g1 = guard(fin(v.Z) && v.Z > 0, '压缩因子 Z 必须为正'); if (g1) return g1;
      g1 = guard(fin(v.k) && v.k >= 1, '比热比 k 应 ≥ 1'); if (g1) return g1;
      g1 = guard(fin(v.Kd) && v.Kd > 0 && fin(v.Kb) && v.Kb > 0 && fin(v.Kc) && v.Kc > 0, 'Kd/Kb/Kc 必须为正'); if (g1) return g1;

      var k = v.k;
      var C = (Math.abs(k - 1) < 1e-6) ? 315
        : 520 * Math.sqrt(k * Math.pow(2 / (k + 1), (k + 1) / (k - 1)));
      if (!isFinite(C) || C <= 0) return { ok: false, error: 'C 系数计算异常（检查 k）' };

      var Wlb = v.W * KGPH_LBPH, P1psi = v.P1 * KPA_PSI, T1R = v.T1 * K_R;
      var denom = C * v.Kd * P1psi * v.Kb * v.Kc * Math.sqrt(T1R * v.Z / v.M);
      if (!(denom > 0)) return { ok: false, error: '分母异常（检查 T1·Z/M 与系数）' };
      var A_in2 = Wlb / denom;
      if (!isFinite(A_in2) || A_in2 <= 0) return { ok: false, error: '面积计算异常' };
      var A_mm2 = A_in2 * IN2MM2, d_mm = Math.sqrt(4 * A_mm2 / Math.PI);

      return {
        ok: true,
        rows: [
          { label: '系数 C', value: C, unit: '', disp: PC.fmt(C, 1) },
          { label: '要求泄放面积 A', value: A_mm2, unit: 'mm²', disp: PC.fmt(A_mm2, 2) + ' mm²' },
          { label: '面积(英制)', value: A_in2, unit: 'in²', disp: PC.fmt(A_in2, 4) + ' in²' },
          { label: '等效口径 d', value: d_mm, unit: 'mm', disp: PC.fmt(d_mm, 2) + ' mm' },
          { label: '推荐标准口径', value: 0, unit: '', disp: recommendOrifice(A_mm2) }
        ],
        lines: ['P1=' + PC.fmt(v.P1, 1) + ' kPa(abs)；建议按 API 526 口径系列上调取整。']
      };
    }

    if (mode === 'liquid') {
      var g2 = guard(fin(v.Qliq) && v.Qliq > 0, '液体体积流量 Q 必须为正 (m³/h)'); if (g2) return g2;
      g2 = guard(fin(v.P1) && v.P1 > 0, '泄放压力 P1 必须为正 (kPa, 绝压)'); if (g2) return g2;
      g2 = guard(fin(v.P2) && v.P2 >= 0, '背压 P2 必须 ≥ 0 (kPa)'); if (g2) return g2;
      g2 = guard(fin(v.Kd) && v.Kd > 0 && fin(v.Kw) && v.Kw > 0 && fin(v.Kc) && v.Kc > 0 && fin(v.Kv) && v.Kv > 0, 'Kd/Kw/Kc/Kv 必须为正'); if (g2) return g2;
      var medL = (v.medium && v.medium !== 'custom') ? PC.satProps.byId(v.medium) : null;
      var Gl = v.Gl;
      if (medL) { Gl = medL.rhoL / 1000; }   // 相对密度 = ρ_l/1000
      if (!(fin(Gl) && Gl > 0)) return { ok: false, error: '液体相对密度 G 必须为正' };
      var dPpsi = (v.P1 - v.P2) * KPA_PSI;
      if (!(dPpsi > 0)) return { ok: false, error: '需 P1 > P2（否则无泄放压差）' };
      var Qgpm = v.Qliq * M3H_GPM;
      var A_in2 = ((1 / Math.sqrt(Gl)) * Qgpm) / (38 * v.Kd * v.Kw * v.Kc * v.Kv * Math.sqrt(dPpsi));
      if (!isFinite(A_in2) || A_in2 <= 0) return { ok: false, error: '面积计算异常' };
      var A_mm2b = A_in2 * IN2MM2, d_mmb = Math.sqrt(4 * A_mm2b / Math.PI);
      var llines = ['液体 Kd 常取 0.65；粘度修正 Kv 默认 1（高粘度时按 API 520 修正）。'];
      if (medL) llines.push('介质=' + medL.name + '：相对密度 G 由饱和液相密度自动取 ' + PC.fmt(Gl, 3) + '。');
      return {
        ok: true,
        rows: [
          { label: '泄放压差 ΔP', value: v.P1 - v.P2, unit: 'kPa', disp: PC.fmt(v.P1 - v.P2, 1) + ' kPa' },
          { label: '要求泄放面积 A', value: A_mm2b, unit: 'mm²', disp: PC.fmt(A_mm2b, 2) + ' mm²' },
          { label: '面积(英制)', value: A_in2, unit: 'in²', disp: PC.fmt(A_in2, 4) + ' in²' },
          { label: '等效口径 d', value: d_mmb, unit: 'mm', disp: PC.fmt(d_mmb, 2) + ' mm' },
          { label: '推荐标准口径', value: 0, unit: '', disp: recommendOrifice(A_mm2b) }
        ],
        lines: llines
      };
    }

    // mode === 'two' : 两相流(闪蒸) DIERS/Leung ω 法
    var g3 = guard(fin(v.W) && v.W > 0, '质量泄放量 W 必须为正 (kg/h)'); if (g3) return g3;
    g3 = guard(fin(v.P1) && v.P1 > 0, '泄放压力 P1 必须为正 (kPa, 绝压)'); if (g3) return g3;

    var T1 = v.T1, Tsat = v.Tsat, rhoL = v.rhoL, rhoG = v.rhoG;
    var medT = (v.medium && v.medium !== 'custom') ? PC.satProps.byId(v.medium) : null;
    var medName = medT ? medT.name : '';
    if (medT) {
      var sp = PC.satProps.props(v.medium, v.P1);
      if (!sp) return { ok: false, error: '介质「' + medName + '」饱和性质推算失败（检查 P1）' };
      Tsat = sp.TsatK; rhoG = sp.rhoG; rhoL = sp.rhoL; T1 = sp.TsatK;
    }
    g3 = guard(fin(rhoL) && rhoL > 0, '液相密度 ρ_l 必须为正 (kg/m³)'); if (g3) return g3;
    g3 = guard(fin(rhoG) && rhoG > 0, '气相密度 ρ_g 必须为正 (kg/m³)'); if (g3) return g3;
    var F = fin(v.F) ? v.F : 1;   // ω 拟合参数，缺省回退为 1

    var P1Pa = v.P1 * 1000;
    var vl = 1 / rhoL, vg = 1 / rhoG;
    var flashing = fin(T1) && fin(Tsat) ? (T1 >= Tsat) : true;
    var omega = 0.5 + 0.288 * F;
    var Gmass = Math.sqrt((2 * P1Pa * omega) / (vl * (1 - omega)));
    if (!isFinite(Gmass) || Gmass <= 0) return { ok: false, error: '临界质量流率 G 计算异常（检查 ρ_l 与 ω）' };
    var Ws = v.W / 3600;
    var A_m2 = Ws / Gmass;
    if (!isFinite(A_m2) || A_m2 <= 0) return { ok: false, error: '面积计算异常' };
    var A_mm2c = A_m2 * 1e6, A_in2c = A_mm2c / IN2MM2, d_mmc = Math.sqrt(4 * A_mm2c / Math.PI);

    var lines = [];
    lines.push('闪蒸判据：T1=' + PC.fmt(T1, 1) + ' K ' + (flashing ? '≥' : '<') + ' T_sat=' + PC.fmt(Tsat, 1) +
      ' K → ' + (flashing ? '发生闪蒸，按两相流计算' : '未闪蒸（建议改用液体模式）'));
    if (medT) lines.push('介质=' + medName + '：T_sat 由 Antoine 推算，ρ_g 由理想气体推算。');
    lines.push('ω=' + PC.fmt(omega, 3) + '；临界质量流率 G=' + PC.fmt(Gmass, 0) + ' kg/(m²·s)。');
    if (!flashing) lines.push('⚠ 当前为过冷液体，ω 法按闪蒸假设，结果偏保守，仅供估算。');

    return {
      ok: true,
      rows: [
        { label: 'ω 参数', value: omega, unit: '', disp: PC.fmt(omega, 3) },
        { label: '临界质量流率 G', value: Gmass, unit: 'kg/(m²·s)', disp: PC.fmt(Gmass, 0) + ' kg/(m²·s)' },
        { label: '要求泄放面积 A', value: A_mm2c, unit: 'mm²', disp: PC.fmt(A_mm2c, 2) + ' mm²' },
        { label: '面积(英制)', value: A_in2c, unit: 'in²', disp: PC.fmt(A_in2c, 4) + ' in²' },
        { label: '等效口径 d', value: d_mmc, unit: 'mm', disp: PC.fmt(d_mmc, 2) + ' mm' },
        { label: '推荐标准口径', value: 0, unit: '', disp: recommendOrifice(A_mm2c) }
      ],
      lines: lines
    };
  }
});
