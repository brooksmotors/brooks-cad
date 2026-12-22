import test from "node:test";
import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { preparePrint, readOutput } from "./prepare.mjs";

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
  assert.deepEqual(await preparePrint("/x/deur bak/a.3mf", h), { ok: true, file: "a-AMS-ONBEKEND-PROEF-PLA.gcode.3mf", slotKnown: false, material: "PLA", seconds: null, grams: null, dry: null });
  assert.equal((await readFile(join(h, "projecten/bambu-tests/args"), "utf8")).trim(), "/x/deur bak/a.3mf|--proef|3");
});
test("a failing script, no new file and a missing script each say so, never ready", async () => {
  assert.equal((await preparePrint("/x/a.3mf", await home("exit 3"))).ok, false);
  assert.equal((await preparePrint("/x/a.3mf", await home("exit 0"))).ok, false);
  assert.equal((await preparePrint("/x/a.3mf", await mkdtemp(join(tmpdir(), "leeg-")))).ok, false);
});

const ASA = /** @type {import("./stage.mjs").Vast} */ ({ materiaal: "ASA", wanden: 4, vulling: 40, kant: "boven", type: "buiten" });
const SLICED = "Nozzle 260 | bed 100 | kamer 55 | drogen 70 °C / 7 u\\nKeuzes (buiten), gecontroleerd in de slice: wanden 4, infill 40%, laag 0.2";
test("the fixed print: right command, time and grams read, drying said", { skip: process.platform === "darwin" }, async () => {
  const h = await home(`shift 2; echo "$*" > "$R/args"; printf '%b\\n' '${SLICED}'; echo x > "$R/ready/a-ECHT-ASA.gcode.3mf"; echo '{"tijd_s": 3600, "filamenten": [{"used_g": 12.4}]}' > "$R/ready/a-ECHT-ASA.verbruik.json"`);
  assert.deepEqual(await preparePrint("/x/a.3mf", h, ASA), { ok: true, file: "a-ECHT-ASA.gcode.3mf", slotKnown: true, material: "ASA", seconds: 3600, grams: 12.4, dry: "70 °C / 7 u" });
  assert.equal((await readFile(join(h, "projecten/bambu-tests/args"), "utf8")).trim(), `${h}/projecten/bambu-tests 4 40 /x/a.3mf --echt ASA --type buiten --offline --zichtvlak boven`);
});
test("a slice with other walls than asked is never called ready; a missing spool is named", { skip: process.platform === "darwin" }, async () => {
  const other = await preparePrint("/x/a.3mf", await home(`printf '%b\\n' '${SLICED.replace("wanden 4", "wanden 5")}'; echo x > "$R/ready/a-ECHT-ASA.gcode.3mf"`), ASA);
  assert.match(other.ok ? "" : other.error, /vaste instelling kwam niet goed/);
  const none = await preparePrint("/x/a.3mf", await home("echo 'STOP ECHT ASA: ASA zit niet in de AMS. Laad een ASA-spoel in een vrij slot.'; exit 2"), ASA);
  assert.match(none.ok ? "" : none.error, /geen ASA in de AMS/);
  assert.equal(readOutput("drogen onbekend").dry, null);
});
test("print-vast.py puts the app's walls and infill in, also over a part's own, and leaves the rest to prepare_print.py", async () => {
  const d = await mkdtemp(join(tmpdir(), "vast-"));
  await writeFile(join(d, "prepare_print.py"), `import sys, zipfile
def plan_settings(mat, typ, zicht): return {"wall_loops": "5", "layer_height": "0.2"}, 2, ["gids"]
def apply_and_reslice(src, changes, nozzle, dest):
    print(sorted(changes.items()), nozzle, dest, zipfile.ZipFile(src).read("Metadata/model_settings.config").decode()); return True, ""
def main():
    with zipfile.ZipFile("${d}/m.3mf", "w") as z: z.writestr("Metadata/model_settings.config", '<o><metadata key="name" value="dop"/><metadata key="wall_loops" value="9"/></o>')
    c, n, w = plan_settings("ASA", "buiten", None); apply_and_reslice("${d}/m.3mf", c, n, "uit"); print(sys.argv)
`);
  const r = spawnSync("python3", ["-c", await readFile(new URL("./print-vast.py", import.meta.url), "utf8"), d, "4", "40", "a.3mf", "--echt", "ASA"], { encoding: "utf8" });
  assert.equal(r.stdout.trim(), `[('layer_height', '0.2'), ('sparse_infill_density', '40%'), ('wall_loops', '4')] 2 uit <o><metadata key="name" value="dop"/></o>\n['prepare_print.py', 'a.3mf', '--echt', 'ASA']`, r.stderr);
});
