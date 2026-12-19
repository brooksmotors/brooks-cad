// @ts-check
// The dimensioned drawing of a project: clickable measures with their history, notes and circles.
// Pure logic first (tested), then the files: .brooks-cad/drawing.json + the picture next to it.
import { readFile, writeFile, mkdir, copyFile, rename } from "node:fs/promises";
import { join, extname } from "node:path";

/** @typedef {{ value: number, from: string, at: string }} Step */
/** @typedef {{ id: string, label: string, x: number, y: number, unit: string, history: Step[] }} Measure */
/** @typedef {{ id: string, x: number, y: number, text: string, measure?: string, at: string }} Note */
/** @typedef {{ id: string, x: number, y: number, r: number }} Circle */
/** @typedef {{ image: string | null, measures: Measure[], notes: Note[], circles: Circle[] }} Drawing */

const META = ".brooks-cad";
const IMAGE = "maattekening";
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

const num = (/** @type {unknown} */ v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const pct = (/** @type {unknown} */ v) => Math.min(100, Math.max(0, num(v) ?? 0));
const str = (/** @type {unknown} */ v, max = 400) => (typeof v === "string" ? v.slice(0, max) : "");

/** Anything read from disk or sent by the page becomes a well-formed Drawing (or an empty one). */
export function normalize(/** @type {any} */ raw) {
  /** @type {Drawing} */
  const d = { image: typeof raw?.image === "string" ? raw.image : null, measures: [], notes: [], circles: [] };
  for (const m of Array.isArray(raw?.measures) ? raw.measures : []) {
    const history = (Array.isArray(m?.history) ? m.history : [])
      .map((/** @type {any} */ h) => ({ value: num(h?.value), from: str(h?.from, 40), at: str(h?.at, 40) }))
      .filter((/** @type {any} */ h) => h.value !== null);
    if (!history.length || !str(m?.id, 40)) continue;
    d.measures.push({ id: str(m.id, 40), label: str(m.label, 60), x: pct(m.x), y: pct(m.y), unit: str(m.unit, 8) || "mm", history });
  }
  for (const n of Array.isArray(raw?.notes) ? raw.notes : [])
    if (str(n?.id, 40) && str(n?.text)) d.notes.push({ id: str(n.id, 40), x: pct(n.x), y: pct(n.y), text: str(n.text), measure: str(n.measure, 40) || undefined, at: str(n.at, 40) });
  for (const c of Array.isArray(raw?.circles) ? raw.circles : [])
    if (str(c?.id, 40)) d.circles.push({ id: str(c.id, 40), x: pct(c.x), y: pct(c.y), r: Math.min(50, Math.max(0.5, num(c.r) ?? 3)) });
  return d;
}

/** A measure with its first value, with where it came from (3MF, caliper, drawing). */
export function newMeasure(/** @type {Drawing} */ d, /** @type {string} */ label, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ value, /** @type {string} */ from, at = new Date().toISOString()) {
  const id = "m" + (Math.max(0, ...d.measures.map((m) => Number(m.id.slice(1)) || 0)) + 1);
  d.measures.push({ id, label: label.trim().slice(0, 60), x: pct(x), y: pct(y), unit: "mm", history: [{ value, from, at }] });
  return id;
}

/** Edit a measure: a new step in its history. Same value = no step. Returns true when something changed. */
export function setValue(/** @type {Drawing} */ d, /** @type {string} */ id, /** @type {number} */ value, from = "jij", at = new Date().toISOString()) {
  const m = d.measures.find((x) => x.id === id);
  if (!m || !Number.isFinite(value) || value <= 0) return false;
  const now = m.history[m.history.length - 1].value;
  const rounded = Math.round(value * 100) / 100;
  if (rounded === now) return false;
  m.history.push({ value: rounded, from, at });
  return true;
}

export function addNote(/** @type {Drawing} */ d, /** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {string | undefined} */ measure, at = new Date().toISOString()) {
  const t = text.trim();
  if (!t) return null;
  const id = "n" + (Math.max(0, ...d.notes.map((n) => Number(n.id.slice(1)) || 0)) + 1);
  d.notes.push({ id, x: pct(x), y: pct(y), text: t.slice(0, 400), measure, at });
  return id;
}

export function addCircle(/** @type {Drawing} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) {
  const id = "c" + (Math.max(0, ...d.circles.map((c) => Number(c.id.slice(1)) || 0)) + 1);
  d.circles.push({ id, x: pct(x), y: pct(y), r });
  return id;
}

/** Where the first pins of the model measures sit before Brooks drags them (edges of the picture: the layout of his drawing is not known). */
const MODEL_SPOTS = [[92, 50], [50, 94], [10, 8]];

/**
 * Put the model's outer measures on the drawing. Same label + same value = nothing to do (exact match);
 * same label with a new value = a new step "model" in its history (the model changed). Returns how many pins were touched.
 * @param {Drawing} d @param {{ label: string, value: number }[]} measures
 */
export function addModelMeasures(d, measures, at = new Date().toISOString()) {
  let n = 0;
  measures.forEach((m, i) => {
    const old = d.measures.find((x) => x.label === m.label);
    if (!old) { newMeasure(d, m.label, MODEL_SPOTS[i]?.[0] ?? 50, MODEL_SPOTS[i]?.[1] ?? 50, m.value, "model", at); n++; }
    else if (setValue(d, old.id, m.value, "model", at)) n++;
  });
  return n;
}

export const current = (/** @type {Measure} */ m) => m.history[m.history.length - 1].value;
/** Measures Brooks changed and the model does not show yet (a last step "model" means the model already follows). */
export const changed = (/** @type {Drawing} */ d) => d.measures.filter((m) => m.history.length > 1 && m.history[m.history.length - 1].from !== "model");

/** What changed on the drawing and what was noted, as text blocks (empty string when nothing). */
export function changeSummary(/** @type {Drawing} */ d) {
  const ch = changed(d).map((m) => `- ${m.label}: ${m.history[0].value} -> ${current(m)} ${m.unit} (${m.history.slice(1).map((h) => `${h.value} door ${h.from}`).join(", ")})`);
  const nt = d.notes.map((x) => `- ${x.measure ? (d.measures.find((m) => m.id === x.measure)?.label ?? "maat") + ": " : ""}${x.text}`);
  return [
    ch.length ? `Gewijzigde maten (alleen deze waarden, niets zelf verzinnen):\n${ch.join("\n")}` : "",
    nt.length ? `Aantekeningen van Brooks op de tekening:\n${nt.join("\n")}` : "",
    d.circles.length ? `${d.circles.length} plek(ken) omcirkeld op de tekening.` : "",
  ].filter(Boolean).join("\n\n");
}

/** What Kees is asked after "Kees past model aan": only what changed and what was noted, in Brooks' own words. */
export function changesPrompt(/** @type {Drawing} */ d, /** @type {string} */ projectName, /** @type {number} */ n) {
  return [
    `Pas het model van ${projectName} aan voor v${n + 1}, op een KOPIE in Fusion (het origineel blijft ongemoeid).`,
    changeSummary(d) || "Geen maten gewijzigd.",
    "Maak daarna een nieuwe maattekening met maten en stuur die naar Brooks om na te meten. Niet slicen en niet printen voor zijn akkoord. Wat je niet weet: vraag het.",
  ].join("\n\n");
}

// ---- files -------------------------------------------------------------------------------------------------------

const metaDir = (/** @type {string} */ p) => join(p, META);
/** @type {Map<string, Promise<unknown>>} */
const queues = new Map();
/** @template T @param {string} key @param {() => Promise<T>} fn @returns {Promise<T>} */
function locked(key, fn) {
  const run = (queues.get(key) ?? Promise.resolve()).then(fn, fn);
  queues.set(key, run.catch(() => {}));
  return run;
}

export async function loadDrawing(/** @type {string} */ path) {
  try { return normalize(JSON.parse(await readFile(join(metaDir(path), "drawing.json"), "utf8"))); }
  catch { return normalize({}); }
}

export const saveDrawing = (/** @type {string} */ path, /** @type {any} */ raw) =>
  locked(path, async () => {
    const d = normalize(raw);
    const old = await loadDrawing(path);
    d.image = old.image; // the page never decides which file is the picture
    await mkdir(metaDir(path), { recursive: true });
    const f = join(metaDir(path), "drawing.json");
    await writeFile(f + ".tmp", JSON.stringify(d, null, 1));
    await rename(f + ".tmp", f);
    return d;
  });

/** Copy a picture in as the drawing (original untouched). Null when it is not a picture. */
export const setImage = (/** @type {string} */ path, /** @type {string} */ src) =>
  locked(path, async () => {
    const ext = extname(src).toLowerCase();
    if (!IMAGE_EXT.has(ext)) return null;
    await mkdir(metaDir(path), { recursive: true });
    const name = IMAGE + ext;
    await copyFile(src, join(metaDir(path), name));
    const d = await loadDrawing(path);
    d.image = name;
    const f = join(metaDir(path), "drawing.json");
    await writeFile(f + ".tmp", JSON.stringify(d, null, 1));
    await rename(f + ".tmp", f);
    return d;
  });

/** The picture as a data URL (the page may only load data: images), or null. */
export async function imageUrl(/** @type {string} */ path, /** @type {Drawing} */ d) {
  if (!d.image) return null;
  try {
    const ext = /** @type {keyof typeof MIME} */ (extname(d.image).toLowerCase());
    return `data:${MIME[ext] ?? "image/png"};base64,` + (await readFile(join(metaDir(path), d.image))).toString("base64");
  } catch { return null; }
}
