# Printkwaliteit: regels voor mooier, gladder en sterker

Bron van het advies is de Brooks app (`brooks-motors-app` → `src/lib/filament-guide.ts`, pagina Tools → Filament guide).
Hier staat de korte versie voor wie een .3mf klaarzet. Namen en defaults komen uit BambuStudio
`src/libslic3r/PrintConfig.cpp`; wat Brooks' H2D niet kan, staat er ook bij.

## Wat werkt in Bambu Studio / H2D
| Doel | Methode | Let op |
|---|---|---|
| Gladde platte bovenkant | `ironing_type=top` (60 mm/s, 30 % flow = H2D-tip; Bambu-default 20 mm/s, 10 %) | Alleen vlak; op bolle tops weinig winst; kost tijd |
| Gladde bocht/koepel | Variable Layer Height (Adaptive + Smooth) + deel zo kantelen dat de boog in X/Y ligt + scarf seam | Niet met organic tree support |
| Echte non-planar bovenkant | Niet in Bambu Studio; alleen OrcaSlicer-plugin/PancakeSlicer, kop kan botsen (~10–20°) | Niet doen op de H2D zonder Brooks' ja |
| Boogbewegingen | `enable_arc_fitting` uit laten (default uit); H2-serie doet curve planning in firmware | |
| Textuur / lederlook | fuzzy skin: `fuzzy_skin=external`, `fuzzy_skin_noise_type=perlin`, thickness 0,12, point distance 0,3 | Alleen wanden, niet boven/onder; startpunt, eerst proefplaatje |
| Sterker | Wanden eerst (4–6), dan infill 15–30 %; gyroid = gelijk in alle richtingen maar trager; cubic = Bambu-default | Staand geprint = tot 50 % zwakker dan liggend |

## Ontwerp aanpassen (CAD)
- Wand = veelvoud van lijnbreedte (0,4 nozzle: 0,9 mm of 1,8 mm), nooit een tussenmaat.
- Onderrand chamfer 45° (0,5–1 mm), geen fillet; belaste binnenhoeken wél fillet.
- Overhang max 45°; liggende gaten als traan.
- Speling per kant: pers 0,05–0,1 · klem 0,1–0,2 · schuif 0,2–0,3 · draai 0,3–0,5 mm.
- Lederlook óók bovenop? Textuur in het model tekenen, fuzzy skin doet dat niet.

## Finish in een .3mf zetten
`python3 print-quality/apply_finish.py <kopie.3mf> leather` (of `stone`, `paint`, `glass`). Schrijft in een kopie, nooit in het origineel.
Daarna slicen via bambu-printer-mcp en het geslicete bestand openen (de GUI negeert een gewijzigde `project_settings.config`).
`finishes.json` spiegelt de app; wijzigt de app, wijzig dit mee.
