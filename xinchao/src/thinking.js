// 【情绪】在想：此刻心里压着的那件事，一句话。给网页「在想」用（沉渊 12-08）。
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
