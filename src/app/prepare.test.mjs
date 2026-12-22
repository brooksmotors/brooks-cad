import test from "node:test";
import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { filamentIn, isSliced, LEATHER, notReady, openSliced, preparePrint, readOutput, slicedFacts, slicerKeys } from "./prepare.mjs";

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
  assert.deepEqual(await preparePrint("/x/deur bak/a.3mf", h), { ok: true, file: "a-AMS-ONBEKEND-PROEF-PLA.gcode.3mf", slotKnown: false, material: "PLA", seconds: null, grams: null, guide: null, dry: null });
  assert.equal((await readFile(join(h, "projecten/bambu-tests/args"), "utf8")).trim(), "/x/deur bak/a.3mf|--proef|4");
});
test("a failing script, no new file and a missing script each say so, never ready", async () => {
  assert.equal((await preparePrint("/x/a.3mf", await home("exit 3"))).ok, false);
  assert.equal((await preparePrint("/x/a.3mf", await home("exit 0"))).ok, false);
  assert.equal((await preparePrint("/x/a.3mf", await mkdtemp(join(tmpdir(), "leeg-")))).ok, false);
});

const ASA = /** @type {import("./stage.mjs").Vast} */ ({ materiaal: "ASA", wanden: 4, vulling: 40, laag: null, leder: false, aantal: 1, kant: "boven", type: "buiten" });
const SLICED = "Nozzle 260 | bed 100 | kamer 55 | drogen 70 °C / 7 u\\nAPP-KEUZES GECONTROLEERD";
test("the fixed print: right command, time and grams read, drying said", { skip: process.platform === "darwin" }, async () => {
  const h = await home(`shift 2; echo "$*" > "$R/args"; printf '%b\\n' '${SLICED}'; echo x > "$R/ready/a-ECHT-ASA.gcode.3mf"; echo '{"tijd_s": 3600, "filamenten": [{"used_g": 12.4}]}' > "$R/ready/a-ECHT-ASA.verbruik.json"`);
  assert.deepEqual(await preparePrint("/x/a.3mf", h, ASA), { ok: true, file: "a-ECHT-ASA.gcode.3mf", slotKnown: true, material: "ASA", seconds: 3600, grams: 12.4, guide: null, dry: "70 °C / 7 u" });
  assert.equal((await readFile(join(h, "projecten/bambu-tests/args"), "utf8")).trim(), `${h}/projecten/bambu-tests {"wall_loops":"4","sparse_infill_density":"40%"} /x/a.3mf --echt ASA --type buiten --offline --zichtvlak boven --no-open`);
});
test("a print that is not what was asked is never called ready; a missing spool and a full plate are named", { skip: process.platform === "darwin" }, async () => {
  const say = async (/** @type {string} */ body, vast = ASA) => { const r = await preparePrint("/x/a.3mf", await home(body), vast); return r.ok ? "ok" : r.error; };
  assert.match(await say('echo "herslice: APP-KEUZE NIET GELUKT: wall_loops"; exit 2'), /niets klaargezet/);
  assert.match(await say('echo "APP-KEUZE NIET GELUKT: copies"; exit 2', { ...ASA, aantal: 8 }), /8 stuks passen niet/);
  assert.match(await say('echo x > "$R/ready/a-ECHT-ASA.gcode.3mf"'), /niet te controleren/);
  assert.match(await say("echo 'STOP ECHT ASA: ASA zit niet in de AMS. Laad een ASA-spoel in een vrij slot.'; exit 2"), /geen ASA in de AMS/);
  assert.equal(readOutput("drogen onbekend").dry, null);
});
test("the choices in the slicer's words; leather is the one of finishes.json", async () => {
  assert.deepEqual(slicerKeys({ ...ASA, laag: "0.16", leder: true, aantal: 3 }), { wall_loops: "4", sparse_infill_density: "40%", layer_height: "0.16", ...LEATHER, copies: 3 });
  assert.deepEqual(slicerKeys({ ...ASA, materiaal: "ASA-CF08", wanden: null, vulling: null }), { chamber_temperatures: ["60"] });
  assert.deepEqual(slicerKeys({ ...ASA, wanden: null, vulling: 100 }), { sparse_infill_density: "100%", sparse_infill_pattern: "zig-zag" });
  assert.deepEqual(LEATHER, JSON.parse(await readFile(new URL("../../print-quality/finishes.json", import.meta.url), "utf8")).leather.keys);
});
test("what is in the AMS: read by name, and not known is never the same as empty", { skip: process.platform === "darwin" }, async () => {
  assert.deepEqual(await filamentIn(await home(`echo 'APP-FILAMENT {"in": ["ASA"], "los": ["TPU"]}'`)), { in: ["ASA"], los: ["TPU", "ASA-CF08"], nozzle: {}, ams: null });
  const soft = await filamentIn(await home(`echo 'APP-FILAMENT {"in": ["ASA"], "los": [], "nozzles": [{"kant": "rechts", "type": "HS00", "maat": 0.4}]}'`));
  assert.deepEqual(Object.keys(soft?.nozzle ?? {}), ["ASA-CF08", "PPS-GF20"]); // plain filaments may go through stainless steel
  for (const body of ["exit 0", "exit 3", "echo 'APP-FILAMENT kapot'"]) assert.equal(await filamentIn(await home(body)), null);
  const r = await preparePrint("/x/a.3mf", await home("echo 'STOP PROEF PLA: PLA zit niet in de AMS. Laad een PLA-spoel.'; exit 2"));
  assert.equal(!r.ok && r.missing, "PLA");
});
test("filament-in.py: loaded trays only, the script's own names, silent when the printer does not answer", async () => {
  const code = await readFile(new URL("./filament-in.py", import.meta.url), "utf8");
  const read = async (/** @type {string} */ answer) => {
    const d = await mkdtemp(join(tmpdir(), "ams-"));
    await writeFile(join(d, "prepare_print.py"), `import sys
MATERIALS = {"_uitleg": "x", "PLA": {}, "ASA": {}, "TPU": {"no_ams": True}}
def match_tray_material(t): return t.get("tray_type") if t.get("tray_type") in MATERIALS else None
class MCP:
    def tool(self, name, args): ${answer}
    def close(self): print("dicht")
`);
    return spawnSync("python3", ["-c", code, d, "--filament"], { encoding: "utf8" }).stdout;
  };
  assert.match(await read(`return {"trays": [{"loaded": True, "tray_type": "ASA"}, {"loaded": False, "tray_type": "PLA"}, {"loaded": True, "tray_type": "??"}]}`), /^APP-FILAMENT \{"in": \["ASA"\], "los": \["TPU"\]\}\ndicht/);
  const both = await read(`return {"trays": [{"loaded": True, "tray_type": "ASA"}]} if name == "get_printer_filaments" else {"raw": {"secret": "x", "device": {"nozzle": {"info": [{"id": 0, "type": "HS01", "diameter": 0.4}]}}, "ams": {"ams": [{"info": "10942023"}, {"info": "11942124"}]}}}`);
  assert.match(both, /"nozzles": \[\{"kant": "rechts", "type": "HS01", "maat": 0.4\}\], "ams": \{"rechts": \["AMS 2 Pro"\], "links": \["AMS HT"\]\}/); assert.doesNotMatch(both, /secret/);
  assert.equal(await read(`return {"trays": []}`), "dicht\n");
  assert.equal(await read("sys.exit(2)"), "dicht\n");
});
/** A stand-in prepare_print.py whose "slicer" writes what it was told (walls as `walls`) and `n` objects. */
async function wrapper(/** @type {object} */ keys, walls = "4", n = 2, plates = 1) {
  const d = await mkdtemp(join(tmpdir(), "vast-"));
  await writeFile(join(d, "prepare_print.py"), `import subprocess, sys, zipfile
STUDIO_BIN = "/bin/echo"
def box(p, n, walls):
    with zipfile.ZipFile(p, "w") as z:
        z.writestr("Metadata/model_settings.config", '<o><metadata key="name" value="dop"/><metadata key="wall_loops" value="9"/><model_instance><metadata key="instance_id" value="0"/><metadata key="identify_id" value="7"/></model_instance></o>')
        z.writestr("3D/3dmodel.model", '<build><item objectid="2" p:UUID="a" transform="1"/><item objectid="4" p:UUID="b" transform="2"/></build>')
        for i in range(2, ${plates} + 1): z.writestr("Metadata/plate_%d.gcode" % i, "")
        z.writestr("Metadata/slice_info.config", '<object identify_id="1"/>' * n)
        z.writestr("Metadata/plate_1.gcode", "; wall_loops = %s\\n; sparse_infill_density = 40%%\\n; layer_height = 0.2\\n; chamber_temperatures = 60\\nG1\\n" % walls)
def plan_settings(mat, typ, zicht): return {"wall_loops": "5", "layer_height": "0.2"}, 2, ["gids"]
def apply_and_reslice(src, changes, nozzle, dest):
    print(sorted(changes.items()), nozzle, zipfile.ZipFile(src).read("Metadata/model_settings.config").decode(), zipfile.ZipFile(src).read("3D/3dmodel.model").decode(), flush=True)
    subprocess.run([STUDIO_BIN, "--slice", "0", "in.3mf"]); box(dest, ${n}, "${walls}"); return True, ""
def main():
    box("${d}/m.3mf", 2, "2"); c, n, w = plan_settings("ASA", "buiten", None)
    print(apply_and_reslice("${d}/m.3mf", c, n, "${d}/uit.3mf")); print(sys.argv)
`);
  const r = spawnSync("python3", ["-c", await readFile(new URL("./print-vast.py", import.meta.url), "utf8"), d, JSON.stringify(keys), "a.3mf", "--echt", "ASA"], { encoding: "utf8" });
  return { out: r.stdout, err: r.stderr, kept: await readFile(join(d, "uit.3mf")).then(() => true, () => false) };
}
const INST = (/** @type {number} */ i, /** @type {number} */ id) => `<model_instance><metadata key="instance_id" value="${i}"/><metadata key="identify_id" value="${id}"/></model_instance>`;
const BUILD = (/** @type {string} */ more) => `<build><item objectid="2" p:UUID="a" transform="1"/><item objectid="4" p:UUID="b" transform="2"/>${more}</build>`;
test("print-vast.py puts the app's choices in, also over a part's own, and leaves the rest to prepare_print.py", async () => {
  const r = await wrapper({ wall_loops: "4", sparse_infill_density: "40%" });
  assert.equal(r.out.trim(), `[('layer_height', '0.2'), ('sparse_infill_density', '40%'), ('wall_loops', '4')] 2 <o><metadata key="name" value="dop"/>${INST(0, 7)}</o> ${BUILD("")}\n--slice 0 in.3mf\nAPP-KEUZES GECONTROLEERD\n(True, '')\n['prepare_print.py', 'a.3mf', '--echt', 'ASA']`, r.err);
});
test("print-vast.py reads the sliced file back: other walls or too few copies = no file left to print", async () => {
  const walls = await wrapper({ wall_loops: "4" }, "3"); assert.match(walls.out, /NIET GELUKT: wall_loops/); assert.equal(walls.kept, false);
  const warm = await wrapper({ chamber_temperatures: ["60"] }); assert.equal(warm.kept, true, warm.err); // a filament setting is a list
  const cold = await wrapper({ chamber_temperatures: ["0"] }); assert.match(cold.out, /NIET GELUKT: chamber_temperatures/);
  const few = await wrapper({ copies: 3 }, "4", 2); assert.match(few.out, /NIET GELUKT: copies/); assert.equal(few.kept, false);
  const over = await wrapper({ copies: 3 }, "4", 6, 2); assert.match(over.out, /NIET GELUKT: copies/); // a second plate
  const all = await wrapper({ copies: 3 }, "4", 6); assert.ok(all.out.includes(INST(0, 7) + INST(1, 8) + INST(2, 9)) && all.out.includes(BUILD('<item objectid="2" transform="1"/><item objectid="4" transform="2"/>'.repeat(2))) && all.out.includes("--slice 0 --arrange 1 in.3mf"), all.out + all.err); assert.match(all.out, /GECONTROLEERD/); assert.equal(all.kept, true);
});

test("ASA-CF08 waits for the maker's own profile, skips the AMS and is never sliced as plain ASA", { skip: process.platform === "darwin" }, async () => {
  const cf = { ...ASA, materiaal: "ASA-CF08" }, h = await home(`shift 2; echo "$*" > "$R/args"; printf '%b\\n' '${SLICED}'; echo x > "$R/ready/a-AMS-ONBEKEND-$(cat "$R/uit").gcode.3mf"`), at = join(h, "projecten/bambu-tests");
  const said = async () => { const r = await preparePrint("/x/a.3mf", h, cf); return r.ok ? r.file : r.error; };
  await writeFile(join(at, "uit"), "ECHT-ASA");
  assert.match(await said(), /printprofiel van de maker/); // no list at all
  await writeFile(join(at, "materials.json"), JSON.stringify({ ASA: { filament_profile: "x" }, "ASA-CF08": { missing_profile: "nog niet" } }));
  assert.match(await said(), /printprofiel van de maker/); assert.equal(await readFile(join(at, "args"), "utf8").catch(() => null), null); // nothing ran
  await writeFile(join(at, "materials.json"), JSON.stringify({ "ASA-CF08": { filament_profile: "x" } }));
  assert.match(await said(), /geen printbestand/); // the script made plain ASA of it
  await writeFile(join(at, "uit"), "ECHT-ASA-CF08");
  assert.equal(await said(), "a-AMS-ONBEKEND-ECHT-ASA-CF08.gcode.3mf"); assert.match(await readFile(join(at, "args"), "utf8"), /--echt ASA-CF08 .*--no-ams/);
  assert.equal(await notReady(h, "ASA"), null);
});

test("a file that is already sliced goes as it is: its own material, time and grams; without a print in it nothing opens", async () => {
  assert.equal(isSliced("a.gcode.3mf"), true); assert.equal(isSliced("a.3mf"), false); assert.equal(isSliced(undefined), false);
  const h = await mkdtemp(join(tmpdir(), "klaar-")), f = join(h, "deur leder.gcode.3mf"), zip = (/** @type {string} */ to, /** @type {object} */ x) => spawnSync("python3", ["-c", "import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1],'w')\nfor n,d in json.loads(sys.argv[2]).items(): z.writestr(n,d)", to, JSON.stringify(x)]);
  await mkdir(join(h, "projecten/bambu-tests"), { recursive: true }); await writeFile(join(h, "projecten/bambu-tests/materials.json"), JSON.stringify({ _uitleg: "x", "ASA-CF08": { filament_profile: "user:filament/base/Maker CF.json" } }));
  const info = '<metadata key="prediction" value="26263"/><metadata key="weight" value="89.91"/><filament id="1" type="ASA-CF" color="#C2B280"/><nozzle id="1" extruder_id="2"/>';
  zip(f, { "Metadata/slice_info.config": info, "Metadata/project_settings.config": JSON.stringify({ filament_settings_id: ["Maker CF"] }) });
  assert.deepEqual(await slicedFacts(f, h), { material: "ASA-CF08", seconds: 26263, grams: 89.91, side: "rechts", line: "ASA-CF08, 7 u 18 min, 90 g" });
  zip(f, { "Metadata/slice_info.config": info }); assert.equal((await slicedFacts(f, h))?.material, "ASA-CF"); // a profile we do not know: the slicer's own word, never a guess
  const before = process.env.BROOKS_CAD_NO_STUDIO; process.env.BROOKS_CAD_NO_STUDIO = "1";
  try {
    const r = await openSliced(f, h); assert.equal(r.ok && r.file, "deur leder.gcode.3mf");
    const leeg = join(h, "leeg.gcode.3mf"); zip(leeg, { "3D/3dmodel.model": "x" }); assert.equal((await openSliced(leeg, h)).ok, false);
  } finally { if (before === undefined) delete process.env.BROOKS_CAD_NO_STUDIO; else process.env.BROOKS_CAD_NO_STUDIO = before; }
});
