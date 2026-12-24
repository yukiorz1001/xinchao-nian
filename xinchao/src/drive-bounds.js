// 【引擎】12-24 驱力大调：往上推、超顶回落、同一来源递减，全系统只走这一处。
// 数只从 dimensions.js 读（ceil 平时停在哪，max 事件最高推到哪），别的文件不再自己写上限。
import { DIMENSIONS } from "./dimensions.js";

const H = 3_600_000;
export const OVER_CEIL_RELAX_PER_HOUR = 0.25;   // 超过天花板，每小时回落超出部分的 25%
export const THOUGHT_CAP_MARGIN = 0.10;         // 念头回推最多到天花板 +0.10
export const THOUGHT_CAP_ABS = 0.85;            // 再高也不过 0.85
const SAME_SOURCE_WINDOW_MS = H;                // 同一来源一小时内：第二回减半，第三回起三分之一
const SAME_SOURCE_MULS = [1, 0.5, 1 / 3];

const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(Number(v)) ? Number(v) : 0));

export function boundsOf(key) {
  const d = DIMENSIONS[key] ?? {};
  const ceil = Number(d.ceil ?? 0.5);
  const max = Math.max(ceil, Number(d.max ?? 0.85));
  return { ceil, max };
}

// 往上推：天花板以下照加；过了天花板按离顶剩多少折算，到顶就停。cap 可再压低（比如念头回推）。
export function pushDrive(value, key, amount, { cap } = {}) {
  const v = clamp01(value);
  const { ceil, max } = boundsOf(key);
  const top = Math.min(max, Number.isFinite(cap) ? cap : max);
  const a = Number(amount);
  if (!(a > 0) || v >= top) return v;
  if (v + a <= ceil) return v + a;
  const below = Math.max(0, ceil - v);
  const start = v + Math.min(a, below);
  const rest = a - below;
  if (rest <= 0) return Math.min(top, start);
  const span = Math.max(1e-6, top - Math.min(ceil, top));
  const scale = Math.max(0, (top - start) / span);
  return Math.min(top, start + rest * scale);
}

// 念头回推的上限
export function thoughtCap(key) {
  return Math.min(THOUGHT_CAP_ABS, boundsOf(key).ceil + THOUGHT_CAP_MARGIN);
}

// 超顶回落：ceil + 超出 × 0.75^小时；天花板以下不管
export function relaxOverCeil(value, key, hours) {
  const v = clamp01(value);
  const { ceil } = boundsOf(key);
  const h = Number(hours);
  if (v <= ceil || !(h > 0)) return v;
  return ceil + (v - ceil) * Math.pow(1 - OVER_CEIL_RELAX_PER_HOUR, h);
}

// 同一来源一小时内第几回：返回这一回的倍数和更新后的记录（记录存在 state.pushLog 里）
export function sameSourceMul(log, source, nowMs) {
  const prev = Array.isArray(log?.[source]) ? log[source] : [];
  const recent = prev.filter((t) => nowMs - Number(t) < SAME_SOURCE_WINDOW_MS);
  const mul = SAME_SOURCE_MULS[Math.min(recent.length, SAME_SOURCE_MULS.length - 1)];
  return { mul, log: { ...(log ?? {}), [source]: [...recent, nowMs] } };
}
