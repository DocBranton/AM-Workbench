import assert from "node:assert/strict";
import test from "node:test";
import { initialRecords, filterRecords, summarizeRecords, exportRegister, EXPERIMENT_ID } from "./register.ts";

test("component register supports scoped search and sourcing filters", () => {
  assert.equal(filterRecords(initialRecords, "hardware", "Buy", EXPERIMENT_ID).length, 1);
  assert.equal(filterRecords(initialRecords, "hardware", "Make", EXPERIMENT_ID).length, 0);
  assert.equal(filterRecords(initialRecords, "", "All", "unrelated").length, 0);
});
test("component register counts and exports without implying qualification", () => {
  assert.deepEqual(summarizeRecords(initialRecords), { total: 3, buy: 1, make: 2, undecided: 0, reviewed: 0 });
  assert.deepEqual(JSON.parse(exportRegister(initialRecords)), { schemaVersion: 1, records: initialRecords });
});
