# 桌面版（Electron）

本目录是「化工管道计算助手 PipeCalc」的**桌面版**封装，复用仓库根目录的纯前端计算引擎，**不重复任何计算代码**。

- 主进程 `main.js` 通过 `BrowserWindow.loadFile('../index.html')` 直接加载 Web 版页面；
- 渲染进程保持纯前端（不暴露 Node API），计算引擎与 Web 版完全一致；
- 历史记录、工况方案、标准数据一键更新在桌面环境下照常工作（基于 `localStorage`）。

## 环境要求

- [Node.js](https://nodejs.org/) ≥ 18（构建/运行 Electron 需要）
- 操作系统：Windows / macOS / Linux

## 安装与运行（开发模式）

```bash
# 在 desktop/ 目录下
npm install        # 安装 electron 等依赖（首次较慢）
npm start          # 启动桌面窗口
```

## 打包为可分发包

```bash
npm run pack            # 仅打包到 dist/ 目录（不生成安装器）
npm run dist:portable   # 仅生成单文件便携版 .exe（Windows，无需 nsis）
npm run dist            # 生成平台安装包（win: nsis 安装包 + portable 单文件；mac: dmg；linux: AppImage）
```

- **portable 单文件**：`dist/化工管道计算助手 PipeCalc-1.0.0-win-x64-portable.exe`，双击即用、免安装，适合直接分享/下载。
- **nsis 安装包**：`dist/化工管道计算助手 PipeCalc-1.0.0-win-x64-setup.exe`，引导式安装版。

> 本地若无法联网下载 Electron/nsis 二进制（如离线/镜像缺失），可改用国内镜像：
> `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm install`
> 然后 `npm run dist:portable` 仅产出单文件版（无需 nsis）。

打包配置见 `package.json` 的 `build` 字段；`files` 已包含根目录的 `index.html`、`css/`、`js/`，确保桌面包内含完整计算引擎。

## 自动发版（GitHub Releases）

仓库根 `.github/workflows/release.yml` 会在推送 `v*` 标签时，在 GitHub Windows Runner 上自动构建 Windows `.exe`，并用 `softprops/action-gh-release` 上传为 Release 资产（右侧「Releases」即可下载）：

```bash
git tag v1.0.0
git push origin v1.0.0     # 触发 Actions，右侧 Releases 出现两个 .exe
```

- 无需本地环境、无需配置密钥：GitHub Runner 可直接下载 Electron 与 nsis 二进制；`GITHUB_TOKEN` 由 Actions 自动提供。
- 发布的资产包含 `*-win-x64-portable.exe`（免安装单文件）与 `*-win-x64-setup.exe`（安装版）。


## 目录说明

| 文件 | 作用 |
|---|---|
| `main.js` | Electron 主进程，创建窗口并加载 `../index.html` |
| `preload.js` | 预加载脚本（仅暴露版本号，不暴露 Node API） |
| `package.json` | 依赖与打包配置 |

> 说明：计算结果受内置数据与公式近似限制，重要工况请以最新规范与物性手册复核。
