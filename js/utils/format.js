var PC = (window.PC = window.PC || {});
// 安全数值格式化：NaN/Infinity/越界统一显示为 —，避免界面出现无意义结果
PC.fmt = function (v, d) {
  if (d === undefined) d = 4;
  if (v === null || v === undefined || !isFinite(v)) return '—';
  if (v !== 0 && (Math.abs(v) >= 1e6 || Math.abs(v) < 1e-4)) return v.toExponential(3);
  var r = Math.round(v * Math.pow(10, d)) / Math.pow(10, d);
  return String(r);
};
PC.clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
