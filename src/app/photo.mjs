// @ts-check
// Kees cannot open an iPhone HEIC without asking to run a command, so it gets a JPEG copy (macOS sips; original stays).
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join, parse } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

/**
 * @param {string} file
 * @param {string} outDir where the JPEG copy goes
 * @param {(from: string, to: string) => Promise<unknown>} [convert]
 * @returns {Promise<string>} the copy, or the file itself when it is no HEIC or cannot be converted
 */
export async function readablePhoto(file, outDir, convert = (/** @type {string} */ from, /** @type {string} */ to) => run("sips", ["-s", "format", "jpeg", from, "--out", to])) {
  if (!/\.hei[cf]$/i.test(file)) return file;
  // the folder is part of the name: two IMG_0001.heic from different places must not overwrite each other
  const to = join(outDir, `${parse(file).name}-${createHash("sha1").update(file).digest("hex").slice(0, 8)}.jpg`);
  try { await mkdir(outDir, { recursive: true }); await convert(file, to); return to; } catch { return file; }
}
