import test from "node:test";
import assert from "node:assert/strict";
import { advance, blankDraft, createRequest, demoRequests, summarize, transitions } from "./workflow.ts";
const at = "2026-12-22T12:00:00.000Z";
test("RSO request starts unassigned in review", () => {
  const r = createRequest(blankDraft, "test", at);
  assert.equal(r.status, "New");
  assert.equal(r.destination, null);
  assert.throws(() => createRequest({...blankDraft, destination:"Sample Fabrication Shop"}, "test", at));
  assert.throws(() => advance(r, "Completed", at));
});
test("direct collaboration selects a different receiving organization", () => {
  assert.throws(() => createRequest({...blankDraft, pathway:"Direct collaboration"}, "test", at));
  assert.throws(() => createRequest({...blankDraft, pathway:"Direct collaboration", destination:blankDraft.origin}, "test", at));
  const r = createRequest({...blankDraft, pathway:"Direct collaboration", destination:"Sample Fabrication Shop"}, "test", at);
  assert.equal(r.status, "Routed");
  assert.ok(transitions(r).includes("Accepted"));
  assert.throws(() => advance(r, "Completed", at));
});
test("receiving organization acceptance and completion are separate", () => {
  let r = createRequest(blankDraft, "test", at);
  r = advance(r, "Assessing", at);
  assert.throws(() => advance(r, "Routed", at));
  r = advance(r, "Routed", at, "Sample Fabrication Shop");
  r = advance(r, "Accepted", at);
  r = advance(r, "Completed", at);
  assert.equal(r.history.length, 5);
  assert.equal(r.history[3]?.actor, "Receiving organization (demo)");
  assert.deepEqual(transitions(r), []);
});
test("redirect clears destination and retains prior routing history", () => {
  let r = createRequest({...blankDraft, pathway:"Direct collaboration", destination:"Sample Fabrication Shop"}, "test", at);
  r = advance(r, "Redirected", at);
  assert.equal(r.destination, null);
  assert.equal(r.history[0]?.destination, "Sample Fabrication Shop");
  r = advance(r, "Routed", at, "Sample Training Center");
  assert.equal(r.destination, "Sample Training Center");
});
test("demand analytics count requests once across status, gap and pathway", () => {
  const counts = summarize(demoRequests);
  assert.equal(counts.total, 3);
  for (const entries of [counts.byStatus, counts.byGap, counts.byPathway]) {
    assert.equal(entries.reduce((sum, e) => sum + e.count, 0), counts.total);
  }
});
