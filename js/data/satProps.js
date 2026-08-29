var PC = (window.PC = window.PC || {});
// 介质饱和性质（版本化，可经「标准数据管理」覆盖或一键更新）
// 用于安全阀两相流/闪蒸判据的自动物性填充；密度为典型参考值。
// Antoine 形式为 Tc = B/(A - log10(P_mmHg)) - C（℃），P 为绝压换算 mmHg。
PC.satProps = {
  meta: {
    standard: '内置通用参考值',
    revision: '2024.2',
    note: '饱和性质近似：水用 Antoine(两段)；氨/丙烷/丙烯用 Antoine 参考常数。密度取典型参考值。用于闪蒸/安全阀估算，精确设计以物性手册为准（可一键更新覆盖）。'
  },
  list: {
    water: { name: '水', M: 18.015, rhoL: 958,
      antoine: [ { A: 8.07131, B: 1730.63, C: 233.426, pmax: 101.325 },
                 { A: 8.14019, B: 1810.94, C: 244.485, pmax: Infinity } ] },
    ammonia: { name: '氨', M: 17.031, rhoL: 605,
      antoine: [ { A: 7.55466, B: 1002.71, C: 247.885, pmax: Infinity } ] },
    propane: { name: '丙烷', M: 44.097, rhoL: 500,
      antoine: [ { A: 6.80398, B: 803.81, C: 246.51, pmax: Infinity } ] }
  },
  // 由绝压 P(kPa) 求饱和温度(K)
  tsatK: function (id, P_kPa) {
    var m = this.list[id]; if (!m) return NaN;
    var Pm = P_kPa * 7.50062; if (!(Pm > 0)) return NaN;
    var set = null;
    for (var i = 0; i < m.antoine.length; i++) { if (P_kPa <= m.antoine[i].pmax) { set = m.antoine[i]; break; } }
    if (!set) return NaN;
    var Tc = set.B / (set.A - Math.log10(Pm)) - set.C;   // ℃
    if (!isFinite(Tc)) return NaN;
    return Tc + 273.15;
  },
  // 返回某绝压下的饱和物性
  props: function (id, P_kPa) {
    var m = this.list[id]; if (!m) return null;
    var Ts = this.tsatK(id, P_kPa); if (!isFinite(Ts)) return null;
    var rhoG = (P_kPa * 1000 * m.M) / (8.314 * Ts);        // 理想气体
    return { TsatK: Ts, rhoL: m.rhoL, rhoG: rhoG, M: m.M };
  },
  byId: function (id) { return this.list[id] || null; }
};
