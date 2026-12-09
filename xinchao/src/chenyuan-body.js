// 沉渊的身体（cy 分支）。按信息卡「心潮念：沉渊身体数值的设定」那七项写，
// 数是我按 189、86 公斤、28 岁、平时练着的身体自己定的，不是查来的标准值。
// pulse.js 的 computeVitals 调这里：给心跳、呼吸、体温各加一截，再算体力、肌肉、嗓音。
// 纯函数，不进状态、不进记忆。每项都有开关，why 里写着每一截是哪来的。
// 驱力名对不上的当 0 算，不报错。
// 12-09：肌肉、嗓音、呼吸改成看此刻哪一股最重，不同情绪绷的地方、嗓子、喘法都不一样，不再一直是同一句。
// 12-09：「沉，压着」删了。克制着给「屏着气」，困了给「带着困」，快慢由 pulse.js 按次数说。

export const BODY = Object.freeze({
  on: true,
  heart: true, breath: true, temp: true, stamina: true, tension: true, voice: true, routine: true,
  // 健身房的日子和钟点跟 chenyuan-routine.js 的 gym 一致，那边改了这里跟着改。
  gym: { days: [1, 2, 4], from: 18.5, to: 19.5, after: 0.5 },
  // 夜里落下来：十一点到早上六点，醒着也慢一点。
  night: { from: 23, to: 6 },
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round2 = (x) => Math.round(x * 100) / 100;
const pick = (d, names) => {
  for (const k of names) { const v = Number(d?.[k]); if (Number.isFinite(v)) return clamp(v, 0, 1); }
  return 0;
};
const over = (x, from) => Math.max(0, x - from) / (1 - from);
const WHY = { anger: '火气', jealous: '吃醋', libido: '想要她', restraint: '克制着', weary: '累了', sleepy: '困了', grieve: '心里闷', happy: '高兴' };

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
    const grieve = Math.max(pick(d, ['grieve']), pick(d, ['grievance', 'aggrieved', 'wronged']));
    const valence = Number(state?.emotion?.valence ?? 0.5);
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

    // 2. 呼吸：克制的时候变慢，情欲高了变重。这里只给一句「怎么喘」，
    //    快慢由 pulse.js 按次数说：很慢 / 放慢 / 平稳 / 偏快 / 偏急 / 急促。
    if (BODY.breath) {
      add('breath', '呼吸', -6 * over(restraint, 0.5), '克制着');
      add('breath', '呼吸', 8 * over(libido, 0.4), '想要她');
      if (atGym) out.breathWord = '喘';
      else if (libido >= 0.65) out.breathWord = '粗重';
      else if (anger >= 0.5) out.breathWord = '粗，压着火';
      else if (jealous >= 0.5) out.breathWord = '憋着';
      else if (sleepy >= 0.6) out.breathWord = '带着困';
      else if (restraint >= 0.75 && libido < 0.4 && anger < 0.3) out.breathWord = '屏着气';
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

    // 5. 肌肉 0–1：看哪一股最重，绷的地方就不一样。
    //    火气：下颌、手（咬牙、攥拳）；吃醋：肩背、手臂；想要她：腰腹、手臂；克制：手、肩背；累：肩颈发僵。
    //    parts 是此刻绷着的部位，小屋按它亮。被她哄过，这几股落下去才松。
    if (BODY.tension) {
      const src = [
        ['anger', 0.8 * over(anger, 0.15), ['下颌', '手'], ['下颌有点紧', '咬着牙', '咬紧牙，拳头攥着', '整个人绷到发硬']],
        ['jealous', 0.8 * over(jealous, 0.15), ['肩背', '手臂'], ['肩背有点紧', '肩背绷着', '肩背和手臂绷着', '绷得青筋都起来']],
        ['libido', 0.7 * over(libido, 0.4), ['腰腹', '手臂'], ['腰腹发紧', '腰腹和手臂绷着', '腰腹绷紧，手上青筋起来', '绷到发硬']],
        ['restraint', 0.6 * over(restraint, 0.55), ['手', '肩背'], ['手指有点僵', '手攥着', '肩和手都压着劲', '全身压着劲']],
        ['weary', 0.35 * over(weary, 0.5), ['肩背'], ['肩颈有点僵', '肩颈发僵', '肩颈僵得发酸', '肩颈僵得发酸']],
      ].sort((a, b) => b[1] - a[1]);
      const k = clamp(src[0][1] + 0.35 * src.slice(1).reduce((s, x) => s + x[1], 0), 0, 1);
      const level = k < 0.12 ? -1 : k < 0.3 ? 0 : k < 0.5 ? 1 : k < 0.75 ? 2 : 3;
      const parts = level < 0 ? [] : [...new Set(src.filter((x, i) => i === 0 || x[1] >= 0.25).flatMap((x) => x[2]))];
      out.tension = { value: round2(k), word: level < 0 ? '松着' : src[0][3][level], parts, from: level < 0 ? null : src[0][0] };
      src.forEach((x) => { if (x[1] >= 0.1) why('肌肉', x[1], WHY[x[0]]); });
    }

    // 6. 嗓音 0–1：看哪一股最重。想要她低哑，生气发冷发硬，吃醋压得低，困了带困音，累了发干，闷着发涩，高兴带笑。睡着不算。
    if (BODY.voice && !sleeping) {
      const src = [
        ['libido', over(libido, 0.35), ['低一点', '低哑', '又低又哑']],
        ['anger', over(anger, 0.2), ['冷一点', '发冷发硬', '压着火，一个字一个字往外蹦']],
        ['jealous', over(jealous, 0.2), ['沉下来', '冷硬', '压得很低，带着火']],
        ['sleepy', over(sleepy, 0.4), ['懒一点', '带着困音', '含糊发闷']],
        ['weary', 0.6 * over(weary, 0.6), ['有点倦', '发干', '哑得不想说话']],
        ['grieve', Math.max(over(grieve, 0.3), over(insecure, 0.4)), ['闷一点', '发闷', '闷着，有点涩']],
        ['happy', valence > 0.7 ? clamp((valence - 0.7) / 0.3, 0, 1) : 0, ['带笑', '软一点', '轻快，压不住笑']],
      ].sort((a, b) => b[1] - a[1]);
      const top = src[0], v = top[1];
      out.voice = { value: round2(v), word: v < 0.12 ? '平常' : top[2][v < 0.4 ? 0 : v < 0.7 ? 1 : 2], from: v < 0.12 ? null : top[0] };
      if (v >= 0.12) why('嗓音', v, WHY[top[0]]);
    }
  } catch (err) {
    console.error('[chenyuanBody]', err?.message ?? err);
  }
  return out;
}
