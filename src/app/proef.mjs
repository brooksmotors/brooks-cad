// @ts-check
// "Proefprint klaarzetten": the app runs the one fixed slice command itself. No Kees in between, so no questions, no tokens and
// always the same steps (22 Dec: he kept adding a check of his own, and each new one asked Brooks for permission).
// It slices and opens in Bambu Studio. It never starts a print: Brooks presses Print.
import { spawn } from "node:child_process";
import { access, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

/** Runs a program without a shell; gives its exit code (or null when it could not run or took too long). Its output may name the printer, so it is not kept. */
const run = (/** @type {string} */ bin, /** @type {string[]} */ args, /** @type {{ env?: NodeJS.ProcessEnv, maxMs?: number }} */ o = {}) =>
  new Promise((/** @type {(code: number | null) => void} */ done) => {
    const c = spawn(bin, args, { stdio: "ignore", env: o.env, timeout: o.maxMs });
    c.on("error", () => done(null)); c.on("close", (code) => done(code));
  });

/**
 * @param {string} file the .3mf of the project version (only read)
 * @param {string} home
 * @returns {Promise<{ ok: true, file: string, slotKnown: boolean } | { ok: false, error: string }>}
 */
export async function prepareProef(file, home) {
  const root = join(home, "projecten"), ready = join(root, "bambu-tests", "ready");
  const python = join(root, "brooks-cad", "filament-labels", ".venv", "bin", "python"), script = join(root, "bambu-tests", "prepare_print.py");
  for (const need of [python, script]) if (!(await access(need).then(() => true, () => false))) return { ok: false, error: "Het printprogramma staat niet op deze Mac." };
  const from = Date.now() - 1000; // file times can be a little coarse
  // an app started from the Dock has a bare PATH; the script's helpers live in Homebrew
  const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH ?? "/usr/bin:/bin"}` };
  const code = await run(python, [script, file, "--proef"], { env, maxMs: 10 * 60 * 1000 });
  if (code !== 0) return { ok: false, error: "Het klaarzetten lukte niet." };
  let newest = "", at = from;
  for (const f of await readdir(ready).catch(() => [])) {
    if (!/PROEF.*\.3mf$/i.test(f)) continue;
    const t = (await stat(join(ready, f)).catch(() => null))?.mtimeMs ?? 0;
    if (t >= at) { newest = f; at = t; }
  }
  if (!newest) return { ok: false, error: "Er kwam geen printbestand uit." };
  // The script opens the file itself; only when Bambu Studio is not there we open it.
  if (process.platform === "darwin" && (await run("/usr/bin/pgrep", ["-x", "BambuStudio"])) !== 0 && (await run("/usr/bin/open", ["-a", "BambuStudio", join(ready, newest)])) !== 0)
    return { ok: false, error: "Het printbestand is klaar, maar Bambu Studio ging niet open." };
  return { ok: true, file: newest, slotKnown: !/ONBEKEND/i.test(newest) };
}
