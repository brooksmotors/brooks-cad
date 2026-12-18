import test from "node:test";
import assert from "node:assert/strict";
import { parseStatus } from "./status.mjs";

test("plain and fenced JSON parse", () => {
  assert.deepEqual(parseStatus('{"a":1}'), { a: 1 });
  assert.deepEqual(parseStatus('Hier:\n```json\n{"a":2}\n```'), { a: 2 });
});
test("garbage gives null", () => {
  assert.equal(parseStatus("geen json"), null);
});
