// @ts-check
/** Pulls the JSON object out of a model answer (it may sit in a ```json fence or have words around it). */
export function parseStatus(/** @type {string} */ text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    const o = JSON.parse(raw ?? "");
    return o && typeof o === "object" ? o : null;
  } catch { return null; }
}

export const STATUS_PROMPT = `Lees ALLEEN (geen wijzigingen) via de Bambu-koppeling de status van de H2D en de AMS-units. Antwoord uitsluitend met JSON:
{"state":"...","nozzle":getal|null,"bed":getal|null,"job":{"name":"..."|null,"percent":getal|null,"remaining_min":getal|null,"error":"..."|null},"units":[{"name":"AMS HT"|"AMS 2 Pro","slots":[{"slot":"A1","material":"...","color":"#rrggbb"|null,"remain":getal|null}]}]}
Reageert de printer niet (ook bij een time-out): "state":"onbereikbaar" en "error":null. Schrijf "error" in kort Nederlands. Onbekend = null. Verzin niets.`;
