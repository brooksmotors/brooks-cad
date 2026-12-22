#!/usr/bin/env node
// @ts-nocheck
// Walk as Brooks (Brooks 21 Dec): the real app, clicked through the way he uses it, from an idea in Claude to a print that
// waits in Bambu Studio. At every stop it looks as a person does: what is this, what do I do now, does the button do it?
// Own fake world in a temp folder (never ~/projecten), no browser opens, nothing is sent to Kees, nothing is printed.
// Usage (Linux): xvfb-run -a npm run walk     Out: work/walk/report.md + a picture per stop. Exit 1 = a stop is ROOD.
// The human half (read every picture, the real door project on the Mac): docs/agents/walk-as-brooks.md
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir, availableParallelism } from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import http from "node:http";
import { loadPlaywright } from "./poka-yoke-walk.mjs";
import { boxMf } from "./walk-model.mjs";
import { contrast } from "./contrast.mjs";

const ROOT = process.cwd(), OUT = path.join(ROOT, "work", "walk");
const electron = createRequire(import.meta.url)("electron");
const { _electron } = await loadPlaywright();
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });

// ---- the world: one part that is done (the two spools are in the stand-in app); every session gets its own copy, so they run side by side
function makeWorld() {
  const world = mkdtempSync(path.join(tmpdir(), "brooks-walk-"));
  const put = (f, x) => { const p = path.join(world, f); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, typeof x === "string" || Buffer.isBuffer(x) ? x : JSON.stringify(x)); };
  put(".config/user-dirs.dirs", 'XDG_DOWNLOAD_DIR="$HOME/Downloads"\n'); mkdirSync(path.join(world, "Downloads"));
  put("projecten/brooks-cad/package.json", "{}"); // our own code stands beside the projects, as on the Mac: it may not show up as one
  put("projecten/bambu-tests/.brooks-cad/project.json", { name: "bambu-tests", versions: [] }); // our workbench, once opened in the app: no part either
  put("projecten/cad-spiegelvoet/.brooks-cad/project.json", { name: "Spiegelvoet", versions: [{ n: 1, label: "v1", status: "concept", notes: "", feedback: "", files: { f3d: [], threemf: ["cad-spiegelvoet.3mf"], photo: [], drawing: [], settings: [] } }] });
  put("projecten/cad-spiegelvoet/.brooks-cad/stage.json", { eisen: {}, kg: "", proef: 1, released: 1 });
  put("projecten/cad-spiegelvoet/.brooks-cad/v1/cad-spiegelvoet.3mf", boxMf());
  // a stand-in for the slicer: the app really runs it, it only writes a file
  put("projecten/bambu-tests/prepare_print.py", ""); put("projecten/bambu-tests/ready/oud.txt", "");
  const py = "projecten/brooks-cad/filament-labels/.venv/bin/python"; put(py, `#!/bin/sh
[ "$4" = --filament ] && { cat "$3/ams" 2>/dev/null; exit 0; }
sleep 2
if [ "$1" = -c ]; then D="$3"; echo "$4" > "$D/keuzes"; N=ECHT-ASA; case "$*" in *"--echt ASA-CF08"*) N=AMS-ONBEKEND-ECHT-ASA-CF08;; esac; echo "Nozzle 260 | drogen 70 °C / 7 u"; echo "APP-KEUZES GECONTROLEERD"; else D="$(dirname "$1")"; N=AMS-ONBEKEND-PROEF-PLA; fi
[ -e "$D/kapot" ] && exit 3
echo x > "$D/ready/deurbak-$N.gcode.3mf"; echo '{"tijd_s": 4500, "filamenten": [{"used_g": 12.4}]}' > "$D/ready/deurbak-$N.verbruik.json"
`); chmodSync(path.join(world, py), 0o755);
  // a stand-in for the paper printer: the walk presses the button, no paper comes out
  for (const [n, x] of [["lpstat", "echo 'system default destination: HP_OfficeJet'"], ["lp", `echo "$*" > "${world}/lp-args"`]]) { put(`bin/${n}`, `#!/bin/sh\n${x}\n`); chmodSync(path.join(world, "bin", n), 0o755); }
  return { world, put };
}
const units = [{ name: "AMS HT", slots: [{ slot: "HT-A", material: "PPS", color: "#333333", remain: 80 }] }, { name: "AMS 2 Pro", slots: [["PETG", "#f4f4f4", 60], ["ASA", "#1a1a1a", 35], [null, null, null], ["PLA", "#b3261e", 90]].map(([material, color, remain], i) => ({ slot: `A${i + 1}`, material, color, remain })) }];
const PRINTER = {
  off: { state: "onbereikbaar", nozzle: null, bed: null, job: {}, units: [] },
  idle: { state: "klaar", nozzle: 24, bed: 22, job: {}, units },
  busy: { state: "bezig met printen", nozzle: 220, bed: 60, job: { name: "deurbak-proef", percent: 64, remaining_min: 72 }, units },
  fout: { state: "fout", nozzle: 180, bed: 50, job: { error: "Filament op in vak 2" }, units },
};

// A stand-in for the Brooks app's filament stock: the same shapes, kept in memory, one per session.
function fakeApp() {
  const spools = [{ number: 1, partId: "p1", name: "Test PLA zwart", kind: "pla", color: "#1a1a1a", grams: null, slot: null }, { number: 2, partId: "p2", name: "Test ASA rood", kind: "asa", color: "#b3261e", grams: null, slot: null }];
  const stock = () => ({ spools, products: [{ id: "p1", name: "Test PLA zwart", barcode: null, unnumbered: 0 }, { id: "p2", name: "Test ASA rood", barcode: null, unnumbered: 1 }], kinds: [{ key: "pla", name: "PLA" }, { key: "asa", name: "ASA" }, { key: "pps-gf", name: "PPS-GF" }] });
  const server = http.createServer(async (req, res) => {
    let body = ""; for await (const c of req) body += c;
    let out = stock();
    if (req.method === "POST") {
      const b = JSON.parse(body), s = spools.find((x) => x.number === b.number);
      if (b.action === "add") { const number = spools.length + 1, name = [b.brand, b.material, b.colour].filter(Boolean).join(" "); spools.push({ number, partId: "n", name, kind: b.kind, grams: b.weightG, slot: null }); out = { number, name }; }
      else if (b.action === "slot") { for (const x of spools) if (x.slot === b.slot) x.slot = null; if (s) s.slot = b.slot; out = { ok: true }; }
      else { s.grams = b.action === "weigh" ? b.grams : s.grams - b.grams; out = { ok: true }; }
    }
    res.setHeader("content-type", "application/json"); res.end(JSON.stringify(out));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

// ---- what a person sees at a stop
const BAD_WORDS = /undefined|\bnull\b|\bNaN\b|\[object|ECONN|ENETUN|\/Users\/|\/tmp\/|\.json\b/;
const look = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true }) && r.width > 0 && r.height > 0; };
  const all = [...document.querySelectorAll("button, a[href], h1, h2, p, b, small, span, label")].filter(vis);
  const page = document.body.dataset.view === "chat" ? document.querySelector(".split-main") : document.getElementById("panel");
  const all1 = [...page.querySelectorAll(".btn-primary")].filter(vis), free = all1.filter((e) => !e.disabled), main = free.length ? free : all1; // a button that waits for Kees does not compete
  const head = [...page.querySelectorAll(".pj-head")].filter(vis)[0];
  const box = page.closest(".set-ground") ?? page;
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; };
  const strip = document.querySelector(".gside-strip")?.getBoundingClientRect();
  return {
    head: head?.textContent ?? "", primary: main.map((e) => e.textContent.trim()), primarySeen: main.every(seen),
    cut: all.filter((e) => e.matches("button, h1, h2, .set-title") && !e.matches("#title, .ams-lab") && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline").map((e) => e.textContent.trim().slice(0, 40)),
    sideways: box.scrollWidth > box.clientWidth + 2, under: !!(head && strip && strip.width && head.getBoundingClientRect().left < strip.right),
    small: all.filter((e) => e.matches("#panel button, .kees button") && e.getBoundingClientRect().height < 28).map((e) => (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 40)),
    text: document.body.innerText,
  };
};

// Every button of a screen: twice on the page with the same words = double; a press after which nothing changed = dead.
const buttons = () => {
  document.querySelectorAll("details").forEach((d) => { d.open = true; });
  return [...document.querySelectorAll("button, summary, [role=button]")].filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0 && !e.disabled).map((e, i) => {
    const name = (e.getAttribute("aria-label") || e.innerText || "").replace(/\s+/g, " ").trim(); e.dataset.walk = String(i);
    return { i, name, on: e.matches("[aria-selected=true], [data-on], .is-open") };
  });
};
const state = () => document.body.dataset.view + document.body.innerText + document.querySelectorAll("[aria-expanded=true], .is-active, .is-big, .menu-pop, [open], dialog[open], [role=dialog]").length + (document.activeElement?.id ?? "") + (document.getElementById("stage")?.scrollTop ?? 0);
const VIEWER = /^(Passend|Inzoomen|Uitzoomen|Groot scherm|Breedte van .*)$/; // the 3D picture or the width changes, not the words

const rows = []; let red = 0;
const jobs = []; // sessions wait here and run a few at a time
const only = process.argv.slice(2); // names of sessions to run again after a fix: npm run walk -- donker klein
const session = (...a) => { if (!only.length || only.some((o) => a[0].startsWith(o))) jobs.push(() => runSession(...a)); };
async function runSession(name, printer, size, run, dark = false) {
  const { world, put } = makeWorld();
  if (printer) put(`.config/brooks-cad/printer-last.json`, { status: printer, at: new Date().toISOString() });
  const brooks = await fakeApp();
  const app = await _electron.launch({ executablePath: electron, cwd: ROOT, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", `--user-data-dir=${path.join(world, ".config/brooks-cad")}`, "src/app/main.mjs"], env: { ...process.env, PATH: `${path.join(world, "bin")}${path.delimiter}${process.env.PATH}`, HOME: world, XDG_CONFIG_HOME: path.join(world, ".config"), BROOKS_APP_URL: brooks.url, BROOKS_CAD_TEST_KEY: "walk-key-walk-key-walk-key", BROOKS_CAD_TEST_LABEL: '{"brand":"Polymaker Fiberon","material":"PPS-GF20","colour":"Grey","weight_g":500,"nozzle":"310-350°C","bed":"80-90°C"}' } });
  await app.evaluate(({ shell, ipcMain }, last) => {
    globalThis.opened = []; shell.openExternal = async (u) => { globalThis.opened.push(u); };
    globalThis.asked = [];
    for (const [ch, fn] of [["printer:status", async () => { globalThis.asked.push("printer"); return last ? { ok: true, status: last } : { ok: false, error: "geen antwoord" }; }]]) { ipcMain.removeHandler(ch); ipcMain.handle(ch, fn); }
    // Kees is a stand-in: he records the question and answers at once, so no call leaves the machine
    for (const ch of ["chat:send"]) { ipcMain.removeHandler(ch); ipcMain.removeAllListeners(ch); const f = (e, o) => { globalThis.asked.push(JSON.stringify(o)); e.sender.send("chat:event", { type: "text", text: "Staat klaar in Bambu Studio." }); e.sender.send("chat:event", { type: "done", ok: true }); }; ipcMain.handle(ch, f); ipcMain.on(ch, f); }
  }, printer);
  const w = await app.firstWindow(); await w.setViewportSize(size); if (dark) await w.emulateMedia({ colorScheme: "dark" });
  const errors = []; w.on("pageerror", (e) => errors.push(e.message)); w.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  // Every stop is measured in both looks: a field that melts into its background was Brooks's find, not ours (22 Dec)
  const seeing = async (bad) => {
    for (const look of dark ? ["light", "dark"] : ["dark", "light"]) { await w.emulateMedia({ colorScheme: look }); await w.waitForTimeout(350); const c = await w.evaluate(contrast); if (c.length) bad.push(`${look === "dark" ? "donker" : "licht"}, slecht te zien: ${c.join(" | ")}`); }
  };
  const stop = async (id, want, o = {}) => {
    await w.waitForTimeout(700); const s = await w.evaluate(look), bad = [];
    if (!s.head && !o.noHead) bad.push("geen kop: je weet niet waar je bent");
    if (want && !want.test(s.head)) bad.push(`kop is "${s.head}"`);
    if (s.primary.length > 1) bad.push(`${s.primary.length} hoofdknoppen: ${s.primary.join(", ")}`);
    if (!s.primary.length && !o.noButton) bad.push("geen hoofdknop: je weet niet wat je nu doet");
    if (!s.primarySeen) bad.push("hoofdknop pas te zien na scrollen");
    if (s.sideways) bad.push("pagina schuift opzij"); if (s.under) bad.push("tekst valt achter het menu");
    if (s.cut.length) bad.push(`afgeknipt: ${s.cut.join(" | ")}`);
    if (s.small.length) bad.push(`te klein om te raken: ${s.small.join(" | ")}`);
    const m = s.text.match(BAD_WORDS); if (m) bad.push(`techniek in beeld: "${m[0]}"`);
    if (o.text && !o.text.test(s.text)) bad.push(`mist op het scherm: ${o.text}`);
    await seeing(bad);
    if (errors.length) bad.push(`fout in de app: ${errors.splice(0).join(" / ").slice(0, 200)}`);
    const file = `${name}-${id}.png`; await w.screenshot({ path: path.join(OUT, file) });
    rows.push(`| ${name} ${id} | ${s.head || "-"} | ${s.primary.join(", ") || "-"} | ${bad.length ? "ROOD: " + bad.join("; ") : "GROEN"} | ${file} |`); if (bad.length) red++;
    console.log(bad.length ? "ROOD " : "GROEN", name, id, bad.join("; "));
  };
  // Closes whatever the last press opened, as a person would: Esc, else the sheet's own Sluit.
  const clear = async () => { for (let i = 0; i < 3; i++) { await w.keyboard.press("Escape"); await w.waitForTimeout(250); const x = w.getByRole("dialog").getByRole("button", { name: /^(Sluit|Annuleer)$/ }).first(); if (!(await x.isVisible().catch(() => false))) break; await x.click({ timeout: 1000 }).catch(() => {}); } };
  // Presses every button of the screen once, each time from a fresh copy of that screen.
  const round = async (id, goTo) => {
    await goTo(); await w.waitForTimeout(600); const all = await w.evaluate(buttons), names = all.map((x) => x.name), bad = [];
    const twice = [...new Set(names.filter((n, i) => n && names.indexOf(n) !== i))]; if (twice.length) bad.push(`dubbel: ${twice.join(" | ")}`);
    if (names.some((n) => !n)) bad.push("knop zonder naam");
    for (const { name: n, on } of all) {
      if (!n || on) continue; // the place you are in already is no action
      await clear(); await goTo(); await w.waitForTimeout(350);
      const hit = (await w.evaluate(buttons)).find((x) => x.name === n); if (!hit) continue; // an earlier press used it up (a question that was asked)
      const busy = () => app.evaluate(() => globalThis.opened.length + globalThis.asked.length);
      const before = await w.evaluate(state), out0 = await busy();
      try { await w.locator(`[data-walk="${hit.i}"]`).click({ timeout: 2500 }); } catch { bad.push(`"${n}" is niet in te drukken`); continue; }
      let same = !VIEWER.test(n); for (let i = 0; same && i < 10; i++) { await w.waitForTimeout(200); same = before === await w.evaluate(state) && out0 === await busy(); } // some answers take a moment on a busy machine
      if (same) bad.push(`"${n}" doet niets`);
    }
    if (errors.length) bad.push(`fout in de app: ${errors.splice(0).join(" / ").slice(0, 200)}`);
    rows.push(`| knoppen ${id} | ${names.length} knoppen | ${[...new Set(names)].join(", ")} | ${bad.length ? "ROOD: " + bad.join("; ") : "GROEN"} | - |`); if (bad.length) red++;
    console.log(bad.length ? "ROOD " : "GROEN", "knoppen", id, `(${names.length})`, bad.join("; "));
  };
  const did = async (what, check) => { let ok = false; for (let i = 0; i < 20 && !(ok = await check()); i++) await w.waitForTimeout(150); if (!ok) { red++; rows.push(`| ${name} | ${what} | - | ROOD: gebeurde niet | - |`); console.log("ROOD ", name, what); } };
  const tap = (n, exact = true) => w.getByRole("button", { name: n, exact }).first().click({ timeout: 5000 });
  try { await w.locator("#panel .pj-head").first().waitFor({ timeout: 15000 }); await run({ w, app, world, put, stop, tap, did, round, menu: (v) => w.locator(`.strip-row[data-view="${v}"]`).click({ timeout: 5000 }) }); }
  catch (e) { red++; rows.push(`| ${name} | vastgelopen | - | ROOD: ${e.message.replace(/\s+/g, " ").slice(0, 400)} | - |`); console.log("ROOD ", name, "vastgelopen:", e.message.slice(0, 300)); await w.screenshot({ path: path.join(OUT, `${name}-vast.png`) }).catch(() => {}); }
  await app.close(); brooks.close(); rmSync(world, { recursive: true, force: true });
}
const MAC = { width: 1280, height: 800 }, SMALL = { width: 800, height: 520 };

// 1. The whole road with the printer off, as it is on an evening: idea -> Claude -> fetch -> test print -> does not fit -> new version -> real print -> done
session("weg", PRINTER.off, MAC, async ({ w, app, world, put, stop, tap, did, menu }) => {
  await stop("01-begin", /Alles is klaar/);
  await tap("Nieuw project"); await w.getByLabel("Naam van het nieuwe project").fill("Deurbak steunbeugel"); await tap("Maak project");
  await stop("02-ontwerpen", /Ontwerp eerst in Claude/);
  await tap("Begin in Claude"); await did("Claude gaat open", async () => (await app.evaluate(() => globalThis.opened)).some((u) => u.startsWith("https://claude.ai/")));
  await stop("03-vraag-gekopieerd", /Ontwerp eerst/, { text: /Plak hem in Claude/ });
  await tap("Bewaar link"); await stop("04-zonder-link", /Ontwerp eerst/, { text: /Plak eerst de link/ });
  await w.getByLabel("Link naar het ontwerp in Claude").fill("https://claude.ai/artifact/voorbeeld"); await tap("Bewaar link");
  await stop("05-ophalen", /Haal je ontwerp op/);
  await tap("Haal ontwerp op"); await stop("06-niets-gevonden", /Haal je ontwerp op/);
  put("Downloads/deurbak.3mf", boxMf()); await tap("Haal ontwerp op"); await w.waitForTimeout(1500);
  await stop("07-proefprint", /proefprint/, { text: /printer staat uit[\s\S]*0\.1 · deurbak/ });
  await tap("Zet in Bambu Studio"); await stop("08-bezig", /proefprint/, { text: /Bezig met klaarzetten/ });
  await did("de proefprint staat klaar", async () => /Staat klaar in Bambu Studio[\s\S]*kies daar eerst het vak met PLA/.test(await w.evaluate(() => document.body.innerText))); await stop("08a-klaargezet", /proefprint/);
  put("projecten/bambu-tests/kapot", ""); await tap("Zet in Bambu Studio"); await did("een mislukte proef zegt dat", async () => /lukte niet[\s\S]*Vraag Kees/.test(await w.evaluate(() => document.body.innerText))); await stop("08a2-mislukt", /proefprint/); await tap("Vraag Kees"); await stop("08a3-kees-kijkt", /proefprint/, { text: /Staat klaar in Bambu Studio\./ });
  // Kees asks for permission: in words, with the command one tap away
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send("chat:event", { type: "ask", id: 1, tool: "Bash", input: { command: "rm ~/projecten/x/oud.json", description: "oude proef weghalen" } }));
  await w.evaluate(() => { document.body.setAttribute("data-kees-busy", ""); window.__pjStatus?.(); }); // as in real life: he is still working
  await stop("08b-kees-vraagt", /proefprint/, { text: /Mag Kees dit doen[\s\S]*Toon de opdracht/ }); await w.locator("#ask-no").click(); await w.evaluate(() => { document.body.removeAttribute("data-kees-busy"); window.__pjStatus?.(); });
  await did("Kees krijgt de vraag om te printen", async () => (await app.evaluate(() => globalThis.asked)).length > 0);
  await tap("Nee"); await w.getByLabel("Wat klopte niet aan de print").fill("gat te krap"); await tap("Kopieer en ga naar Claude"); await stop("09-past-niet", /proefprint/, { text: /Gekopieerd/ });
  put("Downloads/deurbak-2.3mf", boxMf(24)); await tap("Haal nieuwe versie op"); await w.waitForTimeout(1500); await stop("10-nieuwe-versie", /proefprint/);
  await w.getByRole("tab", { name: "Echte print" }).click(); await stop("10b-meteen-echt", /echte print/, { text: /nu · instellen en printen[\s\S]*Goed geprint/ }); await w.getByRole("tab", { name: "Proefprint" }).click(); // the headline follows the choice
  await tap("Ja, past"); await stop("11-echte-print", /echte print/, { text: /Kies eerst het materiaal/ });
  await did("zonder materiaal gaat er niets naar Bambu Studio", () => w.getByRole("button", { name: "Zet in Bambu Studio" }).isDisabled());
  await w.getByLabel("Materiaal").selectOption("ASA"); await w.getByLabel("Aantal").selectOption("2"); await w.getByText("Meer instellingen").click(); await w.getByLabel("Wanden").selectOption("4"); await w.getByLabel("Vulling").selectOption("40%"); await stop("12-instellingen", /proef in ASA/, { text: /nog niet gepast in ASA[\s\S]*Eén stuk in ASA/ });
  await w.getByLabel("Materiaal").selectOption("ASA-CF08"); await stop("12a-asa-cf08", /ASA-CF08 kan nog niet/, { text: /printprofiel van de maker/ });
  await did("zonder het profiel van de maker gaat er niets naar Bambu Studio", () => w.getByRole("button", { name: "Zet proef in Bambu Studio" }).isDisabled()); await w.getByLabel("Materiaal").selectOption("ASA"); await w.waitForTimeout(400);
  rmSync(path.join(world, "projecten/bambu-tests/kapot")); await tap("Zet proef in Bambu Studio"); await did("de pasproef in ASA staat klaar", async () => /Staat klaar in Bambu Studio \(ASA\)/.test(await w.evaluate(() => document.body.innerText)));
  await did("de pasproef is één stuk", async () => readFileSync(path.join(world, "projecten/bambu-tests/keuzes"), "utf8").trim() === '{"wall_loops":"4","sparse_infill_density":"40%"}'); await stop("12c-pasproef", /proef in ASA/, { text: /Past hij in ASA/ });
  await w.getByLabel("Bestand", { exact: true }).selectOption({ index: 1 }); await stop("12d-ander-bestand", /proef in ASA/); await w.getByLabel("Bestand", { exact: true }).selectOption({ index: 0 }); await w.waitForTimeout(400);
  await tap("Ja, past"); await stop("12e-past-in-asa", /echte print/, { text: /Deze maat past in ASA/ }); await did("de pasproef telt niet als echte print", async () => !/Staat klaar in Bambu Studio \(ASA\)/.test(await w.evaluate(() => document.body.innerText)));
  await tap("Zet in Bambu Studio"); await did("de echte print staat klaar", async () => /Staat klaar in Bambu Studio \(ASA\)[\s\S]*Droog het filament eerst[\s\S]*1 u 15 min, 12 g/.test(await w.evaluate(() => document.body.innerText))); await stop("12b-echt-klaar", /echte print/);
  await did("de keuzes gaan mee naar de slicer", async () => readFileSync(path.join(world, "projecten/bambu-tests/keuzes"), "utf8").trim() === '{"wall_loops":"4","sparse_infill_density":"40%","copies":2}');
  await w.getByText("Meer instellingen").click(); await w.getByText("Meer: bestanden en foto's").click(); await stop("13-bestanden", /echte print/);
  await menu("home"); await stop("14-verder-waar-je-was", /Deurbak/);
  await tap("Verder met Deurbak steunbeugel"); await stop("15-terug-in-project", /echte print/);
  await tap("Ja, klaar"); await stop("16-klaar", /Klaar/);
  await w.getByRole("tab", { name: "Proefprint" }).click(); await stop("16a-bewaard", /Klaar/, { text: /Bewaarde print: versie 1\.0, ASA/ });
  await tap("Zet opnieuw klaar"); await did("later opnieuw: dezelfde print", async () => /Staat klaar in Bambu Studio \(ASA\)/.test(await w.evaluate(() => document.body.innerText))); await stop("16b-opnieuw", /Klaar/);
  await tap("Verder in Claude"); await did("alles gaat mee naar Claude", async () => /Deurbak steunbeugel[\s\S]*ASA, 4 wanden, 40% vulling/.test(await app.evaluate(({ clipboard }) => clipboard.readText()))); await stop("16c-verder-in-claude", /Klaar/, { text: /Plak het in Claude/ });
  await menu("chat"); await stop("17-chat", null, { noHead: true, noButton: true });
  await tap("Naar het project"); await stop("18-van-chat-naar-project", /Klaar/);
  await w.locator("#back").click(); await stop("19-terug", null, { noHead: true, noButton: true });
  await w.locator("#general").click(); await stop("20-algemene-chat", /Vraag het aan Kees/, { noButton: true });
  await tap("Welk filament kan tegen motorwarmte?"); await stop("21-vraag-gesteld", null, { noHead: true, noButton: true, text: /motorwarmte/ });
});
// 2. The printer page in every state, with a spool picked by hand
for (const [k, want] of [["off", /staat uit/], ["idle", /Klaar om te printen/], ["busy", /bezig/], ["fout", /mis/]])
  session(`printer-${k}`, PRINTER[k], MAC, async ({ w, stop, tap, menu }) => {
    await menu("printer"); await stop("1", want);
    if (k !== "off") return;
    await w.getByRole("button", { name: "AMS 2 Pro vak 1: spoel wijzigen" }).click(); await stop("2-vak-kiezen", want);
    await w.getByLabel("Spoel in AMS 2 Pro vak 1").selectOption("spool-2"); await stop("3-spoel-gekozen", want, { text: /ASA · Test rood/ });
    await w.getByText(/Alle spoelen/).click(); await tap("Nr 2 · ASA · Test rood aanpassen"); await w.getByLabel(/Gewicht nu in gram, Nr 2 · ASA · Test rood/).fill("750"); await w.keyboard.press("Enter"); await stop("4-gewicht", want, { text: /ca\. 750 g/ });
  });
session("printer-timeout", { state: "error", nozzle: null, bed: null, job: { error: "Printer connection timed out. Check the printer and the local network." }, units: [] }, MAC, async ({ stop, menu }) => { await menu("printer"); await stop("1", /staat uit/); }); // as the Mac really answered on 22 Dec
session("printer-stil", null, MAC, async ({ stop, menu }) => { await menu("printer"); await stop("1", /Geen antwoord/); }); // the read gives nothing at all
// The new roll: QR, two photos from the "phone", check, save; then it stands in the list.
session("rol", PRINTER.off, MAC, async ({ app, w, stop, tap, did, menu }) => {
  await menu("printer"); await stop("1", /staat uit/, { text: /Rol toevoegen/ });
  await w.evaluate(() => { const start = window.cad.roll.start; window.walkRoll = null; window.cad.roll.start = async () => (window.walkRoll = await start()); }).catch(() => {});
  await tap("Rol toevoegen"); await stop("2-qr", /staat uit/, { text: /Scan met de camera/, noButton: true });
  await tap("Sluit"); await tap("Rol toevoegen"); await w.locator(".roll-qr").waitFor();
  const url = await w.evaluate(async () => (await window.cad.roll.start()).url);
  const jpg = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==", "base64");
  const base = url.replace(/\/[0-9a-f]{32}$/, ""), token = url.slice(base.length + 1);
  for (const kind of ["barcode", "label"]) await fetch(`${base}/roll/${token}/${kind}?name=a.jpg`, { method: "POST", body: jpg });
  await did("het controlescherm komt", async () => w.getByRole("button", { name: "Bewaar de rol" }).isVisible());
  await stop("3-controle", /staat uit/, { text: /Kijk het na/ });
  await tap("Bewaar de rol"); await did("de rol staat erin", async () => /Spoel 3 staat erin/.test(await w.evaluate(() => document.body.innerText)));
  await stop("4-bewaard", /staat uit/, { text: /naar de Zebra[\s\S]*Zo laad je PPS-GF20[\s\S]*geharde nozzle/, noButton: true });
  await tap("Klaar"); await did("de lijst staat open met de nieuwe rol", () => w.getByText(/Nr 3 · PPS-GF20/).first().isVisible()); await stop("5-in-de-lijst", /staat uit/, { text: /Nr 3 · PPS-GF20 · Grey/ });
  // a filament for the loose holder, put in an AMS slot: said before it is stored
  const stock = await app.evaluate(() => process.env.BROOKS_APP_URL); await fetch(stock, { method: "POST", body: JSON.stringify({ action: "add", brand: "Polymaker", material: "ASA-CF08", colour: "Sand", weightG: 500 }) });
  await w.waitForTimeout(5200); // the app keeps one stock read for 5 s
  await menu("home"); await menu("printer"); await w.getByText("Alle spoelen (4)").waitFor({ timeout: 8000 }); await w.getByRole("button", { name: "AMS 2 Pro vak 1: spoel wijzigen" }).click(); await w.getByLabel("Spoel in AMS 2 Pro vak 1").selectOption({ label: (await w.getByLabel("Spoel in AMS 2 Pro vak 1").locator("option").allTextContents()).find((x) => /ASA-CF08/.test(x)) });
  await did("ASA-CF08 in de AMS: eerst een waarschuwing", async () => /ASA-CF08 gaat rechtstreeks de printer in/.test(await w.evaluate(() => document.body.innerText)) && w.evaluate(() => { const b = [...document.querySelectorAll(".slot-menu button")].find((x) => x.textContent === "Toch in dit vak"); return b.getBoundingClientRect().bottom <= innerHeight; })); await stop("6-niet-in-ams", /staat uit/);
});
// 3. The smallest window and the dark look
session("klein", PRINTER.idle, SMALL, async ({ stop, menu, w }) => { await stop("1-projecten", null); await w.getByRole("button", { name: /^Open / }).first().click(); await stop("2-project", null); await menu("printer"); await stop("3-printer", null); await menu("chat"); await stop("4-chat", null, { noHead: true, noButton: true }); });
session("donker", PRINTER.idle, MAC, async ({ stop, menu, w }) => { await stop("1-projecten", null); await w.getByRole("button", { name: /^Open / }).first().click(); await stop("2-project", null); await menu("printer"); await stop("3-printer", null); await menu("chat"); await stop("4-chat", null, { noHead: true, noButton: true }); }, true);

// 4. Every button of every screen, once
// The page only changes when Brooks presses something, and a refresh keeps the place he scrolled to (Brooks 22 Dec: "dan scroll ik naar beneden en dan zit
// ik ineens weer in projecten en dan weer in chat"). Slow answers and many projects, as on his Mac; real wheel steps with a run-out, also past the end.
session("scroll", PRINTER.idle, SMALL, async ({ app, w, menu, did, put }) => {
  const chat = Array.from({ length: 40 }, (_, i) => ({ cls: i % 2 ? "ai" : "me", text: `Bericht ${i} over de spiegelvoet, lang genoeg om twee regels te vullen in de smalle kolom van het project.` }));
  await w.evaluate(async (log) => { for (const p of (await window.cad.projects()).projects) await window.cad.saveChat(p.path, { sessionId: null, log }); await window.cad.saveChat("general", { sessionId: null, log }); }, chat);
  const slow = (ch, ms) => app.evaluate(({ ipcMain }, [c, t]) => { const all = ipcMain._invokeHandlers, was = globalThis[`was:${c}`] ??= all.get(c); all.set(c, async (...a) => { await new Promise((r) => setTimeout(r, t)); return was(...a); }); }, [ch, ms]);
  const at = () => w.evaluate(() => ({ view: document.body.dataset.view, title: document.getElementById("title").textContent, heads: [...document.querySelectorAll("#panel .pj-head")].map((x) => x.textContent), tiles: document.querySelectorAll("#panel .lib-grid").length, kees: !!document.querySelector(".kees")?.isConnected, top: Math.round(document.getElementById("stage").scrollTop), log: Math.round(document.getElementById("log").scrollTop) }));
  const wheel = async (sel, dir) => { const b = await w.locator(sel).first().boundingBox(); await w.mouse.move(b.x + Math.min(b.width / 2, 200), Math.max(90, Math.min(b.y + b.height / 2, SMALL.height - 60))); for (const d of [30, 90, 160, 220, 160, 110, 70, 40, 24, 14, 8, 4, 2, 1]) for (let i = 0; i < 3; i++) { await w.mouse.wheel(0, dir * d); await w.waitForTimeout(16); } await w.waitForTimeout(250); };
  const tile = () => w.getByRole("button", { name: "Open Spiegelvoet" }).first().click();
  const only1 = (s, view) => s.view === view && s.heads.length === 1 && s.kees && (view === "home" || !s.tiles);
  // a page that is still loading when he goes on may not land in the page he is on now
  await menu("home"); await w.waitForTimeout(500); await tile(); await w.waitForTimeout(700); await menu("chat"); await w.waitForTimeout(400);
  await slow("projects:list", 1200); await menu("home"); await w.waitForTimeout(100); await w.evaluate(() => { const b = [...document.querySelectorAll("#projects button")].find((x) => /spiegelvoet/.test(x.title)); b.click(); document.getElementById("head-open").click(); });
  await w.waitForTimeout(2200); await did("Projecten komt niet onder het open project te staan", async () => only1(await at(), "project")); await w.screenshot({ path: path.join(OUT, "scroll-1-project.png"), fullPage: true });
  await slow("projects:list", 0); await slow("stage:view", 900); await menu("home"); await w.waitForTimeout(2600); await tile(); await w.waitForTimeout(100); await menu("printer"); await w.waitForTimeout(2400);
  await did("een traag project komt niet over Printer heen", async () => only1(await at(), "printer")); await slow("stage:view", 0);
  for (const view of ["home", "project", "printer", "chat"]) {
    if (view === "project") { await menu("home"); await w.waitForTimeout(500); await tile(); } else await menu(view);
    await w.waitForTimeout(900); const box = view === "chat" ? "#log" : "#stage", pos = async () => { const s = await at(); return view === "chat" ? s.log : s.top; }; const was = await at();
    if (view === "chat") await wheel(box, -1); await wheel(box, 1); await wheel(box, 1); await wheel(box, 1); const low = await at();
    await did(`${view}: scrollen wisselt niet van scherm`, async () => low.view === was.view && low.title === was.title && low.heads.length === was.heads.length);
    const end = await w.evaluate((b) => { const x = document.querySelector(b); return x.scrollHeight - x.clientHeight - x.scrollTop; }, box); await did(`${view}: het wiel komt tot het einde`, async () => end < 3);
    await wheel(box, -1); await w.evaluate((b) => { const x = document.querySelector(b); x.scrollTop = Math.round((x.scrollHeight - x.clientHeight) / 2); }, box); const mid = await pos();
    // what refreshes by itself: the printer, a new file in the project, an answer of Kees
    put(`projecten/cad-spiegelvoet/.brooks-cad/v1/nieuw-${view}.3mf`, boxMf(9));
    await app.evaluate(({ BrowserWindow }) => { const c = BrowserWindow.getAllWindows()[0].webContents; c.send("chat:event", { type: "text", text: "Antwoord van Kees tijdens het scrollen. ".repeat(12) }); c.send("chat:event", { type: "done", ok: true }); });
    await w.evaluate(() => { window.dispatchEvent(new Event("cad-printer")); window.__pjPrep?.(); }); await w.waitForTimeout(1500);
    const now = await at(), p = await pos(); await did(`${view}: verversen houdt scherm en plek vast (${mid} werd ${p})`, async () => now.view === was.view && now.title === was.title && Math.abs(p - mid) < 4);
    await wheel(box, -1); await wheel(box, -1); const up = await at(); await did(`${view}: terug naar boven blijft op dit scherm`, async () => up.view === was.view && (view === "chat" || up.top === 0));
  }
  // a file chosen in one project says nothing about the next one (22 Dec: the 3D picture of every other project stayed away)
  put("projecten/cad-tweede/.brooks-cad/project.json", { name: "Tweede", versions: [{ n: 1, label: "v1", status: "concept", notes: "", feedback: "", files: { f3d: [], threemf: ["tweede.3mf"], photo: [], drawing: [], settings: [] } }] }); put("projecten/cad-tweede/.brooks-cad/v1/tweede.3mf", boxMf(12));
  await menu("home"); await w.waitForTimeout(600); await tile(); await w.waitForTimeout(700); await w.getByLabel("Bestand", { exact: true }).selectOption({ index: 1 });
  const legend = () => w.evaluate(() => document.querySelector("#panel .canvas-legend")?.textContent ?? ""); await did("het gekozen bestand staat in beeld", async () => /nieuw-/.test(await legend()));
  await menu("home"); await w.waitForTimeout(600); await w.getByRole("button", { name: /Tweede/ }).first().click(); await did("een ander project laat zijn eigen onderdeel zien", async () => /tweede\.3mf/.test(await legend()));
});
// The filament is not in the printer (Brooks 22 Dec: "geef het wat duidelijker aan"): said before he presses, with what to do, and it lets go once it is in.
session("filament", PRINTER.idle, MAC, async ({ world, w, menu, put, stop, tap, did }) => {
  const ams = (list, more = {}) => put("projecten/bambu-tests/ams", `APP-FILAMENT ${JSON.stringify({ in: list, los: ["TPU"], ...more })}\n`), off = (n) => w.getByRole("button", { name: n, exact: true }).isDisabled();
  put("projecten/cad-proefstuk/.brooks-cad/project.json", { name: "Proefstuk", versions: [{ n: 1, label: "v1", status: "concept", notes: "", feedback: "", files: { f3d: [], threemf: ["proefstuk.3mf"], photo: [], drawing: [], settings: [] } }] }); put("projecten/cad-proefstuk/.brooks-cad/v1/proefstuk.3mf", boxMf());
  ams(["ASA"]); await menu("chat"); await w.waitForTimeout(300); await menu("home"); await w.waitForTimeout(800); await w.getByRole("button", { name: /Proefstuk/ }).first().click();
  await did("zonder PLA staat de knop uit", async () => off("Eerst PLA laden")); await stop("1-geen-pla", /Doe eerst PLA in de printer/, { text: /geen PLA in de AMS[\s\S]*Leg een rol PLA in een vrij vak/ });
  await tap("Ik heb PLA geladen"); await did("nog niet geladen: dat staat er", async () => /Ik zie nog geen PLA/.test(await w.evaluate(() => document.body.innerText))); await stop("2-nog-niet", /Doe eerst PLA/);
  await did("zonder PDF geen printknop voor de tekening", async () => !(await w.getByRole("button", { name: "Print op ware grootte" }).count()));
  ams(["ASA", "PLA"]); await tap("Ik heb PLA geladen"); await did("PLA geladen: de knop gaat aan", async () => !(await off("Zet in Bambu Studio"))); await stop("3-geladen", /proefprint/);
  ams(["PLA"]); await w.waitForTimeout(200); await w.getByRole("tab", { name: "Echte print" }).click(); await w.getByLabel("Materiaal").selectOption("PETG"); await did("de echte print noemt zijn eigen materiaal", async () => off("Eerst PETG laden")); await stop("4-geen-petg", /Doe eerst PETG in de printer/, { text: /Je koos PETG/ });
  await w.getByLabel("Materiaal").selectOption("ASA-CF08"); await stop("5-losse-spoel", /ASA-CF08 kan nog niet/); // never through the AMS: no word about loading it there
  // the manual stands with the button the moment the material needs it (Brooks 22 Dec), and Bambu Studio is told: the loose spool, no AMS slot
  put("projecten/bambu-tests/materials.json", { "ASA-CF08": { filament_profile: "x" } }); await menu("home"); await w.waitForTimeout(300); await w.getByRole("button", { name: /Proefstuk/ }).first().click(); await w.waitForTimeout(500); await w.getByRole("tab", { name: "Echte print" }).click();
  await stop("5b-handleiding", /proef in ASA-CF08/, { text: /Zo print je met ASA-CF08[\s\S]*bovenste ingang[\s\S]*AMS HT: 80 °C, minstens 6 uur[\s\S]*lijmstift/ });
  await tap("Zet proef in Bambu Studio"); await did("na het klaarzetten: de losse spoel, geen AMS-vak", async () => { const t = await w.evaluate(() => document.body.innerText); return /losse spoel met ASA-CF08, dan pas Print/.test(t) && !/AMS-vak/.test(t); }); await stop("5c-klaargezet", /proef in ASA-CF08/);
  // the nozzle is read from the printer: a wrong one stops him with the reason, the right one lets go
  const nozzle = (type) => ams(["PLA"], { nozzles: [{ kant: "rechts", type, maat: 0.4 }], ams: { rechts: ["AMS 2 Pro"], links: ["AMS HT"] } });
  nozzle("HS00"); await menu("home"); await w.getByRole("button", { name: /Proefstuk/ }).first().click(); await w.waitForTimeout(500); await w.evaluate(() => window.__pjLook(true)); await w.getByRole("tab", { name: "Echte print" }).click();
  await did("verkeerde nozzle: de knop staat uit", async () => off("Eerst een andere nozzle")); await stop("5d-nozzle", /Eerst een andere nozzle/, { text: /roestvrij staal[\s\S]*slang van de AMS 2 Pro uit de bovenste ingang/ });
  nozzle("HS01"); await tap("Ik heb de nozzle gewisseld"); await did("goede nozzle: de knop gaat aan", async () => !(await off("Zet proef in Bambu Studio")));
  // the drawing on paper (Brooks 22 Dec): a button as soon as there is a PDF; it goes out at its real size, the sheet he chose
  put("projecten/cad-proefstuk/.brooks-cad/v1/tekening-1op1.pdf", "%PDF-1.4 /Type /Page /Type /Page "); await menu("home"); await w.waitForTimeout(400); await w.getByRole("button", { name: /Proefstuk/i }).first().click(); await w.waitForTimeout(700);
  await w.getByLabel("Welk blad").selectOption("Blad 2"); await tap("Print op ware grootte"); await did("de tekening gaat op 100% naar de printer", async () => existsSync(path.join(world, "lp-args")) && /-d HP_OfficeJet -n 1 -P 2 .*print-scaling=none.*tekening-1op1\.pdf/.test(readFileSync(path.join(world, "lp-args"), "utf8"))); await stop("6-tekening", /proefprint/, { text: /Verstuurd naar HP OfficeJet/ });
  // a file Claude already sliced (Brooks 22 Dec: "zodat hij naar Bamboo Studio kan met alle juiste settings"): nothing to set, it goes as it is
  const klaar = (s, g) => boxMf(7, [["Metadata/slice_info.config", `<metadata key="prediction" value="${s}"/><metadata key="weight" value="${g}"/><filament id="1" type="ASA-CF"/><nozzle id="1" extruder_id="2"/>`], ["Metadata/project_settings.config", '{"filament_settings_id":["x"]}']]);
  put("projecten/cad-deurleer/.brooks-cad/project.json", { name: "Deurleer", versions: [{ n: 1, label: "v1", status: "concept", notes: "", feedback: "", files: { f3d: [], threemf: ["proef.gcode.3mf", "deuren.gcode.3mf"], photo: [], drawing: [], settings: [] } }] });
  put("projecten/cad-deurleer/.brooks-cad/v1/proef.gcode.3mf", klaar(3014, 6.09)); put("projecten/cad-deurleer/.brooks-cad/v1/deuren.gcode.3mf", klaar(26263, 89.91));
  await menu("home"); await w.waitForTimeout(400); await w.getByRole("button", { name: /Deurleer/ }).first().click(); await w.waitForTimeout(700);
  await did("kant-en-klaar bestand: niets in te stellen", async () => !(await w.getByLabel("Materiaal").count()) && !(await w.getByRole("tab", { name: "Proefprint" }).count()));
  await stop("7-kant-en-klaar", /Maak de echte print/, { text: /al helemaal ingesteld[\s\S]*ASA-CF08, 50 min, 6 g/ });
  await w.getByRole("combobox", { name: "Bestand" }).selectOption({ label: "0.1 · deuren.gcode.3mf" }); await did("het andere bestand noemt zijn eigen tijd", async () => /7 u 18 min, 90 g/.test(await w.evaluate(() => document.body.innerText)));
  const oud = readdirSync(path.join(world, "projecten/bambu-tests/ready")).length; await tap("Zet in Bambu Studio"); await did("het gaat ongewijzigd door, zonder opnieuw slicen", async () => /Staat klaar in Bambu Studio \(ASA-CF08\)/.test(await w.evaluate(() => document.body.innerText)) && readdirSync(path.join(world, "projecten/bambu-tests/ready")).length === oud); await stop("7b-klaargezet", /Maak de echte print/, { text: /losse spoel met ASA-CF08/ });
});
const project = async (w, menu) => { await menu("home"); await w.waitForTimeout(300); await w.getByRole("button", { name: "Open Spiegelvoet" }).first().click(); };
for (const [id, go] of [["home", (w, m) => m("home")], ["project", project], ["versies", async (w, m) => { await project(w, m); await w.locator("#versies").click(); }], ["printer", (w, m) => m("printer")], ["chat", async (w, m) => { await m("chat"); await w.locator("#general").click(); }]])
  session(`knoppen-${id}`, PRINTER.idle, MAC, async ({ w, menu, round }) => round(id, () => go(w, menu)));

const at = availableParallelism(); await Promise.all(Array.from({ length: Math.max(1, Math.min(4, at - 1)) }, async () => { for (let j; (j = jobs.shift());) await j(); }));
rows.sort();
writeFileSync(path.join(OUT, "report.md"), `# Doorloop als Brooks\n\n${red ? `${red} ROOD` : "Alles GROEN"}\n\n| Stop | Kop | Hoofdknop | Oordeel | Beeld |\n| --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`);
console.log(red ? `walk: ${red} ROOD, zie work/walk/report.md` : `walk: alles GROEN (${rows.length} stops)`); process.exit(red ? 1 : 0);
