import test from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readablePhoto } from "./photo.mjs";

const out = join(tmpdir(), "brooks-photo-test");

test("a JPEG goes to Kees as it is", async () => {
  assert.equal(await readablePhoto("/a/foto.jpg", out, async () => assert.fail("no conversion")), "/a/foto.jpg");
});

test("a HEIC becomes a JPEG copy, a different one per folder", async () => {
  const a = await readablePhoto("/a/IMG_1.HEIC", out, async () => {});
  const b = await readablePhoto("/b/IMG_1.HEIC", out, async () => {});
  assert.match(a, /IMG_1-[0-9a-f]{8}\.jpg$/);
  assert.notEqual(a, b);
});

test("when converting fails the original path stays", async () => {
  assert.equal(await readablePhoto("/a/x.heic", out, async () => { throw new Error("no sips"); }), "/a/x.heic");
});
