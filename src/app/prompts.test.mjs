// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { safeShell } from "./safe-shell.mjs";
import { proefCommand, printPrompt, finishPrompt, printFile, improvePrompt, exportPrompt } from "./prompts.mjs";

const v = { n: 2, files: { f3d: ["deurbak.f3d"], threemf: ["deurbak-sliced.3mf"], photo: [] } };

test("a print is prepared, never started: Brooks presses Print", () => {
  for (const mode of /** @type {const} */ (["proef", "echt"])) {
    const p = printPrompt({ name: "Deurbak", project: "/r/d", version: v, mode, material: "PPS-GF20" });
    assert.match(p, /Start NOOIT zelf een print/);
    assert.match(p, /prepare_print\.py/);
    assert.match(p, /Verzin geen maten/);
  }
});
test("proef is PLA, echt asks about drying and names the source rule", () => {
  assert.match(printPrompt({ name: "D", project: "/r/d", version: v, mode: "proef" }), /--proef/);
  const echt = printPrompt({ name: "D", project: "/r/d", version: v, mode: "echt", material: "PPS-GF20" });
  assert.match(echt, /--echt PPS-GF20/);
  assert.match(echt, /gedroogd/);
  assert.match(echt, /datasheet van de filamentmaker, met bron/);
});
test("the .3mf wins over the .f3d; none = ask", () => {
  assert.match(printFile("/r/d", v) ?? "", /v2\/deurbak-sliced\.3mf$/);
  assert.equal(printFile("/r/d", { n: 1, files: { f3d: [], threemf: [], photo: [] } }), null);
  assert.match(printPrompt({ name: "D", project: "/r/d", mode: "proef" }), /vraag mij welk bestand/);
});
test("afbakken and filament never give numbers or order by themselves", () => {
  const a = finishPrompt("afbakken", { name: "D", material: "PPS-GF20" });
  assert.match(a, /met bron/);
  assert.match(a, /geef geen getallen/);
  assert.match(finishPrompt("filament", { name: "D" }), /Bestel nooit zelf/);
});
test("lederlook says the settings are a starting point, not proven", () => {
  const l = finishPrompt("leder", { name: "D" });
  assert.match(l, /niet door ons bewezen/);
  assert.match(l, /proefstrook/);
});
test("improve adds the drawing changes only when there are some", () => {
  assert.equal(improvePrompt("A", ""), "A");
  assert.equal(improvePrompt("A", "B"), "A\n\nB");
});

test("a Fusion-only version is exported first: the script reads only .stl and .3mf", () => {
  const fOnly = { n: 1, files: { f3d: ["d.f3d"], threemf: [], photo: [] } };
  const p = printPrompt({ name: "D", project: "/r/d", version: fOnly, mode: "proef" });
  assert.match(p, /alleen een Fusion-bestand/);
  assert.match(p, /Exporteer eerst een \.3mf/);
  assert.doesNotMatch(p, /Bestand: .*d\.f3d/);
});

test("lederlook names its keys and source when they are known, and still says unproven", () => {
  const l = finishPrompt("leder", { name: "D", leather: { fuzzy_skin: "external", fuzzy_skin_noise_type: "perlin" } });
  assert.match(l, /fuzzy_skin=external, fuzzy_skin_noise_type=perlin/);
  assert.match(l, /finishes\.json "leather"/);
  assert.match(l, /niet door ons bewezen/);
  assert.match(finishPrompt("leder", { name: "D" }), /niet beschikbaar/);
});

test("export works on the copy, checks the file and does not force a failing Fusion", () => {
  const p = exportPrompt({ name: "D", project: "/r/d", version: { n: 1, files: { f3d: ["deurbak.f3d"], threemf: [], photo: [] } } });
  assert.match(p, /KOPIE \/r\/d\/\.brooks-cad\/v1\/deurbak\.f3d/);
  assert.match(p, /deurbak\.3mf/);
  assert.match(p, /forceer niets/);
  assert.match(p, /nooit het origineel/);
});

test("lederlook: a bare CAD .3mf goes through prepare_print first, not apply_finish; afbakken names the material", () => {
  const l = finishPrompt("leder", { name: "D", leather: { fuzzy_skin: "perlin" } });
  assert.match(l, /prepare_print\.py/);
  assert.match(l, /Gebruik apply_finish\.py niet/);
  assert.match(finishPrompt("afbakken", { name: "D", material: "PPS-GF20" }), /\(PPS-GF20\)/);
});

test("maattekening 1:1: named file, ruler, no printing by itself", () => {
  const t = finishPrompt("maat", { name: "Deurbak", file: "/p/.brooks-cad/v3/a.3mf" });
  assert.match(t, /1:1/);
  assert.match(t, /\/p\/\.brooks-cad\/v3\/a\.3mf/);
  assert.match(t, /100 mm/);
  assert.match(t, /Print zelf niets/);
  assert.match(finishPrompt("maat", { name: "X" }), /nog geen \.3mf/);
});

test("a version with slice-eisen.json sends Kees to those requirements for the print", () => {
  const w = { n: 17, files: { f3d: [], threemf: ["set4_t3_gat.3mf"], photo: [], settings: ["slice-eisen.json"] } };
  const p = printPrompt({ name: "Deurbak", project: "/r/d", version: w, mode: "echt", material: "ASA" });
  assert.match(p, /\/r\/d\/\.brooks-cad\/v17\/slice-eisen\.json/);
  assert.doesNotMatch(printPrompt({ name: "D", project: "/r/d", version: v, mode: "proef" }), /slice-eisen/);
});

test("a test print goes straight through to Bambu Studio: no questions first; the real print still asks", () => {
  const w = { n: 17, files: { f3d: [], threemf: ["a.3mf"], photo: [], settings: ["slice-eisen.json"] } };
  const p = printPrompt({ name: "D", project: "/r/d", version: w, mode: "proef" });
  assert.match(p, /stel geen vragen vooraf/); assert.doesNotMatch(p, /Vraag mij alleen welk vlak/); assert.match(p, /Start NOOIT zelf een print/);
  assert.match(printPrompt({ name: "D", project: "/r/d", version: w, mode: "echt", material: "ASA" }), /Vraag mij alleen welk vlak/);
});

test("the test print's own command runs without a question, also with a space in the name; it never touches Downloads", () => {
  const f = "/Users/b/projecten/deur bak/.brooks-cad/v17/a.3mf";
  assert.ok(safeShell(proefCommand(f), "/Users/b")); assert.ok(safeShell(`${proefCommand(f)} --offline`, "/Users/b"));
  assert.ok(safeShell("open -a BambuStudio ~/projecten/bambu-tests/ready/a-PROEF-PLA.3mf", "/Users/b"));
  assert.equal(safeShell(proefCommand("/Users/b/Downloads/a.3mf"), "/Users/b"), false);
  assert.ok(printPrompt({ name: "D", project: "/Users/b/projecten/deur bak", version: { n: 17, files: { f3d: [], threemf: ["a.3mf"], photo: [] } }, mode: "proef" }).includes(proefCommand(f)));
});
