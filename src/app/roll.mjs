// @ts-check
// A new spool from its label photo: what Kees is asked, and what counts of his answer. Unreadable stays empty.

export const LABEL_PROMPT = (/** @type {string} */ file) => `Lees het filamentlabel op deze foto: ${file}
Antwoord met ALLEEN dit JSON-object, niets eromheen:
{"brand":"","material":"","colour":"","diameter":"","weight_g":null,"nozzle":"","bed":""}
Regels: neem alleen over wat leesbaar op het label staat, letterlijk. Onleesbaar of niet op het label = "" of null.
Nooit raden of uit eigen kennis aanvullen. brand = merk, material = soort (bijv. PETG), colour = kleurnaam, diameter = bijv. "1.75 mm",
weight_g = netto gewicht in gram als getal, nozzle en bed = de temperatuur zoals gedrukt.`;

const text = (/** @type {unknown} */ v, max = 60) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Kees's answer as fields; anything that is not there, or not a sensible value, is empty. @param {string} answer */
export function parseLabel(answer) {
  const m = String(answer).match(/\{[\s\S]*\}/);
  /** @type {any} */ let o = {};
  try { o = m ? JSON.parse(m[0]) : {}; } catch { o = {}; }
  const w = Number(o.weight_g);
  return {
    ok: !!m,
    brand: text(o.brand), material: text(o.material), colour: text(o.colour), diameter: text(o.diameter, 12),
    weightG: Number.isFinite(w) && w >= 50 && w <= 10000 ? Math.round(w) : null,
    nozzle: text(o.nozzle, 30), bed: text(o.bed, 30),
  };
}

/** The shop's kind of filament for a label's material, only on a clear match ("PPS-GF20" is pps-gf; "ASA-CF08" is none). @param {string} material @param {string[]} kinds */
export function kindOf(material, kinds) {
  const m = material.toLowerCase().replace(/\s+/g, "-").replace(/\d+$/, "").replace(/\+$/, "");
  return kinds.includes(m) ? m : "";
}
