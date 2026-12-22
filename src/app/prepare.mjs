// @ts-check
// "Proefprint klaarzetten" and the print with fixed settings: the app runs the one slice command itself. No Kees in between, so no
// questions, no tokens and always the same steps (22 Dec: he kept adding a check of his own, and each new one asked for permission).
// It slices and opens in Bambu Studio. It never starts a print: Brooks presses Print.
import { spawn } from "node:child_process";
import { access, readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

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
  const made = out.match(/gecontroleerd in de slice: wanden (\d+), infill (\d+)%/);
  return { missing: missing ?? null, dry: dry && !/niet nodig/i.test(dry) ? dry : null, walls: made ? Number(made[1]) : null, infill: made ? Number(made[2]) : null };
}

/** @typedef {{ ok: true, file: string, slotKnown: boolean, material: string, seconds: number | null, grams: number | null, dry: string | null } | { ok: false, error: string }} Prepared */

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
  const from = Date.now() - 1000; // file times can be a little coarse
  // an app started from the Dock has a bare PATH; the script's helpers live in Homebrew
  const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH ?? "/usr/bin:/bin"}` };
  // the wrapper goes in as text (python cannot read inside the app's archive); --offline only matters when the printer does not answer
  const args = vast
    ? ["-c", await readFile(new URL("./print-vast.py", import.meta.url), "utf8"), work, String(vast.wanden), String(vast.vulling), file, "--echt", vast.materiaal, "--type", vast.type, "--offline", ...(vast.kant ? ["--zichtvlak", vast.kant] : [])]
    : [script, file, "--proef"];
  const { code, out } = await run(python, args, { env, maxMs: 15 * 60 * 1000 });
  const said = readOutput(out);
  if (said.missing) return { ok: false, error: `Er zit geen ${said.missing} in de AMS. Leg een rol ${said.missing} in een vrij vak.` };
  if (code !== 0) return { ok: false, error: "Het klaarzetten lukte niet." };
  if (vast && (said.walls !== vast.wanden || said.infill !== vast.vulling)) return { ok: false, error: "De vaste instelling kwam niet goed in het printbestand. Print het bestand in Bambu Studio niet." };
  let newest = "", at = from;
  for (const f of await readdir(ready).catch(() => [])) {
    if (!(vast ? /ECHT.*\.3mf$/i : /PROEF.*\.3mf$/i).test(f)) continue;
    const t = (await stat(join(ready, f)).catch(() => null))?.mtimeMs ?? 0;
    if (t >= at) { newest = f; at = t; }
  }
  if (!newest) return { ok: false, error: "Er kwam geen printbestand uit." };
  // The script opens the file itself; only when Bambu Studio is not there we open it.
  if (process.platform === "darwin" && (await run("/usr/bin/pgrep", ["-x", "BambuStudio"])).code !== 0 && (await run("/usr/bin/open", ["-a", "BambuStudio", join(ready, newest)])).code !== 0)
    return { ok: false, error: "Het printbestand is klaar, maar Bambu Studio ging niet open." };
  const use = await readFile(join(ready, newest.replace(/\.gcode\.3mf$/i, ".verbruik.json")), "utf8").then(JSON.parse, () => null);
  const grams = (Array.isArray(use?.filamenten) ? use.filamenten : []).reduce((/** @type {number} */ n, /** @type {any} */ x) => n + (Number(x.used_g) || 0), 0);
  return { ok: true, file: newest, slotKnown: !/ONBEKEND/i.test(newest), material: vast?.materiaal ?? "PLA", seconds: Number(use?.tijd_s) || null, grams: grams || null, dry: vast ? said.dry : null };
}
