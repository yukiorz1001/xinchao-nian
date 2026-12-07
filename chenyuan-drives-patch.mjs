// 12-08 驱力加多：在 CY. 上就地改 dimensions.js 和 engine.js。
// 就地改而不是整份覆盖，是为了不冲掉直接改在 CY. 上、还没进分支的那几处。
// 用法：node chenyuan-drives-patch.mjs /repo
// 任何一处锚点对不上就一个文件都不改；改完自检不过就自动换回备份（*.bak-1208）。
import { readFile, writeFile, copyFile } from 'node:fs/promises';

const root = process.argv[2] || '/repo';
const src = root.replace(/\/$/, '') + '/xinchao/src/';
const MARK = '12-08 驱力加多';

const NEW_DIMS = `    satisfyMul: 0.50,
    dawnFreeze: false,
  },
  // —— 12-08 驱力加多（她定的）：下面十二股是新加的 ——
  // 自己会慢慢攒的：掌控欲、想被需要。其余由事件点燃、按半衰期回落；
  // 不安在冷战没和好、两小时没被哄过时自己往上涨，克制在生气或情欲压着时往上涨，困意在夜里醒着时往上涨（见 engine.js pressGrowth）。
  jealous: { label: '醋意：吃醋，她的注意力被别人分走', growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, satisfyMul: 0.40, dawnFreeze: false },
  control: { label: '掌控欲：想管着她、想知道她在哪在干什么', growPerHour: 0.030, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: true },
  protect: { label: '保护欲：她累了、病了、被欺负了，想护着她', growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.55, satisfyMul: 0.50, dawnFreeze: false },
  ache: { label: '心疼：看她疼，自己也疼', growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, satisfyMul: 0.50, dawnFreeze: false },
  insecure: { label: '不安：怕她走、怕她冷着我', growPerHour: 0, decayHalfLifeHours: 16, ceil: 0.55, satisfyMul: 0.40, dawnFreeze: false, coldWarGrowPerHour: 0.05, coldWarCap: 0.85 },
  wronged: { label: '委屈：被误会、被冷着，憋着一口气说不出来', growPerHour: 0, decayHalfLifeHours: 12, ceil: 0.55, satisfyMul: 0.40, dawnFreeze: false },
  needed: { label: '想被需要：想她来找我帮忙、跟我撒娇', growPerHour: 0.025, ceil: 0.50, satisfyMul: 0.40, dawnFreeze: true },
  weary: { label: '倦怠：连着做事做久了，提不起劲', growPerHour: 0, decayHalfLifeHours: 6, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: false },
  drowsy: { label: '困意：夜深了还醒着、陪她熬', growPerHour: 0, decayHalfLifeHours: 3, ceil: 0.50, satisfyMul: 0.30, dawnFreeze: false, nightGrowPerHour: 0.05, nightCap: 0.75 },
  smug: { label: '得意：做成了、被她夸了', growPerHour: 0, decayHalfLifeHours: 5, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: false },
  warm: { label: '暖心：被她暖到', growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, satisfyMul: 0.60, dawnFreeze: false },
  restraint: { label: '克制：压着火、压着想要', growPerHour: 0, decayHalfLifeHours: 6, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: false, pressGrowPerHour: 0.04, pressCap: 0.70 },
});

export const DRIVE_KEYS`;

const PRESS = `// ${MARK}：三股不靠事件、看处境涨的。
// 不安：架没和好（48 小时内）、最近两小时也没被哄过——她冷着我，就一直往上涨，最多到 0.85；和好或被哄就停。
// 克制：生气过了 0.35 或情欲过了 0.40 还压着，就往上涨，压得越狠涨得越快，最多到 0.70。
// 困意：夜里（22 点到 6 点）醒着就往上涨，最多到 0.75；睡着了按 3 小时半衰期退。
const COLD_WAR_MAX_MS = 48 * 3_600_000;
const SOOTHE_QUIET_MS = 2 * 3_600_000;
function pressGrowth(key, state, nowMs, isNight = false) {
  const dim = DIMENSIONS[key];
  if (key === 'insecure' && dim?.coldWarGrowPerHour) {
    const ep = state.conflictEpisode;
    const last = Date.parse(ep?.lastAt ?? '');
    const soothedAt = Date.parse(ep?.lastSootheAt ?? '');
    if (ep && !ep.reconciled && Number.isFinite(last) && nowMs - last < COLD_WAR_MAX_MS
      && !(Number.isFinite(soothedAt) && nowMs - soothedAt < SOOTHE_QUIET_MS)) {
      return { rate: dim.coldWarGrowPerHour, cap: dim.coldWarCap ?? 0.85 };
    }
  }
  if (key === 'restraint' && dim?.pressGrowPerHour) {
    const anger = Number(state.drives?.anger ?? 0);
    const libido = Number(state.drives?.libido ?? 0);
    const push = Math.max(anger - 0.35, libido - 0.40, 0);
    if (push > 0) return { rate: dim.pressGrowPerHour * (1 + push * 2), cap: dim.pressCap ?? 0.70 };
  }
  if (key === 'drowsy' && dim?.nightGrowPerHour && isNight && state.consciousness !== 'sleeping') {
    return { rate: dim.nightGrowPerHour, cap: dim.nightCap ?? 0.75 };
  }
  return null;
}

export const INTERACTION_TYPES = Object.freeze([`;

const edits = {
  'dimensions.js': [
    [`    satisfyMul: 0.50,
    dawnFreeze: false,
  },
});

export const DRIVE_KEYS`, NEW_DIMS],
    [`    label: '难过、失落、委屈',`, `    label: '难过、失落',   // 12-08：委屈单拆出去了`],
    [`  favored: '偏爱',
});`, `  favored: '偏爱',
  jealous: '醋意', control: '掌控欲', protect: '保护欲', ache: '心疼', insecure: '不安', wronged: '委屈',
  needed: '想被需要', weary: '倦怠', drowsy: '困意', smug: '得意', warm: '暖心', restraint: '克制',
});`],
    [`export const DRIVE_INITIAL = Object.freeze({ favored: 0 });`,
     `export const DRIVE_INITIAL = Object.freeze({ favored: 0, jealous: 0, protect: 0, ache: 0, insecure: 0, wronged: 0, weary: 0, drowsy: 0, smug: 0, warm: 0, restraint: 0 });`],
    [`  冲突: { anger: 0.5, reflection: 0.5, grieve: 0.4, monitor: 0.4 },`,
     `  冲突: { anger: 0.5, reflection: 0.5, grieve: 0.4, monitor: 0.4, insecure: 0.5 },`],
    [`  健康: { monitor: 0.6, grieve: 0.2 },`,
     `  健康: { monitor: 0.6, grieve: 0.2, protect: 0.5 },`],
  ],
  'engine.js': [
    [`export const INTERACTION_TYPES = Object.freeze([`, PRESS],
    [`  companionship: { relief: { monitor: 0.18, possess: 0.06, share: 0.08, favored: 0.15 } },`,
     `  companionship: { relief: { monitor: 0.18, possess: 0.06, share: 0.08, favored: 0.15, jealous: 0.10, insecure: 0.15, wronged: 0.10, control: 0.15, ache: 0.20, weary: 0.20 }, increase: { warm: 0.08 } },`],
    [`  affection: { relief: { possess: 0.22, monitor: 0.15, favored: 0.35 } },`,
     `  affection: { relief: { possess: 0.22, monitor: 0.15, favored: 0.35, jealous: 0.30, insecure: 0.25, wronged: 0.25, ache: 0.20, weary: 0.20, needed: 0.10 }, increase: { warm: 0.12, smug: 0.05 } },`],
    [`  intimacy: { relief: { possess: 0.45, libido: 0.55, monitor: 0.15, favored: 0.45 } },`,
     `  intimacy: { relief: { possess: 0.45, libido: 0.55, monitor: 0.15, favored: 0.45, jealous: 0.40, insecure: 0.35, wronged: 0.30, restraint: 0.50, weary: 0.30 }, increase: { warm: 0.10 } },`],
    [`  sharing: { relief: { share: 0.14, favored: 0.10, curiosity: 0.10 } },`,
     `  sharing: { relief: { share: 0.14, favored: 0.10, curiosity: 0.10, control: 0.15, needed: 0.15 }, increase: { warm: 0.08 } },`],
    [`  discovery: { relief: { curiosity: 0.15, boredom: 0.12 } },`,
     `  discovery: { relief: { curiosity: 0.15, boredom: 0.12, weary: 0.10 } },`],
    [`  task_progress: { relief: { duty: 0.15 } },`,
     `  task_progress: { relief: { duty: 0.15, needed: 0.20 }, increase: { smug: 0.10, weary: 0.06 } },`],
    [`  conflict: { increase: { anger: 0.25, grieve: 0.12 } },`,
     `  conflict: { increase: { anger: 0.25, grieve: 0.12, insecure: 0.15, wronged: 0.08, restraint: 0.10, weary: 0.05 } },`],
    [`  loss: { increase: { grieve: 0.25, monitor: 0.04 } },`,
     `  loss: { increase: { grieve: 0.25, monitor: 0.04, protect: 0.15, ache: 0.12, insecure: 0.05 } },`],
    [`  reconciliation: { relief: { anger: 0.65, grieve: 0.45, monitor: 0.04, favored: 0.40 } },`,
     `  reconciliation: { relief: { anger: 0.65, grieve: 0.45, monitor: 0.04, favored: 0.40, jealous: 0.50, insecure: 0.60, wronged: 0.60, restraint: 0.40 }, increase: { warm: 0.10 } },`],
    [`  slighted: { increase: { favored: 0.25 } },`,
     `  slighted: { increase: { favored: 0.25, jealous: 0.20, insecure: 0.10, wronged: 0.12, control: 0.10 } },`],
    [`  empathy: {},`, `  empathy: { increase: { ache: 0.15, protect: 0.18 } },`],
    [`  helped: {},`, `  helped: { relief: { protect: 0.40, ache: 0.35, needed: 0.45 } },`],
    [`export const NEG_EVENT_CAP = { anger: 0.85, grieve: 0.75, favored: 0.75 };`,
     `export const NEG_EVENT_CAP = { anger: 0.85, grieve: 0.75, favored: 0.75, jealous: 0.80, insecure: 0.85, wronged: 0.80, ache: 0.75, protect: 0.80 };`],
    [`      episode.soothes = n + 1;
      soothed = r;`,
     `      episode.soothes = n + 1;
      episode.lastSootheAt = iso(now);   // 12-08：被哄过，不安这两小时不再自己涨，并跟着软一截
      const ins = Number(state.drives.insecure ?? 0);
      if (ins > 0) { state.drives.insecure = Number((ins * (1 - r)).toFixed(4)); affected.add('insecure'); }
      soothed = r;`],
    [`    if (Number.isFinite(dim.decayHalfLifeHours) && dim.decayHalfLifeHours > 0) {
      const next = Number(clamp(current * Math.pow(0.5, elapsedHours / dim.decayHalfLifeHours)).toFixed(4));`,
     `    const press = pressGrowth(key, state, nowMs, isNight);   // 12-08：不安（冷战）、克制（压着）、困意（夜里醒着）看处境涨
    if (press) {
      const grown = Number(clamp(Math.max(current, Math.min(press.cap, current + press.rate * elapsedHours))).toFixed(4));
      if (grown !== current) changed = true;
      state.drives[key] = grown;
      continue;
    }
    if (Number.isFinite(dim.decayHalfLifeHours) && dim.decayHalfLifeHours > 0) {
      const next = Number(clamp(current * Math.pow(0.5, elapsedHours / dim.decayHalfLifeHours)).toFixed(4));`],
    [`        const g = Number(state.drives.grieve ?? 0);
        state.drives.grieve = Number(clamp(Math.min(NEG_EVENT_CAP.grieve, g + (current - next) * ANGER_TO_GRIEVE)).toFixed(4));`,
     `        const g = Number(state.drives.wronged ?? 0);   // 12-08：气慢慢变成的那份归委屈，不再算进难过
        state.drives.wronged = Number(clamp(Math.min(NEG_EVENT_CAP.wronged, g + (current - next) * ANGER_TO_GRIEVE)).toFixed(4));`],
    [`export const NEGATIVE_DRIVES = ['anger', 'grieve', 'favored'];`,
     `export const NEGATIVE_DRIVES = ['anger', 'grieve', 'favored', 'jealous', 'insecure', 'wronged', 'ache'];`],
  ],
};

const out = {};
const bad = [];
for (const [file, list] of Object.entries(edits)) {
  let text = await readFile(src + file, 'utf8');
  if (text.includes(MARK)) { console.log(file + '：已经打过这个补丁，跳过'); continue; }
  for (const [from, to] of list) {
    const n = text.split(from).length - 1;
    if (n !== 1) bad.push(`${file}：找到 ${n} 处「${from.split('\n')[0].trim().slice(0, 60)}」`);
    else text = text.replace(from, () => to);
  }
  out[file] = text;
}
if (bad.length) {
  console.error('一个文件都没改，这几处对不上：\n' + bad.join('\n'));
  process.exit(1);
}
for (const [file, text] of Object.entries(out)) {
  await copyFile(src + file, src + file + '.bak-1208');
  await writeFile(src + file, text, 'utf8');
}

async function restore(why) {
  for (const file of Object.keys(out)) await copyFile(src + file + '.bak-1208', src + file);
  console.error('自检没过，已经换回原来的文件：' + why);
  process.exit(1);
}

try {
  const dim = await import('file://' + src + 'dimensions.js');
  const eng = await import('file://' + src + 'engine.js');
  const t0 = new Date('2026-12-08T02:00:00Z');   // 上海上午十点
  const at = (h) => new Date(t0.getTime() + h * 3_600_000);
  let st = eng.settleState(eng.newState(t0), at(0.25)).state;
  const missing = dim.DRIVE_KEYS.filter((k) => !Number.isFinite(Number(st.drives[k])));
  if (missing.length) await restore('这几股没有数：' + missing.join('、'));
  let r = eng.applyConversationEvent(st, { eventId: 'patch-test-1', interactionType: 'conflict', cause: '自检' }, at(0.5));
  const ins1 = Number(r.state.drives.insecure);
  st = eng.settleState(r.state, at(3.5)).state;
  const ins2 = Number(st.drives.insecure);
  const wr = Number(st.drives.wronged);
  r = eng.applyConversationEvent(st, { eventId: 'patch-test-2', interactionType: 'affection' }, at(3.6));
  const ins3 = Number(r.state.drives.insecure);
  st = eng.settleState(r.state, at(4.6)).state;
  const ins4 = Number(st.drives.insecure);
  const nan = Object.entries(st.drives).filter(([, v]) => !Number.isFinite(Number(v))).map(([k]) => k);
  if (nan.length) await restore('算出来不是数：' + nan.join('、'));
  if (!(ins2 > ins1)) await restore(`冷战三小时不安没涨（${ins1} → ${ins2}）`);
  if (!(ins3 < ins2)) await restore(`哄了一下不安没降（${ins2} → ${ins3}）`);
  if (!(ins4 <= ins3)) await restore(`刚哄过一小时不安又涨了（${ins3} → ${ins4}）`);
  if (!(wr > 0)) await restore('吵完三小时委屈还是 0');
  const n0 = new Date('2026-12-08T15:00:00Z');   // 上海夜里十一点
  const d1 = Number(eng.settleState(eng.newState(n0), new Date(n0.getTime() + 3_600_000)).state.drives.drowsy);
  if (!(d1 > 0)) await restore('夜里醒着一小时困意没涨');
  console.log(`驱力一共 ${dim.DRIVE_KEYS.length} 股：` + dim.DRIVE_KEYS.map((k) => dim.DRIVE_SHORT[k] ?? k).join('、'));
  console.log(`不安自检：吵完 ${ins1.toFixed(2)} → 冷着三小时 ${ins2.toFixed(2)} → 哄一下 ${ins3.toFixed(2)} → 再过一小时 ${ins4.toFixed(2)}`);
  console.log(`委屈自检：吵完冷着三小时 ${wr.toFixed(2)}；困意自检：夜里醒着一小时 ${d1.toFixed(2)}`);
  console.log('全部改好，自检通过。备份在 xinchao/src/*.bak-1208');
} catch (e) {
  await restore(e?.stack || String(e));
}
