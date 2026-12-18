# brooks-cad: Brooks Motors CAD and 3D-print tools

Parts designed for the cars (Innocenti, Mini) to print: 3MF settings, Bambu Studio CLI, filament advice, printing on
the Bambu printer over LAN (via `bambu-printer-mcp`). How Claude works (loop, when Brooks decides, model choice) is in
ai-rules `GLOBAL_RULES.md`; habits in `.claude/skills/brooks-werkwijze`. Detail per area in `docs/agents/`. Rules are
defaults: deviate with a one-line reason in the PR. Only the locks are hard.

# Locks (irreversible or invisible until too late)

- **PR only**, never push to main, never force-push. Merge from a brooks-motors-app clone with
  `node scripts/safe-merge.mjs <PR> --repo brooksmotors/brooks-cad`, only after `check` ran green on a head with
  main in it; never right after opening. Hook `scripts/merge-gate.py` refuses a hand merge.
- **Originals are never touched**: STL/3MF/STEP/F3D from Downloads, iCloud or Fusion are read, then copied; all
  changes on the copy (`~/projecten/bambu-tests/` or `./work/`). Hook `scripts/guard-cad.py` refuses deleting them.
- **Never invent measurements, tolerances, temperatures or part numbers**: only from the model file, a caliper value
  Brooks gave, a datasheet or the Bambu/filament maker (named source). Missing = ask.
- **Printer IP, access code, serial**: never in the repo, a log or a PR; read from the Mac at run time. Ratchet
  `printer-secret` in `scripts/check-rules.mjs`.
- **Printing, ordering filament or parts, a new external service**: Brooks's yes first. Slicing and opening in
  Bambu Studio need no yes.
- **Device**: only Mac.home user brooksmotors (`/Users/brooksmotors/projecten`).

# Building

- `npm run check:ci` before pushing (same as CI; Actions minutes are a budget shared with the app). Fix a violation,
  never grow `scripts/rules-baseline.json`; lower it when you fix one. Never skip or disable a test.
- Reuse first: `bambu-printer-mcp` for slice/AMS/print; filament advice lives in brooks-motors-app
  (`src/lib/filament-guide.ts`, `filament-llm.ts`): import or move it, never a second copy.
- A screen for Brooks: blocks from ai-rules `bouwblokken/` and the `brooks-apple` skill; 1 picture first. New screens only from those blocks; a missing piece becomes a block in the Brooks app first (ai-rules syncs it), never a local copy.

# Index of docs/agents

print-pipeline (3MF, Bambu Studio CLI, printer over LAN)
