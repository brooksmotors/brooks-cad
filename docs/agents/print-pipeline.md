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
