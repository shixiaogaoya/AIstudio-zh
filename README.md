# Google AI Studio 汉化脚本

一个用于汉化 [Google AI Studio](https://aistudio.google.com/) 的 Tampermonkey / Violentmonkey 用户脚本。本仓库基于上游 [izscc/AIstudio-zh](https://github.com/izscc/AIstudio-zh) 维护升级，持续适配新版登录态工作台界面。

## 安装

- **Greasy Fork（推荐，自动同步更新）**：<https://greasyfork.org/zh-CN/scripts/605783>
- **GitHub 最新 Release 一键安装（自动跟随最新版本）**：<https://github.com/shixiaogaoya/AIstudio-zh/releases/latest/download/google-ai-studio-zh.user.js>
- **GitHub Raw 主分支直装（随 `main` 自动更新）**：<https://raw.githubusercontent.com/shixiaogaoya/AIstudio-zh/main/google-ai-studio-zh.user.js>
- **历史版本归档**：<https://github.com/shixiaogaoya/AIstudio-zh/releases>

> 提示：以上前三种安装入口均可自动检查更新；请勿从带具体版本号的 Release 附件链接（如 `/releases/download/v4.1.0/...`）安装或本地手动新建粘贴，以免后续无法自动更新。

## 本次覆盖重点

- AI Studio 登录态新版工作台：Playground（气泡 / 经典布局与冰湖特效）、Build Apps（`Default / Plan / Max` 模式、应用画廊与产物区）、Live 实时音视频、Speech、Music、History、Agent 控制台、API Keys / Dashboard 与命令面板（`Ctrl + /`）。
- 2026-12 新版模型与模态：Gemini 4 Neon / Hydrogen / Carbon、Gemini Live 1 / Live Duplex 1、Gemini Decision 1 / 2、Nano Banana 3 / 2.1、Lyria 4 / 3.5、Genie 4、Gemini Omni 1.2、Gemini Transcribe 1、Robotics-ER 2、Gemma 4 及托管代理（Antigravity Agent / Deep Research）。
- 动态日期、Token、层级、全模态与会话分钟定价行、模型停用公告、安全设置、网络白名单与用量等常见 UI 文案。

## 内置漏翻采集工具

脚本内置默认关闭的零侵入漏翻采集面板，方便在界面改版时快速定位遗漏的英文文案：

- 点击脚本管理器扩展菜单中的 **「打开/关闭 漏翻采集面板」**，或在页面内按 `Alt + Shift + L` 呼出右下角悬浮面板。
- 支持一键扫描当前页面、实时采集动态弹窗漏翻、自动脱敏过滤（跳过邮箱、网址、密钥、模型 ID 及文档正文），并支持复制或下载 `.js` 词典模板与 `.json` 报告。

## 本地校验与自动发版

- **本地校验**（需 Node.js）：

  ```bash
  node --check google-ai-studio-zh.user.js
  node scripts/validate.mjs
  ```

- **发版流程**：
  1. 修改 `google-ai-studio-zh.user.js` 并递增 `@version`。
  2. 在 `CHANGELOG.md` 顶部追加同版本号记录。
  3. 推送到 `main` 分支后，GitHub Actions 会自动校验、打 `v<version>` Tag 并发布附带脚本文件的 GitHub Release，同时触发 Greasy Fork Webhook 同步。
- **每周上游监控**：GitHub Actions 每周一自动巡检 Google 官方 Release Notes，检测到新增更新时自动在仓库创建提醒 Issue。

## 许可证

MIT
