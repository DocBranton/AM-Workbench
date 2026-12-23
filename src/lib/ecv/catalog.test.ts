import test from "node:test";
import assert from "node:assert/strict";
import { costBand, defaultScope, demoEquipment, demoLocations, filterEquipment, summarizeEquipment, summarizeWorkforce } from "./catalog.ts";
test("unit acquisition threshold is strict and unknown stays separate", () => {
  assert.equal(costBand(49999), "Under $50K");
  assert.equal(costBand(50000), "$50K and above");
  assert.equal(costBand(null), "Unknown");
});
test("scope applies location, process, acquisition cost and search together", () => {
  const rows = filterEquipment(demoEquipment, { ...defaultScope, location: "sample-a", process: "Additive manufacturing", cost: "Under $50K", query: "desktop" });
  assert.deepEqual(rows.map((r) => r.id), ["a1"]);
});
test("equipment totals count quantities and preserve unknown cost", () => {
  const totals = summarizeEquipment(demoEquipment);
  assert.equal(totals.units, 25);
  assert.equal(totals.under50k, 22);
  assert.equal(totals.unknown, 2);
  assert.equal(totals.processes.reduce((s, p) => s + p.units, 0), totals.units);
});
test("workforce totals are location aggregates, not equipment joins", () => {
  assert.deepEqual(summarizeWorkforce(demoLocations, "All"), { trained: 39, qualified: 16, instructors: 6 });
  assert.deepEqual(summarizeWorkforce(demoLocations, "sample-a"), { trained: 12, qualified: 5, instructors: 2 });
});
