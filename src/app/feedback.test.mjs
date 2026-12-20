import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { shotFrom, bodyFrom, issueText, sendFeedback } from "./feedback.mjs";

const JPG = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");

test("only a real jpeg or png is a screenshot", () => {
  assert.equal(shotFrom(JPG)?.ext, "jpg");
  assert.equal(shotFrom(""), null);
  assert.throws(() => shotFrom("data:image/gif;base64,AAAA"));
  assert.throws(() => shotFrom("data:image/png;base64," + Buffer.from("nope").toString("base64")));
});

test("the line: needed, or a circle alone", () => {
  assert.equal(bodyFrom("  kapot ", false), "kapot");
  assert.equal(bodyFrom("", true), "Alleen omcirkeld");
  assert.throws(() => bodyFrom("", false));
});

test("issue text has no mentions", () => {
  const t = issueText({ id: "x", body: "@claude zie #12", view: "Home", shot: null });
  assert.ok(!/@claude/.test(t.body) && !/#12/.test(t.body));
});

test("saved first, then one issue with the feedback label", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fb-"));
  /** @type {string[]} */
  const calls = [];
  const run = async (/** @type {string[]} */ a) => { calls.push(a.join(" ")); return a[0] === "issue" ? "https://github.com/brooksmotors/brooks-cad/issues/9\n" : ""; };
  const r = await sendFeedback({ body: "knop werkt niet", shot: JPG, view: "Home" }, { dir, run });
  assert.equal(r.ok, true);
  assert.ok(calls.some((c) => c.startsWith("issue create") && c.includes("-l feedback -l cad")));
  assert.equal((await readdir(dir)).length, 2);
});

test("GitHub down: the feedback is still saved", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fb-"));
  const r = await sendFeedback({ body: "x", shot: null, view: "Home" }, { dir, run: async () => { throw new Error("offline"); } });
  assert.equal(r.ok, false);
  assert.equal((await readdir(dir)).length, 1);
});
