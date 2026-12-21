# Look = the web app's look, kit only; simple + poka-yoke; project page
(Moved here from the paste prompt, 19 Dec. Read before any screen work.)

LOOK = THE WEB APP'S LOOK, FROM THE KIT ONLY (Brooks 19 Dec). Why CAD looked like plain HTML: the kit was linked but the screens kept their own markup and style.css (.msg, .card, bare textarea/form/select rules), so nothing from the kit was used. Rule now: every visible piece is a kit class used as it is. Target screen = ai-rules `bouwblokken/plain/brooks-kit-starter.html` (shell + cards + select/field/notice/segmented + Kees chat with .bubble and .chat-bar); open it first, at 1280x800 and 390x844, and copy its markup. Allowed own CSS: layout glue only (grid/flex/gap/margin on your own wrapper ids/classes), marked as glue. Never restyle a kit class, never a bare `textarea/select/input/button/form` rule, never own look-alikes (.msg .card .me .them #ask). `scripts/check-kit-use.mjs` (in check-blocks, CI) fails when those grow; the baseline only goes down, the goal is 0 (`node scripts/check-kit-use.mjs --write` after a clean-up). Glue may size/position `.app-shell` and `.app-main`; label:value rows and full-width fields in a card are your own wrapper classes (e.g. `.kv`, `.wide`) with flex/width only. A chat-only view = one centred column, max 48rem, same bubbles and bar. Drop any old theme bridge (kit-bridge.css, force-light): the kit has its own light/dark and page grey. Missing piece = a block in the Brooks app first (blocks-out/<name>.css sends it back), never a local copy. Visible work ends with shots iPhone 390x844 + Mac placed next to the starter/web-app shot; "klaar" only when bubbles, typing bar, cards, selects and spacing look the same.

FIRST JOB, paste once as the first message of a fresh thread:
"Doel: alle Brooks CAD-schermen (Chat, Printer, Filament, Scan, Koppelen, Foto's, Algemene chat, Project) zien er hetzelfde uit als de webapp, alleen met kit-klassen. Klaar = `node scripts/check-kit-use.mjs` baseline 0 (of elke rest met own-variant + reden), `npm run check:ci` groen, shots iPhone + Mac naast de starter-pagina.
1) Voeg ai-rules toe en run `node ai-rules/bouwblokken/consumer/apply.mjs .` zodat kit, checks en starter-pagina nieuw zijn. 2) Open `bouwblokken/plain/brooks-kit-starter.html` en maak shots 1280x800 en 390x844: dat is het doel. 3) Maak een lijst per scherm van elk eigen stukje (src/app/renderer/index.html, renderer.js, project.js, style.css) en de kit-klasse die het wordt: berichten -> `.bubble.me|.them` (+ `.more` voor niet-laatste, `.chat-time`); invoerbalk -> `form.chat-bar` met `textarea.chat-bar-field` en `button.send-capsule`; vraag Ja/Nee -> `.notice` + `.btn`; kaarten -> `.panel > .panel-head + .panel-body`; keuzelijsten/velden -> `.field`; tabs -> `.segmented`; stappen -> `.steps-*`; lijsten -> `.list-row`; knoppen -> `.btn-*`. 4) Bouw om scherm voor scherm, met de elementen in JS ook (renderer.js maakt `msg`-klassen aan: die worden bubble-klassen). 5) Verwijder uit style.css alles wat een kit-klasse of kaal element herstylet; laat alleen layout-lijm (de pagina-raster met Kees rechts, onder 64rem eronder) staan. 6) Draai `npm run check:ci`, maak voor/na-shots (Mac + iPhone) naast de starter-shot, PR met 'Dit verandert: <lijst schermen>', merge zelf na groene CI (safe-merge). Ontbreekt er iets in de kit: schrijf het in blocks-out/ en meld het aan de coordinator; geen lokale kopie. Brooks hoeft niets te zeggen: dit is bestaand werk, geen nieuw uiterlijk."

NEW PROJECT, same recipe: run `node ai-rules/bouwblokken/consumer/new-app.sh`, copy `plain/brooks-kit-starter.html` as the first screen, then change only words, rows and data.

---
## MAC WINDOW = THE WEB APP'S WINDOW (19 Dec, kit from ai-rules #60)
The web app on a Mac is NOT the old 184 px sidebar. It is: a 64 px icon STRIP (signs, active place = soft blue disc `data-on`, deeper inside = grey disc `data-path`), a 56 px top row on the grey frame (36 px round glass buttons, bold title, actions at the right end; back/forward/search ONLY on pages that have them), and the page as an 18 px CARD. Use exactly these kit classes (plain twins in brooks-kit.css, starter in ai-rules `bouwblokken/plain/brooks-kit-starter.html`):
- Shell: `.app-shell[data-strip] > aside.gside.gside-strip > .strip-col > nav.strip-places > .strip-row[data-view] > .strip-sign + .strip-label`; `.app-toolbar > .toolbar-title + .toolbar-end > .glass-btn(.is-text)`; `main.app-main` = the card.
- Chat page: `.split > .split-list (.list-row = one chat, .is-open = the open one, only ONE) + .split-main (.thread-head + conversation)`. Never highlight two things.
- Other pages (Printer, Filament...): settings look: `.set-ground > .set-page > h2.group-label + .group > .set-row (.set-tile .set-title .set-sub .set-value)`; selects are `select.field`; every file field is `label.file-pick` (FilePick), never a bare file input.
- Own CSS may only place things (flex/grid/width), by id or own class; kit-use check enforces it.
Honest limit (reviewer 19 Dec, 3/10 and 2/10 on "same product"): what the web app has more of is CONTENT (search pill, filter chips, badges, avatars, third pane, tall composer with +/mic). Add those only if CAD has the data; do not fake them.

## TOP BAR, KEES, ICONS, DIALOGS (Brooks 19 Dec: "kees zie ik niet terug", "symbolen zijn andere stijl", "terugknop, zoekbak")
- Kees's lamp = `brooks-kees.js` (`brooksKees({size})`, `brooksKeesTalk(svg, () => level)`); opt in `"kees"` in `.brooks-blocks.json`. It sits INSIDE the top-bar search pill (green round `chat-bar-btn data-tone="guido"`, opens Kees in place: his side panel on a Mac, never a floating button), is the avatar of the general chat, and his lines move while he answers.
- Top bar order: round `.glass-btn.toolbar-nav` back button (own history stack, hold 450 ms = menu of earlier pages in `.menu-pop`), page title, `.search-pill` (kit twin) searching REAL app data (projects, prints, chats, filament, screens) in a `.menu-pop` with `.menu-head` groups, lamp inside. Reference: CAD `src/app/renderer/nav.js`.
- Icons: ONLY the drawn set (`brooksIcon('Name')`, stroke 1.75, list names under `icons.names`) and the lamp. No own svg, no typed glyph arrows/ticks/squares. CI `check-icons` (opt in `"iconsOnly": { "files": [...] }`) fails on any other icon source.
- Dialogs: never browser `confirm()`/`alert()`: `brooksConfirm({title,message,ok,danger})` (`"ui"` opt-in, `brooks-ui.js`). Loader `brooksProgress()`, copy `brooksCopy(text, btn)`.
- Kit twins now exist for every block on the app's Bouwblokken page unless marked app-only in `scripts/kit-twins.json`: `.empty-state .stepper .done-tick .info-dot .fold-row .chip .progress-view .alert .sheet .menu-pop`. Look there BEFORE drawing anything of your own.

## SIMPLE + POKA-YOKE (Brooks 19 Dec: "App moet gewoon best simpel zijn, poka yoke") - applies to every screen
- **Fewest controls.** Per screen: ONE primary button (the next step), the rest ghost or in a ... menu. If two buttons do the same, delete one. A control that is only sometimes useful is hidden until then.
- **Impossible to do wrong.** Invalid choices are hidden or disabled AND say why in one hint line (print buttons wait until a .3mf exists; "make next version" waits until there is a reaction; "undo step" is hidden until a step is done). Confirm only the destructive (wipe chat, trash, pack), naming WHAT (`De chat van <naam> wissen?`), red item in a ... menu.
- **Sensible defaults, no dead ends.** The right thing is already chosen (newest version, 3D first, newest .3mf in view). Every empty state says the one next action. One search field only (top bar; it filters the list in view). On an open project it searches that project first (files, chat), the rest of the app below (Brooks 21 Dec, same rule as the app's costing sheet).
- **One place per thing.** A project = one page: chat in the middle, files, 3D preview and steps in fixed places on the right (phone: same parts as sections of one segmented control). No second route to the same thing.
- **Check before "klaar":** count the buttons per screen, name the one primary, try the empty state and the wrong order. Reviewers grade from pictures only: also run the real Mac window.

## PROJECT PAGE + REAL-WINDOW LESSONS (19 Dec)
- Project page v2: `.split-list | .kees (chat) | #stage (inspector: Voorbeeld 3D/Tekening with `.canvas-controls` Passend/+/-, Bestanden newest first (5 then unfold), Stappen, print/finish only when a .3mf exists)`. Phone: `#sections` segmented switches the same parts. Glue lives in style.css by id.
- Measure computed values against the LIVE web app instead of trusting a picture reviewer (frame rgb(26,26,28), page card #000 in dark, bubbles 16px/pad 8 14). Reviewers who cannot open Apple's pages score 6/10 by habit: use them for ideas, fix real faults, test in the real Mac window (a camera bug, a squeezed chat at 800 px and a wrong-model click only showed there).
- Kees's answers are markdown (`**`, lists): render with DOM nodes, never innerHTML. Times are real file times ("Gisteren", weekday, date), never invented.

## PRINT APP (Brooks 21 Dec, replaces project page v2 and the Home order below where they differ)
- Designing and changing happens in Claude (3D Builds); this app only takes the design in and gets it printed. No drawing, measures or Fusion on the project page.
- Project page = four steps (Ontwerpen in Claude, Ophalen, Proefprint, Echte print), one sentence, ONE primary button for the step you are at (`stage.mjs` `currentStep`), the part big beside it. The rest sits in "Instellingen voor de print" and "Meer: bestanden en foto's". One page at every width, no sections.
- Menu = three words: Projecten, Chat, Printer. Projecten = the unfinished part you worked on last, big, with "Verder"; "Nieuw project"; the other parts as tiles with four step bars. No filament here.
- Printer = one sentence about the printer, "Lees de printer", then the AMS HT and the AMS 2 Pro side by side as on the printer (tap a slot = choose its spool). Spool numbers are folded away. A printer that is off keeps the last read spools, with their time.
- Chat = talking only; "Naar het project" goes to the part. Versies = name, versions with a note, pack or bin.
- Gone because double or outdated: Kees's lamp in the search field, the printer pill on the Printer page, renaming in the chat head, "Nieuwe versie" and "Kees maakt v2" (a version comes from Claude), "Nieuw project" in Chat, filament on Projecten.
- Run `npm run walk` for every visible change (docs/agents/walk-as-brooks.md).

### What this app keeps from the AI rules (21 Dec; ai-rules itself is being rewritten, so this list is only for this app)
| Rule or block | Here |
| --- | --- |
| Colours, sizes, icons, buttons, dark look | Keep, from the kit |
| Navigation rules: round back button, Cmd+[, popup closes before the page | Keep |
| One main button, one search field, one place per thing, confirm only what destroys | Keep, and the walk checks it |
| Short plain Dutch, no technical words, nothing invented | Keep, and the walk checks it |
| Originals untouched, never print, printer address never shown | Keep, hard locks |
| "Only kit blocks on a screen" | Not here: own layout is allowed (big serif headline, four steps, part beside the action) |
| Icon-only menu strip | Not here: a word under every icon |
| Page and side column in almost the same grey | Not here: the chat is white with a clear line |
| Phone rules (390 wide) | Not here: this app only runs on the Mac, smallest window 800 x 520 |
| Rules for customers, money, car data, website texts | Not here: this app has none of that |

## HOME (Brooks 20 Dec, built from the approved picture home-v3e)
- The app opens on Home (first place in the strip, first tab on a phone). Kees on the right is the GENERAL chat; a project starts from it and is one page (chat + 3D + files + steps). Home = Filament (the AMS as the real photos `img/ams-ht.png`, `ams-2-pro.png`: transparent PNG cut-outs of the Brooks-app photos; coloured spool per slot, height = remain %, HT sample display covered) + Printbibliotheek (tiles; picture = `brooksViewer.snapshot` of the latest .3mf, cached in localStorage per project+version+file; "Opnieuw printen" opens the project and puts the print prompt in Kees' input, Brooks sends it and presses Print himself).
- Tap a slot label under the AMS photo: menu with a spool list, a spool number field (Enter) and a label photo that Kees reads; the choice is stored per slot like on the Printer page. Starting a project is NOT on Home (Brooks 20 Dec): it is the "Nieuw project" row in Chat and the main chat with Kees.
- Printer pill in the top bar (every page): `printer-pill.js` `pillOf()` (tested) from the last printer status: `64% . nog 1u 12m`, Klaar, Fout (red, reason in the title), Niet bereikbaar. Every read is a Kees call, so: one read at startup (if older than 2 min), every 5 min only while a print runs, on a click. busy -> done/failed gives a macOS notification. Status JSON now has `job` (name, percent, remaining_min, error); unknown = null, never invented. shortcut: no free polling until the printer link is direct.
- Not in step 1: sets/parts (one project = one set with parts), "Print maattekening 1:1" button (scripts/maattekening_hoek.py exists), spool sticker icon, Fusion return link beyond the prompt.
