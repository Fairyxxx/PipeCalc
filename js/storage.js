var PC = (window.PC = window.PC || {});
// 计算历史：localStorage 读写，最多保留 50 条
PC.storage = (function () {
  var KEY = 'pc_history';
  var MAX = 50;
  function list() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return [];
      var a = JSON.parse(raw);
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function add(item) {
    try {
      var a = list();
      a.unshift(item);
      if (a.length > MAX) a = a.slice(0, MAX);
      localStorage.setItem(KEY, JSON.stringify(a));
    } catch (e) {}
  }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  return { list: list, add: add, clear: clear };
})();

// 工况方案：命名保存、对比、删除
PC.scenarios = (function () {
  var SKEY = 'pc_scenarios';
  var MAX = 30;
  function list() {
    try { var raw = localStorage.getItem(SKEY); if (!raw) return []; var a = JSON.parse(raw); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function save(item) {
    try {
      var a = list();
      item.id = (Date.now() + '-' + Math.floor(Math.random() * 1e4));
      item.time = new Date().toLocaleString();
      a.unshift(item);
      if (a.length > MAX) a = a.slice(0, MAX);
      localStorage.setItem(SKEY, JSON.stringify(a));
      return item;
    } catch (e) { return null; }
  }
  function del(id) {
    try { var a = list().filter(function (x) { return x.id !== id; }); localStorage.setItem(SKEY, JSON.stringify(a)); } catch (e) {}
  }
  function clearAll() { try { localStorage.removeItem(SKEY); } catch (e) {} }
  return { list: list, save: save, del: del, clearAll: clearAll };
})();
