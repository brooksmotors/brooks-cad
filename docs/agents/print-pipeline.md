# Print pipeline (design -> 3MF -> slice -> print)

Decided 2026-12-17 (thread "Van ontwerp naar print via Bambu Studio"):
- Slice, read AMS, status, print over LAN (MQTT 8883 / FTPS 990): MCP server `bambu-printer-mcp`
  (github.com/DMontgomery40/bambu-printer-mcp, GPL-2.0). Do not rebuild it. GPL: call it as a separate process,
  do not copy its code in here.
- Gap we build here: change settings inside a .3mf (`Metadata/project_settings.config`, `Metadata/model_settings.config`;
  rebuild the ZIP), then `open -a BambuStudio <copy>`.
- Rejected: heyixuan2/bambu-studio-ai (printer read-only, no 3MF editing).
- CLI reference: github.com/bambulab/BambuStudio/wiki/Command-Line-Usage.
- Tests on the Mac in `~/projecten/bambu-tests/`.

## Prints the app prepares itself (22 Dec)

Set it in the app, one press on "Zet in Bambu Studio", then only Print is left (Brooks 22 Dec). `src/app/prepare.mjs`, no Kees: `proef` (test print, PLA), `vast` (real print with the settings on the page; only a material is needed) and `bewaard` (the last real print again: same file, same choices, kept in `.brooks-cad/stage.json`). `vast` runs `src/app/print-vast.py`, which loads the shared `prepare_print.py` and replaces only what was chosen (walls, infill, layer, leather look, copies), also where a 3MF carries its own per part. It reads the sliced file back: a choice that is not in there = no file. Everything in `EISEN` (stage.mjs) must really change the print. Never starts a print.
Bambu Studio opens only from a press on one of these buttons, once, by the app (`--no-open` for the script). Testing on Brooks's Mac: start the app with `BROOKS_CAD_NO_STUDIO=1`, then it slices and checks and opens nothing.

**A fit per material (Brooks 22 Dec: "met die passing, dat je dat zelf maar lekker bepaalt").** Every material shrinks its own way, so a fit counts for one file in one material (`stage.json` `past`, `fileFor()` in stage.mjs). A material this file never fitted in: the button makes one piece in that material first (`pas`), "Ja, past" stores it. A new version has to be tried again; an older one that fitted is named, never swapped in quietly. More than one .3mf: the row "Bestand" chooses.
The app never scales a part. Bambu Studio already does, per filament: `filament_shrink` in the sliced file was 98.8% for our PolyLite ASA profile and 100% (= nothing) for PLA, PETG and PPS-GF20 (read 22 Dec from bambu-tests/ready). A clearance drawn in Claude comes on top of that; never add a shrink factor in the design too. Meaning of the value: wiki.bambulab.com/en/knowledge-sharing/3d-prints-shrinkage.
**ASA-CF08 (Polymaker Fiberon)**: prints only with the maker's own H2D profile (`materials.json` key `ASA-CF08` with `filament_profile`); without it the app says so and slices nothing. Never plain ASA instead: the file name has to end in `-ECHT-ASA-CF08`. Slot is not chosen (`--no-ams`), Polymaker advises caution with an AMS. Source: wiki.polymaker.com, page fiberon-tm-asa-cf08 (nozzle 260-280, bed 90-100, fan 0%).

**Manual with a filament (Brooks 22 Dec: "direct de manual eraan toevoegen wanneer dit moet gebeuren")**: `src/app/load-guide.mjs`, one list per material with its sources; `guideFor(name, side)`. Shown with the print button of a real print, after "Rol toevoegen" (only the loading steps) and as a warning when a loose-holder filament is put in an AMS slot. ASA-CF08 goes in the AMS HT as a drying box, out through the TPU outlet, straight into the inlet of its nozzle (Brooks, 22 Dec), and is dried before printing: Bambu does not dry while it prints through that outlet. Upper inlet = right nozzle, lower = left; the side comes from the sliced file (`.verbruik.json` `nozzle`), right until then. Only what a maker says; nothing known = nothing shown. ASA-CF08 against Bambu's page: hardened 0.4 (0.6 advised), brim on, 12 mm³/s (max 18) fit; differs: 100% infill (Bambu advises at most 50% against warping, kept for strength) and the chamber: Polymaker's profile leaves it off, the app sets 60 °C (`slicerKeys`), as Bambu's own H2D profile for ASA-CF does.

**Nozzle check (Brooks 22 Dec)**: the same read (`filament-in.py`) gives the nozzle and the AMS units per side. `nozzleProblem()` in `load-guide.mjs`: not 0.4 (we slice for that), stainless with a fibre filament, or high flow with ASA-CF08 = the button is off with the reason. Codes: H + flow + metal, HS01 = hardened, normal flow (Bambu Studio `DevNozzleSystem.cpp`). The side is right, where the slicer puts a single filament (`filament_map = 2` in our gcode). Our printer on 22 Dec: HS01 0.4 both sides, AMS 2 Pro on the right (upper inlet), AMS HT on the left (lower).

**Filament not in the AMS (Brooks 22 Dec)**: the project page reads the AMS itself (`filament-in.py`, read-only, through `prepare_print.py`'s own functions) when it opens, when the app gets focus again and on "Ik heb PLA geladen". Missing material = the button is off, with the reason and what to do. Not read (printer off) = nothing is blocked. ASA-CF08 and TPU do not go through the AMS and are never called missing.

**Drawing on paper (Brooks 22 Dec)**: a PDF in a version folder gives the project the button "Print op ware grootte"; no PDF, no button. The app sends it itself (`paper.mjs`: `lp`, A4, `print-scaling=none`, one side) to the Mac's default printer, never a label printer. Not through Preview: a print from there came out 2.5% too small, this one measured right. The app does not check that a PDF is drawn 1:1: whoever makes it does, with a 100 mm ruler on it. A test uses a stand-in `lp`, never a real one.
