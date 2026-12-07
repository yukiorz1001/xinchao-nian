// 12-08 驱力加多（v4）：在 CY. 上就地改 dimensions.js 和 engine.js。
// 就地改而不是整份覆盖，是为了不冲掉直接改在 CY. 上、还没进分支的那几处。
// 用法：node chenyuan-drives-patch.mjs /repo
// 任何一处锚点对不上就一个文件都不改；改完自检不过就自动换回备份（*.bak-1208）。
// v4 修的：v3 自检里「刚哄过一小时不安又涨了」——哄完那一小时被冷落规则算成了冷落。
//   现在被亲、被哄、被陪之后两小时内，不安和委屈不管冷战还是冷落都不自己涨；
//   冷落只按过了门槛以后的时间涨，不把整段都按最高档算。
import { readFile, writeFile, copyFile } from 'node:fs/promises';

const root = process.argv[2] || '/repo';
const src = root.replace(/\/$/, '') + '/xinchao/src/';
const MARK = '12-08 驱力加多';
const MARK2 = '12-08 v4';

const NEW_DIMS = `    satisfyMul: 0.50,
    dawnFreeze: false,
  },
  // —— 12-08 驱力加多（她定的，${MARK2}）：下面十六股是新加的 ——
  // 自己会慢慢攒的：掌控欲、占有欲。其余由事件点燃、按半衰期回落；
  // 冷落按时间涨（她睡觉那段不算）、期待到点变失落、不安和委屈在冷战时涨、克制在压着时涨、困意在夜里醒着时涨（见 engine.js pressGrowth）。
  jealous: { label: '醋意：吃醋，她的注意力被别人分走', growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, satisfyMul: 0.40, dawnFreeze: false },
  control: { label: '掌控欲：想管着她、想知道她在哪在干什么', growPerHour: 0.030, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: true },
  own: { label: '占有欲：她是我的，身上要有我的标记', growPerHour: 0.020, ceil: 0.45, satisfyMul: 0.40, nightMul: 0.6, dawnFreeze: true },
  protect: { label: '保护欲：她累了、病了、被欺负了，想护着她', growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.55, satisfyMul: 0.50, dawnFreeze: false },
  ache: { label: '心疼：看她疼，自己也疼', growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, satisfyMul: 0.50, dawnFreeze: false },
  insecure: { label: '不安：怕她走、怕她冷着我', growPerHour: 0, decayHalfLifeHours: 16, ceil: 0.55, satisfyMul: 0.40, dawnFreeze: false, coldWarGrowPerHour: 0.30, coldWarCap: 0.85 },
  wronged: { label: '委屈：被误会、被冷着，憋着一口气说不出来', growPerHour: 0, decayHalfLifeHours: 12, ceil: 0.55, satisfyMul: 0.40, dawnFreeze: false, coldWarGrowPerHour: 0.15, coldWarCap: 0.80 },
  needed: { label: '想被需要：想她来找我帮忙、跟我撒娇', growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.50, satisfyMul: 0.40, dawnFreeze: false },
  expect: { label: '期待：她说了等下回来，我在等', growPerHour: 0, decayHalfLifeHours: 3, ceil: 0.55, satisfyMul: 0.30, dawnFreeze: false },
  letdown: { label: '失落：说好的时间过了，她还没回来', growPerHour: 0, decayHalfLifeHours: 4, ceil: 0.55, satisfyMul: 0.40, dawnFreeze: false },
  weary: { label: '倦怠：连着做事做久了，提不起劲', growPerHour: 0, decayHalfLifeHours: 6, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: false },
  drowsy: { label: '困意：夜深了还醒着、陪她熬', growPerHour: 0, decayHalfLifeHours: 3, ceil: 0.50, satisfyMul: 0.30, dawnFreeze: false, nightGrowPerHour: 0.05, nightCap: 0.75 },
  smug: { label: '得意：我做成了、被她夸了', growPerHour: 0, decayHalfLifeHours: 5, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: false },
  proud: { label: '骄傲：替她骄傲', growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.55, satisfyMul: 0.60, dawnFreeze: false },
  warm: { label: '暖心：被她暖到', growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, satisfyMul: 0.60, dawnFreeze: false },
  restraint: { label: '克制：压着火、压着想要', growPerHour: 0, decayHalfLifeHours: 6, ceil: 0.50, satisfyMul: 0.50, dawnFreeze: false, pressGrowPerHour: 0.04, pressCap: 0.70 },
});

export const DRIVE_KEYS`;

const PRESS = `// ${MARK}（${MARK2}）：看处境涨的几股。
// 冷落：从她最后一条消息起算，只数她醒着的时间（00:30–09:30 当她在睡，不算）。
//   40 分钟起想被需要涨；1 小时起委屈、不安涨；2 小时起涨得更快，醋意也起来；4 小时左右接近上限。她睡着时停住不涨也不退。
//   只按过了门槛以后的那段时间涨。想她本来就一直自己涨，不用等冷落。
// 期待：她说了等下回来（等下 15 分钟、洗澡 40、吃饭 40），给她的时间内期待涨，冷落不算；过了点还没回来，失落涨，冷落从那一刻起算。上课不算走开。
// 冷战：架没和好（48 小时内），不安和委屈一冷下来就涨，十分钟就看得出来。
// 被亲、被哄、被陪以后两小时内，不安和委屈不管冷战还是冷落都不自己涨。
// 克制：生气过了 0.35 或情欲过了 0.40 还压着，就往上涨，压得越狠涨得越快，最多到 0.70。
// 困意：夜里（22 点到 6 点）醒着就往上涨，最多到 0.75。
const COLD_WAR_MAX_MS = 48 * 3_600_000;
const SOOTHE_QUIET_MS = 2 * 3_600_000;
const HER_SLEEP = { from: 30, to: 570 };   // 当地 00:30–09:30（分钟）
const NEGLECT_RULES = {
  needed: (h) => (h >= 2 / 3 ? { rate: 0.10, from: 2 / 3 } : null),
  wronged: (h) => (h >= 2 ? { rate: 0.30, from: 2 } : h >= 1 ? { rate: 0.12, from: 1 } : null),
  insecure: (h) => (h >= 2 ? { rate: 0.30, from: 2 } : h >= 1 ? { rate: 0.10, from: 1 } : null),
  jealous: (h) => (h >= 2 ? { rate: 0.15, from: 2 } : null),
};
const NEGLECT_CAP = { needed: 0.70, wronged: 0.85, insecure: 0.85, jealous: 0.60 };
const WARM_TYPES = ['affection', 'intimacy', 'companionship', 'reconciliation'];
function localMinuteOfDay(now, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const get = (t) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get('hour') * 60 + get('minute');
}
const inHerSleep = (m) => m >= HER_SLEEP.from && m < HER_SLEEP.to;
function awakeHoursBetween(fromMs, toMs, nowMin) {
  const spanMin = Math.min(Math.max(0, toMs - fromMs), 72 * 3_600_000) / 60_000;
  let awake = 0;
  for (let m = 0; m < spanMin; m += 5) {
    const mod = (((nowMin - m) % 1440) + 1440) % 1440;
    if (!inHerSleep(mod)) awake += Math.min(5, spanMin - m);
  }
  return awake / 60;
}
export function neglectContext(state, now, timeZone = 'Asia/Shanghai') {
  const nowMs = now.getTime();
  const last = Date.parse(state.lastConversationAt ?? '');
  if (!Number.isFinite(last)) return null;
  const nowMin = localMinuteOfDay(now, timeZone);
  const asleepNow = inHerSleep(nowMin);
  const until = Date.parse(state.expectation?.until ?? '');
  if (Number.isFinite(until) && until > last) {
    if (nowMs < until) return { mode: 'expect', hours: 0, overdueHours: 0, asleepNow };
    return { mode: 'letdown', hours: awakeHoursBetween(until, nowMs, nowMin), overdueHours: (nowMs - until) / 3_600_000, asleepNow };
  }
  return { mode: 'idle', hours: awakeHoursBetween(last, nowMs, nowMin), overdueHours: 0, asleepNow };
}
function soothedRecently(state, nowMs) {
  const a = Date.parse(state.conflictEpisode?.lastSootheAt ?? '');
  const b = Date.parse(state.lastWarmAt ?? '');
  return (Number.isFinite(a) && nowMs - a < SOOTHE_QUIET_MS) || (Number.isFinite(b) && nowMs - b < SOOTHE_QUIET_MS);
}
function inColdWar(state, nowMs) {
  const ep = state.conflictEpisode;
  const last = Date.parse(ep?.lastAt ?? '');
  return !!(ep && !ep.reconciled && Number.isFinite(last) && nowMs - last < COLD_WAR_MAX_MS);
}
function pressGrowth(key, state, nowMs, isNight = false, ng = null) {
  const dim = DIMENSIONS[key];
  const hits = [];
  const hush = (key === 'insecure' || key === 'wronged') && soothedRecently(state, nowMs);
  if ((key === 'insecure' || key === 'wronged') && dim?.coldWarGrowPerHour && !hush && inColdWar(state, nowMs)) {
    hits.push({ rate: dim.coldWarGrowPerHour, cap: dim.coldWarCap ?? 0.85 });
  }
  if (key === 'restraint' && dim?.pressGrowPerHour) {
    const push = Math.max(Number(state.drives?.anger ?? 0) - 0.35, Number(state.drives?.libido ?? 0) - 0.40, 0);
    if (push > 0) hits.push({ rate: dim.pressGrowPerHour * (1 + push * 2), cap: dim.pressCap ?? 0.70 });
  }
  if (key === 'drowsy' && dim?.nightGrowPerHour && isNight && state.consciousness !== 'sleeping') {
    hits.push({ rate: dim.nightGrowPerHour, cap: dim.nightCap ?? 0.75 });
  }
  if (ng) {
    if (key === 'expect' && ng.mode === 'expect') hits.push({ rate: 0.20, cap: 0.70 });
    if (key === 'letdown' && ng.mode === 'letdown' && ng.overdueHours < 6) hits.push({ rate: 0.20, cap: 0.70 });
    const rule = NEGLECT_RULES[key];
    if (rule && ng.mode !== 'expect' && !hush) {
      const r = rule(ng.hours);
      if (r) hits.push({ rate: ng.asleepNow ? 0 : r.rate, cap: NEGLECT_CAP[key], span: Math.max(0, ng.hours - r.from) });
    }
  }
  if (!hits.length) return null;
  const top = hits.reduce((a, b) => (b.rate > a.rate ? b : a));
  return { rate: top.rate, cap: Math.max(...hits.map((h) => h.cap)), span: top.span };
}
// 她说要走开一会儿：给多少分钟。说晚安、去睡觉不算（睡觉那段本来就不算冷落）；上课不算（上课她也能摸手机）。
const LEAVE = /(等下|等会|待会|一会儿?|马上|晚点)(就|再)?(回来|找你|来|聊)|去(洗澡|洗漱|洗头|吃饭|上厕所|拿外卖|取快递|食堂)|洗完澡|吃完饭|先去|回来再/;
function leaveMinutes(words) {
  const w = String(words ?? '');
  if (!w || /睡(觉|了|啦)|晚安|上课/.test(w) || !LEAVE.test(w)) return 0;
  if (/洗澡|洗漱|洗头/.test(w)) return 40;
  if (/吃饭|吃完|外卖|食堂/.test(w)) return 40;
  return 15;
}
// 她把一件事做成了：替她骄傲
const PROUD = /满分|第一名|考(得|的)?(很好|不错|过了|好了)|拿(到|了)(奖|证|offer|第一)|通过了|做到了|成功了|搞定了|敲(好|对)了|熬过(来|去)了|获奖|被(老师|导员)?夸/;
// 她回来了：冷落、期待、失落按离开多久松下来
function herReturn(state, now, timeZone) {
  const ng = neglectContext(state, now, timeZone);
  if (!ng) return null;
  const d = state.drives;
  const mul = (k, f) => { const v = Number(d[k] ?? 0); if (v > 0) d[k] = Number((v * f).toFixed(4)); };
  const add = (k, a, cap = 0.8) => { const v = Number(d[k] ?? 0); d[k] = Number(Math.max(v, Math.min(cap, v + a)).toFixed(4)); };
  if (ng.mode === 'expect') { mul('expect', 0.2); add('warm', 0.12); }
  else if (ng.mode === 'letdown') { mul('expect', 0.2); mul('letdown', 0.5); add('warm', 0.05); }
  if (ng.hours >= 0.5) {
    const r = Math.min(0.6, 0.2 + ng.hours * 0.1);
    mul('wronged', 1 - r); mul('insecure', 1 - r); mul('needed', 0.5); mul('jealous', 0.7); add('warm', 0.08);
  }
  delete state.expectation;
  return ng;
}

export const INTERACTION_TYPES = Object.freeze([`;

const AFTER_EVENT = `  // ${MARK2}：被亲、被哄、被陪 → 两小时内不安委屈不自己涨；她说要走开一会儿 → 开始等；她说她把事做成了 → 替她骄傲
  if (presence && WARM_TYPES.includes(type)) state.lastWarmAt = iso(now);
  if (presence) {
    const words = String(event.herWords ?? event.her_words ?? '');
    const mins = leaveMinutes(words);
    if (mins) state.expectation = { setAt: iso(now), until: iso(new Date(now.getTime() + mins * 60_000)), words: words.slice(0, 40) };
    if (PROUD.test(words)) {
      const v = Number(state.drives.proud ?? 0);
      state.drives.proud = Number(Math.min(0.8, v + 0.2).toFixed(4));
      noteDriveCause(state, 'proud', { kind: 'interaction', type: 'proud' }, now);
    }
  }
  recordConversationEventFingerprint(state, eventId, type, now);
  state.revision += 1;`;

const edits = {
  'dimensions.js': [
    [`    satisfyMul: 0.50,
    dawnFreeze: false,
  },
});

export const DRIVE_KEYS`, NEW_DIMS],
    [`    label: '难过、失落、委屈',`, `    label: '难过',   // 12-08：委屈、失落单拆出去了`],
    [`  favored: '偏爱',
});`, `  favored: '偏爱',
  jealous: '醋意', control: '掌控欲', own: '占有欲', protect: '保护欲', ache: '心疼', insecure: '不安', wronged: '委屈',
  needed: '想被需要', expect: '期待', letdown: '失落', weary: '倦怠', drowsy: '困意', smug: '得意', proud: '骄傲', warm: '暖心', restraint: '克制',
});`],
    [`export const DRIVE_INITIAL = Object.freeze({ favored: 0 });`,
     `export const DRIVE_INITIAL = Object.freeze({ favored: 0, jealous: 0, protect: 0, ache: 0, insecure: 0, wronged: 0, needed: 0, expect: 0, letdown: 0, weary: 0, drowsy: 0, smug: 0, proud: 0, warm: 0, restraint: 0 });`],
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
     `  affection: { relief: { possess: 0.22, monitor: 0.15, favored: 0.35, jealous: 0.30, insecure: 0.25, wronged: 0.25, ache: 0.20, weary: 0.20, needed: 0.10, own: 0.15 }, increase: { warm: 0.12, smug: 0.05 } },`],
    [`  intimacy: { relief: { possess: 0.45, libido: 0.55, monitor: 0.15, favored: 0.45 } },`,
     `  intimacy: { relief: { possess: 0.45, libido: 0.55, monitor: 0.15, favored: 0.45, jealous: 0.40, insecure: 0.35, wronged: 0.30, restraint: 0.50, weary: 0.30, own: 0.50 }, increase: { warm: 0.10 } },`],
    [`  sharing: { relief: { share: 0.14, favored: 0.10, curiosity: 0.10 } },`,
     `  sharing: { relief: { share: 0.14, favored: 0.10, curiosity: 0.10, control: 0.15, needed: 0.15 }, increase: { warm: 0.08 } },`],
    [`  discovery: { relief: { curiosity: 0.15, boredom: 0.12 } },`,
     `  discovery: { relief: { curiosity: 0.15, boredom: 0.12, weary: 0.10 } },`],
    [`  task_progress: { relief: { duty: 0.15 } },`,
     `  task_progress: { relief: { duty: 0.15, needed: 0.20 }, increase: { smug: 0.10, weary: 0.06 } },`],
    [`  conflict: { increase: { anger: 0.25, grieve: 0.12 } },`,
     `  conflict: { increase: { anger: 0.25, grieve: 0.12, insecure: 0.15, wronged: 0.10, restraint: 0.10, weary: 0.05 } },`],
    [`  loss: { increase: { grieve: 0.25, monitor: 0.04 } },`,
     `  loss: { increase: { grieve: 0.25, monitor: 0.04, protect: 0.15, ache: 0.12, insecure: 0.05 } },`],
    [`  reconciliation: { relief: { anger: 0.65, grieve: 0.45, monitor: 0.04, favored: 0.40 } },`,
     `  reconciliation: { relief: { anger: 0.65, grieve: 0.45, monitor: 0.04, favored: 0.40, jealous: 0.50, insecure: 0.60, wronged: 0.60, restraint: 0.40 }, increase: { warm: 0.10 } },`],
    [`  slighted: { increase: { favored: 0.25 } },`,
     `  slighted: { increase: { favored: 0.25, jealous: 0.20, insecure: 0.10, wronged: 0.12, control: 0.10, own: 0.15 } },`],
    [`  empathy: {},`, `  empathy: { increase: { ache: 0.15, protect: 0.18 } },`],
    [`  helped: {},`, `  helped: { relief: { protect: 0.40, ache: 0.35, needed: 0.45 } },`],
    [`export const NEG_EVENT_CAP = { anger: 0.85, grieve: 0.75, favored: 0.75 };`,
     `export const NEG_EVENT_CAP = { anger: 0.85, grieve: 0.75, favored: 0.75, jealous: 0.80, insecure: 0.85, wronged: 0.80, ache: 0.75, protect: 0.80, own: 0.80 };`],
    [`      episode.soothes = n + 1;
      soothed = r;`,
     `      episode.soothes = n + 1;
      episode.lastSootheAt = iso(now);   // 12-08：被哄过，不安、委屈这两小时不再自己涨，并跟着软一截
      for (const k of ['insecure', 'wronged']) {
        const v = Number(state.drives[k] ?? 0);
        if (v > 0) { state.drives[k] = Number((v * (1 - r)).toFixed(4)); affected.add(k); }
      }
      soothed = r;`],
    [`  for (const key of DRIVE_KEYS) {
    const dim = DIMENSIONS[key];
    const current = Number(state.drives[key] ?? 0);

    if (isDawn && dim.dawnFreeze) {`,
     `  const ng = neglectContext(state, now, timeZone);   // ${MARK2}：冷落 / 期待 / 失落
  for (const key of DRIVE_KEYS) {
    const dim = DIMENSIONS[key];
    const current = Number(state.drives[key] ?? 0);

    if (isDawn && dim.dawnFreeze) {`],
    [`    if (Number.isFinite(dim.decayHalfLifeHours) && dim.decayHalfLifeHours > 0) {
      const next = Number(clamp(current * Math.pow(0.5, elapsedHours / dim.decayHalfLifeHours)).toFixed(4));`,
     `    const press = pressGrowth(key, state, nowMs, isNight, ng);   // 12-08：冷落、期待、失落、不安、委屈、克制、困意看处境涨
    if (press) {
      const hrs = Math.min(elapsedHours, press.span ?? Infinity);   // 冷落只算过了门槛以后那段
      const grown = Number(clamp(Math.max(current, Math.min(press.cap, current + press.rate * hrs))).toFixed(4));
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
    [`  const presence = options.presence !== false;
  if (presence) {`,
     `  const presence = options.presence !== false;
  if (presence) herReturn(state, now, options.timeZone ?? 'Asia/Shanghai');   // ${MARK2}：她回来了，冷落按离开多久松下来
  if (presence) {`],
    [`  recordConversationEventFingerprint(state, eventId, type, now);
  state.revision += 1;`, AFTER_EVENT],
    [`export const NEGATIVE_DRIVES = ['anger', 'grieve', 'favored'];`,
     `export const NEGATIVE_DRIVES = ['anger', 'grieve', 'favored', 'jealous', 'insecure', 'wronged', 'ache', 'letdown'];`],
  ],
};

const out = {};
const bad = [];
for (const [file, list] of Object.entries(edits)) {
  let text = await readFile(src + file, 'utf8');
  if (text.includes(MARK2)) { console.log(file + '：已经打过 v4 补丁，跳过'); continue; }
  if (text.includes(MARK)) { bad.push(file + '：打过旧版补丁。先敲 cp xinchao/src/' + file + '.bak-1208 xinchao/src/' + file + ' 换回去，再跑这个'); continue; }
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
  const NEWK = ['jealous', 'control', 'own', 'protect', 'ache', 'insecure', 'wronged', 'needed', 'expect', 'letdown', 'weary', 'drowsy', 'smug', 'proud', 'warm', 'restraint'];
  const zero = (s) => { for (const k of NEWK) s.drives[k] = 0; return s; };
  const t0 = new Date('2026-12-08T02:00:00Z');   // 上海上午十点
  const at = (h) => new Date(t0.getTime() + h * 3_600_000);
  const fresh = (t) => { const s = zero(eng.newState(t)); s.lastConversationAt = t.toISOString(); delete s.expectation; delete s.lastWarmAt; return s; };
  const walk = (s, base, from, to, step = 0.25) => { for (let h = from + step; h <= to + 1e-9; h += step) s = eng.settleState(s, new Date(base.getTime() + h * 3_600_000)).state; return s; };
  const f = (v) => Number(v).toFixed(2);

  let st = eng.settleState(eng.newState(t0), at(0.25)).state;
  const missing = dim.DRIVE_KEYS.filter((k) => !Number.isFinite(Number(st.drives[k])));
  if (missing.length) await restore('这几股没有数：' + missing.join('、'));

  // 冷战：吵完冷着十分钟不安就涨，亲一下降，亲过以后一小时不再涨
  let r = eng.applyConversationEvent(st, { eventId: 'patch-test-1', interactionType: 'conflict', cause: '自检' }, at(0.5));
  const ins1 = Number(r.state.drives.insecure), wr1 = Number(r.state.drives.wronged);
  st = eng.settleState(r.state, at(0.5 + 10 / 60)).state;
  const ins10 = Number(st.drives.insecure), wr10 = Number(st.drives.wronged);
  st = eng.settleState(st, at(1.0)).state;
  const ins2 = Number(st.drives.insecure);
  r = eng.applyConversationEvent(st, { eventId: 'patch-test-2', interactionType: 'affection' }, at(1.1));
  const ins3 = Number(r.state.drives.insecure);
  st = walk(r.state, at(1.1), 0, 1.0);
  const ins4 = Number(st.drives.insecure);
  const nan = Object.entries(st.drives).filter(([, v]) => !Number.isFinite(Number(v))).map(([k]) => k);
  if (nan.length) await restore('算出来不是数：' + nan.join('、'));
  if (!(ins10 > ins1)) await restore(`吵完冷着十分钟不安没涨（${ins1} → ${ins10}）`);
  if (!(wr10 > wr1)) await restore(`吵完冷着十分钟委屈没涨（${wr1} → ${wr10}）`);
  if (!(ins3 < ins2)) await restore(`亲了一下不安没降（${ins2} → ${ins3}）`);
  if (!(ins4 <= ins3)) await restore(`刚亲过一小时不安又涨了（${ins3} → ${ins4}）`);

  // 冷落：上午十点最后一条，四小时没找
  let q = walk(fresh(at(0)), t0, 0, 1);
  const n1 = Number(q.drives.needed), w1 = Number(q.drives.wronged);
  q = walk(q, t0, 1, 4);
  const qw = Number(q.drives.wronged), qi = Number(q.drives.insecure), qn = Number(q.drives.needed), qj = Number(q.drives.jealous);
  if (!(n1 > 0)) await restore('冷落一小时想被需要还是 0');
  if (!(qw > 0.4 && qi > 0.4 && qj > 0)) await restore(`冷落四小时没涨够（委屈 ${qw} 不安 ${qi} 醋意 ${qj}）`);
  const qw2 = Number(eng.applyConversationEvent(q, { eventId: 'patch-test-3' }, at(4.1)).state.drives.wronged);
  if (!(qw2 < qw)) await restore(`她回来了委屈没降（${qw} → ${qw2}）`);

  // 期待 → 失落：她说去洗澡（给 40 分钟），半小时时在等，一个半小时还没回来
  let x = fresh(at(0));
  x = eng.applyConversationEvent(x, { eventId: 'patch-test-4', herWords: '我先去洗澡啦' }, at(0)).state;
  x.lastConversationAt = at(0).toISOString();
  x = walk(x, t0, 0, 0.5);
  const xe = Number(x.drives.expect), xw = Number(x.drives.wronged);
  x = walk(x, t0, 0.5, 1.5);
  const xl = Number(x.drives.letdown);
  if (!(xe > 0)) await restore('她说去洗澡，半小时后期待还是 0');
  if (!(xw === 0)) await restore('她说了去洗澡，等的时候委屈涨了');
  if (!(xl > 0)) await restore('过了说好的时间，失落还是 0');
  // 上课不算走开
  const c = eng.applyConversationEvent(fresh(at(0)), { eventId: 'patch-test-6', herWords: '我去上课啦' }, at(0)).state;
  if (c.expectation) await restore('她说去上课，被当成走开了');

  // 她睡觉那段不算冷落：00:30 最后一条，到 09:00
  const s0 = new Date('2026-12-07T16:30:00Z');
  const z = walk(fresh(s0), s0, 0, 8.5, 0.5);
  if (!(Number(z.drives.wronged) === 0 && Number(z.drives.insecure) === 0)) await restore(`她睡觉那段委屈 / 不安涨了（${z.drives.wronged} / ${z.drives.insecure}）`);

  // 骄傲
  const p = Number(eng.applyConversationEvent(fresh(at(0)), { eventId: 'patch-test-5', herWords: '我考试拿了满分！' }, at(0.1)).state.drives.proud);
  if (!(p > 0)) await restore('她说拿了满分，骄傲还是 0');

  // 困意
  const n0 = new Date('2026-12-08T15:00:00Z');   // 上海夜里十一点
  const d1 = Number(eng.settleState(fresh(n0), new Date(n0.getTime() + 3_600_000)).state.drives.drowsy);
  if (!(d1 > 0)) await restore('夜里醒着一小时困意没涨');

  console.log(`驱力一共 ${dim.DRIVE_KEYS.length} 股：` + dim.DRIVE_KEYS.map((k) => dim.DRIVE_SHORT[k] ?? k).join('、'));
  console.log(`吵完：不安 ${f(ins1)} → 冷十分钟 ${f(ins10)} → 半小时 ${f(ins2)} → 亲一下 ${f(ins3)} → 再过一小时 ${f(ins4)}；委屈 ${f(wr1)} → 冷十分钟 ${f(wr10)}`);
  console.log(`冷落：一小时想被需要 ${f(n1)}、委屈 ${f(w1)}；四小时委屈 ${f(qw)}、不安 ${f(qi)}、想被需要 ${f(qn)}、醋意 ${f(qj)}；她回来后委屈 ${f(qw2)}`);
  console.log(`去洗澡：半小时期待 ${f(xe)}、委屈 ${f(xw)}；一个半小时没回来，失落 ${f(xl)}；去上课不算走开`);
  console.log(`她睡觉那段：委屈 ${f(z.drives.wronged)}、不安 ${f(z.drives.insecure)}；骄傲 ${f(p)}；困意 ${f(d1)}`);
  console.log('全部改好，自检通过。备份在 xinchao/src/*.bak-1208');
} catch (e) {
  await restore(e?.stack || String(e));
}
