import test from "node:test";
import assert from "node:assert/strict";
import { looksCad } from "./cad-folder.mjs";

test("CAD names and files count", () => {
  assert.ok(looksCad("fusion-tests", []));
  assert.ok(looksCad("adapter", ["plate.3mf"]));
  assert.ok(looksCad("x", ["a.STL"]));
});
test("other projects do not", () => {
  assert.equal(looksCad("awl-recepten", ["recept.md", "a.png"]), false);
  assert.equal(looksCad("brooks-motors-app", ["package.json"]), false);
});
test("blueprint is not a print project", () => {
  assert.equal(looksCad("bm-blueprint-inspiration", ["a.png"]), false);
  assert.equal(looksCad("bambu-tests", []), true);
});
