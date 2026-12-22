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
