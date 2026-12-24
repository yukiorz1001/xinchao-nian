import test from 'node:test';
import assert from 'node:assert/strict';
import { settleState, newState } from '../src/engine.js';

function withObsession(level) {
  const s = newState(new Date('2026-09-13T04:00:00Z'));
  s.consciousness = 'awake';
  s.lastSettledAt = '2026-09-13T04:00:00.000Z';
  s.lastHeartbeatAt = s.lastSettledAt; s.lastConversationAt = s.lastSettledAt;
  s.drives.reflection = level;
  s.thoughtPool = { flash: [], obsessions: [{ key: 'reflection', text: 'x', intensity: 0.9, feedbacks: 0 }] };
  return s;
}

// 12-24 大调：念头回推上限从固定 0.85 改成「这一维天花板 +0.10，最高 0.85」。反思天花板 0.42，最多推到 0.52。
test("3.3.6 念头回推不越过 天花板+0.10（最高 0.85）", () => {
  const now = new Date("2026-09-13T04:01:00Z");
  const high = settleState(withObsession(0.95), now, 90, {});
  assert.ok((high.state ?? high).drives.reflection <= 0.95, "已经很高就不推");
  const mid = settleState(withObsession(0.80), now, 90, {});
  assert.ok((mid.state ?? mid).drives.reflection <= 0.80, "超过上限的不再往上推");
  const low = settleState(withObsession(0.40), now, 90, {});
  const v = (low.state ?? low).drives.reflection;
  assert.ok(v > 0.45 && v <= 0.525, "低的时候照推，但停在 0.52：" + v);
});
