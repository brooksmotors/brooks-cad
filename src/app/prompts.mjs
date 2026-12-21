// @ts-check
// The questions the buttons put in Kees' input. Pure text, tested: they carry the locks of the app
// (Brooks presses Print himself, no invented numbers, a named source, ordering needs Brooks' yes).
import { join } from "node:path";

export const LOCKS = [
  "Verzin geen maten, temperaturen of tijden: alleen uit het model, een meting van Brooks of een genoemde bron (noem de bron). Weet je het niet: zeg dat en vraag.",
  "Raak originelen nooit aan: werk op een kopie.",
].join(" ");

const PREPARE = "~/projecten/bambu-tests/prepare_print.py";
const PYTHON = "~/projecten/brooks-cad/filament-labels/.venv/bin/python";

/** @typedef {{ n: number, files: { f3d: string[], threemf: string[], photo: string[], settings?: string[] } }} Ver */

/** The file a print is prepared from: the sliced/exported .3mf first, else the Fusion source. */
export function printFile(/** @type {string} */ project, /** @type {Ver | undefined} */ v) {
  if (!v) return null;
  const name = v.files.threemf[0] ?? v.files.f3d[0];
  return name ? join(project, ".brooks-cad", `v${v.n}`, name) : null;
}

/** prepare_print.py only reads .stl and .3mf: a Fusion file has to be exported first. */
export const needsExport = (/** @type {string | null} */ file) => !!file && /\.(f3d|f3z)$/i.test(file);

/** The one command of a test print. Fixed, so it always passes the app's own rules (safe-shell.mjs) without a question. */
export const proefCommand = (/** @type {string} */ file) => `${PYTHON} ${PREPARE} "${file}" --proef`;

/**
 * "Zet klaar om te printen": the existing Bambu route. Slices and opens in Bambu Studio; Brooks presses Print.
 * @param {{ name: string, project: string, version?: Ver, mode: "proef" | "echt", material?: string, eisen?: string[] }} o
 */
export function printPrompt({ name, project, version, mode, material, eisen }) {
  const file = printFile(project, version);
  const what = mode === "proef" ? "een PROEFPRINT in PLA (zwart)" : `de ECHTE print in ${material || "het gekozen materiaal"}`;
  const flag = mode === "proef" ? "--proef" : `--echt ${material || "<materiaal of AMS-slot>"}`;
  return [
    `Zet ${name}${version ? ` v${version.n}` : ""} klaar voor ${what}.`,
    file && !needsExport(file)
      ? `Bestand: ${file}`
      : file
        ? `Er staat alleen een Fusion-bestand bij deze versie: ${file}. Exporteer eerst een .3mf (of .stl) uit een KOPIE daarvan in Fusion en gebruik dat voor de volgende stap.`
        : "Er staat nog geen .3mf of .f3d bij deze versie: vraag mij welk bestand je moet gebruiken of exporteer het uit Fusion op een kopie.",
    eisen?.length ? `Gekozen in de app:\n${eisen.join("\n")}` : "",
    ...(version?.files.settings?.includes("slice-eisen.json")
      ? [`Eisen van Brooks voor deze versie: ${join(project, ".brooks-cad", `v${version.n}`, "slice-eisen.json")}. ${mode === "proef" ? "Die zijn voor de echte print. Wijkt de proef daarvan af, noem dat achteraf in 1 regel." : `Lees dat bestand en neem materiaal, profielen, wanden en vulling daaruit over (geen eigen waarden ernaast); staat er iets met "let" of "NIET IN HUIS", meld dat eerst.`}`]
      : []),
    mode === "proef" && file && !needsExport(file)
      ? `Draai precies dit commando, los, zonder kopie, filter, pipe of extra opties (het script leest het bestand alleen en schrijft het resultaat in ~/projecten/bambu-tests/ready/):\n${proefCommand(file)}\nZegt het script dat het de printer niet kan lezen: draai hetzelfde met --offline erachter. Staat het resultaat daarna nog niet open: open -a BambuStudio <het nieuwe bestand>. Noem nooit printer-IP, code of serienummer uit de uitvoer.`
      : `Gebruik de bestaande route (neemt alleen .stl of .3mf): ${PYTHON} ${PREPARE} <bestand> ${flag} (voeg --type en --use toe als dat past; --offline alleen als de printer uit staat).`,
    mode === "proef"
      ? "Dit is een pasproef: stel geen vragen vooraf, ook niet over mooi vlak, kleur of maattekening. Ik druk op de knop, dus dit bestand mag zo geslicet worden. Neem de standaard proefinstellingen van het script, verander niets aan het model en ga door tot het bestand open staat in Bambu Studio. Alleen als dat echt niet lukt: zeg in 1 zin wat er mis is en wat ik moet doen. Andere opmerkingen achteraf, hooguit 2."
      : "Kies alle slice-instellingen zelf (laag, wanden, infill, snelheid, support, brim, nozzle links/rechts, AMS-slot). Vraag mij alleen welk vlak mooi moet zijn en de kleurvolgorde.",
    mode === "echt"
      ? "Filament eerst drogen: vraag of de spoel gedroogd is. Droogtijd en -temperatuur alleen uit de datasheet van de filamentmaker, met bron; anders vraag je het mij."
      : "",
    "Open het geslicete bestand in Bambu Studio. Start NOOIT zelf een print: ik druk zelf op Print. Zeg daarna in 3 regels wat je gekozen hebt.",
    LOCKS,
  ].filter(Boolean).join("\n");
}

/**
 * Afwerking, filament, kleur, afbakken: one question each, with the source rules inside.
 * @param {"leder" | "afbakken" | "filament" | "kleur" | "geschikt" | "maat"} kind
 * @param {{ name: string, material?: string, photo?: string, leather?: Record<string, string>, file?: string | null }} ctx
 */
export function finishPrompt(kind, { name, material, photo, leather, file }) {
  const mat = material ? ` (${material})` : "";
  switch (kind) {
    case "leder":
      return [
        `Lederlook voor ${name}${mat}. Twee routes, leg ze kort uit en vraag welke ik wil:`,
        leather
          ? `1) Fuzzy skin als startpunt (bron: brooks-cad print-quality/finishes.json "leather", spiegel van de filament-guide in de Brooks-app): ${Object.entries(leather).map(([k, v]) => `${k}=${v}`).join(", ")}. Een kale CAD-.3mf heeft geen instellingen: maak eerst met prepare_print.py (--proef) een geslicete KOPIE, zet de keys daarin met ~/projecten/bambu-tests/edit3mf.py, slice opnieuw met de CLI (de Bambu Studio GUI negeert gewijzigde project_settings) en open het resultaat in Bambu Studio. Gebruik apply_finish.py niet: dat vraagt een bestand met instellingen. Dat is een startpunt uit een gids, niet door ons bewezen: eerst een proefplaatje.`
          : "1) Fuzzy skin als startpunt uit print-quality/finishes.json (\"leather\"): dat bestand is hier niet beschikbaar, vraag mij of gebruik de filament-guide in de Brooks-app (bron noemen). Dit is niet door ons bewezen: eerst een proefplaatje.",
        "2) Lederstructuur uit een foto: foto recht van boven met liniaal, daarna in Fusion Mesh > Extrude Texture (bron: Autodesk-blog over Extrude Texture), eerst een PLA-proefstrook. Diepte en nerfgrootte zijn schattingen tot we een proef hebben.",
        photo ? `Foto: ${photo}` : "Er is nog geen foto: vraag mij om een foto met liniaal.",
        LOCKS,
      ].join("\n");
    case "maat":
      return [
        `Maak een maattekening 1:1 van ${name} om op papier te printen (A4 liggend, print op 100%, "Werkelijke grootte").`,
        file ? `Model: ${file} (lees het, wijzig het niet).` : "Er is nog geen .3mf of .stl: zeg dat en vraag mij het bestand te exporteren.",
        "Teken de omtrek van het onderdeel van boven (en van opzij als dat helpt) op schaal 1:1 in mm, met de buitenmaten uit het model erbij. Past het niet op één A4: zeg dat en deel het over meerdere bladen met overlap en kruisjes. Zet een liniaal van 100 mm op het blad, zodat ik na het printen kan controleren of de schaal klopt.",
        "Bouw het met scripts/maattekening_hoek.py als voorbeeld van de stijl (svg + pdf, A4 liggend), op een KOPIE in de versiemap, naam <project>-maattekening.pdf. Open de pdf in Voorvertoning. Print zelf niets: ik druk op Print.",
        LOCKS,
      ].join("\n");
    case "afbakken":
      return [
        `Afbakken (annealing) van ${name}${mat}. Ik heb een oven.`,
        "Geef: temperatuur, tijd, of de print van de plaat af moet, en hoe hij afkoelt. Alleen uit de datasheet of techniekpagina van de filamentmaker van dit materiaal, met bron. Staat het er niet: zeg dat en geef geen getallen.",
        "Zeg ook of afbakken de maat verandert (krimp) en of ik daarna opnieuw moet nameten.",
        LOCKS,
      ].join("\n");
    case "filament":
      return [
        `Welk filament moet ik gebruiken voor ${name}? Vraag mij eerst de toepassing (warm, buiten, chemie, flex, sterk) als je die niet weet.`,
        "Gebruik de gids in brooks-motors-app (src/lib/filament-guide.ts, scoreMaterials) en lees welke spoelen nu in de AMS zitten (alleen lezen).",
        "Zeg welk materiaal past, of ik het al heb, en wat ik zou moeten bijbestellen. Bestel nooit zelf: ik beslis.",
        LOCKS,
      ].join("\n");
    case "kleur":
      return [
        `Lees de kleur uit deze foto en match hem met mijn spoelen (AMS en filament-labels/spools): ${photo ?? "(kies eerst een foto)"}`,
        "Zeg de dichtstbijzijnde spoel, hoe zeker je bent en of ik een andere kleur moet bestellen. Alleen lezen, niets bestellen.",
        LOCKS,
      ].join("\n");
    default:
      return `Is ${name}${mat} geschikt voor: `;
  }
}

/** Next version: notes + feedback + photos of the last one, plus what changed on the drawing. */
export function improvePrompt(/** @type {string} */ base, /** @type {string} */ drawingChanges) {
  return drawingChanges ? `${base}\n\n${drawingChanges}` : base;
}

/**
 * Export the Fusion copy to .3mf next to it. The Fusion API call is named but not proven live yet: Kees says so if it fails.
 * @param {{ name: string, project: string, version: Ver }} o
 */
export function exportPrompt({ name, project, version }) {
  const f3d = version.files.f3d[0];
  const dir = join(project, ".brooks-cad", `v${version.n}`);
  return [
    `Exporteer ${name} v${version.n} naar .3mf.`,
    f3d ? `Open de KOPIE ${join(dir, f3d)} in Fusion (nooit het origineel) en exporteer met fusion_mcp_execute (Fusion API: exportManager.createC3MFExportOptions op de root component, dan exportManager.execute) naar ${join(dir, f3d.replace(/\.[^.]+$/, ""))}.3mf.` : "Er is nog geen Fusion-bestand bij deze versie: vraag mij welk bestand je moet openen.",
    "Controleer daarna dat het .3mf bestaat, groter is dan 0 bytes en een zip is met 3D/3dmodel.model. Is Fusion of de Fusion MCP niet bereikbaar, of werkt de API-aanroep niet: zeg dat gewoon en forceer niets; vraag mij dan het bestand zelf te exporteren.",
    "Zeg daarna in 2 regels wat je deed.",
    LOCKS,
  ].join("\n");
}
