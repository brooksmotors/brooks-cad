// @ts-check
import { readdir } from "node:fs/promises";
import { join, extname } from "node:path";

const CAD_EXT = new Set([".f3d", ".f3z", ".3mf", ".stl", ".step", ".stp", ".gcode", ".scad"]);
// word start only: "blueprint" is not "print"
const CAD_NAME = /(?<![a-z])(?:cad|print|fusion|bambu|3d|stl|filament)/i;

/** Pure: does this folder name or file list say "CAD / 3D-print build project"? */
export function looksCad(/** @type {string} */ name, /** @type {string[]} */ files) {
  return CAD_NAME.test(name) || files.some((f) => CAD_EXT.has(extname(f).toLowerCase()));
}

/** Folder is a CAD project when its name says so, or it holds a CAD file in it or one level down (reads only names). */
export async function isCadProject(/** @type {string} */ dir, /** @type {string} */ name) {
  const top = await readdir(dir, { withFileTypes: true }).catch(() => []);
  if (top.some((e) => e.isDirectory() && e.name === ".brooks-cad")) return true; // made or opened in this app
  const files = top.filter((e) => e.isFile()).map((e) => e.name);
  if (files.includes("package.json")) return false; // our own code (brooks-cad itself), not a part
  for (const sub of top.filter((e) => e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules").slice(0, 20))
    for (const e of await readdir(join(dir, sub.name), { withFileTypes: true }).catch(() => []))
      if (e.isFile()) files.push(e.name);
  return looksCad(name, files);
}
