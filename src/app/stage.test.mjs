import test from "node:test";
import assert from "node:assert/strict";
import { clean, versionLabel, currentStep, stepTitle, eisenLines, emptyStage, vast, vastLine, EISEN, WEET, fileFor } from "./stage.mjs";

test("version label: 0.n while building, 1.0 at the first good print, then 1.1", () => {
  assert.equal(versionLabel(3, null), "0.3");
  assert.equal(versionLabel(4, 4), "1.0");
  assert.equal(versionLabel(2, 4), "0.2");
  assert.equal(versionLabel(6, 4), "1.2");
});
test("clean keeps only known choices and numbers", () => {
  const s = clean({ eisen: { materiaal: "PETG", kleur: "Roze" , x: "y" }, proef: "2", released: 3 });
  assert.equal(s.proef, null);
  assert.deepEqual(s.eisen, { materiaal: "PETG" });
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
test("every step has words, and the choices go along to Kees", () => {
  for (let i = 0; i <= 4; i++) assert.ok(stepTitle(i));
  assert.deepEqual(eisenLines({ ...emptyStage(), eisen: { gebruik: "Buiten" } }), ["- Gebruik: Buiten"]);
});

test("a material is enough to print; the rest is the script's own choice; the saved print keeps its own file and choices", () => {
  const e = { materiaal: "ASA", kwaliteit: "Fijn (duurt langer)", afwerking: "Lederlook", aantal: "2", wanden: "4", vulling: "40%", gebruik: "Buiten", kant: "Boven" };
  assert.deepEqual(vast(e), { materiaal: "ASA", wanden: 4, vulling: 40, laag: "0.16", leder: true, aantal: 2, kant: "boven", type: "buiten" });
  assert.equal(vastLine(/** @type {any} */ (vast(e))), "ASA, fijn, lederlook, 4 wanden, 40% vulling, mooie kant boven, 2 keer");
  assert.equal(vastLine(/** @type {any} */ (vast({ materiaal: "PLA", wanden: "Standaard", kwaliteit: "Normaal" }))), "PLA");
  assert.equal(vast({ ...e, materiaal: "Kies" }), null); assert.equal(vast({}), null);
  for (const r of EISEN) for (const o of r.options) assert.ok(r.key === "materiaal" || vast({ materiaal: "PLA", [r.key]: o })); // every option can be printed
  assert.deepEqual(clean({ bewaard: { v: 1, file: "a.3mf", eisen: e } }).bewaard, { v: 1, file: "a.3mf", eisen: e });
  assert.equal(clean({ bewaard: { v: 1, file: "../a.3mf", eisen: e } }).bewaard, null);
  assert.equal(clean({ bewaard: { v: 1, file: "a.3mf", eisen: {} } }).bewaard, null);
});

const V = (/** @type {number} */ n, /** @type {string[]} */ threemf, status = "concept") => ({ n, status, files: { threemf } });
test("a fit counts for one file in one material; a new version has to be tried again, the old fit is only named", () => {
  const st = clean({ past: { ASA: [{ v: 1, file: "b.3mf" }], Goud: [{ v: 1, file: "b.3mf" }], PLA: [{ v: 1, file: "../b.3mf" }] } });
  assert.deepEqual(st.past, { ASA: [{ v: 1, file: "b.3mf" }] });
  const one = [V(1, ["a.3mf", "b.3mf"])], two = [...one, V(2, ["c.3mf"])];
  assert.deepEqual(fileFor(one, st, "ASA"), { pick: { v: 1, file: "b.3mf" }, fits: true, older: null });
  assert.deepEqual(fileFor(one, st, "ASA-CF08"), { pick: { v: 1, file: "a.3mf" }, fits: false, older: null }); // ASA says nothing about ASA-CF08
  assert.deepEqual(fileFor(two, st, "ASA"), { pick: { v: 2, file: "c.3mf" }, fits: false, older: { v: 1, file: "b.3mf" } });
  const own = clean({ ...st, kies: { v: 1, file: "a.3mf", model: 1 } });
  assert.deepEqual(fileFor(one, own, "ASA").pick, { v: 1, file: "a.3mf" }); assert.equal(fileFor(one, own, "ASA").fits, false);
  assert.deepEqual(fileFor(two, own, "ASA").pick, { v: 2, file: "c.3mf" }); // his pick was made before the new version came
  assert.equal(fileFor([V(1, ["a.3mf"], "ingepakt")], st, "ASA").pick, null);
});
test("what is told about a material belongs to a material that can be picked", () => { for (const m of Object.keys(WEET)) assert.ok(EISEN[0].options.includes(m)); });
