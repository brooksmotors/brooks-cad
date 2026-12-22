// @ts-check
// "Proefprint klaarzetten" and the print with fixed settings: the app runs the one slice command itself. No Kees in between, so no
// questions, no tokens and always the same steps (22 Dec: he kept adding a check of his own, and each new one asked for permission).
// It slices and opens in Bambu Studio. It never starts a print: Brooks presses Print.
import { spawn } from "node:child_process";
import { access, readFile, readdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import { GUIDES, guideFor, nozzleProblem } from "./load-guide.mjs";

/** Runs a program without a shell. Its output may name the printer: it is only searched for the known lines below, never shown or kept. */
const run = (/** @type {string} */ bin, /** @type {string[]} */ args, /** @type {{ env?: NodeJS.ProcessEnv, maxMs?: number }} */ o = {}) =>
  new Promise((/** @type {(r: { code: number | null, out: string }) => void} */ done) => {
    let out = "";
    const c = spawn(bin, args, { stdio: ["ignore", "pipe", "ignore"], env: o.env, timeout: o.maxMs });
    c.stdout.on("data", (d) => { out = (out + d).slice(-200_000); });
    c.on("error", () => done({ code: null, out: "" })); c.on("close", (code) => done({ code, out }));
  });

/** What the script says that Brooks needs to know, in words. */
export function readOutput(/** @type {string} */ out) {
  const missing = out.match(/STOP[^\n]*?: ([A-Z0-9-]+) zit niet in de AMS/)?.[1];
  const dry = out.match(/\| drogen ([^|\n]+)$/m)?.[1]?.trim();
  return { missing: missing ?? null, dry: dry && !/niet nodig/i.test(dry) ? dry : null, checked: /^APP-KEUZES GECONTROLEERD$/m.test(out), wrong: out.match(/APP-KEUZE NIET GELUKT: ([\w,]+)/)?.[1] ?? null };
}

/** Materials that print from the loose spool holder and only with the maker's own profile: until that is on this Mac nothing is sliced,
 * and never with the profile of a material that looks like it. */
const OWN_PROFILE = ["ASA-CF08"];
/** Why this material cannot be printed yet, or null. */
export async function notReady(/** @type {string} */ home, /** @type {string | undefined} */ materiaal) {
  if (!materiaal || !OWN_PROFILE.includes(materiaal)) return null;
  const all = await readFile(join(home, "projecten", "bambu-tests", "materials.json"), "utf8").then(JSON.parse, () => null);
  return all?.[materiaal]?.filament_profile ? null : `Het printprofiel van de maker voor ${materiaal} staat nog niet op deze Mac. Tot die tijd zet de app niets klaar.`;
}

/** What is in the AMS now, read straight from the printer (no Kees, no tokens): the materials in it and those that never go through it.
 * null = not known (printer off, script missing): then nothing is blocked.
 * nozzle = per material why the nozzle in the printer cannot do it ("" = the rest); ams = which units feed each side.
 * @returns {Promise<{ in: string[], los: string[], nozzle: Record<string, string>, ams: Record<string, string[]> | null } | null>} */
export async function filamentIn(/** @type {string} */ home) {
  const root = join(home, "projecten"), python = join(root, "brooks-cad", "filament-labels", ".venv", "bin", "python");
  const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH ?? "/usr/bin:/bin"}` };
  const { out } = await run(python, ["-c", await readFile(new URL("./filament-in.py", import.meta.url), "utf8"), join(root, "bambu-tests"), "--filament"], { env, maxMs: 40_000 });
  try {
    const r = JSON.parse(out.match(/^APP-FILAMENT (.+)$/m)?.[1] ?? "null");
    /** @type {Record<string, string>} */ const nozzle = {};
    for (const m of ["", ...GUIDES.map((g) => g.key)]) { const no = nozzleProblem(m, Array.isArray(r?.nozzles) ? r.nozzles : undefined); if (no) nozzle[m] = no; }
    return r && Array.isArray(r.in) ? { nozzle, ams: r.ams ?? null, in: r.in.map(String), los: [...(Array.isArray(r.los) ? r.los.map(String) : []), ...OWN_PROFILE] } : null;
  } catch { return null; }
}

/** @typedef {{ ok: true, file: string, slotKnown: boolean, material: string, seconds: number | null, grams: number | null, guide: import("./load-guide.mjs").Guide | null, dry: string | null } | { ok: false, error: string, missing?: string }} Prepared */

/** Brooks's choices in the slicer's own words. The leather look is the start values of print-quality/finishes.json ("leather"; prepare.test.mjs compares them). */
export const LEATHER = { fuzzy_skin: "external", fuzzy_skin_noise_type: "perlin", fuzzy_skin_thickness: "0.12", fuzzy_skin_point_distance: "0.3" };
export const slicerKeys = (/** @type {import("./stage.mjs").Vast} */ v) => ({
  // Long solid ASA-CF08 parts warp in a cold chamber. Polymaker's profile leaves it off; Bambu's own H2D profile for ASA-CF heats it to 60.
  ...(v.materiaal === "ASA-CF08" ? { chamber_temperatures: ["60"] } : {}),
  ...(v.wanden ? { wall_loops: String(v.wanden) } : {}), ...(v.vulling ? { sparse_infill_density: `${v.vulling}%` } : {}),
  ...(v.vulling === 100 ? { sparse_infill_pattern: "zig-zag" } : {}), // solid: the slicer refuses gyroid at 100%
  ...(v.laag ? { layer_height: v.laag } : {}), ...(v.leder ? LEATHER : {}), ...(v.aantal > 1 ? { copies: v.aantal } : {}),
});

/** A file that is already sliced (Claude prepared it with everything in it): opened as it is, never sliced again. */
export const isSliced = (/** @type {string | undefined} */ file) => /\.gcode\.3mf$/i.test(file ?? "");
/** What a sliced file says about itself; null = it holds no print. The material is the app's own name when its maker's profile is in it.
 * @returns {Promise<{ material: string, seconds: number | null, grams: number | null, side: "links" | "rechts" | undefined, line: string } | null>} */
export async function slicedFacts(/** @type {string} */ file, /** @type {string} */ home) {
  const read = async (/** @type {string} */ name) => { const r = await run("/usr/bin/unzip", ["-p", file, name], { maxMs: 30_000 }); return r.code === 0 ? r.out : ""; };
  const info = await read("Metadata/slice_info.config"), type = info.match(/<filament [^>]*\btype="([^"]+)"/)?.[1];
  if (!type) return null;
  const num = (/** @type {string} */ key) => Number(info.match(new RegExp(`key="${key}" value="([\\d.]+)"`))?.[1]) || null;
  /** @type {string[]} */ const profiles = await read("Metadata/project_settings.config").then((t) => JSON.parse(t).filament_settings_id ?? []).catch(() => []);
  /** @type {Record<string, any>} */ const all = await readFile(join(home, "projecten", "bambu-tests", "materials.json"), "utf8").then(JSON.parse, () => ({}));
  const material = Object.keys(all).find((k) => typeof all[k]?.filament_profile === "string" && profiles.includes(basename(all[k].filament_profile, ".json"))) ?? type;
  const seconds = num("prediction"), grams = num("weight"), ex = info.match(/<nozzle [^>]*extruder_id="(\d)"/)?.[1], min = Math.round((seconds ?? 0) / 60);
  const time = min >= 60 ? `${Math.floor(min / 60)} u ${min % 60} min` : min ? `${min} min` : "";
  return { material, seconds, grams, side: ex === "1" ? "links" : ex === "2" ? "rechts" : undefined, line: [material, time, grams && `${Math.round(grams)} g`].filter(Boolean).join(", ") };
}
/** Opens a sliced file in Bambu Studio exactly as it is. @returns {Promise<Prepared>} */
export async function openSliced(/** @type {string} */ file, /** @type {string} */ home) {
  const f = await slicedFacts(file, home);
  if (!f) return { ok: false, error: "In dit bestand zit geen kant-en-klare print." };
  if (process.env.BROOKS_CAD_NO_STUDIO !== "1" && process.platform === "darwin" && (await run("/usr/bin/open", ["-a", "BambuStudio", file])).code !== 0)
    return { ok: false, error: "Bambu Studio ging niet open." };
  return { ok: true, file: basename(file), slotKnown: false, material: f.material, seconds: f.seconds, grams: f.grams, guide: guideFor(f.material, f.side), dry: null };
}

/**
 * @param {string} file the .3mf of the project version (only read)
 * @param {string} home
 * @param {import("./stage.mjs").Vast} [vast] the fixed settings of the real print; without it a test print in PLA
 * @returns {Promise<Prepared>}
 */
export async function preparePrint(file, home, vast) {
  const root = join(home, "projecten"), work = join(root, "bambu-tests"), ready = join(work, "ready");
  const python = join(root, "brooks-cad", "filament-labels", ".venv", "bin", "python"), script = join(work, "prepare_print.py");
  for (const need of [python, script]) if (!(await access(need).then(() => true, () => false))) return { ok: false, error: "Het printprogramma staat niet op deze Mac." };
  const no = await notReady(home, vast?.materiaal); if (no) return { ok: false, error: no };
  const from = Date.now() - 1000; // file times can be a little coarse
  // an app started from the Dock has a bare PATH; the script's helpers live in Homebrew
  const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH ?? "/usr/bin:/bin"}` };
  // the wrapper goes in as text (python cannot read inside the app's archive); --offline only matters when the printer does not answer
  const args = vast
    ? ["-c", await readFile(new URL("./print-vast.py", import.meta.url), "utf8"), work, JSON.stringify(slicerKeys(vast)), file, "--echt", vast.materiaal, "--type", vast.type, "--offline", ...(OWN_PROFILE.includes(vast.materiaal) ? ["--no-ams"] : []), ...(vast.kant ? ["--zichtvlak", vast.kant] : [])]
    : [script, file, "--proef"];
  const quiet = process.env.BROOKS_CAD_NO_STUDIO === "1"; // for a test on the Mac: slice and check, open nothing in front of Brooks
  args.push("--no-open"); // the script may open it too; one press = Bambu Studio opens once, and only when the file is right
  const { code, out } = await run(python, args, { env, maxMs: 15 * 60 * 1000 });
  const said = readOutput(out);
  if (said.missing) return { ok: false, missing: said.missing, error: `Er zit geen ${said.missing} in de AMS. Leg een rol ${said.missing} in een vrij vak.` };
  if (said.wrong) return { ok: false, error: /copies/.test(said.wrong) ? `${vast?.aantal} stuks passen niet samen op de plaat. Kies een kleiner aantal.` : "Een van je keuzes kwam niet goed in het printbestand. Er is niets klaargezet." };
  if (code !== 0) return { ok: false, error: "Het klaarzetten lukte niet." };
  if (vast && !said.checked) return { ok: false, error: "Je keuzes zijn niet te controleren in het printbestand. Print het niet." };
  let newest = "", at = from;
  for (const f of await readdir(ready).catch(() => [])) {
    if (!(vast ? f.endsWith(`-ECHT-${vast.materiaal}.gcode.3mf`) : /PROEF.*\.3mf$/i.test(f))) continue; // the material is in the name: another one never counts
    const t = (await stat(join(ready, f)).catch(() => null))?.mtimeMs ?? 0;
    if (t >= at) { newest = f; at = t; }
  }
  if (!newest) return { ok: false, error: "Er kwam geen printbestand uit." };
  if (!quiet && process.platform === "darwin" && (await run("/usr/bin/open", ["-a", "BambuStudio", join(ready, newest)])).code !== 0)
    return { ok: false, error: "Het printbestand is klaar, maar Bambu Studio ging niet open." };
  const use = await readFile(join(ready, newest.replace(/\.gcode\.3mf$/i, ".verbruik.json")), "utf8").then(JSON.parse, () => null);
  const grams = (Array.isArray(use?.filamenten) ? use.filamenten : []).reduce((/** @type {number} */ n, /** @type {any} */ x) => n + (Number(x.used_g) || 0), 0);
  return { ok: true, file: newest, slotKnown: !/ONBEKEND/i.test(newest), material: vast?.materiaal ?? "PLA", seconds: Number(use?.tijd_s) || null, grams: grams || null, guide: guideFor(vast?.materiaal, use?.nozzle), dry: vast ? said.dry : null };
}
