// @ts-check
// The connection with the Brooks app, where the one filament stock lives (Brooks 22 Dec): no second list on the Mac.
// Once: his browser asks "Connect Brooks CAD?"; the answer comes back to this Mac only (127.0.0.1) and is swapped with
// PKCE for a key. The caller stores the key encrypted (Keychain).
import http from "node:http";
import { createHash, randomBytes } from "node:crypto";

// BROOKS_APP_URL: only for tests against a local copy of the app.
export const APP = process.env.BROOKS_APP_URL || "https://app.turbotwins.nl";

/**
 * Open the browser, wait for his Allow, give the key.
 * @param {(url: string) => unknown} open @param {{ app?: string, fetch?: typeof fetch, waitMs?: number }} [o]
 * @returns {Promise<{ ok: true, key: string } | { ok: false, error: string }>}
 */
export function pair(open, o = {}) {
  const base = o.app ?? APP, get = o.fetch ?? fetch;
  const verifier = randomBytes(32).toString("base64url"), state = randomBytes(24).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return new Promise((resolve) => {
    let done = false;
    const server = http.createServer(async (req, res) => {
      const u = new URL(req.url ?? "/", "http://x");
      if (u.pathname !== "/cb" || u.searchParams.get("state") !== state) { res.statusCode = 404; return res.end(); }
      res.setHeader("content-type", "text/html; charset=utf-8");
      const code = u.searchParams.get("code");
      res.end(`<!doctype html><meta charset=utf-8><body style="font:17px -apple-system,sans-serif;padding:48px;text-align:center"><h2>${code ? "Gekoppeld." : "Niet gekoppeld."}</h2><p>Ga terug naar Brooks CAD.</p>`); // own-variant: a page in his browser, no kit there
      if (!code) return finish({ ok: false, error: "Je hebt niet op Allow gedrukt." });
      try {
        const r = await get(`${base}/api/cad/token`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, verifier }) });
        const j = /** @type {any} */ (await r.json().catch(() => ({})));
        finish(r.ok && typeof j.key === "string" ? { ok: true, key: j.key } : { ok: false, error: "De Brooks-app gaf geen sleutel. Probeer het nog een keer." });
      } catch { finish({ ok: false, error: "Geen verbinding met de Brooks-app." }); }
    });
    const timer = setTimeout(() => finish({ ok: false, error: "Koppelen duurde te lang. Probeer het nog een keer." }), o.waitMs ?? 5 * 60_000);
    const finish = (/** @type {any} */ r) => { if (done) return; done = true; clearTimeout(timer); server.close(); resolve(r); };
    server.listen(0, "127.0.0.1", () => {
      const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
      open(`${base}/oauth/cad?port=${port}&state=${state}&challenge=${challenge}`);
    });
  });
}

/**
 * One call to the stock. `unlinked`: the key is missing or ended, he connects again.
 * @param {string | null} key @param {object} [body] leave out to read
 * @param {{ app?: string, fetch?: typeof fetch }} [o]
 * @returns {Promise<any>}
 */
export async function stock(key, body, o = {}) {
  if (!key) return { error: "Koppel eerst met de Brooks-app.", unlinked: true };
  try {
    const r = await (o.fetch ?? fetch)(`${o.app ?? APP}/api/cad/filament`, {
      method: body ? "POST" : "GET",
      headers: { authorization: `Bearer ${key}`, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const j = /** @type {any} */ (await r.json().catch(() => ({})));
    if (r.status === 401) return { error: "De koppeling is verlopen. Koppel opnieuw.", unlinked: true };
    return r.ok ? j : { error: j.error && j.error.length > 8 ? j.error : "De Brooks-app weigerde dit." };
  } catch { return { error: "Geen verbinding met de Brooks-app." }; }
}

/**
 * A product's name with the material first (Brooks 22 Dec: "het is ASA CF08. Dat moet gelijk duidelijk zijn"): maker,
 * diameter and roll weight go. A name with no material we recognise stays as it is.
 * @param {string} name
 */
export function materialFirst(name) {
  const m = name.match(/\b(?:PLA|PETG|ASA|ABS|PPS|PPA|PA\d*|PC|TPU\d*A?|HIPS|PVA|PET)(?:[- ]?r?(?:CF|GF)\d*)?\+?(?![\w-])/i);
  if (!m || /support/i.test(name)) return name; // a support roll is not the material it supports
  const rest = name.replace(m[0], "")
    .replace(/\b(polymaker|fiberon|panchroma|polylite|polyterra|polyflex|polymax|polysonic|esun|sienoc|bambu( lab)?)\b/gi, "")
    .replace(/\d+(?:[.,]\d+)?\s*(?:mm|kg|g)\b/gi, "")
    .replace(/[™®]/g, "").replace(/\s+/g, " ").replace(/^[\s·,-]+|[\s·,-]+$/g, "");
  return rest ? `${m[0]} · ${rest}` : m[0];
}

/** The app's stock in the shape the Printer page reads: a spool per roll, grams and slot per key. @param {any} s */
export function asSpools(s) {
  const list = [...(s?.spools ?? [])].sort((a, b) => b.number - a.number).map((/** @type {any} */ x) => ({ sku: `spool-${x.number}`, number: x.number, name: `Nr ${x.number} · ${materialFirst(x.name)}`, material: x.kind ?? "", color: x.color ?? undefined }));
  const grams = Object.fromEntries((s?.spools ?? []).filter((/** @type {any} */ x) => x.grams != null).map((/** @type {any} */ x) => [`spool-${x.number}`, { grams: x.grams }]));
  const slots = Object.fromEntries((s?.spools ?? []).filter((/** @type {any} */ x) => x.slot).map((/** @type {any} */ x) => [screenSlot(x.slot), `spool-${x.number}`]));
  return { spools: list, grams, slots };
}

/** CAD's slot names on screen (ht-1, pro-1..4) and the app's (HT-A, A1..A4). @param {string} app */
export const screenSlot = (app) => (app === "HT-A" ? "ht-1" : `pro-${app.slice(1)}`);
/** @param {string} screen */
export const appSlot = (screen) => (screen === "ht-1" ? "HT-A" : /^pro-[1-4]$/.test(screen) ? `A${screen.slice(4)}` : "");
/** @param {string} key */
export const spoolNumber = (key) => { const m = String(key ?? "").match(/^spool-(\d+)$/); return m ? Number(m[1]) : null; };
