import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// the page script is a classic script (sets window.brooksPill); run it the way the page does
/** @type {any} */
const win = {};
new Function("window", readFileSync(new URL("./renderer/printer-pill.js", import.meta.url), "utf8"))(win);
const { pillOf } = win.brooksPill;

test("busy shows percent and time left, only what is known", () => {
  assert.equal(pillOf({ state: "Printen", job: { percent: 64.2, remaining_min: 72 } }).text, "64% · nog 1u 12m");
  assert.equal(pillOf({ state: "running", job: { percent: null, remaining_min: null } }).text, "Bezig");
  assert.equal(pillOf({ state: "running", job: { percent: 5 } }).text, "5%");
});
test("idle, error, unreachable, unknown", () => {
  assert.equal(pillOf({ state: "Klaar" }).tone, "done");
  assert.equal(pillOf({ state: "idle", job: { error: "Filament op" } }).tone, "danger");
  assert.equal(pillOf({ state: "ETIMEDOUT bij de printer", nozzle: null }).text, "Niet bereikbaar");
  assert.equal(pillOf(null).tone, "off");
});
test("a time-out is a printer that is off, in any language; a real fault stays red", () => {
  const e = "Printer connection timed out. Check the printer and the local network.";
  assert.equal(pillOf({ state: "error", nozzle: null, job: { error: e } }).tone, "off");
  assert.equal(pillOf({ state: "fout", nozzle: 180, job: { error: e } }).tone, "danger");
  assert.equal(pillOf({ state: "fout", nozzle: null, job: { error: "Filament op" } }).tone, "danger");
});
