// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { compactLog, MAX, KEEP } from "./compact.mjs";

const mk = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => ({ cls: i % 2 ? "ai" : "me", text: "t" + i }));

test("short chats stay as they are", () => {
  assert.equal(compactLog(mk(10)).length, 10);
});
test("long chats collapse into one summary plus the latest", () => {
  const out = compactLog(mk(MAX + 10));
  assert.equal(out.length, KEEP + 1);
  assert.equal(out[0].cls, "summary");
  assert.match(out[0].text, /• t0/);
  assert.equal(out.at(-1)?.text, "t" + (MAX + 9));
});
test("a summary is carried on and long text is capped", () => {
  const out = compactLog([{ cls: "ai", text: "x".repeat(9000) }]);
  assert.ok((out[0]?.text.length ?? 0) < 4100);
  const twice = compactLog([...compactLog(mk(MAX + 10)), ...mk(MAX)]);
  assert.equal(twice[0].cls, "summary");
  assert.equal(twice.length, KEEP + 1);
});
