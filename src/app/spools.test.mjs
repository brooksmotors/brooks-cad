import test from "node:test";
import assert from "node:assert/strict";
import { parseGrams, deduct, spoolKey } from "./spools.mjs";

test("typed weights: comma ok, range checked", () => {
  assert.equal(parseGrams("742,5"), 742.5);
  assert.equal(parseGrams("-1"), null);
  assert.equal(parseGrams("abc"), null);
  assert.equal(parseGrams(20000), null);
});
test("deduct: subtracts, never below 0, needs a number first", () => {
  assert.equal(deduct({ grams: 100, at: "t" }, "47")?.grams, 53);
  assert.equal(deduct({ grams: 10, at: "t" }, 47)?.grams, 0);
  assert.equal(deduct(undefined, 5), null);
  assert.equal(deduct({ grams: 10, at: "t" }, "x"), null);
});
test("key: sku first", () => { assert.equal(spoolKey({ sku: "A", name: "B" }), "A"); assert.equal(spoolKey({ name: "B" }), "B"); });
