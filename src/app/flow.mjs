// @ts-check
// A project's steps ("is het proefmodel al geprint?"): a list with one current step. Wording is Brooks' own.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { join } from "node:path";

/** @typedef {{ title: string, says: string, done: boolean }} Step */

const META = ".brooks-cad";

/** The deurbak route as Brooks described it (18 Dec). No measurements here: those come from the model. */
export const DEURBAK = [
  { title: "Maattekening gemaakt", says: "Uit het 3MF-model.", done: true },
  { title: "Maattekening nameten", says: "Dubbelklik een maat om aan te passen.", done: false },
  { title: "Proef 1: L-plaatje", says: "PLA zwart.", done: false },
  { title: "Proef 2: ander deel", says: "PLA zwart.", done: false },
  { title: "Leder-structuur", says: "Foto met liniaal, Fusion Extrude Texture, PLA-proefstrook.", done: false },
  { title: "Lederlook-proef", says: "PLA.", done: false },
  { title: "Echte print", says: "PPS-GF20, filament eerst drogen.", done: false },
];

/** Index of the current step: the first one not done (or -1 when all are). */
export const nowIndex = (/** @type {Step[]} */ steps) => steps.findIndex((s) => !s.done);

/** Marks the current step done. Returns a new list. */
export const advance = (/** @type {Step[]} */ steps) => {
  const i = nowIndex(steps);
  return steps.map((s, k) => (k === i ? { ...s, done: true } : s));
};

/** Goes back one step (undo for a mis-tap). */
export const back = (/** @type {Step[]} */ steps) => {
  const last = steps.map((s) => s.done).lastIndexOf(true);
  return steps.map((s, k) => (k === last ? { ...s, done: false } : s));
};

export const clean = (/** @type {any} */ raw) =>
  (Array.isArray(raw) ? raw : []).slice(0, 30)
    .map((s) => ({ title: String(s?.title ?? "").slice(0, 80), says: String(s?.says ?? "").slice(0, 200), done: s?.done === true }))
    .filter((s) => s.title);

export async function loadSteps(/** @type {string} */ path) {
  try { return clean(JSON.parse(await readFile(join(path, META, "flow.json"), "utf8")).steps); }
  catch { return []; }
}

export async function saveSteps(/** @type {string} */ path, /** @type {any} */ raw) {
  const steps = clean(raw);
  await mkdir(join(path, META), { recursive: true });
  const f = join(path, META, "flow.json");
  await writeFile(f + ".tmp", JSON.stringify({ steps }, null, 1));
  await rename(f + ".tmp", f);
  return steps;
}
