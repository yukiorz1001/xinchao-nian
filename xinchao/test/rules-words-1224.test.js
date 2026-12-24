import assert from "node:assert/strict";
import test from "node:test";
import { guardTag } from "../src/interaction-rules.js";

// 12-24：狠话加 不要你了/随便你/找别的主人；难受加 生理期/熬夜/好冷/冻
const now = Date.now();
const close = [{ type: "affection", at: now - 60000 }];
const fight = (u) => guardTag({ type: "conflict", tension: 0.3 }, u, { recent: close, now }).type;
const hurt = (u) => guardTag({ type: "empathy", sub: "心疼", closeness: "her" }, u, { now }).type;

test("刚亲完说这几句，仍算真吵", () => {
  assert.equal(fight("随便你"), "conflict");
  assert.equal(fight("不要你了"), "conflict");
  assert.equal(fight("我去找别的主人"), "conflict");
});

test("刚亲完一句轻嫌弃，照旧当撒娇", () => {
  assert.equal(fight("哼 坏蛋"), "affection");
});

test("她说这几样，算她真难受", () => {
  assert.equal(hurt("我生理期来了"), "empathy");
  assert.equal(hurt("昨晚熬夜到三点"), "empathy");
  assert.equal(hurt("宿舍好冷"), "empathy");
  assert.equal(hurt("手冻僵了"), "empathy");
});