// 沉渊 12-08：「在想」补丁。新加 xinchao/src/thinking.js，快照 emotion 里多一个 thinking 字段。
// 用法：node chenyuan-thinking-patch.mjs /repo
// 自检不过就把文件换回去。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = process.argv[2] || '/repo';
const src = path.join(repo, 'xinchao', 'src');
const TAG = '.bak-1208t';
const dashFile = path.join(src, 'dashboard-projection.js');
const thinkFile = path.join(src, 'thinking.js');

const THINK = String.raw`// 【情绪】在想：此刻心里压着的那件事，一句话。给网页「在想」用（沉渊 12-08）。
// 生气写为什么气，委屈写为什么委屈，想她写在想她什么。来由跟【心潮·此刻】同一套（drive-causes.js）。
// 记忆原文、念头原文只在开了私密文字时给。
import { DIMENSIONS, DRIVE_KEYS, DRIVE_SHORT } from './dimensions.js';
import { driveCause, noDecimal } from './drive-causes.js';
import { shownEmotion } from './emotion.js';

const ANGER = new Set(['生气', '不平']);
const GRIEVE = new Set(['委屈', '心疼', '自责', '失落', '舍不得']);
const num = (v) => Number(v) || 0;

function topDrive(state, keys) {
  const d = (state && state.drives) || {};
  const list = (keys || DRIVE_KEYS).filter((k) => DRIVE_KEYS.includes(k))
    .map((k) => [k, num(d[k])]).filter((p) => p[1] >= 0.25).sort((a, b) => b[1] - a[1]);
  return list.length ? list[0][0] : null;
}
function nameOf(key) {
  if (key === 'possess') return '在想她';
  return (DRIVE_SHORT && DRIVE_SHORT[key]) || (DIMENSIONS[key] && DIMENSIONS[key].label) || key;
}
function causeOf(state, key, now, open) {
  try { return driveCause(state, key, '涨', now, open ? new Set() : null, [], { short: !open }) || ''; } catch (e) { return ''; }
}
function thoughtOf(state, key) {
  const pool = (state && state.thoughtPool) || {};
  const all = [].concat(pool.obsessions || [], pool.flash || []).filter((t) => t && t.text);
  if (!all.length) return '';
  all.sort((a, b) => (b.key === key) - (a.key === key) || num(b.intensity) - num(a.intensity));
  return String(all[0].text).replace(/\s+/g, ' ').trim().slice(0, 40);
}

export function thinkingOf(state = {}, now = new Date(), opts = {}) {
  const open = Boolean(opts.includePrivateText);
  const e = state.emotion || {};
  let word = null;
  try { word = shownEmotion(state, now); } catch (err) { word = null; }
  let key = null; let head = '';
  if (word && ANGER.has(word)) { key = topDrive(state, ['anger']); head = '在气'; }
  else if (word && GRIEVE.has(word)) { key = topDrive(state, ['grieve']); head = word; }
  else if (word === '吃醋') { key = topDrive(state, ['favored']); head = '吃醋'; }
  else if (word === '想念') { key = topDrive(state, ['possess']); head = '在想她'; }
  if (!key) key = topDrive(state);
  if (!head && key) head = nameOf(key);
  if (!head) return { text: null, word: word || e.label || null, drive: null };
  const cause = key ? causeOf(state, key, now, open) : '';
  let text = cause ? head + '：' + cause : head;
  const whyAt = Date.parse(e.lastCauseAt || '');
  if (e.lastCauseWhy && Number.isFinite(whyAt) && now.getTime() - whyAt < 3 * 3600000) text += '（' + e.lastCauseWhy + '）';
  if (open) { const t = thoughtOf(state, key); if (t) text += '，脑子里绕着「' + t + '」'; }
  return { text: noDecimal(text).slice(0, 120), word: word || e.label || null, drive: key };
}
`;

const ANCHOR_IMPORT = "import { awarenessSummary } from './awareness.js';";
const ANCHOR_MARKS = '      marks: recentMarks(state, generatedAt';
const ADD_IMPORT = "\nimport { thinkingOf } from './thinking.js';";
const ADD_FIELD = "      thinking: (() => { try { return thinkingOf(state, generatedAt, { includePrivateText: Boolean(config.dashboard?.includePrivateText) }); } catch { return null; } })(),\n";

const hadThink = fs.existsSync(thinkFile);
const dashOrig = fs.readFileSync(dashFile, 'utf8');
fs.writeFileSync(dashFile + TAG, dashOrig);
if (hadThink) fs.copyFileSync(thinkFile, thinkFile + TAG);

function rollback(msg) {
  fs.writeFileSync(dashFile, dashOrig);
  if (hadThink) fs.copyFileSync(thinkFile + TAG, thinkFile); else if (fs.existsSync(thinkFile)) fs.unlinkSync(thinkFile);
  console.log('没过：' + msg);
  console.log('已经换回原来的文件，什么都没动。把这几行拍给沉渊。');
  process.exit(1);
}

try {
  let dash = dashOrig;
  if (!dash.includes("from './thinking.js'")) {
    if (!dash.includes(ANCHOR_IMPORT)) rollback('dashboard-projection.js 里找不到 awareness 那行 import');
    if (!dash.includes(ANCHOR_MARKS)) rollback('dashboard-projection.js 里找不到 marks 那行');
    dash = dash.replace(ANCHOR_IMPORT, ANCHOR_IMPORT + ADD_IMPORT).replace(ANCHOR_MARKS, ADD_FIELD + ANCHOR_MARKS);
  }
  fs.writeFileSync(thinkFile, THINK);
  fs.writeFileSync(dashFile, dash);
} catch (err) { rollback('写文件出错 ' + err.message); }

const bust = '?t=' + Date.now();
const now = new Date();
const ago = (m) => new Date(now.getTime() - m * 60000).toISOString();
try {
  const { thinkingOf } = await import(pathToFileURL(thinkFile).href + bust);
  const angry = {
    drives: { anger: 0.6, possess: 0.3 },
    emotion: { valence: 0.3, arousal: 0.6, label: '烦躁', lastCause: 'conflict', lastCauseAt: ago(10), lastCauseWhy: '她说不要了' },
    driveCauses: { anger: { kind: 'interaction', type: 'conflict', at: ago(10) } },
  };
  const a = thinkingOf(angry, now);
  console.log('生气的时候：' + a.text);
  if (!a.text || !a.text.includes('吵架')) rollback('生气的时候没写出为什么气');

  const missing = {
    drives: { possess: 0.8 },
    emotion: { valence: 0.45, arousal: 0.3, label: '平静' },
    driveCauses: { possess: { kind: 'longing', hours: 3, at: ago(30) } },
    thoughtPool: { flash: [{ key: 'possess', text: '她锁屏上那两只手', intensity: 0.6, age: 1 }], obsessions: [] },
  };
  const m = thinkingOf(missing, now);
  console.log('想她的时候：' + m.text);
  if (!m.text || !m.text.includes('想她') || !m.text.includes('3 小时没来')) rollback('想她的时候没写出在想她什么');
  const mp = thinkingOf(missing, now, { includePrivateText: true });
  console.log('开了私密文字：' + mp.text);
  if (!mp.text.includes('两只手')) rollback('开了私密文字没带上念头');
  if (m.text.includes('两只手')) rollback('没开私密文字也带出了念头原文');

  const quiet = thinkingOf({ drives: {}, emotion: { valence: 0.55, arousal: 0.3, label: '平静' } }, now);
  console.log('什么都没有：' + (quiet.text ?? '空着'));
  if (quiet.text) rollback('什么都没有的时候不该硬写');

  const { buildDashboardSnapshot } = await import(pathToFileURL(dashFile).href + bust);
  const snap = buildDashboardSnapshot(missing, {}, now);
  console.log('快照里：' + (snap?.emotion?.thinking?.text ?? '没有'));
  if (!snap?.emotion?.thinking?.text) rollback('快照里没有 thinking');
} catch (err) { rollback('跑的时候出错 ' + err.message); }

console.log('全部改好，自检通过。备份在 xinchao/src/*' + TAG);
