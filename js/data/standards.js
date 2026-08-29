var PC = (window.PC = window.PC || {});
// 各标准壁厚公式系数（版本化，可覆盖/更新）
// 三者公式同型 t = P·D / [2·(S·weld + P·Y)] + C，差异在焊接/质量系数符号、Y 系数表、腐蚀裕量默认值
PC.standards = {
  meta: {
    standard: '内置通用参考值',
    revision: '2024.1',
    note: 'Y 系数为参考取值，超出温度范围取最近边界值；实际请以最新版标准正文/表格为准，可覆盖或导入更新。'
  },
  list: [
    { id: 'ASME', name: 'ASME B31.3 (工艺管道)',
      weldLabel: 'E·W', weldDefault: 1.0, corrDefault: 1.5,
      Y: { 20: 0.4, 100: 0.4, 200: 0.4, 300: 0.4, 400: 0.4, 482: 0.4, 510: 0.5, 538: 0.7 },
      formula: 't = P·D / [2·(S·E·W + P·Y)] + C',
      note: 'Y 按 ASME B31.3 Table 304.1.1（铁素体钢），超出温度范围取最近边界值；E·W 为纵向焊接接头质量系数×焊缝强度折减系数。' },
    { id: 'GB', name: 'GB/T 20801 · GB 50316',
      weldLabel: 'φ', weldDefault: 1.0, corrDefault: 1.5,
      Y: { 20: 0.4, 100: 0.4, 200: 0.4, 300: 0.4, 380: 0.4, 400: 0.4 },
      formula: 'δ = P·D / [2·(S·φ + P·Y)] + C',
      note: '钢制管道 Y 一般取 0.4（≤380℃）；C 为厚度附加量（负偏差+腐蚀裕量）。' },
    { id: 'SHT', name: 'SH/T 3059 (石油化工管道)',
      weldLabel: 'φ', weldDefault: 1.0, corrDefault: 2.0,
      Y: { 20: 0.4, 100: 0.4, 200: 0.4, 300: 0.4, 380: 0.4 },
      formula: 't = P·D / [2·(S·φ + P·Y)] + C',
      note: '石化管道腐蚀裕量 C 通常取 2.0 mm。' }
  ],
  byId: function (id) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
    return null;
  },
  // 按温度线性插值取 Y 系数，越界取边界
  getY: function (id, T) {
    var s = this.byId(id);
    if (!s) return 0.4;
    var keys = Object.keys(s.Y).map(Number).sort(function (a, b) { return a - b; });
    if (T <= keys[0]) return s.Y[keys[0]];
    if (T >= keys[keys.length - 1]) return s.Y[keys[keys.length - 1]];
    for (var i = 0; i < keys.length - 1; i++) {
      if (T >= keys[i] && T <= keys[i + 1]) {
        var t0 = keys[i], t1 = keys[i + 1];
        return s.Y[t0] + (s.Y[t1] - s.Y[t0]) * (T - t0) / (t1 - t0);
      }
    }
    return 0.4;
  }
};
