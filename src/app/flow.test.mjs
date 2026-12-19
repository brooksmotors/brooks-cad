// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { DEURBAK, nowIndex, advance, back, clean } from "./flow.mjs";

test("the deurbak route has seven steps, the first is done and the second is current", () => {
  assert.equal(DEURBAK.length, 7);
  assert.equal(nowIndex(DEURBAK), 1);
});
test("advance moves the current step on, back undoes it", () => {
  const a = advance(DEURBAK);
  assert.equal(nowIndex(a), 2);
  assert.equal(nowIndex(back(a)), 1);
  assert.equal(DEURBAK[1].done, false, "input is not changed");
});
test("all done = no current step; clean drops junk", () => {
  let s = DEURBAK; for (let i = 0; i < 9; i++) s = advance(s);
  assert.equal(nowIndex(s), -1);
  assert.deepEqual(clean([{ title: "" }, { title: "ok", done: "yes" }]), [{ title: "ok", says: "", done: false }]);
});
