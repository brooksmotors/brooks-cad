// @ts-check
import { app, BrowserWindow, ipcMain, nativeImage, safeStorage, shell } from "electron";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";
import { homedir, userInfo } from "node:os";
import { readdir, readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { runTurn, askOnce } from "./agent.mjs";
import { startPhoneServer } from "./phone.mjs";
import { readablePhoto } from "./photo.mjs";
import { parseStatus, STATUS_PROMPT } from "./status.mjs";
import { parseGrams } from "./spools.mjs";
import { appSlot, asSpools, pair, spoolNumber, stock } from "./brooks-link.mjs";
import { greyOf, readBarcode } from "./barcode.mjs";
import { guideFor } from "./load-guide.mjs";
import { kindOf, LABEL_PROMPT, parseLabel } from "./roll.mjs";
import QRCode from "qrcode";
import { compactLog } from "./compact.mjs";
import { summaryPrompt, summaryLog } from "./summarize.mjs";
import { isCadProject } from "./cad-folder.mjs";
import * as V from "./versions.mjs";
import * as D from "./drawing.mjs";
import * as F from "./flow.mjs";
import * as ST from "./stage.mjs";
import * as P from "./prompts.mjs";
import * as M from "./mesh.mjs";
import { access } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname } from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { sendFeedback } from "./feedback.mjs";
import { printReal, sheets } from "./paper.mjs";
import { filamentIn, isSliced, notReady, openSliced, preparePrint, slicedFacts } from "./prepare.mjs";
import { cleanDesignUrl, findExport } from "./export-pickup.mjs";

const ROOT = join(homedir(), "projecten");
// Dutch native controls ("Bestand kiezen", not "Choose file") and dates, whatever the Mac's language.
app.commandLine.appendSwitch("lang", "nl");

const here = dirname(fileURLToPath(import.meta.url));
/** @type {BrowserWindow | null} */
let win = null;
/** @type {Map<number, (ok: boolean) => void>} */
const pending = new Map();
let nextId = 1;
/** @type {AbortController | null} */
let current = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 800, minHeight: 520,
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 22, y: 21 }, // centred in the 56 px top row
    backgroundColor: "#1c1c1e",
    webPreferences: { preload: join(here, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
  win.loadFile(join(here, "renderer", "index.html"));
}

// Saved chats: one file per chat (general + one per project folder) in the app's own data folder.
const chatFile = (/** @type {string} */ key) =>
  join(app.getPath("userData"), "chats", Buffer.from(key).toString("base64url") + ".json");
ipcMain.handle("chat:load", async (_e, key) => {
  try { return { ...JSON.parse(await readFile(chatFile(String(key)), "utf8")), at: (await stat(chatFile(String(key)))).mtimeMs }; } catch { return { sessionId: null, log: [], at: null }; }
});
ipcMain.handle("chat:save", async (_e, key, data) => {
  await mkdir(join(app.getPath("userData"), "chats"), { recursive: true });
  await writeFile(chatFile(String(key)), JSON.stringify({ sessionId: data.sessionId ?? null, log: compactLog(data.log ?? []) }));
});

// "Chat samenvatten": Kees writes a good summary, the long chat (and its Claude session) is replaced by it. The summary goes along with the next message.
ipcMain.handle("chat:summarize", async (_e, key) => {
  try {
    const chat = JSON.parse(await readFile(chatFile(String(key)), "utf8"));
    const text = (await askOnce(summaryPrompt(chat.log ?? []), "sonnet")).trim();
    if (text.length < 40) return { ok: false, error: "Geen bruikbare samenvatting. Het gesprek is niet veranderd." };
    const log = summaryLog(text);
    await writeFile(chatFile(String(key)), JSON.stringify({ sessionId: null, log }));
    return { ok: true, log };
  } catch (err) { return { ok: false, error: String(/** @type {Error} */ (err).message ?? err) }; }
});

// Printer panel: one read-only question to Claude, only when Brooks presses "Ververs" (no polling, no tokens otherwise).
ipcMain.handle("printer:status", async () => {
  try {
    const o = parseStatus(await askOnce(STATUS_PROMPT, undefined, 90_000));
    if (o && !(o.units ?? []).length) { // printer off: the spools of the last good read stay, with the time they were read
      const prev = await loadJson("printer-last.json", null);
      if (prev?.status?.units?.length) { o.units = prev.status.units; o.unitsAt = prev.status.unitsAt ?? prev.at; }
    }
    if (o && (o.state != null || o.nozzle != null || (o.units ?? []).length)) await saveJson("printer-last.json", { status: o, at: new Date().toISOString() });
    return o ? { ok: true, status: o } : { ok: false, error: "Geen leesbaar antwoord van de printer." };
  } catch (err) { return { ok: false, error: String(/** @type {Error} */ (err).message ?? err) }; }
});

// Small local state in the app's own folder (last printer status, grams per spool).
const stateFile = (/** @type {string} */ f) => join(app.getPath("userData"), f);
const loadJson = async (/** @type {string} */ f, /** @type {any} */ dflt) => { try { return JSON.parse(await readFile(stateFile(f), "utf8")); } catch { return dflt; } };
// The read-change-write of the small state files runs one at a time too.
let stateChain = Promise.resolve();
const inState = (/** @type {() => Promise<any>} */ fn) => { const r = stateChain.then(fn, fn); stateChain = r.catch(() => {}); return r; };
// One write at a time per file (two quick edits must not share a .tmp file or lose each other).
/** @type {Map<string, Promise<unknown>>} */ const writing = new Map();
const saveJson = (/** @type {string} */ f, /** @type {any} */ v) => {
  const run = async () => { const t = stateFile(f) + "." + process.pid + "." + Math.random().toString(36).slice(2) + ".tmp"; await writeFile(t, JSON.stringify(v)); await (await import("node:fs/promises")).rename(t, stateFile(f)); };
  const next = (writing.get(f) ?? Promise.resolve()).then(run, run);
  writing.set(f, next.catch(() => {}));
  return next;
};
ipcMain.handle("printer:last", () => loadJson("printer-last.json", null));
// The one filament stock is the Brooks app (Brooks 22 Dec): spools, grams and AMS slots are read and written there.
// The key sits encrypted in the Mac's Keychain; nothing of the stock itself is kept on the Mac.
const keyFile = () => stateFile("brooks-link.bin");
// The walk and tests run against a stand-in app (BROOKS_APP_URL) and bring their own key.
const linkKey = async () => { if (process.env.BROOKS_APP_URL && process.env.BROOKS_CAD_TEST_KEY) return process.env.BROOKS_CAD_TEST_KEY; try { return safeStorage.decryptString(await readFile(keyFile())); } catch { return null; } };
/** @type {{ at: number, data: any } | null} */
let stockRead = null;
const readStock = async (fresh = false) => {
  if (!fresh && stockRead && Date.now() - stockRead.at < 5000) return stockRead.data;
  const data = await stock(await linkKey());
  stockRead = data.error ? null : { at: Date.now(), data };
  return data;
};
const writeStock = async (/** @type {object} */ body) => { const r = await stock(await linkKey(), body); stockRead = null; return r; };
ipcMain.handle("stock:state", async () => { const s = await readStock(true); return s.error ? { ok: false, unlinked: !!s.unlinked, error: s.error } : { ok: true, products: s.products, kinds: s.kinds }; });
ipcMain.handle("stock:link", async () => {
  if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: "De Sleutelhanger van de Mac is niet beschikbaar." };
  const r = await pair((url) => shell.openExternal(url));
  if (!r.ok) return r;
  await writeFile(keyFile(), safeStorage.encryptString(r.key));
  stockRead = null; win?.focus();
  return { ok: true };
});
ipcMain.handle("filament:list", async () => asSpools(await readStock()).spools);
ipcMain.handle("slots:get", async () => asSpools(await readStock()).slots);
ipcMain.handle("slots:set", async (_e, slot, key) => {
  const at = appSlot(String(slot ?? "")); if (!at) return { error: "Dat vak bestaat niet." };
  return writeStock({ action: "slot", slot: at, number: key ? spoolNumber(String(key)) : null });
});
ipcMain.handle("spool:grams", async () => asSpools(await readStock()).grams);
ipcMain.handle("spool:set", (_e, sp, grams, used, tag) => inState(async () => {
  const number = spoolNumber(sp?.sku); if (number == null) return { error: "Deze spoel staat niet in de Brooks-app." };
  const weigh = grams != null && grams !== "", n = parseGrams(weigh ? grams : used);
  if (n == null) return { error: "Geef een gewicht tussen 0 en 10000 gram." };
  // Which prints were already taken off is the Mac's own note (the slice files are on the Mac).
  const applied = await loadJson("spool-applied.json", {}), t = !weigh && typeof tag === "string" ? tag.slice(0, 200) : "";
  if (t && applied[t]) return { error: "Dit verbruik is al afgetrokken." };
  const r = await writeStock({ action: weigh ? "weigh" : "used", number, grams: n });
  if (r.error) return r;
  if (t) await saveJson("spool-applied.json", { ...applied, [t]: new Date().toISOString() });
  return { all: asSpools(await readStock(true)).grams };
}));

// "Rol toevoegen": a QR for the phone, a photo of the barcode and one of the label, then he checks and saves.
/** @type {{ url: string | null, close: () => void } | null} */
let rollPhone = null;
let barcode = "";
const stopRoll = () => { rollPhone?.close(); rollPhone = null; };
const tell = (/** @type {any} */ ev) => win?.webContents.send("chat:event", { type: "roll", ...ev });
async function barcodeOf(/** @type {string} */ file) {
  let img = nativeImage.createFromPath(file);
  if (img.isEmpty()) return "";
  if (img.getSize().width > 2000) img = img.resize({ width: 2000 });
  const { width, height } = img.getSize();
  return readBarcode(greyOf(img.toBitmap(), width, height), width, height);
}
ipcMain.handle("roll:start", async () => {
  stopRoll(); barcode = "";
  const state = await readStock(true);
  if (state.error) return { ok: false, unlinked: !!state.unlinked, error: state.error };
  const server = await startPhoneServer(async (raw, kind) => {
    const file = await readablePhoto(raw, photoDir());
    if (kind === "barcode") { barcode = await barcodeOf(file); return tell({ step: "barcode" }); }
    tell({ step: "reading" });
    let label = parseLabel("");
    try { label = parseLabel(process.env.BROOKS_APP_URL && process.env.BROOKS_CAD_TEST_LABEL ? process.env.BROOKS_CAD_TEST_LABEL : await askOnce(LABEL_PROMPT(file), "sonnet", 90_000)); } catch { /* the fields stay empty, he types them */ }
    const known = (await readStock(true));
    const match = barcode ? (known.products ?? []).find((/** @type {any} */ p) => p.barcode === barcode) : null;
    const shot = nativeImage.createFromPath(file);
    const photo = shot.isEmpty() ? null : shot.resize({ width: Math.min(900, shot.getSize().width) }).toDataURL();
    tell({ step: "check", photo, label, barcode, partId: match?.id ?? "", kind: kindOf(label.material, (known.kinds ?? []).map((/** @type {any} */ k) => k.key)), products: known.products ?? [], kinds: known.kinds ?? [] });
    stopRoll();
  }, { roll: true });
  rollPhone = server;
  return { ok: true, qr: server.url ? await QRCode.toDataURL(server.url, { margin: 1, width: 260 }) : null, ...(process.env.BROOKS_APP_URL ? { url: server.url } : {}) };
});
ipcMain.handle("guide:for", (_e, name) => guideFor(String(name ?? "")));
ipcMain.handle("roll:stop", () => stopRoll());
ipcMain.handle("roll:save", (_e, o) => writeStock({ ...o, action: "add" }));
app.on("before-quit", stopRoll);

// What the latest slices use (written by prepare_print.py next to the sliced file): grams per filament, as the slicer says.
ipcMain.handle("usage:list", async () => {
  const dir = join(ROOT, "bambu-tests", "ready");
  const { stat } = await import("node:fs/promises");
  const out = [];
  for (const f of await readdir(dir).catch(() => [])) {
    if (!f.endsWith(".verbruik.json") || /DRY-TEST/i.test(f)) continue; // a dry test is never printed
    try {
      const o = JSON.parse(await readFile(join(dir, f), "utf8")); const st = await stat(join(dir, f));
      const fil = (Array.isArray(o.filamenten) ? o.filamenten : []).map((/** @type {any} */ x) => ({ type: String(x.type ?? ""), color: typeof x.color === "string" ? x.color : null, used_g: Number(x.used_g) })).filter((/** @type {any} */ x) => Number.isFinite(x.used_g));
      if (fil.length) out.push({ file: f, bestand: String(o.bestand ?? f), materiaal: String(o.materiaal ?? ""), at: st.mtime.toISOString(), filamenten: fil });
    } catch { /* skip a broken file */ }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
});

// Feedback tab: a picture of exactly what is in the window (before the panel opens), then saved + GitHub issue via the Mac's own `gh` login.
ipcMain.handle("feedback:shot", async () => {
  if (!win) return null;
  const img = await win.webContents.capturePage();
  return "data:image/jpeg;base64," + img.toJPEG(70).toString("base64");
});
const ghBinary = () => ["/opt/homebrew/bin/gh", "/usr/local/bin/gh", "/usr/bin/gh"].find((p) => existsSync(p)) ?? "gh";
/** @param {string[]} args @param {string} [stdin] @returns {Promise<string>} */
const runGh = (args, stdin) => new Promise((resolve, reject) => {
  const c = spawn(ghBinary(), args, { stdio: ["pipe", "pipe", "pipe"] });
  let out = "";
  c.stdout.on("data", (d) => { out += d; });
  c.on("error", reject);
  c.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`gh ${args[0]} gave ${code}`))));
  c.stdin.end(stdin ?? "");
});
ipcMain.handle("feedback:send", async (_e, { body, shot, view }) => {
  try { return await sendFeedback({ body, shot, view }, { dir: join(app.getPath("userData"), "feedback"), run: runGh }); }
  catch (err) { return { ok: false, issue: null, saved: "", error: String(/** @type {Error} */ (err).message ?? err) }; }
});

// The two AMS pictures for the Printer page (CSP only allows data: images, so they go over as data URLs).
ipcMain.handle("img:ams", async () => {
  const one = async (/** @type {string} */ n) => { try { return "data:image/png;base64," + (await readFile(join(here, "renderer", "img", n))).toString("base64"); } catch { return null; } };
  return { ht: await one("ams-ht.png"), pro: await one("ams-2-pro.png") };
});

// Phone photos: a small server on the home wifi, started when the Foto tab asks, shown as a QR.
/** @type {{ url: string | null, close: () => void } | null} */
let phone = null;
const photoDir = () => join(app.getPath("userData"), "foto");
ipcMain.handle("photo:readable", (_e, file) => readablePhoto(String(file), photoDir()));
// A small picture of a photo in a project (sips shrinks it; HEIC too), as a data URL: the page may only load data: images.
ipcMain.handle("proj:thumb", async (_e, p, n, file, size) => {
  const px = size === 1400 ? 1400 : 360;
  if (!inRoot(p) || !Number.isInteger(n) || typeof file !== "string" || file.includes("/") || file.includes("..")) return null;
  try {
    const from = join(p, ".brooks-cad", `v${n}`, file);
    const st = await stat(from);
    const dir = join(app.getPath("userData"), "thumbs"); await mkdir(dir, { recursive: true });
    const to = join(dir, createHash("sha1").update(from + st.mtimeMs + px).digest("hex").slice(0, 16) + ".jpg");
    if (!existsSync(to)) await new Promise((ok, no) => { const c = spawn("sips", ["-Z", String(px), "-s", "format", "jpeg", from, "--out", to], { stdio: "ignore" }); c.on("exit", (x) => (x === 0 ? ok(null) : no(new Error("sips")))); c.on("error", no); });
    return "data:image/jpeg;base64," + (await readFile(to)).toString("base64");
  } catch { return null; }
});
ipcMain.handle("phone:start", async () => {
  const p = (phone ??= await startPhoneServer(async (file) => { const f = await readablePhoto(file, photoDir()); win?.webContents.send("chat:event", { type: "photo", file: f }); }));
  return { url: p.url, qr: p.url ? await QRCode.toDataURL(p.url, { margin: 1, width: 220 }) : null };
});
app.on("before-quit", () => phone?.close());

// Versions per project: stored inside the project folder (.brooks-cad/), project must be under ~/projecten.
const inRoot = (/** @type {string} */ p) => typeof p === "string" && p.startsWith(ROOT + "/") && !p.includes("..");
const trash = (/** @type {string} */ p) => shell.trashItem(p);
// A new project: a folder under ~/projecten (name cleaned to letters, digits, space, dash) with its own .brooks-cad.
ipcMain.handle("proj:create", async (_e, name) => {
  const clean = String(name ?? "").normalize("NFKC").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60);
  if (!clean) return { ok: false, error: "Geef een naam." };
  const path = join(ROOT, clean);
  if (await access(path).then(() => true, () => false)) return { ok: false, error: "Die map bestaat al." };
  await mkdir(path, { recursive: true });
  await V.addVersion(path, "");
  return { ok: true, path };
});
ipcMain.handle("proj:load", (_e, p) => (inRoot(p) ? V.loadProject(p) : null));
ipcMain.handle("proj:rename", (_e, p, name) => (inRoot(p) ? V.renameProject(p, String(name)) : null));
ipcMain.handle("proj:add", (_e, p, label) => (inRoot(p) ? V.addVersion(p, String(label ?? "")) : null));
ipcMain.handle("proj:update", (_e, p, n, patch) => (inRoot(p) ? V.updateVersion(p, Number(n), patch ?? {}) : null));
ipcMain.handle("proj:trash", (_e, p, n) => (inRoot(p) ? V.trashVersion(p, Number(n), trash) : null));
ipcMain.handle("proj:pack", async (_e, p, n) => (inRoot(p) ? { zip: await V.packVersion(p, Number(n), trash), project: await V.loadProject(p) } : null));
ipcMain.handle("proj:prompt", async (_e, p, n) => {
  if (!inRoot(p)) return "";
  const v = (await V.loadProject(p)).versions.find((x) => x.n === Number(n));
  return v ? V.nextVersionPrompt(p, v) : "";
});
ipcMain.handle("proj:addfile", (_e, p, n, file) => (inRoot(p) ? V.addFile(p, Number(n), String(file)) : null));

// Koppelen: the Brooks app's own screens do the linking (print on a product or set). We only open them and show the files.
const BROOKS_APP = "https://app.turbotwins.nl";
// Drawing + steps of a project (all paths must be under ~/projecten).
ipcMain.handle("drawing:load", async (_e, p) => {
  if (!inRoot(p)) return null;
  const d = await D.loadDrawing(p);
  return { ...d, url: await D.imageUrl(p, d) };
});
ipcMain.handle("drawing:save", async (_e, p, d) => (inRoot(p) ? D.saveDrawing(p, d) : null));
ipcMain.handle("drawing:image", async (_e, p, file) => (inRoot(p) ? D.setImage(p, String(file)) : null));
ipcMain.handle("drawing:prompt", async (_e, p, n) => {
  if (!inRoot(p)) return "";
  return D.changesPrompt(await D.loadDrawing(p), (await V.loadProject(p)).name, Number(n) || 1);
});
// Outer measures straight from the latest .3mf of the project (one part only; nothing is guessed).
ipcMain.handle("drawing:model", async (_e, p) => {
  if (!inRoot(p)) return { ok: false, error: "Buiten ~/projecten." };
  const pr = await V.loadProject(p);
  const v = [...pr.versions].reverse().find((x) => x.files.threemf.length && x.status !== "ingepakt");
  if (!v) return { ok: false, error: "Er staat nog geen .3mf bij een versie." };
  try {
    const buf = await readFile(join(p, ".brooks-cad", `v${v.n}`, v.files.threemf[0]));
    const parts = M.partCount(buf);
    if (parts !== 1) return { ok: false, error: parts ? `Dit bestand heeft ${parts} onderdelen: ik zet er geen maten van, kies een bestand met één onderdeel.` : "Geen onderdeel gevonden in dit .3mf." };
    const d = await D.loadDrawing(p);
    const n = D.addModelMeasures(d, M.outerMeasures(M.joinMeshes(M.placed3mf(buf))));
    await D.saveDrawing(p, d);
    return { ok: true, added: n, version: v.n };
  } catch (err) { return { ok: false, error: String(/** @type {Error} */ (err).message ?? err) }; }
});
/** @type {{ key: string, parts: ReturnType<typeof M.placed3mf> }} */ let lastMesh = { key: "", parts: [] };
// The shape for the 3D preview: every mesh of the latest .3mf of the project (Float32Array of triangle corners).
ipcMain.handle("mesh:load", async (_e, p, pick) => {
  if (!inRoot(p)) return { ok: false, error: "Buiten ~/projecten." };
  // pick = { n, file }: one chosen .3mf of a version (a row in the files list); without it the newest .3mf
  const all = [...(await V.loadProject(p)).versions].reverse().filter((x) => x.files.threemf.length && x.status !== "ingepakt");
  const v = pick ? all.find((x) => x.n === pick.n && x.files.threemf.includes(pick.file)) : all[0];
  if (!v) return { ok: false, error: "Er staat nog geen .3mf bij een versie. Exporteer er een uit Fusion." };
  try {
    const from = join(p, ".brooks-cad", `v${v.n}`, pick?.file ?? v.files.threemf[0]), key = `${from} ${(await stat(from)).mtimeMs}`;
    if (lastMesh.key !== key) lastMesh = { key, parts: M.placed3mf(await readFile(from)) }; // the page is drawn again after every choice: a big file is read once
    const parts = lastMesh.parts;
    const positions = M.joinMeshes(parts);
    // several loose parts in one file: each its own size, or the measure would be the whole plate with the gaps in between
    return positions.length ? { ok: true, parts: parts.map((x) => M.bounds(x.positions).size), positions, version: v.n, file: pick?.file ?? v.files.threemf[0] } : { ok: false, error: "Geen onderdeel gevonden in dit .3mf." };
  } catch (err) { return { ok: false, error: String(/** @type {Error} */ (err).message ?? err) }; }
});
ipcMain.handle("flow:load", (_e, p) => (inRoot(p) ? F.loadSteps(p) : []));
ipcMain.handle("flow:save", (_e, p, steps) => (inRoot(p) ? F.saveSteps(p, steps) : []));
ipcMain.handle("flow:template", () => F.DEURBAK);
// v6 page: where the project stands (steps, Eisen, version label) and the questions its buttons put to Kees
ipcMain.handle("stage:load", (_e, p) => (inRoot(p) ? ST.loadStage(p) : ST.emptyStage()));
ipcMain.handle("stage:save", (_e, p, st) => (inRoot(p) ? ST.saveStage(p, st) : ST.emptyStage()));
ipcMain.handle("stage:view", async (_e, p) => {
  if (!inRoot(p)) return null;
  const pr = await V.loadProject(p); const stage = await ST.loadStage(p);
  const model = pr.versions.filter((x) => x.status !== "ingepakt" && x.files.threemf.length).at(-1)?.n ?? 0;
  const step = ST.currentStep({ hasDesign: !!pr.designUrl, model, stage });
  const label = ST.versionLabel(model || 1, stage.released);
  const nu = ST.vast(stage.eisen), b = stage.bewaard, oud = b && ST.vast(b.eisen);
  const files = ST.printFiles(pr.versions), echt = ST.fileFor(pr.versions, stage, nu?.materiaal ?? ""), proef = ST.fileFor(pr.versions, stage, "PLA");
  // a file that is already sliced says itself what it is: nothing to set, nothing to slice again
  const klaar = isSliced(echt.pick?.file) && echt.pick ? await slicedFacts(join(p, ".brooks-cad", `v${echt.pick.v}`, echt.pick.file), homedir()) : null;
  // the saved print only counts while its file is still there
  const bewaard = b && oud && files.some((x) => x.v === b.v && x.file === b.file) ? { v: b.v, line: ST.vastLine(oud), same: b.v === echt.pick?.v && b.file === echt.pick.file && !!nu && ST.vastLine(nu) === ST.vastLine(oud) } : null;
  return { klaar, vast: klaar ? klaar.line : nu ? ST.vastLine(nu) : null, bewaard, stage, step, model, hasModel: model > 0, label, eisen: ST.EISEN, title: ST.stepTitle(step), files, echt, proef, guide: klaar ? guideFor(klaar.material, klaar.side) : guideFor(nu?.materiaal), nietKlaar: klaar ? null : await notReady(homedir(), nu?.materiaal) };
});

// The buttons that talk to Kees: the text is built here (tested), the page only puts it in the input.
const latest = async (/** @type {string} */ p) => {
  const pr = await V.loadProject(p);
  return { pr, v: pr.versions.at(-1) };
};
ipcMain.handle("prompt:print", async (_e, p, mode, material, pick) => {
  if (!inRoot(p)) return "";
  const { pr: pr0 } = await latest(p);
  const pr = { ...pr0, versions: pr0.versions.filter((x) => x.status !== "ingepakt") };
  // The file chosen on the card ("v2/naam.3mf"), else the newest version that has a file (a new, empty version must not hide the old files).
  const files = (/** @type {import("./prompts.mjs").Ver} */ x) => x.files.threemf.length + x.files.f3d.length;
  /** @type {any} */ let v = [...pr.versions].reverse().find(files);
  const m1 = typeof pick === "string" ? pick.match(/^v(\d+)\/([^/]+)$/) : null;
  const src = m1 && pr.versions.find((x) => x.n === Number(m1[1]));
  if (src && (src.files.threemf.includes(m1[2]) || src.files.f3d.includes(m1[2]))) v = { n: src.n, files: { f3d: src.files.f3d.filter((f) => f === m1[2]), threemf: src.files.threemf.filter((f) => f === m1[2]), photo: [] } };
  return P.printPrompt({ eisen: ST.eisenLines(await ST.loadStage(p)), name: pr.name, project: p, version: v, mode: mode === "echt" ? "echt" : "proef", material: material ? String(material).slice(0, 40) : undefined });
});
// A print without Kees, one at a time: "proef" = the test print, "pas" = one piece in the chosen material to try the fit, "vast" = the real print with the settings chosen now (saved when it
// worked), "bewaard" = that saved print again. "kees" = there is no .3mf to slice or a choice is still open, so that needs him.
/** @type {Promise<any> | null} */ let printBusy = null;
// What is in the AMS now. One read at a time, never next to a print that is being prepared (that one reads the printer itself).
/** @type {ReturnType<typeof filamentIn> | null} */ let filamentRead = null;
ipcMain.handle("print:filament", () => printBusy ? null : filamentRead ??= filamentIn(homedir()).finally(() => { filamentRead = null; }));
ipcMain.handle("print:prepare", async (_e, p, kind) => {
  if (!inRoot(p)) return { ok: false, error: "Dit project staat niet in de map projecten." };
  if (printBusy) return { ok: false, error: "Er wordt al een print klaargezet." };
  const { pr } = await latest(p); const st = await ST.loadStage(p);
  const live = pr.versions.filter((/** @type {any} */ x) => x.status !== "ingepakt");
  const eisen = kind === "bewaard" ? st.bewaard?.eisen ?? {} : st.eisen, chosen = ST.vast(eisen);
  const vast = chosen && kind === "pas" ? { ...chosen, aantal: 1 } : chosen; // a fit test: the same settings, one piece
  const newest = [...live].reverse().find((/** @type {any} */ x) => x.files.threemf.length + x.files.f3d.length); // only a Fusion file yet: it has to be exported first
  const saved = ST.printFiles(live).find((x) => x.v === st.bewaard?.v && x.file === st.bewaard.file);
  const pick = kind === "bewaard" ? saved : newest?.files.threemf.length ? ST.fileFor(live, st, kind === "proef" ? "PLA" : vast?.materiaal ?? "").pick : null;
  if (!pick) return { ok: false, kees: true };
  const from = join(p, ".brooks-cad", `v${pick.v}`, pick.file);
  if (isSliced(pick.file)) return openSliced(from, homedir());
  if (kind !== "proef" && !vast) return { ok: false, error: "Kies eerst het materiaal." };
  try {
    const r = await (printBusy = Promise.resolve(filamentRead).then(() => preparePrint(from, homedir(), kind === "proef" ? undefined : vast ?? undefined)));
    if (r.ok && kind === "vast") await ST.saveStage(p, { ...await ST.loadStage(p), bewaard: { ...pick, eisen } });
    return r;
  } finally { printBusy = null; }
});
ipcMain.handle("prompt:finish", async (_e, p, kind, photo, material) => {
  if (!inRoot(p)) return "";
  const kinds = ["leder", "afbakken", "filament", "kleur", "geschikt", "maat"];
  if (!kinds.includes(kind)) return "";
  /** @type {Record<string, string> | undefined} */
  let leather;
  try { leather = JSON.parse(await readFile(join(here, "..", "..", "print-quality", "finishes.json"), "utf8")).leather?.keys; } catch { /* not packaged: the prompt says so */ }
  const proj = await V.loadProject(p);
  const latest = [...proj.versions].reverse().find((x) => x.files.threemf.length);
  return P.finishPrompt(/** @type {any} */ (kind), { file: P.printFile(p, latest), leather, material: typeof material === "string" && material.trim() ? material.trim().slice(0, 40) : undefined, name: (await V.loadProject(p)).name, photo: typeof photo === "string" && photo.startsWith("/") && !/[\n\r]/.test(photo) ? photo : undefined });
});
ipcMain.handle("prompt:export", async (_e, p) => {
  if (!inRoot(p)) return "";
  const { pr, v } = await latest(p);
  return v ? P.exportPrompt({ name: pr.name, project: p, version: v }) : "";
});
ipcMain.handle("proj:rescan", async (_e, p) => {
  if (!inRoot(p)) return null;
  const { v } = await latest(p);
  return v ? V.rescanVersion(p, v.n) : V.loadProject(p);
});
ipcMain.handle("prompt:improve", async (_e, p) => {
  if (!inRoot(p)) return "";
  const { v } = await latest(p);
  if (!v) return "";
  return P.improvePrompt(V.nextVersionPrompt(p, v), D.changeSummary(await D.loadDrawing(p)));
});
// 3D Builds (claude.ai artifact) is where the model is made; this app keeps the versions and prepares the print.
ipcMain.handle("design:get", async (_e, p) => (inRoot(p) ? (await V.loadProject(p)).designUrl ?? "" : ""));
ipcMain.handle("design:set", async (_e, p, url) => {
  if (!inRoot(p)) return { ok: false, error: "Buiten ~/projecten." };
  const u = cleanDesignUrl(url);
  if (url && !u) return { ok: false, error: "Dat is geen claude.ai/artifact-link." };
  await V.setDesignUrl(p, u);
  return { ok: true, url: u };
});
// A design starts in a new Claude chat; the question is on the clipboard, nothing goes in the address.
ipcMain.handle("design:start", async () => { try { await shell.openExternal("https://claude.ai/new"); return { ok: true }; } catch { return { ok: false, error: "Claude ging niet open. Ga zelf naar claude.ai." }; } });
ipcMain.handle("design:open", async (_e, p) => {
  const u = inRoot(p) ? (await V.loadProject(p)).designUrl : "";
  if (!u) return { ok: false, error: "Nog geen 3D Builds-link bij dit project." };
  await shell.openExternal(u);
  return { ok: true };
});
// Takes the newest fresh .3mf from Downloads (Share > Export in 3D Builds) as a NEW version. Copy only; the download stays.
ipcMain.handle("design:pickup", async (_e, p) => {
  if (!inRoot(p)) return { ok: false, error: "Buiten ~/projecten." };
  const pr = await V.loadProject(p);
  const have = pr.versions.flatMap((v) => v.files.threemf);
  const file = await findExport(app.getPath("downloads"), have);
  if (!file) return { ok: false, error: "Geen nieuwe .3mf van de laatste 6 uur in Downloads. Kies in 3D Builds: Share > Export > 3MF." };
  // a new project starts with an empty first version: the first design goes in there, so it is 0.1 and not 0.2
  const last = pr.versions.at(-1);
  const empty = last && last.status !== "ingepakt" && !Object.values(last.files).flat().length;
  const n = empty ? last.n : ((await V.addVersion(p, "uit 3D Builds")).versions.at(-1)?.n ?? 0);
  await V.carrySettings(p, n);
  const after = await V.addFile(p, n, file);
  return after ? { ok: true, n, name: basename(file) } : { ok: false, error: "Kon het bestand niet kopiëren." };
});
// Open the Fusion COPY kept in the project (never an original) in Fusion.
ipcMain.handle("fusion:open", async (_e, p) => {
  if (!inRoot(p)) return { ok: false, error: "Buiten ~/projecten." };
  const { v } = await latest(p);
  const name = v?.files.f3d[0];
  if (!v || !name || ![".f3d", ".f3z"].includes(extname(name).toLowerCase())) return { ok: false, error: "Nog geen Fusion-bestand bij deze versie." };
  const file = join(p, ".brooks-cad", `v${v.n}`, name);
  try { await access(file); } catch { return { ok: false, error: "Het bestand staat er niet meer." }; }
  const err = await shell.openPath(file);
  return err ? { ok: false, error: err } : { ok: true, file };
});

// A drawing kept in a version folder: the file, or null when it is not one of this project's.
const drawingOf = async (/** @type {any} */ p, /** @type {any} */ n, /** @type {any} */ name) => {
  const v = inRoot(p) ? (await V.loadProject(p)).versions.find((x) => x.n === n) : null;
  if (!v || typeof name !== "string" || !(v.files.drawing ?? []).includes(name)) return null;
  const file = join(p, ".brooks-cad", `v${n}`, name);
  return access(file).then(() => file, () => null);
};
const NO_DRAWING = { ok: false, error: "Het bestand staat er niet meer." };
ipcMain.handle("proj:open-drawing", async (_e, p, n, name) => {
  const file = await drawingOf(p, n, name); if (!file) return NO_DRAWING;
  const err = await shell.openPath(file);
  return err ? { ok: false, error: err } : { ok: true };
});
// On paper at its real size: only from his press on the button.
ipcMain.handle("proj:sheets", async (_e, p, n, name) => { const f = await drawingOf(p, n, name); return f ? sheets(f) : null; });
ipcMain.handle("proj:print-drawing", async (_e, p, n, name, sheet) => { const f = await drawingOf(p, n, name); return f ? printReal(f, sheet) : NO_DRAWING; });
// The Mac account name, for the round initial in the strip (a real name, no login of ours).
ipcMain.handle("me:name", () => userInfo().username);
ipcMain.handle("link:open-app", () => shell.openExternal(BROOKS_APP + "/shop"));
ipcMain.handle("link:reveal", (_e, file) => (inRoot(file) ? (shell.showItemInFolder(file), true) : false));

// Sidebar: every folder in ~/projecten (projects, print builds in bambu-tests/ready).
ipcMain.handle("projects:list", async () => {
  const dirs = async (/** @type {string} */ d) =>
    (await readdir(d, { withFileTypes: true }).catch(() => [])).filter((e) => e.isDirectory() && !e.name.startsWith("."));
  const all = await dirs(ROOT);
  const keep = await Promise.all(all.map((e) => isCadProject(join(ROOT, e.name), e.name)));
  const projects = await Promise.all(all.filter((_, i) => keep[i]).map(async (e) => {
    const path = join(ROOT, e.name);
    // "at" = the last time anything happened here: the chat file or the folder itself, whichever is newer (real file times, nothing made up)
    const at = Math.max(...await Promise.all([stat(chatFile(path)).then((x) => x.mtimeMs, () => 0), stat(path).then((x) => x.mtimeMs, () => 0)]));
    return { name: (await V.loadProject(path)).name || e.name, path, at, thumb: await D.imageUrl(path, await D.loadDrawing(path)) };
  }));
  const ready = join(ROOT, "bambu-tests", "ready");
  const files = (await readdir(ready, { withFileTypes: true }).catch(() => []))
    .filter((e) => e.isFile() && /\.(3mf|stl)$/i.test(e.name));
  const builds = await Promise.all(files.map(async (e) => ({ name: e.name, path: join(ready, e.name), at: await stat(join(ready, e.name)).then((x) => x.mtimeMs, () => 0) })));
  projects.sort((a, b) => b.at - a.at); builds.sort((a, b) => b.at - a.at);
  return { root: ROOT, projects, builds };
});

ipcMain.on("chat:send", async (_e, { prompt, sessionId, cwd }) => {
  current = new AbortController();
  const send = (/** @type {object} */ e) => win?.webContents.send("chat:event", e);
  try {
    await runTurn({
      prompt, sessionId, cwd: cwd && cwd.startsWith(ROOT) ? cwd : ROOT, signal: current.signal, onEvent: send,
      ask: (tool, input) => new Promise((resolve) => {
        const id = nextId++;
        pending.set(id, resolve);
        send({ type: "ask", id, tool, input });
      }),
    });
  } catch (err) {
    // Stop is not an error: say it in Dutch, calmly.
    send(current?.signal.aborted ? { type: "error", message: "Gestopt." } : { type: "error", message: String(/** @type {Error} */ (err).message ?? err) });
  } finally {
    current = null;
  }
});
ipcMain.on("chat:answer", (_e, { id, ok }) => { pending.get(id)?.(ok); pending.delete(id); });
ipcMain.on("chat:stop", () => {
  for (const r of pending.values()) r(false);
  pending.clear();
  current?.abort();
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
