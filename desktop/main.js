'use strict';

// 化工管道计算助手 — 桌面版主进程
// 直接加载仓库根目录的纯前端页面（../index.html），复用同一套计算引擎，零重复代码。
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: '化工管道计算助手 PipeCalc',
    backgroundColor: '#f5f7fa',
    webPreferences: {
      // 渲染进程保持纯前端：不暴露 Node API，仅通过 preload 暴露最小化信息
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.loadFile(path.join(__dirname, '..', 'index.html'));

  // 调试时取消下一行注释即可打开开发者工具
  // win.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  // macOS 上保留菜单栏，其余平台退出
  if (process.platform !== 'darwin') app.quit();
});
