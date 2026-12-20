// @ts-check
// "Chat samenvatten" (Brooks 2026-12-20): Kees writes a good summary of a long chat, the long chat is replaced by it to save room.
// The summary goes along with the next message (the old Claude session is dropped), so Kees still knows what was decided.

const CAP = 24000; // characters of chat sent to be summarised: the last part when it is longer

/** @param {{ cls: string, text: string }[]} log */
export function summaryPrompt(log) {
  const lines = log
    .filter((m) => m.cls === "me" || m.cls === "ai" || m.cls === "summary")
    .map((m) => `${m.cls === "me" ? "Brooks" : m.cls === "ai" ? "Kees" : "Eerder samengevat"}: ${m.text.replace(/\s+/g, " ").trim()}`);
  let text = lines.join("\n");
  if (text.length > CAP) text = "…" + text.slice(-CAP);
  return [
    "Vat dit gesprek over een 3D-print project samen, in het Nederlands, voor jezelf als geheugen voor het vervolg.",
    "Houd ALLES vast wat er toe doet: gekozen richting, afgesproken maten en waar ze vandaan komen (model, meting van Brooks, bron), gemaakte versies, wat is geprint en hoe het uitpakte, open vragen, wat Brooks nog wilde. Laat gepraat en herhaling weg. Verzin niets: staat het er niet, schrijf het niet op.",
    "Kort en zakelijk, maximaal ongeveer 2500 tekens, als korte alinea's of streepjes. Geen inleiding, alleen de samenvatting.",
    "",
    "GESPREK:",
    text,
  ].join("\n");
}

/** The summary as saved: one entry, no session (a new one starts with the summary in front). @param {string} text */
export const summaryLog = (text) => [{ cls: "summary", text: text.trim().slice(0, 3800) }];
