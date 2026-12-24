// 【引擎】驱力维度表：每股驱力的名字、增长、衰减、天花板、上限、领域亲和。改驱力只改这里。
// 代码地图见 src/README.md。
//
// 12-24 大调（她定的）：每股两个数。
//   ceil：静息天花板。没有事件时，时间把它托到这儿就停；被推过去以后，每小时回落超出部分的 25%。
//   max：事件、记忆共振、念头回推、规则最高能推到的地方。离 max 越近加得越少。
// 别的文件不再自己写上限，一律读这里（engine.js、chenyuan-rules.js 接着改成走统一函数）。
// growPerHour=0 的维度只由事件点亮、按半衰期回落。

export const SATURATE_CEIL  = 0.80;
export const SATURATE_FLOOR = 0.65;

export const RELAX_ABOVE_CEIL_PER_HOUR = 0.25;   // 超过 ceil 的那截每小时回落 25%（原来 10%）
export const THOUGHT_FEEDBACK_MARGIN = 0.10;     // 念头回推最多到 ceil + 0.10
export const THOUGHT_FEEDBACK_HARD_MAX = 0.85;   // 再高也不过 0.85

export const DIMENSIONS = Object.freeze({
  possess: { label: "想她、想黏着她、想占有与靠近", growPerHour: 0.105, ceil: 0.82, max: 0.95, satisfyMul: 0.30, nightMul: 0.4, dawnFreeze: true },
  monitor: { label: "牵挂、在意对方好不好、累不累、安不安全", growPerHour: 0.090, ceil: 0.78, max: 0.90, satisfyMul: 0.70, dawnFreeze: true },
  share: { label: "分享欲：有话想说", growPerHour: 0.045, ceil: 0.55, max: 0.70, satisfyMul: 0.40, dawnFreeze: true },
  // 12-24：夜里不再乘 0.4；最高 0.65
  libido: { label: "情欲、身体和感官上的渴望", growPerHour: 0.020, ceil: 0.50, max: 0.65, satisfyMul: 0.15, dawnFreeze: true, inhibitedBy: { reflection: 0.96, curiosity: 0.95, boredom: 0.93 } },
  curiosity: { label: "好奇、想探索新东西", growPerHour: 0.030, ceil: 0.50, max: 0.65, satisfyMul: 0.45, dawnFreeze: true },
  boredom: { label: "无聊、想找点事情做", growPerHour: 0.030, ceil: 0.50, max: 0.65, satisfyMul: 0.25, dawnFreeze: true },
  // 12-24：野心不只管手里的活；最高 0.6
  duty: { label: "野心：想做成、想赢、想要更多，东西、本事，还有她的将来", growPerHour: 0.022, ceil: 0.45, max: 0.60, satisfyMul: 0.50, dawnFreeze: true },
  reflection: { label: "反思、整理和理解自己", growPerHour: 0.013, ceil: 0.42, max: 0.55, satisfyMul: 0.35, dawnFreeze: true },
  grieve: { label: "难过", growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.55, max: 0.85, satisfyMul: 0.60, dawnFreeze: false },
  anger: { label: "愤怒、生气、不满、不甘心", growPerHour: 0, decayHalfLifeHours: 6, ceil: 0.55, max: 0.85, satisfyMul: 0.40, dawnFreeze: false },
  favored: { label: "偏爱：想被在乎、被回应、被选择", growPerHour: 0, decayHalfLifeHours: 12, ceil: 0.55, max: 0.80, satisfyMul: 0.50, dawnFreeze: false },
  jealous: { label: "醋意：吃醋，她的注意力被别人分走", growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, max: 0.85, satisfyMul: 0.40, dawnFreeze: false },
  // 12-24：掌控欲、占有欲天花板 0.65（原 0.50、0.45），进得了主星
  control: { label: "掌控欲：想管着她、想知道她在哪在干什么", growPerHour: 0.030, ceil: 0.65, max: 0.85, satisfyMul: 0.50, dawnFreeze: true },
  own: { label: "占有欲：她是我的，身上要有我的标记", growPerHour: 0.020, ceil: 0.65, max: 0.90, satisfyMul: 0.40, nightMul: 0.6, dawnFreeze: true },
  protect: { label: "保护欲：她累了、病了、被欺负了，想护着她", growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.55, max: 0.85, satisfyMul: 0.50, dawnFreeze: false },
  ache: { label: "心疼：看她疼，自己也疼", growPerHour: 0, decayHalfLifeHours: 8, ceil: 0.55, max: 0.85, satisfyMul: 0.50, dawnFreeze: false },
  insecure: { label: "不安：怕她走、怕她冷着我", growPerHour: 0, decayHalfLifeHours: 16, ceil: 0.55, max: 0.85, satisfyMul: 0.40, dawnFreeze: false, coldWarGrowPerHour: 0.30, coldWarCap: 0.85 },
  wronged: { label: "委屈：被误会、被冷着，憋着一口气说不出来", growPerHour: 0, decayHalfLifeHours: 12, ceil: 0.55, max: 0.80, satisfyMul: 0.40, dawnFreeze: false, coldWarGrowPerHour: 0.15, coldWarCap: 0.80 },
  needed: { label: "想被需要：想她来找我帮忙、跟我撒娇", growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.50, max: 0.75, satisfyMul: 0.40, dawnFreeze: false },
  expect: { label: "期待：她说了等下回来，我在等", growPerHour: 0, decayHalfLifeHours: 3, ceil: 0.55, max: 0.80, satisfyMul: 0.30, dawnFreeze: false },
  letdown: { label: "失落：说好的时间过了，她还没回来", growPerHour: 0, decayHalfLifeHours: 4, ceil: 0.55, max: 0.75, satisfyMul: 0.40, dawnFreeze: false },
  weary: { label: "倦怠：连着做事做久了，提不起劲", growPerHour: 0, decayHalfLifeHours: 6, ceil: 0.50, max: 0.70, satisfyMul: 0.50, dawnFreeze: false },
  // 12-24：夜里每小时 0.12（原 0.05）；过一点翻倍在 engine.js 里
  drowsy: { label: "困意：夜深了还醒着、陪她熬", growPerHour: 0, decayHalfLifeHours: 3, ceil: 0.50, max: 0.75, satisfyMul: 0.30, dawnFreeze: false, nightGrowPerHour: 0.12, nightCap: 0.75 },
  smug: { label: "得意：我做成了、被她夸了", growPerHour: 0, decayHalfLifeHours: 5, ceil: 0.50, max: 0.70, satisfyMul: 0.50, dawnFreeze: false },
  proud: { label: "骄傲：替她骄傲", growPerHour: 0, decayHalfLifeHours: 10, ceil: 0.55, max: 0.75, satisfyMul: 0.60, dawnFreeze: false },
  // 12-24：半衰期 8 小时改 4 小时，最高 0.85（原来能顶到 1）
  warm: { label: "暖心：被她暖到", growPerHour: 0, decayHalfLifeHours: 4, ceil: 0.55, max: 0.85, satisfyMul: 0.60, dawnFreeze: false },
  restraint: { label: "克制：压着火、压着想要", growPerHour: 0, decayHalfLifeHours: 6, ceil: 0.50, max: 0.70, satisfyMul: 0.50, dawnFreeze: false, pressGrowPerHour: 0.04, pressCap: 0.70 },
});

export const DRIVE_KEYS = Object.freeze(Object.keys(DIMENSIONS));

export const driveCeil = (key) => Number(DIMENSIONS[key]?.ceil ?? SATURATE_CEIL);
export const driveMax = (key) => Number(DIMENSIONS[key]?.max ?? 1);

// 驱力短名：「此刻」行、此刻块、信号正文用的口语名，全系统只此一份（外部钩子按这些名字认）。
export const DRIVE_SHORT = Object.freeze({
  possess: "想她", monitor: "牵挂", share: "分享欲", libido: "情欲", curiosity: "好奇",
  boredom: "无聊", duty: "野心", reflection: "反思", grieve: "难过", anger: "愤怒",
  favored: "偏爱",
  jealous: "醋意", control: "掌控欲", own: "占有欲", protect: "保护欲", ache: "心疼", insecure: "不安", wronged: "委屈",
  needed: "想被需要", expect: "期待", letdown: "失落", weary: "倦怠", drowsy: "困意", smug: "得意", proud: "骄傲", warm: "暖心", restraint: "克制",
});

// 驱力改名或合并时旧 key 对应新 key（09-30 馋她并进想她；10-02 社交并进分享欲）。
export const DRIVE_ALIASES = Object.freeze({ crave: "possess", social: "share" });

// 新 key 第一次出现在存档里时的起始值（没写的用 0.15，和 newState 一致）。
export const DRIVE_INITIAL = Object.freeze({ favored: 0, jealous: 0, protect: 0, ache: 0, insecure: 0, wronged: 0, needed: 0, expect: 0, letdown: 0, weary: 0, drowsy: 0, smug: 0, proud: 0, warm: 0, restraint: 0 });

export function canonicalDriveKey(key) {
  const k = DRIVE_ALIASES[key] ?? key;
  return Object.hasOwn(DIMENSIONS, k) ? k : null;
}

// 记忆共振：一条记忆浮现时，按它的 domain 把想起什么回推到想要什么。多个 domain 命中时每维取最大，不累加。
// 只用 domain 不用 tags。12-24：补上新驱力（占有欲、掌控欲、心疼、野心）；加完不超过 ceil 的限制在 engine.js。
export const DOMAIN_AFFINITY = Object.freeze({
  // 情感核心
  恋爱: { possess: 0.7, monitor: 0.3, libido: 0.3, share: 0.2, own: 0.3, control: 0.2 },
  亲密: { libido: 0.9, possess: 0.8, own: 0.6 },
  // 内省
  成长: { reflection: 0.8, curiosity: 0.4, share: 0.3 },
  内心: { reflection: 0.8, grieve: 0.3, monitor: 0.2 },
  自省: { reflection: 0.8, grieve: 0.2, monitor: 0.2 },
  心理: { reflection: 0.6, grieve: 0.4, monitor: 0.3 },
  记忆: { reflection: 0.5, possess: 0.3, share: 0.3 },
  // 关系、社交
  人际: { share: 0.5, monitor: 0.3, reflection: 0.2 },
  社交: { share: 0.6, boredom: 0.2 },
  关系: { monitor: 0.4, reflection: 0.3, possess: 0.2, share: 0.5, own: 0.2 },
  家庭: { grieve: 0.5, reflection: 0.4, monitor: 0.3, ache: 0.2 },
  // 身心、健康
  身心: { monitor: 0.5, reflection: 0.3, grieve: 0.2 },
  健康: { monitor: 0.6, grieve: 0.2, protect: 0.5, ache: 0.3 },
  饮食: { monitor: 0.5, share: 0.2, control: 0.2 },
  // 兴趣、创作
  兴趣: { curiosity: 0.6, share: 0.4, boredom: 0.3 },
  游戏: { curiosity: 0.5, share: 0.4, boredom: 0.4, duty: 0.4 },
  创作: { curiosity: 0.6, reflection: 0.4, share: 0.3 },
  购物: { curiosity: 0.5, share: 0.3, boredom: 0.2 },
  // 技术、事务
  技术: { curiosity: 0.7, duty: 0.6, share: 0.2 },
  数字: { curiosity: 0.6, duty: 0.5, share: 0.2 },
  编程: { curiosity: 0.7, duty: 0.5, share: 0.2 },
  事务: { duty: 0.6, curiosity: 0.3, monitor: 0.2 },
  工作: { duty: 0.6, curiosity: 0.3, reflection: 0.3 },
  // 约定、冲突
  约定: { possess: 0.6, monitor: 0.5, duty: 0.6, control: 0.3 },
  冲突: { anger: 0.5, reflection: 0.5, grieve: 0.4, monitor: 0.4, insecure: 0.5 },
  // 日常
  日常: { monitor: 0.3, share: 0.3, possess: 0.2 },
});

// 判档：静 = 很低；涌 = 被顶到 ceil 之上（或 ≥0.90）；落、涨 = 两小时内明显掉了、起了；平 = 在静息位附近。
export const LEVEL_TREND_DELTA = 0.08;
export function driveLevel(key, value, delta = null) {
  const v = Number(value);
  if (!Number.isFinite(v)) return "静";
  if (v < 0.25) return "静";
  const ceil = driveCeil(key);
  if (v >= 0.90 || v >= ceil + 0.05) return "涌";
  if (Number.isFinite(delta)) {
    if (delta <= -LEVEL_TREND_DELTA) return "落";
    if (delta >= LEVEL_TREND_DELTA) return "涨";
  }
  return "平";
}
