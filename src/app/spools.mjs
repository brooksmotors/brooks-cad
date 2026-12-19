// @ts-check
// Grams left per spool (the AMS has no RFID for most spools). Weighing wins: a typed weight replaces the number.
/** @typedef {{ grams: number, at: string }} Rec */

/** A typed weight: 0..10000 g, one decimal; anything else is refused. */
export function parseGrams(/** @type {unknown} */ v) {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? Math.round(n * 10) / 10 : null;
}

/** Take what a print used off the number; never below 0. null when there is no number yet or the use is not valid. */
export function deduct(/** @type {Rec | undefined} */ rec, /** @type {unknown} */ used, at = new Date().toISOString()) {
  const u = parseGrams(used);
  if (!rec || u == null) return null;
  return { grams: Math.max(0, Math.round((rec.grams - u) * 10) / 10), at };
}

/** The key a spool is stored under: sku, else name, else material. */
export const spoolKey = (/** @type {Record<string, any>} */ sp) => String(sp.sku ?? sp.name ?? sp.material ?? "").slice(0, 80);
