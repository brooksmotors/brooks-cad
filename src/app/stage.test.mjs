import test from "node:test";
import assert from "node:assert/strict";
import { clean, versionLabel, currentStep, statusText, eisenPrompt, emptyStage } from "./stage.mjs";

test("version label: 0.n while building, 1.0 at the first good print, then 1.1", () => {
  assert.equal(versionLabel(3, null), "0.3");
  assert.equal(versionLabel(4, 4), "1.0");
  assert.equal(versionLabel(2, 4), "0.2");
  assert.equal(versionLabel(6, 4), "1.2");
});
test("clean keeps only known choices and numbers", () => {
  const s = clean({ eisen: { materiaal: "PETG", kleur: "Roze" , x: "y" }, kg: "2,5 kg!", eisenDone: true, released: 3 });
  assert.deepEqual(s.eisen, { materiaal: "PETG" });
  assert.equal(s.kg, "2,5");
  assert.equal(s.released, 3);
  assert.deepEqual(clean(null), emptyStage());
});
test("current step follows the data", () => {
  const st = emptyStage();
  assert.equal(currentStep({ hasInput: false, hasModel: false, stage: st }), 0);
  assert.equal(currentStep({ hasInput: true, hasModel: false, stage: st }), 1);
  assert.equal(currentStep({ hasInput: true, hasModel: true, stage: st }), 2);
  assert.equal(currentStep({ hasInput: true, hasModel: true, stage: { ...st, eisenDone: true } }), 3);
  assert.equal(currentStep({ hasInput: true, hasModel: true, stage: { ...st, eisenDone: true, checkDone: true } }), 4);
  assert.equal(currentStep({ hasInput: true, hasModel: true, stage: { ...st, released: 2 } }), 5);
});
test("status line says who is on turn", () => {
  assert.match(statusText(0, "0.1", false).title, /foto of maat/i);
  assert.equal(statusText(2, "0.3", true).title, "Kees is bezig");
});
test("eisen prompt carries the locks and the load", () => {
  const p = eisenPrompt("Beugel", { ...emptyStage(), eisen: { sterkte: "Draagt gewicht" }, kg: "2" });
  assert.match(p, /belasting 2 kg/);
  assert.match(p, /Verzin geen maten/);
});
