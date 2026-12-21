import test from "node:test";
import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { prepareProef } from "./proef.mjs";

/** A home with a stand-in python that does what `body` says. */
async function home(/** @type {string} */ body) {
  const h = await mkdtemp(join(tmpdir(), "proef-")), bin = join(h, "projecten/brooks-cad/filament-labels/.venv/bin");
  await mkdir(bin, { recursive: true }); await mkdir(join(h, "projecten/bambu-tests/ready"), { recursive: true });
  await writeFile(join(h, "projecten/bambu-tests/prepare_print.py"), "");
  await writeFile(join(bin, "python"), `#!/bin/sh\nR="${h}/projecten/bambu-tests"\n${body}\n`); await chmod(join(bin, "python"), 0o755);
  return h;
}

test("runs the fixed command and finds the new file; an unknown slot is said", { skip: process.platform === "darwin" }, async () => {
  const h = await home('echo "$2|$3|$#" > "$R/args"; echo x > "$R/ready/a-AMS-ONBEKEND-PROEF-PLA.gcode.3mf"');
  assert.deepEqual(await prepareProef("/x/deur bak/a.3mf", h), { ok: true, file: "a-AMS-ONBEKEND-PROEF-PLA.gcode.3mf", slotKnown: false });
  assert.equal((await readFile(join(h, "projecten/bambu-tests/args"), "utf8")).trim(), "/x/deur bak/a.3mf|--proef|3");
});
test("a failing script, no new file and a missing script each say so, never ready", async () => {
  assert.equal((await prepareProef("/x/a.3mf", await home("exit 3"))).ok, false);
  assert.equal((await prepareProef("/x/a.3mf", await home("exit 0"))).ok, false);
  assert.equal((await prepareProef("/x/a.3mf", await mkdtemp(join(tmpdir(), "leeg-")))).ok, false);
});
