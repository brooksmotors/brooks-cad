// @ts-check
// Where a project stands: design in Claude, fetch it, test print, real print. Plus the requirements Brooks picks and the
// version label (0.x while building, 1.0 at the first good print). Stored in .brooks-cad/stage.json. Pure helpers are tested.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { join } from "node:path";

const META = ".brooks-cad";

export const STEPS = ["Ontwerpen", "Ophalen", "Proefprint", "Echte print"];

/** The rows of "Eisen en toepassing": a choice list each (a choice is Brooks' decision, not a fact). */
export const EISEN = [
  { key: "gebruik", label: "Gebruik", options: ["Kees vraagt", "Binnen", "Buiten", "Binnen, warm (motorruimte)", "Buiten, zon"] },
  { key: "materiaal", label: "Materiaal", options: ["Kees adviseert", "PLA", "PETG", "ASA", "PPS-GF20"] },
  { key: "kleur", label: "Kleur", options: ["Zwart", "Wit", "Grijs", "Kleur van foto"] },
  { key: "afwerking", label: "Afwerking", options: ["Glad", "Lederlook", "Afbakken in de oven", "Kees adviseert"] },
  { key: "sterkte", label: "Sterkte", options: ["Decoratief", "Normaal", "Draagt gewicht"] },
  { key: "besparen", label: "Filament besparen", options: ["Uit", "Aan"] },
];

/** proef = the version whose test print fitted; released = the version that was printed well. */
/** @typedef {{ eisen: Record<string, string>, kg: string, proef: number | null, released: number | null }} Stage */

export const emptyStage = () => /** @type {Stage} */ ({ eisen: {}, kg: "", proef: null, released: null });

export function clean(/** @type {any} */ raw) {
  const s = emptyStage();
  if (!raw || typeof raw !== "object") return s;
  for (const e of EISEN) {
    const v = raw.eisen?.[e.key];
    if (typeof v === "string" && e.options.includes(v)) s.eisen[e.key] = v;
  }
  s.kg = typeof raw.kg === "string" ? raw.kg.replace(/[^0-9.,]/g, "").slice(0, 6) : "";
  const version = (/** @type {any} */ v) => (Number.isInteger(v) && v > 0 ? v : null);
  s.proef = version(raw.proef);
  s.released = version(raw.released);
  return s;
}

export async function loadStage(/** @type {string} */ path) {
  try { return clean(JSON.parse(await readFile(join(path, META, "stage.json"), "utf8"))); } catch { return emptyStage(); }
}

export async function saveStage(/** @type {string} */ path, /** @type {any} */ raw) {
  const s = clean(raw);
  await mkdir(join(path, META), { recursive: true });
  const f = join(path, META, "stage.json");
  await writeFile(f + ".tmp", JSON.stringify(s, null, 1));
  await rename(f + ".tmp", f);
  return s;
}

/** Version label: 0.n while building, the first good print is 1.0, small changes after it are 1.1, 1.2. */
export function versionLabel(/** @type {number} */ n, /** @type {number | null} */ released) {
  if (!released || n < released) return `0.${n}`;
  return `1.${n - released}`;
}

/**
 * The step the project is on (0..3), or 4 when it is printed and good. model = the newest version with a .3mf, 0 = none.
 * @param {{ hasDesign: boolean, model: number, stage: Stage }} o
 */
export function currentStep({ hasDesign, model, stage }) {
  if (!model) return hasDesign ? 1 : 0;
  if (stage.released && model <= stage.released) return 4;
  return stage.proef === model ? 3 : 2;
}

/** The one line in the project list: what to do now. */
export const stepTitle = (/** @type {number} */ step) => ["Ontwerp in Claude", "Haal je ontwerp op", "Maak een proefprint", "Maak de echte print", "Klaar"][step];

/** The chosen requirements as lines for the print question. */
export function eisenLines(/** @type {Stage} */ stage) {
  return EISEN.filter((e) => stage.eisen[e.key]).map((e) => `- ${e.label}: ${stage.eisen[e.key]}${e.key === "sterkte" && stage.kg ? ` (belasting ${stage.kg} kg)` : ""}`);
}
