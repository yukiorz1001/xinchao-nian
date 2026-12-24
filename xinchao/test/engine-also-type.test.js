import assert from "node:assert/strict";
import test from "node:test";
import { newState, settleAndApplyConversationEvent } from "../src/engine.js";

// 12-24：一轮里带着第二种互动，副类型按五折算；跟主类型一样不重复算；要把关的类型不收
const T0 = "2026-10-04T05:00:00.000Z";
const opts = { sleepAfterMinutes: 600, settle: { timeZone: "Asia/Shanghai" } };
const at = (min) => new Date(Date.parse(T0) + min * 60000);
function base() { const s = newState(new Date(T0)); s.lastSettledAt = T0; s.lastConversationAt = T0; s.drives.curiosity = 0.6; s.drives.boredom = 0.6; s.drives.anger = 0.1; return s; }
const ev = (s, id, type, extra) => settleAndApplyConversationEvent(s, { sessionId: "a", eventId: id, interactionType: type, ...(extra || {}) }, at(1), opts).state;

test("副类型按五折算", () => {
  const full = 0.6 - ev(base(), "f", "discovery").drives.curiosity;
  const half = 0.6 - ev(base(), "h", "companionship", { alsoType: "discovery" }).drives.curiosity;
  assert.ok(full > 0.02, "full " + full);
  assert.ok(half > full * 0.4 && half < full * 0.6, full + " / " + half);
});

test("副类型跟主类型一样不重复算", () => {
  const one = ev(base(), "o", "discovery").drives.curiosity;
  const two = ev(base(), "t", "discovery", { alsoType: "discovery" }).drives.curiosity;
  assert.equal(two, one);
});

test("副类型不收吵架这类要把关的", () => {
  const r = ev(base(), "c", "companionship", { alsoType: "conflict" });
  assert.ok(r.drives.anger <= 0.1001, String(r.drives.anger));
});