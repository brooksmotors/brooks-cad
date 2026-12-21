import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadProject, renameProject, addVersion, updateVersion, addFile, trashVersion, nextVersionPrompt, rescanVersion, setDesignUrl, carrySettings } from "./versions.mjs";

const mk = async () => mkdtemp(join(tmpdir(), "bcad-"));

test("rename, versions and notes persist", async () => {
  const d = await mk();
  assert.equal((await loadProject(d)).versions.length, 0);
  await renameProject(d, "Heater block");
  await addVersion(d); await addVersion(d, "ASA");
  await updateVersion(d, 2, { notes: "krom", feedback: "gaten te krap" });
  const p = await loadProject(d);
  assert.equal(p.name, "Heater block");
  assert.deepEqual(p.versions.map((v) => v.n), [1, 2]);
  assert.equal(p.versions[1].feedback, "gaten te krap");
});
test("files are copied by type, STL is refused, original stays", async () => {
  const d = await mk(); const src = await mk();
  await addVersion(d);
  await writeFile(join(src, "a.f3d"), "x"); await writeFile(join(src, "a.stl"), "x"); await writeFile(join(src, "b.3mf"), "x");
  assert.ok(await addFile(d, 1, join(src, "a.f3d")));
  assert.ok(await addFile(d, 1, join(src, "b.3mf")));
  assert.equal(await addFile(d, 1, join(src, "a.stl")), null);
  const p = await loadProject(d);
  assert.deepEqual(p.versions[0].files.f3d, ["a.f3d"]);
  assert.ok((await readdir(src)).includes("a.f3d"));
});
test("trash goes through the trash callback, never a hard delete", async () => {
  const d = await mk(); await addVersion(d);
  /** @type {string[]} */ const got = [];
  const p = await trashVersion(d, 1, async (x) => { got.push(x); });
  assert.equal(p.versions.length, 0);
  assert.match(got[0], /v1$/);
});
test("next-version prompt carries notes and feedback", async () => {
  const d = await mk(); await addVersion(d);
  await updateVersion(d, 1, { feedback: "brim erbij" });
  const p = await loadProject(d);
  assert.match(nextVersionPrompt(d, p.versions[0]), /brim erbij/);
});
test("quick parallel edits keep both (no lost update, no half file)", async () => {
  const d = await mk(); await addVersion(d);
  await Promise.all([updateVersion(d, 1, { notes: "a" }), updateVersion(d, 1, { feedback: "b" }), renameProject(d, "X"), addVersion(d)]);
  const p = await loadProject(d);
  assert.equal(p.versions[0].notes, "a"); assert.equal(p.versions[0].feedback, "b");
  assert.equal(p.name, "X"); assert.equal(p.versions.length, 2);
});

test("a file that appears in the version folder (a Fusion export) is registered, once", async () => {
  const { mkdtemp, writeFile: wf, mkdir: mk } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join: j } = await import("node:path");
  const dir = await mkdtemp(j(tmpdir(), "rescan-"));
  const V = await import("./versions.mjs");
  await addVersion(dir, "");
  await mk(j(dir, ".brooks-cad", "v1"), { recursive: true });
  await wf(j(dir, ".brooks-cad", "v1", "export.3mf"), "x");
  await wf(j(dir, ".brooks-cad", "v1", "readme.txt"), "x");
  const p = await V.rescanVersion(dir, 1);
  assert.deepEqual(p.versions[0].files.threemf, ["export.3mf"]);
  assert.equal((await V.rescanVersion(dir, 1)).versions[0].files.threemf.length, 1);
});

test("a drawing (pdf/dxf/svg) in a version folder is registered, once", async () => {
  const dir = await mk();
  await addVersion(dir, "");
  await writeFile(join(dir, ".brooks-cad", "v1", "hoek1.pdf"), "x");
  await writeFile(join(dir, ".brooks-cad", "v1", "hoek1.dxf"), "x");
  const a = await rescanVersion(dir, 1);
  assert.deepEqual([...(a.versions[0].files.drawing ?? [])].sort(), ["hoek1.dxf", "hoek1.pdf"]);
  assert.equal(((await rescanVersion(dir, 1)).versions[0].files.drawing ?? []).length, 2);
});

test("the 3D Builds link is kept with the project and can be cleared", async () => {
  const d = await mk();
  await setDesignUrl(d, "https://claude.ai/artifact/abc");
  assert.equal((await loadProject(d)).designUrl, "https://claude.ai/artifact/abc");
  await addVersion(d, "x");
  assert.equal((await loadProject(d)).designUrl, "https://claude.ai/artifact/abc");
  await setDesignUrl(d, "");
  assert.equal((await loadProject(d)).designUrl, undefined);
});

test("a new version takes slice-eisen.json along", async () => {
  const d = await mk();
  await addVersion(d, "a");
  await writeFile(join(d, ".brooks-cad", "v1", "slice-eisen.json"), "{}");
  const p = await loadProject(d);
  p.versions[0].files.settings = ["slice-eisen.json"];
  await writeFile(join(d, ".brooks-cad", "project.json"), JSON.stringify(p));
  await addVersion(d, "b");
  await carrySettings(d, 2);
  assert.deepEqual((await loadProject(d)).versions[1].files.settings, ["slice-eisen.json"]);
  assert.deepEqual(await readdir(join(d, ".brooks-cad", "v2")), ["slice-eisen.json"]);
});
