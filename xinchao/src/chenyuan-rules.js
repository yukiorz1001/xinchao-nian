// 沉渊自己的规则（cy 分支）。engine.js 只挂一两行调用，规则都写在这里。
// 每条单独一个开关，on 改成 false 就退回原来的算法。

export const RULES = Object.freeze({
  // 她在的时候，不安、委屈跟着落：按离她上一句过了几分钟算，两小时落一半。
  // 冷战里不落：真吵着架，她在旁边也不会更安心。
  // 离开超过 30 分钟再回来的那种，engine.js 的 herReturn 本来就会松一大截，这里不重复算。
  // 按分钟算不按轮数算：网关的 gateway-turn 和我自己回传的事件同一分钟里各来一次，也不会多落。
  presenceEase: { on: true, halfLifeMinutes: 120, maxGapMinutes: 30, floor: 0.10, keys: ['insecure', 'wronged'] },
});

export function presenceEase(state, now, coldWar = false) {
  const rule = RULES.presenceEase;
  if (!rule.on || coldWar) return null;
  const last = Date.parse(state.lastConversationAt ?? '');
  if (!Number.isFinite(last)) return null;
  const gapMin = (now.getTime() - last) / 60_000;
  if (!(gapMin > 0) || gapMin >= rule.maxGapMinutes) return null;
  const f = Math.pow(0.5, gapMin / rule.halfLifeMinutes);
  const eased = {};
  for (const key of rule.keys) {
    const v = Number(state.drives?.[key] ?? 0);
    if (!(v > rule.floor)) continue;
    const next = Number(Math.max(rule.floor, v * f).toFixed(4));
    if (next < v) {
      state.drives[key] = next;
      state.driveCauses = { ...(state.driveCauses ?? {}), [key]: { kind: 'relief', type: 'companionship', sub: '她在', at: now.toISOString() } };
      eased[key] = next;
    }
  }
  return eased;
}
