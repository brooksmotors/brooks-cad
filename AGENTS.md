# brooks-cad: Brooks Motors CAD and 3D-print tools

Parts designed for the cars (Innocenti, Mini) to print: 3MF settings, Bambu Studio CLI, filament advice, printing on
the Bambu printer over LAN (via `bambu-printer-mcp`). How Claude works (loop, when Brooks decides, model choice) is in
ai-rules `GLOBAL_RULES.md`; habits in `.claude/skills/brooks-werkwijze`. Detail per area in `docs/agents/`. Rules are
defaults: deviate with a one-line reason in the PR. Only the locks are hard.

**Entry for every AI tool** (Claude Code, OpenCode, Antigravity/Gemini, Codex): this file is the only source of rules; CLAUDE.md and GEMINI.md just point here. Every screen starts as a copy of `docs/bouwblokken/brooks-kit-starter.html` (the web app's look; open it at 1280x800 and 390x844 first). `npm run check:ci` is the real guard in every tool. Click every button and tile of a new screen once in the real app before "klaar" (green CI misses a dead button); load `brooks-apple` + `emil-apple-design` before UI work.

**Start here (Antigravity, OpenCode, any tool):** open this folder on the Mac, `git checkout -b <topic>` from fresh main, read the area's `docs/agents/*` file, build, `npm run check:ci`, push + draft PR, then ask Claude (via the coordinator) for the human review in the real window and the merge/install. Never merge, install or print yourself.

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
- **A screen for Brooks = only from the shared blocks (Brooks 18 Dec).** This app is Electron with plain HTML/CSS (`src/app/renderer/`), not React/Tailwind, so the kit's `.tsx` pieces are the *reference*, not importable. What is here, refreshed daily by `sync-bouwblokken`:
  - `src/app/renderer/brooks-measures.css`: ALL measures (radius, rows, hit 44, column, text, motion) as `var(--radius-card)`, `var(--spacing-hit)` ... Link it before `style.css`; never a loose number or hex in a screen.
  - `docs/bouwblokken/`: `design-system.md`, `apple-way.md`, `house-rules.md`, `definition-of-10.md`, `writing-style.md`, `ui-kit-readme.md` (list of pieces). Read before drawing.
  - Skills `.claude/skills/`: `brooks-apple` (wins) + `emil-*`, `brooks-style-judge`, `brooks-writing-editor` for texts.
  - Full piece code (`from-app/src/app/ui/*.tsx`): in brooksmotors/ai-rules `bouwblokken/` (add that repo to the session if needed). Rebuild a piece in plain CSS from its measures, same look.
  - Missing piece = a block in the Brooks app first (ai-rules syncs it back), never a local copy. 1 picture on the real screen first, Brooks says yes, then build.

# Same way of working as the Brooks app (Brooks 19 Dec)

- **Threads never talk to Brooks:** test, decide, merge (safe-merge) and check yourself; a real Brooks moment (new look, money, legal, outsider message, new external service, "niet live") goes to the coordinator, who bundles it. No "zeg ja/merge" asks in a thread.
- **Newest design first:** before any picture or build, search memory, project files and `git log` for the newest approved design of that screen and its blocks; reuse it. Never start from an old thread's handover.
- **Euro before the amount (Brooks 2026-12-19):** "€ 1.234,50", never "1.234,50 €". Use `src/app/renderer/brooks-format.js` (`brooksFormat.money()`); `scripts/check-format.mjs` (in check-blocks) lets the count only go down.
- **Photos and data** (CMS, invoices, photos): change only on an exact match; else leave and list.
- **Blocks over apps:** same basis = same basis. A screen on the kit shell (`.app-shell`, `.gside`, `.phone-top`, `.mac-bar`, `.hand-bar`; example in ai-rules `bouwblokken/plain/brooks-kit-shell-example.html`) follows every kit update. `scripts/check-shell.mjs` and `check-tokens.mjs` (in check-blocks) fail when own nav pieces or loose colour/size values grow. A deliberate own variant: mark the line `own-variant: <reason>`. The daily sync PR asks "meenemen of eigen variant?": default is meenemen.
- **Blocks go back too:** a new/better block made here = `blocks-out/<name>.css` (tokens only). On main it opens a PR in ai-rules, then an issue in the Brooks app for the React block; the app stays the source.
- **Simple + poka-yoke (Brooks 19 Dec):** one primary button per screen; invalid actions hidden or disabled with a one-line reason; confirm only destructive and name it; one search field; one place per thing. Detail in `docs/agents/look-and-kit.md`.
- **Navigation (Brooks 19 Dec, all apps):** the Apple HIG navigation rules in ai-rules `GLOBAL_RULES.md` + `docs/bouwblokken/navigation-rules.md` apply here: one round ‹ = one step back as you left it, hold = path, ⌘[ is Back, a popup closes before the page, every page has a ‹ at once. `scripts/check-nav.mjs` (in check-blocks) fails a Back button without ⌘[. shortcut: static check; a real back-walk once the app has a headless way in.
- **Human review taps every row of every list**, in every state (idle, Kees busy): a row that opens nothing = ROOD. Skill `mens-route` + `LESSONS.md` in ai-rules; a control is never switched off without a visible reason.
- **PR ends:** goal, proof, not checked. Visible work: screenshots iPhone 390x844 + Mac before "klaar".

# Index of docs/agents

antigravity (start, hands-off list, review like Brooks, interviewing Brooks: read first if you are not Claude) · print-pipeline (3MF, Bambu Studio CLI, printer over LAN) · digitize-outline (omtrek uit foto met papier + rolmaat) · look-and-kit (starter page, Mac window, top bar, icons, dialogs, project page, simple + poka-yoke: read before any screen)
