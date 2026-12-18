#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CHANGELOG_MD_URL = 'https://aistudio.google.com/docs/changelog.md';
export const CHANGELOG_WEB_URL = 'https://aistudio.google.com/docs/changelog';

const MONTHS = {
    jan: '01', january: '01',
    feb: '02', february: '02',
    mar: '03', march: '03',
    apr: '04', april: '04',
    may: '05',
    jun: '06', june: '06',
    jul: '07', july: '07',
    aug: '08', august: '08',
    sep: '09', sept: '09', september: '09',
    oct: '10', october: '10',
    nov: '11', november: '11',
    dec: '12', december: '12'
};

function stripMarkdownLinks(text) {
    return text
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
        .replace(/`([^`]+)`/g, '`$1`')
        .replace(/\s+/g, ' ')
        .trim();
}

function parseBulletItems(bodyLines) {
    const bullets = [];
    let current = null;

    for (const line of bodyLines) {
        if (/^(?:\*|-)\s+/.test(line)) {
            if (current !== null) bullets.push(current);
            current = line.replace(/^(?:\*|-)\s+/, '').trim();
        } else if (current !== null) {
            const trimmed = line.trim();
            if (trimmed === '') {
                current += '\n';
            } else {
                current += (current.endsWith('\n') ? '' : ' ') + trimmed;
            }
        }
    }
    if (current !== null) bullets.push(current);

    return bullets
        .map((raw) => {
            const cleanBlock = raw.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
            let title = '';
            let rest = cleanBlock;

            const boldMatch = cleanBlock.match(/^\*\*(.+?)\*\*[:：]?\s*(.*)$/);
            if (boldMatch) {
                title = stripMarkdownLinks(boldMatch[1]).replace(/[:：]$/, '').trim();
                rest = boldMatch[2] || '';
            } else {
                const firstSentence = cleanBlock.split(/(?<=[.!?])\s+/)[0];
                title = stripMarkdownLinks(firstSentence).slice(0, 80);
                rest = cleanBlock.slice(firstSentence.length).trim();
            }

            let summary = stripMarkdownLinks(rest);
            if (summary.length > 260) {
                summary = `${summary.slice(0, 257).trim()}...`;
            }

            return { title, summary, raw: cleanBlock };
        })
        .filter((item) => item.title.length > 0);
}

export function parseChangelogMarkdown(markdown) {
    const lines = String(markdown || '').split(/\r?\n/);
    const headingRe = /^##\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),\s+(\d{4})(?:\s+\{#([^}]+)\})?\s*$/i;

    const rawSections = [];
    let active = null;

    for (const line of lines) {
        const match = line.match(headingRe);
        if (match) {
            if (active) rawSections.push(active);
            const monthNum = MONTHS[match[1].toLowerCase()];
            const dayNum = String(parseInt(match[2], 10)).padStart(2, '0');
            const year = match[3];
            active = {
                date: `${year}-${monthNum}-${dayNum}`,
                heading: `${match[1]} ${parseInt(match[2], 10)}, ${year}`,
                anchor: match[4] || `${monthNum}-${dayNum}-${year}`,
                lines: []
            };
            continue;
        }
        if (active) {
            // Stop parsing a section if another top/second-level heading appears
            if (/^#\s+/.test(line)) {
                rawSections.push(active);
                active = null;
                continue;
            }
            active.lines.push(line);
        }
    }
    if (active) rawSections.push(active);

    return rawSections.map((section) => ({
        date: section.date,
        heading: section.heading,
        anchor: section.anchor,
        items: parseBulletItems(section.lines)
    }));
}

export function getBaselineDateFromChangelog(changelogPath) {
    const content = fs.readFileSync(changelogPath, 'utf8');
    const match = content.match(/^##\s+\d+\.\d+\.\d+\s+-\s+(\d{4}-\d{2}-\d{2})/m);
    if (!match) {
        throw new Error(`无法从 ${changelogPath} 解析顶部版本日期（期望格式：## X.Y.Z - YYYY-MM-DD）`);
    }
    return match[1];
}

export function filterNewSections(sections, sinceDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sinceDate)) {
        throw new Error(`无效的基线日期格式: ${sinceDate}（期望 YYYY-MM-DD）`);
    }
    return sections.filter((section) => section.date > sinceDate);
}

export function computeFingerprint(newSections) {
    const canonical = newSections
        .map((s) => `${s.date}:${s.items.map((i) => i.title).join('|')}`)
        .join('\n');
    return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex').slice(0, 8);
}

export function buildIssuePayload(newSections, baselineDate, webUrl = CHANGELOG_WEB_URL) {
    if (!newSections.length) {
        return {
            hasUpdates: false,
            baselineDate,
            latestUpstreamDate: null,
            fingerprint: null,
            marker: null,
            newSectionsCount: 0,
            issueTitle: null,
            issueBody: null
        };
    }

    const latestDate = newSections[0].date;
    const fingerprint = computeFingerprint(newSections);
    const marker = `<!-- aistudio-upstream-latest: ${latestDate} | hash: ${fingerprint} -->`;

    const issueTitle = newSections.length === 1
        ? `[上游更新] Google AI Studio / Gemini API 更新日志有新内容（${latestDate}）`
        : `[上游更新] Google AI Studio / Gemini API 更新日志新增 ${newSections.length} 个日期变更（最新 ${latestDate}）`;

    const bodySections = newSections.map((section) => {
        const sectionUrl = section.anchor ? `${webUrl}#${section.anchor}` : webUrl;
        const itemLines = section.items.length
            ? section.items.map((item) => item.summary
                ? `- **${item.title}**：${item.summary}`
                : `- **${item.title}**`)
            : ['- （该日期分组下未解析到列表条目，请点击链接查看原文）'];
        return [
            `### ${section.date} · [${section.heading}](${sectionUrl})`,
            ...itemLines
        ].join('\n');
    });

    const issueBody = [
        marker,
        '',
        `每周定时巡检检测到官方 [Google AI Studio / Gemini API Release Notes](${webUrl}) 在当前脚本基线日期 \`${baselineDate}\` 之后发布了新内容（最新 \`${latestDate}\`，共 ${newSections.length} 个更新日期）。`,
        '',
        ...bodySections,
        '',
        '---',
        '',
        '### 建议跟进步骤',
        '- [ ] 在已登录 Chrome 窗口核查对应新增功能/模型界面，或按 `Alt + Shift + L` 打开脚本内置漏翻采集工具导出新增英文文案',
        '- [ ] 更新 `google-ai-studio-zh.user.js` 词典/正则与 `@version`，同步在 `CHANGELOG.md` 顶部记录新版本',
        '- [ ] 推送至 `main` 分支，等待 CI 校验与自动 Release 完成',
        '',
        `> 数据来源：[${CHANGELOG_MD_URL}](${CHANGELOG_MD_URL})`
    ].join('\n');

    return {
        hasUpdates: true,
        baselineDate,
        latestUpstreamDate: latestDate,
        fingerprint,
        marker,
        newSectionsCount: newSections.length,
        issueTitle,
        issueBody
    };
}

function parseCliArgs(argv) {
    const opts = {
        dryRun: false,
        since: null,
        inputFile: null,
        outputJson: null
    };

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (arg === '--dry-run') {
            opts.dryRun = true;
        } else if (arg === '--since' && argv[i + 1]) {
            opts.since = argv[++i];
        } else if (arg.startsWith('--since=')) {
            opts.since = arg.slice('--since='.length);
        } else if (arg === '--input-file' && argv[i + 1]) {
            opts.inputFile = argv[++i];
        } else if (arg.startsWith('--input-file=')) {
            opts.inputFile = arg.slice('--input-file='.length);
        } else if (arg === '--output-json' && argv[i + 1]) {
            opts.outputJson = argv[++i];
        } else if (arg.startsWith('--output-json=')) {
            opts.outputJson = arg.slice('--output-json='.length);
        } else {
            throw new Error(`未知参数: ${arg}`);
        }
    }

    return opts;
}

async function fetchOfficialChangelogMarkdown() {
    const res = await fetch(CHANGELOG_MD_URL, {
        headers: {
            'User-Agent': 'AIstudio-zh-upstream-monitor/1.0',
            'Accept': 'text/markdown, text/plain;q=0.9, */*;q=0.8'
        },
        signal: AbortSignal.timeout(20000)
    });

    if (!res.ok) {
        throw new Error(`抓取官方更新日志失败: HTTP ${res.status} ${res.statusText}`);
    }
    return res.text();
}

async function main() {
    const opts = parseCliArgs(process.argv.slice(2));
    const scriptDir = path.dirname(fileURLToPath(import.meta.url));
    const repoRoot = path.resolve(scriptDir, '..');
    const changelogPath = path.join(repoRoot, 'CHANGELOG.md');

    const baselineDate = opts.since || getBaselineDateFromChangelog(changelogPath);
    const markdown = opts.inputFile
        ? fs.readFileSync(path.resolve(opts.inputFile), 'utf8')
        : await fetchOfficialChangelogMarkdown();

    const sections = parseChangelogMarkdown(markdown);
    if (!sections.length) {
        throw new Error('未能从官方更新日志中解析出任何日期标题，请检查页面格式是否变更');
    }

    const newSections = filterNewSections(sections, baselineDate);
    const result = buildIssuePayload(newSections, baselineDate);

    if (opts.outputJson) {
        const outPath = path.resolve(opts.outputJson);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, JSON.stringify(result, null, 2), 'utf8');
    }

    console.log(`基线日期: ${baselineDate}`);
    console.log(`上游最新日期: ${sections[0].date}（共解析 ${sections.length} 个日期分组）`);
    console.log(`发现新增分组数: ${result.newSectionsCount}`);

    if (result.hasUpdates) {
        console.log(`指纹: ${result.fingerprint}`);
        console.log(`Issue 标题: ${result.issueTitle}`);
        if (opts.dryRun) {
            console.log('\n--- Issue 正文预览 ---\n');
            console.log(result.issueBody);
        }
    } else {
        console.log('暂无晚于当前基线的上游更新。');
    }
}

const isEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
    main().catch((err) => {
        console.error(`[ERROR] ${err.message}`);
        process.exitCode = 1;
    });
}
