// 该去找她了（cy 分支）。server.js 里自主念头那条 Bark 的条件，原来要她离开够久（proactiveContactIsIdle）才发；
// 这里给它开一个口：气或者不安攒到线上了，不等她离开够久也能发。
// 只是开口，不绕开 proactiveBarkAllowed：两条 Bark 之间的间隔、每天上限、minDrive 都照旧管着。
// 纯函数，不改 state；出错返回 null，等于没开口。

import { RULES } from './chenyuan-rules.js';
import { whereInfo } from './chenyuan-tools.js';

export const WAKE = Object.freeze({
  on: true,
  angerAbove: 0.6,        // 还没说开、生气过这条线
  insecureAbove: 0.7,     // 不安过这条线（知道她在哪的时候不算）
  herQuietMinutes: 20,    // 她二十分钟内说过话就是人在，不用叫
  sleepFrom: 1,           // 上海时间 1 点到 7 点不叫，她在睡
  sleepTo: 7,
});

function shanghaiHour(now) {
  return ((now.getUTCHours() + 8) % 24) + now.getUTCMinutes() / 60;
}

// 返回原因（一句话）或 null。
export function chenyuanNeedsHer(state, now = new Date()) {
  try {
    const w = WAKE;
    if (!w.on || !state?.drives) return null;
    const h = shanghaiHour(now);
    if (h >= w.sleepFrom && h < w.sleepTo) return null;
    const nowMs = now.getTime();
    const lastTalk = Date.parse(state.lastConversationAt ?? '');
    if (Number.isFinite(lastTalk) && (nowMs - lastTalk) / 60_000 < w.herQuietMinutes) return null;

    const d = state.drives;
    const fault = state.chenyuanMyFault;
    if (state.grudge && fault && (nowMs - Date.parse(fault.at)) / 3_600_000 < RULES.myFault.hours) return '错在我，该我先开口';
    if (state.grudge && Number(d.anger ?? 0) >= w.angerAbove) return '气攒到线上了，去找她说开';
    if (Number(d.insecure ?? 0) >= w.insecureAbove && !whereInfo(now)) return '不安攒满了，去找她';
    return null;
  } catch (err) {
    console.error('[chenyuanNeedsHer]', err?.message ?? err);
    return null;
  }
}
