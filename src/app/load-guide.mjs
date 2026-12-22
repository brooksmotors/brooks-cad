// @ts-check
// The short manual that comes with a filament, shown at the moment it is needed (Brooks 22 Dec): what is special about loading it and
// about printing with it. Only what a maker says, with the page it came from; a material that is not here has nothing special we know of.
// Plain data on purpose: the phone page for a new spool can use the same list.

/** when: "laden" = when the spool goes on the printer, "printen" = right before Print. {houder} etc. follow the nozzle the print uses.
 * tube = only when an AMS sits on that inlet; the page fills in which one when the printer told it.
 * @typedef {{ when: "laden" | "printen", text: string, tube?: string }} Step
 * @typedef {{ key: string, loose: boolean, side?: string, steps: Step[], notes: string[], sources: string[] }} Guide */

const BAMBU = "https://wiki.bambulab.com/nl/filament/asacf_pahtcf (text sent by Brooks, 22 Dec 2026; page of 8 Dec 2026)";
/** Upper inlet = right extruder, lower = left; a short tube for the upper holder, a long one for the lower. */
const H2D = ["https://wiki.bambulab.com/en/h2/manual/h2d-first-print", "https://wiki.bambulab.com/en/h2/manual/unboxing-h2d", "https://wiki.bambulab.com/en/h2/manual/screen-operation", "https://wiki.bambulab.com/en/ams/manual/multi-model-ams-compatibility-guide (two AMS units and a loose spool: only with a 4-in-1 adapter)"];
const SIDE = { rechts: { houder: "bovenste", slang: "korte", nozzle: "rechter" }, links: { houder: "onderste", slang: "lange", nozzle: "linker" } };

/** @type {Guide[]} */
export const GUIDES = [
  {
    key: "ASA-CF08", loose: true,
    steps: [
      { when: "laden", text: "Was de rol al open? Droog hem eerst in de AMS HT: 85 °C, 12 uur." },
      { when: "laden", text: "Zit er een slang van een AMS in de {houder} ingang? Haal die er eerst uit. Met een 4-in-1 adapter hoeft dat niet.", tube: "Haal de slang van de AMS uit de {houder} ingang. Met een 4-in-1 adapter hoeft dat niet." },
      { when: "laden", text: "Hang hem op de {houder} spoelhouder achter op de printer, niet in de AMS. Die houder hoort bij de {nozzle} nozzle." },
      { when: "laden", text: "Steek de {slang} slang van die houder in de {houder} ingang. Duw het filament er nog niet helemaal in." },
      { when: "laden", text: "Tik op het printerscherm bij Filaments op de losse spoel en kies ASA-CF van Polymaker. Staat die niet in de lijst, kies dan ASA." },
      { when: "laden", text: "Druk eerst op Load. De kop gaat naar de zijkant en maakt zich klaar. Duw het filament daarna pas helemaal door, dan zie je het laadscherm." }, // Brooks at the printer, 22 Dec 2026
      { when: "printen", text: "Kies in Bambu Studio de losse spoel (Ext). Staat die op ASA, dan meldt hij een ander filamenttype: ga door." },
      { when: "printen", text: "Maak de bouwplaat schoon en doe er lijmstift op. Dat moet bij dit materiaal." },
      { when: "printen", text: "Deur en klep dicht, en lucht de ruimte: er komt schadelijke damp vrij." },
    ],
    notes: [
      "Alleen met een geharde nozzle. De gewone 0,4 van de H2D is gehard; een 0,4 high-flow wordt afgeraden.",
      "Draag handschoenen en een bril: het filament en de randen kunnen prikken.",
      "Boven 50% vulling of 6 wanden trekt hij eerder krom.",
    ],
    sources: [BAMBU, ...H2D, "https://forum.bambulab.com/t/unable-to-print-fiberon-pet-gf15-on-h2d/261742 (no ASA-CF on the screen; seen by Brooks on ours, 22 Dec 2026)", "https://github.com/bambulab/BambuStudio/blob/master/src/slic3r/GUI/SelectMachine.cpp (another type on the external spool: a warning, not a stop)", "https://us.store.bambulab.com/products/h2d (hardened steel nozzle)", "https://wiki.polymaker.com/polymaker-products/polymaker-filaments/fiberon-tm/fiberon-tm-asa-cf08"],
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
