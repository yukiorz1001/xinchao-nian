import assert from "node:assert/strict";
import test from "node:test";
import { checkSelfSlighted } from "../src/interaction-rules.js";

// 12-24：他自己填 slighted，要带 sub 和她那句原话，过一遍同样的门
test("吃醋带原话：放行", () => {
  const r = checkSelfSlighted({ sub: "吃醋", herWords: "那个AI好会说话哦" });
  assert.equal(r.ok, true);
  assert.equal(r.sub, "吃醋");
});

test("没带 sub：拦", () => {
  assert.equal(checkSelfSlighted({ herWords: "那个AI好会说话哦" }).why, "no_sub");
});

test("没带原话：拦", () => {
  assert.equal(checkSelfSlighted({ sub: "吃醋" }).why, "no_her_words");
});

test("原话是日常告别：拦", () => {
  const r = checkSelfSlighted({ sub: "被晾着", herWords: "我先去洗澡啦" }, { recent: [{ type: "sharing", at: Date.now() }] });
  assert.equal(r.ok, false);
});