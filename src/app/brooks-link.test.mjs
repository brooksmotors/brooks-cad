// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { appSlot, asSpools, materialFirst, pair, spoolNumber, stock } from "./brooks-link.mjs";

test("pairing: the code comes back to this Mac and becomes a key", async () => {
  let asked = "";
  const fake = async (/** @type {any} */ url, /** @type {any} */ init) => { asked = `${url} ${init.body}`; return Response.json({ key: "k".repeat(43) }); };
  const r = await pair(async (url) => {
    const u = new URL(url);
    await fetch(`http://127.0.0.1:${u.searchParams.get("port")}/cb?state=wrong&code=no`);
    await fetch(`http://127.0.0.1:${u.searchParams.get("port")}/cb?state=${u.searchParams.get("state")}&code=abc`);
  }, { fetch: /** @type {any} */ (fake) });
  assert.deepEqual(r, { ok: true, key: "k".repeat(43) });
  assert.match(asked, /\/api\/cad\/token .*"code":"abc"/);
});

test("no key or an ended key asks to connect again; a down app says so", async () => {
  assert.equal((await stock(null)).unlinked, true);
  assert.equal((await stock("k", undefined, { fetch: /** @type {any} */ (async () => Response.json({ error: "key" }, { status: 401 })) })).unlinked, true);
  assert.match((await stock("k", undefined, { fetch: /** @type {any} */ (async () => { throw new Error("x"); }) })).error, /Geen verbinding/);
});

test("the app's spools, grams and slots in the shape of the Printer page", () => {
  const s = asSpools({ spools: [{ number: 3, name: "ASA Black", kind: "asa", grams: 640, slot: "A2" }, { number: 4, name: "PLA", kind: null, grams: null, slot: "HT-A" }] });
  assert.deepEqual(s.slots, { "pro-2": "spool-3", "ht-1": "spool-4" });
  assert.deepEqual(s.grams, { "spool-3": { grams: 640 } });
  assert.equal(appSlot("pro-4"), "A4");
  assert.equal(spoolNumber("spool-12"), 12);
  assert.equal(spoolNumber("FM02001"), null);
});

test("a spool's name starts with its material", () => {
  assert.equal(materialFirst("Polymaker Fiberon ASA-CF08 Desert Sand 1.75 mm 0.5 kg"), "ASA-CF08 · Desert Sand");
  assert.equal(materialFirst("Polymaker PolyLite ASA Black 1.75 mm 1 kg"), "ASA · Black");
  assert.equal(materialFirst("Fiberon PPS-GF20 Grey"), "PPS-GF20 · Grey");
  assert.equal(materialFirst("Polymaker Support for PLA/PETG"), "Polymaker Support for PLA/PETG");
  assert.equal(materialFirst("Onbekende rol"), "Onbekende rol");
});
