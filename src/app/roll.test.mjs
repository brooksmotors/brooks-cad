// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { kindOf, parseLabel } from "./roll.mjs";

test("takes what was read, leaves the rest empty", () => {
  const r = parseLabel('Hier: {"brand":"Polymaker","material":"PPS-GF20","colour":"","weight_g":"500","nozzle":"310-350°C","bed":null}');
  assert.deepEqual([r.brand, r.material, r.colour, r.weightG, r.nozzle, r.bed], ["Polymaker", "PPS-GF20", "", 500, "310-350°C", ""]);
  assert.equal(parseLabel("geen idee").ok, false);
  assert.equal(parseLabel('{"weight_g":1}').weightG, null);
});

test("a kind only on a clear match", () => {
  const kinds = ["pla", "asa", "pps-gf", "petg"];
  assert.equal(kindOf("PPS-GF20", kinds), "pps-gf");
  assert.equal(kindOf("PLA+", kinds), "pla");
  assert.equal(kindOf("ASA-CF08", kinds), "");
  assert.equal(kindOf("PLA-CF", kinds), "");
});
