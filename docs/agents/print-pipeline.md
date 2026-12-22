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

`src/app/prepare.mjs`, no Kees: `proef` (test print, PLA), `vast` (real print with material, walls and infill chosen under "Instellingen voor de print") and `bewaard` (the last real print again: same file, same choices, kept in `.brooks-cad/stage.json`). `vast` runs `src/app/print-vast.py`, which loads the shared `prepare_print.py` and only replaces its walls and infill, also where a 3MF carries its own per part. The result counts only when the slice reports the same walls and infill. A choice left open = Kees chooses. Never starts a print.
