import test from "node:test";
import assert from "node:assert/strict";
import { clean, versionLabel, currentStep, stepTitle, eisenLines, emptyStage, vast, vastLine } from "./stage.mjs";

test("version label: 0.n while building, 1.0 at the first good print, then 1.1", () => {
  assert.equal(versionLabel(3, null), "0.3");
  assert.equal(versionLabel(4, 4), "1.0");
  assert.equal(versionLabel(2, 4), "0.2");
  assert.equal(versionLabel(6, 4), "1.2");
});
test("clean keeps only known choices and numbers", () => {
  const s = clean({ eisen: { materiaal: "PETG", kleur: "Roze" , x: "y" }, kg: "2,5 kg!", proef: "2", released: 3 });
  assert.equal(s.proef, null);
  assert.deepEqual(s.eisen, { materiaal: "PETG" });
  assert.equal(s.kg, "2,5");
  assert.equal(s.released, 3);
  assert.deepEqual(clean(null), emptyStage());
});
test("current step follows the data", () => {
  const st = emptyStage();
  assert.equal(currentStep({ hasDesign: false, model: 0, stage: st }), 0);
  assert.equal(currentStep({ hasDesign: true, model: 0, stage: st }), 1);
  assert.equal(currentStep({ hasDesign: true, model: 2, stage: st }), 2);
  assert.equal(currentStep({ hasDesign: true, model: 2, stage: { ...st, proef: 2 } }), 3);
  assert.equal(currentStep({ hasDesign: true, model: 2, stage: { ...st, proef: 2, released: 2 } }), 4);
});
test("a newer design needs its own test print again", () => {
  const st = { ...emptyStage(), proef: 2, released: 2 };
  assert.equal(currentStep({ hasDesign: true, model: 3, stage: st }), 2);
});
test("every step has words, and the chosen requirements carry the load", () => {
  for (let i = 0; i <= 4; i++) assert.ok(stepTitle(i));
  assert.deepEqual(eisenLines({ ...emptyStage(), eisen: { sterkte: "Draagt gewicht" }, kg: "2" }), ["- Sterkte: Draagt gewicht (belasting 2 kg)"]);
});

test("fixed settings only when every choice is made; the saved print keeps its own file and choices", () => {
  const e = { materiaal: "ASA", wanden: "4", vulling: "40%", gebruik: "Buiten", kant: "Boven" };
  assert.deepEqual(vast(e), { materiaal: "ASA", wanden: 4, vulling: 40, kant: "boven", type: "buiten" });
  assert.equal(vastLine(/** @type {any} */ (vast(e))), "ASA, 4 wanden, 40% vulling, mooie kant boven");
  assert.equal(vast({ ...e, wanden: "Kees kiest" }), null); assert.equal(vast({ ...e, materiaal: "Kees adviseert" }), null);
  assert.deepEqual(clean({ bewaard: { v: 1, file: "a.3mf", eisen: e } }).bewaard, { v: 1, file: "a.3mf", eisen: e });
  assert.equal(clean({ bewaard: { v: 1, file: "../a.3mf", eisen: e } }).bewaard, null);
  assert.equal(clean({ bewaard: { v: 1, file: "a.3mf", eisen: { materiaal: "ASA" } } }).bewaard, null);
});
