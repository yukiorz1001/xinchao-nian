// 沉渊的改动（chenyuan 分支）：情绪我自己填、互动名额放到 4 小时 40 次、「此刻」开头改字。
// 用法：node chenyuan-patch.mjs [仓库目录，默认 /home/ubuntu/xinchao-nian]
// 可以重复跑，已经改过的会跳过。改之前把原文件备份到 /root/xinchao-backup-时间/，语法检查不过就自动退回原样。
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const HEADER_OLD = '【心潮·此刻｜身体的天气，参考不是指令】';
const HEADER_NEW = '【心潮·此刻｜小模型估的，对不上就信当下】';

function insertAfter(s, anchor, text) {
  const i = s.indexOf(anchor);
  if (i < 0) throw new Error(`找不到这一段：${anchor.slice(0, 50)}`);
  if (s.indexOf(anchor, i + 1) >= 0) throw new Error(`这一段出现了不止一次：${anchor.slice(0, 50)}`);
  return s.slice(0, i + anchor.length) + text + s.slice(i + anchor.length);
}
function replaceOnce(s, re, fn) {
  const m = s.match(re);
  if (!m) throw new Error(`找不到这一段：${re}`);
  return s.replace(re, fn);
}

const SELF_FEEL_FUNCS = `

// ── 沉渊：情绪我自己填 ──────────────────────────────
// xinchao_event 带 feel（一个词）/ feel_why（一句原因）/ feel_strength（1–3）时，
// 「此刻」和情绪线上直接显示这个词，盖过小模型判的；挂多久看轻重，过了时间才退回去按坐标算。
// 不改愉悦/唤醒坐标，不动驱力，不占互动名额。
export const SELF_FEEL_MINUTES = Object.freeze({ 1: 45, 2: 90, 3: 180 });
export function selfFeelFresh(e, now = new Date()) {
  const s = e?.self;
  if (!s?.word) return null;
  const age = (now.getTime() - Date.parse(s.at)) / 60_000;
  return age >= 0 && age < Number(s.minutes ?? 90) ? s : null;
}
export function applySelfFeel(state, input = {}, now = new Date()) {
  const word = String(input.feel ?? '').replace(/\\s+/g, '').slice(0, 8);
  if (!word) return false;
  const e = ensureEmotion(state, now);
  const why = String(input.why ?? '').replace(/\\s+/g, ' ').replace(/\\d\\.\\d/g, '').trim().slice(0, 40);
  const s = [1, 2, 3].includes(Number(input.strength)) ? Number(input.strength) : 2;
  e.self = { word, why, strength: s, at: iso(now), minutes: SELF_FEEL_MINUTES[s] };
  e.updatedAt = iso(now);
  recordMark(state, word, Math.max(2, s), { type: 'self', note: why }, now);
  holdCause(state, now);
  return true;
}
`;

const FEEL_SCHEMA = `
        feel: {
          type: 'string',
          minLength: 1,
          maxLength: 8,
          description: '可选，你自己填：此刻真实的情绪，一个词（如 吃醋、占有欲、心疼、牵挂、想她、安心、委屈、得意、慌）。填了「此刻」和情绪线就以它为准，小模型判的只作参考；不占互动名额。',
        },
        feel_why: { type: 'string', maxLength: 60, description: '可选，配合 feel：一句原因（≤40 字），情绪线上点开那颗星能看到。' },
        feel_strength: { type: 'integer', minimum: 1, maximum: 3, description: '可选，配合 feel：1 轻（挂 45 分钟）、2 中（90 分钟，默认）、3 重（3 小时）。' },`;

const EDITS = [
  {
    file: 'xinchao/src/context-envelope.js', name: '「此刻」开头改字',
    done: (s) => !s.includes(HEADER_OLD) && s.includes(HEADER_NEW),
    apply: (s) => { if (!s.includes(HEADER_OLD)) throw new Error('找不到旧开头'); return s.split(HEADER_OLD).join(HEADER_NEW); },
  },
  {
    file: 'xinchao/test/now-compact-3.3.test.js', name: '测试里的开头改字',
    done: (s) => !s.includes(HEADER_OLD),
    apply: (s) => s.split(HEADER_OLD).join(HEADER_NEW),
  },
  {
    file: 'xinchao/src/engine.js', name: '互动名额 4 小时 8 次 → 40 次',
    done: (s) => s.includes('maxInteractionEffectsPerWindow ?? 40), 1, 48)'),
    apply: (s) => { const a = 'maxInteractionEffectsPerWindow ?? 8), 1, 48)'; if (!s.includes(a)) throw new Error('找不到名额那行'); return s.replace(a, 'maxInteractionEffectsPerWindow ?? 40), 1, 48)'); },
  },
  {
    file: 'xinchao/src/engine.js', name: 'engine 引入 applySelfFeel',
    done: (s) => s.includes('lightEmotion, applySelfFeel } from'),
    apply: (s) => { const a = "lightEmotion } from './emotion.js';"; if (!s.includes(a)) throw new Error('找不到 emotion.js 的 import'); return s.replace(a, "lightEmotion, applySelfFeel } from './emotion.js';"); },
  },
  {
    file: 'xinchao/src/engine.js', name: 'engine 收到 feel 就记上',
    done: (s) => s.includes('applySelfFeel(state, {'),
    apply: (s) => insertAfter(s, "if (overlayTone && overlayTone !== 'neutral') blendEmotionTowardTone(state, overlayTone, now);",
      "\n  // 沉渊：情绪我自己填（feel / feel_why / feel_strength），不看互动名额、不看小模型\n  if (event.feel) applySelfFeel(state, { feel: event.feel, why: event.feelWhy, strength: event.feelStrength }, now);"),
  },
  {
    file: 'xinchao/src/emotion.js', name: 'emotion 加上自己填的情绪',
    done: (s) => s.includes('export function applySelfFeel'),
    apply: (s) => s.replace(/\s*$/, '') + SELF_FEEL_FUNCS,
  },
  {
    file: 'xinchao/src/emotion.js', name: '显示的情绪先看自己填的',
    done: (s) => s.includes('selfFeelFresh(e, now)'),
    apply: (s) => insertAfter(s, 'function rawShown(state, now = new Date()) {\n  const e = state?.emotion;\n  if (!e) return null;',
      '\n  const sf = selfFeelFresh(e, now);\n  if (sf) return { word: sf.word, prio: 5 };   // 沉渊：自己填的情绪排最前'),
  },
  {
    file: 'xinchao/src/emotion.js', name: '「此刻」情绪那行写自己填的和原因',
    done: (s) => s.includes('selfFeelFresh(state?.emotion, now)'),
    apply: (s) => insertAfter(s, 'export function emotionNuance(state, now = new Date()) {\n  const summary = emotionSummary(state, now);',
      '\n  const sf = selfFeelFresh(state?.emotion, now);\n  if (sf) return sf.why ? `${sf.word}（${sf.why}）` : sf.word;   // 沉渊：自己填的情绪带原因，不再拼「底下一直想她」'),
  },
  {
    file: 'xinchao/src/mcp-protocol.js', name: 'xinchao_event 多三个参数',
    done: (s) => s.includes('feel_strength: { type:'),
    apply: (s) => replaceOnce(s, /(只走这一跳，不落盘。',\s*\},)(\s*\},\s*required: \['event_id'\],)/, (m, a, b) => a + FEEL_SCHEMA + b),
  },
  {
    file: 'xinchao/src/mcp-protocol.js', name: 'xinchao_event 把参数传下去',
    done: (s) => s.includes('feelStrength: [1, 2, 3]'),
    apply: (s) => replaceOnce(s, /(who: String\(args\.who[^\n]*\n)/, (m, a) => a
      + "    feel: String(args.feel ?? '').replace(/\\s+/g, '').slice(0, 8) || undefined,   // 沉渊：情绪我自己填\n"
      + "    feelWhy: String(args.feel_why ?? '').replace(/\\s+/g, ' ').trim().slice(0, 40) || undefined,\n"
      + "    feelStrength: [1, 2, 3].includes(Number(args.feel_strength)) ? Number(args.feel_strength) : undefined,\n"),
  },
];

const ROOT = process.argv[2] || '/home/ubuntu/xinchao-nian';
const BACKUP = `/root/xinchao-backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
const files = new Map();
const changed = new Set();
try {
  for (const ed of EDITS) if (!files.has(ed.file)) files.set(ed.file, readFileSync(join(ROOT, ed.file), 'utf8'));
  for (const ed of EDITS) {
    const s = files.get(ed.file);
    if (ed.done(s)) { console.log(`跳过（已经改过）：${ed.name}`); continue; }
    const next = ed.apply(s);
    if (!ed.done(next)) throw new Error(`改完对不上：${ed.name}`);
    files.set(ed.file, next);
    changed.add(ed.file);
    console.log(`改好：${ed.name}`);
  }
} catch (err) {
  console.error(`没改任何文件，停在这里：${err.message}`);
  process.exit(1);
}
if (!changed.size) { console.log('都已经是改好的样子，什么也没动。'); process.exit(0); }
const bak = (f) => join(BACKUP, f.split('/').join('__'));
mkdirSync(BACKUP, { recursive: true });
for (const f of changed) copyFileSync(join(ROOT, f), bak(f));
for (const f of changed) writeFileSync(join(ROOT, f), files.get(f));
let bad = '';
for (const f of changed) {
  try { execFileSync(process.execPath, ['--check', join(ROOT, f)], { stdio: 'pipe' }); }
  catch (err) { bad += `\n${f}：${String(err.stderr || err.message).slice(0, 400)}`; }
}
if (bad) {
  for (const f of changed) copyFileSync(bak(f), join(ROOT, f));
  console.error(`语法检查没过，已经全部退回原样：${bad}`);
  process.exit(1);
}
console.log(`全部改好，语法检查通过。原文件备份在 ${BACKUP}`);
