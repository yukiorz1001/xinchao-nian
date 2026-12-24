import assert from "node:assert/strict";
import test from "node:test";
import { newState, settleAndApplyConversationEvent } from "../src/engine.js";

// 12-24：倦怠只在连着做事时涨，一小时内第一件不涨；不超过 dimensions 的 max（0.70）
const T0 = "2026-10-04T05:00:00.000Z";
const opts = { sleepAfterMinutes: 600, settle: { timeZone: "Asia/Shanghai" } };
const at = (min) => new Date(Date.parse(T0) + min * 60000);
function base(w) {
  const s = newState(new Date(T0)); s.lastSettledAt = T0; s.lastConversationAt = T0;
  s.drives.weary = w; return s;
}
const ev = (s, id, m) => settleAndApplyConversationEvent(s, { sessionId: "w", eventId: id, interactionType: "task_progress" }, at(m), opts).state;

test("一小时内第一件事做完，倦怠不涨", () => {
  const s = ev(base(0.2), "a", 1);
  assert.ok(s.drives.weary <= 0.205, String(s.drives.weary));
});

test("连着做第二件，倦怠涨", () => {
  const s1 = ev(base(0.2), "a", 1);
  const w1 = s1.drives.weary;
  const s2 = ev(s1, "b", 11);
  assert.ok(s2.drives.weary > w1 + 0.04, w1 + " -> " + s2.drives.weary);
});

test("连着做也顶不过 max 0.70", () => {
  const s1 = ev(base(0.69), "a", 1);
  const s2 = ev(s1, "b", 11);
  assert.ok(s2.drives.weary <= 0.70, String(s2.drives.weary));
});