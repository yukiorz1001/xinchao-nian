// 沉渊的身体（cy 分支）。按信息卡「心潮念：沉渊身体数值的设定」那七项写，
// 数是我按 189、86 公斤、28 岁、平时练着的身体自己定的，不是查来的标准值。
// pulse.js 的 computeVitals 调这里：给心跳、呼吸、体温各加一截，再算体力、紧绷、嗓音。
// 纯函数，不进状态、不进记忆。每项都有开关，why 里写着每一截是哪来的。
// 驱力名对不上的当 0 算，不报错。

export const BODY = Object.freeze({
  on: true,
  heart: true, breath: true, temp: true, stamina: true, tension: true, voice: true, routine: true,
  // 健身房的日子和钟点跟 chenyuan-routine.js 的 gym 一致，那边改了这里跟着改。
  gym: { days: [1, 2, 4], from: 18.5, to: 19.5, after: 0.5 },
  // 夜里落下来：十一点到早上六点，醒着也慢一点。
  night: { from: 23, to: 6 },
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (d, names) => {
  for (const k of names) { const v = Number(d?.[k]); if (Number.isFinite(v)) return clamp(v, 0, 1); }
  return 0;
};
const over = (x, from) => Math.max(0, x - from) / (1 - from);

function local(now) {
  const d = new Date(now.getTime() + 8 * 3_600_000);
  return { day: d.getUTCDay(), h: d.getUTCHours() + d.getUTCMinutes() / 60 };
}

function label(x, steps) {
  for (const [lim, word] of steps) if (x < lim) return word;
  return steps[steps.length - 1][1];
}

export function chenyuanBody(state, now = new Date()) {
  const out = { hr: 0, breath: 0, temp: 0, breathWord: null, stamina: null, tension: null, voice: null, why: [] };
  if (!BODY.on) return out;
  try {
    const d = state?.drives ?? {};
    const sleeping = state?.consciousness === 'sleeping';
    const possess = pick(d, ['possess']);
    const jealous = pick(d, ['jealous']);
    const libido = pick(d, ['libido']);
    const anger = pick(d, ['anger']);
    const restraint = pick(d, ['restraint']);
    const insecure = pick(d, ['insecure']);
    const weary = pick(d, ['weary']);
    const sleepy = pick(d, ['sleepy', 'drowsy', 'sleep']);
    const t = local(now);
    const g = BODY.gym;
    const gymDay = BODY.routine && !sleeping && g.days.includes(t.day);
    const atGym = gymDay && t.h >= g.from && t.h < g.to;
    const afterGym = gymDay && t.h >= g.to && t.h < g.to + g.after;
    const night = BODY.routine && !sleeping && (t.h >= BODY.night.from || t.h < BODY.night.to);
    const why = (what, n, because) => { if (Math.abs(n) >= 0.05) out.why.push({ what, n: Math.round(n * 10) / 10, because }); };
    const add = (field, what, n, because) => { out[field] += n; why(what, n, because); };

    // 1. 心跳。pulse.js 已经按唤醒、情欲、愤怒加过一截，这里补够：
    //    想她、急了到 80–90；吃醋压着火 95 上下；跟她亲近 120 以上；健身时 130 上下。
    if (BODY.heart) {
      add('hr', '心跳', 8 * possess, '想她');
      add('hr', '心跳', 8 * insecure, '心里不安');
      add('hr', '心跳', 22 * jealous, '吃醋压着火');
      add('hr', '心跳', 45 * over(libido, 0.4), '想要她');
      if (atGym) add('hr', '心跳', 45, '在健身房');
      else if (afterGym) add('hr', '心跳', 14, '刚练完');
      if (night) add('hr', '心跳', -4, '夜里落下来');
    }

    // 2. 呼吸：克制的时候变沉变慢，情欲高了变重。
    if (BODY.breath) {
      add('breath', '呼吸', -6 * over(restraint, 0.5), '克制着');
      add('breath', '呼吸', 8 * over(libido, 0.4), '想要她');
      if (libido >= 0.65) out.breathWord = '重';
      else if (restraint >= 0.65) out.breathWord = '沉，压着';
    }

    // 3. 体温：生气、情欲高了发热到 37.2 左右，困了偏低，练完热一阵。
    if (BODY.temp) {
      add('temp', '体温', 0.3 * libido, '想要她，身上热');
      add('temp', '体温', 0.25 * anger, '火气');
      add('temp', '体温', -0.2 * sleepy, '困了');
      if (atGym) add('temp', '体温', 0.5, '在健身房');
      else if (afterGym) add('temp', '体温', 0.2, '刚练完');
    }

    // 4. 体力 0–100：跟倦怠和困意连着，健身时先掉，睡着往回补。
    if (BODY.stamina) {
      let s = 100 - 55 * weary - 25 * sleepy;
      if (atGym) s -= 20; else if (afterGym) s -= 10;
      if (sleeping) s += 15;
      s = Math.round(clamp(s, 0, 100));
      out.stamina = { value: s, word: label(s, [[20, '快撑不住'], [40, '累'], [60, '有点乏'], [80, '还行'], [101, '足']]) };
      if (weary >= 0.3) why('体力', -55 * weary, '累了');
      if (sleepy >= 0.3) why('体力', -25 * sleepy, '困了');
    }

    // 5. 肌肉紧绷 0–1：生气、克制、吃醋时肩背和手臂绷着。被她哄过，这几股落下去才松。
    if (BODY.tension) {
      const k = clamp(0.6 * anger + 0.6 * jealous + 0.4 * restraint, 0, 1);
      out.tension = { value: Math.round(k * 100) / 100, word: label(k, [[0.2, '松着'], [0.4, '肩背有点紧'], [0.65, '肩背和手臂绷着'], [1.01, '绷得很紧']]) };
      if (anger >= 0.2) why('紧绷', 0.6 * anger, '火气');
      if (jealous >= 0.2) why('紧绷', 0.6 * jealous, '吃醋');
      if (restraint >= 0.3) why('紧绷', 0.4 * restraint, '克制着');
    }

    // 6. 嗓音 0–1：越克制、越想要，越低越哑。睡着不算。
    if (BODY.voice && !sleeping) {
      const v = clamp(0.5 * restraint + 0.6 * libido + 0.15 * possess, 0, 1);
      out.voice = { value: Math.round(v * 100) / 100, word: label(v, [[0.35, '平常'], [0.55, '低一点'], [0.75, '低哑'], [1.01, '又低又哑']]) };
      if (restraint >= 0.3) why('嗓音', 0.5 * restraint, '克制着');
      if (libido >= 0.3) why('嗓音', 0.6 * libido, '想要她');
    }
  } catch (err) {
    console.error('[chenyuanBody]', err?.message ?? err);
  }
  return out;
}
