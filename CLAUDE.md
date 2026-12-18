# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

本仓库是一个**单文件 Tampermonkey / Violentmonkey 用户脚本**，用于把 Google AI Studio（`https://aistudio.google.com/*`）的界面汉化为简体中文。核心脚本在 `google-ai-studio-zh.user.js` 中，校验与上游监控工具位于 `scripts/`，自动化流水线位于 `.github/workflows/`，其余文件（README、CHANGELOG、LICENSE）是文档。`.venv/` 属于本地环境目录，已被 gitignore，不属于发布产物。

没有打包构建系统或第三方 npm 依赖——脚本即成品，校验脚本基于原生 Node.js ESM。

## 常用命令

```bash
# 语法快速检查
node --check google-ai-studio-zh.user.js

# 完整本地校验（头部元数据、Trusted Types 安全扫描、0 重复/危险词典体检、VM 运行时回归与上游解析单测）
node scripts/validate.mjs

# 本地演练上游更新日志监控（只读干跑）
node scripts/check-upstream-updates.mjs --dry-run
```

页面真实效果验收可把脚本装进 Tampermonkey/Violentmonkey，在**已登录的真实 Chrome 窗口**访问 `aistudio.google.com` 核查，也可使用油猴菜单或 `Alt + Shift + L` 呼出内置漏翻采集面板扫描并导出新增词条。

## 发版与自动化流程

1. 修改 `google-ai-studio-zh.user.js`，在 UserScript 头部递增 `@version`。
2. 在 `CHANGELOG.md` 顶部追加对应版本条目（格式 `## X.Y.Z - YYYY-MM-DD`）。
3. 本地运行 `node scripts/validate.mjs` 确保全部校验通过后推送到 `main`。
4. `.github/workflows/ci.yml` 自动跑校验；`.github/workflows/release.yml` 在 `main` 上自动打 `vX.Y.Z` Tag 并发布附带 `google-ai-studio-zh.user.js` 资产的 GitHub Release；Greasy Fork（脚本 ID 556804）通过 Webhook 自动同步。
5. `.github/workflows/upstream-monitor.yml` 每周一自动抓取官方 `https://aistudio.google.com/docs/changelog.md`，发现晚于 `CHANGELOG.md` 顶部日期的条目时自动创建/更新带 `upstream-update` 标签的提醒 Issue。

`@version` 与 `CHANGELOG.md` 顶部版本必须完全一致；**不要**在头部重新添加 `@downloadURL` / `@updateURL`（已按 Greasy Fork 自动同步要求移除）。

## 架构

整个脚本是一个 IIFE（`google-ai-studio-zh.user.js`），使用 `@grant GM_registerMenuCommand`、`@grant unsafeWindow`、`@run-at document-idle`。注意 Google AI Studio 启用严格 Trusted Types，**严禁在脚本中使用任何 HTML 字符串注入 API**，所有 UI 仅使用标准 DOM 节点 API 构建。

### 翻译数据与动态规则

- **`translations` 与分段 `Object.assign(translations, {...})`** —— 主映射表，英文原文 → 中文，**精确匹配**（词典中禁止出现重复 key、空操作条目、弯引号 key 或高危单字/停用词）。
- **`longFormTranslations`** —— `Map` 存放超长段落示例文案，最终并入 `translations`。
- **`defaultValueTranslations`** —— `Map` 仅用于 `<textarea>` / `<input>` 默认 `value` 精确匹配，避免误改用户输入。
- **`translateModelName()` / `translatePricingLine()` / `regexReplacements`** —— 处理泛化模型标题（`Start a chat with`、`Unlock`、`Build with`、`... is now available`、`... is here` 等）、全模态与 Duplex 会话定价行、相对时间、日期、半本地化月日及页面标题。正则数组按**具体优先、宽泛殿后**排序，并带长度/标点防误伤守卫。

### 翻译引擎与内置漏翻采集

- **`lastHandledText` / `lastHandledAttrs`（`WeakMap`）** —— 比对节点与白名单属性（`aria-label`、`aria-description`、`placeholder`、`mattooltip`、`title`、`data-tooltip`、`data-after-input`、`dialoglabel`）上次处理值，支持动态更新且防止重复处理。
- **`translationCache`（`Map`，上限 `5000`）** —— 缓存查询与正则结果（含负缓存 `null`），搭配非英文字符快路径，大幅降低重复遍历开销。
- **`lookupTranslation(rawStr)`** —— 统一做空白符与弯直引号归一化后依次查询 `translationCache` → `translations` → Cookie 特例 → `translatePricingLine` → `regexReplacements`。
- **`SKIP_ELEMENT_SELECTOR` / `SKIP_TEXT_ANCESTOR_SELECTOR`** —— 保护 `SCRIPT`/`STYLE`/`CANVAS`/`PRE`/`CODE`/`.notranslate`/图标连字、编辑器、`textarea`、新版对话气泡及用户提示流与模型回复正文。
- **`MutationObserver` + SPA 路由监听** —— 32ms 防抖批处理，结合 `location.href` 变化比对、`popstate`、`hashchange` 与 `history.pushState`/`replaceState` 钩子。
- **内置漏翻采集器（`#aistudio-zh-audit-root` + `window.__aistudioZh`）** —— 默认关闭；开启后记录未翻译 UI 文本与属性，内置脱敏/噪音过滤，支持油猴菜单、`Alt + Shift + L`、`#zh-audit` 及控制台 API 导出 `.js` 词典模板和 `.json` 报告。

## 编辑翻译时的关键规则

- **所有变更提交前必须运行 `node scripts/validate.mjs`**：脚本会自动拦截重复 key、无效 `key === value`、危险短词、弯引号 key 及正则优先级回归。
- **含变量或模型名的文案优先检查是否已被 `translateModelName` / `translatePricingLine` / `regexReplacements` 泛化覆盖**，避免重复硬编码。
- 表单默认值（用户可编辑的 `value`）只加到 `defaultValueTranslations`，**不要**加到 `translations`。
