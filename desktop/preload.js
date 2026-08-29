'use strict';

// 预加载脚本：渲染进程为纯前端，不向其暴露任何 Node / Electron 内部 API。
// 计算引擎仅使用浏览器能力（localStorage 等），无需 Node 接口。
// 这里仅暴露极小的版本信息，便于「关于」展示。
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('__pcDesktop', {
  version: require('./package.json').version
});
