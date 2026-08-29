var PC = (window.PC = window.PC || {});
// 导入数据集的校验规则（结构校验，保证一键更新不会写入脏数据）
// 签名：validate(name, obj) —— name 决定数据集形态
PC.schema = {
  validate: function (name, obj) {
    if (!obj || typeof obj !== 'object') return { ok: false, error: '不是合法的 JSON 对象' };

    // 管径/壁厚表（对象形态）
    if (name === 'pipes') {
      if (!Array.isArray(obj.dnSeries)) return { ok: false, error: 'pipes 需含 dnSeries 数组' };
      if (!obj.dims || typeof obj.dims !== 'object') return { ok: false, error: 'pipes 需含 dims 对象' };
      for (var k in obj.dims) {
        if (!obj.dims[k].od || typeof obj.dims[k].sch !== 'object')
          return { ok: false, error: 'pipes.dims[' + k + '] 需含 od 与各档 sch' };
      }
      return { ok: true };
    }
    // 介质饱和性质（对象形态）
    if (name === 'satProps') {
      if (!obj.list || typeof obj.list !== 'object') return { ok: false, error: 'satProps 需含 list 对象' };
      return { ok: true };
    }

    // 其余为 list 形态（materials / fluids / standards）
    if (!Array.isArray(obj.list)) return { ok: false, error: 'list 必须是数组' };
    if (name === 'materials') {
      for (var i = 0; i < obj.list.length; i++) {
        var m = obj.list[i];
        if (!m.id || !m.name) return { ok: false, error: '第 ' + (i + 1) + ' 条材料缺少 id / name' };
        if (!m.S || typeof m.S !== 'object') return { ok: false, error: '材料 ' + m.id + ' 缺少许用应力表 S' };
      }
    } else if (name === 'fluids') {
      for (var j = 0; j < obj.list.length; j++) {
        var f = obj.list[j];
        if (!f.id || !f.name) return { ok: false, error: '第 ' + (j + 1) + ' 条介质缺少 id / name' };
        if (!isFinite(f.rho) || !isFinite(f.mu)) return { ok: false, error: '介质 ' + f.id + ' 缺少 rho / mu' };
      }
    } else if (name === 'standards') {
      for (var s = 0; s < obj.list.length; s++) {
        var st = obj.list[s];
        if (!st.id || !st.name) return { ok: false, error: '第 ' + (s + 1) + ' 条标准缺少 id / name' };
        if (!st.formula) return { ok: false, error: '标准 ' + st.id + ' 缺少 formula' };
      }
    }
    return { ok: true };
  }
};
