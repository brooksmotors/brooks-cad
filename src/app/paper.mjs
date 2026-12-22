// @ts-check
// A drawing on paper, at its real size (Brooks 22 Dec: a print through Preview came out 2.5% too small). The app sends it itself, with the
// options that measured right: A4, no scaling, one side. It goes to the Mac's own default printer and never to a label printer.
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

const run = (/** @type {string} */ bin, /** @type {string[]} */ args) => new Promise((/** @type {(r: { code: number | null, out: string }) => void} */ done) => {
  let out = "";
  const c = spawn(bin, args, { stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, LC_ALL: "C" }, timeout: 20_000 });
  c.stdout.on("data", (d) => { out += d; }); c.on("error", () => done({ code: null, out: "" })); c.on("close", (code) => done({ code, out }));
});
const LABELS = /zebra|label|dymo|(^|[^a-z])(zd|gk|gx|ql)[-_ ]?\d/i;

/** The Mac's default printer, or why there is none to use. */
export async function paperPrinter() {
  const name = (await run("lpstat", ["-d"])).out.match(/destination:\s*(\S+)/)?.[1];
  if (!name) return { ok: false, error: "Er is op deze Mac geen standaardprinter gekozen." };
  return LABELS.test(name) ? { ok: false, error: "De standaardprinter van deze Mac is een labelprinter. Kies in Systeeminstellingen je papierprinter als standaard." } : { ok: true, name };
}

/** How many sheets, as far as the file says it openly; null = not known. */
export const sheets = async (/** @type {string} */ file) => (await readFile(file, "latin1").catch(() => "")).match(/\/Type\s*\/Page(?![a-z])/g)?.length ?? null;

/** Sends the drawing to the printer, all sheets or one. */
export async function printReal(/** @type {string} */ file, /** @type {unknown} */ sheet) {
  const p = await paperPrinter(); if (!p.ok || !p.name) return { ok: false, error: p.error };
  const one = Number.isInteger(sheet) && Number(sheet) > 0 ? ["-P", String(sheet)] : [];
  const { code } = await run("lp", ["-d", p.name, "-n", "1", ...one, "-o", "media=A4", "-o", "print-scaling=none", "-o", "sides=one-sided", file]);
  return code === 0 ? { ok: true, printer: p.name.replaceAll("_", " ") } : { ok: false, error: "De Mac nam de print niet aan. Staat de printer aan?" };
}
