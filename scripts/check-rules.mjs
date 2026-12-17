#!/usr/bin/env node
// @ts-check
/**
 * House rules of brooks-cad as a ratchet (same idea as the app's check-house-rules.mjs): scripts/rules-baseline.json
 * holds today's count per rule per file; only GROWTH fails. Fixed one? Lower the baseline in the same PR (--update).
 *   node scripts/check-rules.mjs            check
 *   node scripts/check-rules.mjs --update   write today's counts (only ever lower them; a higher number is refused in review)
 *   node scripts/check-rules.mjs --self-test
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const BASELINE = "scripts/rules-baseline.json";
const SELF = ["scripts/check-rules.mjs", BASELINE];

/** @type {{ id: string, why: string, files: RegExp, pattern: RegExp }[]} */
export const RULES = [
  {
    id: "printer-secret",
    why: "printer IP, access code or serial never in the repo: read them from the Mac's local config at run time",
    files: /./,
    pattern: /\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b|\baccess[_-]?code["']?\s*[:=]\s*["'][A-Za-z0-9]{6,}["']/g,
  },
  {
    id: "original-path",
    why: "code never points at ~/Downloads or iCloud originals: it takes a path and works on a copy",
    files: /^(src|scripts)\/(?!.*\.test\.).*\.(m?[jt]s|py)$/,
    pattern: /\/Downloads\/|Mobile Documents\//g,
  },
  {
    id: "dead-skip",
    why: "never disable a test (GLOBAL_RULES hard lock)",
    files: /\.test\.(m?[jt]s|py)$/,
    pattern: /\b(?:it|test|describe)\.skip\(|\{\s*skip:\s*true|@unittest\.skip/g,
  },
];

/** Pure: file contents -> { [rule]: { [file]: count } }
 * @param {Record<string, string>} files */
export function count(files) {
  /** @type {Record<string, Record<string, number>>} */
  const out = {};
  for (const [file, text] of Object.entries(files)) {
    if (SELF.includes(file)) continue;
    for (const r of RULES) {
      if (!r.files.test(file)) continue;
      const n = (text.match(r.pattern) || []).length;
      if (n) (out[r.id] ??= {})[file] = n;
    }
  }
  return out;
}

/** Pure: counts vs baseline -> list of growth lines.
 * @param {Record<string, Record<string, number>>} now
 * @param {Record<string, Record<string, number>>} base */
export function growth(now, base) {
  const bad = [];
  for (const [rule, byFile] of Object.entries(now))
    for (const [file, n] of Object.entries(byFile)) {
      const was = base[rule]?.[file] ?? 0;
      if (n > was) bad.push(`${rule}: ${file} ${was} -> ${n} (${RULES.find((r) => r.id === rule)?.why})`);
    }
  return bad;
}

function selfTest() {
  const c = count({
    "src/a.ts": 'const ip = "192.168.1.40"; const x = { access_code: "12345678" };',
    "src/b.ts": 'open("/Users/b/Downloads/x.3mf")',
    "src/c.test.ts": "it.skip('x')",
    "docs/x.md": "see /Downloads/ for originals",
    "scripts/check-rules.mjs": "192.168.0.1",
  });
  assert.deepEqual(c, { "printer-secret": { "src/a.ts": 2 }, "original-path": { "src/b.ts": 1 }, "dead-skip": { "src/c.test.ts": 1 } });
  assert.deepEqual(growth(c, c), []);
  assert.equal(growth(c, {}).length, 3);
  assert.deepEqual(growth({}, c), [], "lower is fine");
  console.log("check-rules: self-test ok");
}

if (process.argv.includes("--self-test")) selfTest();
else {
  const list = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter(Boolean);
  /** @type {Record<string, string>} */
  const files = {};
  for (const f of list) if (existsSync(f) && !/\.(3mf|stl|step|stp|f3d|png|jpe?g|gcode)$/i.test(f)) files[f] = readFileSync(f, "utf8");
  const now = count(files);
  if (process.argv.includes("--update")) {
    writeFileSync(BASELINE, JSON.stringify(now, null, 2) + "\n");
    console.log(`check-rules: wrote ${BASELINE}`);
  } else {
    const base = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : {};
    const bad = growth(now, base);
    if (bad.length) {
      console.error("check-rules: new violations (fix them; never grow the baseline):\n  " + bad.join("\n  "));
      process.exit(1);
    }
    if (growth(base, now).length) console.log("check-rules: fewer violations than the baseline: run --update and commit it");
    console.log("check-rules: ok");
  }
}
