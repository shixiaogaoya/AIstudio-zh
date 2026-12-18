#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
    parseChangelogMarkdown,
    filterNewSections,
    buildIssuePayload
} from './check-upstream-updates.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const USERSCRIPT_PATH = path.join(ROOT, 'google-ai-studio-zh.user.js');
const CHANGELOG_PATH = path.join(ROOT, 'CHANGELOG.md');

const code = fs.readFileSync(USERSCRIPT_PATH, 'utf8');
const changelog = fs.readFileSync(CHANGELOG_PATH, 'utf8');

let assertionCount = 0;
function check(condition, message) {
    assert.ok(condition, message);
    assertionCount += 1;
}

function checkEqual(actual, expected, label) {
    assert.equal(actual, expected, `${label}\n  期望: ${JSON.stringify(expected)}\n  实际: ${JSON.stringify(actual)}`);
    assertionCount += 1;
}

// ---------------------------------------------------------------------------
// 1. JavaScript 语法校验
// ---------------------------------------------------------------------------
new vm.Script(code, { filename: 'google-ai-studio-zh.user.js' });
assertionCount += 1;

// ---------------------------------------------------------------------------
// 2. UserScript 元数据与 Greasy Fork 同步规范校验
// ---------------------------------------------------------------------------
const metaMatch = code.match(/\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/);
check(metaMatch, '未找到 ==UserScript== 元数据块');
const metaBlock = metaMatch[1];

const metaEntries = new Map();
for (const line of metaBlock.split(/\r?\n/)) {
    const m = line.match(/^\/\/\s*@(\S+)\s+(.*)$/);
    if (!m) continue;
    const [, key, val] = m;
    if (!metaEntries.has(key)) metaEntries.set(key, []);
    metaEntries.get(key).push(val.trim());
}

for (const required of ['name', 'namespace', 'version', 'description', 'author', 'match', 'license', 'homepageURL', 'supportURL']) {
    check(metaEntries.has(required) && metaEntries.get(required)[0].length > 0, `缺少必填元数据 @${required}`);
}

const scriptVersion = metaEntries.get('version')[0];
check(/^\d+\.\d+\.\d+$/.test(scriptVersion), `@version 必须符合 SemVer 格式 (当前: ${scriptVersion})`);
check(!metaEntries.has('downloadURL'), '禁止存在 @downloadURL（需适配 Greasy Fork 自动同步）');
check(!metaEntries.has('updateURL'), '禁止存在 @updateURL（需适配 Greasy Fork 自动同步）');

const changelogTopMatch = changelog.match(/^##\s+(\d+\.\d+\.\d+)\s+-\s+(\d{4}-\d{2}-\d{2})/m);
check(changelogTopMatch, 'CHANGELOG.md 顶部未找到 "## X.Y.Z - YYYY-MM-DD" 版本记录');
checkEqual(scriptVersion, changelogTopMatch[1], '脚本 @version 必须与 CHANGELOG.md 顶部版本号一致');

// ---------------------------------------------------------------------------
// 3. Trusted Types 安全扫描（禁止任何不安全 HTML 注入接口）
// ---------------------------------------------------------------------------
const forbiddenSinks = ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write'];
for (const sink of forbiddenSinks) {
    check(!code.includes(sink), `检测到受 Trusted Types 禁止的接口: ${sink}`);
}

// ---------------------------------------------------------------------------
// 4. 词典质量审计（提取主词典对象、Object.assign 块与 longFormTranslations）
// ---------------------------------------------------------------------------
const dictMatches = [
    ...code.matchAll(/const translations = \{([\s\S]*?)\n    \};/g),
    ...code.matchAll(/Object\.assign\(translations,\s*\{([\s\S]*?)\n    \}\);/g)
];
check(dictMatches.length >= 3, `词典分段数异常: ${dictMatches.length}`);

const seenKeys = new Map();
const dangerousShortKeys = new Set(['.', '?', '!', ',', 'The', 'the', 'a', 'an']);
let totalLiteralEntries = 0;

for (const match of dictMatches) {
    const block = match[1];
    const obj = vm.runInNewContext(`({${block}})`);
    // 用正则统计源码字面量 key（同一 block 内重复 key 也能被检出）
    const keyRegex = /^\s*"((?:[^"\\]|\\.)+)":\s*"((?:[^"\\]|\\.)*)"/gm;
    let entry;
    while ((entry = keyRegex.exec(block)) !== null) {
        totalLiteralEntries += 1;
        const rawKey = JSON.parse(`"${entry[1]}"`);
        const rawVal = JSON.parse(`"${entry[2]}"`);
        check(!seenKeys.has(rawKey), `发现重复翻译 key: ${JSON.stringify(rawKey)}`);
        seenKeys.set(rawKey, rawVal);
        check(rawVal.length > 0, `翻译值不能为空: ${JSON.stringify(rawKey)}`);
        check(rawKey !== rawVal, `发现无效空操作词条 (key === value): ${JSON.stringify(rawKey)}`);
        check(!dangerousShortKeys.has(rawKey), `发现高危短词 key: ${JSON.stringify(rawKey)}`);
        check(!/[’‘]/.test(rawKey), `发现未归一化的弯引号 key: ${JSON.stringify(rawKey)}`);
        check(rawKey === rawKey.trim() && !/\s{2,}/.test(rawKey), `发现首尾或连续空格异常 key: ${JSON.stringify(rawKey)}`);
    }
    check(Object.keys(obj).length > 0, '词典块解析为空');
}

const longFormMatch = code.match(/const longFormTranslations = new Map\(\[([\s\S]*?)\n    \]\);/);
check(longFormMatch, '未找到 longFormTranslations');
const longFormPairs = vm.runInNewContext(`([${longFormMatch[1]}])`);
check(longFormPairs.length > 0, 'longFormTranslations 为空');
for (const [k, v] of longFormPairs) {
    check(!seenKeys.has(k), `longFormTranslations 与主词典重复: ${k.slice(0, 40)}`);
    check(v && k !== v, `longFormTranslations 存在空或无效条目: ${k.slice(0, 40)}`);
    seenKeys.set(k, v);
}

// ---------------------------------------------------------------------------
// 5. 构建轻量 Mock DOM 并执行真实用户脚本进行运行时回归测试
// ---------------------------------------------------------------------------
function createMockDomEnv() {
    const NODE_ELEMENT = 1;
    const NODE_TEXT = 3;
    const SHOW_ELEMENT = 1;
    const SHOW_TEXT = 4;
    const FILTER_ACCEPT = 1;
    const FILTER_REJECT = 2;
    const FILTER_SKIP = 3;

    function matchSimpleSelector(el, simple) {
        const s = simple.trim();
        if (!s) return false;
        if (s.startsWith('#')) return el.id === s.slice(1);
        if (s.startsWith('.')) return el.classList.contains(s.slice(1));
        const attrMatch = s.match(/^\[([a-z0-9-]+)="([^"]*)"\]$/i);
        if (attrMatch) return el.getAttribute(attrMatch[1]) === attrMatch[2];
        // 支持 tag.class1.class2
        const parts = s.split('.');
        const tagPart = parts[0];
        if (tagPart && el.tagName.toLowerCase() !== tagPart.toLowerCase()) return false;
        for (let i = 1; i < parts.length; i += 1) {
            if (!el.classList.contains(parts[i])) return false;
        }
        return true;
    }

    function matchSelector(el, selectorList) {
        if (!el || el.nodeType !== NODE_ELEMENT) return false;
        const selectors = selectorList.split(',').map((s) => s.trim()).filter(Boolean);
        for (const sel of selectors) {
            const parts = sel.split(/\s+/);
            if (parts.length === 1) {
                if (matchSimpleSelector(el, parts[0])) return true;
            } else {
                // 支持后代组合如 "ms-chat-turn ms-cmark-node"
                if (!matchSimpleSelector(el, parts[parts.length - 1])) continue;
                let cur = el.parentElement;
                let idx = parts.length - 2;
                while (cur && idx >= 0) {
                    if (matchSimpleSelector(cur, parts[idx])) idx -= 1;
                    cur = cur.parentElement;
                }
                if (idx < 0) return true;
            }
        }
        return false;
    }

    class MockNode {
        constructor(nodeType) {
            this.nodeType = nodeType;
            this.parentNode = null;
            this.childNodes = [];
            this.isConnected = true;
        }
        get parentElement() {
            return this.parentNode && this.parentNode.nodeType === NODE_ELEMENT ? this.parentNode : null;
        }
        get firstChild() {
            return this.childNodes[0] || null;
        }
        appendChild(child) {
            if (child.parentNode) child.parentNode.removeChild(child);
            child.parentNode = this;
            this.childNodes.push(child);
            return child;
        }
        removeChild(child) {
            const idx = this.childNodes.indexOf(child);
            if (idx >= 0) {
                this.childNodes.splice(idx, 1);
                child.parentNode = null;
            }
            return child;
        }
        remove() {
            if (this.parentNode) this.parentNode.removeChild(this);
        }
    }

    class MockText extends MockNode {
        constructor(text) {
            super(NODE_TEXT);
            this.nodeValue = String(text);
        }
    }

    class MockElement extends MockNode {
        constructor(tagName) {
            super(NODE_ELEMENT);
            this.tagName = tagName.toUpperCase();
            this.attributes = new Map();
            this.style = { cssText: '' };
            this.listeners = new Map();
            this._classSet = new Set();
            this.classList = {
                contains: (c) => this._classSet.has(c),
                add: (...cs) => cs.forEach((c) => this._classSet.add(c))
            };
        }
        set id(val) { this.setAttribute('id', val); }
        get id() { return this.getAttribute('id') || ''; }
        set className(val) {
            this._classSet = new Set(String(val).split(/\s+/).filter(Boolean));
            this.attributes.set('class', String(val));
        }
        get className() { return this.attributes.get('class') || ''; }
        set textContent(val) {
            this.childNodes = [];
            if (val !== '' && val !== null && val !== undefined) {
                this.appendChild(new MockText(String(val)));
            }
        }
        get textContent() {
            return this.childNodes.map((c) => (c.nodeType === NODE_TEXT ? c.nodeValue : c.textContent)).join('');
        }
        setAttribute(k, v) {
            if (k === 'class') this.className = v;
            else this.attributes.set(k, String(v));
        }
        getAttribute(k) {
            return this.attributes.has(k) ? this.attributes.get(k) : null;
        }
        matches(sel) {
            return matchSelector(this, sel);
        }
        closest(sel) {
            let cur = this;
            while (cur) {
                if (cur.nodeType === NODE_ELEMENT && matchSelector(cur, sel)) return cur;
                cur = cur.parentElement;
            }
            return null;
        }
        querySelector(sel) {
            for (const c of this.childNodes) {
                if (c.nodeType === NODE_ELEMENT) {
                    if (c.matches(sel)) return c;
                    const found = c.querySelector(sel);
                    if (found) return found;
                }
            }
            return null;
        }
        querySelectorAll(sel) {
            const out = [];
            for (const c of this.childNodes) {
                if (c.nodeType === NODE_ELEMENT) {
                    if (c.matches(sel)) out.push(c);
                    out.push(...c.querySelectorAll(sel));
                }
            }
            return out;
        }
        addEventListener(type, fn) {
            if (!this.listeners.has(type)) this.listeners.set(type, []);
            this.listeners.get(type).push(fn);
        }
        dispatchEvent() { return true; }
        click() {}
    }

    const body = new MockElement('body');
    const titleEl = new MockElement('title');
    titleEl.textContent = 'Playground | Google AI Studio';

    const document = {
        readyState: 'complete',
        body,
        title: 'Playground | Google AI Studio',
        createElement: (tag) => new MockElement(tag),
        createTextNode: (txt) => new MockText(txt),
        querySelector: (sel) => (sel === 'title' ? titleEl : body.querySelector(sel)),
        addEventListener: () => {},
        createTreeWalker(root, whatToShow, filter) {
            const list = [];
            function visit(node) {
                for (const child of node.childNodes) {
                    const isEl = child.nodeType === NODE_ELEMENT;
                    const isTxt = child.nodeType === NODE_TEXT;
                    if ((isEl && (whatToShow & SHOW_ELEMENT)) || (isTxt && (whatToShow & SHOW_TEXT))) {
                        const verdict = filter && filter.acceptNode ? filter.acceptNode(child) : FILTER_ACCEPT;
                        if (verdict === FILTER_REJECT) continue;
                        if (verdict === FILTER_ACCEPT) list.push(child);
                    }
                    if (isEl) visit(child);
                }
            }
            visit(root);
            let idx = 0;
            return {
                nextNode() {
                    if (idx >= list.length) return null;
                    return list[idx++];
                }
            };
        }
    };

    const storage = new Map();
    const registeredCommands = [];
    let bodyObserverCallback = null;
    class MockMutationObserver {
        constructor(callback) {
            this.callback = callback;
        }
        observe(target) {
            if (target === body) {
                bodyObserverCallback = this.callback;
            }
        }
        disconnect() {}
    }

    const sandbox = {
        window: null,
        unsafeWindow: null,
        document,
        Element: MockElement,
        Node: { ELEMENT_NODE: NODE_ELEMENT, TEXT_NODE: NODE_TEXT },
        NodeFilter: { SHOW_ELEMENT, SHOW_TEXT, FILTER_ACCEPT, FILTER_REJECT, FILTER_SKIP },
        MutationObserver: MockMutationObserver,
        Event: class MockEvent { constructor(type) { this.type = type; } },
        location: { href: 'https://aistudio.google.com/prompts/new_chat', pathname: '/prompts/new_chat', search: '', hash: '' },
        history: { pushState: () => {}, replaceState: () => {} },
        localStorage: {
            getItem: (k) => (storage.has(k) ? storage.get(k) : null),
            setItem: (k, v) => storage.set(k, String(v)),
            removeItem: (k) => storage.delete(k)
        },
        GM_registerMenuCommand: (name, fn) => registeredCommands.push({ name, fn }),
        setTimeout,
        clearTimeout,
        Blob: class MockBlob { constructor(parts, opts) { this.parts = parts; this.type = opts?.type; } },
        URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
        console,
        Map, Set, WeakMap, WeakSet, RegExp, Object, Array, String, Number, Boolean, Date, JSON
    };
    sandbox.window = sandbox;
    sandbox.unsafeWindow = sandbox;
    sandbox.window.addEventListener = () => {};

    return {
        sandbox,
        document,
        body,
        MockElement,
        MockText,
        registeredCommands,
        triggerBodyMutation: (mutations) => {
            if (bodyObserverCallback) {
                bodyObserverCallback(mutations);
            }
        }
    };
}

const env = createMockDomEnv();
vm.runInNewContext(code, env.sandbox, { filename: 'google-ai-studio-zh.user.js' });

const api = env.sandbox.__aistudioZh;
check(api && api.version === scriptVersion, '未挂载 window.__aistudioZh 或版本号不匹配');
check(env.registeredCommands.length >= 3, 'GM_registerMenuCommand 菜单项注册不足');

// 运行时翻译断言（35+ 用例）
const lookupCases = [
    // 2026-12 新增精确 UI 文案
    ['Chat layout', '对话布局'],
    ['Bubbles', '气泡'],
    ['Classic', '经典'],
    ['Hide frozen lake', '隐藏冰湖特效'],
    ['No agents yet', '暂无代理'],
    ['Remix to make this app your own', '复刻此应用以进行自定义修改'],
    ['Decisions', '决策'],
    ['Updated', '已更新'],
    ['Insert images、videos、audio或files', '插入图片、视频、音频或文件'],
    ['Switching to this model will start a new chat. Do you want to continue?', '切换到此模型将开启新对话。确定要继续吗？'],
    // v4.2.0 巡检补齐与术语统一回归
    ['Even more reasoning depth for complex tasks', '面向复杂任务提供更深层次的推理能力'],
    ['Set the thinking level', '设置思考深度'],
    ['Thinking Level', '思考深度'],
    ['This tool is not compatible with the current active tools.', '此工具与当前已启用的工具不兼容。'],
    ['Background transparency mode for generated images', '生成图像的背景透明模式'],
    ['Build with Gemini anywhere', '随时随地使用 Gemini 构建'],
    ['Gemini 4 Neon needs a Google AI plan or a Gemini API key.', 'Gemini 4 Neon 需要开通 Google AI 订阅方案或关联 Gemini API 密钥。'],
    ['Deep Research Preview (Apr-21-2026) is only available via a Google AI plan or pay per request with an API key. Upgrade to unlock higher limits, advanced features, and more.', 'Deep Research 预览版（2026年4月21日） 仅对 Google AI 订阅方案开放，或使用 API 密钥按次付费使用。升级即可解锁更高限额、高级功能与更多权限。'],
    ['Open tools menu, 3 tools enabled', '打开工具菜单（已启用 3 项工具）'],
    ['Generate Ctrl', '生成 Ctrl'],
    ['Page 2', '第 2 页'],
    ['View all 11', '查看全部 11 项'],
    ['VOICE · Current voice · Fola', '语音 · 当前音色 · Fola'],
    ['Favorite Fola', '收藏 Fola'],
    ['Fola (Current)', 'Fola（当前）'],
    ['Play preview of The Grizzled Detective', '播放 沧桑侦探 试听'],
    ['See more actions for .dockerignore', '查看 .dockerignore 的更多操作'],
    ['Featured. Gemini 4 Neon. Start a chat with Gemini 4 Neon. Opens sub-menu', '精选 · Gemini 4 Neon · 开始与 Gemini 4 Neon 对话（打开子菜单）'],
    ['Allow Drive access', '允许访问云端硬盘'],
    ['to view apps stored in Drive.', '以查看存储在云端硬盘中的应用。'],
    ['Next-generation image generation and precision editing model with native alpha transparency, layer decomposition, object segmentation, and enhanced spatial control.', '新一代图像生成与精准编辑模型，支持原生 Alpha 透明通道、图层分解、对象分割与增强空间控制。'],
    ['Peak requests per minute', '每分钟峰值请求数'],
    // 弯直引号通吃
    ['Your conversation won’t be saved', '您的对话不会被保存'],
    ["Your conversation won't be saved", '您的对话不会被保存'],
    // 模板正则泛化
    ['Start a chat with Gemini 4 Neon', '开始与 Gemini 4 Neon 对话'],
    ['Unlock Lyria 4', '解锁 Lyria 4'],
    ['Gemini Live 1 is now available', 'Gemini Live 1 现已推出'],
    ['Talk with Gemini Live 1', '与 Gemini Live 1 实时对话'],
    ['Route, score, and verify with Gemini Decision 2', '使用 Gemini Decision 2 进行路由、评分与校验'],
    ['Create 15 second videos with Gemini Omni 1.2 Flash', '使用 Gemini Omni 1.2 Flash 生成 15 秒视频'],
    ['Generate images with Nano Banana 3', '使用 Nano Banana 3 生成图像'],
    ['Generate speech with Gemini 3.1 Flash TTS', '使用 Gemini 3.1 Flash TTS 生成语音'],
    ['Deep Research Preview (Apr-21-2026)', 'Deep Research 预览版（2026年4月21日）'],
    ['Deep Research Max Preview (Apr-21-2026)', 'Deep Research Max 预览版（2026年4月21日）'],
    ['Antigravity Agent Preview', 'Antigravity Agent 预览版'],
    ['Antigravity Agent Preview is now available', 'Antigravity Agent 预览版现已推出'],
    ['Updated Deep Research Agents', 'Deep Research Agent 已更新'],
    ['Build with Gemini Managed Agents API', '使用 Gemini 托管代理 API 构建'],
    ['Build with Agents', '使用代理构建'],
    ['This model is deprecated and will be shut down on January 30, 2027; please switch to gemini-3.8-flash-tts.', '此模型已弃用，将于 2027年1月30日 停用；请切换至 gemini-3.8-flash-tts。'],
    ['Neon·Discovered by William Ramsay & Morris Travers (1898)', 'Neon · 发现者：William Ramsay & Morris Travers (1898)'],
    ['Gemini 4 Neon is here · Frontier-level intelligence with a significant improvement in task completion time. · Start building', 'Gemini 4 Neon 现已推出 · 前沿级智能，任务完成速度显著提升。 · 开始创作'],
    // 优先级 Bug 修复回归
    ['Open app debug panel to view 12 logs', '打开应用调试面板（查看 12 条日志）'],
    // 定价行（带前缀、无前缀独立行、Duplex 会话定价、限时优惠）
    ['Audio in / Text out • Input: $1.25 / Output: $7.50', '音频输入 / 文本输出 • 输入: $1.25 / 输出: $7.50'],
    ['Text, image input · Text output • Input: $1.50 / Output: $9.00', '文本、图像输入 · 文本输出 • 输入: $1.50 / 输出: $9.00'],
    ['Video with native audio output • Output: $17.50', '含原生音频的视频输出 • 输出: $17.50'],
    ['Input: $3.00 / Output: $15.00', '输入: $3.00 / 输出: $15.00'],
    ['Input: $0.10', '输入: $0.10'],
    ['Input: $0.75 / Output: $3.75 through December 31, 2026', '输入: $0.75 / 输出: $3.75（优惠截止至 2026年12月31日）'],
    ['Session: $0.09/min audio, $0.105/min audio + video. Thinking: $1.50 input / $7.50 output per 1M tokens.', '会话：$0.09/min（音频）、$0.105/min（音频 + 视频）。思考：$1.50 输入 / $7.50 输出（每 100 万 Token）。'],
    // 日期、相对时间与页面标题
    ['Release date: Dec 15, 2026', '发布日期: 2026年12月15日'],
    ['11月 13, 2026', '2026年11月13日'],
    ['just now', '刚刚'],
    ['45 seconds ago', '45 秒前'],
    ['Music | Google AI Studio', '音乐 | Google AI Studio'],
    ['Agents | Google AI Studio', '代理 | Google AI Studio'],
    // 安全负向断言
    ['.', null],
    ['The', null],
    ['?', null],
    ['纯中文界面文本', null],
    ['123,456', null]
];

for (const [input, expected] of lookupCases) {
    checkEqual(api.lookup(input), expected, `lookup(${JSON.stringify(input)})`);
}

// 验证 DOM 保护与漏翻采集器闭环
const { body, MockElement, MockText } = env;

// 构造受保护节点与未翻译节点
const uiBtn = new MockElement('button');
uiBtn.setAttribute('aria-label', 'Brand new untracked control');
uiBtn.appendChild(new MockText('Brand new untracked button'));

const ignoredProper = new MockElement('span');
ignoredProper.appendChild(new MockText('Google'));

const piiNode = new MockElement('div');
piiNode.appendChild(new MockText('user.name@example.com'));
const urlNode = new MockElement('div');
urlNode.appendChild(new MockText('https://example.com/private/path'));
const modelIdNode = new MockElement('span');
modelIdNode.appendChild(new MockText('gemini-4-neon'));
const protectedChat = new MockElement('ms-chat-turn');
const modelMarkdown = new MockElement('ms-cmark-node');
modelMarkdown.appendChild(new MockText('Untranslated model reply body must stay untouched'));
protectedChat.appendChild(modelMarkdown);
const docsArticle = new MockElement('article');
docsArticle.appendChild(new MockText('Long developer documentation paragraph in English'));

body.appendChild(uiBtn);
body.appendChild(ignoredProper);
body.appendChild(piiNode);
body.appendChild(urlNode);
body.appendChild(modelIdNode);
body.appendChild(protectedChat);
body.appendChild(docsArticle);

api.enableAudit({ openPanel: false, scanNow: true });
const missing = api.getMissing();
const missingTexts = new Set(missing.map((m) => m.text));

check(missingTexts.has('Brand new untracked button'), '漏翻采集未收录未翻译 UI 文本节点');
check(missingTexts.has('Brand new untracked control'), '漏翻采集未收录未翻译 aria-label 属性');
check(!missingTexts.has('Google'), '专有名词忽略表失效');
check(!missingTexts.has('user.name@example.com'), '邮箱脱敏过滤失效');
check(!missingTexts.has('https://example.com/private/path'), 'URL 过滤失效');
check(!missingTexts.has('gemini-4-neon'), '模型 ID 过滤失效');
check(!missingTexts.has('Untranslated model reply body must stay untouched'), '对话正文保护失效');
check(!missingTexts.has('Long developer documentation paragraph in English'), '/docs 文章正文过滤失效');

const parsedReport = JSON.parse(api.exportJSON());
checkEqual(parsedReport.version, scriptVersion, '导出 JSON 报告版本号不匹配');
check(parsedReport.count >= 2, '导出 JSON 报告条目数不足');
const templateStr = api.exportTemplate();
check(templateStr.includes('"Brand new untracked button": "",'), '导出词典模板格式异常');

api.clearMissing();
checkEqual(api.getMissing().length, 0, 'clearMissing 未清空列表');
api.disableAudit();

// 验证悬浮提示与弹层同步零延迟翻译（不等待 32ms 防抖）
const overlayContainer = new MockElement('div');
overlayContainer.className = 'cdk-overlay-container';
const tooltipEl = new MockElement('mat-tooltip-component');
tooltipEl.appendChild(new MockText('Even more reasoning depth for complex tasks'));
overlayContainer.appendChild(tooltipEl);
body.appendChild(overlayContainer);
env.triggerBodyMutation([{ type: 'childList', target: overlayContainer, addedNodes: [tooltipEl] }]);
checkEqual(tooltipEl.textContent, '面向复杂任务提供更深层次的推理能力', '悬浮提示与弹层未走同步即时翻译路径');

// ---------------------------------------------------------------------------
// 6. 上游更新解析器单元测试
// ---------------------------------------------------------------------------
const sampleChangelogMd = `
# Release notes

## December 16, 2026 {#12-16-2026}

*   **Gemini Live 1 (\`gemini-live-1\`) generally available (GA)**: Released [Gemini Live 1](/docs/models/gemini-live-1) on both Free and Paid tiers.
*   **Gemini Live Duplex 1**: Full-duplex audio and video streaming.

## December 15, 2026 {#12-15-2026}

*   **Gemini Decision 2**: Released alongside Decision 1.
`;

const parsedSections = parseChangelogMarkdown(sampleChangelogMd);
checkEqual(parsedSections.length, 2, '上游 Changelog Markdown 解析分组数错误');
checkEqual(parsedSections[0].date, '2026-12-16', '上游 Changelog 首条日期转换错误');
checkEqual(parsedSections[0].anchor, '12-16-2026', '上游 Changelog 锚点提取错误');
checkEqual(parsedSections[0].items.length, 2, '上游 Changelog 条目提取数错误');

const filtered = filterNewSections(parsedSections, '2026-12-15');
checkEqual(filtered.length, 1, '按基线日期筛选新更新失败');
const issuePayload = buildIssuePayload(filtered, '2026-12-15');
check(issuePayload.hasUpdates && issuePayload.issueBody.includes('aistudio-upstream-latest: 2026-12-16'), 'Issue 载荷缺少去重标记');

const stats = api.getStats();
console.log('=== AIstudio-zh 校验全部通过 ===');
console.log(`版本: v${scriptVersion} | 词典唯一词条: ${seenKeys.size} (字面量: ${totalLiteralEntries}, 长文本: ${longFormPairs.length}) | 动态正则: ${stats.regexCount} | 断言通过: ${assertionCount}`);
