import assert from "node:assert/strict";
import test from "node:test";
import { ModelClient } from "../src/model-client.js";

function fake(obj) {
  const m = new ModelClient({ enabled: true, apiKey: "k", name: "m", maxOutputTokens: 200 });
  m.request = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(obj) } }] }) });
  return m;
}

test("她派活：duty_assigned true 带出 dutyAssigned", async () => {
  const r = await fake({ type: "task_progress", tone: "focused", warmth: 0.6, tension: 0.1, duty_assigned: true }).classifyInteraction("她说：先生去把测试补上 他回：好");
  assert.equal(r.dutyAssigned, true);
});

test("没派活：dutyAssigned 是 false", async () => {
  const r = await fake({ type: "companionship", tone: "warm", warmth: 0.6, tension: 0.1 }).classifyInteraction("她说：在干嘛 他回：在想你");
  assert.equal(r.dutyAssigned, false);
});