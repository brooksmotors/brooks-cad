// @ts-check
// Where a project stands: design in Claude, fetch it, test print, real print. Plus the requirements Brooks picks and the
// version label (0.x while building, 1.0 at the first good print). Stored in .brooks-cad/stage.json. Pure helpers are tested.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { join } from "node:path";

const META = ".brooks-cad";

export const STEPS = ["Ontwerpen", "Ophalen", "Proefprint", "Echte print"];

/** What Brooks sets before a real print. Every row really changes the print; the first option is what you get when you choose nothing. */
export const EISEN = [
  { key: "materiaal", label: "Materiaal", options: ["Kies", "PLA", "PETG", "ASA", "ASA-CF08", "PPS-GF20"], main: true },
  { key: "kwaliteit", label: "Kwaliteit", options: ["Normaal", "Fijn (duurt langer)", "Snel (grover)"], main: true },
  { key: "afwerking", label: "Afwerking", options: ["Glad", "Lederlook"], main: true },
  { key: "aantal", label: "Aantal", options: ["1", "2", "3", "4", "5", "6", "8", "10"], main: true },
  { key: "gebruik", label: "Gebruik", options: ["Binnen", "Buiten", "Binnen, warm (motorruimte)", "Buiten, zon"] },
  { key: "wanden", label: "Wanden", options: ["Standaard", "2", "3", "4", "5", "6"] },
  { key: "vulling", label: "Vulling", options: ["Standaard", "15%", "20%", "30%", "40%", "60%", "100%"] },
  { key: "kant", label: "Mooie kant", options: ["Maakt niet uit", "Boven", "Onder", "Voor", "Achter"] },
];
/** What Brooks has to know before he picks this material. Only what the maker says; source: Polymaker's wiki and shop page of Fiberon ASA-CF08 (22 Dec 2026). */
export const WEET = /** @type {Record<string, string>} */ ({
  "ASA-CF08": "Bros en schurend. Alleen met een geharde nozzle. Polymaker raadt voorzichtigheid aan met de AMS: hang de rol liever op de losse spoelhouder. Vochtig geworden? Droog 6 uur op 90 °C. Lucht de ruimte.",
});
/** Layer heights of Bambu's own 0.4 presets: 0.16 Optimal and 0.24 Draft. Normal = the script's choice for the material. */
const LAYER = /** @type {Record<string, string>} */ ({ Fijn: "0.16", Snel: "0.24" });

/** The settings of a real print the app prepares itself (prepare.mjs); null = the script's own choice for that material.
 * @typedef {{ materiaal: string, wanden: number | null, vulling: number | null, laag: string | null, leder: boolean, aantal: number, kant: string | null, type: "buiten" | "warm" | "functioneel" }} Vast */
/** The last real print that was prepared: exactly this file with exactly these choices, to do again later.
 * @typedef {{ v: number, file: string, eisen: Record<string, string> }} Bewaard */
/** @typedef {{ v: number, file: string }} Pick one .3mf of one version */
/** proef = the version whose test print fitted; released = the version that was printed well; past = per material the files that were
 * printed in it and fitted; kies = the file Brooks picked himself, only while `model` is still the newest version.
 * @typedef {{ eisen: Record<string, string>, proef: number | null, released: number | null, bewaard: Bewaard | null, past: Record<string, Pick[]>, kies: (Pick & { model: number }) | null }} Stage */

export const emptyStage = () => /** @type {Stage} */ ({ eisen: {}, proef: null, released: null, bewaard: null, past: {}, kies: null });

const MATERIALS = EISEN[0].options.filter((o) => o !== "Kies");

const cleanEisen = (/** @type {any} */ raw) => {
  /** @type {Record<string, string>} */ const out = {};
  for (const e of EISEN) if (typeof raw?.[e.key] === "string" && e.options.includes(raw[e.key])) out[e.key] = raw[e.key];
  return out;
};

export function clean(/** @type {any} */ raw) {
  const s = emptyStage();
  if (!raw || typeof raw !== "object") return s;
  s.eisen = cleanEisen(raw.eisen);
  const version = (/** @type {any} */ v) => (Number.isInteger(v) && v > 0 ? v : null);
  s.proef = version(raw.proef);
  s.released = version(raw.released);
  const isPick = (/** @type {any} */ x) => !!version(x?.v) && typeof x.file === "string" && /^[^/\\]+\.3mf$/i.test(x.file);
  for (const m of MATERIALS) { const ok = (Array.isArray(raw.past?.[m]) ? raw.past[m] : []).filter(isPick).map((/** @type {Pick} */ x) => ({ v: x.v, file: x.file })); if (ok.length) s.past[m] = ok; }
  if (isPick(raw.kies) && version(raw.kies.model)) s.kies = { v: raw.kies.v, file: raw.kies.file, model: raw.kies.model };
  const b = raw.bewaard, eisen = cleanEisen(b?.eisen);
  if (isPick(b) && vast(eisen)) s.bewaard = { v: b.v, file: b.file, eisen };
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

/** Every .3mf that can be printed, newest version first. @returns {Pick[]} */
export const printFiles = (/** @type {any[]} */ versions) => [...versions].reverse().filter((x) => x.status !== "ingepakt").flatMap((x) => x.files.threemf.map((/** @type {string} */ file) => ({ v: x.n, file })));

/**
 * Which file is printed, and did that file already fit in this material? Every material shrinks its own way, so a fit counts for one file
 * in one material and nothing is ever scaled here. His own pick first, then the file of the newest version that fitted, then its first file.
 * An older version that fitted is only named: a new design is never quietly swapped for the old one.
 * @returns {{ pick: Pick | null, fits: boolean, older: Pick | null }}
 */
export function fileFor(/** @type {any[]} */ versions, /** @type {Stage} */ stage, /** @type {string} */ materiaal) {
  const files = printFiles(versions), model = files[0]?.v, good = stage.past[materiaal] ?? [];
  const same = (/** @type {Pick} */ a, /** @type {Pick | null} */ b) => !!b && a.v === b.v && a.file === b.file;
  const fitted = files.filter((f) => good.some((g) => same(f, g)));
  const kies = stage.kies?.model === model ? files.find((f) => same(f, stage.kies)) : undefined;
  const pick = kies ?? fitted.find((f) => f.v === model) ?? files[0] ?? null;
  const fits = !!pick && fitted.some((f) => same(f, pick));
  return { pick, fits, older: fits ? null : fitted[0] ?? null };
}

/** The chosen requirements as lines for the print question. */
export function eisenLines(/** @type {Stage} */ stage) {
  return EISEN.filter((e) => stage.eisen[e.key]).map((e) => `- ${e.label}: ${stage.eisen[e.key]}`);
}

/** The settings in these choices, or null while there is no material yet. @returns {Vast | null} */
export function vast(/** @type {Record<string, string>} */ eisen) {
  if (!eisen.materiaal || eisen.materiaal === "Kies") return null;
  const kant = eisen.kant && eisen.kant !== "Maakt niet uit" ? eisen.kant.toLowerCase() : null;
  const type = /warm/i.test(eisen.gebruik ?? "") ? "warm" : /^buiten/i.test(eisen.gebruik ?? "") ? "buiten" : "functioneel";
  return { materiaal: eisen.materiaal, wanden: Number(eisen.wanden) || null, vulling: Number(eisen.vulling?.replace("%", "")) || null, laag: LAYER[(eisen.kwaliteit ?? "").split(" ")[0]] ?? null, leder: eisen.afwerking === "Lederlook", aantal: Number(eisen.aantal) || 1, kant, type };
}

/** The same in words, as Brooks reads it. */
export const vastLine = (/** @type {Vast} */ v) =>
  [v.materiaal, v.laag && (v.laag === LAYER.Fijn ? "fijn" : "snel"), v.leder && "lederlook", v.wanden && `${v.wanden} wanden`, v.vulling && `${v.vulling}% vulling`, v.kant && `mooie kant ${v.kant}`, v.aantal > 1 && `${v.aantal} keer`].filter(Boolean).join(", ");
