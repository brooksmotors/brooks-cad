// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { cleanDesignUrl, pickExport } from "./export-pickup.mjs";

const now = 1_000_000_000_000;
test("only a claude.ai artifact link is kept", () => {
  assert.equal(cleanDesignUrl(" https://claude.ai/artifact/Drx273UqY8KPxegmmazrQ5?x=1 "), "https://claude.ai/artifact/Drx273UqY8KPxegmmazrQ5");
  assert.equal(cleanDesignUrl("http://claude.ai/artifact/a"), "");
  assert.equal(cleanDesignUrl("https://evil.example/artifact/a"), "");
  assert.equal(cleanDesignUrl("https://claude.ai/chat/a"), "");
  assert.equal(cleanDesignUrl(42), "");
});
test("newest fresh .3mf the project does not hold yet", () => {
  const f = [
    { name: "oud.3mf", mtimeMs: now - 10 * 3600e3 },
    { name: "a.3mf", mtimeMs: now - 3600e3 },
    { name: "b.3MF", mtimeMs: now - 60e3 },
    { name: "c.stl", mtimeMs: now - 1000 },
  ];
  assert.equal(pickExport(f, [], now)?.name, "b.3MF");
  assert.equal(pickExport(f, ["b.3MF"], now)?.name, "a.3mf");
  assert.equal(pickExport(f, ["b.3MF", "a.3mf"], now), null);
});
