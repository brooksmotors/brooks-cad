#!/usr/bin/env node
// @ts-nocheck: plain script, apps that typecheck .mjs (brooks-cad) must not fail on it
// Icons-only ratchet (Brooks 2026-12-19: "symbolen zijn andere stijl"): every icon is from the drawn set (brooks-icons, stroke 1.75) or Kees's lamp
// (brooksKees). Copied into an app by consumer/apply.mjs when the app has "iconsOnly" in .brooks-blocks.json:
//   { "iconsOnly": { "files": ["src/app/renderer/index.html", "src/app/renderer/renderer.js"], "baseline": "brooks/icons-only-baseline.json" } }
// Counted per file (only goes down, --write lowers it): an inline <svg, a data:image/svg url, an .svg file url, or a typed glyph used as an icon
// (arrows, triangles, squares, check/cross marks, bullets-as-icons). Use brooksIcon('Name') / brooksKees() instead. Comment lines are skipped.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const cfgFile = path.join(ROOT, ".brooks-blocks.json");
const cfg = existsSync(cfgFile) ? JSON.parse(readFileSync(cfgFile, "utf8")).iconsOnly : undefined;
if (!cfg || !Array.isArray(cfg.files)) { console.error('check-icons: no "iconsOnly": { "files": [...] } in .brooks-blocks.json'); process.exit(1); }
const baseRel = cfg.baseline ?? "brooks/icons-only-baseline.json";
const baseFile = path.join(ROOT, baseRel);
const OTHER = /<svg\b|data:image\/svg|url\([^)]*\.svg|src=["'][^"']*\.svg|&(?:uarr|darr|larr|rarr|check|cross|times|#9632|#9650|#9660|#10003|#10005);|[\u2190-\u21FF\u2713-\u2718\u25A0-\u25FF\u2705\u274C]/g;
const count = (src) => {
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "").split("\n").filter((l) => !/^\s*(\/\/|\*|#)/.test(l) && !/own-variant:\s*\S/.test(l)).join("\n");
  return (clean.match(OTHER) || []).length;
};
const now = {};
for (const f of cfg.files) now[f] = existsSync(path.join(ROOT, f)) ? count(readFileSync(path.join(ROOT, f), "utf8")) : 0;
if (process.argv.includes("--write")) { mkdirSync(path.dirname(baseFile), { recursive: true }); writeFileSync(baseFile, JSON.stringify(now, null, 2) + "\n"); console.log(now); process.exit(0); }
if (!existsSync(baseFile)) { console.error(`check-icons: ${baseRel} missing. Run: node scripts/check-icons.mjs --write`); process.exit(1); }
const base = JSON.parse(readFileSync(baseFile, "utf8"));
const worse = Object.keys(now).filter((f) => now[f] > (base[f] ?? 0));
if (worse.length) {
  for (const f of worse) console.error(`check-icons: ${f} has ${now[f]} icons outside the drawn set (baseline ${base[f] ?? 0}). Use brooksIcon('Name') from brooks-icons.js (add the name under icons.names in .brooks-blocks.json) or brooksKees(); no own svg or glyph icons.`);
  process.exit(1);
}
const better = Object.keys(now).filter((f) => now[f] < (base[f] ?? 0));
console.log(`check-icons: ok${better.length ? ` (lower in ${better.join(", ")}: run --write to lock it in)` : ""}`);
