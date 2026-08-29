var PC = (window.PC = window.PC || {});
// 单位换算：内部统一使用 SI（m, kg/m³, Pa·s, Pa, m/s, m³/s, ℃, W）
PC.units = {
  m3hToM3s: function (q) { return q / 3600; },
  m3sToM3h: function (q) { return q * 3600; },
  mmToM: function (v) { return v / 1000; },
  mToMm: function (v) { return v * 1000; },
  MPaToPa: function (p) { return p * 1e6; },
  PaToMPa: function (p) { return p / 1e6; },
  kPaToPa: function (p) { return p * 1000; },
  PaToKPa: function (p) { return p / 1000; },
  CtoK: function (t) { return t + 273.15; }
};
