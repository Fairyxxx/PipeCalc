# 化工管道计算助手 PipeCalc

![License](https://img.shields.io/badge/license-MIT-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-blue.svg)
![Modules](https://img.shields.io/badge/modules-9-brightgreen.svg)
![CI](https://img.shields.io/badge/CI-check-blue.svg)

> 纯前端、零后端的**化工管道工程计算**工具。覆盖管径/流速/流量、雷诺数、摩擦系数、管道压降、壁厚强度校核、保温热损、泵与 NPSH、热膨胀补偿、两相流/安全阀等 9 类计算；支持 GB/T、ASME B31.3、SH/T·HG/T 多标准切换；内置材料许用应力与介质物性表，可一键更新。

---

## ✨ 特性

| 类别 | 模块 |
|---|---|
| 基础计算 | 管径·流速·流量互算、雷诺数与流态、摩擦系数（Colebrook 有界迭代） |
| 压降 | 沿程 + 局部阻力、总压降与允许压降校核、标准口径选型反推 |
| 强度 | 直管壁厚·强度校核（ASME / GB / SH 三标准切换） |
| 扩展 | 保温·热损失·伴热估算、泵扬程·功率·NPSH 汽蚀校核、热膨胀·自然补偿 |
| 安全 | 两相流·安全阀泄放（API 520 气体/液体 + DIERS ω 法两相流，API 526 口径反选） |

- **多标准切换**：壁厚等公式支持 ASME B31.3 / GB/T / SH·HG 切换，经验系数可覆盖。
- **标准一键更新**：材料、介质、标准系数、管径壁厚、介质饱和性质五类数据全部**版本化**，可在「标准数据管理」面板导入/导出/在线编辑/恢复，标准升版无需改代码。
- **必出结果 + 性能兜底**：所有迭代有界（上限 60 次）、输入护栏、NaN/∞ 归并为「无解/请检查输入」，界面永不挂起。
- **历史与方案**：自动记录计算历史；支持将工况「保存为方案」并横向对比。

---

## 📁 目录结构

```text
.
├── index.html              # Web 版入口（浏览器双击即用）
├── css/
│   └── style.css           # 工程工具风样式（响应式、浅色主题）
├── js/
│   ├── utils/              # 单位换算、数值格式化（NaN 兜底）
│   ├── data/               # 材料/介质/标准系数/管径壁厚/饱和性质 + 一键更新
│   ├── calc/               # 9 个计算模块
│   ├── storage.js          # 计算历史 + 工况方案（localStorage）
│   └── main.js             # 主控制器（标签/表单/结果/数据面板）
├── desktop/                # 桌面版（Electron 包装，见 desktop/README.md）
├── scripts/
│   └── check.js            # 静态 + 计算引擎冒烟校验（CI 用）
├── .github/workflows/      # GitHub Actions CI
├── README.md
├── LICENSE
└── .gitignore
```

---

## 🚀 快速开始

### Web 版（零依赖）

直接用浏览器打开根目录的 `index.html` 即可使用，无需服务器、无需构建。

### 桌面版（Electron）

参见 [`desktop/README.md`](desktop/README.md)：

```bash
cd desktop
npm install
npm start
```

---

## 🔧 标准数据一键更新

本项目遵循**「数据 / 算法解耦」**原则：所有标准相关数据集中、版本化、可替换。

1. 在界面顶部「标准数据」面板，可**导出当前数据**（JSON 备份）或**在线编辑**单条记录；
2. 标准升版时，将新标准数据按固定 schema 导出/制作成 JSON，在面板中**导入**即完成更新（写入 `localStorage` 覆盖内置，刷新仍生效）；
3. 可在「标准数据」面板**恢复内置默认值**。

数据 schema 校验位于 `js/data/schema.js`；数据集登记表与导入/导出逻辑位于 `js/data/dataManager.js`。

---

## 🛡️ 计算健壮性保证

- **迭代有界**：Colebrook-White 等隐式方程带最大迭代次数与收敛容差，超限自动回退显式公式（Haaland / Swamee-Jain），保证一定有 λ 输出。
- **输入护栏**：非负性、非零分母、物理合理区间前置校验；非法输入直接返回明确错误，不进入计算。
- **结果兜底**：每个计算统一返回 `{ ok, rows, lines, error }`；出现 NaN/∞ 时归并为「无解/超出适用范围」，界面永远有可见反馈。
- **单次计算 < 毫秒级**，同步执行，不阻塞页面。

---

## 🧪 开发与测试

仓库内置 `scripts/check.js`，对计算引擎做静态 + 冒烟校验（不依赖浏览器），可在 CI 中直接运行：

```bash
node scripts/check.js
```

校验内容：

1. 9 个模块加载且计算契约良构（不抛异常、结果有限或返回明确错误）；
2. 关键工况数值合理性（管径互算、摩擦系数收敛、安全阀面积与口径反选等）；
3. 边界输入返回 `ok=false`（不抛异常、不挂起）；
4. 标准数据导入/导出往返一致；
5. 介质饱和性质（Antoine）与标准管径选型反推。

GitHub Actions 工作流见 `.github/workflows/check.yml`，在 push / PR 时自动运行上述校验。

---

## 📦 下载（GitHub Releases）

仓库右侧 **Releases** 提供 Windows 可直接下载运行的 `.exe`：

- **便携式（portable）**：`化工管道计算助手 PipeCalc-*-win-x64-portable.exe`，双击即用、免安装；
- **安装包（nsis）**：`化工管道计算助手 PipeCalc-*-win-x64-setup.exe`，引导式安装。

发布由 GitHub Actions 自动完成（见 `.github/workflows/release.yml`）：推送 `v*` 标签即触发，在 GitHub Windows Runner 上自动构建，并用 `softprops/action-gh-release` 把两个 `.exe` 作为 Release 资产上传到右侧 **Releases**。无需本地环境、无需配置密钥。本地手动构建（见 [`desktop/README.md`](desktop/README.md)）：

```bash
cd desktop
npm install
npm run dist:portable     # 仅产出单文件 portable .exe（无需 nsis）
# 或 npm run dist          # 同时产出 nsis 安装包 + portable（需要 nsis 二进制）
```

打 tag 发版（在 GitHub 上自动出包）：

```bash
git tag v1.0.0
git push origin v1.0.0     # 触发 Actions，Releases 出现两个 .exe
```

---

## 📄 许可证

[MIT](LICENSE) © 2026 PipeCalc
