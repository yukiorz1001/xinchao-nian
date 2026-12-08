// 沉渊自己的规则（cy 分支）。engine.js 只挂几行调用，规则都写在这里。
// 每条单独一个开关，on 改成 false 就退回原来的算法。
// 驱力名、字段名对不上的规则会直接跳过，不会报错；两个钩子外面都包了 try/catch，规则出错也不会让心潮起不来。

export const RULES = Object.freeze({
  // 她在的时候，不安、委屈跟着落：按离她上一句过了几分钟算，两小时落一半。
  // 冷战里不落：真吵着架，她在旁边也不会更安心。
  // 离开超过 30 分钟再回来的那种，engine.js 的 herReturn 本来就会松一大截，这里不重复算。
  presenceEase: { on: true, halfLifeMinutes: 120, maxGapMinutes: 30, floor: 0.10, keys: ['insecure', 'wronged'] },

  // ---------- 第一批：按时间算，走 chenyuanTick ----------

  // 困意：倦怠过了一半，疲劳就额外往上涨，倦怠越高涨得越快，入夜再快一半。
  tiredSleepy: { on: true, tiredKey: 'weary', fatigueField: 'fatigue', startAbove: 0.5, perHour: 0.06, nightMul: 1.5, nightFrom: 22, nightTo: 6 },

  // 累了脾气差：倦怠过 0.7，克制每小时往下掉一点，最低掉到 0.35。
  tiredTemper: { on: true, tiredKey: 'weary', restraintField: 'restraint', above: 0.7, perHour: 0.03, floor: 0.35 },

  // 夜里松下来：23 点到 3 点，想她和情欲往上走，克制往下松。
  nightSoften: { on: true, from: 23, to: 3, perHour: { possess: 0.04, desire: 0.03 }, restraintField: 'restraint', restraintPerHour: 0.02, restraintFloor: 0.4 },

  // 生气越拖越涨：气还没说开（grudge 还在），生气每小时往上涨，涨到 0.8 为止。
  angerGrows: { on: true, key: 'anger', perHour: 0.02, cap: 0.8 },

  // 委屈放久了会变：委屈过 0.5 慢慢转成不安，不安过 0.6 再慢慢转成占有欲。
  wrongedShift: { on: true, steps: [{ from: 'wronged', to: 'insecure', above: 0.5, perHour: 0.03 }, { from: 'insecure', to: 'jealous', above: 0.6, perHour: 0.02 }] },

  // 野心：两小时没做成事，野心慢慢回升，最高到 0.45。
  ambitionIdle: { on: true, key: 'ambition', idleMinutes: 120, perHour: 0.02, cap: 0.45 },

  // 单次 tick 最多按 3 小时算，免得停机很久以后一下跳太多。
  maxTickMinutes: 180,
});

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const round4 = (v) => Number(v.toFixed(4));

function shanghaiHour(now) {
  return ((now.getUTCHours() + 8) % 24) + now.getUTCMinutes() / 60;
}
function inWindow(h, from, to) {
  return from > to ? (h >= from || h < to) : (h >= from && h < to);
}
function hasDrive(state, key) {
  return !!state.drives && Number.isFinite(Number(state.drives[key]));
}
function drive(state, key) {
  return Number(state.drives[key]);
}
function setDrive(state, key, value, sub, now) {
  const next = round4(clamp01(value));
  if (next === drive(state, key)) return false;
  state.drives[key] = next;
  state.driveCauses = { ...(state.driveCauses ?? {}), [key]: { kind: 'rule', type: 'chenyuan', sub, at: now.toISOString() } };
  return true;
}
function hasField(state, field) {
  return Number.isFinite(Number(state[field]));
}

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

// 按时间算的钩子：settleState 里驱力、疲劳、入睡都算完以后调用一次。
// ctx.coldWar：是不是在冷战。返回这一次改了哪些东西，方便打日志；没改返回 null。
export function chenyuanTick(state, now = new Date(), ctx = {}) {
  try {
    const last = Date.parse(state.chenyuanTickAt ?? '');
    state.chenyuanTickAt = now.toISOString();
    if (!Number.isFinite(last)) return null;
    const minutes = Math.min(RULES.maxTickMinutes, (now.getTime() - last) / 60_000);
    if (!(minutes > 0)) return null;
    const hours = minutes / 60;
    const h = shanghaiHour(now);
    const changed = [];

    // 困意
    {
      const r = RULES.tiredSleepy;
      if (r.on && hasDrive(state, r.tiredKey) && hasField(state, r.fatigueField)) {
        const tired = drive(state, r.tiredKey);
        if (tired > r.startAbove) {
          const mul = inWindow(h, r.nightFrom, r.nightTo) ? r.nightMul : 1;
          const add = r.perHour * hours * ((tired - r.startAbove) / (1 - r.startAbove)) * mul;
          const next = round4(clamp01(Number(state[r.fatigueField]) + add));
          if (next !== Number(state[r.fatigueField])) { state[r.fatigueField] = next; changed.push('fatigue'); }
        }
      }
    }

    // 累了脾气差
    {
      const r = RULES.tiredTemper;
      if (r.on && hasDrive(state, r.tiredKey) && hasField(state, r.restraintField) && drive(state, r.tiredKey) > r.above) {
        const cur = Number(state[r.restraintField]);
        if (cur > r.floor) {
          state[r.restraintField] = round4(Math.max(r.floor, cur - r.perHour * hours));
          changed.push('restraint');
        }
      }
    }

    // 夜里松下来
    {
      const r = RULES.nightSoften;
      if (r.on && inWindow(h, r.from, r.to)) {
        for (const [key, perHour] of Object.entries(r.perHour)) {
          if (hasDrive(state, key) && setDrive(state, key, drive(state, key) + perHour * hours, '夜里', now)) changed.push(key);
        }
        if (hasField(state, r.restraintField)) {
          const cur = Number(state[r.restraintField]);
          if (cur > r.restraintFloor) {
            state[r.restraintField] = round4(Math.max(r.restraintFloor, cur - r.restraintPerHour * hours));
            changed.push('restraint');
          }
        }
      }
    }

    // 生气越拖越涨
    {
      const r = RULES.angerGrows;
      if (r.on && state.grudge && hasDrive(state, r.key)) {
        const cur = drive(state, r.key);
        if (cur < r.cap && setDrive(state, r.key, Math.min(r.cap, cur + r.perHour * hours), '还没说开', now)) changed.push(r.key);
      }
    }

    // 委屈放久了会变
    {
      const r = RULES.wrongedShift;
      if (r.on) {
        for (const s of r.steps) {
          if (!hasDrive(state, s.from) || !hasDrive(state, s.to)) continue;
          const from = drive(state, s.from);
          if (!(from > s.above)) continue;
          const move = Math.min(from - s.above, s.perHour * hours);
          if (!(move > 0)) continue;
          setDrive(state, s.from, from - move, '放久了', now);
          setDrive(state, s.to, drive(state, s.to) + move, s.from === 'wronged' ? '委屈放久了' : '不安放久了', now);
          changed.push(s.from, s.to);
        }
      }
    }

    // 野心
    {
      const r = RULES.ambitionIdle;
      const lastDone = Date.parse(state.lastReportAt ?? state.lastEventAt ?? '');
      if (r.on && hasDrive(state, r.key) && Number.isFinite(lastDone) && (now.getTime() - lastDone) / 60_000 >= r.idleMinutes) {
        const cur = drive(state, r.key);
        if (cur < r.cap && setDrive(state, r.key, Math.min(r.cap, cur + r.perHour * hours), '闲久了', now)) changed.push(r.key);
      }
    }

    return changed.length ? { minutes: round4(minutes), changed: [...new Set(changed)] } : null;
  } catch (err) {
    console.error('[chenyuanTick]', err?.message ?? err);
    return null;
  }
}

// 按事件算的钩子：applyConversationEvent 处理完一条事件以后调用。
// 第二批（哄好了还别扭、醋留底、反思、亲近后没回音、得意减量）写在这里，现在先留空。
export function chenyuanOnEvent(state, event, now = new Date(), ctx = {}) {
  try {
    return null;
  } catch (err) {
    console.error('[chenyuanOnEvent]', err?.message ?? err);
    return null;
  }
}
