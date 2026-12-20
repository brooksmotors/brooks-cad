import test from "node:test";
import assert from "node:assert/strict";
import { summaryPrompt, summaryLog } from "./summarize.mjs";
import { compactLog } from "./compact.mjs";

test("the prompt names who said what, keeps the rules, never invents", () => {
  const p = summaryPrompt([{ cls: "me", text: "Maak een bakje" }, { cls: "tool", text: "Read" }, { cls: "ai", text: "Maat 40 mm uit het model" }]);
  assert.match(p, /Brooks: Maak een bakje/);
  assert.match(p, /Kees: Maat 40 mm/);
  assert.doesNotMatch(p, /Read/);
  assert.match(p, /Verzin niets/);
});

test("a long chat sends only its last part", () => {
  const p = summaryPrompt([{ cls: "me", text: "x".repeat(50000) }]);
  assert.ok(p.length < 26000);
});

test("a written summary survives the automatic compaction untouched", () => {
  const written = summaryLog("Richting: bakje 40 mm.\nOpen: wanddikte.");
  const long = [...written, ...Array.from({ length: 80 }, (_, i) => ({ cls: i % 2 ? "ai" : "me", text: "m" + i }))];
  const out = compactLog(long);
  assert.ok(out[0].text.includes("Eerder in dit gesprek"));
  assert.ok(out[0].text.includes("m0") || out.length <= 61);
});
