// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { GUIDES, guideFor, nozzleProblem } from "./load-guide.mjs";
import { EISEN } from "./stage.mjs";

test("a manual belongs to a material that can be picked, and names its sources", () => {
  for (const g of GUIDES) { assert.ok(EISEN[0].options.includes(g.key)); assert.ok(g.sources.length && g.sources.every((s) => s.startsWith("https://"))); }
});
test("found in a spool's name, never on a material that only looks like it", () => {
  assert.equal(guideFor("Polymaker Fiberon ASA-CF08 Desert Sand")?.key, "ASA-CF08");
  assert.equal(guideFor("ASA-CF08 · Desert Sand")?.loose, true);
  assert.equal(guideFor("PPS-GF20")?.loose, false);
  for (const x of ["ASA", "PolyLite ASA zwart", "PLA-CF", "", null]) assert.equal(guideFor(x), null);
});
test("the holder follows the nozzle: upper = right, lower = left", () => {
  const text = (/** @type {string | null} */ side) => guideFor("ASA-CF08", side)?.steps.map((s) => s.text).join(" ") ?? "";
  assert.match(text(null), /bovenste spoelhouder.*rechter nozzle.*korte slang.*bovenste ingang/);
  assert.match(text("links"), /onderste spoelhouder.*linker nozzle.*lange slang.*onderste ingang/);
  assert.doesNotMatch(text("rechts"), /[{}]/);
});
test("the nozzle in the printer: right one passes, wrong one is named, unknown blocks nothing", () => {
  const n = (/** @type {string} */ type, maat = 0.4) => [{ kant: "rechts", type, maat }];
  assert.equal(nozzleProblem("ASA-CF08", n("HS01")), null); // as read from the printer on 22 Dec
  assert.match(nozzleProblem("ASA-CF08", n("HS00")) ?? "", /roestvrij staal/);
  assert.match(nozzleProblem("ASA-CF08", n("HH01")) ?? "", /high-flow/);
  assert.match(nozzleProblem("PLA", n("HS01", 0.6)) ?? "", /0,6 mm.*0,4 mm/);
  for (const ok of [nozzleProblem("PLA", n("HS00")), nozzleProblem("PPS-GF20", n("HH01")), nozzleProblem("ASA-CF08", n("??")), nozzleProblem("ASA-CF08", undefined), nozzleProblem("ASA-CF08", n("HS00"), "links")]) assert.equal(ok, null);
});
