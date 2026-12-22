// @ts-check
// The short manual that comes with a filament, shown at the moment it is needed (Brooks 22 Dec): what is special about loading it and
// about printing with it. Only what a maker says, with the page it came from; a material that is not here has nothing special we know of.
// Plain data on purpose: the phone page for a new spool can use the same list.

/** when: "laden" = when the spool goes on the printer, "printen" = right before Print. {houder} etc. follow the nozzle the print uses.
 * tube = only when an AMS sits on that inlet; the page fills in which one when the printer told it.
 * @typedef {{ when: "laden" | "printen", text: string, tube?: string }} Step
 * @typedef {{ key: string, loose: boolean, side?: string, steps: Step[], notes: string[], sources: string[] }} Guide */

const BAMBU = "https://wiki.bambulab.com/nl/filament/asacf_pahtcf (text sent by Brooks, 22 Dec 2026; page of 8 Dec 2026)";
/** Upper inlet = right extruder, lower = left. */
const H2D = ["https://wiki.bambulab.com/en/h2/manual/h2d-first-print", "https://wiki.bambulab.com/en/h2/manual/unboxing-h2d", "https://wiki.bambulab.com/en/h2/manual/screen-operation", "https://wiki.bambulab.com/en/ams/manual/multi-model-ams-compatibility-guide (two AMS units and a loose spool: only with a 4-in-1 adapter)"];
const SIDE = { rechts: { houder: "bovenste", nozzle: "rechter" }, links: { houder: "onderste", nozzle: "linker" } };

/** @type {Guide[]} */
export const GUIDES = [
  {
    key: "ASA-CF08", loose: true,
    steps: [ // the order Brooks works in (22 Dec 2026): spool in the AMS HT as a drying box, out at the back, straight into the printer
      { when: "laden", text: "Haal de slang van de AMS uit de {houder} ingang achter op de printer. Dat is de ingang van de {nozzle} nozzle. Met een 4-in-1 adapter hoeft dat niet.", tube: "Haal de slang van de AMS uit de {houder} ingang achter op de printer. Dat is de ingang van de {nozzle} nozzle. Met een 4-in-1 adapter hoeft dat niet." },
      { when: "laden", text: "Leg de rol in de AMS HT. Steek een slang in de TPU-uitgang achter in het deksel en voer het filament daar doorheen, niet door de gewone invoer." },
      { when: "laden", text: "Steek het andere eind van die slang in de {houder} ingang. Geen scherpe bochten: dit filament breekt snel. Duw het er nog niet helemaal in." },
      { when: "laden", text: "Tik op het printerscherm bij Filaments op de losse spoel en kies ASA-CF van Polymaker. Staat die niet in de lijst, kies dan ASA." },
      { when: "laden", text: "Druk eerst op Load. De kop gaat naar de zijkant en maakt zich klaar. Duw het filament daarna pas helemaal door, dan zie je het laadscherm." }, // Brooks at the printer, 22 Dec 2026
      { when: "laden", text: "Droog de rol in de AMS HT: 80 °C, minstens 6 uur. Zet het draaien van de rol uit. Was de rol al langer open, neem dan 85 °C en 12 uur." }, // 80/6: Brooks; 85/12: Bambu
      { when: "printen", text: "Wacht tot het drogen klaar is. Drogen en printen tegelijk kan niet via deze uitgang." },
      { when: "printen", text: "Maak de bouwplaat schoon en doe er lijmstift op. Dat moet bij dit materiaal." },
      { when: "printen", text: "Kijk in Bambu Studio of alles in het witte deel van de plaat ligt, zo dicht mogelijk bij het midden. Dan hoeft de kop minder ver heen en weer." }, // Brooks, 22 Dec 2026
      { when: "printen", text: "Is Printplaat grijs? Druk dan eerst op Slice printbed. De instellingen staan al in het bestand. Kijk daarna of de tijd en het gewicht kloppen." },
      { when: "printen", text: "Druk op Printplaat en kies de losse spoel (Ext) van de {nozzle} nozzle. Meldt hij een ander filamenttype, ga dan door." },
      { when: "printen", text: "Deur en klep dicht, en lucht de ruimte: er komt schadelijke damp vrij." },
    ],
    notes: [
      "Alleen met een geharde nozzle. De gewone 0,4 van de H2D is gehard; een 0,4 high-flow wordt afgeraden.",
      "Draag handschoenen en een bril: het filament en de randen kunnen prikken.",
      "Boven 50% vulling of 6 wanden trekt hij eerder krom.",
    ],
    sources: [BAMBU, ...H2D, "https://wiki.bambulab.com/en/ams-ht/manual/intro-and-connection-guide (TPU outlet in the lid, the AMS HT as a drying box)", "https://wiki.bambulab.com/en/ams/manual/ams-2-pro-ams-ht-faq (no drying while printing through that outlet)", "https://forum.bambulab.com/t/printing-while-drying-with-ams-ht-for-cf-filaments/194342 (spool rotation off; a user, not Bambu)", "https://forum.bambulab.com/t/unable-to-print-fiberon-pet-gf15-on-h2d/261742 (no ASA-CF on the screen; seen by Brooks on ours, 22 Dec 2026)", "https://github.com/bambulab/BambuStudio/blob/master/src/slic3r/GUI/SelectMachine.cpp (another type on the external spool: a warning, not a stop)", "https://us.store.bambulab.com/products/h2d (hardened steel nozzle)", "https://wiki.polymaker.com/polymaker-products/polymaker-filaments/fiberon-tm/fiberon-tm-asa-cf08"],
  },
  {
    key: "PPS-GF20", loose: false,
    steps: [{ when: "laden", text: "Is de rol vochtig? Droog hem eerst: 100 °C, 10 uur." }],
    notes: ["Alleen met een geharde nozzle. De gewone 0,4 van de H2D is gehard.", "Hij breekt snel op de rol: geen scherpe bochten in de slang."],
    sources: ["https://wiki.polymaker.com/polymaker-products/polymaker-filaments/fiberon-tm/fiberon-tm-pps-gf20", "https://us.store.bambulab.com/products/h2d (hardened steel nozzle)"],
  },
];

/**
 * The manual for a material or a spool's name ("Polymaker Fiberon ASA-CF08 Desert Sand"), or null when we know nothing special.
 * Only on the exact material: what holds for ASA-CF08 is not told about plain ASA.
 * @param {string | null | undefined} name @param {string | null} [side] the nozzle of the sliced print
 * @returns {Guide | null}
 */
export function guideFor(name, side) {
  const words = String(name ?? "").toUpperCase().split(/[^A-Z0-9-]+/), g = GUIDES.find((x) => words.includes(x.key));
  if (!g) return null;
  const s = /** @type {Record<string, string>} */ (side === "links" ? SIDE.links : SIDE.rechts), fill = (/** @type {string} */ t) => t.replace(/\{(\w+)\}/g, (_, k) => s[k]);
  return { ...g, side: side === "links" ? "links" : "rechts", steps: g.steps.map((x) => ({ ...x, text: fill(x.text), ...(x.tube ? { tube: fill(x.tube) } : {}) })) };
}

/** @typedef {{ kant: string, type: string, maat: number }} Nozzle */
/** The size every print of ours is sliced for (prepare_print.py: nozzle_diameter 0.4, normal flow). */
const SLICED = 0.4;
/**
 * Why this material cannot be printed with the nozzle that is in the printer now, or null (Brooks 22 Dec: "je kan toch ook zelf checken wat voor nozzle erin zit").
 * The printer's code reads H + flow (S normal, H/E high flow) + metal (00 stainless, 01 hardened, 05 tungsten carbide): Bambu Studio, DevNozzleSystem.cpp.
 * A code we do not know, or no answer, blocks nothing.
 * @param {string} materiaal @param {Nozzle[] | undefined} nozzles @param {string} [side] @returns {string | null}
 */
export function nozzleProblem(materiaal, nozzles, side = "rechts") {
  const n = nozzles?.find((x) => x.kant === side), g = GUIDES.find((x) => x.key === materiaal), where = side === "links" ? "Links" : "Rechts";
  if (!n) return null;
  const size = (/** @type {number} */ x) => String(x).replace(".", ",");
  if (n.maat > 0 && Math.abs(n.maat - SLICED) > 0.01) return `${where} zit een nozzle van ${size(n.maat)} mm. Onze prints zijn gemaakt voor ${size(SLICED)} mm.`;
  const code = n.type.match(/^H([A-Z])(\d\d)/), soft = code ? code[2] === "00" : n.type === "stainless_steel";
  if (g && soft) return `${where} zit een nozzle van roestvrij staal. ${materiaal} slijt die weg: er moet een geharde in.`;
  if (g?.loose && code && /[HE]/.test(code[1])) return `${where} zit een high-flow nozzle. Die raadt Bambu af voor ${materiaal}: er moet een gewone geharde 0,4 in.`;
  return null;
}
