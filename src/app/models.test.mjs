import test from "node:test";
import assert from "node:assert/strict";
import { pickModel, modelLabel } from "./models.mjs";

test("status uses the small model, design words use the strong one, the rest Sonnet", () => {
  assert.equal(pickModel("status"), "haiku");
  assert.equal(pickModel("chat", "Ontwerp een bakje voor de zekeringen"), "opus");
  assert.equal(pickModel("chat", "Pas de maten aan"), "opus");
  assert.equal(pickModel("chat", "Wat is een goede kleur voor het logo?"), "sonnet");
  assert.equal(pickModel("chat"), "sonnet");
});

test("labels are short", () => {
  assert.equal(modelLabel("claude-opus-5-5"), "Opus");
  assert.equal(modelLabel("claude-sonnet-5-5"), "Sonnet");
  assert.equal(modelLabel("claude-haiku-5-5"), "Haiku");
});
