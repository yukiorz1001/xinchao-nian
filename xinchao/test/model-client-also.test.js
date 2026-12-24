import assert from "node:assert/strict";
import test from "node:test";
import { ModelClient } from "../src/model-client.js";

function fake(obj) {
  const m = new ModelClient({ enabled: true, apiKey: "k", name: "m", maxOutputTokens: 200 });
  m.request = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(obj) } }] }) });
  return m;
}

test("also_type 合法就带出 alsoType", async () => {
  const r = await fake({ type: "task_progress", also_type: "affection", tone: "warm", warmth: 0.7, tension: 0.1 }).classifyInteraction("她说：先生去改 亲亲 他回：好");
  assert.equal(r.alsoType, "affection");
});

test("also_type 是 conflict 不收", async () => {
  const r = await fake({ type: "companionship", also_type: "conflict", tone: "neutral", warmth: 0.5, tension: 0.3 }).classifyInteraction("她说：哦 他回：怎么了");
  assert.equal(r.alsoType, null);
});

test("also_type 跟 type 一样不收", async () => {
  const r = await fake({ type: "sharing", also_type: "sharing", tone: "warm", warmth: 0.6, tension: 0 }).classifyInteraction("她说：今天下雨 他回：带伞没");
  assert.equal(r.alsoType, null);
});