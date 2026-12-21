// @ts-check
// 3D Builds -> this app: the design is made in the 3D Builds artifact (claude.ai), Share > Export gives a .3mf in the
// Mac's Downloads. This finds that fresh export so it can be COPIED into a new version (the original stays put).
import { readdir, stat } from "node:fs/promises";
import { join, extname } from "node:path";

export const MAX_AGE_MS = 6 * 3600 * 1000;

/** Only claude.ai artifact links are kept as a project's design link. */
export function cleanDesignUrl(/** @type {unknown} */ u) {
  if (typeof u !== "string") return "";
  try {
    const x = new URL(u.trim());
    return x.protocol === "https:" && x.hostname === "claude.ai" && x.pathname.startsWith("/artifact/") ? x.origin + x.pathname : "";
  } catch { return ""; }
}

/**
 * Pure: the newest .3mf no older than maxAge that the project does not hold yet (by file name).
 * @param {{ name: string, mtimeMs: number }[]} files @param {Set<string>|string[]} have @param {number} now
 */
export function pickExport(files, have, now, maxAge = MAX_AGE_MS) {
  const known = new Set(have);
  return files
    .filter((f) => extname(f.name).toLowerCase() === ".3mf" && !known.has(f.name) && now - f.mtimeMs <= maxAge && f.mtimeMs <= now + 60000)
    .sort((a, b) => b.mtimeMs - a.mtimeMs)[0] ?? null;
}

/** Reads a folder (names + mtimes only) and applies pickExport. Returns the full path or null. */
export async function findExport(/** @type {string} */ dir, /** @type {string[]} */ have, now = Date.now()) {
  const names = await readdir(dir).catch(() => /** @type {string[]} */ ([]));
  const files = [];
  for (const name of names) {
    if (extname(name).toLowerCase() !== ".3mf") continue;
    const s = await stat(join(dir, name)).catch(() => null);
    if (s?.isFile()) files.push({ name, mtimeMs: s.mtimeMs });
  }
  const hit = pickExport(files, have, now);
  return hit ? join(dir, hit.name) : null;
}
