import { test } from "node:test";
import assert from "node:assert/strict";
import { shownDrives } from "../src/engine.js";
import * as dm from "../src/dimensions.js";
const D = dm.DIMENSIONS ?? dm.default;

test("此刻按超出天花板多少排，不按绝对值", () => {
  const drives = { possess: D.possess.ceil, own: D.own.ceil + 0.15, libido: D.libido.ceil + 0.05, wronged: 0.30 };
  const out = shownDrives({ drives }, 3);
  assert.equal(out[0].key, "own");
  assert.equal(out[1].key, "libido");
  assert.ok(out.some((d) => d.key === "wronged"), "负面过线照样显示");
  assert.ok(out.every((d) => !("over" in d)));
});

test("想黏着她、占有欲夜里不再降速", () => {
  assert.equal(D.possess.nightMul, undefined);
  assert.equal(D.own.nightMul, undefined);
});