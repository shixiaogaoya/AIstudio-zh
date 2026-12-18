// ==UserScript==
// @name         Google AI Studio 汉化脚本
// @namespace    https://github.com/shixiaogaoya
// @version      4.2.0
// @description  对 Google AI Studio 登录态工作台进行全面汉化与性能优化，适配 2026-12 新版模型（Gemini 4 Neon/Hydrogen/Carbon、Live 1、Decision 2、Lyria 4、Nano Banana 3、Genie 4、Transcribe 1）与气泡布局，内置漏翻采集导出工具。
// @author       shixiaogaoya
// @match        https://aistudio.google.com/*
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @run-at       document-idle
// @license      MIT
// @homepageURL  https://github.com/shixiaogaoya/AIstudio-zh
// @supportURL   https://github.com/shixiaogaoya/AIstudio-zh/issues
// ==/UserScript==

(function () {
    'use strict';

    const pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const SCRIPT_VERSION = '4.2.0';
    const MAX_CACHE_SIZE = 5000;
    const AUDIT_STORAGE_KEY = 'aistudio_zh_audit';
    const AUDIT_MAX_ENTRIES = 600;

    // 专有名词与固定技术标识符（不视为漏翻）
    const AUDIT_IGNORED_TERMS = new Set([
        'EchoPaths', 'Flash UI', 'Google Antigravity', 'Gemini 95', 'import map',
        'esm.sh', 'Top-K', 'Veo 3.1', 'React (TypeScript)', 'Nano Banana Pro',
        'gemini-3-pro-preview', 'Imagen 4', 'Imagen 4 Ultra', 'Veo 2',
        'Gemini 2.0 Flash', 'Gemini 2.5 Pro', 'Angular (TypeScript)', 'Gemini',
        'Google', 'Google Tasks', 'Google Chat', 'Google Forms', 'Google Keep',
        'Google Meet', 'Google AI Studio', 'AI Studio', 'Gemini 4', 'Nano Banana',
        'Gemini 4 Neon', 'Gemini 4 Hydrogen', 'Gemini 4 Carbon', 'Gemini 4 Argon',
        'Gemini Live 1', 'Gemini Live Duplex 1', 'Gemini 4 Live',
        'Gemini 4 Live Translate', 'Gemini Decision 1', 'Gemini Decision 2',
        'Gemini Transcribe 1', 'Gemini Transcribe Live 1', 'Nano Banana 3',
        'Nano Banana 2.1', 'Nano Banana 2', 'Nano Banana 2 Lite',
        'Gemini Omni 1.2 Flash', 'Gemini 3.8 Flash', 'Lyria 4', 'Lyria 3.5',
        'Genie 4', 'Fola', 'Antigravity', 'Android', 'GitHub', 'Cloud Run',
        'Firestore', 'Google AdSense', 'WebRTC', 'WebSocket', 'WebGL', 'WebGL2', 'Three.js',
        'API', 'SDK', 'CLI', 'URL', 'PDF', 'JSON', 'HTML', 'CSS', 'RPM',
        'TPM', 'RPD', 'UTC', 'OK', 'MCP', 'Ctrl', 'Cmd', 'Shift', 'Alt',
        'Enter', 'Tab', 'Esc', 'Option', '24fps', '360p', '720p', '1080p',
        '4K', '2K', '1K', '0.5K', '1H', '6C', '10Ne', '22Ti'
    ]);

    // 记录已处理文本节点与元素属性的最近值，避免重复处理并支持动态内容更新
    const lastHandledText = new WeakMap();
    const lastHandledAttrs = new WeakMap();

    // 翻译结果缓存（支持负缓存 null，超出上限自动清理）
    const translationCache = new Map();

    // 翻译映射表 (英文 -> 中文)
    const translations = {
        // --- 应用界面新增 ---
        "Continue to the app": "继续前往应用",
        "Jump back in": "重新载入",
        "Try in Playground": "在实验室中尝试",
        "Explore Gemini models": "探索 Gemini 模型",
        "Start building": "开始创作",
        "Vibe code an app": "用 Vibe 编写一个应用",
        "Start a chat with a model": "开始与模型对话",
        "Create an API key": "创建 API 密钥",
        "View keyboard shortcuts": "查看快捷键",
        "Recent activity": "最近活动",
        "Chat session": "聊天会话",
        "Explore other models in the playground": "在 Playground 中探索其他模型",
        "See all available models": "查看所有可用模型",
        "View a list of keyboard shortcuts": "查看快捷键列表",
        "Open command palette": "打开命令面板",
        "Open the command palette anywhere": "在任意位置打开命令面板",
        "View mode": "查看模式",
        "New session": "新会话",
        "Microphone": "麦克风",
        "Screen": "屏幕",
        "Start screen sharing": "开始共享屏幕",
        "Start stream to share screen": "启动实时流后即可共享屏幕",
        "Insert assets such as images, folders, files, or audio": "插入图片、文件夹、文件或音频等素材",
        "To change tools, clear the chat and start a new stream first": "如需更改工具，请先清空聊天并启动新的实时流。",
        "To change this setting, disconnect the stream first.": "如需更改此设置，请先断开当前实时流。",
        "Restart stream": "重新启动实时流",
        "Vibe coding session": "Vibe 编码会话",
        "Google AI models may make mistakes, so double-check outputs.": "Google AI 模型可能会出错，请务必核对输出。",
        "Try Gemini's natural, real-time dialogue experience, with audio and video inputs": "尝试 Gemini 的自然、实时对话体验，带有音频和视频输入",
        "Explore and co-develop apps": "探索与共创APP",
        "See Gemini in action with interactive, open source examples": "在交互式、开源示例中查看 Gemini 的实际应用",
        "Generate current, verifiable responses from Gemini using Google Search": "使用 Google 搜索生成来自 Gemini 的当前且可验证的回答",
        "Quickstart with Gemini API": "快速入门 Gemini API",
        "Explore guides and examples in the Gemini API Cookbook on GitHub": "在 GitHub 上探索 Gemini API 手册中的指南和示例",
        "Resume chat": "继续聊天",
        "Convert text to speech with lifelike realism using Gemini TTS.": "使用 Gemini TTS 将文本转化为具有逼真度的语音。",
        "Saining Xie on World Models": "谢赛宁谈世界模型",
        "Report legal issue": "报告法律问题",
        "Gemini 3 Flash Preview": "Gemini 3 Flash 预览版",
        "Our most intelligent model built for speed, combining frontier intelligence with superior search and grounding.": "我们最智能的模型兼具速度，将前沿智能与卓越的搜索和基础能力相结合。",
        "This app was developed by another user. Be cautious and only continue with apps you trust. Don't share personal or sensitive information, such as passwords or payment details. Anyone with this public link can access and edit shared data.": "此应用由其他用户开发。请谨慎行事，仅继续使用您信任的应用。不要分享个人信息或敏感信息，例如密码或支付详情。拥有此公共链接的任何人均可访问和编辑共享数据。",
        "This app is from another developer": "这个应用来自另一个开发者",
        "Allow this app to request access to:": "允许此应用请求访问：",
        "The app may not work properly without these permissions.": "缺少这些权限，应用可能无法正常工作。",
        "Geographic location": "地理位置",
        "Insert images, videos, audio, or files": "插入图片、视频、音频或文件",
        "No data available": "暂无数据",
        "Veo Requests per model": "每个模型的 Veo 请求数",
        "Imagen Requests per model": "每个模型的 Imagen 请求数",
        "400 BadRequest": "400 错误请求",
        "429 TooManyRequests": "429 请求过于频繁",
        "Requests per model": "每个模型的请求数",
        "Input Tokens per model": "每个模型的输入 Token 数",
        "Total API Errors": "API 错误总数",
        "Let it snow": "下雪吧",
        "Data Resolver": "数据解析器 (Data Resolver)",
        "Gemini 3 Flash quickly reasons through synthetic customer data and chat transcripts into unified records.": "Gemini 3 Flash 能够快速推理合成客户数据和聊天记录，并将其整合为统一记录。",
        "SpinnerEvolve": "旋转进度条演化 (SpinnerEvolve)",
        "Visual Coding": "可视化编程",
        "A new way to develop - A/B test real-time code generations. Gemini 3 Flash evolves the perfect loading spinner.": "一种全新的开发方式——对实时生成的代码进行 A/B 测试。由 Gemini 3 Flash 演化出完美的加载旋转进度条。",
        "Action Replay": "动作回放 (Action Replay)",
        "Compare Gemini 3 Flash generation speeds against other models.": "将 Gemini 3 Flash 的生成速度与其他模型进行对比。",
        "Augmented Image": "增强图像 (Augmented Image)",
        "Generate images, Flash annotates and makes them interactive.": "生成图像，由 Flash 进行标注并使其具备交互性。",
        "Scalable Vector Grill": "可缩放矢量烧烤 (Scalable Vector Grill)",
        "Gemini 2.5 Flash Native Audio": "Gemini 2.5 Flash 原生音频",
        "Enter the wildest Drive Thru you've experienced. Design a custom stack, and experience the capabilities of our latest Audio 2 Audio models.": "进入您所见过的最狂野的免下车餐厅。设计自定义堆栈，体验我们最新“音频转音频”模型的能力。",
        "Chess Chat": "国际象棋聊天 (Chess Chat)",
        "Chat with your chess pieces about strategy(or just banter).": "与您的棋子聊聊策略（或者只是随便调侃）。",
        "Gemini Ink Studio": "Gemini 墨水工作室 (Gemini Ink Studio)",
        "A drawing tool that simulates fluid physics, generative sketch guides, and a conversational AI assistant that manages your creative environment.": "一个模拟流体物理、提供生成式草图指南的绘图工具，并配有管理创意环境的对话式 AI 助手。",
        "Guessing Game": "猜谜游戏 (Guessing Game)",
        "A high-energy party game where you describe words to Gemini Live without using forbidden terms. Race against the clock!": "一款充满活力的派对游戏，您需要在不使用禁用词的情况下向 Gemini Live 描述单词。与时间赛跑！",
        "Voices from History": "历史之声 (Voices from History)",
        "Enter a place and time to hear imagined conversations from the past.": "输入地点和时间，倾听来自过去的想象对话。",
        "Synergy Intro": "协同介绍 (Synergy Intro)",
        "Set the scene for any meeting - Build the hype with Gemini Text To Speech": "为任何会议布置场景——使用 Gemini 文字转语音功能营造热烈氛围。",
        "Lyria Camera": "Lyria 摄像头 (Lyria Camera)",
        "Use Lyria RealTime to turn your camera into an instrument. Generate a continuous and evolving stream of music based on your surroundings.": "使用 Lyria RealTime 将您的摄像头变成乐器。根据周围环境生成持续且不断演变的音乐流。",
        "Proactive Co-Creator": "主动协同创作者 (Proactive Co-Creator)",
        "An intelligent agent that collaborates with users to refine prompts for content creation, using a belief graph and interactive questions, powered by the Gemini API.": "由 Gemini API 驱动的智能代理，通过信念图和交互式提问与用户协作，不断完善内容创作的提示词。",
        "React example": "React 示例",
        "Allow": "允许",
        "Send prompt": "发送提示",
        "Turn real routes into immersive audio stories synced to your journey's exact duration.": "将真实路线转化为与您的行程时长精准同步的沉浸式音频故事。",
        "Gemini 3 Flash controls 100 tools in a simulated kitchen.": "Gemini 3 Flash 在模拟厨房中控制 100 种工具。",
        "Function Call Kitchen": "函数调用厨房 (Function Call Kitchen)",
        "Gemini 3 Flash is your strategic co-pilot, analyzing the board and suggesting the best shots in this webcam bubble shooter.": "Gemini 3 Flash 是您的战略副驾驶，在这款摄像头泡泡龙游戏中分析局面并建议最佳射击方案。",
        "Gemini Slingshot": "Gemini 弹弓 (Gemini Slingshot)",
        "Lightning fast generation": "闪电般的生成速度",
        "See the speed and intelligence of Gemini 3 Flash in action.": "亲身体验 Gemini 3 Flash 的速度与智能。",
        "Put Gemini 3 Flash's creativity and coding abilities to the test. Rapidly generate UI, explore variations, and export code.": "测试 Gemini 3 Flash 的创意与编程能力。快速生成 UI，探索不同版本并导出代码。",
        "Generate high quality text to speech with Gemini TTS models": "使用 Gemini TTS 模型生成高质量文字转语音",
        "Turn text into audio with Gemini": "使用 Gemini 将文本转化为音频",
        "Create Music with Lyria": "使用 Lyria 创作音乐",
        "Create music with Lyria": "使用 Lyria 创作音乐",
        "Generate high-quality music and audio tracks from text descriptions using our newest audio model.": "使用我们最新的音频模型，根据文本描述生成高质量音乐与音轨。",
        "Generate high quality music and audio tracks from text descriptions using our newest audio model.": "使用我们最新的音频模型，根据文本描述生成高质量音乐与音轨。",
        "Text to Speech and Music": "文字转语音与音乐",
        "Text to Speech & Music": "文字转语音与音乐",
        "Explore our text to speech and music generation models.": "探索我们的文字转语音与音乐生成模型。",
        "Create with Veo 3.1": "使用 Veo 3.1 进行创作",
        "Explore Nano Banana Pro": "探索 Nano Banana Pro",
        "Try Gemini 3 Flash": "立即体验 Gemini 3 Flash",
        "Monitor API usage": "监控 API 使用情况",
        "Build AI apps": "构建 AI 应用",
        "The fastest path from prompt to production with Gemini": "利用 Gemini 实现从提示词到生产部署的最快路径",
        "Unsaved": "未保存",
        "Function declarations": "函数声明",
        "Enter a list of function declarations for the model to call upon. See the": "输入供模型调用的函数声明列表。请参阅",
        "for examples.": "以获取示例。",
        "Code Editor": "代码编辑器",
        "Visual Editor": "可视化编辑器",
        "Add function declaration": "添加函数声明",
        "Delete property": "删除属性",
        "Mark property as optional": "将属性标记为可选",
        "Make property an array": "将属性设为数组",
        "Type of the property": "属性类型",
        "Property": "属性",
        "Add property": "添加属性",
        "Enter an": "输入一个",
        "to constrain the model output. See the": "以约束模型输出。请参阅",
        "Save the prompt before sharing it": "分享前保存提示词",
        "Stop generation before creating a new chat": "在创建新聊天之前停止生成",
        "Go back": "返回",
        "string": "字符串",
        "number": "数字",
        "integer": "整数",
        "boolean": "布尔值",
        "object": "对象",
        "enum": "枚举",
        "Create a new chat": "新建聊天",
        "Saving in progress. Dialog will close automatically when completed.": "正在保存，完成后对话框将自动关闭。",

        // --- 语音名称 (神话/天文命名) ---
        "Zephyr": "Zephyr(泽费尔)",
        "Puck": "Puck(帕克)",
        "Charon": "Charon(卡戎)",
        "Kore": "Kore(科尔)",
        "Fenrir": "Fenrir(芬里尔)",
        "Leda": "Leda(勒达)",
        "Orus": "Orus(奥鲁斯)",
        "Aoede": "Aoede(伊达)",
        "Callirrhoe": "Callirrhoe(卡利罗厄)",
        "Autonoe": "Autonoe(欧托诺厄)",
        "Enceladus": "Enceladus(恩克拉多斯)",
        "Iapetus": "Iapetus(伊阿珀托斯)",
        "Umbriel": "Umbriel(翁布里厄尔)",
        "Algieba": "Algieba(轩辕十二)",
        "Despina": "Despina(德斯皮娜)",
        "Erinome": "Erinome(埃里诺梅)",
        "Algenib": "Algenib(壁宿一)",
        "Rasalgethi": "Rasalgethi(帝座)",
        "Laomedeia": "Laomedeia(劳梅德亚)",
        "Achernar": "Achernar(水委一)",
        "Alnilam": "Alnilam(参宿二)",
        "Schedar": "Schedar(王良四)",
        "Gacrux": "Gacrux(十字架一)",
        "Pulcherrima": "Pulcherrima(常陈一)",
        "Achird": "Achird(王良一)",
        "Zubenelgenubi": "Zubenelgenubi(氐宿一)",
        "Vindemiatrix": "Vindemiatrix(东次将)",
        "Sadachbia": "Sadachbia(坟墓二)",
        "Sadaltager": "Sadaltager(萨达尔塔格)",
        "Sulafat": "Sulafat(渐台三)",

        // --- 语音特征描述 ---
        "Bright, Higher pitch": "明亮，高音调",
        "Upbeat, Middle pitch": "欢快，中音调",
        "Informative, Lower pitch": "稳重，低音调",
        "Firm, Middle pitch": "坚定，中音调",
        "Excitable, Lower middle pitch": "激昂，中低音调",
        "Youthful, Higher pitch": "年轻，高音调",
        "Firm, Lower middle pitch": "坚定，中低音调",
        "Breezy, Middle pitch": "轻快，中音调",
        "Easy-going, Middle pitch": "随和，中音调",
        "Bright, Middle pitch": "明亮，中音调",
        "Breathy, Lower pitch": "气声，低音调",
        "Clear, Lower middle pitch": "清晰，中低音调",
        "Easy-going, Lower middle pitch": "随和，中低音调",
        "Smooth, Lower pitch": "柔和，低音调",
        "Smooth, Middle pitch": "柔和，中音调",
        "Clear, Middle pitch": "清晰，中音调",
        "Gravelly, Lower pitch": "沙哑，低音调",
        "Informative, Middle pitch": "稳重，中音调",
        "Upbeat, Higher pitch": "欢快，高音调",
        "Soft, Higher pitch": "轻柔，高音调",
        "Even, Lower middle pitch": "平稳，中低音调",
        "Mature, Middle pitch": "成熟，中音调",
        "Forward, Middle pitch": "自信，中音调",
        "Friendly, Lower middle pitch": "友好，中低音调",
        "Casual, Lower middle pitch": "休闲，中低音调",
        "Gentle, Middle pitch": "温柔，中音调",
        "Lively, Lower pitch": "生动，低音调",
        "Knowledgeable, Middle pitch": "博学，中音调",
        "Warm, Middle pitch": "温暖，中音调",

        // --- 新增：分享对话框 ---
        "Play audio sample": "播放音频示例",
        "Support": "支持",
        "Support options": "支持选项",
        "Send feedback to Google": "向 Google 发送反馈",
        "Got it": "知道了",
        "Access": "访问权限",
        "Allow editors to change permissions and share": "允许编辑者更改权限和分享",
        "Learn more about editors sharing settings": "了解有关编辑者分享设置的更多信息",
        "People who can download, copy, and print": "可以下载、复制和打印的用户",
        "Disabling this setting will also disable download, copy, and print for commenters and viewers": "禁用此设置也会禁止评论者和查看者下载、复制和打印",
        "Editors": "编辑者",
        "Commenters and viewers": "评论者和查看者",
        "Add people, groups, spaces, and calendar events": "添加人员、群组、聊天室和日历活动",
        "Notify people": "通知他人",
        "Message": "留言",
        "People with access": "拥有访问权限的人员",
        "General access": "一般访问权限",
        "Restricted": "受限",
        "Anyone with the link": "任何拥有链接的人",
        "Only people with access can open with the link": "只有拥有访问权限的人员才能通过链接打开",
        "Copy link": "复制链接",
        "Pending changes": "待更改",
        "Send": "发送",
        "Restricted change link": "受限更改链接",
        "Change link type": "更改链接类型",
        "Menu for selecting permission roles": "选择权限角色的菜单",
        "Menu for selecting suggested share recipients": "选择建议的分享接收者菜单",

        // --- 新增：语音/音频构建器 (v2.5) ---
        "Raw structure": "原始结构",
        "The below reflects how to structure your script in your API request.": "下方内容反映了如何在 API 请求中构建您的脚本结构。",
        "Script builder": "脚本构建器",
        "Style instructions": "风格指令",
        "Describe the style of your dialog, e.g. \"Read this in a dramatic whisper\"": "描述对话的风格，例如“用戏剧性的耳语朗读”",
        "Speaker 1": "发言者 1",
        "Speaker 2": "发言者 2",
        "Speaker 1: Hello, world!": "发言者 1: 你好，世界！",
        "Start typing dialog here...": "在此输入对话...",
        "Add dialog": "添加对话",
        "Single-speaker audio": "单人语音",
        "Multi-speaker audio": "多人语音",
        "Model settings": "模型设置",
        "Voice settings": "语音设置",
        "Speaker 1 settings": "发言者 1 设置",
        "Speaker 2 settings": "发言者 2 设置",
        "Speaker names must be consistent with speakers used in your prompt": "发言者名称必须与提示词中使用的发言者一致",
        "Voice used to generate audio output.": "用于生成音频输出的声音。",
        "Podcast transcript": "播客文稿",
        "Audio voice assistant": "语音助手",
        "Movie scene script": "电影场景剧本",
        "Stream, Imagen and Veo have moved into the model picker!": "流式传输、Imagen 和 Veo 已移至模型选择器！",
        "Delete speaker dialog": "删除发言者对话",
        "Expand or collapse Model settings": "展开或折叠模型设置",
        "Speaker 1 dialog": "发言者 1 对话",
        "Speaker 2 dialog": "发言者 2 对话",

        // --- 新增：宣传横幅与空状态 (v2.4) ---
        "Discover how Gemini 3 Pro Image Preview redefines consistency with pixel-perfect text and total character control.": "探索 Gemini 3 Pro 图像预览版如何通过像素级完美的文本和全面的角色控制重新定义一致性。",
        "Create an app with Gemini 3 Pro Image Preview": "使用 Gemini 3 Pro 图像预览版创建应用",

        "Build apps with AI video": "构建 AI 视频应用",
        "Animate images to life, generate videos with a prompt, and more with Veo 3.1 in your apps.": "在您的应用中使用 Veo 3.1 让图像栩栩如生、通过提示词生成视频以及更多功能。",
        "Create with Veo": "使用 Veo 创作",

        "Usage information displayed is for the API and does not reflect AI Studio usage, which is offered free of charge (when no API key is selected). For latency/traffic data & method filtering please visit the": "显示的用量信息仅针对 API，不反映 AI Studio 的使用情况（未选择 API 密钥时免费提供）。如需延迟/流量数据及方法过滤，请访问",
        "Google Cloud Console": "Google Cloud 控制台",
        "Cost Estimation": "费用估算",
        "Input token cost:": "输入 Token 费用：",
        "Output token cost:": "输出 Token 费用：",
        "Total cost:": "总费用：",
        "This is an estimated cost if you make the same request via API. Usage on AI Studio is free when no API key is selected.": "如果通过 API 发起相同请求，这是预估费用。未选择 API 密钥时，AI Studio 的使用是免费的。",
        "See details on our": "详情请参阅我们的",
        "pricing page": "价格页面",
        "Enable Structured outputs to edit": "启用结构化输出以编辑",
        "Enable Function calling to edit": "启用函数调用以编辑",
        "Quick Start": "快速开始",
        "Our agentic development platform": "我们的智能体开发平台",
        "PRODUCTS AND APPS": "产品与应用",
        "Gemini App": "Gemini 应用",
        "Chat with Gemini": "与 Gemini 聊天",

        "This list only shows API keys for projects imported into Google AI Studio. Import other projects to manage their associated API Keys. You can also create a new API Key above.": "此列表仅显示导入到 Google AI Studio 的项目的 API 密钥。导入其他项目以管理其关联的 API 密钥。您也可以在上方创建新的 API 密钥。",

        // --- 模型分类卡片 ---
        "Start building with Gemini": "使用 Gemini 开始构建",
        "Our top picks including Gemini 3 Pro and Nano Banana Pro.": "我们的精选推荐，包括 Gemini 3 Pro 和 Nano Banana Pro。",
        "Code, Reasoning, and Chat": "代码、推理与聊天",
        "Build chatbots, agents, and code with Gemini 3 Pro and Gemini 3 Flash.": "使用 Gemini 3 Pro 和 Gemini 3 Flash 构建聊天机器人、智能体和代码。",
        "Image Generation": "图像生成",
        "Create and edit images with Nano Banana and Imagen.": "使用 Nano Banana 和 Imagen 创建并编辑图像。",
        "Video Generation": "视频生成",
        "Generate videos with Veo models, our state of the art video generation models.": "使用 Veo 模型生成视频，这是我们最先进的视频生成模型。",
        "Text to Speech": "文字转语音",
        "Convert text to speech with likelike realism using Gemini TTS.": "使用 Gemini TTS 以逼真的效果将文本转换为语音。",
        "Real-time": "实时",
        "Real-time voice and video with Gemini Live.": "使用 Gemini Live 实现实时语音和视频。",

        // --- 筛选器与导航 ---
        "All apps": "所有应用",
        "Music": "音乐",
        "Games and Visualizations": "游戏与可视化",
        "Multimodal understanding": "多模态理解",
        "Tools and MCP": "工具与 MCP",
        "Code gen": "代码生成",
        "Code generation": "代码生成",
        "Developer quickstarts": "开发者快速入门",

        // --- Showcase 应用标题 ---
        "Type Motion": "文字动效 (Type Motion)",
        "GenType": "字母生成 (GenType)",
        "Robotics Pick and Place": "机器人抓取与放置 (Robotics Pick and Place)",
        "Voice Library": "语音库 (Voice Library)",
        "EchoScript": "回声脚本 (EchoScript)",
        "Gemini Agentic Vision": "Gemini 代理视觉 (Gemini Agentic Vision)",
        "Link 2 Ink": "链接转墨 (Link 2 Ink)",
        "InfoGenius": "信息天才 (InfoGenius)",
        "MediaSim": "媒体模拟 (MediaSim)",
        "Bananimate": "香蕉动画 (Bananimate)",
        "Paint A Place": "绘制地点 (Paint A Place)",
        "Past Forward": "时光前行 (Past Forward)",
        "GemBooth": "GemBooth 照相亭 (GemBooth)",
        "Pixshop": "像素商店 (Pixshop)",
        "PromptDJ": "提示词 DJ (PromptDJ)",
        "PromptDJ MIDI": "提示词 DJ MIDI (PromptDJ MIDI)",
        "AI Action Engine": "AI 动作引擎 (AI Action Engine)",
        "Infinite Heroes": "无限英雄",
        "Voxel Toy Box": "体素玩具箱",
        "Gemini Runner": "Gemini 跑酷",
        "Shader Pilot": "着色器飞行员",
        "Research Visualization": "研究可视化",
        "Lumina Festival": "Lumina 音乐节",
        "Tempo Strike": "节奏打击",
        "infoGenius": "信息天才",
        "Image to Voxel Art": "图像转体素艺术",
        "Sky Metropolis": "天空大都会",
        "SVG Generator": "SVG 生成器",
        "Synthwave Space": "合成波空间",
        "Run Chase": "板球追逐赛 (Run Chase)",
        "Native Audio Function Call Sandbox": "原生音频函数调用沙盒",
        "ENHANCE!": "增强！(ENHANCE!)",
        "Fit Check": "穿搭检查",
        "Home Canvas": "家居画布",
        "Gemini Co-Drawing": "Gemini 协同绘画",
        "Get Started with Nano Banana": "Nano Banana 入门",
        "Chat with Docs": "文档对话",
        "Infinite Wiki": "无限维基",
        "Veo 3 Gallery": "Veo 3 画廊",
        "Robotics Spatial Understanding": "机器人空间理解",
        "Gemini OS": "Gemini 操作系统",
        "Audio Avatars": "音频化身",
        "Audio Orb": "音频球",
        "Thinking Space": "思考空间",
        "MCP Maps 3D": "MCP 3D 地图",
        "ChatterBots": "聊天机器人",
        "Dictation App": "听写应用",
        "Video to Learning App": "视频转学习应用",
        "MCP Maps Basic": "MCP 地图基础版",
        "Maps Planner": "地图规划师",
        "p5js playground": "p5.js 游乐场",
        "Flashcard Maker": "抽认卡制作器",
        "Video Analyzer": "视频分析器",
        "Spatial Understanding": "空间理解",
        "Maps Explorer": "地图探索者",
        "Image to Code": "图像转代码",
        "Models Page": "模型页面",
        "Get Started with the Gemini JS SDK": "Gemini JS SDK 入门",
        "Empty": "空",
        "Prompt": "提示词",
        "Chat example": "聊天示例",
        "Count tokens": "计算 Token",
        "Embeddings": "嵌入",
        "Streaming": "流式传输",
        "Angular Example": "Angular 示例",
        "OpenAI SDK compatibility": "OpenAI SDK 兼容性",
        "Visual Computer": "视觉计算机",
        "One shot arcade": "一次性街机",
        "Aura Quiet Living": "Aura 静谧生活",
        "Kinetic Shapes": "动态形状",
        "Veo Cameos": "Veo 客串",
        "Ask the Manual": "询问手册",
        "80s Mall Photo": "80年代商场照片",
        "Maps Styling": "地图样式",
        "Chat with Maps Live": "实时地图聊天",
        "Veo Studio": "Veo 工作室",
        "VibeCheck": "氛围检查",
        "4K Wallpapers": "4K 壁纸",
        "Product Mockup Visualization": "产品样机可视化",
        "Bring Any Idea to Life": "让任何想法成为现实",

        // --- 应用标签 ---
        "Audio Understanding": "音频理解",
        "Speech To Text": "语音转文本",
        "Gaming": "游戏",
        "Educational": "教育",
        "Text-to-speech": "文字转语音",
        "Immersive experience": "沉浸式体验",
        "Localized": "本地化",
        "Speech Generation": "语音生成",
        "Productivity": "生产力",
        "Proactive": "主动",
        "Creative Writing": "创意写作",
        "Code Generation": "代码生成",
        "Creativity": "创意",
        "Live API": "实时 API",
        "Gemini 3 Image Pro": "Gemini 3 图像 Pro",
        "Veo 3.0 Fast": "Veo 3.0 快速版",
        "Design and typography": "设计与排版",
        "Gemini 3 Pro Image": "Gemini 3 Pro 图像",
        "World knowledge": "世界知识",
        "Text rendering": "文本渲染",
        "Creative composition": "创意合成",
        "Product generator": "产品生成器",
        "3D Building": "3D 建模",
        "3D Games": "3D 游戏",
        "Tool calling": "工具调用",
        "AI-powered Game": "AI 驱动的游戏",
        "Gemini 2.5 Flash Image": "Gemini 2.5 Flash 图像",
        "Image to video": "图像转视频",
        "Image editing": "图像编辑",
        "Image Editing": "图像编辑",
        "Image Enhancement": "图像增强",
        "Internet favorites": "网络收藏",
        "Immersive Games & 3D Worlds": "沉浸式游戏与3D世界",
        "Infographics": "信息图表",
        "Studio-quality image generation & editing": "工作室级图像生成与编辑",
        "Beautiful landing pages": "精美的着陆页",
        "One Shot": "一镜到底",
        "Design and Typography": "设计和排版",
        "Character consistency": "角色一致性",
        "Character Consistency": "角色一致性",
        "Object consistency": "物体一致性",
        "Veo 3.1 Fast": "Veo 3.1 快速版",
        "Imagen 4.0 Fast": "Imagen 4.0 快速版",
        "Gemini 3 Flash Image": "Gemini 3 Flash 图像",
        "Cookbook": "食谱 (Cookbook)",
        "URL Context": "URL 上下文",
        "Audio-Video Generation": "音视频生成",
        "Robotics visual understanding": "机器人视觉理解",
        "Generative UI": "生成式 UI",
        "Gemini 2.5 Flash Audio": "Gemini 2.5 Flash 音频",
        "Native Audio": "原生音频",
        "Music generation": "音乐生成",
        "Google Maps API": "Google 地图 API",
        "Audio transcription": "音频转录",
        "Text generation": "文本生成",
        "Visual understanding": "视觉理解",
        "Native image gen": "原生图像生成",
        "Physics Simulation": "物理模拟",
        "File Search": "文件搜索",
        "Maps Grounding": "地图定位",
        "API key needed": "需要 API 密钥",
        "Function Calling": "函数调用",
        "Multimodal": "多模态",
        "Get SDK code to generate speech": "获取用于生成语音的 SDK 代码",
        "Get SDK code to generate music": "获取用于生成音乐的 SDK 代码",
        "Send prompt (⌘ + Enter)": "发送提示（⌘ + Enter）",
        "Text": "文本",
        "Copy prompt to clipboard": "将提示复制到剪贴板",
        "Copied to clipboard": "已复制到剪贴板",
        "Read aloud in a warm, welcoming tone": "用温暖、亲切的语调朗读",
        "Run": "运行",
        "Mode": "模式",
        "Use a single voice with advanced tone and emotion controls or simulate a two-voice dialogue": "使用具有高级语调和情感控制的单一语音，或模拟双语音对话",
        "Use Gemini to read a disclaimer, really fast": "使用 Gemini 快速阅读免责声明",
        "Use Gemini to greet you": "使用 Gemini 向你问候",
        "Campfire story": "篝火故事",

        // --- 应用描述 ---
        "Generate cinematic 3D animations from simple text with Veo 3.1": "使用 Veo 3.1 根据简单文本生成电影级 3D 动画。",
        "Create custom alphabets based on a theme and use them to generate a custom message.": "基于主题创建自定义字母，并用它们生成个性化消息。",
        "Simulated Franka Panda executing Pick and Place using Gemini Robotics ER.": "在仿真环境中让 Franka Panda 使用 Gemini Robotics ER 执行抓取与放置。",
        "Find the perfect voice for your Text to Speech needs. Simply describe the voice you are looking for and the AI will do the casting for you.": "为您的文字转语音需求找到最合适的声音。只需描述您想要的声音，AI 就会为您完成配音选角。",
        "A smart audio transcription tool using Gemini 3 Flash to provide accurate speech-to-text with speaker diarization, timestamps, and language detection.": "使用 Gemini 3 Flash 的智能音频转录工具，提供带说话人分离、时间戳和语言检测的精准语音转文本。",
        "Explore the thinking-with-images feature of Gemini 3.0 Flash Preview": "探索 Gemini 3.0 Flash 预览版的图像思考功能。",
        "Localized and personalized comic book generator": "本地化和个性化的漫画书生成器",
        "Using Google search grounding you are able to research topics and instantly generate verified visuals tailored to your audience.": "利用 Google 实时搜索，您可以研究主题并立即生成针对受众的经过验证的视觉效果。",
        "Create, visualize, and rebuild sculptures using the same set of blocks.": "使用同一套积木创建、可视化和重建雕塑。",
        "Race through a stunning synthwave cosmos at breakneck speeds in this retro-futuristic runner.": "在这个复古未来主义的跑酷游戏中，以极快的速度穿越令人惊叹的合成波宇宙。",
        "Navigate a complex 3d world with customizable interactions.": "在具有可自定义交互的复杂 3D 世界中导航。",
        "Research paper reimagined as an elegant, interactive narrative site.": "将研究论文重构为优雅的交互式叙事网站。",
        "Immersive event landing page with interactive scroll effects.": "具有交互式滚动效果的沉浸式活动着陆页。",
        "Use your webcam to track hand movements and slash Sparks to the beat.": "使用网络摄像头追踪手部动作，跟随节奏切开节拍。",
        "Create voxel art scenes inspired by any image.": "创作受任何图像启发的体素艺术场景。",
        "Manage a virtual metropolis and fulfill tasks provided by Gemini.": "管理虚拟大都会并完成 Gemini 提供的任务。",
        "Describe an object, icon, or scene, and we'll render it as vector art.": "描述一个物体、图标或场景，我们将把它渲染为矢量艺术。",
        "A retro-futuristic 3D arcade game where players navigate space and battle enemies.": "一款复古未来主义的 3D 街机游戏，玩家在太空中航行并与敌人战斗。",
        "A serene e-commerce sample experience with an AI concierge.": "带有 AI 礼宾服务的宁静电商示例体验。",
        "Physics sandbox for simulating variable gravity and collision dynamics.": "用于模拟可编辑重力和碰撞动力学的物理沙盒。",
        "An arcade cricket game where Gemini is your personal, live sports commentator.": "一款街机板球游戏，Gemini 是您的个人实时体育解说员。",
        "An interactive sandbox for Gemini's native audio and function calling.": "Gemini 原生音频和函数调用的交互式沙盒。",
        "Infinitely zoom into any image with this creative enhancer. See if you can find the easter egg.": "使用此创意增强器无限放大任何图像。看看您能否找到彩蛋。",
        "Upload a photo of yourself and an outfit to see how it looks on you, powered by Nano Banana.": "上传您自己的照片和一套服装，看看上身效果如何，由 Nano Banana 驱动。",
        "Create and combine AI media, blending Veo and Imagen on a single canvas.": "创建并组合 AI 媒体，在单个画布上混合 Veo 和 Imagen。",
        "Create animated GIFs with Nano Banana from your images and prompts.": "使用 Nano Banana 根据您的图像和提示词创建 GIF 动画。",
        "Transform any Google Maps location into a stunning watercolor painting with Nano Banana.": "使用 Nano Banana 将任何 Google 地图位置转换为令人惊叹的水彩画。",
        "Your personal time machine. Gemini reimagines you in past decades with character consistency.": "您的个人时间机器。Gemini 以角色一致性重现您在过去几十年的样子。",
        "Try native image model effects with your webcam.": "使用您的网络摄像头尝试原生图像模型效果。",
        "Drag, drop, and visualize any product in your personal space.": "拖放并在您的个人空间中可视化任何产品。",
        "Gemini brings professional, prompt-based photo editing to your fingertips.": "Gemini 为您带来基于提示词的专业照片编辑功能。",
        "Sketch and prompt, Gemini brings your drawings to life! Co-create collaboratively with AI by sketching and prompting.": "素描加提示词，Gemini 让您的画作栩栩如生！通过素描和提示与 AI 协同创作。",
        "Discover how to use the Nano Banana models (aka Gemini Image) using the Gemini JS SDK in an interactive way. No need to create an API key or set up your environment.": "以交互方式探索如何使用 Gemini JS SDK 调用 Nano Banana 模型（即 Gemini Image）。无需创建 API 密钥或设置环境。",
        "See the URL Context tool in action. Chat with Gemini to explore API documentation.": "查看 URL 上下文工具的实际应用。与 Gemini 聊天以探索 API 文档。",
        "Explore an infinite wiki where every word is a hyperlink to descriptions generated in real-time.": "探索无限维基，其中的每个词都是指向实时生成描述的超链接。",
        "Explore a gallery of stunning Veo videos and remix their prompts to create your own.": "浏览令人惊叹的 Veo 视频库，并重组其提示词以创建您自己的视频。",
        "An interactive demo of how Gemini provides robots with critical spatial understanding.": "一个交互式演示，展示 Gemini 如何为机器人提供关键的空间理解能力。",
        "Simulate a computer with a UI that is generated dynamically from user interactions.": "模拟一台计算机，其 UI 根据用户交互动态生成。",
        "Unleash Gemini's creative TTS voices and see their characters come to life with Imagen.": "释放 Gemini 创造性的 TTS 声音，并使用 Imagen 让其角色栩栩如生。",
        "Speak, and the orb responds. An interactive experience powered by the Live Audio API.": "说话，球体就会回应。由 Live Audio API 驱动的交互式体验。",
        "Steer a continuous stream of music with text prompts": "使用文本提示控制连续的音乐流",
        "Control real time music with a MIDI controller.": "使用 MIDI 控制器控制实时音乐。",
        "Search a custom set of images using natural language.": "使用自然语言搜索自定义图像集。",
        "Build Photoreal 3D maps with natural language using a Gemini-powered Agent and MCP tool.": "使用由 Gemini 驱动的 Agent 和 MCP 工具，通过自然语言构建逼真的 3D 地图。",
        "Build and banter with your own AI characters using the Live API.": "使用 Live API 构建您自己的 AI 角色并与之闲聊。",
        "Let Gemini turn your messy audio recordings into clean, perfectly structured notes.": "让 Gemini 将您杂乱的录音变成整洁、结构完美的笔记。",
        "Instantly convert any YouTube video into an interactive learning app, coded by Gemini.": "立即将任何 YouTube 视频转换为交互式学习应用，由 Gemini 编码。",
        "Explore a retro OS that brings back nostalgic memories with an AI twist.": "探索一个复古操作系统，带回怀旧记忆，并带有 AI 特色。",
        "Query the globe and get answers instantly visualized, with Gemini grounded by MCP.": "查询全球信息并立即获得可视化的答案，由 Gemini 通过 MCP 进行定位。",
        "Let Gemini plan your perfect day trip and instantly visualize it on Google Maps.": "让 Gemini 规划您的完美一日游，并在 Google 地图上即时可视化。",
        "Generate, edit, and preview interactive p5.js art and games simply by chatting with Gemini.": "只需与 Gemini 聊天，即可生成、编辑和预览交互式 p5.js 艺术和游戏。",
        "Effortless flashcards on any subject. Just name a topic, and Gemini creates your study deck.": "任何主题的轻松抽认卡。只需说出一个主题，Gemini 就会创建您的学习卡片组。",
        "Chat with any video to instantly summarize, find objects, or extract text with Gemini.": "与任何视频聊天，使用 Gemini 即时总结、查找对象或提取文本。",
        "Detect the precise 2D/3D location of objects in any image or live screenshare.": "检测任何图像或实时屏幕共享中对象的精确 2D/3D 位置。",
        "Ask Gemini to find any place on Earth and explore it instantly on Google Maps.": "让 Gemini 查找地球上的任何地方，并在 Google 地图上立即进行探索。",
        "Let Gemini transform your images into living, interactive p5.js sketches, coded on the fly.": "让 Gemini 将您的图像转换为生动的交互式 p5.js 草图，实时编码。",
        "List of models available in the system.": "系统中可用的模型列表。",
        "Discover how to take your first steps with the Gemini JS SDK in an interactive way. No need to create an API key or set up your environment.": "以交互方式探索如何开始使用 Gemini JS SDK。无需创建 API 密钥或设置环境。",
        "An empty app": "一个空应用",
        "Prompt Gemini in this simple example": "在这个简单示例中向 Gemini 提问",
        "Use Imagen to generate images from a text prompt": "使用 Imagen 从文本提示生成图像",
        "Create a live agent using bidirectional streaming": "使用双向流式传输创建实时代理",
        "Example of live agent with AI Action Engine": "使用 AI 动作引擎的实时代理示例",
        "Set the temperature of a room using function calls": "使用函数调用设置房间温度",
        "Sample from Veo models to generate videos": "使用 Veo 模型生成视频示例",
        "Sample from Imagen models to generate images": "使用 Imagen 模型生成图像示例",
        "Example chat app built with Gemini": "使用 Gemini 构建的聊天应用示例",
        "Count how many tokens are in a piece of text": "计算一段文本中有多少 Token",
        "Calculate text embeddings for use in RAG": "计算用于 RAG 的文本嵌入",
        "Stream responses containing both images and text": "流式传输包含图像和文本的响应",
        "Let Gemini execute Python code in a sandbox": "让 Gemini 在沙盒中执行 Python 代码",
        "Provide Gemini with functions it can use to create responses": "为 Gemini 提供可用于创建响应的函数",
        "Example React app using Gemini": "使用 Gemini 的 React 应用示例",
        "Example Angular app using Gemini": "使用 Gemini 的 Angular 应用示例",
        "Access Gemini models with the OpenAI SDK": "使用 OpenAI SDK 访问 Gemini 模型",
        "Give your Google Map a new personality to match your brand, your mood, or the spirit of your favorite holiday": "赋予您的 Google 地图新的个性，以匹配您的品牌、心情或您最喜欢的节日的精神",
        "Experience Gemini and Grounding with Google Maps' ability to engage in real-time, voice-driven conversations for trip planning using natural language.": "体验 Gemini 和实时与 Google 地图的能力，使用自然语言进行实时语音驱动的对话以规划行程。",
        "An AI powered retro gaming experience that uses Nano Banana Pro to transform user photos into playable 8-bit sprites within a fully functional retro style maze game.": "一个 AI 驱动的复古游戏体验，使用 Nano Banana Pro 将用户照片转换为可玩的8位精灵，并在功能齐全的复古风格迷宫游戏中展现。",
        "Link 2 Ink is a visual intelligence platform that transforms GitHub repositories into interactive architectural blueprints and converts web articles into concise, professional infographics.": "Link 2 Ink 是一个视觉智能平台，将 GitHub 仓库转换为交互式架构蓝图，并将网络文章转换为简洁专业的信息图表。",
        "A professional design studio that generates photo realistic product mock-ups from uploaded or AI created assets.": "专业设计工作室，从上传或 AI 创建的资源生成照片级真实的产品模型。",
        "A next-generation AI wallpaper creator using Gemini 3 Pro. Generate stunning 2K and 4K backgrounds with a polished, professional interface.": "使用 Gemini 3 Pro 的下一代 AI 壁纸创作工具。通过精美专业的界面生成令人惊叹的2K 和 4K 背景。",
        "Use your pen to control a virtual OS. Create AI wallpapers, take actions on folders, and summarize emails, leveraging the multimodal understanding capabilities of Gemini 3 Pro.": "使用笔控制虚拟操作系统。创建 AI 壁纸、对文件夹执行操作、总结电子邮件，利用 Gemini 3 Pro 的多模态理解能力。",
        "Quickly batch test prompts with visual outputs.": "快速批量测试具有可视化输出的提示词。",
        "Step into the spotlight. An effortless way to cast yourself or friends in high-quality Veo videos using simple prompts.": "站在聚光灯下。使用简单的提示词将您自己或朋友呈现在高质量的 Veo 视频中，轻松自如。",
        "Explore the power of FileSearch,the simplest integrated RAG solution. Just upload any text file, from product manuals to dense reports, and ask away. FileSearch takes care of the rest, instantly digging through the content to find the precise answers you need.": "探索 FileSearch 的强大功能，这是最简单的集成 RAG 解决方案。只需上传任何文本文件，从产品手册到密集报告，然后提问即可。FileSearch 会处理剩下的工作，即时挖掘内容以找到您需要的精确答案。",
        "Strike a pose for a Gemini-powered 80s photo, then animate it instantly with Veo.": "为 Gemini 驱动的 80 年代照片摆个姿势，然后使用 Veo 立即将其制作成动画。",

        // --- FAQ 修复 ---
        "FAQ": "常见问题",
        "What is Build in AI Studio?": "什么是 AI Studio 中的构建？",
        "An environment for building with the Gemini SDK. Go from prompt to working project. Transition to code for deeper refinement and customization. Explore and fork demos showcasing the API's full potential.": "一个使用 Gemini SDK 进行构建的环境。从提示词到工作项目。转换为代码以进行更深入的完善和定制。探索并复刻展示 API 全部潜力的演示。",
        "How do apps run?": "应用如何运行？",
        "Apps run in your browser in a sandboxed iframe. There is no server-side component. To run an app that requires additional services such as a backend, consider using": "应用在浏览器的沙盒 iframe 中运行。没有服务器端组件。要运行需要后端等额外服务的应用，请考虑使用",
        "Is my API key exposed when sharing apps?": "分享应用时会暴露我的 API 密钥吗？",
        "Don't use a real API key in your app. Use a placeholder value instead.": "不要在应用中使用真实的 API 密钥。请使用占位符值代替。",
        "is set to a placeholder value that you can use. When another user uses your app, AI Studio proxies the calls to the Gemini API, replacing the placeholder value with": "被设置为您可以使用的占位符值。当其他用户使用您的应用时，AI Studio 会代理对 Gemini API 的调用，将占位符值替换为",
        "the user's": "用户自己的",
        "(not your) API key. Do not use a real API key in your app, as the code is visible to anyone who can view your app.": "（而不是您的）API 密钥。切勿在应用中使用真实的 API 密钥，因为任何可以查看您应用的人都能看到代码。",
        "Who can see my apps?": "谁可以看到我的应用？",
        "AI Studio uses Google Drive to store apps, and inherits": "AI Studio 使用 Google Drive 存储应用，并继承",
        "its permissions model": "其权限模型",
        ". By default your app is private. You can share your app with other users to let them use it. Users you share your app with can see its code and fork it for their own purposes. If you share your app with edit permission, the other users can edit the code of your app.": "。默认情况下，您的应用是私有的。您可以与他人分享应用以供其使用。获得分享的用户可以查看代码并将其复刻以用于自己的目的。如果您授予编辑权限，其他用户则可以编辑您的应用代码。",
        "Can I run apps outside of AI Studio?": "我可以在 AI Studio 之外运行应用吗？",
        "You can deploy your app to": "您可以将应用部署到",
        "from AI Studio, which will give your app a public URL. It's deployed along with a proxy server that will keep your API key private, however the deployed app will use your API key for all users' Gemini API calls. You can also download your app as a zip file. If you replace the placeholder value with a real API key, it should still work. But you": "（从 AI Studio），这将为您的应用提供一个公共 URL。它与代理服务器一起部署，可保护您的 API 密钥私密，但部署的应用将使用您的 API 密钥处理所有用户的 Gemini API 调用。您也可以将应用下载为 Zip 文件。如果您将占位符值替换为真实的 API 密钥，它仍然可以工作。但是您",
        "should not": "不应该",
        "deploy your app like this, as any user will be able to see the API key. To make an app run securely outside of AI Studio requires": "这样部署应用，因为任何用户都可以看到 API 密钥。要使应用在 AI Studio 之外安全运行，需要",
        "moving some logic server-side": "将部分逻辑移至服务器端",
        ", so the API key is no longer exposed.": "，这样 API 密钥就不再暴露了。",
        "Can I develop apps locally with my own tools and then share them here?": "我可以用自己的工具在本地开发应用然后在这里分享吗？",
        "This functionality is not yet available. We're excited to support more use-cases for apps in the future. Please consider": "此功能暂不可用。我们很高兴在未来支持更多应用用例。请考虑",
        "giving us feedback": "向我们反馈",
        "if you have anything specific in mind.": "如果您有任何具体的想法。",
        "Can I use Next.js, Svelte, Vue or Astro?": "我可以使用 Next.js, Svelte, Vue 或 Astro 吗？",
        "At the moment these libraries are not supported, because of limited support for compiler plug-ins.": "目前不支持这些库，因为对编译器插件的支持有限。",
        "How can I manage npm packages and their versions?": "如何管理 npm 包及其版本？",
        "in index.html instead of a package.json file to manage code packages. Our CDN, aistudiocdn.com, automatically finds and serves these packages for you using": "（在 index.html 中）代替 package.json 文件来管理代码包。我们的 CDN (aistudiocdn.com) 会自动查找并通过",
        ", which": "为您提供这些包，该服务",
        "handles versioning and dependencies": "处理版本控制和依赖关系",
        ". Note that some older packages not designed as ES modules (ESM) may not work correctly.": "。请注意，某些未设计为 ES 模块 (ESM) 的旧包可能无法正常工作。",
        "How can I access the microphone, webcam, and other": "如何访问麦克风、网络摄像头和其他",
        "Navigator APIs": "Navigator API",
        "To ensure that viewers are aware of an app's usage of their webcam or other devices, we require an extra acknowledgement before the app can access these": "为了确保用户了解应用对其网络摄像头或其他设备的使用情况，我们需要额外的确认，应用才能访问这些",
        ". App creators can add these permission requests to their app's": "。应用创建者可以将这些权限请求添加到应用的",
        "file. For example,": "文件中。例如，",
        "Supported values for": "支持的值 (",
        "are a subset of the standard": ") 是标准",
        "policy-controlled features": "策略控制特性",
        "How can I use GitHub with my apps?": "如何在我的应用中使用 GitHub？",
        "AI Studio's GitHub integration allows you to create a repository for your work and commit your latest changes. We do not currently support pulling remote changes.": "AI Studio 的 GitHub 集成允许您为您的工作创建一个存储库并提交您的最新更改。我们目前不支持拉取远程更改。",
        "What terms apply to apps in the app gallery in AI Studio?": "AI Studio 应用图库中的应用适用什么条款？",
        "Gemini API Additional Terms of Service": "Gemini API 附加服务条款",
        "apply to use of apps featured in the app gallery in AI Studio, unless otherwise noted.": "适用于使用 AI Studio 应用图库中的应用，除非另有说明。",

        // --- 旧有内容保留 ---
        "OK, got it": "好的，知道了",
        "Skip to main content": "跳转到主要内容",
        "Home": "主页",
        "Saved to Drive": "已保存到云端硬盘",
        "View all history": "查看所有历史",
        "Playground": "AI 实验室",
        "Vibe code": "氛围编程",
        "Chat with models": "与模型对话",
        "Monitor usage": "监控用量",
        "Get started with Gemini": "开始使用 Gemini",
        "View API keys": "查看 API 密钥",
        "Explore docs": "浏览文档",
        "New app": "新建应用",
        "Thoughts": "思考内容",
        "Expand to view model thoughts": "展开以查看模型思考",
        "Analyzing the Input": "分析输入",
        "Understanding the Structure": "理解结构",
        "Optimizing the Output": "优化输出",
        "Deciding on Translations": "决定翻译",
        "Interpreting the Arrow": "解读箭头",
        "Refining the Translation": "完善翻译",
        "Formulating a Response": "制定回应",
        "Collapse to hide model thoughts": "折叠以隐藏模型思考",
        "Collapse code snippet": "折叠代码片段",
        "Expand code snippet": "展开代码片段",
        "Stop editing": "保存更改",
        "Rerun": "重试",
        "Start": "开始",
        "Failed": "失败",
        "Cancel generation": "取消生成",
        "Copy as markdown": "复制Markdown",
        "Copy as text": "复制文本",
        "Branch from here": "从这里分支",
        "More options": "更多选项",
        "Edit title and description": "编辑标题和描述",
        "Prompt name": "提示词名称",
        "See API usage cost on our": "查看我们的 API 使用成本",
        "Total tokens:": "总令牌数：",
        "Output tokens:": "输出令牌数：",
        "Input tokens:": "输入令牌数：",
        "Token Usage:": "令牌使用：",
        "Sync system instructions on both sides": "同步双方的系统指令",
        "Gallery": "创意画廊",
        "Your apps": "您的应用",
        "Recently viewed": "最近查看",
        "Supercharge your apps with AI": "用 AI 为您的应用增效",
        "Discover and remix app ideas": "发现并重组应用创意",
        "Browse the app gallery": "浏览应用图库",
        "I'm feeling lucky": "手气不错",
        "Build your ideas with Gemini": "用 Gemini 构建您的创意",
        "Gemini 3.1 Pro comes with a new experience": "Gemini 3.1 Pro 带来全新体验",
        "Create and explore apps using the new AI Studio Build and flagship model": "使用全新的 AI Studio Build 与旗舰模型来创建和探索应用",
        "New Build experience & Gemini 3.1 Pro": "全新 Build 体验与 Gemini 3.1 Pro",
        "Design with Nano Banana 2": "用 Nano Banana 2 进行设计",
        "Full-stack Runtime": "全栈运行时",
        "Multiplayer": "多人联机",
        "Collaborate live with others to create living particle art.": "与他人实时协作，创作会呼吸的粒子艺术。",
        "A raw WebGL masterpiece featuring a Mandelbulb fractal with overlay fog.": "一件原始的 WebGL 杰作，以带有雾效叠加的 Mandelbulb 分形为特色。",
        "Collect orbs to dominate the neon grid in this real-time multiplayer snake game.": "在这款实时多人贪吃蛇游戏中收集光球，称霸霓虹网格。",
        "Gemini 3.1 takes your short image prompts and transforms them into detailed JSONs.": "Gemini 3.1 会将你的简短图像提示转化为详细的 JSON。",
        "Battle players worldwide in real-time multiplayer laser tag.": "与全球玩家实时对战，体验多人激光对战。",
        "Play hide and seek against Gemini on Google Maps. Use streetview images and directional clues to guess where Gemini is hiding.": "在 Google 地图上和 Gemini 玩捉迷藏。利用街景图像和方向线索，猜出 Gemini 藏在哪里。",
        "Generate photorealistic window views based on live weather and specific locations.": "根据实时天气和指定地点生成照片级真实的窗外景观。",
        "Send your pet on a global adventure using Gemini 3.1 Flash Image.": "使用 Gemini 3.1 Flash Image 让你的宠物开启环球冒险。",
        "Developer tool for scaling localized marketing assets using Gemini 3.1 Flash Image.": "使用 Gemini 3.1 Flash Image 扩展本地化营销素材的开发者工具。",
        "To learn more about AI Studio Build, see our": "如需进一步了解 AI Studio Build，请参阅我们的",
        "documentation": "文档",
        "AI Studio Build is a platform designed to take you from a simple prompt to a production-ready, AI-powered application using Gemini. Describe what you want to build with a prompt, and Gemini will generate an app for you. You can also explore our gallery to see what's possible with the Gemini API, and remix apps to make them your own.": "AI Studio Build 是一个平台，旨在帮助你从一个简单提示词，直接走到基于 Gemini 的可投入生产的 AI 应用。只要描述你想构建什么，Gemini 就会为你生成应用。你还可以浏览我们的画廊，看看 Gemini API 能实现什么，并通过 Remix 把应用改造成你自己的版本。",
        "Why does Build call Gemini API from client-side code?": "为什么 Build 会从客户端代码调用 Gemini API？",
        "Normally it is best practice to call Gemini API from the server-side, so as not to expose your API key. But AI Studio has a Gemini API proxy for client-side calls, which attaches the API key without exposing it in the code. For now we generate calls client-side to make use of this proxy, as it simplifies the code and lets you share your app with others without having to provide an API key.": "通常最佳实践是在服务端调用 Gemini API，以避免暴露 API 密钥。但 AI Studio 为客户端调用提供了 Gemini API 代理，它会在不把 API 密钥暴露到代码中的情况下附加密钥。目前我们在客户端生成调用，是为了利用这个代理，因为这样既能简化代码，也能让你在无需额外提供 API 密钥的情况下把应用分享给其他人。",
        "By default your app is private. You can share your app with other users to let them use it. Users you share your app with can see its code and fork it for their own purposes. If you share your app with edit permission, the other users can edit the code of your app.": "默认情况下，你的应用是私有的。你可以把应用分享给其他用户以供他们使用。被你分享的用户可以查看代码，并为自己的用途进行分叉。如果你授予编辑权限，其他用户还可以直接编辑你的应用代码。",
        "How can I use a database or other storage with my apps?": "我如何在应用中使用数据库或其他存储？",
        "AI Studio apps are standard apps running in a Cloud Run container. You can use any storage solution that you can connect to over a network, so long as there is not a firewall preventing access from a dynamic IP range.": "AI Studio 应用本质上是运行在 Cloud Run 容器中的标准应用。只要没有防火墙阻止来自动态 IP 范围的访问，你就可以使用任何能够通过网络连接的存储方案。",
        "We are working on adding direct support for storage in the future, which you will be able to configure directly within AI Studio.": "我们正在推进未来直接支持存储功能，届时你将可以直接在 AI Studio 中完成配置。",
        "Can I give other users edit access to my app?": "我可以给其他用户开放应用的编辑权限吗？",
        "This is not yet supported, but is coming soon.": "目前暂不支持，但很快就会推出。",
        "Why was my app flagged for policy violation?": "为什么我的应用会被标记为违反政策？",
        "We have systems that automatically review apps to ensure they comply with our policies. If we find that an app violates our policies, the app will be removed from AI Studio. Policy violations can include, but are not limited to, the following:": "我们有自动审核应用的系统，以确保它们符合我们的政策。如果发现某个应用违反政策，该应用将会从 AI Studio 中移除。违规类型包括但不限于以下内容：",
        "Apps that contain malware, phishing, or impersonation": "包含恶意软件、钓鱼或冒充行为的应用",
        "Apps that display or distribute content that violates child sexual abuse imagery policy": "展示或传播违反儿童性虐待影像政策内容的应用",
        "Apps that display or distribute content that violates harassment policy": "展示或传播违反骚扰政策内容的应用",
        "Apps that display or distribute content that violates hate speech policy": "展示或传播违反仇恨言论政策内容的应用",
        "Apps that display or distribute content that violates human trafficking policy": "展示或传播违反人口贩运政策内容的应用",
        "Apps that display or distribute content that violates sexually explicit content policy": "展示或传播违反露骨色情内容政策的应用",
        "Apps that display or distribute content that violates violence and gore policy": "展示或传播违反暴力与血腥内容政策的应用",
        "Apps that display or distribute content that violates harmful or dangerous policy": "展示或传播违反有害或危险内容政策的应用",
        "If your app has been flagged for a policy violation, and you believe it in error, you can submit an appeal. Repeated violations of our policies may result in the termination of your access to AI Studio.": "如果你的应用被标记为违反政策，而你认为这是误判，可以提交申诉。反复违反我们的政策，可能会导致你被终止访问 AI Studio。",
        "What are my responsibilities as an app developer?": "作为应用开发者，我需要承担哪些责任？",
        "As a reminder, as the owner of your application, you are responsible for its behavior and all data it handles. This includes:": "提醒一下，作为应用的所有者，你需要对它的行为以及它处理的全部数据负责。这包括：",
        "Legal Compliance and Third Party Rights:": "法律合规与第三方权利：",
        "Ensuring your app complies with all applicable laws and regulations and does not violate the rights of others, including intellectual property and privacy rights.": "确保你的应用遵守所有适用的法律法规，且不侵犯他人的权利，包括知识产权和隐私权。",
        "Content Monitoring:": "内容监控：",
        "Compliance with additional terms may apply to other services used by your app. For example,": "你的应用使用的其他服务可能还需要遵守附加条款。例如，",
        ", applicable to Firestore, require customers hosting third-party content to publish policies defining what content is prohibited (e.g., illegal content) and monitor for presence of that illegal content.": "，这些条款适用于 Firestore，并要求托管第三方内容的客户发布内容禁止政策（例如非法内容），并监控是否存在这些非法内容。",
        "Safe Implementation:": "安全实现：",
        "Implementing the necessary safeguards and moderation tools to prevent your application from being misused.": "实现必要的防护措施和审核工具，防止你的应用被滥用。",
        "Open publish settings": "打开发布设置",
        "Open sharing settings": "打开分享设置",
        "Open version history": "打开版本历史",
        "Open app debug panel": "打开应用调试面板",
        "Prompt Selection Chips": "提示词快捷建议",
        "The task was canceled.": "任务已取消。",
        "Be aware of the": "请注意",
        "use restrictions": "使用限制",
        "in the Terms of Service.": "服务条款中的相关内容。",
        "Link a paid API key": "关联付费 API 密钥",
        "Choose project and API key": "选择项目和 API 密钥",
        "Select key \"Gemini API Key\" as part of project \"zscc\"": "为项目 “zscc” 选择密钥 “Gemini API Key”",
        "Change": "更改",
        "Select key": "选择密钥",
        "Save paid API key": "保存付费 API 密钥",
        "Save the paid API key for all future sessions on this device. All future prompts on supported models will be charged to this key until you toggle this off.": "为这台设备上的后续所有会话保存该付费 API 密钥。在你关闭此选项之前，所有后续在受支持模型上的提示词请求都会计费到这把密钥。",
        "Manage billing": "管理账单",
        "Action history": "操作历史",
        "Here are key actions taken for the app:": "以下是此应用执行的关键操作：",
        "Built": "已构建",
        "Checkpoint": "检查点",
        "View changes": "查看更改",
        "Restore code from this checkpoint": "从此检查点恢复代码",
        "Thumbs up": "点赞",
        "Thumbs down": "点踩",
        "Add Character Generation Form": "添加角色生成表单",
        "Add Animation Controls": "添加动画控制",
        "Enhance Preview Panel": "增强预览面板",
        "Add Node for AI Model Selection": "添加 AI 模型选择节点",
        "Implement Undo/Redo for Nodes": "为节点实现撤销/重做",
        "Close suggestions": "关闭建议",
        "Focus mode": "专注模式",
        "Code": "代码",
        "Submit bug": "提交问题",
        "Publish": "发布",
        "Full screen": "全屏",
        "Canceled": "已取消",
        "Dismiss": "关闭",
        "Describe an app and let Gemini do the rest": "描述一个应用，其余交给 Gemini",
        "Suggest an app": "推荐一个应用",
        "Add database and auth": "添加数据库和身份验证",
        "Describe your idea": "描述您的想法",
        "Switch to a paid API key to unlockhigher quota and more features.": "切换到付费 API 密钥以解锁更高配额和更多功能。",
        "Reset default settings": "重置默认设置",
        "Media resolution": "媒体分辨率",
        "Settings": "设置",
        "Thinking level": "思考深度",
        "Structured outputs": "结构化输出",
        "Top-P": "Top-P采样概率阈值",
        "Featured": "精选",
        "Starred": "已收藏",
        "Images": "图像",
        "Compare mode": "对比模式",
        "Temporary chat": "临时对话",
        "Already in a new chat": "已在新对话中",
        "Get API key": "获取 API 密钥",
        "Enter a prompt": "输入提示词",
        "Start typing a prompt, use option + enter to append": "开始输入提示词，按 Option + Enter 追加内容",
        "Open tools menu": "打开工具菜单",
        "Edit JSON schema": "编辑 JSON Schema",
        "Edit function declarations": "编辑函数声明",
        "Grounding with Google Maps": "使用 Google 地图数据",
        "Model category grid": "模型分类网格",
        "Google AI Studio logo": "Google AI Studio 标志",
        "View related products": "查看相关产品",
        "expandCollapseIconTooltipText()": "展开/折叠导航栏",
        "Collapse prompts history": "折叠提示历史",
        "New chat": "新对话",
        "Stream": "流式传输",
        "Generate Media": "生成媒体",
        "Build": "构建APP",
        "Gemini API Spend": "Gemini API 费用",
        "Monthly spend cap": "每月费用上限",
        "Experimental": "实验性",
        "Edit spend cap": "编辑费用上限",
        "Set spend cap": "设置费用上限",
        "Set or edit spend cap": "设置或编辑费用上限",
        "Remove spend cap": "移除费用上限",
        "Cost": "费用",
        "Savings": "节省",
        "Total cost": "总费用",
        "Open in Cloud Console": "在 Cloud Console 中打开",
        "Token count tooltip": "令牌统计浮层",
        "Tools menu": "工具菜单",
        "History": "历史记录",
        "Studio": "工作室",
        "Dashboard": "仪表盘",
        "Documentation": "文档",
        "API Keys": "API 密钥",
        "Usage & Billing": "用量与计费",
        "Changelog": "更新日志",
        "Disclaimer": "免责声明",
        "Expand or collapse navigation menu": "展开/折叠导航菜单",
        "Open navigation menu": "打开导航菜单",
        "Show run settings": "显示运行设置",
        "Open settings menu": "打开设置菜单",
        "Chat Prompt": "聊天提示词",
        "System instructions": "提示词设置",
        "Get code": "获取代码",
        "Get SDK code to chat with Gemini": "获取用于与 Gemini 对话的 SDK 代码",
        "Share prompt": "分享提示词",
        "You need to create and run a prompt in order to share it": "您需要创建并运行一个提示词才能分享它",
        "Save prompt": "保存提示词",
        "No changes to save": "没有更改需要保存",
        "Clear chat": "清空对话",
        "User": "用户",
        "View full image": "查看完整图像",
        "Edited": "已编辑",
        "Rerun this turn": "重试此轮对话",
        "View more actions": "查看更多操作",
        "Welcome to AI Studio": "欢迎来到 AI Studio",
        "Type something or tab to choose an example prompt": "输入内容，或按 Tab 选择示例提示词",
        "Explain the probability of rolling two dice and getting 7": "解释掷两个骰子点数和为 7 的概率",
        "Insert assets such as images, videos, files, or audio": "插入图片、视频、文件或音频等资源",
        "Insert assets such as images, videos, folders, files, or audio": "插入图片、视频、文件夹、文件或音频等资源",
        "Resolution of the generated images": "生成图像的分辨率",
        "Aspect ratio of the generated images": "生成图像的纵横比",
        "Gemini automatically generates a response for each function call": "Gemini 会为每次函数调用自动生成一条响应",
        "Images & text": "图像与文本",
        "Images only": "仅图像",
        "Use Image Search": "使用图片搜索",
        "Output format that the model should generate": "模型应生成的输出格式",
        "Append to prompt and run (⌘ + Enter)": "附加到提示并运行（⌘ + Enter）",
        "My Drive": "我的云端硬盘",
        "Upload File": "上传文件",
        "Take a photo": "拍照",
        "Sample Media": "示例媒体",
        "Run prompt": "运行提示词",
        "What's new": "新功能",
        "Make this an app": "把它做成应用",
        "Location results from Google Maps": "来自 Google 地图的位置结果",
        "Build an AI App": "构建 AI 应用",
        "Build your own AI app in minutes, then share it with a friend or with the world.": "几分钟内构建你自己的 AI 应用，然后与朋友或全世界分享。",
        "Try in Build Mode": "在构建模式中试用",
        "Talk with Gemini 3.1 Flash Live": "与 Gemini 3.1 Flash Live 对话",
        "Build real-time voice and vision agents that converse naturally in ninety languages, execute tools, and follow complex instructions in noisy environments.": "构建可自然对话的实时语音与视觉代理，支持 90 种语言，能够执行工具，并在嘈杂环境中遵循复杂指令。",
        "Append to prompt (Option + Enter)": "附加到提示（Option + Enter）",
        "A new home for your apps": "应用的新家",
        "To improve performance and prepare for new features, we're updating how your apps are stored.": "为了提升性能并为新功能做准备，我们正在更新应用的存储方式。",
        "Going forward your apps will only be accessible in AI Studio, rather than also in Google Drive. You can delete and download your apps from AI Studio at any time.": "从今以后，您的应用将只能在 AI Studio 中访问，不再同时保存在 Google Drive 中。您可以随时在 AI Studio 中删除或下载应用。",
        "Delete this original app file from my Google Drive": "从我的 Google 云端硬盘中删除这个原始应用文件",
        "URL context tool": "URL 上下文工具",
        "Fetch information from web links": "从网页链接获取信息",
        "Native speech generation": "原生语音生成",
        "Generate high quality text to speech with Gemini": "使用 Gemini 生成高质量文本转语音",
        "Live audio-to-audio dialog": "实时音频对话",
        "Try Gemini's natural, real-time dialog with audio and video inputs": "体验 Gemini 支持音视频输入的自然实时对话",
        "Native image generation": "原生图像生成",
        "Interleaved text-and-image generation with the new Gemini 2.0 Flash": "使用新的 Gemini 2.0 Flash 进行图文交错生成",
        "Run settings": "运行设置",
        "Close run settings panel": "关闭运行设置面板",
        "Token count": "Token 计数",
        "Edit prompt title and description": "编辑提示词标题和描述",
        "Open options": "打开选项",
        "Prompt name text field": "提示词名称输入框",
        "Prompt description text field": "提示词描述输入框",
        "Save title and description": "保存标题和描述",
        "Temperature": "温度 (随机性)",
        "Creativity allowed in the responses": "响应的创造性程度",
        "Default": "默认",
        "Thinking": "思考",
        "Thinking mode": "思考模式",
        "Toggle thinking mode": "切换思考模式",
        "Unable to disable thinking mode for this model.": "无法为此模型禁用思考模式。",
        "Set thinking budget": "设置思考预算",
        "Let the model decide how many thinking tokens to use or choose your own value": "让模型决定使用多少思考 Token，或自定义数值",
        "Toggle thinking budget between auto and manual": "切换自动/手动思考预算",
        "Tools": "工具",
        "Structured output": "结构化输出",
        "Generate structured output": "生成结构化输出，结构化输出就像是给 AI 一张'表格'，要求它必须按照这个表格的格式填写内容，而不是自由发挥。一般是JSON格式",
        "Generate structured outputs": "生成结构化输出，结构化输出就像是给 AI 一张'表格'，要求它必须按照这个表格的格式填写内容，而不是自由发挥。一般是JSON格式",
        "Edit": "编辑",
        "Code execution": "代码执行",
        "Lets Gemini use code to solve complex tasks": "允许 Gemini 运行代码以解决复杂任务，它不仅能帮你写出代码，还能当场运行这段代码，直接给出结果，不用你自己复制到别的软件里测试",
        "Function calling": "函数调用",
        "Grounding with Google Search": "Google 实时搜索",
        "Use Google Search": "使用 Google 搜索：给 AI 装上了“互联网眼睛”，让它能在回答问题时自动搜索最新信息，而不只是依赖自己已有的知识。",
        "URL context": "URL 上下文",
        "Browse the url context": "浏览 URL 上下文：给 AI 递了一份“参考文档链接”，让它先去读取该链接里的公开内容，再基于具体信息回答问题，无需手动复制粘贴。",
        "Advanced settings": "高级设置",
        "Safety settings": "安全设置",
        "Adjust harmful response settings": "调整有害内容过滤设置",
        "Block most": "屏蔽大多数",
        "Block some": "屏蔽部分",
        "Block few": "屏蔽少量",
        "Block none": "不屏蔽",
        "Block low, medium and high probability of being harmful": "屏蔽有害概率为低、中、高的内容",
        "Block medium or high probability of being harmful": "屏蔽有害概率为中或高的内容",
        "Block high probability of being harmful": "屏蔽有害概率为高的内容",
        "Always show regardless of probability of being harmful": "无论有害概率如何，始终显示",
        "Do not run safety filters": "不运行安全过滤器",
        "Dangerous Content": "危险内容",
        "Sexually Explicit": "露骨色情",
        "Hate": "仇恨言论",
        "Harassment": "骚扰",
        "View All Libraries": "查看所有库",
        "Open in Colab": "在 Colab 中打开",
        "API Docs": "API 文档",
        "You are responsible for ensuring that safety settings for your intended use case comply with the": "您有责任确保您的预期用例的安全设置符合",
        "Adjust how likely you are to see responses that could be harmful. Content is blocked based on the probability that it is harmful.": "调整您看到可能有害的回复的可能性。内容将根据其有害的概率被屏蔽。",
        "Run safety settings": "运行安全设置",
        "and": "以及",
        "Off": "关闭",
        "Reset defaults": "重置默认设置",
        "Content blocked": "内容被屏蔽",
        "Show details": "显示详情",
        "Add stop sequence": "添加停止序列",
        "Truncate response including and after string": "特定字符串设为 AI 停止暗号，生成时出现即停（如产品介绍设 “核心功能”，写到即止避冗余）。",
        "Add stop...": "添加停止符...",
        "Output length": "输出长度",
        "Maximum number of tokens in response": "响应的最大 Token 数",
        "Top P": "Top-P采样概率阈值",
        "Probability threshold for top-p sampling": "Top-P 为概率分数线，AI 按词概率排序累加至设定值，从过线词中随机选生成文本。",
        "Prompt gallery": "提示词库",
        "Chat": "聊天",
        "Light theme": "浅色主题",
        "Dark theme": "深色主题",
        "System theme": "跟随系统",
        "Select or upload a file on Google Drive to include in your prompt": "选择或上传 Google Drive 文件以包含在提示词中",
        "Upload a file to Google Drive to include in your prompt": "上传文件到 Google Drive 以包含在提示词中",
        "Learn more": "了解更多",
        "My library": "我的库",
        "Create new": "新建",
        "Folder": "文件夹",
        "File": "文件",
        "Drive": "网盘",
        "Upload": "上传",
        "Cancel": "取消",
        "Add": "添加",
        "Remove": "移除",
        "Stop": "停止",
        "Regenerate": "重新生成",
        "Copy": "复制",
        "Copied": "已复制",
        "Good response": "回答得好",
        "Bad response": "回答得不好",
        "Modify response": "修改响应",
        "Shorter": "更短",
        "Longer": "更长",
        "Simpler": "更简单",
        "More casual": "更随意",
        "More professional": "更专业",
        "Export to Docs": "导出到文档",
        "Draft in Gmail": "在 Gmail 中起草",
        "Search related topics": "搜索相关主题",
        "Google it": "Google 一下",
        "Show code": "显示代码",
        "Hide code": "隐藏代码",
        "Expand": "展开",
        "Collapse": "折叠",
        "Untitled prompt": "未命名提示词",
        "Untitled chat": "未命名对话",
        "Rename": "重命名",
        "Delete": "删除",
        "Delete chat?": "删除对话？",
        "This action cannot be undone.": "此操作无法撤销。",
        "Confirm": "确认",
        "Select model": "选择模型",
        "Model": "模型",
        "Tuned models": "微调模型",
        "Base models": "基础模型",
        "Easy use settings": "易用性设置",
        "Try it": "试一试",
        "The fastest way from prompt to production with Gemini": "使用 Gemini 从提示词到产品的最快途径",
        "Vibe code GenAI apps": "Vibe code 生成式 AI 应用",
        "Monitor usage and projects": "监控用量与项目",
        "Try Gemini 3": "试用 Gemini 3",
        "Our most intelligent model to date.": "我们迄今为止最智能的模型。",
        "Try Nano Banana Pro": "试用 Nano Banana Pro",
        "State-of-the-art image generation and editing": "最先进的图像生成与编辑",
        "Our best video generation model, now with sound effects.": "我们最好的视频生成模型，现已支持音效。",
        "Text to speech with Gemini": "使用 Gemini 进行文本转语音",
        "Use Gemini to generate high quality text to speech": "使用 Gemini 生成高质量文本转语音",
        "Nano banana powered app": "Nano Banana 驱动的应用",
        "Add powerful photo editing to your app.": "为您的应用添加强大的照片编辑功能。",
        "Add powerful photo editing to your app. Allow users to add objects, remove backgrounds, or change a photo's style just by typing.": "为您的应用添加强大的照片编辑功能。允许用户只需输入文字即可添加对象、移除背景或更改照片样式。",
        "Allow users to add objects, remove backgrounds, or change a photo's style just by typing.": "允许用户仅通过打字即可添加对象、移除背景或更改照片风格。",
        "Create conversational voice apps": "创建对话式语音应用",
        "Use the Gemini Live API to give your app a voice and make your own conversational experiences.": "使用 Gemini Live API 为您的应用赋予声音，打造您自己的对话体验。",
        "Animate images with Veo": "使用 Veo 让图像动起来",
        "Bring images to life with Veo 3. Let users upload a product photo and turn it into a dynamic video ad, or animate a character's portrait.": "使用 Veo 3 让图像栩栩如生。让用户上传产品照片并将其转化为动态视频广告，或让角色肖像动起来。",
        "Use Google Search data": "使用 Google 搜索数据",
        "Connect your app to real-time Google Search results. Build an agent that can discuss current events, cite recent news, or fact-check information.": "将您的应用连接到实时 Google 搜索结果。构建一个可以讨论时事、引用最新新闻或核查信息的智能体。",
        "Upload an image of a board game, floor layout, or anything you can think of to turn it into an interactive experience.": "上传棋盘游戏、楼层布局或您能想到的任何图像，将其转化为交互式体验。",
        "Created by you": "由您创建",
        "Created by others": "由他人创建",
        "Explore the gallery": "浏览图库",
        "Create a new app": "创建新应用",
        "Search for an app": "搜索应用",
        "A collection of our favorite examples from incredible 3D games, multimodal apps, landing pages, and more for you to remix.": "精选了我们最喜爱的 3D 游戏、多模态应用、着陆页等示例，供您重组和创作。",
        "Create your first app": "创建您的第一个应用",
        "API quickstart": "API 快速入门",
        "Create API key": "创建 API 密钥",
        "Group by": "分组方式",
        "Project": "项目",
        "Filter by": "筛选方式",
        "All projects": "所有项目",
        "Key": "密钥",
        "Created on": "创建时间",
        "Quota tier": "配额层级",
        "Set up billing": "设置账单",
        "Free tier": "免费层级",
        "Can't find your API keys here?": "在这里找不到您的 API 密钥？",
        "This list only shows API keys for projects imported into Google AI Studio.": "此列表仅显示导入到 Google AI Studio 的项目的 API 密钥。",
        "Import other projects to manage their associated API Keys.": "导入其他项目以管理其关联的 API 密钥。",
        "Import projects": "导入项目",
        "Search your projects": "搜索您的项目",
        "Google AI Studio does not show all your Cloud Projects. To import them, search by name or project ID.": "Google AI Studio 不会显示您所有的 Cloud 项目。要导入它们，请按名称或项目 ID 搜索。",
        "Search for a project": "搜索项目",
        "Projects you may want to import": "您可能想要导入的项目",
        "Select all": "全选",
        "Imported": "已导入",
        "Create a new key": "创建新密钥",
        "Name your key": "命名您的密钥",
        "Choose an imported project": "选择一个已导入的项目",
        "Select a Cloud Project": "选择一个 Cloud 项目",
        "Create key": "创建密钥",
        "Understanding projects": "了解项目",
        "Create a new project": "创建新项目",
        "Keys": "密钥",
        "2 keys": "2 个密钥",
        "Can't find your projects here?": "在这里找不到您的项目？",
        "Only imported projects appear here. If you don't see your projects, you can import projects from Google Cloud on this page.": "只有已导入的项目才会显示在这里。如果您没有看到您的项目，可以在此页面从 Google Cloud 导入项目。",
        "Gemini API Usage": "Gemini API 用量",
        "Usage": "用量",
        "Rate Limit": "速率限制",
        "Billing": "计费",
        "Time Range": "时间范围",
        "Last Hour": "最后一小时",
        "1 Day": "1 天",
        "7 Days": "7 天",
        "28 Days": "28 天",
        "90 Days": "90 天",
        "Overview": "概览",
        "Total API Requests per day": "每日总API请求数",
        "Total API Errors per day": "每日总API错误数",
        "Generate content": "生成内容",
        "Input Tokens per day": "每日输入Token数",
        "Requests per day": "每日请求数",
        "Generate media": "生成媒体",
        "Imagen Requests per day": "每日Imagen请求数",
        "Veo Requests per day": "每日Veo请求数",
        "No Data Available": "暂无数据",
        "Usage information displayed is for the API and does not reflect AI Studio usage, which is offered free of charge (when no API key is selected). For latency/traffic data & method filtering please visit the Google Cloud Console": "显示的用量信息仅针对 API，不反映 AI Studio 的使用情况（未选择 API 密钥时免费提供）。如需延迟/流量数据及方法过滤，请访问 Google Cloud 控制台",
        "Gemini API Rate Limit": "Gemini API 速率限制",
        "Rate limits by model": "按模型划分的速率限制",
        "Peak usage per model compared to its limit over the last 28 days": "过去 28 天内每个模型的峰值使用量与其限制的对比",
        "Category": "类别",
        "RPM": "RPM (每分钟请求)",
        "TPM": "TPM (每分钟Token)",
        "RPD": "RPD (每天请求)",
        "Run prompt (⌘ + Enter)": "运行提示 (⌘ + Enter)",
        "Ground responses with Google Search.": "使用 Google 搜索作为回复依据。",
        "Enable function calling to get automatically generated responses for your function calls.": "启用函数调用，以获取自动生成的函数调用回复。",
        "Lets you define functions that Gemini can call": "允许您定义 Gemini 可调用的函数",
        "Enable a sliding context window to automatically shorten chat history by removing the oldest turns.": "启用滑动上下文窗口，通过移除最早的对话轮次来自动缩短聊天记录。",
        "This feature enables the model to choose to not respond to audio that's not relevant to the ongoing conversation": "此功能使模型能够选择不回应对当前对话无关的音频",
        "Let Gemini adapt its response style to the input expression and tone": "让 Gemini 根据输入的表达和语气调整其回复风格",
        "Enable or disable thinking for responses": "启用或禁用回复的思考过程",
        "Lets Gemini send audio and video when speech is not detected": "允许 Gemini 在未检测到语音时发送音频和视频",
        "Select media resolution": "选择媒体分辨率",
        "Select the model voice": "选择模型语音",
        "Model used to generate response": "用于生成回复的模型",
        "Select or Upload a file on Google Drive to send to the model": "选择或上传 Google 云端硬盘上的文件以发送给模型",
        "Send a file to the model": "向模型发送文件",
        "Stream is live": "实时对话中",
        "Start new stream": "开始新实时对话流",
        "Disconnect": "断开连接",
        "Start stream to record": "开始实时流进行录制",
        "Get SDK code to interact with Gemini Live": "获取用于与 Gemini Live 交互的 SDK 代码",
        "Connecting to server...": "正在连接到服务器...",
        "Something went wrong.": "出了点问题",
        "Resume stream": "恢复实时流",
        "Charts": "图表",
        "Text-out models": "文本输出模型",
        "Multi-modal generative models": "多模态生成模型",
        "Other models": "其他模型",
        "Unlimited": "无限",
        "N/A": "不适用",
        "Rate limits breakdown": "速率限制细分",
        "Peak requests per minute (RPM)": "每分钟峰值请求数 (RPM)",
        "Peak input tokens per minute (TPM)": "每分钟峰值输入 Token 数 (TPM)",
        "Peak requests per day (RPD)": "每天峰值请求数 (RPD)",
        "Limit": "限制",
        "Deleting prompt...": "正在删除提示...",
        "Import project": "导入项目",
        "Create project": "创建项目",
        "Generative Language API Key": "生成式语言 API 密钥",
        "Gemini API Billing": "Gemini API 计费",
        "There is no billing currently set up for this project": "此项目目前未设置计费",
        "Gemini API Logs and Datasets": "Gemini API 日志和数据集",
        "Dataset": "数据集",
        "All datasets": "所有数据集",
        "All models": "所有模型",
        "All time": "所有时间",
        "Status": "状态",
        "Rating": "评分",
        "Set up billing to enable Gemini API logging": "设置计费以启用 Gemini API 日志记录",
        "You can then view your Gemini API history and create datasets.": "然后您可以查看您的 Gemini API 历史记录并创建数据集。",
        "Toggle navigation menu": "切换导航菜单",
        "New": "新",
        "Paid": "付费",
        "Build apps with Gemini": "使用 Gemini 构建应用",
        "Our latest video generation model, available to developers on the paid tier of the Gemini API.": "我们最新的视频生成模型，面向使用 Gemini API 付费层级的开发者提供。",
        "A faster, more accessible version of Veo 3.1, optimized for speed and business use cases. Available to developers on the paid tier of the Gemini API.": "更快、更易用的 Veo 3.1 版本，针对速度与业务场景优化。面向使用 Gemini API 付费层级的开发者提供。",
        "Our second generation video generation model, available to developers on the paid tier of the Gemini API.": "我们的第二代视频生成模型，面向使用 Gemini API 付费层级的开发者提供。",
        "Our native audio model optimized for higher quality audio outputs with better pacing, voice naturalness, verbosity, and mood.": "我们的原生音频模型，优化为更高质量的音频输出，具备更佳的节奏、语音自然度、详尽程度与情绪表现。",
        "Gemini 3: Our most intelligent model to date.": "Gemini 3: 我们迄今为止最智能的模型。",
        "Back to start": "返回开始",
        "Open editor settings": "打开编辑器设置",
        "Code assistant": "代码助手",
        "Collapse all folders": "折叠所有文件夹",
        "Add items to file explorer": "向文件资源管理器添加项目",
        "Search in files": "在文件中搜索",
        "File explorer": "文件管理器",
        "Preview": "预览",
        "Show preview": "显示预览",
        "Fullscreen": "全屏",
        "Device": "设备",
        "Add new features or easily modify this app with a prompt or the suggestions below": "使用提示词或下方的建议添加新功能或轻松修改此应用(由于建议内容随机性较大不便汉化，可使用微信截图进行翻译)",
        "Your conversations won't be saved. However, any files you upload will be saved to your Google Drive. Logging policy still apply even in Temporary chat. See": "你的对话不会被保存。不过，任何你上传的文件都会保存到你的 Google 云端硬盘。即使在临时聊天中，日志记录政策仍然适用。查看",
        "Your conversation won't be saved": "您的对话不会被保存",
        "Show conversation with markdown formatting": "以 Markdown 格式显示对话",
        "AI Features": "AI 功能",
        "Modify Camera Controls": "修改相机控制",
        "Add Ship Customization": "添加飞船自定义",
        "Enhance Ship with AI": "使用AI增强飞船",
        "Improve Audio Engine": "改进音频引擎",
        "Add Collision Feedback": "添加碰撞反馈",
        "Add sound effects": "添加音效",
        "Animate panels": "为面板添加动画",
        "Add villain generator": "添加反派生成器",
        "Improve transitions": "改善过渡",
        "Add narrator voice": "添加旁白声音",
        "Add voice narration": "添加语音旁白",
        "Add translation option": "添加翻译选项",
        "Add video quality options": "添加视频质量选项",
        "Add animation preview": "添加动画预览",
        "Add audio generation": "添加音频生成",
        "Improve error handling": "改进错误处理",
        "Add video editing tools": "添加视频编辑工具",
        "Paid API Key Required for Veo": "Veo 需要付费 API 密钥",
        "Veo is a paid-only video generation model. To use this feature, please select an API key associated with a paid Google Cloud project that has billing enabled.": "Veo 是仅限付费的视频生成模型。要使用此功能，请选择与已启用计费的 Google Cloud 项目关联的 API 密钥。",
        "For more information, see the how to enable billing and Veo pricing.": "有关更多信息，请参阅如何启用计费和 Veo 定价。",
        "Continue to Select a Paid API Key": "继续选择付费 API 密钥",
        "Text to Video": "文本转视频",
        "Describe the video you want to create...": "描述您想要创建的视频...",
        "Make changes, add new features, ask for anything": "进行更改、添加新功能或询问任何内容",
        "Select model for the code assistant:": "选择代码助手模型：",
        "Default (Gemini 3 Pro Preview)": "默认 (Gemini 3 Pro Preview)",
        "The model will be used by the code assistant to generate code.": "该模型将由代码助手用于生成代码。",
        "Add custom instructions for your project to control style, models used, add specific knowledge, and more.": "为您的项目添加自定义指令以控制风格、使用的模型、添加特定知识等。",
        "System instructions template": "提示词模板",
        "The configuration is for working with React + TypeScript application. Assumes a basic structure with index.html and index.tsx. Code Assistant follows strict guidelines for using the Gemini API.": "此配置用于 React + TypeScript 应用。假设具有 index.html 和 index.tsx 的基本结构。代码助手遵循使用 Gemini API 的严格准则。",
        "Microphone selector": "麦克风选择器",
        "Select the audio source for the speech-to-text feature.": "选择语音转文本功能的音频源。",
        "Rename app": "重命名应用",
        "You can change the display name and description of your app.": "您可以更改应用的显示名称和描述。",
        "Name": "名称",
        "Description": "描述",
        "Describe any scene and get a stunning video in seconds. An effortless video generator powered by Veo.": "描述任何场景，几秒钟内即可获得令人惊叹的视频。由 Veo 驱动的轻松视频生成器。",
        "Save": "保存",
        "Upload Image": "上传图片",
        "Record Audio": "录制音频",
        "Camera": "相机",
        "YouTube Video": "YouTube 视频",
        "No recording devices available.": "没有可用的录音设备",
        "Record new audio": "录制新音频",
        "Audio recording will be added to your prompt": "音频录音将被添加到你的提示中",
        "Start recording": "开始录音",
        "Stop recording": "停止录音",
        "Video settings": "视频设置",
        "Start Time (e.g., 1m10s)": "开始时间（例如：1m10s）",
        "End Time (e.g., 2m30s)": "结束时间 (例如，2m30s)",
        "FPS (frames per second)": "FPS (每秒帧数)",
        "YouTube URL": "YouTube 网址",
        "Upload text file": "上传文本文件",
        "Upload PDF": "上传 PDF",
        "Rename key": "重命名 Key",
        "Delete key": "删除 Key",
        "All statuses": "所有状态",
        "Bad": "坏",
        "Good": "好",
        "All ratings": "所有评分",
        "Last hour": "上一小时",
        "Search grounding": "实时搜索",
        "Fail": "失败",
        "Success": "成功",
        "Usage is only reflective of GenerateContent requests. Other request types are not yet supported.": "使用情况仅反映生成内容的请求。其他请求类型尚不支持。",
        "Usage is reflective of all request types to the Gemini API.": "使用情况反映了对 Gemini API 的所有请求类型",
        "All Models": "全部模型",
        "Usage is only reflective of Imagen and Veo requests. Other request types are not yet supported.": "使用情况仅反映 Imagen 和 Veo 请求。其他请求类型尚不支持。",
        "503 ServiceUnavailable": "503 服务不可用",
        "Total API Requests": "API 请求总数",
        "Logs containing videos or PDFs are currently not supported.": "当前不支持包含视频或PDF的日志",
        "Switch account": "切换账户",
        "Sign out": "退出",
        "Privacy Policy": "隐私政策",
        "Terms of Service": "服务条款",
        "Videos": "视频",
        "Animal": "动物",
        "Architecture": "建筑",
        "Nature": "自然",
        "Flower": "鲜花",
        "Food": "食物",
        "Objects": "对象",
        "Transportation": "交通工具",
        "Space": "空间",
        "GenMedia": "通用媒体",
        "Raw Mode": "原始模式",
        "Close chat": "关闭聊天",
        "Add file": "添加文件",
        "Add files": "添加文件",
        "Upload Files": "上传文件",
        "Instructions": "指令",
        "Save changes": "保存更改",
        "Reset to default": "重置为默认",
        "Upload an instructions file": "上传说明文件",
        "Write my own instructions": "编写我自己的指令",
        "Powered by Veo": "由Veo驱动",
        "Nano banana image generation": "Nano banana 图像生成",
        "Music generation with Lyria": "使用 Lyria 进行音乐生成",
        "Conversational agents": "会话代理",
        "Control image-output aspect ratios with Nano Banana Pro": "使用 Nano Banana Pro 控制图像输出纵横比",
        "Show conversation without markdown formatting": "显示对话，不使用 Markdown 格式",
        "Select an image or video to add to the prompt": "选择一张图片或视频以添加到提示中",
        "Add an image to the prompt": "向提示词中添加图片",
        "Add to prompt": "添加到提示中",
        "Use Google Maps data": "使用 Google 地图数据",
        "Connect your app to real-time Google Maps data. Build an agent that can pull information about places, routes, or directions.": "将您的应用连接到实时 Google 地图数据。构建一个可以获取地点、路线或方向信息的智能体。",
        "Generate high-quality images with Nano Banana Pro": "使用 Nano Banana Pro 生成高质量图像",
        "Generate images with Nano Banana...": "使用 Nano Banana 生成图像...",
        "Generate music": "生成音乐",
        "Describe the music you want to generate...": "描述你想生成的音乐...",
        "Quickstart Templates": "快速模板",
        "Song structure": "歌曲结构",
        "Describe the sound or add lyrics for this intro...": "为这个引子描述声音或添加歌词...",
        "Describe the sound or add lyrics for this verse...": "为这个主歌描述声音或添加歌词...",
        "Describe the sound or add lyrics for this chorus...": "为这个副歌描述声音或添加歌词...",
        "Describe the sound or add lyrics for this bridge...": "为这个桥段描述声音或添加歌词...",
        "Describe the sound or add lyrics for this outro...": "为这个尾奏描述声音或添加歌词...",
        "Intro": "引子",
        "Verse": "主歌",
        "Chorus": "副歌",
        "Bridge": "桥段",
        "Outro": "尾奏",
        "Pro tip: Structure": "专业提示：结构",
        "Build tension in the pre-chorus, then drop to silence before an explosive chorus.": "在副歌前建立张力，然后在爆发性的副歌前骤然收静。",
        "Pro tip: Details": "专业提示：细节",
        "Lead your prompt with a genre — try": "先用一个音乐流派来引导你的提示词，例如",
        "\"early 90s hip-hop\"": "“90 年代初嘻哈”",
        "\"80s synth-pop\"": "“80 年代合成流行”",
        "Big Room EDM": "Big Room EDM（大房间电音）",
        "Big Room EDM - High-energy, hypnotic, driving": "Big Room EDM（大房间电音）- 高能量、迷幻、强劲推进",
        "High-energy, hypnotic, driving": "高能量、迷幻、强劲推进",
        "Cinematic Score": "电影配乐",
        "Cinematic Score - Cinematic Score": "电影配乐 - 电影配乐",
        "90s Alt-Rock": "90 年代另类摇滚",
        "90s Alt-Rock - Heartfelt, anthemic, female vocals": "90 年代另类摇滚 - 真挚、史诗感、女声主唱",
        "Heartfelt, anthemic, female vocals": "真挚、史诗感、女声主唱",
        "Acoustic Folk": "原声民谣",
        "Acoustic Folk - Warm, intimate, acoustic guitar": "原声民谣 - 温暖、亲密、原声吉他",
        "Warm, intimate, acoustic guitar": "温暖、亲密、原声吉他",
        "AI music generation with Lyria": "使用 Lyria 进行 AI 音乐生成",
        "To use the Lyria music generation model, you need to link your Gemini API key. This model requires a paid Google Cloud project.": "要使用 Lyria 音乐生成模型，你需要关联你的 Gemini API 密钥。该模型要求使用付费的 Google Cloud 项目。",
        "Link API Key": "关联 API 密钥",
        "No API Key": "无 API 密钥",
        "In use": "使用中",
        "API key is already linked": "API 密钥已关联",
        "Enter a prompt to copy it": "输入提示词后复制",
        "Prompt input": "提示词输入",
        "Toggle audio playback": "切换音频播放",
        "API key selected": "已选择 API 密钥",
        "Move block up": "上移区块",
        "Move block down": "下移区块",
        "Start time": "开始时间",
        "End time": "结束时间",
        "Intensity": "强度",
        "Remove block": "移除区块",
        "Create & edit images": "创建与编辑图像",
        "Fast image generation & editing with Nano Banana 2": "使用 Nano Banana 2 快速生成与编辑图像",
        "Add voice conversations": "添加语音对话",
        "Real-time voice with the Gemini Live API": "使用 Gemini Live API 进行实时语音对话",
        "Animate images into video": "将图像转换为视频",
        "Turn images into cinematic video with Veo 3": "使用 Veo 3 将图像转换为电影感视频",
        "Generate high-quality images": "生成高质量图像",
        "Studio-quality 4K images with Nano Banana Pro": "使用 Nano Banana Pro 生成工作室级 4K 图像",
        "Add Gemini intelligence": "添加 Gemini 智能能力",
        "The best Gemini model is chosen automatically": "自动选择最适合的 Gemini 模型",
        "Add a Gemini chatbot": "添加 Gemini 聊天机器人",
        "Context-aware chat powered by Gemini": "由 Gemini 驱动的上下文感知聊天",
        "Generate video from text": "从文本生成视频",
        "Text-to-video generation with Veo 3": "使用 Veo 3 进行文生视频",
        "Add low-latency responses": "添加低延迟响应",
        "Lightning-fast responses with Gemini 3.1 Flash-Lite": "使用 Gemini 3.1 Flash-Lite 实现闪电般响应",
        "Analyze video content": "分析视频内容",
        "Summarize & extract info from video with Gemini 3.1 Pro": "使用 Gemini 3.1 Pro 总结并提取视频信息",
        "Enable high thinking": "启用高强度思考",
        "Extended reasoning for complex queries with Gemini 3.1 Pro": "使用 Gemini 3.1 Pro 为复杂查询提供扩展推理",
        "Convert text to speech": "文本转语音",
        "Natural-sounding speech with Gemini TTS": "使用 Gemini TTS 生成自然语音",
        "Describe an app and let Gemini build it": "描述一个应用，其余交给 Gemini",
        "Generate high-quality images from a text prompt. Create blog post heroes, concept art, or unique assets in your application.": "通过文本提示生成高质量图像。为您的应用创建博客文章配图、概念艺术或独特资产。",
        "Gemini intelligence in your app": "应用中的 Gemini 智能",
        "Embed Gemini in your app to complete all sorts of tasks - analyze content, make edits, and more": "将 Gemini 嵌入您的应用以完成各种任务 - 分析内容、进行编辑等",
        "AI powered chatbot": "AI 驱动的聊天机器人",
        "Add a context-aware chatbot to your app. Give your users a support agent that remembers the conversation, perfect for multi-step bookings or troubleshooting.": "向您的应用添加上下文感知聊天机器人。为您的用户提供一个记住对话的支持代理，非常适合多步骤预订或故障排除。",
        "Prompt based video generation": "基于提示的视频生成",
        "Add video generation to your creative app. Let users turn their blog posts, scripts, or product descriptions into short video clips.": "向您的创意应用添加视频生成功能。让用户将博客文章、脚本或产品描述转换为短视频片段。",
        "Control image aspect ratios": "控制图像纵横比",
        "Control the exact shape of your generated images. Build an app that creates perfect-fit images for vertical phone wallpapers or horizontal web banners.": "控制生成图像的确切形状。构建一个为垂直手机壁纸或水平网页横幅创建完美适配图像的应用。",
        "Analyze images": "分析图像",
        "Enable your app to see and understand images. Allow users to upload a photo of a receipt, a menu, or a chart to get instant data extraction, translations, or summaries.": "使您的应用能够查看和理解图像。允许用户上传收据、菜单或图表的照片，以获得即时数据提取、翻译或摘要。",
        "Fast AI responses": "快速 AI 响应",
        "Add lightning-fast, real-time responses to your app using 2.5 Flash-Lite. Perfect for instant auto-completes, or conversational agents that feel alive.": "使用 2.5 Flash-Lite 向您的应用添加闪电般的实时响应。非常适合即时自动完成，或感觉栩栩如生的对话代理。",
        "Video understanding": "视频理解",
        "Help users find the key moments in long videos. Add a feature to analyze video content to instantly generate summaries, flashcards, or marketing highlights.": "帮助用户在长视频中找到关键时刻。添加分析视频内容的功能，以即时生成摘要、抽认卡或营销亮点。",
        "Transcribe audio": "转录音频",
        "Add a feature to provide live, real-time transcription of any audio feed for your users.": "添加一项功能，为您的用户提供任何音频源的实时转录。",
        "Think more when needed": "在需要时进行更多思考",
        "Give your app's AI time to think. Enable 'Thinking Mode' to handle your users' most complex queries.": "给您的应用 AI 思考的时间。启用“思考模式”来处理用户最复杂的查询。",
        "Generate speech": "生成语音",
        "Give your app a voice. Add text-to-speech to read articles aloud, provide audio navigation, or create voice-based assistants for your users.": "给您的应用一个声音。添加文本转语音以朗读文章、提供音频导航或为您的用户创建基于语音的助手。",
        "Gemini 3 Pro Preview": "Gemini 3 Pro 预览版",
        "Gemini 3.1 Pro Preview": "Gemini 3.1 Pro 预览版",
        "Gemini 3.1 Flash Lite Preview": "Gemini 3.1 Flash Lite 预览版",
        "Gemini 3.1 Flash-Lite Preview": "Gemini 3.1 Flash-Lite 预览版",
        "Gemini 3.1 Flash Live Preview": "Gemini 3.1 Flash Live 预览版",
        "Gemini 3.1 Flash Image Preview": "Gemini 3.1 Flash 图像预览版",
        "Our low-latency, audio-to-audio model optimized for real-time dialogue with acoustic nuance detection, numeric precision, and multimodal awareness.": "我们的低延迟音频到音频模型，针对实时对话优化，具备声学细节检测、数值精度与多模态感知能力。",
        "Our previous generation advanced reasoning model, which excels at coding and complex reasoning tasks": "我们上一代高级推理模型，在编码和复杂推理任务中表现出色",
        "Lyria 3 Pro Preview": "Lyria 3 Pro 预览版",
        "Our advanced, full-song generative model with deep compositional understanding, optimized for precise structural control and complex transitions across diverse musical styles.": "我们的高级全曲生成模型，具备深层作曲理解，针对精准结构控制与跨多样音乐风格的复杂过渡进行了优化。",
        "Lyria 3 Clip Preview": "Lyria 3 Clip 预览版",
        "Our low-latency, music generation model optimized for high-fidelity audio clips and precise rhythmic control.": "我们的低延迟音乐生成模型，针对高保真音频片段与精准节奏控制进行了优化。",
        "Gemini Flash Latest": "Gemini Flash 最新版",
        "Our hybrid reasoning model, with a 1M token context window and thinking budgets.": "我们的混合推理模型，具有 100 万 Token 上下文窗口和思考预算。",
        "State-of-the-art image generation and editing model.": "最先进的图像生成和编辑模型",
        "API pricing per 1M tokens.": "每百万令牌的 API 定价",
        "API pricing per 1M tokens. Usage in AI Studio UI is free of charge when no API key is selected": "每 100 万个令牌的 API 定价。在未选择 API 密钥时，AI Studio 界面中的使用是免费的",
        "Developer docs": "开发者文档",
        "Image output is priced at $30 per 1,000,000 tokens. Output images up to 1024x1024px consume 1290 tokens and are equivalent to $0.039 per image. Usage in AI Studio UI is free of charge when no API key is selected": "图像输出的价格为每 1,000,000 个令牌 30 美元。输出的图像最高为 1024x1024 像素，将消耗 1290 个令牌，相当于每张图像 0.039 美元。在未选择 API 密钥的情况下，AI Studio UI 中的使用是免费的。",
        "Image output is priced at $120 per 1,000,000 tokens. Output images up to 1024x1024px consume 1120 tokens and are equivalent to $0.134 per image.": "图像输出的价格为每 1,000,000 个 tokens 收费 120 美元。输出分辨率最高为 1024x1024 像素的图像会消耗 1120 个 tokens，相当于每张图像 0.134 美元。",
        "Our most intelligent model with SOTA reasoning and multimodal understanding, and powerful agentic and vibe coding capabilities": "我们最智能的模型，具备最先进的推理和多模态理解能力，以及强大的代理和氛围编码能力",
        "Our latest SOTA reasoning model with unprecedented depth and nuance, and powerful multimodal understanding and coding capabilities": "我们最新的 SOTA 推理模型，具备前所未有的深度与细腻度，以及强大的多模态理解和编码能力",
        "Our most cost-efficient model, optimized for high-volume agentic tasks, translation, and simple data processing.": "我们性价比最高的模型，针对高吞吐智能体任务、翻译和简单数据处理进行了优化。",
        "Our state-of-the-art image generation and editing model.": "我们最先进的图像生成与编辑模型。",
        "An alias to our latest Pro model which changes over time.": "一个指向我们最新 Pro 模型的别名，会随时间变化。",
        "An alias to our latest Flash model which changes over time.": "一个指向我们最新 Flash 模型的别名，会随时间变化。",
        "An alias to our latest Flash-Lite model which changes over time.": "一个指向我们最新 Flash-Lite 模型的别名，会随时间变化。",
        "Our second generation multimodal model with great performance across all tasks.": "我们的第二代多模态模型，在各类任务上都有出色表现。",
        "Our second generation small and cost effective model, built for at scale usage.": "我们的第二代小型高性价比模型，专为大规模使用而设计。",
        "Switch to a paid API key to unlock higher quota and more features.": "切换到付费 API 密钥以解锁更高配额和更多功能。",
        "Optional tone and style instructions for the model": "模型的可选语气和风格指令",
        "Delete system instruction": "删除系统指令",
        "Create new instruction": "创建新指令",
        "Instructions are saved in local storage.": "指令保存在本地存储中。",
        "Model selection": "模型选择",
        "Search for a model": "搜索模型",
        "Gemini 3 Pro Image Preview": "Gemini 3 Pro 图像预览",
        "Gemini Flash-Lite Latest": "Gemini Flash-Lite 最新版",
        "Our smallest and most cost effective model, built for at scale usage.": "我们最小且最具成本效益的模型，专为大规模使用而构建。",
        "Our latest image generation model, with significantly better text rendering and better overall image quality.": "我们最新的图像生成模型，具有显著更好的文本渲染和更好的整体图像质量。",
        "Choose a paid API key": "选择付费 API 密钥",
        "You have no Paid Project. Please view the Projects Page to choose a Project and Upgrade.": "您没有付费项目。请查看项目页面以选择项目并升级。",
        "Go to Projects Page": "前往项目页面",
        "Close?": "关闭？",
        "Closing the chat will lose the data. Do you want to continue?": "关闭聊天将丢失数据。您确定要继续吗？",
        "Continue": "继续",
        "Run settings - Right": "运行设置 - 右侧",
        "Sync": "同步",
        "Knowledge cut off: Unknown": "知识截止日期: 未知",
        "Knowledge cut off: Jan 2025": "知识截止日期: 2025 年 1 月",
        "Link a paid API key to access Nano Banana Pro": "关联付费 API 密钥以访问 Nano Banana Pro",
        "Create a fashion product collage on a brown corkboard based on this outfit.": "基于这套服装在棕色软木板上创建一个时尚产品拼贴画。",
        "Create an orthographic blueprint that describes this building in plan.": "创建一个描述该建筑平面图的正交蓝图。",
        "Create an illustrated explainer, detailing the physics of the fluid dynamics.": "创建一个插图解释器，详细说明流体动力学的物理原理。",
        "Nano Banana Pro is only available for paid tier users. Link a paid API key to access higher rate limits, advanced features, and more.": "Nano Banana Pro 仅供付费层级用户使用。关联付费 API 密钥以访问更高的速率限制、高级功能等。",
        "Link API key": "关联 API 密钥",
        "Show me different logos and brand swag ideas for my startup called Avurna": "为著名 Avurna 的初创公司展示不同的徽标和品牌周边创意",
        "Plot sin(x) from 0 to 2*pi. Generate the resulting graph image.": "绘制 sin(x) 从 0 到 2*pi 的图像。生成所得的图形图像",
        "Design a custom birthday card.": "设计定制生日贺卡",
        "Link a paid API key here.": "在此链接付费的 API 密钥",
        "Ready to chat!": "准备好聊天了！",
        "Aspect ratio": "纵横比",
        "Resolution": "分辨率",
        "Gemini 2.5 Pro Preview TTS": "Gemini 2.5 Pro 预览版 TTS",
        "Our 2.5 Pro text-to-speech audio model optimized for powerful, low-latency speech generation for more natural outputs and easier to steer prompts.": "我们的 2.5 Pro 文本转语音音频模型，针对强大、低延迟的语音生成进行了优化，可提供更自然的输出并更易于控制提示。",
        "Gemini 2.5 Flash Preview TTS": "Gemini 2.5 Flash 预览版 TTS",
        "Our 2.5 Flash text-to-speech audio model optimized for price-performant, low-latency, controllable speech generation.": "我们的 2.5 Flash 文本转语音音频模型，针对性价比高、低延迟、可控的语音生成进行了优化。",
        "Gemini 2.5 Flash Native Audio Preview 09-2025": "Gemini 2.5 Flash 原生音频预览版 09-2025",
        "Our native audio models optimized for higher quality audio outputs with better pacing, voice naturalness, verbosity, and mood.": "我们的原生音频模型，针对更高质量的音频输出进行了优化，具有更好的节奏、语音自然度、冗长程度和情绪。",
        "Talk to Gemini live": "与 Gemini Live 对话",
        "Talk": "说话",
        "Share Screen": "共享屏幕",
        "Start typing a prompt": "开始输入提示词",
        "Voice": "声音",
        "Turn coverage": "轮次覆盖",
        "Affective dialog": "情感对话",
        "Proactive audio": "主动音频",
        "Session Context": "会话上下文",
        "Automatic Function Response": "自动函数响应",
        "Clear the chat to start a new stream": "清空聊天以开始新流",
        "Our state-of-the-art video generation model, available to developers on the paid tier of the Gemini API.": "我们最先进的视频生成模型，可供 Gemini API 付费层级的开发者使用。",
        "Our most balanced multimodal model with great performance across all tasks.": "我们最均衡的多模态模型，在所有任务中均表现出色。",
        "Knowledge cut off: Aug 2024": "知识截止日期: 2024 年 8 月",
        "Our advanced reasoning model, which excels at coding and complex reasoning tasks": "我们的高级推理模型，在编码和复杂推理任务中表现出色",
        "Gemini Robotics-ER 1.5 Preview": "Gemini Robotics-ER 1.5 预览版",
        "Gemini Robotics-ER, short for Gemini Robotics-Embodied Reasoning, is a thinking model that enhances robots' abilities to understand and interact with the physical world.": "Gemini Robotics-ER，即 Gemini 机器人具身推理的缩写，是一个思考模型，可增强机器人理解物理世界并与之交互的能力。",
        "Set the thinking level": "设置思考深度",
        "Low": "低",
        "Medium": "中",
        "Higher resolutions may provide better understanding but use more tokens.": "媒体清晰度档次：控制 AI 处理图片或视频的清晰度；「高」细节更丰富但消耗更多 Token，「低」更快但细节较少，「默认」兼顾速度与细节。",
        "Truncate response including partial string": "截断响应（包括部分字符串）",
        "Expand prompts history": "展开提示历史",
        "Generate Python code for a simple calculator app": "为简单计算器应用生成 Python 代码",
        "Design a REST API for a social media platform.": "为社交媒体平台设计 REST API。",
        "Generate a scavenger hunt for street food around the city of Seoul, Korea": "生成首尔街头美食寻宝游戏",
        "Generate a Docker script to create a simple linux machine.": "生成 Docker 脚本来创建简单的 Linux 机器。",
        "Teach me a lesson on quadratic equations. Assume I know absolutely nothing about it": "教我二次方程。假设我对此一无所知",
        "Generate a high school revision guide on quantum computing": "生成量子计算的高中复习指南",
        "For Gemini 3, best results at default 1.0. Lower values may impact reasoning.": "Gemini 3 默认温度 1.0 最优（低则影响推理），温度控 AI 创造力：低温谨慎准确缺创意，高温大胆有创意但可能不准。",
        "Minimal": "最低",
        "No Thinking": "不思考",
        "Optimized for fastest response and lowest cost": "针对最快响应与最低成本优化",
        "End Tokens": "结束标记",
        "New: Control your API cost": "新功能：控制你的 API 成本",
        "Set a monthly spend cap to prevent accidental overspending": "设置每月支出上限，防止意外超支",
        "Create a spend cap": "创建支出上限",
        "Imagen 4 Fast": "Imagen 4 快速版",
        "Veo 3.1 fast": "Veo 3.1 快速版",
        "The configuration is for working with Angular + TypeScript application. The Code Assistant is instructed to work with Angular components, services, and modules. It follows strict guidelines for using the Gemini API.": "此配置用于 Angular + TypeScript 应用。代码助手被指示使用 Angular 组件、服务和模块。它遵循使用 Gemini API 的严格准则。",
        "Select the model for the code assistant": "为代码助手选择模型",
        "Select model for chat": "选择聊天模型",
        "Framework": "框架",
        "Free requests": "免费请求",
        "You're currently using free tier requests.": "你当前正在使用免费层级请求。",
        "Microphone source": "麦克风来源",
        "Max context size": "最大上下文大小",
        "Target context size": "目标上下文大小",
        "Expand session context": "展开会话上下文",
        "Expand tools": "展开工具",
        "Number of tokens accumulated before sliding the context window": "在上下文窗口滑动之前累计的 Token 数量",
        "Choose a system instructions configuration to use with the applet": "选择要与小程序一起使用的系统指令配置",
        "Select the audio source for the speech-to-text feature": "选择语音转文本功能的音频来源",
        "Edit images with Gemini 2.5 Flash Image": "使用 Gemini 2.5 Flash Image 编辑图像",
        "Conversational voice apps with Gemini Live": "使用 Gemini Live 的对话式语音应用",
        "Bring images to life with Veo 3": "使用 Veo 3 让图像动起来",
        "Access real-time info with Maps Grounding": "使用地图定位访问实时信息",
        "Access real-time info with Search Grounding": "使用搜索定位访问实时信息",
        "Gemini in your app": "应用中的 Gemini",
        "Chat powered by Gemini 3 Pro": "由 Gemini 3 Pro 驱动的聊天",
        "Control image aspect ratios with Nano Banana Pro": "使用 Nano Banana Pro 控制图像输出纵横比",
        "Analyze images with Gemini": "使用 Gemini 分析图像",
        "Low-latency responses with Flash-Lite": "使用 Flash-Lite 的低延迟响应",
        "Understand video inputs with Gemini": "使用 Gemini 理解视频输入",
        "Transcribe audio using Gemini 2.5 Flash": "使用 Gemini 2.5 Flash 转录音频",
        "Enable Thinking for complex queries": "为复杂查询启用思考模式",
        "Convert text to natural-sounding speech": "将文本转换为自然语音",
        "Theme": "主题",
        "Applet notifications": "Applet 通知",
        "Light": "明亮",
        "Dark": "暗黑",
        "System": "跟随系统",
        "Submit prompt key": "提交提示词快捷键",
        "View status": "查看状态",
        "Terms of service": "服务条款",
        "Privacy policy": "隐私政策",
        "Send feedback": "发送反馈",
        "Billing Support": "计费支持",
        "Google Account:": "Google 账户：",
        "Temporary chat toggle": "临时对话切换",
        "Live": "实时",
        "Video": "视频",
        "Audio": "音频",
        "Copy to clipboard": "复制到剪贴板",
        "developer guide docs": "开发者指南文档",
        "No API key selected": "未选择 API 密钥",
        "Response ready.": "回复已生成。",
        "Use Arrow Up and Arrow Down to select a turn, Enter to jump to it, and Escape to return to the chat.": "使用方向上键和下键选择轮次，按 Enter 跳转，按 Escape 返回聊天。",
        "Thinking Level": "思考深度",
        "Expand or collapse tools": "展开或折叠工具",
        "Expand or collapse advanced settings": "展开或折叠高级设置",
        "Source:": "来源：",
        "Enter a prompt to generate an app": "输入提示词以生成应用",
        "Model:": "模型：",
        "Speech to text": "语音转文本",
        "Insert files (text, images, audio, video) into your prompt.": "将文件（文本、图像、音频、视频）插入到提示词中。",
        "Logs and Datasets": "日志与数据集",
        "Usage and Billing": "用量与计费",
        "Copy project ID": "复制项目 ID",
        "View billing": "查看计费",
        "View usage": "查看用量",
        "Enable logging": "启用日志记录",
        "Link to documentation for logging and datasets": "日志和数据集文档链接",
        "Time range": "时间范围",
        "Billing Tier": "计费层级",
        "My Billing Account": "我的结算账户",
        "· Postpay": "· 后付费",
        "System instruction deleted": "系统指令已删除",
        "0 logs selected": "已选择 0 条日志",
        "Create dataset": "创建数据集",
        "Add to existing dataset": "添加到现有数据集",
        "Per page:": "每页：",
        "0 of 0": "0 / 0",
        "Previous page": "上一页",
        "Next page": "下一页",
        "Datasets": "数据集",
        "Select library view": "选择资料库视图",
        "Untitled": "未命名",
        "Spend": "费用",
        "Created": "创建时间",
        "Quota Tier": "配额层级",
        "Project filter": "项目筛选",
        "View spend": "查看费用",
        "API key": "API 密钥",
        "Gemini API Key": "Gemini API 密钥",
        "This Month": "本月",
        "Paid tier 1": "付费层级 1",
        "Requests": "请求数",
        "Success Rate": "成功率",
        "Generate content & Live API": "生成内容与 Live API",
        "Embed content": "嵌入内容",
        "Embedding Tokens per model": "每个模型的嵌入 Token 数",
        "Embedding Requests per model": "每个模型的嵌入请求数",
        "Updates": "更新",
        "Explore Nano Banana 2": "探索 Nano Banana 2",
        "Pro-level visual intelligence with Flash-speed efficiency and reality-grounded generation capabilities.": "专业级视觉智能，兼具 Flash 级效率与基于真实世界的生成能力。",
        "Try Gemini 3.1 Pro": "体验 Gemini 3.1 Pro",
        "Speed with intelligence.": "兼具速度与智能。",
        "Overages may occur for up to 10 minutes.": "超额使用状态最多可能延迟 10 分钟显示。",
        "Resets on the first day of each month (PST).": "每月第一天（PST）重置。",
        "Cost information may take up to 24 hours to update.": "费用信息最多可能需要 24 小时更新。",
        "Billing total reflects only Gemini API usage and does not include usage of other Google Cloud products or Google AI Studio.": "计费总额仅反映 Gemini API 的使用情况，不包含其他 Google Cloud 产品或 Google AI Studio 的用量。",
        "Model-filtered usage is unavailable prior to January 15, 2026 PST.": "按模型筛选的用量数据在 2026 年 1 月 15 日（PST）之前不可用。",
        "This is an estimated cost if you make the same request via API.": "如果通过 API 发起相同请求，这是预估费用。",
        "Usage on AI Studio is free when no API key is selected.": "未选择 API 密钥时，AI Studio 中的使用是免费的。",
        "Input Token cost:": "输入令牌费用：",
        "Output Token cost:": "输出令牌费用：",
        "Google AI models": "Google AI 模型",
        "may make mistakes, so double-check outputs.": "可能会出错，请务必核对输出。",
        "Rate Limit Docs": "速率限制文档",
        "Compare tiers": "比较层级",
        "Peak usage per model compared to its limit over this month": "本月各模型峰值用量与其限额对比",
        "Toggle view all models": "切换显示所有模型",
        "View in charts": "在图表中查看",
        "Usage data may take up to 15 minutes to update.": "用量数据最多可能需要 15 分钟更新。",
        "Map grounding": "地图 Grounding",
        "See more": "查看更多",
        "Agree": "同意",
        "No thanks": "不用了",
        "Human Eval": "人工评估",
        "High": "高",
        "Auto": "自动",
        "Manual": "手动",
        "Close": "关闭",
        "Open": "打开",
        "Select": "选择",
        "Deselect": "取消选择",
        "Filter": "过滤器",
        "Sort": "排序",
        "Search": "搜索",
        "Refresh": "刷新",
        "Export": "导出",
        "Import": "导入",
        "Download": "下载",
        "Share": "分享",
        "More": "更多",
        "Less": "更少",
        "Show more": "显示更多",
        "Show less": "显示更少",
        "View all": "查看全部",
        "Clear all": "清除全部",
        "Reset": "重置",
        "Apply": "应用",
        "Done": "完成",
        "Back": "返回",
        "Next": "下一步",
        "Previous": "上一步",
        "Finish": "完成",
        "Skip": "跳过",
        "Edit safety settings": "编辑安全设置",
        "Add stop token": "添加停止标记",
        "Maximum output tokens": "最大输出 Token 数",
        "Scroll right": "向右滚动",
        "Copy API key": "复制 API 密钥",
        "View AI Studio and Gemini status page": "查看 AI Studio 和 Gemini 状态页面",
        "Scroll left": "向左滚动",
        "Scroll to top": "滚动到顶部",
        "Scroll to bottom": "滚动到底部",
        "Toggle preview": "切换预览",
        "Toggle code": "切换代码",
        "Minimize": "最小化",
        "Maximize": "最大化",
        "Restore": "恢复",
        "API keys": "API 密钥",
        "Projects": "项目",
        "Logs & Datasets": "日志与数据集",
        "filtered by tag": "按标签过滤",
        "All tags": "所有标签",
        "Edit app name and description": "编辑应用名称和描述",
        "Copy app": "复制应用",
        "Download app": "下载应用",
        "Save to GitHub": "保存到 GitHub",
        "Deploy app": "部署应用",
        "Share app": "分享应用",
        "Hide code editor": "隐藏代码编辑器",
        "Hide preview": "隐藏预览",
        "Switch to API Key for your app": "切换应用的 API 密钥",
        "Annotate app": "标注应用",
        "Show code editor": "显示代码编辑器",
        "Make the app fullscreen": "全屏显示应用",
        "Select device preview": "选择设备预览",
        "Reload the app": "重新加载应用",
        "Show in editor": "在编辑器中显示",
        "Reset the conversation": "重置对话",
        "Move": "移动",
        "Sort by": "排序方式",
        "Modified": "修改时间",
        "Opened": "打开时间",
        "Prompt type": "提示词类型",
        "All prompt types": "所有提示词类型",
        "Structured prompt": "结构化提示词",
        "Freeform prompt": "自由格式提示词",
        "Table": "表格",
        "Grid": "网格",
        "Type": "类型",
        "Last opened": "最后打开",
        "Date created": "创建日期",
        "Owner": "所有者",
        "Updated": "已更新",
        "Chat prompt": "对话提示词",
        "Open in Drive": "在云端硬盘中打开",
        "All": "全部",
        "Shared with me": "与我共享",
        "My history": "我的历史",
        "me": "我",
        "Empty Trash": "清空回收站",
        "Empty My Library Trash": "清空我的库回收站",
        "All items in Trash will be deleted permanently.": "回收站中的所有项目将被永久删除。",
        "New folder": "新建文件夹",
        "Move to Trash": "移至回收站",
        "Move to...": "移至...",
        "Delete forever": "永久删除",
        "Make a copy": "复制副本",
        "Details": "详细信息",
        "Activity": "活动",
        "Sharing": "共享",
        "Create new folder": "创建新文件夹",
        "Upload files": "上传文件",
        "Upload Zip file": "上传 Zip 文件",
        "Create new file": "创建新文件",
        "Folder name": "文件夹名称",
        "Suggestions": "建议",
        "No suggestions available": "暂无建议",
        "Clear conversation": "清空对话",
        "Stop generating": "停止生成",
        "Regenerate response": "重新生成响应",
        "Copy response": "复制响应",
        "Insert code": "插入代码",
        "Apply changes": "应用更改",
        "Discard changes": "放弃更改",
        "View diff": "查看差异",
        "Accept": "接受",
        "Reject": "拒绝",
        "Code changes": "代码更改",
        "No changes": "无更改",
        "Showing changes": "显示更改",
        "Hide changes": "隐藏更改",
        "Editor settings": "编辑器设置",
        "The following settings are available for your code editor.": "以下是您的代码编辑器可用的设置。",
        "Text wrapping": "文本换行",
        "The text wraps around the edges of the editor.": "文本将在编辑器边缘自动换行。",
        "Font ligatures": "字体连字",
        "Render the text with font ligatures.": "使用字体连字渲染文本。",
        "Minimap": "缩略图",
        "Render the minimap with the file overview.": "渲染带有文件概览的缩略图。",
        "Folding": "代码折叠",
        "Enable folding to collapse code blocks.": "启用折叠以收起代码块。",
        "Line numbers": "行号",
        "Render the line numbers for each line of code.": "为每行代码显示行号。",
        "Sticky scroll": "粘性滚动",
        "Enable sticky scroll to show the nested code blocks.": "启用粘性滚动以显示嵌套的代码块。",
        "Render indentation guides": "渲染缩进参考线",
        "Render indentation guides for each line of code.": "为每行代码渲染缩进参考线。",

        // --- AI Studio 2026年6月新增 UI 元素汉化 ---
        "Products and apps": "产品和应用",

        // AI 实验室 - 使用代理构建卡片
        "Antigravity Preview": "Antigravity 预览版",
        "A general-purpose autonomous agent running in a remote, Google-hosted Linux environment.": "在 Google 托管的远程 Linux 环境中运行的通用自主代理。",
        "AI Talk Radio": "AI 语音电台",
        "Transforms a text source into a polished, simulated radio show with hosts, callers, and background music.": "将文本源转化为带有主持人、听众和背景音乐的精致模拟电台节目。",
        "Customer Support": "客户支持",
        "Scans a website to build a custom knowledge base and answer support questions using that content.": "扫描网站构建自定义知识库，并使用该内容回答支持问题。",
        "Data Analyst": "数据分析师",
        "Delivers interactive business intelligence and data analysis using the Microsoft Northwind dataset.": "使用 Microsoft Northwind 数据集提供交互式商业智能和数据分析。",
        "Document Processor": "文档处理器",
        "Reconciles expenses and invoices, verifies vendors, and creates interactive HTML slideshow reports.": "核对费用和发票，验证供应商，并创建交互式 HTML 幻灯片报告。",
        "Repo Maintainer": "仓库维护者",
        "Analyzes your codebase to identify issues, answer questions, and generate bug-fixing patches.": "分析你的代码库，识别问题，回答问题，并生成修复补丁。",

        // 工具菜单弹窗
        "Edit Structured outputs": "编辑结构化输出",
        "Edit Function calling": "编辑函数调用",

        // 更多操作菜单
        "Delete prompt": "删除提示词",
        "Toggle temporary chat": "切换临时对话",
        "Toggle viewing raw output": "切换原始输出模式",

        // 模型选择器
        "Antigravity Agent Preview": "Antigravity Agent 预览版",
        "Search for a model or agent": "搜索模型或代理",

        // 模型选择器 - Antigravity 代理详情
        // 模型描述文本
        "Our most intelligent model for sustained frontier performance in agentic and coding tasks.": "我们最智能的模型，在代理和编码任务中提供持续的前沿性能。",

        // 提示词设置面板
        "Saved": "已保存",
        "+ Create new instruction": "+ 创建新指令",
        "Title": "标题",

        // 对比视图
        "Get Code": "获取代码"
    };

    const longFormTranslations = new Map([
        [`Again and Again!: Composition Breakdown A driving, atmospheric EDM intro defined by building rhythmic tension. The segment is anchored by a sharp, punchy kick drum hitting every beat in a strict four-on-the-floor pattern. The rhythm is mechanical and consistent, with crisp, ticking hi-hats providing a steady sixteenth-note subdivision. The instrumentation features a muffled, rhythmic synthesizer pluck that slowly becomes brighter and more resonant as a low-pass filter opens over time. There are no vocals in this segment. The melodic structure is a repetitive two-bar loop in a minor key, establishing a dark but energetic foundation. The interaction between the dry, central kick drum and the wide, stereo-imaged hi-hats creates a sense of imminent movement. The atmosphere is expectant and underground, evoking a crowded club space before the main melody begins.`, `《Again and Again!》：结构拆解。一个富有推进力、氛围感十足的 EDM 引子，以逐步堆积的节奏张力为核心。这个段落由每拍敲击、严格四四拍的锐利踢鼓作为支点。节奏机械而稳定，清脆如钟摆般的踩镲持续提供十六分音符切分。配器使用了一条带有低通滤波逐渐打开效果的闷音节奏型合成器拨弦，音色会慢慢变亮、共鸣感变强。本段没有人声。旋律结构是在小调上反复循环的两小节动机，为整首歌建立起黑暗但充满能量的底色。干脆直接的中置踢鼓与宽阔立体声踩镲之间的互动营造出蓄势待发的感觉。整体氛围充满期待且带有地下俱乐部气息，像主旋律登场前拥挤舞池中的前奏时刻。`],
        [`Lyrics: "Over and over, the feeling is new / Over and over, it's taking its cue / Over and over, the rhythm is true / Over and over, I'm finding it here." A hypnotic, building Tech House verse defined by the introduction of the primary vocal hook. The segment is anchored by a deep, side-chained sub-bass that pulses in sync with a steady four-on-the-floor kick drum. The rhythm is augmented by a dry, snapping clap on the second and fourth beats of every bar. The instrumentation includes a percussive synthesizer melody that sounds like a metallic woodblock, playing a complex, syncopated pattern. The vocal performance features a female soprano with a bright, crystalline timbre, chanting the central English phrase with a sharp, rhythmic delivery that mirrors the drum pattern. The melodic structure is simple and repetitive, staying on a single root note to maintain focus on the groove. The interaction between the dry, upfront vocal and the deep, vibrating bass creates a physical sense of momentum. The atmosphere is focused and immersive, typical of a mid-set transition.`, `歌词：“一遍又一遍，感觉焕然一新 / 一遍又一遍，它顺势而来 / 一遍又一遍，节奏真实而坚定 / 一遍又一遍，我在这里找到了它。”这是一个带有催眠感、逐步推进的 Tech House 主歌，以主人声 hook 的引入为定义。这个段落由深沉、带 sidechain 效果的次低音作为核心，并与稳定的四四拍踢鼓同步脉动。节奏上在每小节第二拍和第四拍加入干脆利落的击掌声加以强化。配器中包含一条像金属木块般敲击质感的打击型合成器旋律，演奏复杂而切分明显的节奏型。人声采用明亮、晶莹的女高音，以锐利且富有节奏感的方式吟唱核心英文短句，与鼓点形成镜像呼应。旋律结构简单且重复，基本停留在单一主音上，以保持 groove 的集中度。干燥、贴近前景的人声与深沉震动的低频相互作用，带来很强的身体推进感。整体氛围专注而沉浸，典型于 DJ set 中段的过渡段落。`],
        [`Lyrics: "Again and again! / Again and again! / Again and again! / Again and again!" A massive, high-energy Big Room EDM drop defined by an explosion of sound and frequency. The segment is anchored by a heavy, distorted four-on-the-floor kick drum and a thunderous, vibrating sub-bass. The rhythm is relentless and explosive, featuring rapid snare rolls and crashing open-air hi-hats. The instrumentation is dominated by a thick wall of 'supersaw' synthesizers playing anthemic, triumphant chords in a high register, side-chained heavily to the kick to create a pumping effect. The vocal performance features the female soprano with a bright, crystalline timbre, belting the central English phrase with maximum power and energy, layered with choral harmonies for increased width. The melodic structure is anthemic and soaring. The interaction between the intense, pumping synths and the powerful vocals creates a 'wall of sound' that is both overwhelming and euphoric. The atmosphere is one of pure peak-time celebration, reminiscent of a major festival climax.`, `歌词：“一遍又一遍！/ 一遍又一遍！/ 一遍又一遍！/ 一遍又一遍！”这是一个庞大且高能的 Big Room EDM drop，以频谱与能量的全面爆发为特征。该段落由厚重、失真的四四拍踢鼓和雷鸣般震动的次低音支撑。节奏毫不松懈、极具爆发力，包含快速军鼓滚奏与炸裂的开放式踩镲。配器主体是一整面厚重的 supersaw 合成器墙，在高音区演奏史诗感、凯旋感十足的和弦，并通过强 sidechain 与踢鼓形成明显的泵感。人声部分由明亮通透的女高音全力唱出核心英文短句，并叠加合唱和声拓宽声场。旋律结构高昂上扬、充满颂歌感。强烈起伏的合成器与高能人声共同形成压倒性的“声墙”，带来眩晕而狂喜的体验。整体氛围是纯粹的黄金时段庆典感，像大型音乐节最高潮的瞬间。`],
        [`Lyrics: "Over and over, the focus is clear / Over and over, I'm holding it near / Over and over, the sound is the cure / Over and over, it's making me pure." A hypnotic, building Tech House verse defined by the continuation of the vocal groove. The segment is anchored by a deep, side-chained sub-bass and a steady four-on-the-floor kick drum that maintains the track's driving pulse. The rhythm is tight and repetitive, incorporating subtle percussion like digital shakers and rim-shots. The instrumentation includes a percussive, metallic synthesizer lead playing a syncopated, staccato melody that dances around the vocal line. The vocal performance features a female soprano with a bright, crystalline timbre, delivering the core English phrase with a precise, almost mechanical cadence. The melodic structure is restricted, allowing the rhythm to take precedence. The interaction between the high-pitched percussive synths and the low sub-bass creates a full-spectrum frequency experience. The atmosphere is relentless and high-energy, maintaining the energy established in the previous chorus.`, `歌词：“一遍又一遍，焦点愈发清晰 / 一遍又一遍，我将它贴近心口 / 一遍又一遍，声音就是解药 / 一遍又一遍，它让我愈加纯粹。”这是一个继续延展人声 groove 的催眠式推进型 Tech House 主歌。该段落由深沉、带 sidechain 的次低音和稳定的四四拍踢鼓支撑，维持整首歌持续向前的脉冲。节奏紧凑且重复，并加入数字沙锤、rim-shot 等细微打击乐细节。配器中包含一条带金属质感的打击型合成器主旋律，以切分而短促的音型围绕人声线条跳动。人声依旧采用明亮晶透的女高音，以精确、近乎机械般的语气节奏唱出核心英文短句。旋律结构受到克制，让节奏成为第一主角。高音打击感合成器与深沉低频之间的互动形成覆盖全频段的听感。整体氛围持续高压高能，延续前一个副歌建立起来的推动力。`],
        [`Lyrics: "Again and again! / Again and again! / Again and again! / Again and again!" A massive, high-energy Big Room EDM drop defined by a final, full-frequency explosion. The segment is anchored by a heavy, distorted four-on-the-floor kick drum and a thunderous, vibrating sub-bass that fills the room. The rhythm is relentless and explosive, featuring crashing open-air hi-hats and double-time snare hits. The instrumentation is dominated by a wall of 'supersaw' synthesizers playing a triumphant, high-decibel melodic progression, heavily side-chained to the kick drum for a breathing rhythmic effect. The vocal performance features the female soprano with a bright, crystalline timbre, belting the central English phrase with overwhelming energy and power. The melodic structure is anthemic and extremely catchy. The interaction between the soaring melodic leads and the heavy, saturated low end creates a sense of total immersion. The atmosphere is transcendental and euphoric, representing the final climax of the track.`, `歌词：“一遍又一遍！/ 一遍又一遍！/ 一遍又一遍！/ 一遍又一遍！”这是最终段的大型高能 Big Room EDM drop，以全频段的终极爆发为核心。该段落由厚重失真的四四拍踢鼓和充满整个空间的雷鸣式次低音支撑。节奏持续猛烈，包含炸裂的开放踩镲与双倍速度的军鼓击打。配器主体是一堵 supersaw 合成器墙，演奏高分贝、凯旋式的旋律推进，并通过强 sidechain 与踢鼓形成呼吸般的节奏起伏。人声采用明亮晶透的女高音，以压倒性的力量和能量高声唱出核心英文短句。旋律结构极具颂歌感且非常洗脑。高飞的旋律主线与厚重饱和的低频彼此作用，带来彻底沉浸的听感。整体氛围超越现实、极度亢奋，代表着整首歌的最终高潮。`],
        [`Lyrics: "Again and again. / Again and again." A functional, beat-driven EDM outro defined by the gradual subtraction of melodic layers. The segment is anchored by the same four-on-the-floor kick drum and crisp hi-hats that opened the song, providing a clear mix-out point. The rhythm remains steady and mechanical. The instrumentation features the fading echoes of the synth lead and the sub-bass, which are slowly filtered out, leaving only a ticking percussion loop. The vocal performance features the female soprano with a bright, crystalline timbre, whispering the final English repetitions with a dry, rhythmic tone until they eventually stop. The melodic structure simplifies into a single recurring note before dissolving. The interaction between the remaining elements is sparse and clean. The atmosphere is resolving and steady, transitioning the listener away from the peak energy back to a neutral state.`, `歌词：“一遍又一遍。/ 一遍又一遍。”这是一个以节拍为主导、功能性很强的 EDM 尾奏，其特点是旋律层逐步被抽离。该段落由与开头相同的四四拍踢鼓和清脆踩镲维持，为 DJ 混出提供清晰的落点。节奏依然稳定而机械。配器中，合成器主旋律与次低音的回声逐渐淡出并被滤除，最终只留下滴答作响的打击循环。人声依旧为明亮晶透的女高音，以干燥且带节奏感的低声耳语重复最后的英文短句，直到完全停下。旋律结构最终简化为一个反复出现的单音，然后慢慢消散。剩余元素之间的互动稀疏而干净。整体氛围平稳收束，把听众从巅峰能量中带回中性状态。`],

        [`Born for This Moment: Composition Breakdown A focused, atmospheric Cinematic introduction defined by a sense of internal focus. The segment is anchored by a deep, sustaining double bass note that provides a grounded foundation. The rhythm is sparse and uneven, featuring only a distant, muffled timpani hit that sounds like a heartbeat. The instrumentation features a solo cello playing a mournful but steady minor-key melody, layered with cold, echoing electric guitar textures in the far background. The melodic structure is slow and deliberate, evocative of a person taking a final, deep breath before a monumental task. The interaction between the dry cello and the cavernous reverb on the guitar creates a sense of profound solitude and preparation, typical of a 'preparation montage' in modern film scores.`, `《Born for This Moment》：结构拆解。一个专注、充满氛围感的电影式开场，以强烈的内在聚焦感为核心。该段落由一枚深沉、持续延音的低音提琴长音奠定沉稳基础。节奏稀疏且不均匀，只保留远处闷沉如心跳般的定音鼓敲击。配器中，一把独奏大提琴演奏哀而不伤、稳定前行的小调旋律，远景背景则叠加冰冷而带回声的电吉他纹理。旋律结构缓慢而克制，像一个人在执行重大任务前做出最后一次深呼吸。干燥贴近的大提琴与带有巨大空间混响的吉他之间的反差，营造出深刻的孤独感和准备感，这种氛围非常像现代电影配乐里的“准备蒙太奇”。`],
        [`An escalating, driving Orchestral Hybrid section defined by rhythmic tension. The segment is anchored by 'spiccato' violins playing rapid, mechanical sixteenth-notes that create a ticking, urgent momentum. The rhythm section expands to include a steady, sharp military snare drum playing a ghost-note pattern, reminiscent of a soldier readying their gear. The instrumentation includes a growing section of cellos and violas that join the rhythmic pulse, while a low-register French horn begins to play a recurring, two-note warning call. The melodic structure is repetitive and building in volume. The interaction between the frantic strings and the heavy, stable horns simulates the feeling of high-speed travel or an engine revving up. The atmosphere is determined and industrial, typical of an action-movie buildup.`, `这是一个不断升级、充满推进感的管弦混合段落，以节奏张力为主要特征。该段落由使用 spiccato 奏法的小提琴快速、机械地演奏十六分音符，形成滴答作响般急迫的推进力。节奏组进一步扩展，加入稳定而锐利的军鼓幽灵音型，让人联想到士兵在战前整理装备。配器中，越来越多的大提琴和中提琴开始加入节奏脉冲，同时低音区的圆号吹出反复出现的双音警示动机。旋律结构重复并逐渐增强音量。急促的弦乐与沉稳厚重的圆号共同制造出高速移动或引擎逐渐轰鸣升温的感觉。整体氛围坚定、工业感强，典型于动作电影的蓄势段。`],
        [`A high-stakes, aggressive Cinematic climax defined by industrial weight and orchestral power. The segment is anchored by thunderous, distorted taiko drums and cinematic 'braams'—long, buzzing, metallic horn stabs that dominate the low frequencies. The rhythm is a heavy, syncopated march with claps on the two and four. The instrumentation features a full brass section playing an anthemic, ascending melody in a bright major key, supported by massive, buzzing synthesizer bass lines that add a modern, grit-filled texture. High-register violins provide a frantic, fluttering counter-melody that sits atop the mix. The interaction between the crushing percussion and the soaring brass creates a feeling of overwhelming, unstoppable force. The atmosphere is triumphant and explosive, evoking the moment the character finally steps into the arena.`, `这是一个高风险、攻击性十足的电影高潮段，以工业般的重量感和管弦乐力量为核心。该段落由雷鸣般失真的太鼓与电影配乐中常见的 braam 低频号角音支撑，这些长而嗡鸣、带金属质感的铜管刺音主导了低频区域。节奏是厚重而切分明显的进行曲型，第二拍和第四拍加入拍手。配器中，完整铜管组在明亮大调上奏出不断上扬的史诗旋律，底部则由巨大的嗡鸣合成器贝斯线提供现代而粗粝的纹理。高音区小提琴在顶部铺出紧张、颤动的对位旋律。沉重打击乐与高飞铜管之间的互动，制造出压倒性且势不可挡的力量感。整体氛围凯旋、爆裂，像角色终于踏入决战舞台的那一刻。`],
        [`A suspended, breathtaking Cinematic peak defined by a shift to soaring melody. The segment is anchored by a solo trumpet playing a high, clear, and heroic melody that cuts through the dense texture. The rhythm pulls back, removing the drums and leaving a rhythmic 'hocket' of staccato woodwinds and shimmering harps. The instrumentation includes a wide, lush string ensemble playing long, vibrato-rich chords that swell with emotion. A deep pipe organ texture provides a spiritual, awe-inspiring depth to the harmony. The melodic structure is peak-energy and celebratory. The interaction between the singular, focused trumpet and the vast ocean of strings creates a sense of total victory and clarity. The atmosphere is sublime and epic, reminiscent of the climactic reveal in a superhero film.`, `这是一个悬停般令人屏息的电影高峰段，以旋律转向高空翱翔为标志。该段落由一支独奏小号承担核心，吹出高亢、清晰而英雄感十足的旋律，穿透厚重音墙。节奏部分明显收束，鼓组退场，只留下短促木管与闪烁竖琴形成的节奏性对答。配器中，宽阔而丰盈的弦乐群奏长线条、富含颤音的和弦，不断向上情绪推进；低沉的管风琴纹理则为和声增加精神性与敬畏感。旋律结构处于能量顶峰，充满庆典感。聚焦明确的独奏小号与广阔如海的弦乐之间的互动，营造出彻底胜利与无比清晰的感觉。整体氛围恢弘、神圣，像超级英雄电影中终极揭示的高潮镜头。`],
        [`A resolving, powerful Cinematic outro defined by a sense of finality and legacy. The segment is anchored by the rhythmic 'braam' horn stabs which now slow down to a final, long, decaying note. The rhythm is reduced to a single, resonant drum hit on the final downbeat. The instrumentation features the return of the solo cello, but this time it plays the theme in a triumphant major key, accompanied by a bright acoustic piano playing cascading arpeggios that twinkle like lights. The melodic structure brings the opening 'heartbeat' motif to a grand, resolved conclusion. The interaction between the remaining elements is sparse and clean. The atmosphere is one of profound satisfaction and achievement, ending on a long, reverberant silence that signifies the end of the journey.`, `这是一个收束而有力的电影尾声，以终章感与传承感为主题。该段落由节奏性的 braam 号角刺音再次出现作为支点，但这一次它们逐渐减速，最终延伸为一个漫长衰减的长音。节奏被简化成最后一次共鸣深沉的鼓点。配器中，独奏大提琴重新出现，但这一次它在凯旋的大调中演奏主题，同时明亮的原声钢琴弹出如灯光闪烁般层层流泻的琶音。旋律结构将开头“心跳”动机带回一个宏大而圆满的结局。剩余元素之间的互动稀疏、干净。整体氛围充满深刻的满足感与成就感，最终停留在长久回响的寂静中，象征整段旅程的结束。`],

        [`Smiling Through the Static: Composition Breakdown A bright and jangly 90s Alternative Rock intro defined by a sense of melodic optimism. The segment is anchored by dual-layered electric guitars: one playing a chiming, arpeggiated riff with a light chorus effect, and the other providing a steady, rhythmic strum. The rhythm is driven by a punchy, mid-tempo drum kit featuring a crisp snare and a tambourine highlighting every backbeat. A melodic, round electric bass guitar follows a walking-style pattern characteristic of 60s pop but with a fuzzy, saturated 90s edge. The interaction between the intricate guitar layers and the energetic percussion establishes a sunny, nostalgic foundation. The atmosphere is warm and inviting, evoking the feeling of a sun-drenched afternoon in a suburban backyard.`, `《Smiling Through the Static》：结构拆解。一个明亮、叮当作响的 90 年代另类摇滚引子，以旋律上的乐观感为定义。该段落由双层电吉他支撑：一把弹奏带轻微 chorus 效果的清亮分解和弦 riff，另一把提供稳定而有节奏感的扫弦。节奏由一套有冲击力的中速鼓组驱动，其中清脆军鼓与强调每个反拍的铃鼓最为突出。圆润且富有旋律感的电贝斯采用类似 60 年代流行乐的 walking 走向，但边缘带着 90 年代特有的模糊与饱和质感。复杂细腻的吉他层与充满活力的打击乐互动，共同建立起阳光、怀旧的底色。整体氛围温暖而亲切，让人联想到郊区后院里被阳光晒满的午后。`],
        [`Lyrics: "I found your old letter in a box beneath my bed / Tracing every single word that you never actually said / We had a rhythm, baby, like a summer afternoon / You were my favorite record, played a little out of tune / Now the static on the radio is all I ever hear / But I'm turning up the volume just to keep you near." A heartfelt, emotional 90s Indie Rock verse defined by an intimate vocal focus. The segment is anchored by a solo female vocalist with a soulful, slightly raspy alto timbre, singing with a breathy, conversational delivery close to the microphone. The rhythm is steady but slightly pulled back, featuring a warm, mahogany acoustic guitar strumming simple folk-style chords alongside a deep, sustaining electric bass. The drums play a simple kick-snare pattern with soft hi-hat accents, maintaining a consistent pulse. The instrumentation is sparse enough to leave room for the vocal performance, which features melodic phrasing typical of 60s soul-pop. The interaction between the singer's vulnerable tone and the supportive acoustic bed creates a sense of personal storytelling. The atmosphere is reflective and nostalgic, evoking a teenage girl sharing a secret.`, `歌词：“我在床底下的盒子里找到了你以前写的信 / 一字一句描摹那些你从未真正说出口的话 / 我们曾有一种节奏，亲爱的，就像夏日午后 / 你曾是我最爱的唱片，只是音准微微偏了些 / 如今收音机里的噪音成了我唯一能听见的声音 / 但我仍把音量调大，只为让你离我近一点。”这是一个真挚动人的 90 年代独立摇滚主歌，以亲密的人声表达为核心。该段落由一位独唱女声支撑，她的音色带着灵魂乐气息和轻微沙哑感，以贴近麦克风、带呼吸感、近乎低语般的口语化方式演唱。节奏稳定但略微收敛，由温暖的桃花心木色原声吉他扫出简单的民谣和弦，旁边配以深沉持续的电贝斯。鼓组使用简单的 kick-snare 模式和柔和踩镲点缀，维持稳定脉冲。配器足够克制，为人声留出空间，而人声旋律里带有典型 60 年代 soul-pop 的句法感。歌手脆弱的语气与支撑性的木吉他床之间形成互动，带来一种私人讲述感。整体氛围反思而怀旧，像一个少女在低声分享自己的秘密。`],
        [`Lyrics: "Oh, why did you have to go when we were golden! / Like a secret world that we had already spoken! / You're the melody I can't stop hummin' in my sleep! / A promise that was way too sweet for us to keep! / But I’m smiling through the static, yeah, I’m okay! / I'll dance the heartache into the light of day! / (I'll dance the heartache into the light of day!)" A powerful, anthemic 90s Alternative Rock chorus defined by an explosion of sound and emotion. The segment is anchored by the female vocalist belting in her upper range with a resonant, powerful timbre, conveying intense feeling. The rhythm section is expansive, featuring a driving four-on-the-floor kick drum and crashing crash cymbals that punctuate the melody. The instrumentation features a wall of guitars, including a high-gain distorted electric guitar and a bright acoustic guitar, creating a thick, harmonically rich texture characteristic of 90s pop-rock anthems. A melodic, fuzzy bass line provides a heavy foundation in the low end. The melodic structure is soaring and high-energy, typical of a 60s-inspired anthem reimagined with 90s production. The interaction of the loud guitars and the passionate vocal creates a cathartic release. The atmosphere is euphoric and celebratory, turning heartbreak into a danceable memory.`, `歌词：“哦，当我们正闪闪发光时，你为什么要离开！/ 就像一个我们早已说破的秘密世界！/ 你是那段我在睡梦里都停不下哼唱的旋律！/ 那个甜到我们根本守不住的承诺！/ 但我仍微笑着穿过噪音，是的，我没事！/ 我要把心碎跳进白昼的光里！/ （我要把心碎跳进白昼的光里！）”这是一个强大、充满颂歌感的 90 年代另类摇滚副歌，以情绪与声响的全面爆发为标志。该段落由女主唱在高音区放声高歌，她的音色共鸣充足、力量十足，情感浓烈。节奏组更加开阔，使用驱动感很强的四四拍踢鼓与不断炸开的 crash 镲来强调旋律。配器是一堵吉他墙，包括高增益失真电吉他与明亮原声吉他，共同形成 90 年代流行摇滚赞歌典型的厚实和声纹理。带一点 fuzz 质感的旋律型贝斯在低频提供沉重基础。旋律结构高昂、充满能量，像 60 年代风格赞歌在 90 年代制作语境中的重塑。喧闹吉他与热烈人声的互动形成强烈宣泄感。整体氛围狂喜、庆典化，把心碎转化成可起舞的回忆。`],
        [`Lyrics: "The sidewalk is empty where we used to sit and stare / At the way the golden light was tangling in your hair / I could be bitter, baby, I could let the shadows grow / But I’d rather keep the fire from that magic long ago / So I’m putting on my sneakers and I’m walking down the street / To the rhythm of the memories and the pounding of my feet." A heartfelt, emotional 90s Indie Rock verse defined by an intimate vocal focus. The segment is anchored by a solo female vocalist with a soulful, slightly raspy alto timbre, singing with a breathy, conversational delivery. The rhythm is steady but slightly pulled back, featuring a warm, mahogany acoustic guitar strumming simple folk-style chords alongside a deep, sustaining electric bass. The drums play a simple kick-snare pattern with soft hi-hat accents, maintaining a consistent pulse. The instrumentation focuses on the interplay between the bass and the acoustic guitar, with the electric guitar adding occasional clean, melodic fills. The vocal performance is expressive, building slightly more intensity than the previous verse. The atmosphere is reflective and nostalgic, maintaining the storytelling perspective.`, `歌词：“我们曾并肩坐着发呆的人行道，如今空空荡荡 / 那时金色的光线缠绕在你的发梢 / 我本可以变得苦涩，亲爱的，也可以任由阴影蔓延 / 但我更愿意留住很久以前那份魔法留下的火焰 / 所以我穿上运动鞋，走上街头 / 跟随着回忆的节拍，也跟随着自己脚步的砰然声。”这是一个真挚、情绪丰沛的 90 年代独立摇滚主歌，以亲密的人声聚焦为核心。该段落由一位独唱女声支撑，她的音色带着灵魂气息和轻微沙哑感，以有呼吸感、接近口语的方式演唱。节奏稳定但略微收着，由温暖的桃花心木色原声吉他扫出简单的民谣和弦，搭配深沉持续的电贝斯。鼓组使用简单的 kick-snare 模式并点缀柔和踩镲，保持恒定脉冲。配器重点放在贝斯与原声吉他的互动，电吉他只在局部加入干净而旋律性的填句。人声表现比上一段主歌略微更加强烈。整体氛围依旧反思且怀旧，延续讲述者的叙事视角。`],
        [`Lyrics: "Oh, why did you have to go when we were golden! / Like a secret world that we had already spoken! / You're the melody I can't stop hummin' in my sleep! / A promise that was way too sweet for us to keep! / But I’m smiling through the static, yeah, I’m okay! / I'll dance the heartache into the light of day!" A powerful, anthemic 90s Alternative Rock chorus defined by an explosion of sound and emotion. The segment is anchored by the female vocalist belting in her upper range with a resonant, powerful timbre, conveying intense feeling. The rhythm section is expansive, featuring a driving four-on-the-floor kick drum and crashing crash cymbals that punctuate the melody. The instrumentation features a wall of guitars, including a high-gain distorted electric guitar and a bright acoustic guitar, creating a thick, harmonically rich texture characteristic of 90s pop-rock anthems. A melodic, fuzzy bass line provides a heavy foundation in the low end. The melodic structure is soaring and high-energy, typical of a 60s-inspired anthem reimagined with 90s production. The interaction of the loud guitars and the passionate vocal creates a cathartic release. The atmosphere is euphoric and celebratory, turning heartbreak into a danceable memory.`, `歌词：“哦，当我们正闪闪发光时，你为什么要离开！/ 就像一个我们早已说破的秘密世界！/ 你是那段我在睡梦里都停不下哼唱的旋律！/ 那个甜到我们根本守不住的承诺！/ 但我仍微笑着穿过噪音，是的，我没事！/ 我要把心碎跳进白昼的光里！”这是一个强大、充满颂歌感的 90 年代另类摇滚副歌，以情绪与声响的全面爆发为标志。该段落由女主唱在高音区放声高歌，她的音色共鸣充足、力量十足，情感浓烈。节奏组更加开阔，使用驱动感很强的四四拍踢鼓与不断炸开的 crash 镲来强调旋律。配器是一堵吉他墙，包括高增益失真电吉他与明亮原声吉他，共同形成 90 年代流行摇滚赞歌典型的厚实和声纹理。带一点 fuzz 质感的旋律型贝斯在低频提供沉重基础。旋律结构高昂、充满能量，像 60 年代风格赞歌在 90 年代制作语境中的重塑。喧闹吉他与热烈人声的互动形成强烈宣泄感。整体氛围狂喜、庆典化，把心碎转化成可起舞的回忆。`],
        [`Lyrics: "And if I saw you now, I wouldn't have a thing to say / 'Cause the words are all just colors that have faded into gray / But the heart remembers how the sunlight felt that year / When the music was so loud it drowned out every single fear!" A dynamic, building 90s Alt-Rock bridge defined by a shift in tension and texture. The segment is anchored by a solo electric guitar playing a heavy, muted rhythmic pattern. The drums build energy through a series of rapid snare rolls and floor tom hits, creating a sense of impending climax. The instrumentation features a low, pulsing synthesizer pad that adds an atmospheric 'cinematic' layer beneath the acoustic guitar strums. The vocal performance features the female singer in a higher, more fragile register, layering her voice in harmony for a thick, choral effect typical of 60s girl groups. The melodic structure is ascending and urgent. The atmosphere is suspenseful and emotionally raw, leading into a final release.`, `歌词：“如果现在再见到你，我也许一句话都说不出来 / 因为所有话语都像颜色一样褪成了灰 / 但心还记得那一年阳光照在身上的感觉 / 当时音乐那么响，把所有恐惧都淹没了！”这是一个充满动态推进的 90 年代另类摇滚桥段，以张力与质地的变化为核心。该段落由一把独奏电吉他承担，演奏厚重而闷音的节奏型。鼓组通过一连串快速军鼓滚奏与地嗵鼓击打不断堆高能量，制造即将冲向高潮的感觉。配器中加入低频脉动的合成器铺底，在木吉他扫弦下方增添一层电影感氛围。人声部分由女歌手在更高、更脆弱的音区演唱，并叠加和声，形成类似 60 年代女子组合的浓厚合唱效果。旋律结构不断上行且充满急迫感。整体氛围悬而未决、情感裸露，直指最后一次释放。`],
        [`Lyrics: "We were golden... / (We were golden...) / Yeah, we were golden... / Golden light..." A fading, melodic Alternative Rock outro defined by a return to the intro's jangly textures. The segment is anchored by the rhythmic strumming of an acoustic guitar and a simple, repeating bass line. The drums gradually pull back to a simple snare-and-kick pattern before fading entirely. The instrumentation features a final, clean electric guitar melody that echoes the chorus theme with a 'sparkling' tone. The vocal performance features the female vocalist humming the main hook softly, trailing off with a sigh. The structure is repetitive and resolving. The interaction creates a peaceful, lingering sense of nostalgia. The atmosphere is calm and final, evoking the 'fading light' of a sunset.`, `歌词：“我们曾闪闪发光…… / （我们曾闪闪发光……） / 是啊，我们曾闪闪发光…… / 金色的光……”这是一个逐渐淡出的旋律性另类摇滚尾奏，以回到开头那种叮当质感为特征。该段落由原声吉他的节奏扫弦和一条简单重复的贝斯线支撑。鼓组慢慢收回到基本的军鼓与踢鼓模式，然后完全淡出。配器中，一条干净的电吉他最终旋律以闪光般的音色再次呼应副歌主题。女主唱则轻轻哼唱主 hook，并在一声叹息般的尾音中慢慢消散。结构重复但指向收束。各元素之间的互动营造出平静而绵长的怀旧感。整体氛围安静、终结感明确，像日落时逐渐退去的光线。`],

        [`Acoustic Folk: Composition Breakdown Start with a delicate, fingerpicked melody on a warm, vintage mahogany-body guitar. The audio should capture the high-fidelity texture of fingers sliding on phosphor bronze strings and a soft, rhythmic percussive thumb-tap on the guitar body. Recorded with a wide-stereo XY-microphone configuration to capture natural room resonance.`, `《原声民谣》：结构拆解。以一段细腻的指弹旋律开场，使用音色温暖、带复古感的桃花心木琴身木吉他。音频应清晰捕捉手指在磷青铜琴弦上滑动的高保真质感，以及拇指轻轻敲击琴身形成的柔和节奏性打击感。录音建议使用宽立体声 XY 麦克风配置，以保留自然的房间共鸣。`],
        [`Introduce a subtle, hollow-body cello playing a low, mournful drone in the background.`, `在背景中加入一把微妙的空心共鸣感大提琴，演奏低沉而哀伤的持续音铺底。`],
        [`End with a single, ringing harmonic on the 12th fret that sustains and naturally decays into the sound of a softly crackling fireplace.`, `结尾以 12 品上的一个清脆泛音收束，让它持续回响，并自然衰减到仿佛壁炉轻轻噼啪作响的声音之中。`]
    ]);

    Object.assign(translations, Object.fromEntries(longFormTranslations));

    function normalizeQuotes(str) {
        return str.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
    }

    function spaceIfAsciiEdge(left, mid, right) {
        const l = left || '';
        const m = mid || '';
        const r = right || '';
        const needLeft = Boolean(l && m && (/[A-Za-z0-9]$/.test(l) || (/[^\x00-\xff]$/.test(l) && /^[A-Za-z0-9]/.test(m))));
        const needRight = Boolean(r && m && (/^[A-Za-z0-9]/.test(r) || (/^[^\x00-\xff]/.test(r) && /[A-Za-z0-9]$/.test(m))));
        return `${l}${needLeft ? ' ' : ''}${m}${needRight ? ' ' : ''}${r}`;
    }

    function monthNameToNumber(month) {
        const monthMap = {
            jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
            may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
            september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
        };
        return monthMap[(month || '').toLowerCase()] || month;
    }

    function translateEnglishDateFragments(text) {
        return text
            .replace(
                /(Jan|January|Feb|February|Mar|March|Apr|April|May|Jun|June|Jul|July|Aug|August|Sep|Sept|September|Oct|October|Nov|November|Dec|December)\s+(\d{1,2})\s*-\s*(Jan|January|Feb|February|Mar|March|Apr|April|May|Jun|June|Jul|July|Aug|August|Sep|Sept|September|Oct|October|Nov|November|Dec|December)\s+(\d{1,2}),\s*(\d{4})/gi,
                (_, month1, day1, month2, day2, year) => `${year}年${monthNameToNumber(month1)}月${parseInt(day1, 10)}日 - ${monthNameToNumber(month2)}月${parseInt(day2, 10)}日`
            )
            .replace(
                /(Jan|January|Feb|February|Mar|March|Apr|April|May|Jun|June|Jul|July|Aug|August|Sep|Sept|September|Oct|October|Nov|November|Dec|December)\s+(\d{1,2}),\s*(\d{4})/gi,
                (_, month, day, year) => `${year}年${monthNameToNumber(month)}月${parseInt(day, 10)}日`
            )
            .replace(
                /(Jan|January|Feb|February|Mar|March|Apr|April|May|Jun|June|Jul|July|Aug|August|Sep|Sept|September|Oct|October|Nov|November|Dec|December)-(\d{1,2})-(\d{4})/gi,
                (_, month, day, year) => `${year}年${monthNameToNumber(month)}月${parseInt(day, 10)}日`
            )
            .replace(
                /(Jan|January|Feb|February|Mar|March|Apr|April|May|Jun|June|Jul|July|Aug|August|Sep|Sept|September|Oct|October|Nov|November|Dec|December)\s+(\d{4})/gi,
                (_, month, year) => `${year}年${monthNameToNumber(month)}月`
            )
            .replace(
                /(\d{1,2})\s*月\s*(\d{1,2}),\s*(\d{4})/g,
                (_, m, d, y) => `${y}年${parseInt(m, 10)}月${parseInt(d, 10)}日`
            );
    }

    function translateModelName(raw) {
        const clean = normalizeQuotes((raw || '').replace(/\s+/g, ' ').trim());
        if (!clean) return '';
        if (translations[clean]) return translations[clean];

        let m;
        if ((m = clean.match(/^(.+?) Preview \(([^)]+)\)$/i))) {
            return `${translateModelName(m[1])} 预览版（${translateEnglishDateFragments(m[2].trim())}）`;
        }
        if ((m = clean.match(/^(.+?) Streaming Preview$/i))) {
            return `${translateModelName(m[1])} 流式预览版`;
        }
        if ((m = clean.match(/^(.+?) Live Translate Preview$/i))) {
            return `${translateModelName(m[1])} 实时翻译预览版`;
        }
        if ((m = clean.match(/^(.+?) Live Translate$/i))) {
            return `${translateModelName(m[1])} 实时翻译`;
        }
        if ((m = clean.match(/^(.+?) Extended Thinking$/i))) {
            return `${translateModelName(m[1])} 深度思考版`;
        }
        if ((m = clean.match(/^(.+?) Preview$/i))) {
            return `${translateModelName(m[1])} 预览版`;
        }
        if ((m = clean.match(/^(.+?) Latest$/i))) {
            return `${translateModelName(m[1])} 最新版`;
        }
        return clean;
    }

    function translatePricingLine(text) {
        const duplexMatch = text.match(/^Session:\s*(\$[0-9.]+\/min)\s*audio,\s*(\$[0-9.]+\/min)\s*audio\s*\+\s*video\.\s*Thinking:\s*(\$[0-9.]+)\s*input\s*\/\s*(\$[0-9.]+)\s*output\s*per\s*1M\s*tokens\.?$/i);
        if (duplexMatch) {
            return `会话：${duplexMatch[1]}（音频）、${duplexMatch[2]}（音频 + 视频）。思考：${duplexMatch[3]} 输入 / ${duplexMatch[4]} 输出（每 100 万 Token）。`;
        }

        const pricePartPattern = '(?:input|output):\\s*\\$(?:[0-9.]+(?:\\/(?:req|image|video|song|sec|min))?)?(?:\\s*\\/\\s*output:\\s*\\$(?:[0-9.]+(?:\\/(?:req|image|video|song|sec|min))?)?)?';
        const standaloneMatch = text.match(new RegExp(`^(${pricePartPattern})(?:\\s+through\\s+(.+))?$`, 'i'));
        if (standaloneMatch) {
            const translatedPrice = standaloneMatch[1]
                .replace(/\binput:/ig, '输入:')
                .replace(/\boutput:/ig, '输出:');
            const throughDate = standaloneMatch[2] ? `（优惠截止至 ${translateEnglishDateFragments(standaloneMatch[2].trim())}）` : '';
            return `${translatedPrice}${throughDate}`;
        }

        const match = text.match(new RegExp(`^(.+?)\\s*[•*·]\\s*(${pricePartPattern})(?:\\s+through\\s+(.+))?$`, 'i'));
        if (!match) return null;

        const rawPrefix = match[1].trim();
        const prefixLower = rawPrefix.toLowerCase();
        const prefixMap = {
            'all context lengths': '所有上下文长度',
            'text in / audio out': '文本输入 / 音频输出',
            'audio in / text out': '音频输入 / 文本输出',
            'text, image, video': '文本、图像和视频',
            'text, image and video': '文本、图像和视频',
            'text, image input · text output': '文本、图像输入 · 文本输出',
            'image (*output per image)': '图像 (*每张图像输出)',
            'video (*output per video)': '视频 (*每个视频输出)',
            'video with native audio output': '含原生音频的视频输出',
            'song generation (*output per song)': '歌曲生成 (*每首歌输出)',
            'audio/video': '音频/视频',
            'image/video': '图像/视频',
            'text': '文本',
            'image': '图像',
            'video': '视频',
            'audio': '音频'
        };

        let translatedPrefix = prefixMap[prefixLower];
        if (!translatedPrefix) {
            let m;
            if ((m = rawPrefix.match(/^<=\s*(\d+)K tokens$/i))) {
                translatedPrefix = `<=${m[1]}K 令牌`;
            } else if ((m = rawPrefix.match(/^>\s*(\d+)K tokens$/i))) {
                translatedPrefix = `> ${m[1]}K 令牌`;
            } else if ((m = rawPrefix.match(/^Video \(\*Output per video (720p|1080p|4K)\)$/i))) {
                translatedPrefix = `视频 (*每个 ${m[1]} 视频输出)`;
            } else {
                return null;
            }
        }

        const translatedPrice = match[2]
            .replace(/\binput:/ig, '输入:')
            .replace(/\boutput:/ig, '输出:');
        const throughDate = match[3] ? `（优惠截止至 ${translateEnglishDateFragments(match[3].trim())}）` : '';
        return `${translatedPrefix} • ${translatedPrice}${throughDate}`;
    }

    // 正则表达式替换规则 (处理动态内容)


    // --- v3.7.1 巡检新增：AI Studio 2026-05 可见 UI / 弹层 / 账号区 ---
    Object.assign(translations, {
        "Apps": "应用",
        "Build with Agents": "使用代理构建",
        "Models": "模型",
        "Agents": "代理",
        "Our agent for long-running context gathering & synthesis tasks, optimized for speed and efficiency.": "我们的长时上下文收集与综合任务代理，针对速度和效率进行了优化。",
        "Our SOTA agent for long-running context gathering & synthesis tasks, optimized for maximum search exhaustiveness and report comprehensiveness.": "我们的 SOTA 长时上下文收集与综合任务代理，针对最大搜索穷尽度和报告完整度进行了优化。",
        "Updated Deep Research Agents": "Deep Research Agent 已更新",
        "Build with our new, SOTA deep research agents which offer significantly higher report quality, visual outputs, and deeper integrations with your existing data and tools, including MCPs support.": "使用我们全新的 SOTA 深度研究代理进行构建，获得显著更高的报告质量、可视化输出，并与您现有的数据和工具（包括 MCP 支持）实现更深入集成。",
        "Generate fast, natural speech with Gemini 3.1 Flash TTS. Apply new expressive audio tags for complete, easy-to-steer narration control.": "使用 Gemini 3.1 Flash TTS 快速生成自然语音。应用新的表现力音频标签，实现完整且易控制的旁白。",
        "Google DeepMind's most capable open models": "Google DeepMind 最强大的开放模型",
        "Our most intelligent open models to date, purpose-built for advanced reasoning and agentic workflows. Handle complex instructions, understand images, and process up to 256K context, now open and available to try instantly.": "我们迄今最智能的开放模型，专为高级推理和代理式工作流打造。可处理复杂指令、理解图像，并支持最高 256K 上下文，现在已开放，可立即试用。",
        "Link an API key": "关联 API 密钥",
        "Manage membership": "管理会员资格",
        "Autocomplete": "自动补全",
        "Applet 通知": "小应用通知",
        "Submit prompt shortcut": "提交提示词快捷键",
        "Prompt Manager": "提示词管理器",
        "Remix": "重组",
        "Remix this app": "重组此应用",
        "API Key": "API 密钥",
        "PRO": "专业版",
        "Drag to resize sidebar": "拖动以调整侧边栏大小",
        "Collapse history": "折叠历史记录",
        "Collapse build apps": "折叠应用构建区",
        "Press space for more information.": "按空格查看更多信息。",
        "Send prompt (⌘ + Enter) Append to prompt (Option + Enter)": "发送提示词（⌘ + Enter）；追加到提示词（Option + Enter）",
        "Start typing a prompt to see what our models can do": "输入提示词，看看我们的模型能做什么",
        "Notifications (F8)": "通知（F8）",
        "Drop files here": "将文件拖到此处",
        "Enable applet notifications": "启用小应用通知",
        "Disable applet notifications": "停用小应用通知",
        "Enable autocomplete suggestions while typing": "输入时启用自动补全建议",
        "Disable autocomplete suggestions": "停用自动补全建议",
        "Submit: Cmd + Enter Newline: Enter": "提交：Cmd + Enter；换行：Enter",
        "Submit: Enter Newline: Shift + Enter": "提交：Enter；换行：Shift + Enter",
        "Optimizes for latency": "针对低延迟优化",
        "A balanced choice for general purpose use and solid quality": "通用场景与稳定质量之间的均衡选择",
        "(Recommended) Maximizes reasoning depth": "（推荐）最大化推理深度",
        "to Library 管理": "到资料库管理",
        "到 Library 管理": "到资料库管理",
        "Explore Google models": "探索 Google 模型",
        "Test out our most advanced and newest models.": "测试我们最先进、最新的模型。",
        "Code and Chat": "代码与聊天",
        "Build chatbots, agents, and code with Gemini 3.": "使用 Gemini 3 构建聊天机器人、代理并编写代码。",
        "Speech and Music": "语音与音乐",
        "Real-time voice and video with Live API.": "使用 Live API 进行实时语音和视频互动。",
        "Image generation": "图像生成",
        "Video generation": "视频生成",
        "Close panel": "关闭面板",
        "Model carousel": "模型轮播",
        "Star model": "收藏模型",
        "Unstar model": "取消收藏模型",
        "Release date": "发布日期",
        "This model uses Gemini 3.1 Pro and Gemini 3 Flash pricing. Developers may see both items on their bill.": "此模型使用 Gemini 3.1 Pro 和 Gemini 3 Flash 的定价。开发者可能会在账单中看到这两项。",
        "Gemini 3.1 Flash TTS: Powerful, low-latency speech generation. Enjoy natural outputs, steerable prompts, and new expressive audio tags for precise narration control.": "Gemini 3.1 Flash TTS：强大、低延迟的语音生成。可获得自然输出、可控提示词，以及用于精确旁白控制的新表现力音频标签。",
        "Our most cost-efficient video generation model, designed for rapid iteration and building high-volume applications.": "我们最具成本效益的视频生成模型，专为快速迭代和构建高容量应用而设计。",
        "A Mixture-of-Experts model that activates only 4B parameters per inference, delivering high-performance reasoning with a fraction of the memory cost — ideal for cost-efficient, high-throughput server deployments.": "一种混合专家模型，每次推理仅激活 4B 参数，以极低内存成本提供高性能推理，非常适合高性价比、高吞吐的服务器部署。",
        "Google DeepMind's flagship open-weight dense model, purpose-built for maximum quality in data center environments with a 256K context window and advanced long-context architecture.": "Google DeepMind 的旗舰开放权重稠密模型，专为数据中心环境中的最高质量而打造，具备 256K 上下文窗口和先进的长上下文架构。",
        "Turn text into natural-sounding speech...": "将文字转换为自然语音...",
        "Quick templates": "快速模板",
        "The Everyday Assistant": "日常助理",
        "A helpful and professional personal assistant.": "一位乐于助人且专业的个人助理。",
        "The Guarded NPC": "谨慎的 NPC",
        "Creates multi-character dialogue in a fantasy setting.": "在奇幻场景中创建多角色对话。",
        "The Energetic Co-Host": "活力搭档主持人",
        "Podcast style conversation.": "播客风格对话。",
        "The Master Storyteller": "故事大师",
        "Crafts storytelling narration.": "创作故事叙述旁白。",
        "The Ad Voiceover": "广告旁白",
        "A smooth, premium commercial voice.": "顺滑、高级的商业广告声音。",
        "The Training Guide": "培训讲师",
        "A clear and authoritative corporate trainer.": "清晰且权威的企业培训师。",
        "The Game Show Host": "游戏节目主持人",
        "A vibrant and theatrical host.": "一位充满活力、富有舞台感的主持人。",
        "The Patient Teacher": "耐心老师",
        "A patient and encouraging language teacher.": "一位耐心且鼓励学生的语言老师。",
        "Gemini 3.1 Flash TTS Preview": "Gemini 3.1 Flash TTS 预览版",
        "Expand or collapse model settings": "展开或折叠模型设置",
        "Scene": "场景",
        "Sample Context": "示例上下文",
        "Speech block": "语音片段",
        "Speech block text": "语音片段文本",
        "Add speech block": "添加语音片段",
        "Music player": "音乐播放器",
        "Play": "播放",
        "Seek audio position": "调整音频播放位置",
        "Speaker 1 - Aoede": "发言者 1 - Aoede(伊达)",
        "Speaker settings": "发言者设置",
        "Open voice settings": "打开语音设置",
        "voice settings": "语音设置",
        "e.g. A bustling street at night...": "例如：夜晚熙攘的街道...",
        "e.g. Previous speaker just finished a long story...": "例如：上一位发言者刚讲完一个很长的故事...",
        "[amused] That's a great idea! [laughs] (Type '[' for tags)": "[愉快] 这是个很棒的想法！[笑声]（输入 '[' 可添加标签）",
        "A quiet, professional remote workspace.": "一个安静、专业的远程办公空间。",
        "Steady, efficient, and unhurried. Tone is empathetic, crisp, and reassuring.": "稳定、高效、不慌不忙。语气富有同理心，清晰且令人安心。",

        // --- v3.7.6 新功能菜单悬浮弹窗及子页面漏翻补全 ---
        "Try our SOTA general-purpose autonomous agent running in a remote, Google-hosted Linux environment.": "试用我们最先进的通用自主代理，在 Google 托管的远程 Linux 环境中运行。",
        "Redefining the pareto frontier, delivering near-Pro level intelligence at a fraction of the cost and with unmatched speed.": "重新定义帕累托前沿，以极低成本与无可匹敌的速度提供接近 Pro 级的智能。",
        "Our most cost-efficient model, optimized for high-volume agentic tasks, translation, and simple data processing, is now generally available.": "我们性价比最高的模型，针对高吞吐智能体任务、翻译和简单数据处理进行了优化，现已正式发布。",
        "This agent can execute code, take real actions, and use large number of tokens. You can stop the agent at any time.": "此代理可执行代码、采取实际操作并使用大量 Token。你可以随时停止代理。",
        "Collapse agent disclaimer": "折叠代理免责声明",
        "Expand or collapse environment settings": "展开或折叠环境设置",
        "Environment": "环境",
        "Each execution spins up an isolated environment where your agent can run code and manage files.": "每次执行都会启动一个隔离环境，代理可在其中运行代码和管理文件。",
        "Existing": "现有",
        "Sources": "来源",
        "Add sources": "添加来源",
        "Network": "网络",
        "Add rules": "添加规则",
        "Page not found": "页面未找到",
        "Check that the URL was entered correctly and try again": "请检查 URL 是否输入正确，然后重试",
        "Go to library": "前往资料库",
        "Build an Android app": "构建 Android 应用",
        "Contacts": "通讯录"
    });

    // --- v4.0.0 适配 2026-11 登录态新版全站 UI / Gemini 4 / Omni / Agent ---
    Object.assign(translations, {
        // 1. 全局侧边栏、顶栏、页面标题与命令面板 (Ctrl + /)
        "Explore": "探索",
        "My apps": "我的应用",
        "Manage": "管理",
        "Collapse navigation menu": "折叠导航菜单",
        "Expand navigation menu": "展开导航菜单",
        "Search (Ctrl /)": "搜索 (Ctrl /)",
        "Search (⌘ /)": "搜索 (⌘ /)",
        "Search (Cmd /)": "搜索 (Cmd /)",
        "Command Palette": "命令面板",
        "Type a command or search...": "输入命令或搜索...",
        "Start a chat or vibe code an app": "开始对话或用氛围编程构建应用",
        "Go to Build": "前往构建",
        "Go to Chat": "前往对话",
        "Manage API keys": "管理 API 密钥",
        "Keyboard shortcuts": "键盘快捷键",
        "Start building a new app": "开始构建新应用",
        "Open a new chat prompt": "打开新的对话提示词",
        "Create or view API keys": "创建或查看 API 密钥",
        "Recent": "最近",
        "Navigation": "导航",
        "Help": "帮助",
        "/build · Vibe code an app": "/build · 用氛围编程构建应用",
        "/chat · Start a chat with a model": "/chat · 开始与模型对话",
        "/key · Create an API key": "/key · 创建 API 密钥",
        "/shortcuts · View keyboard shortcuts": "/shortcuts · 查看快捷键",
        "/build. Vibe code an app. Opens sub-menu": "/build · 用氛围编程构建应用（打开子菜单）",
        "/chat. Start a chat with a model. Opens sub-menu": "/chat · 开始与模型对话（打开子菜单）",
        "/key. Create an API key. Opens sub-menu": "/key · 创建 API 密钥（打开子菜单）",
        "/shortcuts. View keyboard shortcuts. Opens sub-menu": "/shortcuts · 查看快捷键（打开子菜单）",

        // 2. Playground 顶栏、空状态、工具栏与运行设置面板
        "Try in Build": "在构建模式中试用",
        "Cutting-edge intelligence, with speed and efficiency for everyday coding and agentic workflows.": "前沿智能，兼具速度与效率，专为日常编码和智能体工作流打造。",
        "Prompts to try": "推荐尝试的提示词",
        "Review my code before I ship it": "在上线前审查我的代码",
        "Find the errors in my hospital bill": "找出我医院账单中的错误",
        "Should my next car be an EV or a hybrid": "我的下一辆车应该买纯电还是混动",
        "Spot the red flags in my apartment lease": "识别我租房合同中的风险条款",
        "This model is not stable and may not be suitable for production use.": "此模型尚不稳定，可能不适合用于生产环境。",
        "Switch model?": "切换模型？",
        "Switching to this model will start a new chat. Content in current chat will be lost. Do you want to continue?": "切换到此模型将开启新对话，当前对话中的内容将会丢失。确定要继续吗？",
        "Switching to this model will start a new chat. Do you want to continue?": "切换到此模型将开启新对话。确定要继续吗？",
        "Import from GitHub": "从 GitHub 导入",
        "Import from Google Drive": "从 Google 云端硬盘导入",
        "Insert images, videos, or files": "插入图片、视频或文件",
        "Insert images or files": "插入图片或文件",
        "Select API key": "选择 API 密钥",
        "API key information": "API 密钥信息",
        "Remove Grounding with Google Search": "移除 Google 实时搜索",
        "Remove URL context": "移除 URL 上下文",
        "Remove Code execution": "移除代码执行",
        "Remove Structured outputs": "移除结构化输出",
        "Remove Function calling": "移除函数调用",
        "Run Ctrl": "运行 Ctrl",
        "Run Cmd": "运行 Cmd",
        "Extra High": "极高",
        "Not supported for this model": "此模型不支持",
        "System instructions Not supported for this model": "系统指令（此模型不支持）",
        "Grounding with Google Search · Source: Google Search": "Google 实时搜索 · 来源：Google 搜索",
        "Source: Google Search": "来源：Google 搜索",
        "Up to 1,048,576. Responses beyond 65,536 tokens continue automatically in multiple parts, so they take longer.": "最高支持 1,048,576。超过 65,536 Token 的回复会自动分段继续生成，因此耗时更长。",

        // 3. 结构化输出、函数调用与安全设置弹窗
        "OpenAPI schema object": "OpenAPI Schema 对象",
        "API documentation": "API 文档",
        "Enter an OpenAPI schema object to constrain the model output. See the API documentation for examples.": "输入 OpenAPI Schema 对象以约束模型输出。请参阅 API 文档以获取示例。",
        "Enter a JSON schema": "输入 JSON Schema",
        "Schema name": "Schema 名称",
        "Optional": "可选",
        "Required": "必填",
        "Add parameter": "添加参数",
        "Add parameters": "添加参数",
        "Function name": "函数名称",
        "Function description": "函数描述",
        "Delete function declaration": "删除函数声明",
        "Reset the schema": "重置 Schema",
        "Save the current schema": "保存当前 Schema",
        "Reset the function declarations": "重置函数声明",
        "Save the current function declarations": "保存当前函数声明",
        "\"name\" must be specified": "必须指定 \"name\"",
        "Close Run Safety Settings": "关闭运行安全设置",
        "Restore Default Settings": "恢复默认设置",
        "Adjust how likely you are to see responses that could be harmful. Content is blocked based on the probability that it is harmful. This only applies to text outputs. You are responsible for ensuring that safety settings for your intended use case comply with the": "调整看到可能有害回复的概率。系统会根据内容有害的可能性进行屏蔽（仅适用于文本输出）。您有责任确保预期用途的安全设置符合",
        "Adjust how likely you are to see responses that may be harmful. Content is blocked based on the probability that it is harmful.": "调整看到可能有害回复的概率。系统会根据内容有害的可能性进行屏蔽。",
        "This only applies to text outputs.": "这仅适用于文本输出。",
        "Terms": "服务条款",
        "Use Policy": "使用政策",
        "Terms and Use Policy": "服务条款与使用政策",
        "Hate speech": "仇恨言论",
        "Sexually explicit": "露骨色情",
        "Dangerous content": "危险内容",
        "Civic Integrity": "公民诚信",
        "Civic integrity": "公民诚信",

        // 4. 模型目录：Gemini 4 / 3.8 / 3.6 / 3.5 / Decision / Robotics / Gemma 4
        "Open models": "开放模型",
        "Open-weight models": "开放权重模型",
        "Open weights": "开放权重",
        "Managed Agents": "托管代理",
        "Managed agents": "托管代理",
        "Gemini Pro Latest": "Gemini Pro 最新版",
        "An efficient model with cutting-edge intelligence for fast, dependable execution across coding, agentic workflows, and multimodal knowledge work.": "兼具前沿智能的高效模型，可在编码、智能体工作流和多模态知识工作中实现快速、可靠的执行。",
        "Our most intelligent frontier model built for sustained long-horizon agentic tasks across coding, knowledge work, and science.": "我们最智能的前沿模型，专为编码、知识工作和科学领域的长程持续智能体任务打造。",
        "A highly capable model, built to solve complex problems with depth and precision across real-world software engineering and knowledge work.": "能力强大的模型，专为在真实软件工程和知识工作中深入、精准地解决复杂问题而打造。",
        "Our most intelligent Flash model, engineered for long-horizon software engineering, autonomous agents, and complex enterprise workflows.": "我们最智能的 Flash 模型，专为长程软件工程、自主智能体和复杂企业工作流设计。",
        "Our previous generation Flash model, balancing speed and multimodal capabilities across general agentic and everyday tasks.": "我们上一代 Flash 模型，在通用智能体和日常任务中兼顾速度与多模态能力。",
        "Our fastest, most cost-effective 3.5 model for high-throughput execution.": "我们速度最快、性价比最高的 3.5 模型，适用于高吞吐量执行。",
        "Our previous-generation Pro model for complex reasoning, multimodal understanding, and general coding tasks.": "我们上一代 Pro 模型，适用于复杂推理、多模态理解和通用编码任务。",
        "Our legacy Flash model, providing baseline speed and intelligence.": "我们的旧版 Flash 模型，提供基础的速度与智能。",
        "Our new decision model, built for fast, calibrated yes/no, choice, and rubric decisions across text, images, audio, video, and PDFs.": "我们全新的决策模型，专为跨文本、图像、音频、视频和 PDF 的快速校准是非判断、多项选择与评分量表决策而打造。",
        "Gemini Robotics-ER 2 Preview": "Gemini Robotics-ER 2 预览版",
        "Embodied reasoning model delivering advanced video understanding, spatial reasoning, multi-step tool orchestration, and multi-robot collaboration for robotics tasks.": "具身推理模型，为机器人任务提供先进的视频理解、空间推理、多步工具编排与多机器人协作能力。",
        "Gemini Robotics-ER 2 Streaming Preview": "Gemini Robotics-ER 2 流式预览版",
        "Embodied reasoning model optimized for real-time text streaming. Delivers advanced video understanding, spatial reasoning, multi-step tool orchestration, and multi-robot collaboration at faster speeds.": "针对实时文本流式传输优化的具身推理模型，以更快速度提供先进的视频理解、空间推理、多步工具编排与多机器人协作能力。",
        "Embodied reasoning model optimized for real-time text streaming.": "针对实时文本流式传输优化的具身推理模型。",

        // 5. 图像 (Nano Banana 2.1)、视频 (Gemini Omni)、语音/转录/实时/音乐 (3.8 TTS / 3.5 Transcribe / 3.8 Live / Lyria 3.5)
        "Gemini 3.1 Flash Lite Image": "Gemini 3.1 Flash Lite 图像",
        "High-quality image generation and editing model with enhanced factuality, visual fidelity, and multi-turn consistency at Flash scale.": "具备增强事实性、视觉保真度和多轮一致性的 Flash 级高质量图像生成与编辑模型。",
        "Our smallest and most cost effective image generation and editing model, built for at scale usage.": "我们最小巧、最具性价比的图像生成与编辑模型，专为大规模调用打造。",
        "Our latest native image generation and editing model with crisp typography, multi-image composition, and tactile realism.": "我们最新的原生图像生成与编辑模型，具备清晰的文字排版、多图合成与逼真质感。",
        "Pin an editorial fashion collage on corkboard": "在软木板上钉一幅时尚杂志风拼贴画",
        "Design a minimalist botanical bird wallpaper": "设计极简植物飞鸟壁纸",
        "Draft an architectural plan & section blueprint": "绘制建筑平面与剖面蓝图",
        "Glossy editorial magazine cover": "亮面时尚杂志封面",
        "Disassembled brass rangefinder knolling": "拆解黄铜旁轴相机平铺陈列图",
        "Swiss International Typographic poster": "瑞士国际主义排版风格海报",
        "Output format": "输出格式",
        "Generate and edit up to 15 seconds of video with native audio from text, images and video, with stronger character and subject consistency.": "支持从文本、图像和视频生成及编辑最长 15 秒带原生音频的视频，具备更强的角色与主体一致性。",
        "Production-ready generative video with keyframe control and scene extension. Bring text, image, and video references to life, seamlessly extend scenes up to 30 seconds, and upscale outputs up to 4K.": "生产级生成式视频模型，支持关键帧控制与场景延展。让文本、图像和视频参考鲜活呈现，无缝延展至最长 30 秒，并支持最高 4K 超清放大。",
        "Lock a Snorricam on a charging knight": "使用身体绑定镜头跟拍冲锋的骑士",
        "Crash-zoom out from a castaway to his island": "从流落荒岛者急推拉远展现整座孤岛",
        "Tilt down and dolly in to a speaking archivist": "镜头下摇并推进至正在讲话的档案管理员",
        "Ramen bar diorama, first to last frame": "拉面店微缩景观，首尾帧过渡",
        "Four-character conservatory scene": "温室四角色互动场景",
        "Hive science explainer with live callouts": "带动态标注的蜂巢科普解说",
        "Video duration": "视频时长",
        "Video duration in seconds": "视频时长（秒）",
        "Video Resolution": "视频分辨率",
        "Frame rate": "帧率",
        "Video Frame Rate": "视频帧率",
        "Video task": "视频任务",
        "Video Task": "视频任务",
        "Unspecified": "未指定",
        "Flagship TTS model for Voice Design and dual-speaker screenplay control. Prompt custom vocal personas, direct line-by-line delivery, and add vocal bursts.": "面向音色设计与双人剧本控制的旗舰 TTS 模型。可通过提示词定制声音人设、逐行指导演绎方式并添加语气词。",
        "High-speed and cost-efficient, ideal for rapid dubbing, media localization, and high-throughput voice agents. Direct replacement for gemini-3.1-flash-tts-preview.": "高速且高性价比，非常适合快速配音、媒体本地化和大规模语音代理。可直接替代 gemini-3.1-flash-tts-preview。",
        "Turn text into natural-sounding speech": "将文本转换为自然流畅的语音",
        "Explore Text to speech": "探索文字转语音",
        "Explore thousands of voices": "探索海量音色",
        "Create new dialog": "创建新对话脚本",
        "Create new voice": "创建新音色",
        "Voice Design": "音色设计",
        "Speech rate": "语速",
        "Pitch": "音调",
        "Our specialized, high-accuracy speech-to-text model optimized for processing pre-recorded files and static payloads. Engineered to deliver deep, structured transcripts with rich archival metadata.": "专为处理预录音频文件与静态负载优化的高精度专用语音转文本模型，可输出带丰富归档元数据的深度结构化转录稿。",
        "Our ultra-low latency, real-time streaming speech-to-text model. Engineered to transcribe live audio inputs on-the-fly with rapid-fire textual updates.": "超低延迟实时流式语音转文本模型，专为实时音频输入的即时转录与快速文本刷新打造。",
        "Our low-latency, real-time dialogue model optimized for fluid, uninterrupted conversations with seamless, background async function calling.": "低延迟实时对话模型，针对流畅不间断的交谈进行了优化，支持无缝后台异步函数调用。",
        "Gemini 3.8 Live Extended Thinking": "Gemini 3.8 Live 深度思考版",
        "Our high-precision audio model engineered for complex tasks, capable of in-depth reasoning while speaking with natural verbal cues.": "专为复杂任务设计的高精度音频模型，能够在以自然口语提示交流的同时进行深度推理。",
        "Gemini 3.5 Live Translate Preview": "Gemini 3.5 实时翻译预览版",
        "A real-time speech-to-speech translation model delivering low latency translation for 70+ languages.": "实时语音到语音翻译模型，支持 70 多种语言的低延迟翻译。",
        "Our advanced, full-song generative model with enhanced audio fidelity and vocal clarity, optimized for precise prompt adherence and rich, cohesive musical arrangements.": "我们先进的完整歌曲生成模型，具备更高的音频保真度与人声清晰度，针对精准提示词遵循与丰富连贯的编曲进行了优化。",
        "Compose full-length instrumental scores and vocal tracks with section-by-section arrangement control.": "支持逐段落编曲控制，创作完整长度的器乐配乐与人声曲目。",
        "Compose a cinematic orchestral hybrid score": "创作一段电影感管弦混合配乐",
        "Produce a 90s indie alt-rock anthem with vocals": "制作一首带人声的 90 年代独立另类摇滚赞歌",
        "Build a peak-time big-room EDM festival drop": "打造一段音乐节压轴高潮风 Big Room EDM Drop",
        "Make a wake-up track": "制作一首早安唤醒曲",
        "Score a rhythm game": "为节奏音游配乐",

        // 6. Agent 工作台 (Antigravity Agent / Deep Research / 环境、网络白名单与 Token 上限)
        "Selected model": "当前所选模型",
        "Select Antigravity agent harness model": "选择 Antigravity Agent 底层模型",
        "Pricing is based on the configured model.": "定价基于所配置的底层模型。",
        "Antigravity Agent Preview is available via an API key. Link an API key to get started.": "Antigravity Agent 预览版需通过 API 密钥使用。请先关联 API 密钥以开始使用。",
        "Start typing a prompt to see what our agents can do": "输入提示词，体验我们的智能体能做什么",
        "Set up token cap": "设置 Token 上限",
        "Show agent disclaimer": "显示代理免责声明",
        "Toggle disclaimer": "切换免责声明",
        "Filesystem tools": "文件系统工具",
        "Select primary model": "选择主模型",
        "Environment mode": "环境模式",
        "Add new source": "添加新来源",
        "No source added yet": "暂未添加来源",
        "Add source": "添加来源",
        "Inline file": "内联文件",
        "GCS bucket": "GCS 存储桶",
        "Repository": "代码仓库",
        "Network Configuration": "网络配置",
        "Configure the network access rules for this agent session.": "配置此代理会话的网络访问规则。",
        "Network requests within the VM are allowlist-controlled in AI Studio. Only listed domains below can be accessed by the VM.": "AI Studio 中虚拟机内的网络请求受白名单控制，虚拟机仅可访问下方列出的域名。",
        "Be careful when adding new domains to the allowlist - it gives the agent access to those services. If you include credentials, the agent can authenticate and act on your behalf, and may perform unintended actions": "向白名单添加新域名时请务必谨慎——这将授予代理访问这些服务的权限。如果包含凭据，代理便能以您的身份进行认证并执行操作，可能会产生非预期行为",
        "Network rules are strictly enforced during the agent's run.": "代理运行期间将严格执行网络规则。",
        "Add to allowlist": "添加到白名单",
        "Delete rule": "删除规则",
        "Domain": "域名",
        "Domain (e.g. github.com, *.googleapis.com)": "域名（例如 github.com、*.googleapis.com）",
        "Host / Domain": "主机 / 域名",
        "Port": "端口",
        "Add HTTP header": "添加 HTTP 请求头",
        "Header-name": "请求头名称",
        "Header Name": "请求头名称",
        "Header Value": "请求头值",
        "Type here": "在此输入",
        "See less": "收起",
        "Set token limit for this session": "设置本次会话的 Token 上限",
        "API usage pauses once your cap is reached. You can always come back to increase the token limit.": "达到上限后 API 使用将暂停。您可以随时返回调高 Token 上限。",
        "Agents can consume significant tokens while executing iterative multi-step workflows. Set a maximum token cap to prevent unexpected quota exhaustion.": "代理在执行多步迭代工作流时可能消耗大量 Token。设置最大 Token 上限可防止意外耗尽配额。",
        "Token limit per session": "单次会话 Token 上限",
        "Token cap": "Token 上限",
        "Set cap": "设置上限",
        "Thinking summaries": "思考摘要",
        "Visualization": "可视化图表",
        "Collaborative planning": "协作规划",

        // 7. Build 应用构建页 (/apps)、生成模式 (Default/Plan/Max) 与画廊卡片
        "Bring ideas to life with AI apps": "用 AI 应用将创意变为现实",
        "Transform your prompts into full-stack prototypes and interactive applications.": "将提示词转化为全栈原型与交互式应用。",
        "Describe your app idea, paste a wireframe, or choose a starter template below...": "描述您的应用创意、粘贴线框图，或从下方选择起始模板...",
        "Select mode": "选择模式",
        "Generation mode": "生成模式",
        "Default mode": "默认模式",
        "Make changes right away": "立即执行修改",
        "Default mode · Make changes right away": "默认模式 · 立即执行修改",
        "Plan": "规划",
        "Plan mode": "规划模式",
        "Create a plan before making changes": "修改前先制定方案",
        "Plan mode · Create a plan before making changes": "规划模式 · 修改前先制定方案",
        "Max mode": "Max 模式",
        "Work longer for better results": "深度思考以获得更佳效果",
        "Max mode · Work longer for better results": "Max 模式 · 深度思考以获得更佳效果",
        "Design Variations": "设计变体",
        "Design variations": "设计变体",
        "Create a game": "创建游戏",
        "Three.js 3D scenes": "Three.js 3D 场景",
        "Build an XR Blocks app": "构建 XR Blocks 应用",
        "Add a SQL database": "添加 SQL 数据库",
        "Google Maps": "Google 地图",
        "Google Drive": "Google 云端硬盘",
        "Google Sheets": "Google 表格",
        "Google Docs": "Google 文档",
        "Google Slides": "Google 幻灯片",
        "Google Calendar": "Google 日历",
        "Interactive Data Dashboard": "交互式数据仪表盘",
        "E-commerce Landing Page": "电商着陆页",
        "Event Landing Page": "活动着陆页",
        "Workflow Automation Agent": "工作流自动化代理",
        "App Template": "应用模板",
        "Interactive": "交互式",
        "Website": "网站",
        "Interactive Website": "交互式网站",
        "3D & WebGL": "3D 与 WebGL",
        "Pelican Campus Quest": "鹈鹕校园大冒险 (Pelican Campus Quest)",
        "Mountain View Open-World 3D Bicycle Game: 16 TPU Hunt, Gym Breakout, Free Roam & Story Auto-Pilot, Lyria 3.5 WebAudio": "山景城开放世界 3D 单车游戏：16 颗 TPU 寻宝、体育馆突围、自由漫游与剧情自动巡航，配 Lyria 3.5 网页音频",
        "Gemini Supply": "Gemini 周边商店 (Gemini Supply)",
        "Interactive WebGL2 and kinetic scroll storefront for the Google Gemini merchandise collection.": "Google Gemini 周边系列的交互式 WebGL2 动态滚动精品店面。",
        "Koerner Hall - 1780 Stein-Schule Fortepiano & Spatial Acoustics": "科纳音乐厅 - 1780 古钢琴与空间声学 (Koerner Hall)",
        "Interactive 3D acoustic simulation of Toronto's Koerner Hall featuring a CAD-reconstructed c. 1780 Stein-Schule South German fortepiano, 5 synchronized solo Creative Commons period fortepiano recordings, and seat-dependent room acoustics across 1,135 seats.": "多伦多科纳音乐厅交互式 3D 声学仿真，内含 CAD 重建的约 1780 年南德古钢琴、5 首同步古钢琴独奏录音，以及覆盖 1,135 个座位的空间声场模拟。",
        "Alpine Peak": "阿尔卑斯雪峰大亨 (Alpine Peak)",
        "Procedural 2:1 isometric pixel-art ski resort and alpine town tycoon with 174+ craftable varieties across 5 elevations, Winter Festival & Ferris Wheel, Night Mode 2.0, Mountain Coaster, 10 lift types, waterfalls, and 247+ bustling skiers, balloons & paragliders.": "程序化 2:1 等轴像素风滑雪度假村与高山小镇经营游戏，横跨 5 个海拔梯度、174+ 可建造品类，支持冬季庆典摩天轮、夜景模式 2.0、高山过山车与 10 种缆车。",
        "E-commerce demo landing page for a fictional water bottle brand with immersive photography": "带沉浸式摄影效果的虚拟水杯品牌电商演示着陆页",
        "Fictional three-day conference website on pixels, type, interfaces and systems.": "围绕像素、字体排版、界面与系统设计的三日虚拟大会网站。",
        "GeminIsland": "双子岛 (GeminIsland)",
        "Courier Field": "信使原野 (Courier Field)",
        "Sparrow Sim": "麻雀模拟器 (Sparrow Sim)",
        "Clockwork Sanctum": "发条圣殿 (Clockwork Sanctum)",
        "Eiffel Tower 3D": "3D 埃菲尔铁塔 (Eiffel Tower 3D)",

        // 8. 历史记录、控制台与 Interactions API 弹窗
        "My files": "我的文件",
        "Shared": "共享内容",
        "Loading your conversations.": "正在加载您的对话...",
        "New! Gemini Interactions API": "新功能！Gemini Interactions API",
        "All Interactions API requests are stored by default in order to enable stateful features. View a history of your Gemini Interactions API calls, which includes multi-turn conversations, agent, and stateful interactions. All logged data remains private to your project.": "所有 Interactions API 请求默认都会存储以启用有状态功能。您可以在此查看 Gemini Interactions API 调用历史（包括多轮对话、代理与有状态交互）。所有日志数据仅对您的项目私密可见。",
        "New! Gemini Interactions API All Interactions API requests are stored by default in order to enable stateful features. View a history of your Gemini Interactions API calls, which includes multi-turn conversations, agent, and stateful interactions. All logged data remains private to your project.": "新功能！Gemini Interactions API：所有 Interactions API 请求默认都会存储以启用有状态功能。您可以在此查看 Gemini Interactions API 调用历史（包括多轮对话、代理与有状态交互）。所有日志数据仅对您的项目私密可见。",
        "Change settings": "更改设置",
        "Documentation for logging and datasets": "日志与数据集文档",
        "Docs": "文档",
        "Disabled": "已停用",
        "Enabled": "已启用",
        "Filter by dataset": "按数据集筛选",
        "Cloud Console": "Cloud 控制台"
    });

    // --- v4.1.0 适配 2026-12 登录态工作台新增 UI 与模型 ---
    Object.assign(translations, {
        // 1. 全局导航、设置与命令面板
        "Decisions": "决策",
        "User settings": "用户设置",
        "User Settings": "用户设置",
        "Other products": "其他产品",
        "View AI Studio and Gemini status": "查看 AI Studio 与 Gemini 状态",
        "Adjust the visual appearance.": "调整界面视觉外观。",
        "Chat layout": "对话布局",
        "Choose how prompts and responses appear in Playground.": "选择提示词与回复在实验室中的显示方式。",
        "Bubbles": "气泡",
        "Classic": "经典",
        "Choose the keyboard shortcut for running a prompt.": "选择运行提示词的键盘快捷键。",
        "Toggle predictive text suggestions.": "开关预测性文本输入建议。",
        "Receive browser notifications when Build operations complete.": "当构建操作完成时接收浏览器通知。",
        "Search the Gemini API documentation": "搜索 Gemini API 文档",
        "/docs · Search the Gemini API documentation": "/docs · 搜索 Gemini API 文档",
        "/docs. Search the Gemini API documentation. Opens sub-menu": "/docs · 搜索 Gemini API 文档（打开子菜单）",
        "Upgrade": "升级",
        "Gemini Managed Agents API": "Gemini 托管代理 API",

        // 2. What's New 与 2026-12 新模型描述
        "Our low-latency, real-time dialogue model optimized for fluid, uninterrupted conversations with optional thinking and seamless, background async function calling.": "低延迟实时对话模型，针对流畅不间断的交谈优化，支持可选思考与无缝后台异步函数调用。",
        "Our most advanced music generation and editing model for 48 kHz stereo songs up to 5 minutes, supporting instrumental audio references and iterative song and stem editing.": "我们最先进的音乐生成与编辑模型，支持生成最长 5 分钟的 48 kHz 立体声歌曲，并支持器乐音频参考以及歌曲与分轨的迭代编辑。",
        "Next-generation image generation and precision editing with native alpha transparency, layer decomposition, object segmentation, and enhanced spatial control.": "新一代图像生成与精准编辑模型，支持原生 Alpha 透明通道、图层分解、对象分割与增强空间控制。",
        "Real-time voice and video with lower latency, proactive video, and an expanded voice catalog.": "更低延迟的实时语音与视频对话，支持主动视频理解与更丰富的音色库。",
        "Real-time speech-to-speech translation for 70+ languages. Starts translating while the speaker is still talking, keeps the speaker's voice or uses a preset voice, and auto-detects the spoken language for two-way conversations.": "支持 70 多种语言的实时语音到语音翻译。说话人尚未讲完即可同步开始翻译，可保留原声或选用预设音色，并自动检测双向对话语种。",
        "Frontier-level intelligence with fast end-to-end task completion across complex software engineering, analytical, and science workflows.": "前沿级智能，在复杂软件工程、分析与科研工作流中实现快速的端到端任务交付。",
        "Our first real-time interactive world model. Generate, explore, and direct dynamic 3D-consistent video and native audio environments on the fly using text prompts, a starting reference image, and live keyboard and mouse controls.": "我们首个实时交互式世界模型。可通过文本提示词、起始参考图及实时键鼠操控，即时生成、探索并导演动态 3D 一致视频与原生音频环境。",
        "Build interactive 3D tours, neighborhood guides, or route planners, and more. Try it today with zero setup, or easily link your existing Google Cloud project.": "构建交互式 3D 导览、街区指南或路线规划等应用。零配置即可立即试用，也可轻松关联现有 Google Cloud 项目。",
        "Our fastest, most capable model for the Decisions API. Full native multimodality, zero output tokens.": "面向 Decisions API 最快、最强的模型，全面原生多模态支持且零输出 Token。",
        "Gemini Decisions API Playground": "Gemini Decisions API 实验室",
        "Doorstep Parcels QA": "门前包裹质检",
        "Speed Sketch": "极速草图",

        // 3. Playground / 模态子页 (Images / Live / Music / Speech)
        "Temporary chat · Your conversations won't be saved. However, any files you upload will be saved to your Google Drive. Logging policy still applies even in Temporary chat. See data use policy.": "临时对话 · 你的对话不会被保存。不过，上传的文件仍会保存到 Google 云端硬盘。即使在临时对话中，日志记录政策依然适用。查看数据使用政策。",
        "Your conversations won't be saved. However, any files you upload will be saved to your Google Drive. Logging policy still applies even in Temporary chat. See": "你的对话不会被保存。不过，上传的文件仍会保存到你的 Google 云端硬盘。即使在临时对话中，日志记录政策仍然适用。查看",
        "Hide frozen lake": "隐藏冰湖特效",
        "Show frozen lake": "显示冰湖特效",
        "Insert images、videos、audio或files": "插入图片、视频、音频或文件",
        "Insert images、videos或files": "插入图片、视频或文件",
        "Background": "背景",
        "Opaque": "不透明",
        "Transparent": "透明",
        "Image search": "图像搜索",
        "Talk naturally in real time over voice, camera, or screen share. Interrupt anytime.": "通过语音、摄像头或屏幕共享自然实时对话，随时可打断。",
        "Call Live": "发起实时通话",
        "Just start talking": "直接开始说话",
        "Share my screen": "共享我的屏幕",
        "A tab, window, or app": "标签页、窗口或应用",
        "Stream webcam": "开启摄像头流",
        "Point it at anything": "对准任意画面",
        "Describe the music you want to generate": "描述你想生成的音乐",
        "Add audio to the prompt": "向提示词添加音频",
        "Sunlit chamber strings": "阳光室内弦乐",
        "Arcade rhythm game": "街机节奏音游",
        "The Grizzled Detective": "沧桑侦探",
        "The Meditation Guide": "冥想导师",
        "The Hype Announcer": "热血解说员",
        "The Regal Monarch": "威严君主",
        "The Late-Night DJ": "深夜电台 DJ",
        "The Cheeky Sidekick": "俏皮搭档",
        "The Mad Scientist": "疯狂科学家",

        // 4. Build / Gallery / My Apps / Bundled App
        "Available on Google AI Pro & Ultra": "适用于 Google AI Pro 与 Ultra 方案",
        "3D & games": "3D 与游戏",
        "Web apps & websites": "Web 应用与网站",
        "Live voice": "实时语音",
        "Maps & travel": "地图与出行",
        "Media & music": "媒体与音乐",
        "Create editable layers": "创建可编辑图层",
        "Sort, score & decide": "排序、评分与决策",
        "Live translation": "实时翻译",
        "Create playable worlds": "创建可玩世界",
        "Analyze docs & files": "分析文档与文件",
        "Run deep research": "运行深度研究",
        "Smart search & match": "智能搜索与匹配",
        "Cloud SQL & Auth": "Cloud SQL 与身份验证",
        "Google Maps Platform": "Google 地图平台",
        "Add AI features": "添加 AI 功能",
        "Gallery apps": "画廊应用",
        "Browse all": "浏览全部",
        "By you": "由你创建",
        "Recents": "最近使用",
        "By others": "他人分享",
        "Filter the list of my apps": "筛选我的应用列表",
        "No apps yet. As you build and view apps, they'll appear here.": "暂无应用。你构建和查看过的应用将会显示在这里。",
        "Allow Drive access to view apps stored in Drive.": "允许访问云端硬盘以查看存储在云端硬盘中的应用。",
        "Search across hundreds of apps created using Gemini models on AI Studio...": "搜索数百个在 AI Studio 上使用 Gemini 模型创建的应用...",
        "App & Website Templates": "应用与网站模板",
        "Frontier-level intelligence with a significant improvement in task completion time.": "前沿级智能，任务完成速度显著提升。",
        "Nano Banana 2 Lite and Gemini Omni Flash": "Nano Banana 2 Lite 与 Gemini Omni Flash",
        "Remix to make this app your own": "复刻此应用以进行自定义修改",
        "Here are some ideas to try": "这里有一些可以尝试的创意",
        "View more": "查看更多",
        "Next suggestion": "下一条建议",
        "Artifacts": "产物",
        "No artifacts to show": "暂无产物可显示",
        "When Gemini makes an implementation plan, it will show up here. Try asking for a plan in your next prompt.": "当 Gemini 生成实现计划时会显示在这里。下次提问时不妨让它先制定计划。",

        // 5. History / Agent Dashboard / Usage / Logs
        "Allow Drive access to see your recent prompts.": "允许访问云端硬盘以查看最近的提示词。",
        "Allow Google AI Studio to access Drive to view shared prompts": "允许 Google AI Studio 访问云端硬盘以查看共享提示词",
        "No agents yet": "暂无代理",
        "See the quickstart guide to create your first agent with custom instructions, skills, and a sandboxed environment.": "查看快速入门指南，使用自定义指令、技能和沙箱环境创建你的第一个代理。",
        "View quickstart": "查看快速入门",
        "Usage data may take up to 15 minutes to update. Usage information displayed is for the API and does not reflect AI Studio usage, which is offered free of charge (when no API key is selected). For latency/traffic data & method filtering please visit the Cloud Console": "用量数据最多可能有 15 分钟更新延迟。此处显示的是 API 用量，不包含 AI Studio 界面中的免费使用（未选择 API 密钥时免费）。如需延迟/流量数据与方法筛选，请访问 Cloud 控制台。",
        "Gemini API Logs": "Gemini API 日志"
    });

    // --- v4.2.0 全量交互巡检补齐（悬浮提示 / 升级弹窗 / 语音库 / 6 张新模型卡片 / 拆分 DOM 节点）---
    Object.assign(translations, {
        // 1. 运行设置悬浮提示、各模态控件与命令面板
        "Even more reasoning depth for complex tasks": "面向复杂任务提供更深层次的推理能力",
        "This tool is not compatible with the current active tools.": "此工具与当前已启用的工具不兼容。",
        "Background transparency mode for generated images": "生成图像的背景透明模式",
        "The type of environment to use": "要使用的运行环境类型",
        "Sources to be mounted in the environment": "要挂载到环境中的数据源",
        "Network configuration for the environment": "环境的网络配置",
        "Google Search": "Google 搜索",
        "Select an audio input device": "选择音频输入设备",
        "Enter a prompt to generate a video": "输入提示词以生成视频",
        "Image to Video": "图生视频",
        "Reference to Video": "参考图生视频",
        "Edit Video": "编辑视频",
        "Extend Video": "扩展视频",
        "Just dropped": "重磅上新",
        "8K generation with native transparency": "支持原生透明通道的 8K 图像生成",
        "All image models": "所有图像模型",
        "Generate Ctrl": "生成 Ctrl",
        "Generate Cmd": "生成 Cmd",
        "Profile photo": "头像",
        "Submit": "提交",
        "Search for a shortcut": "搜索快捷键",
        "Select a model...": "选择模型...",
        "/shortcuts. Search for a shortcut": "/shortcuts · 搜索快捷键",
        "/chat. Select a model...": "/chat · 选择模型...",
        "Featured. Explore other models in the playground. See all available models": "精选 · 在实验室中探索其他模型 · 查看所有可用模型",

        // 2. 解锁模型 / 升级订阅与 API 结算弹窗（含修复 "Build with Gemini anywhere" 泛化误翻）
        "Do more in AI Studio": "在 AI Studio 中解锁更多能力",
        "Google AI plan · Monthly subscription": "Google AI 方案 · 按月订阅",
        "Google AI plan": "Google AI 方案",
        "Monthly subscription": "按月订阅",
        "Higher plan limits in AI Studio": "AI Studio 更高套餐限额",
        "Premium models like Nano Banana and Omni": "Nano Banana、Omni 等进阶模型",
        "More from Google": "更多 Google 服务",
        "Gemini App, Flow, Gemini Notebook": "Gemini 应用、Flow 与 Gemini Notebook",
        "More from Google Gemini App, Flow, Gemini Notebook": "更多 Google 服务：Gemini 应用、Flow 与 Gemini Notebook",
        "One monthly price": "单一月付价格",
        "simple and predictable": "清晰透明、易于预期",
        "One monthly price simple and predictable": "单一月付价格，清晰透明、易于预期",
        "Get a Google AI plan": "开通 Google AI 方案",
        "Build with Gemini anywhere": "随时随地使用 Gemini 构建",
        "Gemini API key · Pay as you go": "Gemini API 密钥 · 按量付费",
        "Gemini API key": "Gemini API 密钥",
        "Pay as you go": "按量付费",
        "Same key, everywhere": "一个密钥，随处可用",
        "AI Studio and your own apps": "通用于 AI Studio 与你自己的应用",
        "Same key, everywhere AI Studio and your own apps": "一个密钥，随处可用：通用于 AI Studio 与你自己的应用",
        "Every model & agent": "全系模型与代理",
        "Gemini Live and Antigravity Agent": "包含 Gemini Live 与 Antigravity Agent",
        "Every model & agent Gemini Live and Antigravity Agent": "全系模型与代理：包含 Gemini Live 与 Antigravity Agent",
        "Higher rate limits": "更高速率限制",
        "that scale with your API usage tier": "随 API 用量层级弹性扩展",
        "Higher rate limits that scale with your API usage tier": "更高速率限制，随 API 用量层级弹性扩展",
        "Built for production": "专为生产环境打造",
        "with paid-tier service terms": "享受付费层级服务条款保障",
        "Built for production with paid-tier service terms": "专为生产环境打造，享受付费层级服务条款保障",
        "Set up API billing": "设置 API 结算",

        // 3. 实时对话、2,000+ 语音库与 TTS 语音合成
        "Talk naturally in real time over voice, camera, or screen share. Interrupt anytime or try an interactive app.": "通过语音、摄像头或屏幕共享自然实时对话，随时可打断，也可体验互动应用。",
        "Start talking live": "开始实时对话",
        "Stream my webcam": "开启我的摄像头流",
        "Echo target language": "回放目标语言",
        "VOICE": "语音",
        "Current voice": "当前音色",
        "Play current voice sample": "试听当前音色",
        "Play voice sample": "试听音色",
        "Search voices": "搜索音色",
        "Search 2,000+ voices": "搜索 2,000+ 种音色",
        "Available voices": "可用音色",
        "Language": "语言",
        "Gender": "性别",
        "Style": "风格",
        "Use case": "适用场景",
        "Tutor": "导师",
        "Commercial Voiceover": "商业配音",
        "Instructional": "教学讲解",
        "Podcast": "播客",
        "Storyteller": "故事讲述",
        "Digital Assistant": "数字助手",
        "Call Center": "客服中心",
        "Concierge": "礼宾顾问",
        "Tech Support": "技术支持",
        "Professional": "专业商务",
        "Previous examples": "上一组示例",
        "Next examples": "下一组示例",
        "Previous voices": "上一组音色",
        "Next voices": "下一组音色",
        "Previous apps": "上一组应用",
        "Next apps": "下一组应用",
        "App pages": "应用分页",
        "Text to speech": "文字转语音",
        "Preview dialog audio": "试听对话音频",
        "Add text to preview": "输入要试听的文本",
        "Shaping…": "塑形中…",
        "Thinking…": "思考中…",
        "Working…": "处理中…",
        "Composing…": "谱写中…",
        "Weaving…": "编织中…",
        "Solving…": "求解中…",
        "Searching…": "搜索中…",
        "<gasp> That's a great idea! <laugh> (Type '<' for tags)": "<gasp> 这主意太棒了！<laugh>（输入 '<' 插入音效标签）",
        "The Grizzled Detective - Low, gravelly, world-weary noir narration.": "沧桑侦探 - 低沉沙哑、历经世故的黑色电影旁白。",
        "The Meditation Guide - Airy, hushed, endlessly patient.": "冥想导师 - 轻柔空灵、极富耐心的引导声线。",
        "The Hype Announcer - Booming, rapid, arena-sized energy.": "热血解说员 - 洪亮急促、充满赛场张力的激情播报。",
        "The Regal Monarch - Measured, precise, quietly commanding.": "威严君主 - 沉稳精准、不怒自威的掌控语调。",
        "The Late-Night DJ - Smooth, velvety, two-in-the-morning warm.": "深夜电台 DJ - 丝滑温润、如凌晨两点般温暖磁性的声线。",
        "The Cheeky Sidekick - Bright, quick, mischief barely contained.": "俏皮搭档 - 明快机灵、藏不住调皮劲儿的活力语调。",
        "The Mad Scientist - Erratic, nasal, gleefully unhinged.": "疯狂科学家 - 忽高忽低、略带鼻音、亢奋癫狂的声线。",

        // 4. 拆分 DOM 节点、混翻标签、Build / 画廊与控制台提示
        "Allow Drive access": "允许访问云端硬盘",
        "Allow access to Google Drive to load Prompts.": "允许访问 Google 云端硬盘以加载提示词。",
        "Allow access": "允许访问",
        "to view apps stored in Drive.": "以查看存储在云端硬盘中的应用。",
        "data use policy": "数据使用政策",
        "Temporary chat Your conversation won't be saved automatically": "临时对话 · 你的对话不会被自动保存",
        "Usage data may take up to 15 minutes to update. Usage information displayed is for the API and does not reflect AI Studio usage, which is offered free of charge (when no API key is selected). For latency/traffic data & method filtering please visit the": "用量数据最多可能有 15 分钟更新延迟。此处显示的是 API 用量，不包含 AI Studio 界面中的免费使用（未选择 API 密钥时免费）。如需延迟/流量数据与方法筛选，请访问",
        "Insert images或files": "插入图片或文件",
        "Add attachment": "添加附件",
        "Voice input": "语音输入",
        "Filter apps": "筛选应用",
        "Filter your apps": "筛选我的应用",
        "Explore gallery": "探索画廊",
        "Create new app": "创建新应用",
        "Search gallery": "搜索应用画廊",
        "Share the app": "分享应用",
        "Default to fullscreen": "默认全屏显示",
        "Copy link to app": "复制应用链接",
        "Export options": "导出选项",
        "Download as .zip file": "下载为 .zip 文件",
        "Files": "文件",
        "Peak requests per minute": "每分钟峰值请求数",
        "Peak input tokens per minute": "每分钟峰值输入 Token 数",
        "Peak requests per day": "每日峰值请求数",
        "View and manage settings": "查看并管理设置",
        "Gemini API log settings": "Gemini API 日志设置",
        "Transform any business Google Drive folder, Google Sheet, Excel (.xlsx) workbook, or CSV ledger into an interactive financial story, explorer, and natural-language query studio.": "将任意业务 Google 云端硬盘文件夹、Google 表格、Excel (.xlsx) 工作簿或 CSV 账本转化为交互式财务报告、数据浏览器与自然语言查询工作台。",
        "An autonomous illustrated storybook & dramatized classic audiobook studio powered by the Gemini Managed Agent and the Gemini API CLI across the Gemini model catalog.": "由 Gemini Managed Agent 与 Gemini API CLI 驱动、调用全系 Gemini 模型的自动化插画故事书与有声剧工坊。",
        "AI Data Analyst delivers interactive data analytics and insights. Upload CSVs, ask a question, and let Gemini Managed Agents autonomously analyze it.": "AI 数据分析师提供交互式数据分析与洞察。上传 CSV 并提出问题，即可由 Gemini Managed Agent 自主完成分析。",
        "An interactive data visualization and editorial dashboard template built with responsive SVG charts, live filters, scrollytelling columns, and accessible data tables.": "交互式数据可视化与叙事仪表盘模板，内置响应式 SVG 图表、实时筛选器、滚动叙事分栏与无障碍数据表格。",

        // 5. 全部 6 张漏翻模型卡片描述、4 张 What's New 描述与周期表 Titanium 标签
        "Fast, calibrated yes/no, choice, and rubric decisions across text, images, audio, video, and PDFs.": "跨文本、图像、音频、视频与 PDF 的快速、经校准的是/否判断、多选与评分量表决策模型。",
        "Frontier model for calibrated yes/no, choice, and rubric decisions across text, images, audio, video, and PDFs.": "面向文本、图像、音频、视频与 PDF 的前沿级经校准是/否判断、多选与评分量表决策模型。",
        "Next-generation image generation and precision editing model with native alpha transparency, layer decomposition, object segmentation, and enhanced spatial control.": "新一代图像生成与精准编辑模型，支持原生 Alpha 透明通道、图层分解、对象分割与增强空间控制。",
        "High-accuracy speech-to-text model for pre-recorded audio up to 8 hours, with word-level timestamps, speaker diarization, custom vocabulary, and smart transcription.": "面向最长 8 小时预录音频的高精度语音转文字模型，支持词级时间戳、说话人分离、自定义词表与智能转写。",
        "Full-duplex audio-visual model for real-time voice, camera, and screen conversations with backchanneling, seamless barge-in, and live visual understanding.": "全双工音视频模型，支持语音、摄像头与屏幕实时对话，具备自然附和反馈、无缝打断与实时视觉理解能力。",
        "Low-latency, real-time streaming speech-to-text model with interim transcripts, tunable end-of-speech detection, 8 kHz telephony support, custom vocabulary, and smart transcription.": "低延迟实时流式语音转文字模型，支持中间转写结果、可调语音结束检测、8 kHz 电话音频、自定义词表与智能转写。",
        "Generate and edit videos from 3 to 15 seconds with native audio, stronger character and subject consistency, and 4K upscaling. Available to AI Pro, AI Ultra and paid API key users.": "支持生成与编辑 3 至 15 秒含原生音频的视频，提供更强的角色与主体一致性以及 4K 超分放大。面向 AI Pro、AI Ultra 与付费 API 密钥用户开放。",
        "Prompt custom voices from scratch, direct two-speaker dialogue, and trigger natural vocal bursts.": "通过提示词从零定制专属音色、导演双人对话，并触发自然的人声情绪爆发。",
        "Our advanced, full-song generative model offering enhanced audio fidelity and vocal clarity, optimized for precise prompt adherence and rich musical arrangements.": "我们先进的完整歌曲生成模型，提供更高的音频保真度与人声清晰度，针对精准提示词遵循与丰富编曲进行了优化。",
        "Our next-generation Flash model, offering enhanced thinking capabilities, advanced multimodal reasoning, and high performance is now available.": "我们的新一代 Flash 模型现已推出，带来更强的思考能力、进阶多模态推理与出色性能。",
        "Titanium, element 22, Gemini Titanium, Only available for cyber defenders, opens announcement in a new tab": "Titanium，第 22 号元素 – Gemini Titanium（仅面向网络防御人员开放，将在新标签页打开公告）"
    });



    const defaultValueTranslations = new Map([
        ["A quiet, professional remote workspace.", "一个安静、专业的远程办公空间。"],
        ["Steady, efficient, and unhurried. Tone is empathetic, crisp, and reassuring.", "稳定、高效、不慌不忙。语气富有同理心，清晰且令人安心。"],
        ["Good morning! It’s 68°F and sunny. Traffic is a bit heavy today, so I’d suggest leaving ten minutes early for your 9:00 AM meeting. Regarding your support ticket: I definitely hear your frustration with that billing error. I’ve submitted and confirmed a request for a full refund on your behalf. You should see those funds back in your account within three business days.", "早上好！现在是 68°F，天气晴朗。今天交通有点拥堵，所以建议你为 9:00 的会议提前十分钟出发。关于你的支持工单：我完全理解你对账单错误的沮丧。我已经代表你提交并确认了全额退款申请。你应该会在三个工作日内看到款项退回到账户。"]
    ]);

    function isSafeTemplateTarget(str, maxLen = 72) {
        return Boolean(str && str.length <= maxLen && !/[,\n;!?]|\.(?!\d)/.test(str));
    }

    const regexReplacements = [
        // 1. 完整多句说明、警告与特殊格式（最高优先级，避免被通用前缀规则截断）
        {
            regex: /^API pricing per 1M tokens\.\s*Usage in AI Studio UI is free of charge when no API key is selected\.?$/i,
            replacement: "每 100 万 Token 的 API 定价。未选择 API 密钥时，AI Studio UI 中的使用免费。"
        },
        {
            regex: /^(.*?)\s*To change this setting, disconnect the stream first\.?$/i,
            replacement: (_, prefix) => {
                const normalizedPrefix = (prefix || '').trim();
                const translatedPrefix = translations[normalizedPrefix] || normalizedPrefix;
                return normalizedPrefix ? `${translatedPrefix}。如需更改此设置，请先断开当前实时流。` : "如需更改此设置，请先断开当前实时流。";
            }
        },
        {
            regex: /^Image output is priced at (\$[0-9.]+) per 1,000,000 tokens\.\s*Output images at 0\.5K \(512x512px\) consume (\d+) tokens and are equivalent to (\$[0-9.]+) per image\.\s*Output images at 1K \(1024x1024px\) consume (\d+) tokens and are equivalent to (\$[0-9.]+) per image\.\s*Output images at 2K \(2048x2048px\) consume (\d+) tokens and are equivalent to (\$[0-9.]+) per image\.\s*Output images at 4K \(4096x4096px\) consume (\d+) tokens and are equivalent to (\$[0-9.]+) per image\.?$/i,
            replacement: (_, totalPrice, t05, p05, t1, p1, t2, p2, t4, p4) =>
                `图像输出定价为每 1,000,000 Token ${totalPrice}。0.5K（512x512）图像消耗 ${t05} Token，约 ${p05}/张；1K（1024x1024）图像消耗 ${t1} Token，约 ${p1}/张；2K（2048x2048）图像消耗 ${t2} Token，约 ${p2}/张；4K（4096x4096）图像消耗 ${t4} Token，约 ${p4}/张。`
        },
        {
            regex: /^Image output is priced at (\$[0-9.]+) per 1,000,000 tokens\.\s*Output images up to 1024x1024px consume (\d+) tokens and are equivalent to (\$[0-9.]+) per image\.(?:\s*Usage in AI Studio UI is free of charge when no API key is selected\.?)?$/i,
            replacement: (_, totalPrice, tokens, pricePerImage) =>
                `图像输出定价为每 1,000,000 Token ${totalPrice}。最高 1024x1024 的输出图像消耗 ${tokens} Token，约 ${pricePerImage}/张。未选择 API 密钥时，AI Studio UI 中的使用免费。`
        },
        {
            regex: /^Be careful when adding new domains to the allowlist[\s\S]*?may perform unintended actions\s*·\s*(\d+)\s*rules?$/i,
            replacement: "向白名单添加新域名时请务必谨慎——这将授予代理访问这些服务的权限。如果包含凭据，代理便能以您的身份进行认证并执行操作，可能会产生非预期行为 · $1 条规则"
        },
        {
            regex: /^Up to ([\d,]+)\.\s*Responses beyond ([\d,]+) tokens continue automatically in multiple parts, so they take longer\.?$/i,
            replacement: "最高支持 $1。超过 $2 Token 的回复会自动分段继续生成，因此耗时更长。"
        },
        {
            regex: /^(.+?) is only available (?:with|via) a Google AI plan,?\s+or pay per request with an API key\.\s*Upgrade (?:for expanded model access,\s*higher limits|to unlock higher limits), advanced features, and more\.?$/i,
            replacement: (_, modelName) => `${translateModelName(modelName)} 仅对 Google AI 订阅方案开放，或使用 API 密钥按次付费使用。升级即可解锁更高限额、高级功能与更多权限。`
        },
        {
            regex: /^(.+?) needs a Google AI plan or a Gemini API key\.?$/i,
            replacement: (_, modelName) => `${translateModelName(modelName)} 需要开通 Google AI 订阅方案或关联 Gemini API 密钥。`
        },
        {
            regex: /^This model is deprecated and will be shut down on (.+?);\s*please switch to (.+?)\.?$/i,
            replacement: (_, dateText, targetModel) => `此模型已弃用，将于 ${translateEnglishDateFragments(dateText.trim())} 停用；请切换至 ${targetModel.trim()}。`
        },
        {
            regex: /^This agent uses (.+?) pricing\.?$/i,
            replacement: (_, modelName) => `此代理使用 ${translateModelName(modelName)} 的定价。`
        },
        { regex: /^Set Gemini API spend cap for (.+)$/, replacement: "为 $1 设置 Gemini API 费用上限" },
        { regex: /^Your usage will pause when the cap is reached\. May be subject to overages during 10 minute processing latency\.$/, replacement: "达到上限后，你的使用将暂停。在 10 分钟处理延迟期间，可能仍会出现超额使用。" },
        {
            regex: /^Your total cost \((.+)\)$/,
            replacement: (_, rangeText) => `总费用（${translateEnglishDateFragments(rangeText)}）`
        },
        { regex: /^Select key "(.+)" as part of project "(.+)"$/i, replacement: "为项目“$2”选择密钥“$1”" },
        { regex: /^\*: This is an estimated cost if you make the same request via API\.$/, replacement: "*：如果通过 API 发起相同请求，这是预估费用。" },
        { regex: /^'Item: Apple, Price: \$1'. Extract name, price to JSON.$/, replacement: "'商品: 苹果, 价格: $1'. 提取名称, 价格为 JSON." },
        { regex: /^Press Tab to use an example:\s*(.+)$/, replacement: "按 Tab 使用示例：$1" },

        // 2. 特定界面动态组件（先于宽泛 Open/Manage 规则）
        { regex: /^Open app debug panel to view (\d+) logs?$/, replacement: "打开应用调试面板（查看 $1 条日志）" },
        { regex: /^Open tools menu,\s*(\d+)\s+tools?\s+enabled$/i, replacement: "打开工具菜单（已启用 $1 项工具）" },
        {
            regex: /^Featured\.\s*(.+?)\.\s*Start a chat with (.+?)\.\s*Opens sub-menu$/,
            replacement: (_, m1, m2) => `精选 · ${translateModelName(m1)} · 开始与 ${translateModelName(m2)} 对话（打开子菜单）`
        },
        { regex: /^Page (\d+)$/, replacement: "第 $1 页" },
        { regex: /^View all (\d+)$/, replacement: "查看全部 $1 项" },
        { regex: /^VOICE\s*·\s*Current voice\s*·\s*(.+)$/, replacement: "语音 · 当前音色 · $1" },
        {
            regex: /^Favorite (.+)$/,
            replacement: (full, name) => isSafeTemplateTarget(name, 40) ? `收藏 ${name}` : full
        },
        {
            regex: /^(.+?) \(Current\)$/,
            replacement: (full, name) => isSafeTemplateTarget(name, 40) ? `${name}（当前）` : full
        },
        {
            regex: /^Play preview of (.+)$/,
            replacement: (full, name) => isSafeTemplateTarget(name, 60) ? `播放 ${translations[name] || name} 试听` : full
        },
        {
            regex: /^See more actions for (.+)$/,
            replacement: (full, target) => (target && target.length <= 80 && !/[\n;!?]|\.\s/.test(target)) ? `查看 ${target} 的更多操作` : full
        },
        { regex: /^Create music with Lyria$/i, replacement: "使用 Lyria 创作音乐" },
        { regex: /^Text to Speech(?: and| &) Music$/i, replacement: "文字转语音与音乐" },
        { regex: /^Explore our text to speech and music generation models\.?$/i, replacement: "探索我们的文字转语音与音乐生成模型。" },
        { regex: /^Generate high[- ]quality music and audio tracks from text descriptions using our newest audio model\.?$/i, replacement: "使用我们最新的音频模型，根据文本描述生成高质量音乐与音轨。" },
        { regex: /^Gemini 3\.1 Flash[- ]Lite Preview$/i, replacement: "Gemini 3.1 Flash Lite 预览版" },
        { regex: /^Thinking budget: (\d+)%$/, replacement: "思考预算: $1%" },
        { regex: /^Thinking budget: Auto$/, replacement: "思考预算: 自动" },
        { regex: /^([\d,]+) tokens$/i, replacement: "$1 令牌" },
        { regex: /^<=(\d+)K tokens$/i, replacement: "<=$1K 令牌" },
        { regex: /^> ?(\d+)K tokens$/i, replacement: "> $1K 令牌" },
        { regex: /^All context lengths$/, replacement: "所有上下文长度" },
        { regex: /^(\d+) tokens \/ image$/, replacement: "$1 Token / 图像" },
        { regex: /^(\d+) keys?$/, replacement: "$1 个密钥" },
        { regex: /^Tier (\d+)$/, replacement: "层级 $1" },
        { regex: /^Paid tier (\d+)$/, replacement: "付费层级 $1" },
        { regex: /^just now$/i, replacement: "刚刚" },
        { regex: /^(\d+)\s+second(?:s)? ago$/i, replacement: "$1 秒前" },
        { regex: /^(\d+)\s+minute(?:s)? ago$/i, replacement: "$1 分钟前" },
        { regex: /^(\d+)\s+hour(?:s)? ago$/i, replacement: "$1 小时前" },
        { regex: /^(\d+)\s+day(?:s)? ago$/i, replacement: "$1 天前" },
        { regex: /^(\d+)\s+week(?:s)? ago$/i, replacement: "$1 周前" },
        { regex: /^(\d+)\s+month(?:s)? ago$/i, replacement: "$1 个月前" },
        { regex: /^(\d+)\s+year(?:s)? ago$/i, replacement: "$1 年前" },
        { regex: /^(\d{1,2})\s*月\s*(\d{1,2}),\s*(\d{4})$/, replacement: (_, m, d, y) => `${y}年${parseInt(m, 10)}月${parseInt(d, 10)}日` },
        {
            regex: /^(Jan|January|Feb|February|Mar|March|Apr|April|May|Jun|June|Jul|July|Aug|August|Sep|Sept|September|Oct|October|Nov|November|Dec|December)\s+(\d{1,2}),\s+(\d{4})$/i,
            replacement: (_, month, day, year) => `${year}年${monthNameToNumber(month)}月${parseInt(day, 10)}日`
        },
        { regex: /^Speaker (\d+)$/, replacement: "发言者 $1" },
        { regex: /^Speaker (\d+) settings$/, replacement: "发言者 $1 设置" },
        { regex: /^Speaker (\d+) dialog$/, replacement: "发言者 $1 对话" },
        { regex: /^Share "(.*)"$/, replacement: "分享 \"$1\"" },
        { regex: /^Edited (\d+) files?$/, replacement: "已编辑 $1 个文件" },
        { regex: /^(.*) Ran for (\d+)s$/, replacement: "$1 运行了 $2 秒" },
        { regex: /^Thought for (\d+) seconds?$/, replacement: "思考了 $1 秒" },
        { regex: /^([A-Za-z0-9 ]+?)\s*·\s*Discovered by (.+)$/, replacement: (_, el, author) => `${el.trim()} · 发现者：${author.trim()}` },
        { regex: /^Google Account: (.+)$/i, replacement: "Google 账户：$1" },
        { regex: /^Model: (.+)$/, replacement: "模型: $1" },
        { regex: /^Points to (.+)$/, replacement: "指向 $1" },
        {
            regex: /^Knowledge cut off: (.+)$/,
            replacement: (_, cutoffText) => `知识截止日期: ${translateEnglishDateFragments(cutoffText)}`
        },
        { regex: /^Release date: (.+)$/i, replacement: (_, dateText) => `发布日期: ${translateEnglishDateFragments(dateText)}` },
        {
            regex: /^(Harassment|Hate(?: speech)?|Sexually [Ee]xplicit|Dangerous [Cc]ontent|Civic [Ii]ntegrity)\s*·\s*(Off|Block none|Block few|Block some|Block most)$/,
            replacement: (_, category, threshold) => {
                const catMap = {
                    'harassment': '骚扰',
                    'hate': '仇恨言论',
                    'hate speech': '仇恨言论',
                    'sexually explicit': '露骨色情',
                    'dangerous content': '危险内容',
                    'civic integrity': '公民诚信'
                };
                const thrMap = {
                    'off': '关闭',
                    'block none': '不屏蔽',
                    'block few': '屏蔽少量',
                    'block some': '屏蔽部分',
                    'block most': '屏蔽大多数'
                };
                return `${catMap[category.toLowerCase()] || category} · ${thrMap[threshold.toLowerCase()] || threshold}`;
            }
        },
        {
            regex: /^(.*?)\s*·\s*(?:(New|Paid|Preview|Experimental)\s*·\s*)?([a-z]+-[a-z0-9.-]+)$/,
            replacement: (_, modelName, badge, modelId) => {
                const translatedName = translateModelName(modelName);
                const badgeMap = { New: '新', Paid: '付费', Preview: '预览', Experimental: '实验性' };
                return badge
                    ? `${translatedName} · ${badgeMap[badge] || badge} · ${modelId}`
                    : `${translatedName} · ${modelId}`;
            }
        },
        { regex: /^Run\s+(Ctrl|Cmd|⌘)(.*)$/, replacement: "运行 $1$2" },
        { regex: /^Generate\s+(Ctrl|Cmd|⌘)(.*)$/, replacement: "生成 $1$2" },
        { regex: /^Recent activity\.\s*(.+?)\.\s*Chat session$/, replacement: "最近活动 · $1 · 聊天会话" },
        { regex: /^Recent activity\.\s*(.+?)\.\s*Vibe coding session$/, replacement: "最近活动 · $1 · 氛围编程会话" },
        { regex: /^(.+?)\s*·\s*Chat session$/, replacement: "$1 · 聊天会话" },
        { regex: /^(.+?)\s*·\s*Vibe coding session$/, replacement: "$1 · 氛围编程会话" },
        {
            regex: /^([A-Za-z &]+)\s*\|\s*Google AI Studio$/,
            replacement: (full, pageName) => {
                const titleMap = {
                    'Build': '构建',
                    'Apps': '应用',
                    'Gallery': '应用画廊',
                    'Agents': '代理',
                    'Models': '模型',
                    'Projects': '项目',
                    'Usage': '用量',
                    'Spend': '支出',
                    'Billing': '结算',
                    'Logs and Datasets': '日志与数据集',
                    'Music': '音乐',
                    'History': '历史记录',
                    'Playground': 'AI 实验室',
                    'New chat': '新建对话',
                    'Rate Limit': '速率限制',
                    'Rate Limits': '速率限制',
                    'API Keys': 'API 密钥',
                    'Case studies': '客户案例',
                    'Documentation': '文档',
                    'Changelog': '变更日志',
                    'Live': '实时对话',
                    'Images': '图像',
                    'Video': '视频',
                    'Audio': '音频',
                    'Decisions': '决策'
                };
                const key = pageName.trim();
                return titleMap[key] ? `${titleMap[key]} | Google AI Studio` : full;
            }
        },

        // 3. 泛化模型与功能模板（按具体到宽泛排序）
        { regex: /^(.+?) Preview \(([^)]+)\)$/i, replacement: (_, name, dateStr) => `${translateModelName(name)} 预览版（${translateEnglishDateFragments(dateStr.trim())}）` },
        {
            regex: /^Introducing (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('重磅推出', translateModelName(m), '') : full
        },
        {
            regex: /^(.+?) is now available$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('', translateModelName(m), '现已推出') : full
        },
        {
            regex: /^(.+?) is now GA$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('', translateModelName(m), '现已正式发布') : full
        },
        {
            regex: /^(.+?) is here\s*·\s*(.+?)\s*·\s*Start building$/,
            replacement: (_, m, desc) => {
                const descTrim = desc.trim();
                const descZh = translations[descTrim] || descTrim;
                return `${spaceIfAsciiEdge('', translateModelName(m), '现已推出')} · ${descZh} · 开始创作`;
            }
        },
        {
            regex: /^(.+?) is here$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('', translateModelName(m), '现已推出') : full
        },
        {
            regex: /^Start a chat with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('开始与', translateModelName(m), '对话') : full
        },
        {
            regex: /^Talk with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('与', translateModelName(m), '实时对话') : full
        },
        {
            regex: /^Route, score, and verify with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), '进行路由、评分与校验') : full
        },
        {
            regex: /^Generate images with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), '生成图像') : full
        },
        {
            regex: /^Generate videos with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), '生成视频') : full
        },
        {
            regex: /^Generate speech with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), '生成语音') : full
        },
        {
            regex: /^Create (\d+) second videos with (.+)$/,
            replacement: (full, sec, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), `生成 ${sec} 秒视频`) : full
        },
        {
            regex: /^Create tracks with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), '创作曲目') : full
        },
        {
            regex: /^Design with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), '设计') : full
        },
        {
            regex: /^Describe the music you want to generate with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('描述你想用', translateModelName(m), '生成的音乐') : full
        },
        {
            regex: /^Explore apps built with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('探索使用', translateModelName(m), '构建的应用') : full
        },
        {
            regex: /^Build with (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('使用', translateModelName(m), '构建') : full
        },
        {
            regex: /^Now using (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('当前正在使用', translateModelName(m), '') : full
        },
        {
            regex: /^Selected (.+)$/i,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('已选择', translateModelName(m), '') : full
        },
        {
            regex: /^Unlock (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m) ? spaceIfAsciiEdge('解锁', translateModelName(m), '') : full
        },

        // 4. 宽泛动作兜底规则（置于末尾）
        {
            regex: /^Open (.+)$/,
            replacement: (full, m) => isSafeTemplateTarget(m, 60) ? spaceIfAsciiEdge('打开', translateModelName(m), '') : full
        },
        {
            regex: /^Manage (.+)$/i,
            replacement: (full, m) => isSafeTemplateTarget(m, 60) ? spaceIfAsciiEdge('管理', translateModelName(m), '') : full
        },
        {
            regex: /^Link an (.+)$/i,
            replacement: (full, m) => isSafeTemplateTarget(m, 60) ? spaceIfAsciiEdge('关联', translateModelName(m), '') : full
        }
    ];

    function applySpecialElementTranslations(node) {
        if (!(node instanceof Element)) return;

        if ((node.matches('textarea, input') && typeof node.value === 'string')) {
            const currentValue = node.value.trim();
            const translatedValue = defaultValueTranslations.get(currentValue);
            if (translatedValue && node.value !== translatedValue) {
                node.value = translatedValue;
                node.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }

        if (node.matches('.v3-token-count-value')) {
            const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
            const match = text.match(/^([\d,]+)\s*tokens$/i);
            if (match) {
                node.textContent = `${match[1]} 令牌`;
                setTranslationCache(text, `${match[1]} 令牌`);
            }
        }

        // App Builder 首页标题被拆成多个动画单词，普通精确匹配无法命中。
        if (node.matches('h2.hero-text')) {
            const words = Array.from(node.querySelectorAll('.hero-word'));
            const joinedText = words
                .map(word => (word.textContent || '').replace(/\s+/g, ' ').trim())
                .join(' ');

            if (words.length === 5 && (joinedText === 'Build your ideas with Gemini' || joinedText === '构建APP your ideas with Gemini')) {
                const replacements = ['用 ', 'Gemini ', '将创意 ', '变成 ', 'APP'];
                words.forEach((word, index) => {
                    word.textContent = replacements[index];
                    if (word.firstChild && word.firstChild.nodeType === Node.TEXT_NODE) {
                        lastHandledText.set(word.firstChild, word.firstChild.nodeValue);
                    }
                });
                setTranslationCache('Build your ideas with Gemini', '用 Gemini 将创意变成 APP');
                setTranslationCache('构建APP your ideas with Gemini', '用 Gemini 将创意变成 APP');
            }
        }
    }

    const SKIP_ELEMENT_SELECTOR = 'script, style, noscript, svg, canvas, pre, code, mat-icon, .notranslate, .material-symbols-outlined, .material-symbols-rounded, .google-symbols, .material-icons, .monaco-editor, .cm-editor, .code-block, .hljs, .prism, .xterm, [contenteditable="true"], #aistudio-zh-audit-root';
    const SKIP_TEXT_ANCESTOR_SELECTOR = `${SKIP_ELEMENT_SELECTOR}, textarea, ms-chat-turn ms-cmark-node, ms-chat-turn .user-prompt-container, ms-chat-turn ms-prompt-chunk, ms-music-turn-feed`;
    const TRANSLATABLE_ATTRS = ['aria-label', 'aria-description', 'placeholder', 'mattooltip', 'title', 'data-tooltip', 'data-after-input', 'dialoglabel'];

    function setTranslationCache(key, value) {
        if (translationCache.size >= MAX_CACHE_SIZE) {
            const firstKey = translationCache.keys().next().value;
            if (firstKey !== undefined) {
                translationCache.delete(firstKey);
            }
        }
        translationCache.set(key, value);
    }

    /**
     * 判断元素节点是否应该被跳过 (代码块与图标保护)
     */
    function shouldSkipElement(node) {
        return !!(node && node.nodeType === Node.ELEMENT_NODE && node.closest && node.closest(SKIP_ELEMENT_SELECTOR));
    }

    /**
     * 判断文本节点是否位于受保护区域 (代码、图标、输入框及模型对话正文)
     */
    function shouldSkipTextNode(textNode) {
        const parent = textNode && textNode.parentElement;
        return !!(parent && parent.closest && parent.closest(SKIP_TEXT_ANCESTOR_SELECTOR));
    }

    /**
     * 统一翻译查询（空白符与弯直引号归一化 + 负缓存与快路径）
     */
    function lookupTranslation(rawStr) {
        if (!rawStr) return null;
        const normalized = normalizeQuotes(rawStr.replace(/\s+/g, ' ').trim());
        if (!normalized) return null;

        if (translationCache.has(normalized)) {
            return translationCache.get(normalized);
        }

        // 快路径：不含英文字母、非半本地化月日且非 *: 提示句时直接负缓存跳过正则扫描
        if (!/[A-Za-z]/.test(normalized) && !/\d\s*月\s*\d/.test(normalized) && !normalized.startsWith('*:')) {
            setTranslationCache(normalized, null);
            return null;
        }

        let translated = translations[normalized];

        if (!translated && normalized.startsWith('Google AI Studio uses cookies')) {
            translated = 'Google AI Studio 使用 Google 的 Cookie 来提供和增强其服务质量，并分析流量。';
        }

        if (!translated) {
            translated = translatePricingLine(normalized);
        }

        if (!translated) {
            for (const rule of regexReplacements) {
                if (rule.regex.test(normalized)) {
                    const candidate = normalized.replace(rule.regex, rule.replacement);
                    if (candidate && candidate !== normalized) {
                        translated = candidate;
                        break;
                    }
                }
            }
        }

        if (translated && translated !== normalized) {
            setTranslationCache(normalized, translated);
            return translated;
        }

        setTranslationCache(normalized, null);
        return null;
    }

    // =========================================================================
    // 内置漏翻采集与导出（默认关闭，纯 DOM API 构建，兼容 Trusted Types）
    // =========================================================================
    let auditEnabled = false;
    let auditPanelVisible = false;
    let auditPanelCollapsed = false;
    let auditFilterText = '';
    const auditEntries = new Map();
    let auditPanelRefs = null;
    let auditRenderScheduled = false;

    function getCurrentRoutePath() {
        try {
            return `${location.pathname || '/'}${location.search || ''}`;
        } catch (_) {
            return '/';
        }
    }

    function shouldCollectMissing(text, node) {
        if (!auditEnabled || !text) return false;
        const clean = normalizeQuotes(text.replace(/\s+/g, ' ').trim());
        if (clean.length < 2 || clean.length > 400) return false;
        if (AUDIT_IGNORED_TERMS.has(clean)) return false;
        if (!/[A-Za-z]{2}/.test(clean)) return false;

        // 过滤邮箱、URL、API Key、GCP 项目前缀与纯模型 ID
        if (/@/.test(clean) || /https?:\/\//i.test(clean)) return false;
        if (/AIza[0-9A-Za-z_-]{10,}/.test(clean)) return false;
        if (/(?:projects\/|gen-lang-client-)/i.test(clean)) return false;
        if (/^[a-z0-9]+(?:-[a-z0-9.]+)+$/.test(clean)) return false;

        // 过滤纯数字、金额、尺寸与快捷键组合
        if (/^[v$]?\d[\d.,:%/+-]*(?:\s*(?:fps|px|kb|mb|gb|tb|ms|s|m|h|k|b))?$/i.test(clean)) return false;
        if (/^(?:(?:Ctrl|Cmd|CmdOrCtrl|Shift|Alt|Option|Meta|⌘|⌥|⌃|⇧)\s*[+/]\s*)+(?:[A-Za-z0-9/]|Enter|Tab|Esc|Space|Backspace)$/i.test(clean)) return false;

        // 跳过 /docs/* 长篇英文正文，避免污染 UI 漏翻采集列表
        const el = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
        if (el && el.closest && el.closest('article, .devsite-article-body')) return false;

        // 汉字占比高且英文词不足 2 个时视为已局部汉化文本，跳过；保留类似 "Insert images、videos或files" 的混翻串
        const hanMatches = clean.match(/[\u4e00-\u9fff]/g);
        if (hanMatches && hanMatches.length > 0) {
            const hanRatio = hanMatches.length / clean.length;
            const enWords = clean.match(/[A-Za-z]{2,}/g) || [];
            if (hanRatio >= 0.25 || enWords.length < 2) return false;
        }

        return true;
    }

    function recordMissingTranslation(rawText, source, node) {
        if (!shouldCollectMissing(rawText, node)) return;
        const text = normalizeQuotes(rawText.replace(/\s+/g, ' ').trim());
        const now = Date.now();
        const route = getCurrentRoutePath();
        const el = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
        const tag = el && el.tagName ? el.tagName.toLowerCase() : 'text';

        let item = auditEntries.get(text);
        if (!item) {
            if (auditEntries.size >= AUDIT_MAX_ENTRIES) return;
            item = {
                text,
                count: 0,
                sources: new Set(),
                routes: new Set(),
                tag,
                firstSeen: now,
                lastSeen: now
            };
            auditEntries.set(text, item);
        }
        item.count += 1;
        item.lastSeen = now;
        item.sources.add(source || 'text');
        item.routes.add(route);
        scheduleAuditPanelRender();
    }

    function getMissingList() {
        return Array.from(auditEntries.values())
            .sort((a, b) => (b.count - a.count) || (b.lastSeen - a.lastSeen))
            .map(entry => ({
                text: entry.text,
                count: entry.count,
                sources: Array.from(entry.sources),
                routes: Array.from(entry.routes),
                tag: entry.tag
            }));
    }

    function exportMissingJSON() {
        const entries = getMissingList();
        return JSON.stringify({
            generatedAt: new Date().toISOString(),
            version: SCRIPT_VERSION,
            count: entries.length,
            entries
        }, null, 2);
    }

    function exportMissingTemplate() {
        const entries = getMissingList();
        const lines = entries.map(item => `    ${JSON.stringify(item.text)}: "",`);
        return `// Google AI Studio 漏翻采集模板 (共 ${entries.length} 条, v${SCRIPT_VERSION})\n{\n${lines.join('\n')}\n}\n`;
    }

    function setAuditStatus(msg) {
        if (auditPanelRefs && auditPanelRefs.status) {
            auditPanelRefs.status.textContent = msg;
        }
    }

    function copyTextToClipboard(text, successMsg) {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).then(
                () => setAuditStatus(successMsg),
                () => setAuditStatus('复制失败，请使用控制台或下载导出')
            );
            return true;
        }
        setAuditStatus('当前环境不支持剪贴板 API，请使用下载导出');
        return false;
    }

    function triggerTextDownload(filename, content, mimeType) {
        if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
            return false;
        }
        const blob = new Blob([content], { type: mimeType });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
        return true;
    }

    function makeAuditButton(label, onClick, variant) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.style.cssText = [
            'border:1px solid rgba(255,255,255,0.16)',
            `background:${variant === 'primary' ? '#2563eb' : 'rgba(255,255,255,0.08)'}`,
            'color:#f8fafc',
            'border-radius:6px',
            'padding:4px 8px',
            'font-size:12px',
            'line-height:1.3',
            'cursor:pointer',
            'font-family:inherit'
        ].join(';');
        btn.addEventListener('click', onClick);
        return btn;
    }

    function ensureAuditPanel() {
        if (auditPanelRefs && auditPanelRefs.root && auditPanelRefs.root.isConnected) {
            return auditPanelRefs;
        }
        if (typeof document === 'undefined' || !document.body) return null;

        const root = document.createElement('div');
        root.id = 'aistudio-zh-audit-root';
        root.style.cssText = [
            'position:fixed',
            'right:16px',
            'bottom:16px',
            'width:380px',
            'max-width:calc(100vw - 32px)',
            'z-index:2147483647',
            'background:rgba(17,24,39,0.96)',
            'color:#f3f4f6',
            'border:1px solid rgba(255,255,255,0.14)',
            'border-radius:10px',
            'box-shadow:0 12px 32px rgba(0,0,0,0.45)',
            'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
            'font-size:12px',
            'font-variant-numeric:tabular-nums',
            'backdrop-filter:blur(8px)'
        ].join(';');

        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,0.1);';

        const title = document.createElement('div');
        title.style.cssText = 'font-weight:600;font-size:13px;color:#fff;';
        title.textContent = 'AI Studio 漏翻采集';

        const headerActions = document.createElement('div');
        headerActions.style.cssText = 'display:flex;gap:6px;align-items:center;';

        const collapseBtn = makeAuditButton('收起', () => {
            auditPanelCollapsed = !auditPanelCollapsed;
            renderAuditPanel();
        });
        const closeBtn = makeAuditButton('关闭', () => {
            auditPanelVisible = false;
            root.style.display = 'none';
        });

        headerActions.appendChild(collapseBtn);
        headerActions.appendChild(closeBtn);
        header.appendChild(title);
        header.appendChild(headerActions);

        const body = document.createElement('div');
        body.style.cssText = 'padding:10px 12px;display:flex;flex-direction:column;gap:8px;';

        const toolbar = document.createElement('div');
        toolbar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';

        const toggleBtn = makeAuditButton('采集：关闭', () => {
            if (auditEnabled) {
                disableAudit();
            } else {
                enableAudit({ openPanel: true, scanNow: true });
            }
        }, 'primary');
        const scanBtn = makeAuditButton('扫描当前页', () => {
            const added = scanPageForMissing();
            setAuditStatus(`扫描完成，当前共采集 ${auditEntries.size} 条（本次校验后更新）`);
            return added;
        });
        const copyBtn = makeAuditButton('复制模板', () => {
            copyTextToClipboard(exportMissingTemplate(), `已复制 ${auditEntries.size} 条词典模板`);
        });
        const dlJsBtn = makeAuditButton('下载 .js', () => {
            if (triggerTextDownload('aistudio-missing-translations.js', exportMissingTemplate(), 'application/javascript;charset=utf-8')) {
                setAuditStatus(`已下载 ${auditEntries.size} 条词典模板`);
            }
        });
        const dlJsonBtn = makeAuditButton('下载 .json', () => {
            if (triggerTextDownload('aistudio-missing-report.json', exportMissingJSON(), 'application/json;charset=utf-8')) {
                setAuditStatus(`已下载 ${auditEntries.size} 条采集报告`);
            }
        });
        const clearBtn = makeAuditButton('清空', () => {
            clearMissing();
            setAuditStatus('已清空采集列表');
        });

        toolbar.appendChild(toggleBtn);
        toolbar.appendChild(scanBtn);
        toolbar.appendChild(copyBtn);
        toolbar.appendChild(dlJsBtn);
        toolbar.appendChild(dlJsonBtn);
        toolbar.appendChild(clearBtn);

        const filterInput = document.createElement('input');
        filterInput.type = 'search';
        filterInput.placeholder = '过滤已采集文案...';
        filterInput.style.cssText = 'width:100%;box-sizing:border-box;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#fff;font-size:12px;outline:none;';
        filterInput.addEventListener('input', () => {
            auditFilterText = filterInput.value.trim().toLowerCase();
            renderAuditPanel();
        });

        const list = document.createElement('div');
        list.style.cssText = 'max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding-right:2px;';

        const status = document.createElement('div');
        status.style.cssText = 'color:#9ca3af;font-size:11px;min-height:16px;';
        status.textContent = '默认关闭，快捷键 Alt+Shift+L 切换面板';

        body.appendChild(toolbar);
        body.appendChild(filterInput);
        body.appendChild(list);
        body.appendChild(status);
        root.appendChild(header);
        root.appendChild(body);
        document.body.appendChild(root);

        auditPanelRefs = { root, title, collapseBtn, toggleBtn, body, filterInput, list, status };
        return auditPanelRefs;
    }

    function scheduleAuditPanelRender() {
        if (!auditPanelVisible || auditRenderScheduled) return;
        auditRenderScheduled = true;
        setTimeout(() => {
            auditRenderScheduled = false;
            renderAuditPanel();
        }, 120);
    }

    function renderAuditPanel() {
        if (!auditPanelVisible) return;
        const refs = ensureAuditPanel();
        if (!refs) return;

        refs.root.style.display = 'block';
        refs.title.textContent = `AI Studio 漏翻采集 (${auditEntries.size})`;
        refs.collapseBtn.textContent = auditPanelCollapsed ? '展开' : '收起';
        refs.body.style.display = auditPanelCollapsed ? 'none' : 'flex';
        refs.toggleBtn.textContent = auditEnabled ? '采集：开启' : '采集：关闭';
        refs.toggleBtn.style.background = auditEnabled ? '#16a34a' : '#2563eb';

        if (auditPanelCollapsed) return;

        while (refs.list.firstChild) {
            refs.list.removeChild(refs.list.firstChild);
        }

        const all = getMissingList();
        const filtered = auditFilterText
            ? all.filter(item => item.text.toLowerCase().includes(auditFilterText))
            : all;

        if (filtered.length === 0) {
            const empty = document.createElement('div');
            empty.style.cssText = 'color:#9ca3af;padding:12px 4px;text-align:center;';
            empty.textContent = auditEnabled ? '当前过滤条件下暂无未翻译英文文案' : '采集已暂停，点击“采集”或“扫描当前页”开始';
            refs.list.appendChild(empty);
            return;
        }

        const slice = filtered.slice(0, 150);
        for (const item of slice) {
            const row = document.createElement('div');
            row.title = `来源: ${item.sources.join(', ')} | 路由: ${item.routes.join(', ')} (点击复制词条)`;
            row.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:6px;background:rgba(255,255,255,0.05);cursor:pointer;';

            const textSpan = document.createElement('span');
            textSpan.style.cssText = 'color:#e5e7eb;word-break:break-word;flex:1;';
            textSpan.textContent = item.text;

            const badge = document.createElement('span');
            badge.style.cssText = 'color:#93c5fd;font-size:11px;white-space:nowrap;';
            badge.textContent = `${item.sources[0] || 'text'} · ${item.count}`;

            row.addEventListener('click', () => {
                copyTextToClipboard(`${JSON.stringify(item.text)}: "",`, '已复制单条词典模板');
            });

            row.appendChild(textSpan);
            row.appendChild(badge);
            refs.list.appendChild(row);
        }
    }

    function scanPageForMissing() {
        if (typeof document === 'undefined' || !document.body) return 0;
        const wasEnabled = auditEnabled;
        auditEnabled = true;
        const before = auditEntries.size;

        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            {
                acceptNode: function (node) {
                    if (node.nodeType === Node.ELEMENT_NODE && node.matches && node.matches(SKIP_ELEMENT_SELECTOR)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    if (node.nodeType === Node.TEXT_NODE && shouldSkipTextNode(node)) {
                        return NodeFilter.FILTER_SKIP;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            },
            false
        );

        const inspectNode = (node) => {
            if (!node) return;
            if (node.nodeType === Node.ELEMENT_NODE) {
                for (const attr of TRANSLATABLE_ATTRS) {
                    const value = node.getAttribute(attr);
                    if (!value) continue;
                    const translated = lookupTranslation(value);
                    if (!translated) {
                        recordMissingTranslation(value, `attr:${attr}`, node);
                    }
                }
            } else if (node.nodeType === Node.TEXT_NODE) {
                const coreText = (node.nodeValue || '').trim();
                if (!coreText) return;
                const translated = lookupTranslation(coreText);
                if (!translated) {
                    recordMissingTranslation(coreText, 'text', node);
                }
            }
        };

        inspectNode(document.body);
        let current;
        while ((current = walker.nextNode())) {
            inspectNode(current);
        }

        auditEnabled = wasEnabled;
        renderAuditPanel();
        return auditEntries.size - before;
    }

    function enableAudit(options = {}) {
        const { openPanel = true, scanNow = true } = options;
        auditEnabled = true;
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(AUDIT_STORAGE_KEY, '1');
            }
        } catch (_) {}
        if (openPanel) {
            auditPanelVisible = true;
            auditPanelCollapsed = false;
            ensureAuditPanel();
        }
        if (scanNow) {
            scanPageForMissing();
        } else {
            renderAuditPanel();
        }
        setAuditStatus(`采集已开启，当前共 ${auditEntries.size} 条`);
    }

    function disableAudit() {
        auditEnabled = false;
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.removeItem(AUDIT_STORAGE_KEY);
            }
        } catch (_) {}
        renderAuditPanel();
        setAuditStatus('采集已关闭');
    }

    function toggleAuditPanel() {
        if (!auditPanelVisible) {
            auditPanelVisible = true;
            auditPanelCollapsed = false;
            if (!auditEnabled) {
                enableAudit({ openPanel: true, scanNow: true });
            } else {
                ensureAuditPanel();
                renderAuditPanel();
            }
        } else {
            auditPanelVisible = false;
            if (auditPanelRefs && auditPanelRefs.root) {
                auditPanelRefs.root.style.display = 'none';
            }
        }
    }

    function clearMissing() {
        auditEntries.clear();
        renderAuditPanel();
    }

    /**
     * 翻译单个节点
     */
    function translateNode(node) {
        if (!node) return;

        if (node.nodeType === Node.ELEMENT_NODE) {
            if (shouldSkipElement(node)) return;
            applySpecialElementTranslations(node);

            let attrCache = lastHandledAttrs.get(node);
            for (const attr of TRANSLATABLE_ATTRS) {
                const value = node.getAttribute(attr);
                if (!value) continue;
                if (attrCache && attrCache.get(attr) === value) continue;

                const translated = lookupTranslation(value);
                if (!attrCache) {
                    attrCache = new Map();
                    lastHandledAttrs.set(node, attrCache);
                }
                if (translated && translated !== value) {
                    node.setAttribute(attr, translated);
                    attrCache.set(attr, translated);
                } else {
                    attrCache.set(attr, value);
                    if (auditEnabled && !translated) {
                        recordMissingTranslation(value, `attr:${attr}`, node);
                    }
                }
            }
            return;
        }

        if (node.nodeType === Node.TEXT_NODE) {
            if (shouldSkipTextNode(node)) return;

            const originalText = node.nodeValue;
            if (!originalText) return;
            if (lastHandledText.get(node) === originalText) return;

            const leadingWsMatch = originalText.match(/^\s*/);
            const trailingWsMatch = originalText.match(/\s*$/);
            const leadingWs = leadingWsMatch ? leadingWsMatch[0] : '';
            const trailingWs = trailingWsMatch ? trailingWsMatch[0] : '';
            const coreText = originalText.trim();
            if (!coreText) {
                lastHandledText.set(node, originalText);
                return;
            }

            const translated = lookupTranslation(coreText);
            if (translated) {
                const nextValue = `${leadingWs}${translated}${trailingWs}`;
                if (nextValue !== originalText) {
                    node.nodeValue = nextValue;
                }
                lastHandledText.set(node, node.nodeValue);
            } else {
                lastHandledText.set(node, originalText);
                if (auditEnabled) {
                    recordMissingTranslation(coreText, 'text', node);
                }
            }
        }
    }

    /**
     * 遍历并翻译（入口校验一次祖先，内部元素使用 O(1) matches 提升遍历性能）
     */
    function walkAndTranslate(rootNode) {
        if (!rootNode) return;
        if (rootNode.nodeType === Node.ELEMENT_NODE && shouldSkipElement(rootNode)) {
            return;
        }
        if (rootNode.nodeType === Node.TEXT_NODE && shouldSkipTextNode(rootNode)) {
            return;
        }

        const walker = document.createTreeWalker(
            rootNode,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            {
                acceptNode: function (node) {
                    if (node.nodeType === Node.ELEMENT_NODE && node.matches && node.matches(SKIP_ELEMENT_SELECTOR)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    if (node.nodeType === Node.TEXT_NODE && shouldSkipTextNode(node)) {
                        return NodeFilter.FILTER_SKIP;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            },
            false
        );

        translateNode(rootNode);
        let node;
        while ((node = walker.nextNode())) {
            translateNode(node);
        }
    }

    function translateDocumentTitle() {
        if (!document.title) return;
        const translated = lookupTranslation(document.title);
        if (translated && translated !== document.title) {
            document.title = translated;
        }
    }

    const observerConfig = {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: TRANSLATABLE_ATTRS
    };

    const IMMEDIATE_OVERLAY_SELECTOR = '.cdk-overlay-container, #cdk-describedby-message-container, mat-tooltip-component, [role="tooltip"], [role="listbox"], [role="menu"], [role="dialog"]';

    let mutationTimeout;
    let pendingMutations = [];
    let lastObservedHref = '';

    function isImmediateOverlayNode(node) {
        if (!node) return false;
        const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
        return !!(el && el.closest && el.closest(IMMEDIATE_OVERLAY_SELECTOR));
    }

    function flushMutationSets(addedRoots, charTargets, attrTargets) {
        for (const node of addedRoots) {
            let ancestor = node.parentNode;
            let covered = false;
            while (ancestor) {
                if (addedRoots.has(ancestor)) {
                    covered = true;
                    break;
                }
                ancestor = ancestor.parentNode;
            }
            if (!covered) {
                walkAndTranslate(node);
            }
        }
        for (const target of charTargets) {
            translateNode(target);
        }
        for (const target of attrTargets) {
            translateNode(target);
        }
    }

    function scheduleFullSweep() {
        setTimeout(() => {
            translateDocumentTitle();
            if (document.body) {
                walkAndTranslate(document.body);
            }
        }, 50);
    }

    const observer = new MutationObserver((mutations) => {
        const immediateAdded = new Set();
        const immediateChars = new Set();
        const immediateAttrs = new Set();

        for (const mutation of mutations) {
            if (mutation.type === 'childList') {
                if (isImmediateOverlayNode(mutation.target)) {
                    for (const node of mutation.addedNodes) {
                        if (node && node.isConnected !== false) {
                            immediateAdded.add(node);
                        }
                    }
                } else {
                    const deferredNodes = [];
                    for (const node of mutation.addedNodes) {
                        if (!node || node.isConnected === false) continue;
                        if (isImmediateOverlayNode(node)) {
                            immediateAdded.add(node);
                        } else {
                            deferredNodes.push(node);
                        }
                    }
                    if (deferredNodes.length > 0) {
                        pendingMutations.push({ type: 'childList', target: mutation.target, addedNodes: deferredNodes });
                    }
                }
            } else if (mutation.type === 'characterData') {
                if (isImmediateOverlayNode(mutation.target)) {
                    immediateChars.add(mutation.target);
                } else {
                    pendingMutations.push(mutation);
                }
            } else if (mutation.type === 'attributes') {
                if (isImmediateOverlayNode(mutation.target)) {
                    immediateAttrs.add(mutation.target);
                } else {
                    pendingMutations.push(mutation);
                }
            }
        }

        // 悬浮提示、下拉选项、菜单与确认弹窗直接同步翻译，消除 32ms 防抖导致的英文闪烁
        if (immediateAdded.size > 0 || immediateChars.size > 0 || immediateAttrs.size > 0) {
            flushMutationSets(immediateAdded, immediateChars, immediateAttrs);
        }

        if (pendingMutations.length === 0) return;

        clearTimeout(mutationTimeout);
        mutationTimeout = setTimeout(() => {
            const batchMutations = pendingMutations;
            pendingMutations = [];

            try {
                if (location.href !== lastObservedHref) {
                    lastObservedHref = location.href;
                    scheduleFullSweep();
                }
            } catch (_) {}

            const addedRoots = new Set();
            const attrTargets = new Set();
            const charTargets = new Set();

            for (const mutation of batchMutations) {
                if (mutation.type === 'childList') {
                    for (const node of mutation.addedNodes) {
                        if (node && node.isConnected !== false) {
                            addedRoots.add(node);
                        }
                    }
                } else if (mutation.type === 'characterData') {
                    charTargets.add(mutation.target);
                } else if (mutation.type === 'attributes') {
                    attrTargets.add(mutation.target);
                }
            }

            flushMutationSets(addedRoots, charTargets, attrTargets);
        }, 32);
    });

    function exposePublicApi() {
        const api = {
            version: SCRIPT_VERSION,
            lookup: lookupTranslation,
            translatePricingLine,
            translateModelName,
            enableAudit,
            disableAudit,
            togglePanel: toggleAuditPanel,
            scanPage: scanPageForMissing,
            getMissing: getMissingList,
            exportJSON: exportMissingJSON,
            exportTemplate: exportMissingTemplate,
            copyTemplate: () => copyTextToClipboard(exportMissingTemplate(), `已复制 ${auditEntries.size} 条词典模板`),
            downloadJSON: () => triggerTextDownload('aistudio-missing-report.json', exportMissingJSON(), 'application/json;charset=utf-8'),
            downloadTemplate: () => triggerTextDownload('aistudio-missing-translations.js', exportMissingTemplate(), 'application/javascript;charset=utf-8'),
            clearMissing,
            getStats: () => ({
                version: SCRIPT_VERSION,
                translationsCount: Object.keys(translations).length,
                regexCount: regexReplacements.length,
                cacheSize: translationCache.size,
                auditEnabled,
                missingCount: auditEntries.size
            })
        };

        try {
            pageWindow.__aistudioZh = api;
        } catch (_) {}
        try {
            if (typeof window !== 'undefined' && window !== pageWindow) {
                window.__aistudioZh = api;
            }
        } catch (_) {}
    }

    let initDone = false;
    function init() {
        if (initDone || !document.body) return;
        initDone = true;

        try {
            lastObservedHref = location.href;
        } catch (_) {}

        try {
            if (
                (location.hash && location.hash.includes('zh-audit')) ||
                (typeof localStorage !== 'undefined' && localStorage.getItem(AUDIT_STORAGE_KEY) === '1')
            ) {
                auditEnabled = true;
                auditPanelVisible = true;
            }
        } catch (_) {}

        exposePublicApi();

        translateDocumentTitle();
        walkAndTranslate(document.body);
        observer.observe(document.body, observerConfig);

        if (auditEnabled && auditPanelVisible) {
            ensureAuditPanel();
            renderAuditPanel();
        }

        const titleEl = document.querySelector('title');
        if (titleEl) {
            const titleObserver = new MutationObserver(() => translateDocumentTitle());
            titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
        }

        const onRouteChange = () => {
            try {
                lastObservedHref = location.href;
            } catch (_) {}
            scheduleFullSweep();
        };

        window.addEventListener('popstate', onRouteChange);
        window.addEventListener('hashchange', onRouteChange);
        window.addEventListener('keydown', (event) => {
            if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyL') {
                event.preventDefault();
                toggleAuditPanel();
            }
        });

        try {
            const targetHistory = pageWindow.history || history;
            const rawPushState = targetHistory && targetHistory.pushState;
            const rawReplaceState = targetHistory && targetHistory.replaceState;
            if (typeof rawPushState === 'function') {
                targetHistory.pushState = function () {
                    const res = rawPushState.apply(this, arguments);
                    onRouteChange();
                    return res;
                };
            }
            if (typeof rawReplaceState === 'function') {
                targetHistory.replaceState = function () {
                    const res = rawReplaceState.apply(this, arguments);
                    onRouteChange();
                    return res;
                };
            }
        } catch (_) {}

        if (typeof GM_registerMenuCommand === 'function') {
            try {
                GM_registerMenuCommand('打开/关闭 漏翻采集面板 (Alt+Shift+L)', toggleAuditPanel);
                GM_registerMenuCommand('立即扫描当前页面漏翻', () => {
                    auditPanelVisible = true;
                    enableAudit({ openPanel: true, scanNow: true });
                });
                GM_registerMenuCommand('导出漏翻词典模板 (.js)', () => {
                    if (!auditEntries.size) {
                        scanPageForMissing();
                    }
                    if (!triggerTextDownload('aistudio-missing-translations.js', exportMissingTemplate(), 'application/javascript;charset=utf-8')) {
                        copyTextToClipboard(exportMissingTemplate(), `已复制 ${auditEntries.size} 条词典模板`);
                    }
                });
            } catch (_) {}
        }
    }

    if (document.readyState === 'loading' || !document.body) {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
