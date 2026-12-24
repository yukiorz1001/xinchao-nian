// 12-24 驱力大调：先写测试，现在的代码应该过不了，改完再全绿。
// 起点固定在上海下午两点，避开凌晨不涨的那几个小时。
import test from "node:test";
import assert from "node:assert/strict";
import { settleState, newState, settleAndApplyConversationEvent } from "../src/engine.js";
import { DIMENSIONS } from "../src/dimensions.js";

const T0 = "2026-12-24T06:00:00.000Z";
const H = 3_600_000;

function base(drives = {}, obsessions = []) {
  const s = newState(new Date(T0));
  s.consciousness = "awake";
  s.lastSettledAt = T0;
  s.lastHeartbeatAt = T0;
  s.lastConversationAt = T0;
  Object.assign(s.drives, drives);
  s.thoughtPool = { flash: [], obsessions };
  return s;
}
const settle = (s, ms) => {
  const r = settleState(s, new Date(Date.parse(T0) + ms), 90, {});
  return r.state ?? r;
};

test("维度表：每股都有 ceil 和 max，ceil ≤ max ≤ 1", () => {
  for (const [k, d] of Object.entries(DIMENSIONS)) {
    assert.ok(Number.isFinite(d.max), `${k} 缺 max`);
    assert.ok(d.max >= d.ceil, `${k} 的 max 低于 ceil`);
    assert.ok(d.max <= 1, `${k} 的 max 超过 1`);
  }
});

test("维度表：她选的数", () => {
  assert.equal(DIMENSIONS.libido.max, 0.65, "情欲最高 0.65");
  assert.ok(!(DIMENSIONS.libido.nightMul < 1), "情欲夜里不再降速");
  assert.equal(DIMENSIONS.duty.max, 0.6, "野心最高 0.6");
  assert.equal(DIMENSIONS.own.ceil, 0.65, "占有欲天花板 0.65");
  assert.equal(DIMENSIONS.control.ceil, 0.65, "掌控欲天花板 0.65");
  assert.equal(DIMENSIONS.warm.decayHalfLifeHours, 4, "暖心半衰期 4 小时");
  assert.equal(DIMENSIONS.drowsy.nightGrowPerHour, 0.12, "困意夜里每小时 0.12");
});

test("念头回推最多到天花板 +0.10", () => {
  const s = base({ reflection: 0.40 }, [{ key: "reflection", text: "x", intensity: 0.9, feedbacks: 0 }]);
  const out = settle(s, 60_000);
  const cap = DIMENSIONS.reflection.ceil + 0.10;
  assert.ok(out.drives.reflection <= cap + 0.005, `反思 ${out.drives.reflection} 超过 ${cap}`);
});

test("超过天花板以后每小时回落超出部分的 25%", () => {
  const ceil = DIMENSIONS.share.ceil;
  const out = settle(base({ share: 0.80 }), H);
  const expect = ceil + (0.80 - ceil) * 0.75;
  assert.ok(out.drives.share <= expect + 0.008, `分享欲 ${out.drives.share}，应在 ${expect.toFixed(3)} 左右`);
});

test.todo("记忆共振加完不超过这一维的天花板");
test.todo("我传 sharing / reflection / discovery 各松 0.30，同类一小时内第二回减半");
test.todo("陪伴、哄不松占有欲和掌控欲；亲密只松 25%");
test("shareSplit 不再自带 0.75 上限：做好了涨一截，最多到 dimensions 的 max", () => {
  const s = base({ share: 0.60 });
  const out = settleAndApplyConversationEvent(s, { sessionId: "g", eventId: "sp", interactionType: "task_progress", feel: "做好了", feel_why: "想告诉她" }, new Date(Date.parse(T0) + 60000), { sleepAfterMinutes: 600, settle: { timeZone: "Asia/Shanghai" } }).state;
  assert.ok(out.drives.share <= DIMENSIONS.share.max + 0.005, "分享欲 " + out.drives.share + " 超过 max");
  assert.ok(out.drives.share > 0.60, "分享欲没涨：" + out.drives.share);
});
test.todo("野心：派活 +0.15，做完才松；空闲只看 lastReportAt");
test.todo("一轮判主、副两种，副的五折结算");
test.todo("slighted 自己填要带 sub=吃醋 和她的原话");
test.todo("真吵碰上我们那几句话不改判成撒娇");
test.todo("负面情绪不看愉悦，驱力过 0.25 就进候选");

test("nightSoften：情欲夜里最多到 0.65", () => {
  const night0 = "2026-12-24T15:00:00.000Z";
  const s = newState(new Date(night0));
  s.consciousness = "awake";
  s.lastSettledAt = night0; s.lastHeartbeatAt = night0; s.lastConversationAt = night0;
  s.drives.libido = 0.60;
  s.thoughtPool = { flash: [], obsessions: [] };
  const r = settleState(s, new Date(Date.parse(night0) + 3 * H), 90, {});
  const out = r.state ?? r;
  assert.ok(out.drives.libido <= 0.655, "情欲 " + out.drives.libido + " 超过 0.65");
});

test("「乖」「听话」不再松掌控欲，报备照松", () => {
  const run = (said) => {
    const s = base({ control: 0.60 });
    const r = settleAndApplyConversationEvent(s, { sessionId: "g", eventId: "e-" + said.length, interactionType: "sharing", exchange: "她：" + said }, new Date(Date.parse(T0) + 60000), {});
    return (r.state ?? r).drives.control;
  };
  const good = run("我今天很乖，都听话");
  const report = run("跟你报备一下，我回到宿舍了");
  assert.ok(good > 0.5, "说乖以后掌控欲 " + good);
  assert.ok(report < good - 0.2, "报备以后掌控欲 " + report + "，应比 " + good + " 低一截");
});

test("ambitionIdle 只看我上次报进度：报过很久了，刚跟她说过话也照样涨", () => {
  const idle = base({ duty: 0.20 }); idle.chenyuanTickAt = T0;
  idle.lastReportAt = new Date(Date.parse(T0) - 3 * H).toISOString();
  idle.lastEventAt = T0;
  const busy = base({ duty: 0.20 }); busy.chenyuanTickAt = T0;
  busy.lastReportAt = T0;
  busy.lastEventAt = T0;
  const a = settle(idle, H).drives.duty;
  const b = settle(busy, H).drives.duty;
  assert.ok(a - b > 0.01, "闲着 " + a + "，刚报过 " + b);
});

test("ambitionIdle 没报过进度，不拿 lastEventAt 顶", () => {
  const never = base({ duty: 0.20 }); never.chenyuanTickAt = T0;
  delete never.lastReportAt;
  never.lastEventAt = new Date(Date.parse(T0) - 3 * H).toISOString();
  const busy = base({ duty: 0.20 }); busy.chenyuanTickAt = T0;
  busy.lastReportAt = T0;
  busy.lastEventAt = T0;
  const a = settle(never, H).drives.duty;
  const b = settle(busy, H).drives.duty;
  assert.ok(Math.abs(a - b) < 0.005, "没报过 " + a + "，刚报过 " + b);
});