import assert from "node:assert/strict";
import test from "node:test";
import { newState, settleAndApplyConversationEvent } from "../src/engine.js";

// 12-24：野心做完才松。自己报进度不松，带凭据（她认可 / 真做成）才松。
const T0 = "2026-12-24T03:00:00.000Z";
const opts = { sleepAfterMinutes: 600, settle: { timeZone: "Asia/Shanghai" } };
const at = (min) => new Date(Date.parse(T0) + min * 60_000);
function base() {
  const s = newState(new Date(T0)); s.lastSettledAt = T0; s.lastConversationAt = T0;
  for (const k of Object.keys(s.drives)) s.drives[k] = 0.2;
  s.drives.duty = 0.4; return s;
}
const ev = (s, id, extra = {}) =>
  settleAndApplyConversationEvent(s, { sessionId: "d", eventId: id, interactionType: "task_progress", ...extra }, at(1), opts).state;

test("task_progress without proof does not relieve duty", () => {
  const s = ev(base(), "a");
  assert.ok(s.drives.duty >= 0.399, "duty " + s.drives.duty);
});

test("task_progress with her_ok relieves duty", () => {
  const s = ev(base(), "b", { proof: "her_ok" });
  assert.ok(s.drives.duty < 0.38, "duty " + s.drives.duty);
});