import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// lib/ files import each other without extensions (as Next expects); teach Node to find the .ts files.
register("data:text/javascript," + encodeURIComponent("export async function resolve(s, c, n) { if (s.startsWith('.') && !/\\.[a-z]+$/.test(s)) { try { return await n(s + '.ts', c); } catch {} } return n(s, c); }"), import.meta.url);

delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const policy = await import("../lib/aiPolicy.ts");
const { buildUser, buildJson, SYSTEM } = await import("../lib/prompt.ts");
const pause = await import("../lib/aiPause.ts");

const base = { kind: "snip", selected: ["2x + 6 = 14"], context: ["2x + 6 = 14"], mode: "standard" };

test("hint ladder: each answer already given moves one rung, and asking to skip moves one more", () => {
  assert.equal(policy.ladderStep([], "why?"), 0);
  assert.equal(policy.ladderStep(undefined, undefined), 0);
  assert.equal(policy.ladderStep([{ role: "user" }, { role: "assistant" }], "still lost"), 1);
  assert.equal(policy.ladderStep([{ role: "user" }, { role: "assistant" }], "just tell me"), 2);
  assert.equal(policy.ladderStep(Array(10).fill({ role: "assistant" }), "idk"), 3);
});

test("hints only: the first answer is a nudge that asks for an attempt, not a solution", () => {
  const text = buildUser({ ...base, policy: { level: "hints", step: 0 } });
  assert.match(text, /Do NOT explain or solve/);
  assert.match(text, /try first/);
  assert.doesNotMatch(text, /rung 4/);
});

test("hints only: only the last rung allows a full answer, and it asks the student to try one", () => {
  const rung = (step) => buildUser({ ...base, policy: { level: "hints", step } });
  assert.match(rung(1), /Do NOT give the answer/);
  assert.match(rung(2), /only the single next step/);
  assert.match(rung(3), /may now explain or solve/);
  assert.match(rung(3), /try/);
});

test("explain freely adds a try-it-yourself question; no room means no policy at all", () => {
  assert.match(buildUser({ ...base, policy: { level: "free", step: 0 } }), /try themselves/);
  const solo = buildUser(base);
  assert.doesNotMatch(solo, /Hint-only mode/);
  assert.doesNotMatch(solo, /try themselves/);
});

test("catch-up, summaries and teacher tools are not put on the ladder", () => {
  for (const kind of ["catchup", "clarify", "summarize"]) {
    assert.doesNotMatch(buildUser({ ...base, kind, policy: { level: "hints", step: 0 } }), /Hint-only mode/);
  }
});

test("hints only holds back the solution in graph and visualize, but not in free mode or quiz", () => {
  assert.match(buildJson({ ...base, kind: "graph", policy: { level: "hints", step: 0 } }), /leave out any label/);
  assert.match(buildJson({ ...base, kind: "visual", policy: { level: "hints", step: 0 } }), /Do not reach the final answer/);
  assert.doesNotMatch(buildJson({ ...base, kind: "graph", policy: { level: "free", step: 0 } }), /Hints-only/);
  assert.doesNotMatch(buildJson({ ...base, kind: "quiz", policy: { level: "hints", step: 0 } }), /Hints-only/);
});

test("the signed room signal: paused is exact, the level defaults to hints, malformed rows are ignored", () => {
  assert.deepEqual(policy.parseAiSignal('{"paused":true,"ts":5}'), { paused: true, ts: 5, level: "hints" });
  assert.deepEqual(policy.parseAiSignal('{"paused":false,"ts":6,"level":"free"}'), { paused: false, ts: 6, level: "free" });
  assert.equal(policy.parseAiSignal('{"paused":"yes","ts":7}').paused, false);
  assert.equal(policy.parseAiSignal("not json"), undefined);
  assert.equal(policy.parseAiSignal('{"paused":true}'), undefined);
});

test("without Supabase a room is not paused and defaults to hints only", async () => {
  assert.deepEqual(await pause.roomAiState("123456"), { paused: false, level: "hints" });
  assert.equal(await pause.isRoomAiPaused("123456"), false);
});

test("the assistant is told not to invent, to say when it can't read, and not to use names", () => {
  assert.match(SYSTEM, /Never invent facts, steps or citations/);
  assert.match(SYSTEM, /cannot read the handwriting/);
  assert.match(SYSTEM, /student's name/);
});

test("the Show me more button moves one rung up and counts as a skip", () => {
  assert.equal(policy.isSkip("Show me more help"), true);
  assert.equal(policy.isSkip("why does 6 move over?"), false);
  assert.equal(policy.ladderStep([{ role: "user" }, { role: "assistant" }], "Show me more help"), 2);
});

test("hint and full-answer events never count as questions or concepts needing attention", async () => {
  const { computeRows } = await import("../lib/insights.ts");
  const state = { blocks: [{ id: "b1", topicId: "t1", content: "2x + 6 = 14" }], topics: [{ id: "t1", title: "Linear" }] };
  const ev = (kind, sid) => ({ id: kind + sid, sid, kind, blockId: "b1", topicId: "t1", ts: Date.now() });
  const out = computeRows(state, [ev("ask", "a"), ev("hint", "a"), ev("full", "b"), ev("hint", "c")]);
  assert.equal(out.totalAsks, 1);
  assert.equal(out.rows.length, 1);
  assert.equal(out.rows[0].students, 1);
});
