var PC = (window.PC = window.PC || {});
// 标准数据管理：导入 / 导出 / 恢复，写入 localStorage 即时覆盖内置数据（无需改源码）
// 覆盖「材料 / 介质 / 标准系数 / 管径壁厚 / 介质饱和性质」五类数据，启动时自动恢复持久化覆盖。
PC.dataManager = (function () {
  var KEY = 'pc_data_override_';
  // 数据集登记表：listForm=true 表示导出用 {dataset, meta, list} 包装
  var DATASETS = {
    materials: { listForm: true },
    fluids: { listForm: true },
    standards: { listForm: true },
    pipes: { listForm: false },
    satProps: { listForm: false }
  };
  var ORDER = ['materials', 'fluids', 'standards', 'pipes', 'satProps'];

  function targetOf(name) { return PC[name] ? PC[name] : null; }

  // 仅保留对象的非函数数据字段（剥离方法），用于备份与导出
  function stripData(obj) {
    var out = {};
    for (var k in obj) {
      if (obj.hasOwnProperty(k) && typeof obj[k] !== 'function') {
        try { out[k] = JSON.parse(JSON.stringify(obj[k])); } catch (e) {}
      }
    }
    return out;
  }
  // 将导入/恢复对象的数据字段写回目标（保留其方法）
  function applyFields(t, src) {
    for (var k in src) {
      if (src.hasOwnProperty(k) && typeof src[k] !== 'function') {
        try { t[k] = JSON.parse(JSON.stringify(src[k])); } catch (e) {}
      }
    }
  }

  // 备份内置默认值（供「恢复内置」）
  var backup = {};
  ORDER.forEach(function (name) { var t = targetOf(name); if (t) backup[name] = stripData(t); });

  // 启动时自动应用已保存的覆盖，使「一键更新」跨刷新持久生效
  function applyStored() {
    ORDER.forEach(function (name) {
      try {
        var raw = localStorage.getItem(KEY + name);
        if (raw) { var obj = JSON.parse(raw); var t = targetOf(name); if (t) applyFields(t, obj); }
      } catch (e) {}
    });
  }

  function meta(name) { var c = targetOf(name); return (c && c.meta) ? c.meta : {}; }

  function exportDS(name) {
    var c = targetOf(name); if (!c) return '{}';
    if (DATASETS[name] && DATASETS[name].listForm) {
      return JSON.stringify({ dataset: name, meta: c.meta || {}, list: c.list }, null, 2);
    }
    return JSON.stringify(stripData(c), null, 2);
  }

  function importDS(name, obj) {
    if (!DATASETS[name]) return { ok: false, error: '未知数据集 ' + name };
    var v = PC.schema.validate(name, obj);
    if (!v.ok) return v;
    var t = targetOf(name); if (!t) return { ok: false, error: '运行期数据集缺失 ' + name };
    applyFields(t, obj);
    if (obj.meta) t.meta = JSON.parse(JSON.stringify(obj.meta));
    t._updatedAt = new Date().toISOString();
    try { localStorage.setItem(KEY + name, JSON.stringify(stripData(t))); } catch (e) {}
    return { ok: true, msg: '已更新 ' + name + '（已覆盖内置并本地保存，刷新仍生效）' };
  }

  function reset(name) {
    var t = targetOf(name);
    if (t && backup[name]) { applyFields(t, backup[name]); try { localStorage.removeItem(KEY + name); } catch (e) {} }
    return true;
  }

  applyStored(); // 启动即恢复持久化覆盖
  return {
    order: ORDER,
    meta: meta,
    export: exportDS,
    import: importDS,
    reset: reset,
    listForm: function (n) { return DATASETS[n] ? DATASETS[n].listForm : false; }
  };
})();
