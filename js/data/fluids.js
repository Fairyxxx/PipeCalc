var PC = (window.PC = window.PC || {});
// 常用介质物性（版本化，可覆盖/更新）
// rho 密度(kg/m³)；mu 动力粘度(Pa·s)；lambda 导热系数(W/(m·K))
PC.fluids = {
  meta: {
    standard: '内置通用参考值',
    revision: '2024.1',
    note: '典型物性为参考值，实际以工况为准；粘度随温度显著变化，可在「标准数据管理」中覆盖或导入更新。'
  },
  list: [
    { id: 'water20', name: '水 (20℃)', rho: 998, mu: 1.002e-3, lambda: 0.60 },
    { id: 'water80', name: '水 (80℃)', rho: 972, mu: 0.355e-3, lambda: 0.67 },
    { id: 'steam1MPa', name: '饱和蒸汽 (1MPa)', rho: 5.15, mu: 1.4e-5, lambda: 0.05 },
    { id: 'air20', name: '空气 (20℃)', rho: 1.205, mu: 1.81e-5, lambda: 0.026 },
    { id: 'diesel', name: '柴油 (常温)', rho: 850, mu: 4e-3, lambda: 0.13 },
    { id: 'lubeoil', name: '润滑油 (40℃)', rho: 880, mu: 0.05, lambda: 0.14 },
    { id: 'ammonia', name: '液氨 (20℃)', rho: 610, mu: 1.3e-4, lambda: 0.52 },
    { id: 'crudeoil', name: '原油 (常温)', rho: 850, mu: 8e-3, lambda: 0.13 }
  ],
  byId: function (id) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
    return null;
  }
};
