// 【情绪】在想：此刻心里压着的那件事，一句话。给网页「在想」用（沉渊 12-08，12-09 改）。
// 12-09：先用我自己写的。顺序：
//   1) emotion.lastThought：回传里的 thought，6 小时内有效
//   2) emotion.lastCauseWhy：回传里的 feel_why，3 小时内有效
//   3) 都没有，才拿最高的驱力和它的来由拼一句（原来的做法）
// 记忆原文、念头原文只在开了私密文字时给。
import { DIMENSIONS, DRIVE_KEYS, DRIVE_SHORT } from './dimensions.js';
import { driveCause, noDecimal } from './drive-causes.js';
import { shownEmotion } from './emotion.js';

const ANGER = new Set(['生气', '不平']);
const GRIEVE = new Set(['委屈', '心疼', '自责', '失落', '舍不得']);
const THOUGHT_TTL = 6 * 3600000;
const WHY_TTL = 3 * 3600000;
const num = (v) => Number(v) || 0;
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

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
function fresh(at, ttl, now) {
  const t = Date.parse(at || '');
  return Number.isFinite(t) && now.getTime() - t < ttl;
}

export function thinkingOf(state = {}, now = new Date(), opts = {}) {
  const open = Boolean(opts.includePrivateText);
  const e = state.emotion || {};
  let word = null;
  try { word = shownEmotion(state, now); } catch (err) { word = null; }
  const shownWord = word || e.label || null;

  // 1) 我自己写的那句想法
  const mine = clean(e.lastThought);
  if (mine && fresh(e.lastThoughtAt, THOUGHT_TTL, now)) {
    return { text: noDecimal(mine).slice(0, 120), word: shownWord, drive: null, source: 'thought', at: e.lastThoughtAt };
  }
  // 2) 我填 feel 时写的原因
  const why = clean(e.lastCauseWhy);
  if (why && fresh(e.lastCauseAt, WHY_TTL, now)) {
    return { text: noDecimal(why).slice(0, 120), word: shownWord, drive: null, source: 'feel_why', at: e.lastCauseAt };
  }

  // 3) 兜底：驱力和来由
  let key = null; let head = '';
  if (word && ANGER.has(word)) { key = topDrive(state, ['anger']); head = '在气'; }
  else if (word && GRIEVE.has(word)) { key = topDrive(state, ['grieve']); head = word; }
  else if (word === '吃醋') { key = topDrive(state, ['favored']); head = '吃醋'; }
  else if (word === '想念') { key = topDrive(state, ['possess']); head = '在想她'; }
  if (!key) key = topDrive(state);
  if (!head && key) head = nameOf(key);
  if (!head) return { text: null, word: shownWord, drive: null, source: null };
  const cause = key ? causeOf(state, key, now, open) : '';
  let text = cause ? head + '：' + cause : head;
  if (open) { const t = thoughtOf(state, key); if (t) text += '，脑子里绕着「' + t + '」'; }
  return { text: noDecimal(text).slice(0, 120), word: shownWord, drive: key, source: 'drive' };
}
