import assert from "node:assert/strict";
import test from "node:test";
import { emotionTarget, emotionSummary } from "../src/emotion.js";
import { newState } from "../src/engine.js";

// 12-24：暖心把愉悦最多往上拉 0.15；负面情绪不看愉悦高不高
test("暖心满格，愉悦目标只比基线高 0.15", () => {
  const t = emotionTarget({ warm: 1 });
  assert.ok(Math.abs(t.valence - 0.70) < 0.001, String(t.valence));
});

test("愉悦很高的时候吃醋照样显示", () => {
  const s = newState(new Date("2026-12-24T12:00:00.000Z"));
  s.drives.jealous = 0.5;
  s.emotion.valence = 0.8; s.emotion.arousal = 0.4;
  assert.equal(emotionSummary(s, new Date("2026-12-24T12:01:00.000Z")).shown, "吃醋");
});

test("愉悦很高的时候委屈照样显示", () => {
  const s = newState(new Date("2026-12-24T12:00:00.000Z"));
  s.drives.wronged = 0.5;
  s.emotion.valence = 0.8; s.emotion.arousal = 0.4;
  assert.equal(emotionSummary(s, new Date("2026-12-24T12:01:00.000Z")).shown, "委屈");
});