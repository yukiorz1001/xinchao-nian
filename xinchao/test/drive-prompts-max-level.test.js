import test from "node:test";
import assert from "node:assert/strict";
import { pickDrivePrompt } from "../src/drive-prompts.js";

// 12-24：驱力提示判档读 max：顶到 max 才算涌，过了 ceil 没到 max 不提（除非两小时里明显在涨）；反思不再单独补丁
const TZ = "Asia/Shanghai";
const at = (s) => new Date(s + "+08:00");
const prompts = { hints: { share: "有话想说。", reflection: "想回头看看。" }, held: [], footer: "今天第 {n} 次。" };
const base = (drives) => ({ drives: { possess: 0.3, monitor: 0.3, share: 0.3, libido: 0.1, ...drives }, driveTrail: [], satisfactionPlateaus: {} });
const pick = (d) => pickDrivePrompt(base(d), null, prompts, at("2026-10-15T10:00:00"), { timeZone: TZ });

test("分享欲 0.62 过了 ceil 没到 max：不算涌，不提", () => {
  assert.notEqual(pick({ share: 0.62 }).drive, "share");
});

test("分享欲顶到 max 0.70：涌，提", () => {
  const r = pick({ share: 0.70 });
  assert.equal(r.drive, "share");
  assert.match(r.text, /分享欲（涌）/);
});

test("反思 0.50 没到 max：不提；顶到 0.55：提", () => {
  assert.notEqual(pick({ reflection: 0.50 }).drive, "reflection");
  assert.equal(pick({ reflection: 0.55 }).drive, "reflection");
});