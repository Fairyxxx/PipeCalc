var PC = (window.PC = window.PC || {});
// 材料许用应力表（版本化，可经「标准数据管理」覆盖或一键更新）
// S 为许用应力(MPa)，按温度(℃)给出；roughness 为典型绝对粗糙度(mm)；
// E_GPa 弹性模量(GPa)；alpha 线胀系数(1/℃)
PC.materials = {
  meta: {
    standard: '内置通用参考值',
    revision: '2024.1',
    note: '典型许用应力为参考值，实际工程请以最新版规范（GB/T 150、ASME II 等）为准；可在「标准数据管理」中覆盖或导入更新。'
  },
  list: [
    { id: '20#', name: '20# 钢', roughness: 0.045, E_GPa: 206, alpha: 1.2e-5,
      S: { 20: 137, 100: 131, 150: 125, 200: 118, 250: 110, 300: 101, 350: 93, 400: 86 } },
    { id: 'Q235B', name: 'Q235B', roughness: 0.045, E_GPa: 206, alpha: 1.2e-5,
      S: { 20: 113, 100: 113, 150: 113, 200: 105, 250: 94, 300: 86 } },
    { id: '16Mn', name: 'Q345(16Mn)', roughness: 0.045, E_GPa: 206, alpha: 1.2e-5,
      S: { 20: 163, 100: 163, 150: 159, 200: 147, 250: 135, 300: 126, 350: 117, 400: 111 } },
    { id: '304', name: '06Cr19Ni10 (304)', roughness: 0.015, E_GPa: 193, alpha: 1.7e-5,
      S: { 20: 137, 100: 128, 150: 121, 200: 115, 250: 110, 300: 103, 350: 98, 400: 90, 450: 85, 500: 76 } },
    { id: '316L', name: '022Cr17Ni12Mo2 (316L)', roughness: 0.015, E_GPa: 193, alpha: 1.7e-5,
      S: { 20: 115, 100: 115, 150: 110, 200: 105, 250: 100, 300: 95, 350: 90, 400: 85, 450: 80, 500: 75 } },
    { id: '304L', name: '022Cr19Ni10 (304L)', roughness: 0.015, E_GPa: 193, alpha: 1.7e-5,
      S: { 20: 115, 100: 107, 150: 101, 200: 96, 250: 91, 300: 87, 350: 83, 400: 79, 450: 74, 500: 70 } },
    { id: '15CrMo', name: '15CrMoG (合金钢)', roughness: 0.045, E_GPa: 206, alpha: 1.3e-5,
      S: { 20: 150, 100: 144, 150: 138, 200: 135, 250: 131, 300: 127, 350: 122, 400: 116, 450: 110, 500: 102 } },
    { id: '12Cr1MoV', name: '12Cr1MoVG (合金钢)', roughness: 0.045, E_GPa: 206, alpha: 1.35e-5,
      S: { 20: 165, 100: 165, 150: 160, 200: 153, 250: 147, 300: 144, 350: 140, 400: 137, 450: 133, 500: 130, 540: 127 } }
  ],
  byId: function (id) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
    return null;
  },
  // 线性插值取某温度下的许用应力(MPa)
  getS: function (id, T) {
    var m = this.byId(id);
    if (!m) return null;
    var keys = Object.keys(m.S).map(Number).sort(function (a, b) { return a - b; });
    if (T <= keys[0]) return m.S[keys[0]];
    if (T >= keys[keys.length - 1]) return m.S[keys[keys.length - 1]];
    for (var i = 0; i < keys.length - 1; i++) {
      if (T >= keys[i] && T <= keys[i + 1]) {
        var t0 = keys[i], t1 = keys[i + 1];
        var s0 = m.S[t0], s1 = m.S[t1];
        return s0 + (s1 - s0) * (T - t0) / (t1 - t0);
      }
    }
    return null;
  }
};
