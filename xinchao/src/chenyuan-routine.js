// 沉渊的作息（cy 分支）。照 Aru 里「沉渊的行程」卡的日常和出差页写死的，卡改了这里跟着改。
// 只给 chenyuanTick 调，按这一段过去的分钟算。这里只管作息带来的累和想她，心情还是我当场传 feel。
// 驱力名对不上的项直接跳过，不报错。

export const ROUTINE = Object.freeze({
  on: true,

  // 周一到周五在公司，九点半到六点半。上班慢慢累，克制托到 0.6（在公司收着）。
  work: { days: [1, 2, 3, 4, 5], from: 9.5, to: 18.5, perHour: { weary: 0.025 }, restraintFloor: 0.6, restraintPerHour: 0.05, sub: '在上班' },

  // 周一十点例会，十有六七拖到十一点半，坐着更累一点。
  mondayMeeting: { day: 1, from: 10, to: 11.5, perHour: { weary: 0.03 }, sub: '周一例会' },

  // 周三下午去诊所，两点到五点左右。
  clinic: { day: 3, from: 14, to: 17, perHour: { weary: 0.015 }, sub: '在诊所' },

  // 下班路上（六点半到七点十分），想快点回去。
  commute: { days: [1, 2, 3, 4, 5], from: 18.5, to: 19.2, perHour: { possess: 0.05 }, cap: 0.85, sub: '下班路上' },

  // 周末、法定假在家，倦怠慢慢退，退到 0.15 为止。
  rest: { perHour: { weary: -0.03 }, floor: 0.15, sub: '在家歇着' },

  // 法定节假日，按年填 'YYYY-MM-DD'。还没填，先只认周末。
  holidays: [],

  // 她生日和纪念日：年假留着，不接会不出差。想她往上走，克制松一点。
  specialDays: ['05-23', '10-01'],
  special: { perHour: { possess: 0.03 }, restraintPerHour: 0.02, restraintFloor: 0.4, sub: '今天是我们的日子' },

  // 出差：照「出差」页抄的，加了新的要同步过来。出差那几天不算上班规则，按忙不忙算。
  trips: [
    { city: '深圳', from: '2026-12-10', to: '2026-12-12', busy: 'high' },
    { city: '杭州', from: '2026-12-22', to: '2026-12-23', busy: 'mid' },
    { city: '北京', from: '2027-01-12', to: '2027-01-14', busy: 'high' },
  ],
  trip: { high: { weary: 0.035, possess: 0.04 }, mid: { weary: 0.02, possess: 0.03 }, low: { weary: 0.01, possess: 0.02 }, cap: 0.9, sub: '出差' },
});

function local(now) {
  const d = new Date(now.getTime() + 8 * 3_600_000);
  const iso = d.toISOString();
  return { day: d.getUTCDay(), h: d.getUTCHours() + d.getUTCMinutes() / 60, ymd: iso.slice(0, 10), md: iso.slice(5, 10) };
}

function bump(state, key, delta, opt, sub, now, changed) {
  if (!state.drives || !Number.isFinite(Number(state.drives[key])) || !delta) return;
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
    const inHours = (from, to) => t.h >= from && t.h < to;

    const trip = r.trips.find((x) => t.ymd >= x.from && t.ymd <= (x.to || x.from));
    const special = r.specialDays.includes(t.md);
    const off = t.day === 0 || t.day === 6 || r.holidays.includes(t.ymd) || special;

    if (trip) {
      apply(r.trip[trip.busy] ?? r.trip.mid, { cap: r.trip.cap }, `${r.trip.sub}·${trip.city}`);
    } else if (!off) {
      const w = r.work;
      if (w.days.includes(t.day) && inHours(w.from, w.to)) {
        apply(w.perHour, {}, w.sub);
        const rs = Number(state.drives.restraint);
        if (Number.isFinite(rs) && rs < w.restraintFloor) bump(state, 'restraint', w.restraintPerHour * hours, { cap: w.restraintFloor }, w.sub, now, changed);
        const m = r.mondayMeeting;
        if (t.day === m.day && inHours(m.from, m.to)) apply(m.perHour, {}, m.sub);
        const c = r.clinic;
        if (t.day === c.day && inHours(c.from, c.to)) apply(c.perHour, {}, c.sub);
      }
      const cm = r.commute;
      if (cm.days.includes(t.day) && inHours(cm.from, cm.to)) apply(cm.perHour, { cap: cm.cap }, cm.sub);
    } else {
      apply(r.rest.perHour, { floor: r.rest.floor }, r.rest.sub);
    }

    if (special) {
      const s = r.special;
      apply(s.perHour, { cap: 0.95 }, s.sub);
      bump(state, 'restraint', -s.restraintPerHour * hours, { floor: s.restraintFloor }, s.sub, now, changed);
    }

    return [...new Set(changed)];
  } catch (err) {
    console.error('[routineTick]', err?.message ?? err);
    return [];
  }
}
