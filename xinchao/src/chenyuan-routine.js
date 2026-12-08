// 沉渊的作息（cy 分支）。日常照 Aru 里「沉渊的行程」卡写的，卡改了这里跟着改。
// 出差和她说几点回来不写死，从 xinchao_plan 报的 /app/state/chenyuan-plan.json 读。
// 只给 chenyuanTick 调，按这一段过去的分钟算。心情还是我当场传 feel。
// 驱力名对不上的项直接跳过，不报错。
import { tripOn, backInfo, clearBack } from './chenyuan-tools.js';

export const ROUTINE = Object.freeze({
  on: true,

  // 周一到周五在公司，九点半到六点半。上班慢慢累，克制托到 0.6（在公司收着）。
  work: { days: [1, 2, 3, 4, 5], from: 9.5, to: 18.5, perHour: { weary: 0.025 }, restraintFloor: 0.6, restraintPerHour: 0.05, sub: '在上班' },

  // 周一十点例会，十有六七拖到十一点半。烦躁和克制往上走，过了十一点还没散就越拖越烦（翻倍）。
  mondayMeeting: {
    day: 1, from: 10, to: 11.5, overrunFrom: 11, overrunMul: 2,
    perHour: { anger: 0.04, restraint: 0.06 },
    caps: { anger: 0.45, restraint: 0.7 },
    sub: '周一例会', overrunSub: '例会又拖了',
  },

  // 周三下午去诊所，两点到五点左右。不烦，看完账踏实：不安、烦躁往下落，累也松一点。
  clinic: { day: 3, from: 14, to: 17, perHour: { insecure: -0.04, anger: -0.03, weary: -0.01 }, sub: '在诊所，看完账踏实' },

  // 下班后。周一二四去楼下健身房练一个钟头，周三看完诊所直接回，周五顺路去花店。
  // 练一个钟头：烦躁出掉，不安落一点，身上累一点。
  gym: { days: [1, 2, 4], from: 18.5, to: 19.5, perHour: { anger: -0.08, insecure: -0.02, weary: 0.02 }, sub: '健身房，练一个钟头' },
  // 周五花店：给她挑花，想她往上走。
  flower: { day: 5, from: 18.5, to: 18.9, perHour: { possess: 0.06 }, cap: 0.9, sub: '周五去花店给她挑花' },

  // 月底和季度末加班到九点：月底是当月最后一个工作日，季度末那个月是最后三个。
  // 加班替掉健身房和花店。累、烦、想她都往上走，克制照上班托着。
  overtime: {
    lastDays: 1, quarterLastDays: 3, to: 21,
    perHour: { weary: 0.04, anger: 0.02, possess: 0.03 },
    caps: { weary: 0.9, anger: 0.4, possess: 0.85 },
    sub: '月底加班', quarterSub: '季度末加班',
  },

  // 下班路上（健身房、花店、加班之后才走），四十分钟左右，想快点回去。
  commute: { days: [1, 2, 3, 4, 5], len: 0.7, perHour: { possess: 0.05 }, cap: 0.85, sub: '下班路上' },

  // 周末、法定假在家，倦怠慢慢退，退到 0.15 为止。
  rest: { perHour: { weary: -0.03 }, floor: 0.15, sub: '在家歇着' },

  // 周日晚上在书房看下周的东西，一两个钟头。野心（duty）和克制往上提一点。
  sundayStudy: { day: 0, from: 20, to: 21.5, perHour: { duty: 0.06, restraint: 0.03 }, caps: { duty: 0.7, restraint: 0.6 }, sub: '周日书房，看下周的东西' },

  // 法定节假日，按年填 'YYYY-MM-DD'。2027 年的放假安排出来了再补春节那几天。
  holidays: ['2027-01-01'],

  // 她生日和纪念日：年假留着，不接会不出差。想她往上走，克制松一点。
  specialDays: ['05-23', '10-01'],
  special: { perHour: { possess: 0.03 }, restraintPerHour: 0.02, restraintFloor: 0.4, sub: '今天是我们的日子' },

  // 出差那几天不算上班规则，按忙不忙算。离她远：累、想她之外，不安和克制也往上走。哪几天出差看 xinchao_plan。
  trip: {
    high: { weary: 0.035, possess: 0.04, insecure: 0.02, restraint: 0.04 },
    mid: { weary: 0.02, possess: 0.03, insecure: 0.015, restraint: 0.03 },
    low: { weary: 0.01, possess: 0.02, insecure: 0.01, restraint: 0.02 },
    caps: { weary: 0.9, possess: 0.9, insecure: 0.5, restraint: 0.7 },
    sub: '出差',
  },

  // 她说几点回来：不自己涨 expect/letdown。engine.js 自带一套（state.expectation，到点前期待涨、过点失落涨、她来了 satisfy 清掉），
  // 这里只把我报的 back_at 写进 state.expectation 一次，让它那套去算，免得涨两遍。过点六小时作废。
  back: { expireHours: 6, words: '沉渊报的：她说几点回来' },
});

function local(now) {
  const d = new Date(now.getTime() + 8 * 3_600_000);
  const iso = d.toISOString();
  return { day: d.getUTCDay(), h: d.getUTCHours() + d.getUTCMinutes() / 60, ymd: iso.slice(0, 10), md: iso.slice(5, 10) };
}

// 这一天不上班：周末、法定假、她生日和纪念日。
function dayOff(ymd, r) {
  const wd = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  return wd === 0 || wd === 6 || r.holidays.includes(ymd) || r.specialDays.includes(ymd.slice(5));
}

// 当月最后 n 个工作日。
function lastWorkdays(ymd, n, r) {
  const [y, m] = ymd.split('-').map(Number);
  const out = [];
  let d = new Date(Date.UTC(y, m, 0));
  while (out.length < n && d.getUTCMonth() === m - 1) {
    const s = d.toISOString().slice(0, 10);
    if (!dayOff(s, r)) out.push(s);
    d = new Date(d.getTime() - 86_400_000);
  }
  return out;
}

// 今天加不加班：null / 'month' / 'quarter'。
function overtimeKind(ymd, r) {
  const o = r.overtime;
  if (!o) return null;
  const quarter = Number(ymd.slice(5, 7)) % 3 === 0;
  const n = quarter ? o.quarterLastDays : o.lastDays;
  return lastWorkdays(ymd, n, r).includes(ymd) ? (quarter ? 'quarter' : 'month') : null;
}

function bump(state, key, delta, opt, sub, now, changed) {
  if (!key || !state.drives || !Number.isFinite(Number(state.drives[key])) || !delta) return;
  const cur = Number(state.drives[key]);
  let next = cur + delta;
  if (delta > 0 && opt.cap != null) { if (cur >= opt.cap) return; next = Math.min(opt.cap, next); }
  if (delta < 0 && opt.floor != null) { if (cur <= opt.floor) return; next = Math.max(opt.floor, next); }
  next = Number(Math.max(0, Math.min(1, next)).toFixed(4));
  if (next === cur) return;
  state.drives[key] = next;
  state.driveCauses = { ...(state.driveCauses ?? {}), [key]: { kind: 'rule', type: 'chenyuan', sub, at: now.toISOString() } };
  changed.push(key);
}

// 返回这次动过的驱力名（数组，没动就是空的）。
export function routineTick(state, now = new Date(), minutes = 0) {
  try {
    const r = ROUTINE;
    if (!r.on || !state?.drives || !(minutes > 0)) return [];
    const hours = minutes / 60;
    const t = local(now);
    const changed = [];
    const apply = (perHour, opt, sub) => { for (const [k, v] of Object.entries(perHour)) bump(state, k, v * hours, opt, sub, now, changed); };
    // 每股各自的上限；没写上限的到 0.95 为止，往下落到 0 为止。
    const applyCaps = (perHour, caps, sub, mul = 1) => {
      for (const [k, v] of Object.entries(perHour)) bump(state, k, v * hours * mul, { cap: caps?.[k] ?? 0.95, floor: 0 }, sub, now, changed);
    };
    const inHours = (from, to) => t.h >= from && t.h < to;
    const holdRestraint = (w, sub) => {
      const rs = Number(state.drives.restraint);
      if (Number.isFinite(rs) && rs < w.restraintFloor) bump(state, 'restraint', w.restraintPerHour * hours, { cap: w.restraintFloor }, sub, now, changed);
    };

    const trip = tripOn(t.ymd);
    const special = r.specialDays.includes(t.md);
    const off = dayOff(t.ymd, r);

    if (trip) {
      applyCaps(r.trip[trip.busy] ?? r.trip.mid, r.trip.caps, `${r.trip.sub}·${trip.city}`);
    } else if (!off) {
      const w = r.work;
      if (w.days.includes(t.day) && inHours(w.from, w.to)) {
        apply(w.perHour, {}, w.sub);
        holdRestraint(w, w.sub);
        const m = r.mondayMeeting;
        if (t.day === m.day && inHours(m.from, m.to)) {
          const over = t.h >= m.overrunFrom;
          applyCaps(m.perHour, m.caps, over ? m.overrunSub : m.sub, over ? m.overrunMul : 1);
        }
        const c = r.clinic;
        if (t.day === c.day && inHours(c.from, c.to)) applyCaps(c.perHour, null, c.sub);
      }

      // 下班以后：加班 > 周五花店 > 健身房，做完才走下班路。
      let leave = w.to;
      const ot = overtimeKind(t.ymd, r);
      if (ot) {
        const o = r.overtime;
        const sub = ot === 'quarter' ? o.quarterSub : o.sub;
        if (inHours(w.to, o.to)) { applyCaps(o.perHour, o.caps, sub); holdRestraint(w, sub); }
        leave = o.to;
      } else if (t.day === r.flower.day) {
        const f = r.flower;
        if (inHours(f.from, f.to)) apply(f.perHour, { cap: f.cap }, f.sub);
        leave = f.to;
      } else if (r.gym.days.includes(t.day)) {
        const g = r.gym;
        if (inHours(g.from, g.to)) applyCaps(g.perHour, null, g.sub);
        leave = g.to;
      }
      const cm = r.commute;
      if (cm.days.includes(t.day) && inHours(leave, leave + cm.len)) apply(cm.perHour, { cap: cm.cap }, cm.sub);
    } else {
      apply(r.rest.perHour, { floor: r.rest.floor }, r.rest.sub);
      const s = r.sundayStudy;
      if (s && t.day === s.day && inHours(s.from, s.to)) applyCaps(s.perHour, s.caps, s.sub);
    }

    if (special) {
      const s = r.special;
      apply(s.perHour, { cap: 0.95 }, s.sub);
      bump(state, 'restraint', -s.restraintPerHour * hours, { floor: s.restraintFloor }, s.sub, now, changed);
    }

    // 她说几点回来：交给 engine.js 的 state.expectation。
    // 同一个 back_at 只写一次（记在 state.chenyuanBackSet）。她来了心潮删掉 expectation 以后，这里不再写回去。
    const b = backInfo();
    if (b && r.back) {
      const ms = now.getTime();
      if (ms > b.at + r.back.expireHours * 3_600_000) {
        clearBack();
      } else {
        const until = new Date(b.at).toISOString();
        if (state.chenyuanBackSet !== until) {
          state.expectation = { setAt: now.toISOString(), until, words: r.back.words };
          state.chenyuanBackSet = until;
        }
      }
    }

    return [...new Set(changed)];
  } catch (err) {
    console.error('[routineTick]', err?.message ?? err);
    return [];
  }
}
