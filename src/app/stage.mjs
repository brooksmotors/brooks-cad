// @ts-check
// Where a project stands (v6 page): five fixed steps, the "Eisen" Brooks fills in, and the version label (0.x while
// building, 1.0 at the first good print). Stored in .brooks-cad/stage.json. Pure helpers are tested.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { LOCKS } from "./prompts.mjs";

const META = ".brooks-cad";

export const STEPS = [
  { key: "maat", title: "Foto en maat", doing: "Foto of maat erbij" },
  { key: "model", title: "Model", doing: "Kees maakt het model" },
  { key: "eisen", title: "Eisen", doing: "Kees verwerkt dit" },
  { key: "check", title: "Nacontroleren", doing: "Klopt" },
  { key: "print", title: "Print klaarzetten", doing: "Print klaarzetten" },
];

/** The rows of "Eisen en toepassing": a choice list each (a choice is Brooks' decision, not a fact). */
export const EISEN = [
  { key: "gebruik", label: "Gebruik", options: ["Kees vraagt", "Binnen", "Buiten", "Binnen, warm (motorruimte)", "Buiten, zon"] },
  { key: "materiaal", label: "Materiaal", options: ["Kees adviseert", "PLA", "PETG", "ASA", "PPS-GF20"] },
  { key: "kleur", label: "Kleur", options: ["Zwart", "Wit", "Grijs", "Kleur van foto"] },
  { key: "afwerking", label: "Afwerking", options: ["Glad", "Lederlook", "Afbakken in de oven", "Kees adviseert"] },
  { key: "sterkte", label: "Sterkte", options: ["Decoratief", "Normaal", "Draagt gewicht"] },
  { key: "besparen", label: "Filament besparen", options: ["Uit", "Aan"] },
];

/** @typedef {{ eisen: Record<string, string>, kg: string, eisenDone: boolean, checkDone: boolean, released: number | null }} Stage */

export const emptyStage = () => /** @type {Stage} */ ({ eisen: {}, kg: "", eisenDone: false, checkDone: false, released: null });

export function clean(/** @type {any} */ raw) {
  const s = emptyStage();
  if (!raw || typeof raw !== "object") return s;
  for (const e of EISEN) {
    const v = raw.eisen?.[e.key];
    if (typeof v === "string" && e.options.includes(v)) s.eisen[e.key] = v;
  }
  s.kg = typeof raw.kg === "string" ? raw.kg.replace(/[^0-9.,]/g, "").slice(0, 6) : "";
  s.eisenDone = raw.eisenDone === true;
  s.checkDone = raw.checkDone === true;
  s.released = Number.isInteger(raw.released) && raw.released > 0 ? raw.released : null;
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
 * The step the project is on (0..4), or 5 when it is printed and good.
 * @param {{ hasInput: boolean, hasModel: boolean, stage: Stage }} o
 */
export function currentStep({ hasInput, hasModel, stage }) {
  if (stage.released) return 5;
  if (!hasModel && !hasInput) return 0;
  if (!hasModel) return 1;
  if (!stage.eisenDone) return 2;
  if (!stage.checkDone) return 3;
  return 4;
}

/** The one line at the top: where it stands and who is on turn. */
export function statusText(/** @type {number} */ step, /** @type {string} */ label, /** @type {boolean} */ working) {
  if (working) return { title: "Kees is bezig", sub: `Versie ${label}` };
  const t = [
    ["Stuur een foto of maat", "Daarmee begint Kees. Een foto met liniaal werkt het best."],
    ["Klaar voor het model", "Kees maakt het model uit je foto en maten. Ontbreekt er een maat, dan vraagt hij het."],
    ["Model staat klaar, jij vult de eisen in", "Gebruik, materiaal, kleur, afwerking en sterkte. Kees gebruikt dit bij het modelleren en slicen."],
    ["Nacontroleren: klopt het model?", "Vergelijk de maten met je foto en maattekening."],
    ["Klaar om te printen", "Kees slicet en opent Bambu Studio. Jij drukt zelf op Print."],
    ["Geprint", "Kleine verbeteringen worden 1.1, 1.2. Een nieuw ontwerp is een grote wijziging."],
  ][step];
  return { title: t[0], sub: `Versie ${label} · ${step >= 5 ? "klaar" : "opbouwfase"} · ${t[1]}` };
}

/** Kees processes the Eisen: model + slicing use them. */
export function eisenPrompt(/** @type {string} */ name, /** @type {Stage} */ stage) {
  const lines = EISEN.map((e) => `- ${e.label}: ${stage.eisen[e.key] ?? e.options[0]}${e.key === "sterkte" && stage.kg ? ` (belasting ${stage.kg} kg)` : ""}`);
  return [
    `Verwerk deze eisen in ${name}:`,
    ...lines,
    stage.eisen.afwerking === "Lederlook" ? "Afwerking Lederlook: kies de route uit print-quality/finishes.json (fuzzy skin) of een lederstructuur uit een foto met liniaal; eerst een proefstrook, niets als bewezen voorstellen." : "",
    stage.eisen.afwerking === "Afbakken in de oven" ? "Afbakken: temperatuur, tijd en krimp alleen uit de datasheet van de filamentmaker, met bron." : "",
    stage.eisen.kleur === "Kleur van foto" ? "Kleur: lees de kleur uit de foto in het project en match hem met mijn spoelen (alleen lezen, niets bestellen)." : "",
    stage.eisen.materiaal === "Kees adviseert" ? "Materiaal: adviseer het materiaal met de filament-guide (src/lib/filament-guide.ts) en noem welke spoel in de AMS past." : "",
    "Pas het model aan waar de eisen dat vragen en onthoud ze voor het slicen (wanden, vulling, materiaal, kleur-slot). Bij sterkte: geef advies voor wanden en vulling met bron en doe een simpele krachtcheck als je de belasting en geometrie kent; zeg wat je niet weet.",
    "Zet het resultaat als nieuwe versie van het model in het project en zeg in 3 regels wat je veranderde.",
    LOCKS,
  ].filter(Boolean).join("\n");
}

/** Kees makes the model from what Brooks sent. */
export function modelPrompt(/** @type {string} */ name, /** @type {string[]} */ photos) {
  return [
    `Maak een 3D-model voor ${name}.`,
    photos.length ? `Foto's en bestanden in het project:\n${photos.map((p) => `- ${p}`).join("\n")}` : "Er staat nog geen foto in het project: vraag mij om een foto of maat.",
    "Gebruik alleen maten die in de foto's (met liniaal) te lezen zijn of die ik noem; ontbreekt er een maat, vraag die in één regel. Bouw het in Fusion op een kopie, exporteer .3mf en zet het als nieuwe versie in het project.",
    LOCKS,
  ].join("\n");
}

/** Kees checks the model against the photo and drawing. */
export function checkPrompt(/** @type {string} */ name) {
  return [
    `Controleer ${name}: vergelijk de maten van het model met de foto en de maattekening van dit project.`,
    "Maak een korte lijst: maat, model, foto/tekening, klopt ja/nee. Noem alleen wat je echt uit de bestanden leest; wat je niet kunt controleren zet je als 'niet te controleren'.",
    LOCKS,
  ].join("\n");
}
