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

test("a folder with its own .brooks-cad is a project even without a CAD name or file", async () => {
  const { mkdtemp, mkdir } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { isCadProject } = await import("./cad-folder.mjs");
  const d = await mkdtemp(join(tmpdir(), "cadf-"));
  assert.equal(await isCadProject(d, "Voordeur"), false);
  await mkdir(join(d, ".brooks-cad"));
  assert.equal(await isCadProject(d, "Voordeur"), true);
});

test("our own code is not a project, even with cad in its name", async () => {
  const { mkdtemp, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { isCadProject } = await import("./cad-folder.mjs");
  const d = await mkdtemp(join(tmpdir(), "cadf-"));
  await writeFile(join(d, "package.json"), "{}");
  assert.equal(await isCadProject(d, "brooks-cad-app"), false);
});

test("our code and test folders stay out, even when they were once opened in the app", async () => {
  const { mkdtemp, mkdir, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { isCadProject } = await import("./cad-folder.mjs");
  const d = await mkdtemp(join(tmpdir(), "cadf-"));
  await mkdir(join(d, ".brooks-cad"));
  assert.equal(await isCadProject(d, "bambu-tests"), false);
  assert.equal(await isCadProject(d, "brooks-cad"), false);
  assert.equal(await isCadProject(d, "HIF44 spacer"), true);
  await writeFile(join(d, "package.json"), "{}");
  assert.equal(await isCadProject(d, "brooks-cad-app"), false);
});
