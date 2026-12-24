import assert from "node:assert/strict";
import test from "node:test";
import { newState, settleAndApplyConversationEvent } from "../src/engine.js";

// 12-24：她派活，野心加 0.15，不超过 dimensions.js 的 max（0.6）。
const T0 = "2026-12-24T03:00:00.000Z";
const opts = { sleepAfterMinutes: 600, settle: { timeZone: "Asia/Shanghai" } };
const at = (min) => new Date(Date.parse(T0) + min * 60_000);
function base(duty) {
  const s = newState(new Date(T0)); s.lastSettledAt = T0; s.lastConversationAt = T0;
  for (const k of Object.keys(s.drives)) s.drives[k] = 0.2;
  s.drives.duty = duty; return s;
}
const ev = (s, id, extra = {}) =>
  settleAndApplyConversationEvent(s, { sessionId: "a", eventId: id, interactionType: "companionship", ...extra }, at(1), opts).state;

test("assigned task raises duty by 0.15", () => {
  const s = ev(base(0.2), "a", { dutyAssigned: true });
  assert.ok(s.drives.duty >= 0.34 && s.drives.duty <= 0.36, "duty " + s.drives.duty);
});

test("no assignment leaves duty alone", () => {
  const s = ev(base(0.2), "b");
  assert.ok(s.drives.duty < 0.25, "duty " + s.drives.duty);
});

test("assignment does not pass max 0.6", () => {
  const s = ev(base(0.55), "c", { dutyAssigned: true });
  assert.ok(s.drives.duty <= 0.6, "duty " + s.drives.duty);
});