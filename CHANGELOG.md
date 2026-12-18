# Changelog

## 4.2.0 - 2026-12-18

- 全面补齐工作台漏翻与悬浮提示：涵盖思考深度「极高」等下拉项提示、切换模型确认弹窗、解锁模型订阅/结算弹窗、实时语音库（2,000+ 音色筛选与分类）、语音合成与视频/图像参数菜单、Build 应用模板及控制台提示。
- 补全 6 张新版模型卡片描述（Gemini Decision 1/2、Nano Banana 3、Gemini Transcribe 1 / Live 1、Gemini Live Duplex 1）与 4 条“新功能”卡片说明，并修复被页面拆分的多节点文案（如云端硬盘访问提示、数据使用政策与用量提示）。
- 统一“思考深度”术语并修正部分已有提示的排版与误翻（如 `Build with Gemini anywhere`）。
- 优化悬浮提示、下拉选项与确认弹窗的即时翻译机制，消除悬停或弹出时的英文闪烁。

## 4.1.1 - 2026-12-18

- 保留 `Deep Research` 与 `Antigravity Agent` 产品专名（如 `Deep Research 预览版`、`Antigravity Agent 预览版`），使模型选择列表与全英文专名风格一致。
- 修复模型标题括号内连字符日期（如 `Apr-21-2026`）未转换为中文日期的问题，统一显示为 `2026年4月21日`。

## 4.1.0 - 2026-12-18

- 适配 2026-12 新版模型与界面：新增 Gemini 4 Neon、Gemini Live 1 / Live Duplex 1、Gemini Decision 2、Nano Banana 3、Lyria 4、Genie 4、Gemini Transcribe 1、新版「对话布局（气泡 / 经典）」设置、冰湖特效开关、智能体控制台与新版应用画廊文案。
- 清理并重构词典与正则引擎：去除 26 处重复与冲突词条、高危短词及冗余模板条目，泛化模型卡片/解锁提示/停用通知与全量定价行匹配，并强化新版对话气泡与音乐提示流的文本保护。
- 新增内置漏翻采集与导出工具（默认关闭，支持油猴菜单或 `Alt + Shift + L` 呼出）：自动过滤账号/密钥/模型 ID 等敏感与噪音信息，支持一键复制或导出词典模板与 JSON 报告。
- 新增零依赖本地校验脚本与 GitHub Actions 自动化流程：支持自动校验发版并附带脚本资产创建 GitHub Release，同时每周定时巡检官方更新日志并自动创建更新提醒 Issue。

## 4.0.0 - 2026-11-16

- 全面适配 2026-11 登录态工作台新版模型与界面：Gemini 4 Hydrogen / Carbon / Argon、Gemini Omni 1.2 / 1.1 视频、Nano Banana 2.1 / 2 Lite、Gemini 3.8 Flash / TTS / Live、Gemini Decision 1、Robotics-ER 2、Lyria 3.5 及 Gemma 4。
- 补齐托管代理（Antigravity Agent / Deep Research）环境来源挂载、网络白名单配置、单次会话 Token 上限弹窗、命令面板（`Ctrl + /`）、Build `Default / Plan / Max` 构建模式及 `Interactions API` 弹窗文案。
- 新增通用定价行解析函数 `translatePricingLine`（支持限时优惠截止日期、星号分隔、大小写兼容及单边价格）与半本地化发布日期（如 `11月 13, 2026`）转换。
- 重构核心汉化引擎：改用 `WeakMap` 值比对修复 `characterData` 动态文本更新漏翻；保护 `.material-symbols-outlined` / `.google-symbols` 图标连字、`textarea` 输入内容及 `ms-chat-turn ms-cmark-node` 模型回复正文；移除首屏 1000ms 延迟并支持 SPA 路由与页面标题同步汉化。

## 3.7.6 - 2026-05-06

- 补齐左下角"新功能"悬浮弹窗中 3 个新增条目标题与描述：Antigravity Agent Preview、Gemini 3.5 Flash、Gemini 3.1 Flash Lite GA。
- 补齐代理页面免责声明、环境设置（Environment / Sources / Network 等）区域漏翻。
- 补齐"构建APP"页面中 Build an Android app、Contacts 等建议按钮文案。
- 补齐 404 页面（Page not found）及资料库入口文案。

## 3.7.4 - 2026-05-02

- 深入补齐 `generate-speech` TTS 页面：逐一点击快速模板后出现的场景、示例上下文、语音片段、添加语音片段、播放器、发言者设置、语音设置等界面文案。
- 对 TTS 默认模板中的已知示例值做精确匹配汉化，避免影响用户自行输入的内容。

## 3.7.3 - 2026-05-02

- 补齐 `generate-speech` / Gemini TTS 页面可见漏翻：页面主标题、快速模板、8 个语音模板标题与描述、模型卡片标题、Speaker settings 等。
- 按用户要求改用已运行的主 Chrome 窗口检查页面，不再使用临时 Chrome profile 调试该页面。

## 3.7.2 - 2026-05-02

- 补齐模型探索首页卡片页漏翻：Explore Google models、Code and Chat、Speech and Music、实时卡片描述等。
- 补充模型列表中的 Release date、图像/视频/歌曲输出价格等动态文案。

## 3.7.1 - 2026-05-02

- 新增 AI Studio 2026-05 可见页面巡检补翻。
- 补齐左下角“新功能”弹层、账号区域、设置菜单、Build with Agents、Deep Research Agents、Prompt Manager 等文案。
- 新增 `aria-description` 翻译支持，补充 tooltip / placeholder / title 覆盖。
- 增加 GitHub homepage/support metadata，便于开源维护和后续 Greasy Fork 同步。
