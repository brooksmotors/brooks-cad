// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { normalize, newMeasure, setValue, addNote, addCircle, changesPrompt, changed, current, addModelMeasures } from "./drawing.mjs";

const fresh = () => normalize({});

test("a measure keeps every step: old value, new value, who", () => {
  const d = fresh();
  const id = newMeasure(d, "Been (links)", 10, 20, 14.7, "3MF", "t1");
  assert.equal(setValue(d, id, 14.6, "jij", "t2"), true);
  assert.equal(setValue(d, id, 14.6, "jij", "t3"), false, "same value is no step");
  assert.deepEqual(d.measures[0].history.map((h) => h.value), [14.7, 14.6]);
  assert.equal(current(d.measures[0]), 14.6);
  assert.equal(changed(d).length, 1);
});

test("bad input is refused, not stored", () => {
  const d = fresh();
  const id = newMeasure(d, "Gat", 5, 5, 4.3, "3MF");
  assert.equal(setValue(d, id, NaN), false);
  assert.equal(setValue(d, id, -2), false);
  assert.equal(setValue(d, "zzz", 3), false);
  assert.equal(addNote(d, "   ", 1, 1, undefined), null);
});

test("normalize clamps positions and drops broken entries", () => {
  const d = normalize({ image: 5, measures: [{ id: "m1", label: "x", x: 400, y: -3, history: [{ value: 1, from: "a", at: "t" }] }, { id: "m2", history: [] }, { label: "no id", history: [{ value: 1 }] }], circles: [{ id: "c1", x: 50, y: 50, r: 900 }] });
  assert.equal(d.image, null);
  assert.equal(d.measures.length, 1);
  assert.deepEqual([d.measures[0].x, d.measures[0].y], [100, 0]);
  assert.equal(d.circles[0].r, 50);
});

test("Kees gets only what changed and what was noted", () => {
  const d = fresh();
  const a = newMeasure(d, "Been (links)", 10, 20, 14.7, "3MF");
  newMeasure(d, "Breed", 50, 90, 146, "3MF");
  setValue(d, a, 14.6);
  addNote(d, "gat te krap", 80, 90, a);
  addCircle(d, 80, 90, 4);
  const p = changesPrompt(d, "Innocenti deurbak", 1);
  assert.match(p, /Been \(links\): 14.7 -> 14.6 mm/);
  assert.doesNotMatch(p, /Breed/);
  assert.match(p, /Been \(links\): gat te krap/);
  assert.match(p, /KOPIE/);
  assert.match(p, /v2/);
});

test("model measures: added once, the same model changes nothing, a new model is a step 'model'", () => {
  const d = fresh();
  const m = [{ label: "Lengte (uit model)", value: 193 }, { label: "Breedte (uit model)", value: 146 }, { label: "Dikte (uit model)", value: 6 }];
  assert.equal(addModelMeasures(d, m), 3);
  assert.equal(addModelMeasures(d, m), 0, "exact match: nothing to do");
  assert.equal(d.measures[0].history[0].from, "model");
  m[2].value = 5.4;
  assert.equal(addModelMeasures(d, m), 1);
  assert.deepEqual(d.measures[2].history.map((h) => [h.value, h.from]), [[6, "model"], [5.4, "model"]]);
});

test("a change that came from the model is not an ask to change the model", () => {
  const d = fresh();
  const id = newMeasure(d, "Dikte", 5, 5, 6, "model");
  setValue(d, id, 5.4, "model");
  assert.equal(changed(d).length, 0);
  setValue(d, id, 5.2, "jij");
  assert.equal(changed(d).length, 1);
});
