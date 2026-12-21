# Design system, consistency and shared pieces

## The idea behind all UI and UX: Apple's design principles (Brooks 2026-12-18)

Source: [HIG, Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles). Brooks: "dit is het idee
achter" our UI and UX. They are tools to weigh competing priorities, not rules with one right answer. Every block, rule and check below
comes from one of them; when two blocks disagree, go back here.
How to use them piece by piece: see "HIG patterns: a workbook" at the end of this file (PR 2056) and `docs/agents/hig/`.

- **Purpose**: create value, keep focused, find new ways to solve the problem.
- **Agency**: stay out of the way, let people explore (a guided flow is easy to skip), help them recover from mistakes (Undo).
- **Responsibility**: be transparent about what the product does and why; collect only what it needs and keep it safe.
- **Familiarity**: concepts people know, consistent looks and behaviour, clear feedback.
- **Flexibility**: design for everyone (accessibility from the start), preserve context across platforms, many input methods, each platform with intention.
- **Simplicity**: include just what is necessary (not minimalism), be concise, establish hierarchy.
- **Craft**: quality sets the tone, experiment and iterate, keep maintaining it.
- **Delight**: know the emotion, create defining moments, never mistake delight for decoration, consider the whole.

Moved word for word out of AGENTS.md on 2026-10-21 so it no longer loads on every turn. Read it before working in this area.

# Site-wide consistency

This app repeats the same UI patterns (back-links, headers, cards, empty states...) across many near-identical
sections — models, vehicles, projects, parts, shop, knowledge, etc. A fix applied to only the page the user
pointed at is usually an incomplete fix.

When asked to add, remove, or change a UI element or behavior:
1. Before calling it done, grep the whole codebase for the same pattern (component, class name, copy, prop)
   to find every place it appears — not just the one the user showed a screenshot of.
2. Apply the same change everywhere the pattern genuinely matches. Don't silently skip an instance because it
   looks slightly different — check whether the difference is meaningful (e.g. it's the *only* back-link on
   that page, not a redundant one) before leaving it alone.
3. If it's genuinely ambiguous whether a request is meant to be page-wide or single-page, say so and ask
   rather than guessing narrow.
4. The same search applies before creating a new file, not just before changing an existing one — check
   whether something close already exists under `src/` before adding a near-duplicate component or page.

## Reuse, never copy: the shared pieces (since 2026-10-14)

Renk: "toevoegen aan de manier van app bouwen, dat het goed genoteerd staat en dat we geen dingen dubbel
doen ... hergebruik van bepaalde stukjes code". Before writing any piece of UI or logic, look here first, and at `src/app/ui/` ("One design system" below). If
it is on this list, use it; if it almost fits, extend it (a prop, a variant) rather than writing a second
one; if you build something another screen could use, put it in a shared file and add its line here the
same day. A copy that drifts from its original is how the app grew three back links and two kinds of sheet.

### The style guide: the few looks every piece may have (Brooks 2026-12-04)

Brooks: "we kunnen in één keer alle knoppen in één keer veranderen naar één soort knop. Maar dat is ook weer niet de
bedoeling ... misschien kunnen we van die 45 knoppen ... naar 6 verschillende designen gaan." Approved picture, with
Apple's own piece beside each variant: `/mnt/project-files/stijlgids/` (iPhone + Mac, light + dark; source
`bron/index.html`). Built from the kit, never a look of a page's own; a place that must differ carries
`// own-ui: <why, Brooks date>`. `src/lib/style-guide.test.ts` fails on a button kind or text size that is not listed
here; `scripts/check-design-system.mjs` counts what is still loose (ratchet, only down).

| Piece | Variants | From the kit | Kept on purpose |
|---|---|---|---|
| Text button | A primary (the one blue step), B small primary in a row, C secondary grey, D tinted, F danger (red word; grey fill next). E quiet (hairline) goes: Cancel becomes plain blue text, the rest C | `btn(kind, small)` | Blueprint pill, white pills on a book card, Google sign-in, the work pill on a canvas |
| Round button | bar glass 44, popup dot 36 (black in light, white in dark; blue ✓), small 28 in a row (press 44) | `ROUND`, `RoundButton`, `CornerButton` | map button 48 clear glass, the dot on a book card |
| Picked | row (blue), chip, segment (white raised), photo tick, switch (only in a list row); picked = soft blue plate with blue ink (`--picked` / `--picked-ink`: columns, chips, strip); the iPhone bottom bar = grey pill `--bar-picked` (darker than the glass in dark mode) with blue sign and word, like Apple Music; on a path only the LAST pick is blue, earlier picks (parent column, strip place) are `finderRow("path")` / `--path` soft grey (Brooks 2026-12-17, Finder) | `PICKED_ROW`, `CHIP` (a row of them: `CHIP_ROW`, one line that scrolls sideways, 2026-12-18), `SEGMENTED`, `TILE_TICK`, `ToggleRow`, `CHOICE_TILE` (few choices: tile with a line, chosen = 2px blue edge), `AGREE_BOX` (agreeing: green `ROW_TICK(on,"agree")` + light green box), `ROW_TICK` (long lists: round blue tick left; Brooks 2026-12-17) | black "on" only in the work pill and toolbar (knoppenboek) |
| Search | one field: on top of a list (iPhone), in a picker (blue ring + Cancel), the Mac toolbar's field | `TuckedSearch`, `SearchField`, `SetPageSearch` | none |
| Back | one round ‹ | `CornerButton kind="back"`, `RoundLink`, the bars | none |
| Icon | one set, 16 beside text, 17 in a popup, 22 in the bar | `(app)/icons.tsx` (drawn by the navigation thread) | Kees: always his lamp (`DrawnKees`) in his green (`success-fill`), on his button, his chat and his Settings tile (Brooks 2026-12-04 "Nee groen toch") |
| Text | 28 title, 20 heading, 17 headline (comes with the text PR), 15 body, 13 small, 12 caption, 11 label | `text-large-title` ... `text-caption` | 18 reading, 16 a field on the iPhone, 40 Apps folder, 64 the shop's Mac title |
| Product photo tile | two options, the shop's choice still open (Brooks 2026-12-04: "onthoud de 2 methodes"): 1) white card with the photo inside; 2) backdrop tile: a photo on one even background (white, grey, black) fills the whole tile with that colour, the words go light or dark with it; no agreement falls back to 1 | `backdropOf(img)` in `ui/backdrop.ts` (4 corners, 3 must agree), `force-light` / `force-dark` (globals.css); live on `/wheels` (#1365) | picture: `/mnt/project-files/concentric-2026-12-03/velg-tegel-plaatje-vs-gebouwd.png` |
| Glass | regular glass on what floats, clear glass only over a photo, the fill on the page | `MATERIAL` | the dot on a book card |

Both product photo tile options also go into the website's (Framer) studio style guide pass; never publish Framer
without Brooks's yes.

Corners (concentric) and the navigation's page types come from their own threads and are added here as they land.

### Layers: one z-index scale (Brooks 2026-12-10)

The + menu of the Mac tabs opened behind the parts sheet. Layers come from one scale in `src/app/ui/tokens.css`:
`--z-chrome` 40, `--z-inspector` 50, `--z-sheet` 60, `--z-menu` 70 (a menu or popover out of a bar or a sheet),
`--z-dialog` 100, `--z-feedback` 110, `--z-feedback-panel` 120, `--z-busy` 200. Write `z-(--z-menu)` or
`z-index: var(--z-menu)`, never a number of its own. A menu that must rise above a sheet is drawn in `body`
(`createPortal`) at its button's spot: a parent with its own z-index (the sticky toolbar) would hold it under.

### One price field, ex or incl VAT (Brooks 2026-12-17)

A price we store ex VAT is typed through `ui/vat-price.tsx` (`useVatPrice` + `VatSwitch`, or `VatPriceInput`): Excl./Incl. switch,
rate by currency (EUR 21/9/0, GBP 20/0), the ex figure shows live, the form still posts the ex number. Used: client price
(`parts/[id]/price-form.tsx`), supplier offers (`sub-forms.tsx`). A new price input uses it, never its own VAT sum.

### The fixed pieces: read before building any screen (Brooks 2026-11-26)

Brooks: "Er is maar één design voor een terugknop. En één design voor een zoekbalk. Tenzij ik dat echt specifiek
zeg dat het anders moet." and, on how to keep it so: universal pieces, one update works everywhere. These five
are never drawn twice. A change to their look goes INTO the piece. A place that must differ needs Brooks's own
word, written on the line above as `// own-ui: <why, Brooks yyyy-mm-dd>` (CI prints every flag; a flag without
a reason fails).

| Piece | File | When |
|---|---|---|
| Back | `(app)/corner-button.tsx` `CornerButton kind="back"`; the phone's top bar (`mobile-top-bar.tsx`, via `SetPageHeader back`) and the Mac's ‹ › pill (`nav-history.tsx`) | every way one step back; never a `<button aria-label="Back">` or "‹ Back" text of a page's own |
| Search | phone `(app)/tucked-search.tsx` `TuckedSearch` (or `TuckedFilter`), Mac the toolbar's one field (`SetPageSearch` / `scope`), a field inside a popup `SearchField` | every list or picker that can be searched; never an `<input placeholder="Search...">` of its own |
| Search on a phone: two variants, by page (Brooks 2026-11-26: "afhankelijk van de pagina, 2 varianten") | a page that is a list (Cars, Contacts, Chat, Shop...): its `TuckedSearch` always stands on top of the list. Every other page (Today, a car, Workshop...): no field, pull the page down and the whole-app field comes (`(app)/pull-to-search.tsx`). Never both on one page, never a field in the top bar's row | deciding whether a new page shows a field |
| The keyboard (Brooks 2026-12-11: "op één en dezelfde manier boven het toetsenbord hangt en werkt") | `src/lib/keyboard.ts` (`keyboardNow`, `onKeyboard`, `useKeyboard`; one watcher, `KeyboardWatch` in the root layout) + "The keyboard" in `globals.css`. Every bar at a phone page's foot carries `data-kb`: `ride` (a bar of the page: stands 8px above the keyboard), `float` (a toast: above the riding bar), `hide` (tab bars, floating buttons, fades), `layer` (a full-screen list: ends at the keyboard), `sheet` (inside a popup, which fits itself above the keyboard), `mac` (Mac only). Room for the home indicator is `var(--home-bar)`, 0 while typing | every fixed or sticky bar at a foot; never `visualViewport.height` of a page's own (CI `own-keyboard`) |
| What waits on you (Brooks 2026-12-11, picture v2: "zoals Apple Notification Center") | `(app)/today-notice-cards.tsx` `TodayNotices`, fed by `(app)/today-notices.ts` `splitNotices` through `loadTodayCore` (`notices`): one white card per PERSON (visit, contract, proposal, sign-up, Blueprint, car question, desk), the same person once; the rest in one grey "N can wait" stack (`?wait=1` opens it). Only people count in "N people wait on you" | Today (phone and Mac column) and every Home that shows what waits; a new kind of wait gets `facts` on its `NowCard` / row, never a list of its own |
| Back keeps the place | `(app)/scroll-memory.ts` (+ `pinScroll`) and `useUrlChoice` | every list: Back and Cancel land on the same row |
| Open one by one | `ui/shelf-open.tsx` + `ui/book-card.tsx` | anything opened from a tile or row and looked at one by one |
| Place signs and Brooks's handwriting (Brooks 2026-12-03/04, thread "Ontwerp één navigatie") | sign: `(app)/icons.tsx` `PlaceIcon` (paths in `place-icon-paths.ts`, `filled` = picked); word: `ui/hand-label.tsx` `HandLabel` (+ `HandCount` for an unread count in his hand); the iPhone bar `(app)/hand-bar.tsx` | every place of the navigation (bar, Mac strip, islands, Apps); never a sign or a handwritten word drawn on a page of its own. A new word is added to `ui/hand-words.ts` only after a blind reading test |
| Mac strip and Focus pages (knoppenboek v6, 1b, Brooks 2026-12-04) | `(app)/place-strip.tsx` (strip, peek, card, Cmd-backslash dock; data `/api/nav-card`); `FOCUS_PAGES` in `(app)/nav-data.ts` | every staff page on the Mac; a page without bars is a Focus page named in `FOCUS_PAGES`, never one that hides them itself (CI `own-focus`) |
| Side panel / popup | `(app)/sheet-shell.tsx` (`side`), `zoom-card.tsx` | a page of rows or a form you change |
| How a thing opens (Brooks 2026-12-17, button behaviour 11: "zodra er een plaatje is, dat die dan zo groeit. En al is het gewoon een knopje, dat die dan vanaf onder komt") | a tile with a PHOTO: the photo grows on into what opens (`ShelfOpen` / `zoom-card.tsx`; iPhone and Mac, like App Store and Quick Look). A plain button or row: `sheet-shell.tsx` as is, iPhone sheet from below and back down, Mac card fades in the middle. Search: the field itself moves up, never a popup | every opener; never a popup of a plain button that grows out of it |
| Back closes a popup (Brooks 2026-12-17, navigation rule 4) | `usePopupStep` (`(app)/popup-step.ts`): built into `sheet-shell.tsx`, so every sheet has it | a full-screen popup outside the shell (Feedback); never a popstate listener of its own |
| A tall popup's title | `SHEET_TITLE` (`ui/sheet-title.ts`, 17 px semibold) | sheet-shell's head and /visit in the website's popup (`?embed=1`, Brooks 2026-12-09) |
| Rows | `(app)/form-rows.tsx`, `(app)/door-list.tsx` | forms and lists of doors |
| A popup's choices (Brooks 2026-12-10) | `ActionGroup` + `ActionRow` in `(app)/form-rows.tsx` | Put back, Not needed, Forget in a popup: rows of blue words on a phone (iOS Settings), on the Mac one card row with the status left and own-width push buttons right (System Settings, Software Update); never full-width pills |
| A signable paper at A4 (Brooks 2026-12-11, "kan wat je tekent op telefoon er niet ook gewoon als a4 al uitzien?") | the words and order: `lib/contract-sheet.ts` (page AND PDF draw it); the look: `s/[token]/a4-paper.tsx` (`A4Page`, `A4Cell`, `A4Card`, `A4Choices`, `A4Signatures`, CSS `.a4-*` in globals.css, the PDF's own sizes); zoom `ui/paper-zoom.tsx` `PaperZoom`; typing on a phone `s/[token]/fill-bar.tsx` `FillBar`; a declaration opened large `s/[token]/agree-sheet.tsx` `AgreeSheet`; the bar's "Vul in" through `SignSheet gate.fill` | every paper a customer fills and signs (contract now, the costing sheet next); never a second drawing of the same paper for the PDF |
| Feedback tab (Brooks 2026-12-09, as in HomeSwipe) | `(app)/feedback-tab.tsx` `FeedbackTab`, mounted once in `staff-chrome.tsx`; owner list `settings/feedback`; server `lib/dev-feedback.ts` (+ `-rules`, `-github`) | the one way staff report what is wrong on a screen; never a second feedback button. Staff only, hidden while a popup is open |

CI: `scripts/check-design-system.mjs` rules `own-search`, `own-back` and `own-focus` (ratchet in
`scripts/design-system-baseline.json`: the count may only shrink).

- **A car's top on our side** (Brooks 2026-12-04): `CarHero` in `(app)/car-hero.tsx`: her photo as it is (round corners, on the phone's car page up to the top edge under the bar via `onPhoto`), the "brooks-motors.com ↗" chip, the clock to start on her (`car-hero-clock.tsx`, `startClockOn`), name, plate and one grey line, the door tiles under it. Her car page and Today use it; the customer's own page keeps `CarPass`.
- **Kees listens** (Brooks 2026-12-04, thread "Laat Kees live meeschrijven bij praten", picture `mockups/kees-live-dictation.html`): every place you speak to Kees takes `useDictation()` from `app/dictation.ts` (the browser's own speech, live words, and `level`, the voice 0..1), shows him with `MicButton listening={level}` from `chat/ui/chat-kit.tsx` (or `ListeningKees` from `chat/ui/listening-kees.tsx` inside another round button): white, his own three lines always there (the lamp has them, Brooks 2026-12-04) and stretched by the voice, a sad mouth when quiet a while; the Send beside him turns green. The words come into the field as they are heard (`useFollowWords` from `app/textarea-grow.tsx` keeps the newest in view; `HeardWords` from `chat/ui/heard-words.tsx` draws the ones still being heard in grey over the chat bar's field). While he listens the chat bar has two rows, as in the Claude app's dictation (Brooks 2026-12-04, his screen recording): the words on the whole first row (up to seven lines, then it scrolls), and ✕, `VoiceWave` (`chat/ui/voice-wave.tsx`, the voice walking by: dots when quiet, strokes as tall as the voice), Kees and the green Send on the second (`.dictating-row` / `.dictating-field`). Users: chat composer (Write with Kees), Kees's own chat, the Blueprint answer, Gum's "Tell Kees". Never a red mic or a wave of a page's own.
- **Chat is one set of blocks** (Brooks 2026-12-18, "onze hele chat ... in vaste bouwblokken"): the bubble (`ChatBubble`), the typing bar (`ChatBar` + `BAR_FIELD` + `SendCapsule`, `NativeComposer` on them), Kees's door, the + menu, chips and tiles are `src/app/ui/chat-kit.tsx` (import from `@/app/ui/chat-kit`); the conversation list is `ChatListRow` (`chat/list-row.tsx`). Group "Chat" on /settings/design. The bubble is ONE (`ChatBubble`, looks `.bubble me|them` in globals.css; props `more`, `cont`, `assistant`, `voice`, `as`); a page never writes the class `bubble` itself (a note on a paper is `.paper-note`). CI `own-bubble` is 0 and `own-composer` ratchets the typing fields without `BAR_FIELD`: fold them, never grow the baseline.
- **Chat next to Apple's Messages kit** (Brooks 2026-12-18, Sketch "Messages" Chat components; his line: pick what helps us, not everything): the bubble with the tail on the last of a run, the voice bubble (play, wave, time), the time stamp, the sender name over a group's first line and the chat list's avatar, name, time and preview already match ours. Not taken on purpose: the blue unread dot (our row shows a count and the wait in blue, red after an hour, because we answer customers), and the centred avatar-over-name capsule in the toolbar (our header carries Open work order, Done, Archive). Revisit the capsule only for a phone-only chat header, with one picture first.
- **A bubble's tail** (Brooks 2026-12-04, "een armpje, dat je ziet dat die van rechts komt of van links komt"): `.bubble.me/.them` and `.chat-bubble` in globals.css draw Messages' tail at the writer's side on the last bubble of a run; a bubble with one of its own side under it carries `more` (no tail). A new thread view marks `more` the same way (`sameSideNext` in `chat/conversation-pane.tsx`).
- **A paper made of blocks** (Brooks 2026-12-10, "bouw het op in blokken dus. altijd modulair"): `PaperBlock` in `s/[token]/paper-block.tsx`: on a paper being made, a free block (photos, her story, what is included) has its name and Remove above it, and off it is one "+ name" row that puts it back; off, the buyer's paper and its PDF leave it out. Legal blocks (car, price, buyer, declarations, signatures) never wear it. Used by the selling contract's staff paper and, since 2026-12-11, the costing sheet's (`projects/[id]/paper`: her very paper from `s/[token]/client-sheet.tsx` with `staffPaper`, its free blocks in `s/[token]/sheet-paper-blocks.tsx`; mockups/offerte-blokken.html). Photos are picked in the one `PhotoPicker` (`(app)/paper-photo-picker.tsx`, `lib/contract-photos.ts`), his own blocks are `lib/paper-own-blocks.ts`, both with one "＋ Blok toevoegen" (`PaperAddBlock`). Never a page's own remove/add for a paper block.
- **A count, a step at a time** (2026-12-03): `CountStepper` in `src/app/ui/count-stepper.tsx` (− 4 +, Apple's stepper): a set's count and a part's quantity on an order list (`reorder/lists/set-card.tsx`) and a line of Kees's kit card. Never a page's own − / + pair.
- **What does not work together in an ignition set** (Brooks 2026-12-04, "de look van de ontstekingsapp hergebruiken"): `VerdictCard` in `(app)/tools/ignition/verdict-card.tsx` (one card, only its head red, each verdict with its mark, why, a fix with Swap and its source), fed by `checkSet` in `lib/ignition-check.ts`. Used by the ignition check and the car's Ignition card; a car's saved set and its history come only from `lib/ignition-set.ts` (`readCarIgnition`, `saveCarIgnition`, `suggestSet` for a first suggestion). The set's rows (label, icon, value, choices) and the one popup a row or a number in the drawing opens: `ignitionFields` + `ChoicePopup` in `(app)/tools/ignition/ignition-fields.tsx`. Never a second mismatch look or a second picker.
- **Where a number sits on her** (2026-11-21): `NumberSpotsPanel` in `app/number-spots-panel.tsx` (the manual's drawing, place and source from `lib/number-locations.ts`; `compact` keeps the drawings low). Used by the VIN page and New car.
- **A thing in 3D that she turns** (wheels 2026-11-19, tyres 2026-11-20): `WheelTurn` in `(app)/wheels/`: a
  wheel GLB standing in our own drawn tyre as a set (2026-11-21; the tyre picked in `SetRows`): the picture first, three.js loaded only then, a short turn of its own, drawn
  only while it moves, everything disposed on close. One of our tyres as three.js pieces anywhere (the 3D Mini, the
  tyre popup) is `tyreMesh` from `lib/tyre-mesh.ts`, never its own copy of the tread/sidewall code. The door to the
  3D Mini with the Mini picked under it: `OnTheMini` + `MiniPick` + `miniWith` from `(app)/wheels/wheel-list.tsx`.
- **Quick look of a thing in a list** (Brooks 2026-11-20, "quick preview als ik op het plaatje druk of lang
  ingedrukt hou"): `QuickLook` from `src/app/ui/quick-look.tsx`, Apple's context-menu preview / Quick Look: the
  photo large, name, number, price, one primary (Add) and Open; any tap beside the buttons, a swipe down or Esc
  closes it. Opened by a tap on the row's photo, a hold (`useHold` from `app/chat/hold-menu.tsx`) or a right-click;
  on the Mac `HoverPeek` (same file) already shows the photo large while the pointer rests on it, gone as it leaves.
  First user: the task's Parts (`task-drawer/drawer-parts.tsx`), where on the Mac the search's results also lie
  large over the task list (`ResultsOverList`) while you type in the column.
- **Type straight into a list** (Brooks 2026-11-20, "waarom kan ik niet gelijk typen?"): a list you add lines to
  ends in an always-open empty row, as in Reminders and Numbers; Enter adds and the cursor stays for the next. A
  ＋ in the card's head only puts the cursor there. Never an add field that only opens after a button.
- **Ask card and questions list** (Brooks 2026-11-20, "strak en chic", first on /join): `AskCard` and
  `QuestionList` from `src/app/ui/ask-card.tsx` (look in `ui/ask.module.css`). The ask card is the white rounded
  WhatsApp row (green round sign, bold title, grey line, ›, the whole row is the link); the questions list is plain
  `<details>` rows with a hairline between and the answer below. Use them wherever a page ends with a question for
  us (car pages, shop, archive, Blueprint): the page's own short title, then `QuestionList`, then `AskCard` right
  under it. Leave the card out when nobody is reachable (`reachableNow()`), never a dead one. A door to another place of ours
  uses the same card with its own sign: `badge` (e.g. the Brooks B on black) and `newTab` (the desk page `/hello`, 2026-11-25). A page with its own
  palette sets `--ask-card`, `--ask-ink`, `--ask-grey`, `--ask-accent`, `--ask-line`, `--ask-answer` (the /join
  close does); elsewhere they follow the app's tokens, dark mode included. Used on /join and /accessibility.
- **Pulling a sheet away** (Brooks 2026-11-21, Apple Music's player and playlist, read frame by frame):
  `useSheetPull`, `throwCloses`, `throwMs`, `THROW_EASE` from `src/app/ui/sheet-drag.ts`. A sheet follows the finger
  from anywhere on it once its list (and any box inside it) stands at the top, not only by its grabber; the shade
  fades as it goes. It closes when it would come to rest past a quarter (`sheetCloses`: Apple's own point, measured on the New Contact sheet, 2026-11-21) or thrown (`THROW_SPEED`); a throw leaves on `THROW_EASE`,
  which starts near the finger's speed (within 160-320 ms), a slow let-go on the plain slide, a cancelled touch springs back. The swipe
  back from the left edge follows the finger too (smaller, rounder, down with it), except on a card with a step
  back. Used by both sheets in `(app)/sheet-shell.tsx`; a new sheet or card that can be pulled away uses it, never
  its own thresholds. Springs for what rests in places (detents, pagers) stay `spring()` in `src/lib/gesture.ts`.
- **Which sheet** (Brooks 2026-11-21, "4 varianten"): `SheetShell cover` = full screen to look at (a document), the
  plain `SheetShell` = large to make or change, `half` = half the screen for a quick pick, `ZoomCard` = a page with ‹
  (no ✕ on a phone) and the tab bar in front; `ZoomCard side` opens in the Mac inspector on the right instead of the
  growing window (the phone is the same grown page; Service, Documents and Photos & story, Brooks 2026-11-25, `mockups/service-unfold.html`; a `DoorList` row's `zoom.side` does the same). Every inspector on a Mac grows out of the tile, row or button that was tapped and goes back into it (`lastTap` in `sheet-shell.tsx`, Brooks 2026-11-26; its own face rides along and fades into the panel, as a zoom card's does; opened by the address or with reduced motion it slides in from the right). A page whose tiles must keep their width says `data-page-min` (her car page: the Finder column steps aside sooner, the tiles never get narrow). Look or change = side panel, make something new or one quick question = popup in the middle, a phone = the same panel as a page with a back chevron. A popup opened over such a card (a counter's `?new=counter` / `?counter=<id>`, `vehicles/[id]/counter-sheets.tsx`) takes Escape first, so the card behind it stays open. All four live on `/settings/design`; rule and Apple twins in `apple-way.md` part 6.
  Opening a card into a page keeps the grow (`ui/photo-grow.tsx`, 420 ms `--ease-sheet`); the Books opener builds
  on the same pieces.
- **A selling contract as a row** (Brooks 2026-12-11, "waarom zie ik het koopcontract wat getekend is niet direct onder
  de auto of direct onder de klant?"): `(app)/contract-row.tsx` `ContractRow`, one row with the paper icon, "Selling
  contract", the status green once signed and the price after it (`money-internal`). In the car page's Buyer card until she
  is sold and paid, and under the car on the person's page. A new place that shows a contract uses it.
- **Shelf open: check it FIRST for anything that opens from a tile or a row of a list** (Brooks 2026-11-26: "die is echt
  goed, herken voortaan vanzelf dat je hem kunt gebruiken"): `ui/shelf-open.tsx` `ShelfOpen` + `ui/book-card.tsx` `BookCard`,
  with `shelfCoverAttr` on each cover and `useShelfUrl`/`useShelfOpen` for `?open=`. The tapped cover grows into a card, the
  things of the same shelf lie side by side (swipe, arrows), ✕ shrinks it back into the tile. Live for the customer shop's
  products, the manuals, the wheels. A new list of things she opens one by one (papers on a car, a Library row, a kit, a
  machine, an invoice) starts here; a different opener needs a reason written next to it. Side panel (`ZoomCard side`) is for a
  page of rows and forms you change, shelf open for a thing you look at and page through.
- **Full screen of a piece that stays mounted**: `FULL_SCREEN` from `src/app/ui/full-screen.ts` (the 3D Mini
  editor's Full screen, Brooks 2026-11-10): the same element takes it, so the car keeps running. Not for a popup.
- **Popup**: `(app)/sheet-shell.tsx` (the one sheet: as high as its content on a phone (measured; `large` = always to the clock's line), a small one with Close + its blue button at its foot (a two-answer popup: `action.alt` replaces Close with the second answer, "Skip | Do it" on a line of her costing sheet, Brooks 2026-12-03), a full one ✕ / ✓ on top (Brooks 2026-12-03), the grabber or the ✕ on a phone, never both (`sheet-top.ts`, Brooks 2026-12-05), half and whole; on the Mac it is the
  inspector on the right by default (`side={false}` for a picker, a question or something too wide, Brooks 2026-10-31) for looking and changing, the page beside it, width dragged 320-560 via
  `useColumnWidth`/`ColumnGrip` from `finder-column.tsx`; making something new stays the modal, Brooks 2026-10-21; a card that grows into a tool or story is
  **Swipe between the things of one shelf** (Brooks 2026-11-21, Apple Books): `ui/shelf-pager.tsx` `ShelfPager` (items, `index`
  + `onIndexChange` kept in the address, `render`, neighbours peek, ← → on a Mac, `data-no-pager` on a child with its own sideways drag,
  only the open item and its neighbours drawn). A document opened from a list, a wheel in the catalogue: never a pager of its own.
  **Books card: the base values, one place each** (Brooks 2026-11-26: "schrijf de basiswaarden op, zodat een aanpassing op één plek overal
  doorkomt"). Every card opened one by one (manuals, shop, wheels, papers, Mini designer) is `ShelfOpen` + `BookCard`; a page only fills
  its slots (`cover`, `title`, `panel`, `actions`, children) and never restyles these:

  | What | Value | Lives in |
  |---|---|---|
  | Card width on a Mac | 45rem, centred in the content area right of the sidebar | `sheet-shell.tsx` `zoomTarget` (bare), `sidebarEdge()` |
  | Behind the card | light frosted veil (blur 18px, softer at Brooks's ask 2026-11-26), sidebar stays sharp | `.zoom-scrim`, `--zoom-scrim-blur`, `--zoom-scrim-dim` (globals.css) |
  | Card colour | the cover's ink, else `tintFallback` (`kindTint`) | `lib/cover-tint.ts`, `--cover-tint`, `.book-top-wash` |
  | ✕ (close) | `CornerButton kind="close" tone="cover"`, `size-btn-round`, top left inside the card | `corner-button.tsx`, `ROUND.sheetOnCover`, `BARE_CLOSE` |
  | Share / ⋯ | iPhone: own dots; Mac: one pill | `ShelfOpen` `menu`, `ROUND.sheetPill`, `BARE_END` |
  | Their colour | Mac: bright tint of the card colour, dark glyph; iPhone: dark tinted glass, white glyph; scrolled past the top: regular glass (`--bar-btn`), visible on white | `.glass-on-cover`, `[data-shelf-paper]` (globals.css) |
  | Scrolling | ✕ and share stick at the card's top as glass buttons, always visible, on white too, content shows through under them (Apple Books, Brooks 2026-11-26); on a Mac the card keeps its round top and the content runs under it; on an iPhone the card is full screen and the two buttons slide up and out to a bar's corners (`--bar-top`, 0.75rem from the edge; `data-bare-corner`, globals.css) | `data-shelf-paper`, `data-shelf-scrolled` (shelf-open.tsx) |
  | Cover and panel (Mac) | 56px inset left and top; panel ends level with the cover's foot; two stacked buttons (white `btn("onCover")`, quiet `btn("onCoverQuiet")`) | `book-card.tsx` |
  | Arrows (Mac) | tall thin chevron, fixed 3rem outside the card (row 51rem; Brooks 2026-11-26 "ietsje verder naar rechts") and visible while scrolled too (on the popup's panel, outside the clipped scroller); hover on or near one shows both neighbours 24px from the card | `shelf-open.tsx` (`arrowHost` portal), `data-peek="both"` |
  | Opening | the cover grows into the card, 420 ms on `--ease-sheet` | `ZOOM_MS` (sheet-shell.tsx) |
  | Closing | ✕, Esc, Back, pull down (phone): the card shrinks into the tile of the item you ended on | `SheetShell` `zoomHome` |
  | Next / previous | swipe (phone), arrows and ← → (Mac); index in the address | `ShelfPager`, `useShelfOpen` |
  | "Does it fit?" / ask about this | "Send us a photo of your Mini, right from here. We check that it fits."; the tap opens WhatsApp with the item named and linked | `askAboutHref` (lib/whatsapp.ts), `StoreInfoCard` |
  | Card height | the shelf is as tall as the open card; a card never shrinks (`shrink-0`), so a section that opens is never cut | `ShelfPager fit`, `book-card.tsx` |

  **Books card, round 4** (2026-11-25): on a Mac a neighbour card is hidden (opacity 0) until the pointer or keyboard focus is on its
  arrow or the shelf moves (`data-peek`, rail `data-moving`, rules in globals.css), then sharp, 48 px beside the card; never a blur. Each
  card draws its own copy of the corner buttons (`data-card-corners`, inert) that shows only while the shelf moves, so they travel with the card;
  `CornerButton tone="cover"` (`.glass-on-cover`) is the dot over the tinted top. `BookCard panel={{ label, lines, actions }}` is the lighter
  box (what it is, the reading place, the buttons); without `panel` (wheels) the card is drawn as before.
  **Books card, round 6** (2026-11-26, measured on Apple's Mac card, scaled to our 45rem): on a Mac the tinted top has the same 56 px inset left, top and
  right (`md:px-14 md:pt-14`), the cover 150 px (portrait) or 160 px (square), the panel `rounded-xl` and its buttons stacked, white on top. The top is a soft
  gradient (`.book-top-wash`), its secondary lines a pale tint of the card colour (`.on-cover-soft`, `oklch(from var(--cover-tint) ...)` with `min(c, ...)` so grey
  stays grey, plain white veil without `@supports`). On a Mac only, the X and the pill are a bright tint of the card hue with a deep glyph
  (`.glass-on-cover` inside the desktop media query); the phone keeps the dark glass with a white glyph, and scrolled past the top both go back to regular glass.
  A bare zoom card on a Mac starts at the sidebar's right edge (`sidebarEdge()` in sheet-shell.tsx, 0 without a sidebar): the frosted scrim, the box, the X / pill,
  the arrows (`--zoom-edge`) and the click beside the card all use that content box, so the sidebar stays sharp and a neighbour is cut off at its edge.
  **A card with a cover photo that opens a PAGE** (Brooks, 2026-11-19): the photo grows into the page, the page fills in around it
  (`ui/photo-grow.tsx` `PhotoGrow id`, the browser's view transition, no script). One cover photo per thing: the SAME photo on the card and the
  page (a card showing another photo than its page breaks it), same order on both. The card's Link needs `prefetch` so the page is ready on the tap
  (else the loading screen comes first and there is nothing to grow into), and when the card's page lies under another `loading.tsx` than the card's own page (Garage to Showroom) also `onClick={startGrow}` (`ui/grow-flight.tsx`): a page opened for the first time shows its loading shape for one frame even when prefetched, and then nothing grows (seen live 2026-11-19); `useGrowHold` in `(app)/page-loading.tsx` holds that shape back for at most 0.2 s so the card grows straight into the page. Never land the card on the loading shape itself: nested loading files swap it and the browser drops the grow. The card itself grows too with `CardGrow id` on the card and on the page's root. One name per car's cover everywhere, `car-<id>` (card, Showroom deck, `CarHero growId` on her page), so a photo can grow on from page to page; never two `PhotoGrow` round one picture, and never the same id twice on one page (a car in the deck AND in its thumb strip: only the deck). For a HEAVY page (a car's page) nothing is loaded ahead (Brooks, 2026-11-19: "de eerste foto erin en een voorbeeldtekst, en dan pas echt erin, dat het niet te zwaar is"): the card calls `startLanding` and grows into a preview in the shell (`ui/grow-stage.tsx` `GrowStage`, once in the layout: same photo in the page's own boxes, her name, grey lines), the page loads under it and says `<GrowArrived />`. The preview sets the bar as the page will (in a passive effect, after the old page's clean-up), else the photo jumps by the bar's height when the page takes over. While a card grows, the page it leaves stays on screen under it and the tab bar stays on top (`markGrow` in `ui/grow-flight.tsx` puts `data-grow` on `<html>` for that one step; globals.css `grow-under`, `grow-tabs`): looked at live frame by frame on 2026-11-19 the old page went white at once, the card's two faces showed through each other and a page she came back to flashed white first. So also: the card's old face gives way in the first 0.12 s, and a page she comes BACK to appears at once, without the route fade (`(app)/route-fade.tsx`). Check every grow frame by frame on a recording (25 frames a second) before it goes to Brooks. Never give `PhotoGrow`/`CardGrow` an `update` class: a page that fills in while the card is still growing then starts a second transition, which cuts the grow off (seen live 2026-11-20: "The Mini's story" stopped growing). The tab bar gets its own layer on top of the growing card ONLY while `keepTabs` marks it (`data-grow-tabs`, set by `startLanding` and by `startGrow`), and never for a page with a bar of its own (`startGrow({ ownBar: true })`, the archive): that page swaps the bar one step after it opens, and a layer whose element goes makes the browser stop the whole grow after one frame (seen live 2026-11-20: this, not only the `update` class, kept "The Mini's story" from growing). The Garage's "In the showroom" card lands on a PREVIEW of the Showroom and only her photo travels (Brooks 2026-11-20: "eerst een pre-fill pagina waarbij je ziet wat waar komt, met dat lichtgrijs, en dan puur enkel de foto verplaatst, en dan rustig de rest inladen"; before, the card's black box and the photo grew apart and her text popped in at the end): `startLanding({ shape: "showroom" })`, the preview in `ui/grow-stage.tsx`. For the next heavy page: add a shape there, never a card that morphs into the whole page. What it took: a layer that exists only on the new page (the preview) is stacked ABOVE the layers that come from the old page, so the travelling photo needs `z-index` (`.grow` 1, what lies on the photo `grow-over` 2, bars 3) or the preview covers it; the photo on the card and in the preview has a name of its own, never the name the page under the preview uses; what lies on the photo (fade, grey lines) is the layer `grow-over` so it does not pop in; the top bar changes with the page (`grow-bar`), not before it; the preview's photo is decoded at once (`decoding="sync"`). "The Mini's story" opens the same way (shape "archive", 2026-11-20). What that added: the page left behind may stand scrolled and the browser only goes to the top when the real page is there, so the preview scrolls to the top itself (a layout effect) or the photo flies to the wrong place; the new page's picture is hidden while a preview comes on (`grow-under-stage`, a name of its own, never a rule on `html[data-grow]`: the mark goes mid-step and the rule's end brings the picture back and holds the step 0.4 s longer); the box the photo lands in is light grey on a light page, never black. The cards on /archives (Classic Mini, Range Rover) open the same way on the phone (2026-11-20; the Mac keeps the photo growing into the page loaded ahead). What that added: a card that shows the photo in another shape than the page (the whole cover against a cut band) gets `PhotoGrow fit`, else the two faces show through each other as a double picture; the large title under the bar is set a step after the preview comes on, so it waits (`html[data-grow] .mobile-large-title`) or it stands over the old page's own title; the preview's bar says `ownBar` when the page has a bar of its own, else the main tab bar comes back for a moment. A preview is a drawn copy of its page, so it goes stale when the page changes (Brooks 2026-11-20: "de pagina wordt aangepast, hoe zorgen we dan dat dit ook weer aangepast wordt?"): after every change to the top of a page a preview copies (the Showroom, an archive's home, a car's page), and in the weekly round, run `node scripts/live-check/preview-match.mjs`. It taps every such card on a phone and measures the preview's photo (`data-preview-photo`) and large title against the page's own (`data-landing-photo`); more than 1 px apart and it fails. A new preview: mark both photos and add its card to the script's list. After every change to the grow, check that EVERY card still grows, live, with the transition's length measured (about 0.5 s; 0.1 s means it was stopped). And check on LIVE data too: the demo pages are short, a long page shows other faults. Done: a Showroom car to her own page (phone); Garage "In the showroom" to the Showroom's
  opening photo (phone); /archives cards to the Classic Mini and Range Rover homes (cover = the home's own hero, `MINI_COVER` in
  lib/archive-list.ts); My cars (2026-11-20): her own car's card to her car's page (shape "own", the photo box of `CarScreen`, card photo = the page's file at 1024 px) and the "For sale at Brooks" strip to a car's page, both through `LandingLink` (`ui/landing-link.tsx`, a card on a server page that opens through a preview). Slow phone or reduce motion: a plain open, never a wait. Open: the page left behind goes blank while the card grows
  (two tries with root and exit animations did not hold it); the Garage's "The Mini's story" tile still shows another photo.
  `(app)/zoom-card.tsx` `ZoomCard`, SheetShell `zoom`, the App Store Today look; `wide` makes its Mac window at most
  1240 instead of 720 for a tool that needs the width, `onBack` gives it a step inside with ‹, the planning 2026-10-27); its round corner buttons
  ✕ ‹ ⋯ ✓ are `(app)/corner-button.tsx` (`CornerButton`), always the same 36px circle in a 44px button (Brooks
  2026-10-15: "altijd even groot en altijd gedeeld"; `src/lib/corner-buttons.test.ts` fails on a hand-made one), `(app)/sheet.tsx` (over
  an intercepted route), `(app)/bottom-sheet.tsx` and `(app)/new-popup.tsx` (thin wrappers), `(app)/peek-sheet.tsx`.
  **Books card, round 8** (2026-11-26, Brooks: "hoe gaan we deze pagina vullen?"): under the top the shop card fills with what the shop knows, each part only when it The card's colour (`lib/cover-tint.ts`, Brooks 2026-11-26: every manual its own colour): the cover's own ink or cloth, never the average with its paper; a cover with no colour of its own takes `tintFallback`, for a factory paper `kindTint(kind)` (handbook red, workshop manual blue, parts green, tuning brown, the rest aubergine), so no card is grey. Round 9 (2026-11-26, Brooks: "dat je hem in het 3D ziet"): a shop product linked to a wheel we drew (`Part.wheelKey`, `drawnWheelKey`) gets Apple's two stacked buttons, the white one and a quiet "Preview" (it replaces the quiet "Ask on WhatsApp", which stays under "Good to know"), that opens a first "Preview" section on the paper with the 3D wheel (`store/store-preview.tsx`, `WheelTurn`, `data-no-pager`; a 10 inch wheel can be shown "With tyre" in `previewTyre`'s tyre with "Shown with ..." under it, a 12 or 13 inch one always wears its own); no 3D model, no button. Round 10 (2026-11-26, Brooks: "is er nog een stukje info over de velg ... waar is de 3D-foto gemonteerd op een auto"): a product linked to ANY collection wheel gets "About this wheel" after "About this part" (`wheelFacts` in `lib/wheel-collection.ts`: maker, sizes, ET only when known, and "Its story in the archive" to the rims page chapter, open to a signed-out visitor; `ValueRow`/`NavRow`), and when the editors kept a photo of the default Mini on a 3D wheel (`wheelMiniStill`, same `what` as the Wheels page through `miniAtWheelDrawing` in `lib/mini-design.ts`) the Preview gets a third segment "On the Mini" with that photo; the shop never draws the 3D car.
  has content: Brooks' text ("About this part"), what a set holds, the page link, the shelf's row, "Also in the shop" (up to 8 of the other shelves, links to their
  page: another shelf's card cannot open from inside this one without a remount) and "Good to know" (the two `StoreInfoCard`s, `tight`). Under every cover
  tile sits `StorePill` (`store/store-card.tsx`), Apple Books' outlined capsule: the price, else `sizeLabel(name)` (`lib/store-shape.ts`: a wheel "5×10″" or a tyre
  "145/80 R10", read only from the name, else nothing).
- **Map page** (a map with its list over it): `(app)/map-frame.tsx` (`MapFrame`, `useDesktop`): Mac card over the
  map, phone `DragSheet`. Journey, Routes, Colours and the Shoot map use it. **Canvas page** (Bouwblokken > Pages, Brooks 2026-12-18): the Mac stage is `CanvasStage` (`.map-full`), the phone's `ScreenLayer` + `useScreenBars`; a drawing with its own panels (wiring, Library) is `DrawingStage`. Slots (Brooks 2026-12-18, plaatje v3: two corners, calm): 1 title + 2 `CanvasPanel` (`size` narrow 280 / regular 340 / wide 440; a sheet on a phone), 3 `CanvasControls` (top right: layers menu, locate; MapZoom +/- shows on a Mac only while the pointer is on the canvas, `.map-zoom`), 5 `CanvasInfo` (legend, time, scale = plain text with a paper edge, never a glass button). Three panels (list or steps | drawing | detail) = a left `CanvasPanel` plus a `right` one. Views of the same thing (Exploded | Torque) = `ViewSwitch` (`ui/view-switch.tsx`, replaces the page, no history step; the one round Back stays the only Back); the drawing page shows it only with `?car=` on the staff side, mapped by `lib/drawing-torque.ts`. Filter and search live in the panel; Kees opens in place from the bar lamp, not from a canvas button. Mini world and Hunt use it on the Mac (`hunt-frame.tsx`). Never a page's own stage, top/foot measure or `.map-full` div.
- **Map zoom** (+ and − in glass): `(app)/map-zoom.tsx` (`MapZoom`, the map's api from ShootLeaflet `onReady`).
  Shoot map, Hunt, Routes and the shared route use it; never a + − of a map's own.
- **Form**: `(app)/form-rows.tsx` (FormGroup, TextRow (`large` = a 64px row with heading-size text, for a form filled in standing at the desk), TitleRow, MenuRow, SelectRow, ToggleRow, NoteRow,
  LinkRow, NavRow, PickedRow, PickList, FIELD_BARE, DATE_PILL, `SWITCH` = the iPhone switch's look for a row that
  does two things, opens on a tap and switches on the right); saving: `app/auto-save.tsx`,
  `app/auto-form.tsx`; a confirmation: `(app)/confirm-store.tsx`, never `confirm()`; "done, with Undo" after a move, split or delete: `showUndo` / `UndoBar` (`ui/undo-toast.tsx`), never a bar of a page's own.
- **A stack of papers in one go** (scan or photos, read by Claude, Check it, onto her history): `app/paper-scan/stack-scan.tsx`
  (`StackScan`, routes `/vehicles/[id]/papers/scan` and `/garage/[id]/papers/scan`, both take `?back=`; adding a car
  links to it as its last, skippable step). Rules: `lib/paper-stack-plan.ts` (a date only as far as printed,
  `VehicleEvent.dateKnown`; an old reading stays in the line's words, never on her counters). A paper the car can
  still be signed over or exported with (kentekencard, tenaamstellingscode, deel II, export papers) is never kept
  (Brooks 2026-11-21; the reader marks it `transfer`, Save checks a sealed page list). Pages with no date wait as
  "To look at" (`VehicleDocument.toLookAt`) on the scan page, to date later or keep as a paper only.
- **Every menu (SwiftUI's Menu, Brooks 2026-12-11, mockups/een-menu.html)**: `app/chat/hold-menu.tsx` MenuPopover, opened by a hold or right-click (useHold) or a button (`atButton(el)`, `align`, `up`). Rows of 44 on a phone with a line between, the sign on the right, `heading` (a small grey title), `divider` (a gap: a new group), ✓ choices, what deletes last in red. A page's menu items (PageMenuItem) go through `CornerMenu` / `menuRows()` in `(app)/header-controls.tsx`, which draw the same MenuPopover. It sits on `--z-popover`, above full screens and the feedback tab. Its look is `MENU_PANEL` (the one glass) and its rows `MenuRows`: on the Mac inset rows, no lines, blue under the pointer with white words (macOS menus); a `photo` gives a round 26 picture. The Mac sidebar's hover list and the photo peek (`ui/quick-look.tsx`) draw the same block (Brooks 2026-12-17, hover-kaart-v3). CI `own-menu` refuses a `role="menu"` of a page's own; only the chat's black + list is flagged own-ui.
- **A choice in a form** (Brooks 2026-12-18, Sketch kit): `SelectRow` shows "value ⌃⌄"; up to 7 choices it opens the menu block above (Apple's pull-down, hidden input carries `name`, `onChange` gets the input as `target`), a longer list or a disabled/`required` one keeps the browser's own picker (wheel, search and validation come free).
- **A loose choice outside a row** (a field-looking select in a form): `PullDown` (`@/app/ui`), a drop-in for `<select>` with plain `<option>` children; up to 7 choices it opens the same menu from a field-styled button (`.pulldown`), else it renders the native select. Never a raw `<select>` with 7 or fewer static options.
- **A card's own button in its corner** (the service line's one +, Brooks 2026-12-05): `SheetCorner` from `(app)/sheet-shell.tsx`, drawn from inside an open `ZoomCard`: beside the ✕ in the Mac inspector, top right of the grown page on a phone; outside a card it draws its `fallback`. A + that opens a menu uses `CornerButton kind="add"` with `CornerMenu` (`(app)/header-controls.tsx`), as `vehicles/[id]/service-add.tsx` does.
- **A set as one list** (Brooks 2026-12-04, "Door tot de 10"; picture `catalogus/set-in-set-ontwerp/plaatje-volledig.jpg`): `ui/set-list.tsx` `SetList` + `SetTick`, the sums in `lib/set-tree.ts` (one rounding rule: whole cents per row, a total is the sum of its rows), read from the catalogue by `lib/set-tree-server.ts`. Three groups (Always in · {group} · choose one · Extras), a blue heavy tick on the right for chosen and a thin grey one for "tap me" (never a circle, tile or switch), a kit opens under a blue line with its own chevron, a customer sees two levels (the third is one fixed line), every row its own real price. Used by the customer shop (`store/store-set.tsx`); the owner's product page, both work orders and the extras under a task follow in the next steps and then replace `ChoiceTiles`/`ExtraSwitch`.
- **The set in the shop, step by step** (set view v6, Brooks 2026-12-05; picture `catalogus/set-weergave-voorstel/voorstel-v6-iphone.jpg` / `-mac.jpg`): `store/store-set.tsx` (`StoreSet` + `StoreSetKit` for the Mac's fixed left column), steps from `stepsOf` in `lib/set-tree.ts`. Every step on the page ("Step n of N", "<Group>. <question>", help line), choices as bordered boxes with a blue ring when chosen and their own real price, "About the <chosen>" folds open (photos + shop text), an optional kit is a Yes/No step whose own questions stay grey until Yes, the other extras are the last step (Add/Added), the floating bar adds kit + extras to the bag in one tap, each extra its own bag line tied to the set (`useBag().putSet`). The question and help line per step are Brooks's own words (`PartSetQuestion`, typed under Edit set > In the shop, empty stays empty); `PartComponent.shopHidden` keeps an option for the workshop only; `Part.shopLevels` (2-4) sets how deep the shop opens. `SetList` stays for the work orders.
- **Duplicate picker list** (`ui/merge-pick-list.tsx` `MergePickList`): likely matches on top, every other record found via `TuckedSearch` / toolbar Search, used by both `SameCarList` and `MergeContactList`.
- **Extras under a task** (Brooks 2026-11-22): `ui/choice-tiles.tsx`: `ExtraSwitch` (the iPhone yes/no switch on an extra) and `ChoiceTiles` ("pick one" as tiles with a tick, never a radio dot; narrow "+ Option"). Used by her page (`s/[token]/client-tasks.tsx`) and the work order (`projects/[id]/extras-branch.tsx`). "Replaces" is a minus line (`SheetItemProduct.replacesId`), counted by `pricedByProducts` in `lib/sheets.ts`.
- **One option model, per part** (Brooks 2026-11-25): `ui/part-mode.tsx` `PartModeSwitch`: In / Out / Client picks on every part (task Parts, set picker, sale proposal; `lead` adds a place's own word in front, e.g. the proposal's "Included"). In = on the bill; Out = `optional` not offered; Client picks = the part on its own extra under the task. "+ Alternative" at a kit part = a choice under the task whose options carry the minus line. Actions `setPartMode`, `addAlternative`, `convertOldOptionals` (projects/[id]/task-actions.ts).
- **Owner | Client** (Brooks 2026-11-25): `lib/owner-client-views.ts` (`ownerClientViews`, handed to `SetPageHeader toolbar views`) in the top bar beside the search, Client lit in the accent (`PageView.tint`). Client is
  her own shop page of it (`/store/[id]?preview=1`, `storeProductPreview`, staff only, also before it is in the shop,
  with one line saying whether clients see it). One switch for this everywhere: the shop list uses the same piece.
- **A set inside a set** (Brooks 2026-11-25): its row in `(app)/set-picker.tsx` opens the same picker under it
  ("Choices in this set"), so every choice of the inner set (In / Out / Client picks, pick one) is made there and
  counts in the outer set: price, signature (`componentId:qty@resolvedPartId`, `resolveSetConfig({ nested })`) and
  what the client may pick. Untouched, the inner set stays as it stands by itself. Never flatten a set into another.
- **A row's ⋯ menu inside a popup or a clipped list**: `(app)/projects/[id]/task-drawer/row-menu.tsx` (`RowMenu`: drawn on a fixed layer, so a list with `overflow-hidden` never cuts it off; `hit` for a 44px ⋯ on a list row, as in the saved sets popup).
- **Straighten a photo**: `app/straighten-photo.tsx` (`StraightenPhoto`, with `lib/straighten-image.ts`): one row "Straighten this photo" under a photo that is kept; opened, the photo turns live under a slider and only "Use it" changes it (Brooks 2026-11-25: always offered, shown first, never applied by itself). First used in New car; use it under any new photo picker whose photo is kept.
- **Gestures**: `lib/tap-slop.ts` (a tap stays a tap), `(app)/swipe-row.tsx` (swipe a row open), `(app)/photo-zoom.tsx` (`usePhotoZoom` + `PhotoPane`: looking closely at a photo, the same in Gum and the Watermark review: two fingers or the wheel zoom about where they are, one finger or a drag moves, a finger held still is the caller's hold, double tap goes between whole and home; it never goes to another photo; the view is kept in the photo's own pixels so an outline over it stays 1px).
- **Drawings**: `ui/tap-drawing.tsx` (`TapDrawing`: a drawing with numbered spots, a tap picks the spot under the finger, zooms to the chosen one, dims the rest while filtering; Plates & decals and the Somerford parts drawings), `ui/drawing-crop.tsx` (`DrawingCrop` + `OnTheDrawing`: a part shown marked on its drawing, photo row and part page, both shells).
- **A model's picture in a row** (Brooks 2026-12-10, "logo's of auto voorbeelden ook hier?"): `ModelPicture` in `(app)/model-picture.tsx`, fed by `modelBadge(id)` from `lib/model-badges.ts`: her badge or car as a 68 x 48 tile at the row's front, an empty tile when one model has none but another in the list does, nothing when none has one. Used by the model finder (`model-tree-picker.tsx`) and a document rule's model list (`library/[id]/link/rule-panel.tsx`). Never a model thumbnail of a page's own.
- **Mac Finder pages**: `(app)/finder-column.tsx`, `(app)/finder-style.tsx`, `(app)/finder-view.tsx`.
- **A list page with its pane** (Brooks 2026-12-09, `mockups/mac-details-split.html`): `(app)/list-detail.tsx` `ListDetail`. On the Mac the list stands left (300-400) and the picked row is open beside it, always (never a narrow column in an empty window); on a phone the list, or the picked row as its own page. The pick is `?f=` in the address. Rows are `LIST_ROW` (44 phone, 34 Mac), the picked one `PICKED_ROW_FILL`. First user: her details (`vehicles/[id]/settings`). Every list page that opens rows moves onto it; never a split of a page's own.
- **An archive home's picture doors**: `rr-archive-ui/archive-doors.tsx` (`ArchiveDoors`). One search field (the archive's
  `SearchField` with `to`), then the four things people come for as tiles with a real picture on top (never an
  icon), two by two on the phone, one row on the Mac; a door with nothing behind it is left out. What a door holds:
  `lib/archive-doors.ts`, per make `MakeDoors` in `lib/archive-doors-shared.ts` (Mini, Range Rover); its list is
  `rr-archive-ui/archive-kind-page.tsx`. Next make: add a `MakeDoors` and two routes.
- **A page of doors with icons**: `(app)/door-list.tsx`. The few doors a place is opened for, as a row of tiles in
  its first screen: `DoorTiles` from the same file (the car page's Sale, To do, Photos, Work order; 2026-11-03).
  The rest of a place's doors as one quiet strip of small icons with a 1-word label (`Door.short`): `DoorGrid`
  (the car page's More of her; Brooks 2026-12-04: the list too long, blocks too big).
- **The paper that matters most, big** (cover, name, one line, ›): `PaperHero` in `(app)/vehicles/[id]/car-papers.tsx`.
  The car's Documents lead with it (Parts list, Wiring diagram, Workshop manual; 2026-11-20).
- **Text size of a list** (the small A and the large A): `ui/text-size.tsx` (`TextSizeScope list="..."`), kept per list on the device; the Cars list and the costing sheet use the same one.
- **A to Z down the side of a list** (Team & access, Contacts): `(app)/letter-index.tsx` (`LetterIndex`, `letterOf`).
- **A person's round photo** (the sidebar's account row, /team's cards): `app/person-photo.tsx` (`PersonPhoto`): the business card's photo window, else the first letter on a `TEXT_CIRCLE`.
- **The Mac sidebar's pieces, both shells**: `(app)/sidebar-frame.tsx`: `SidebarRow`, `SidebarMenuRow` with `sub` (the account row at the foot: photo, name, second line, a menu with Settings and Sign out; lines are `SIDEBAR_MENU_ITEM`).
- **A page's name that opens a popup** (an archive home's "Classic Mini ⌄", Apple's title menu): `SetPageHeader titleAction="<id>" titleOpen={open}`; the phone's large title and the Mac toolbar draw it as `TitlePopup` (`(app)/title-menu.tsx`, `aria-haspopup="dialog"`), the page opens its SheetShell on `usePageAction(id)`. A name that opens a short menu instead is `titleMenu` (`TitleMenu`, her car page), one that is a door `titleHref`.
- **Factory publications per model** (Brooks 2026-11-20): `lib/factory-publications.ts` (`FACTORY_PUBS`, `FACTORY_MODELS`, `editionsOf`) drawn by `rr-archive-ui/factory-publications.tsx` (`FactoryPublications`) with `factory-pub-card.tsx` (one paper: real first page or a plain card, the one popup with Read / "Have this one? Send it to us" and its editions). Only papers with a factory number go in; a new number comes with its source. Shown on the Mini manuals door. Its "Send us your copy" opens the archive upload in the same popup.
- **Did you know?** (Brooks 2026-11-21): `DidYouKnow` (`ui/did-you-know.tsx`), one fact of HER make from `lib/car-facts.ts` (Mini, Land Rover, Citroën HY; each fact with its named source; `familyOf` picks, another make gets none; translations in `app-words/facts.ts`) as quiet centred words, no card, after 1.2 s, never changing by itself, gone when the wait is over. Only on really long waits ("gewoon enkel bij echt lange dingen"): `colours/paint-render.tsx` (the 3D Mini) and `form-busy.tsx` (`inline`, while photos of her car go up, make read from the form). Never on a page change. A whole waiting screen shows `ProgressView size="large"`, never the B (Brooks 2026-12-11).
- **Archive uploads** (Brooks 2026-11-20, mockups/archive-uploads.html A): the form `rr-archive-ui/send-copy.tsx` (`SendCopyForm`, files in 8 MB pieces through `api/archive-upload`, resumable), the rules `lib/archive-uploads.ts`, the disk `lib/archive-uploads-server.ts` (`/uploads/archive-inbox/`, only the sender and the workshop), the three steps `ui/upload-steps.tsx` (`UploadSteps`, `UploadThumb`). Her list `/account/uploads`, the workshop's `/library/uploads`. Any other "send us a file" uses the same form. Someone without an account gets an upload link (Library › Uploads › Upload link, `lib/archive-upload-links.ts`): `/send/<token>` shows the same list (`account/uploads/upload-list.tsx`, `credit={null}`) under `send/send-view.tsx`, and the factory cards mark what they sent ("Sent ✓" on their own first page).
- **Reference photo folders** (Brooks 2026-11-20, mockups/reference-folders.html A + B): `src/app/ref-folders/` for both shells. A folder as a Photos album `folder-tiles.tsx` (`FolderTileCard`, `FolderTiles`, `FolderRow` for a car's page), Only us / Everyone and the car `folder-fields.tsx` (`WhoSees`, `CarField`), one folder `folder-view.tsx`, its settings `folder-settings.tsx`. Rules `lib/ref-folder-rules.ts`, loaders `lib/ref-folders.ts`. Her `/folders`, the workshop's `/reference` (Cars › Folders).
- **The archives, one list** (Brooks 2026-11-12): `lib/archive-list.ts` (`ARCHIVES`, `archivesFor`, server only) and `lib/archive-list-shared.ts` (`archiveGroups`, `matchesArchive`, for the browser), read on the server through `lib/archive-list-server.ts`; the picker and the front door's cards are `rr-archive-ui/archive-switch.tsx` (`ArchivePicker`, `ArchiveDoors`). Never a list of archives of a page's own (no make switch, no sidebar rows): see `archive-and-library.md`.
- **An app's own places** (Tom 2026-11-18: "dat die menu's meewisselen met wat er voor die app belangrijk is"): `(app)/app-tabs.tsx` (`AppTabs`): on the phone the app's own tab bar in place of the five tabs (`ownBar`), on the Mac the toolbar's switch (`views`). First the Needle guide (Find, Compare); the archive's tab bar (`rr-archive-ui/archive-chrome.tsx`) is its older twin.
- **Header and back**: `(app)/page-header-store.tsx` (`SetPageHeader`), `(app)/mobile-top-bar.tsx`; `pinned` shows the phone's small centred title at once on a page that never scrolls (the watermark compare). A confirm can show what it will change under its message: `useConfirm(msg, { figure })` (the bulk Accept's photos).
- **Busy**: `ui/progress-view.tsx` (`ProgressView`, SwiftUI's ProgressView: eight spokes turning, small 20/16 in a button or row, large 37/32 for a list, popup or whole screen that waits on her: form-busy, the 3D Mini). Brooks 2026-12-11: "altijd de lader zoals apple", and on the B as a loader "nooit deze": never the B as a loader, anywhere (picture een-lader-v2.png). CI own-spinner refuses `animate-spin`, an old Spinner/BrooksLoader/OpeningMark and a bare "Loading…". The app opens on no logo (Brooks 2026-12-05, "B helemaal weg"; it stood 1.8 s over a page already there): the installed iPhone app starts on a plain paper-coloured picture (`apple-touch-startup-image`, `scripts/make-splash.mjs`, sizes in `lib/splash-screens.mjs`; add a new iPhone size there) and then the page's own skeleton. Every page loading screen, workshop and customer, Mac and phone, is the skeleton (Brooks 2026-11-15, the skeleton reel; it replaced the 2026-10-21 rule that the opening was every loader): `app/ui/skeleton.tsx` (`PageSkeleton kind=list|chat|grid|detail`, `Bone`, `skeletonFor(pathname)`), shown by `(app)/page-loading.tsx`, so a new `loading.tsx` re-exports that, never a spinner and never its own blocks; gestures share `lib/gesture.ts` (spring, velocity, projection, rubberband) and the phone's edge swipe back is `(app)/edge-back.tsx`; pull down at the top of a page is `(app)/pull-to-search.tsx`: a deliberate 160 px pull (never right after a scroll) only reveals the search field under the title, never on a page with its own search field (no second field), as in Mail, and a tap on it opens search with `?focus=1` (Brooks 2026-11-15, never jump straight to the search page); only a button's own inline spinner stays, and the car deck's skeleton on / and /mine (never a root `loading.tsx`: it puts the layouts' session read inside Suspense, the database pages get prerendered and the Railway build fails, 2026-10-15); a form being sent, so nobody leaves mid-upload: `app/form-busy.tsx`. While Claude thinks (an AI answer being written: Chat "Thinking…", the site-text editor, the search's AI answer): `app/thinking-wipers.tsx` (`ThinkingWipers`, two wipers sweeping a windscreen; Brooks picked G3 on `mockups/thinking-wipers.html`, 2026-10-31), never a spinner. Speaking instead of typing (a mic on a field): `app/dictation.ts` (`useDictation`, the browser's own speech recognition, `supported` false where there is none).
- **Errors**: `app/stuck-page.tsx`. **What Brooks wrote, in her language**: `app/own-text.tsx`. **An answer from Claude** (headings, numbered lists, bold, as Gemini shows one): `app/rich-answer.tsx` (`RichAnswer`).
- **Copy** (button behaviour 1, Brooks 2026-12-09): every clipboard write goes through `ui/copy-button.tsx`: `CopyButton` (a word button, "Copy" -> "Copied ✓"), `useCopy()` (the copy and its 1.5 s "Copied" moment, `isCopied(key)` for several on one screen) with `CopiedWord` in a button of its own, `copyText()` for a menu item or toast. CI `own-copy` refuses `navigator.clipboard` anywhere else.
- **Hold a row to copy it** (a part number, an oil spec; Brooks 2026-11-11, like iOS): `app/hold-copy.tsx` (`HoldCopy`: hold or right-click copies at once and shows a "Copied" banner at the foot, a short tap opens `href`), built on `app/chat/hold-menu.tsx` and `useCopy`. A row of numbers with a Copy word: `(portal)/garage/[id]/transfer/copy-value.tsx`.
- **A product photo that may be missing** (never a broken image; the grey glyph instead): `app/part-photo.tsx` (`PartPhoto`), both shells.
- **A guide as steps** (Brooks, 2026-10-30, apple.com's cards): give the post's JSON a `layout` (type
  `GuideLayout` in `lib/guides.ts`); `guide-pages.tsx` then shows the warning, "What does what", the steps as
  swipe cards (`guides-ui/guide-steps.tsx`, an icon per step, rings with a label on the photo in the accent or
  the warning tone), the shop's parts (`ToolPartRow`, always with its small photo) and "Read also". A guide lists
  its part numbers in `parts`, and the part page shows the guide (`guidesForPart`).
- **Long lists (speed, Imme 2026-11-10)**: `lib/use-growing-list.tsx` (first 60 rows, the rest as you scroll, remembers how far for back), CSS `.draw-when-near` on a card far down a long page (not painted until near). Photos in a list: `loading="lazy" decoding="async"`; `PartPhoto` is lazy by default.
- **Lists to pick a car from**: `lib/car-pick-list.ts`. **A car's name**: `lib/vehicle-name.ts`. **A car's photo in a row**: `ui/car-thumb.tsx` (`CarThumb`, 4:3, 64x48, never an own `<img>` of 28 to 44 px; Brooks 2026-11-25).
- **The Mini as a small picture in a colour**: `(app)/colours/mini-thumb.tsx` (`MiniThumb`: the poster's picture and mask painted small, body and roof; for lists of Minis, never a dot of colour where the car is meant).
- **An archive title or caption, and its counts**: `lib/archive-title.ts` (`displayTitle` drops the address, query string, extension and "Web" of a file name and changes nothing else; `countOf` for "1 page" / "2 pages"). A RR album's full name where its year names it: `galleryName` in `lib/rr-archive.ts`.
- **A small picture of a stored photo** (a tile, a thumb, a grid): `smallImage(url, 160|320|640|1080)` from `lib/small-image.ts` (our uploads `?w=`, website photos `?scale-down-to=`), never the full file in a small box.
- **A short label on a product photo** (the coil an ignition part needs, Brooks 2026-12-03): `PhotoTag` in `store/store-gallery.tsx` (dark pill, top left), or `StoreGallery tag=`. One label per photo, a fact with a source only.
- **Contents of a long archive page** (lezers + Willemijn, 2026-11-10): `rr-archive-ui/archive-contents.tsx`
  (`ArchiveContents items intro`, rows from `contentsOf()` in `lib/archive-contents.ts`). From 5 chapters: on the
  phone a short list under the intro (5 rows, the rest behind "Show all N"), on a Mac window wide enough a sticky
  "On this page" in the right-hand column with the chapter being read lit. Every chapter is a `<section id>`
  with its heading FIRST (a jump lands on the heading, not in the pictures above it); a "#id" arrival stays on
  its heading while the pictures load. Its scroll-spy `useActiveSection` is the one the story pages' year rail
  uses too (`(app)/archive-story.tsx`); never a second one. Running text is held to about 66 characters a line
  (`.body p`, `.measure` in `archive.module.css`).
- **Pictures with the text on an archive reading page** (archive round 3, Brooks 2026-11-11, mockups ronde3):
  a story chapter (theme, conversion, the old item pages) is laid out by `storyUnits()` in `lib/story-units.ts`
  (pure, tested: each picture goes with the paragraph that introduces it, 3+ become a strip) and drawn by
  `StoryFlow` in `(app)/archive-story.tsx` (Option A: phone = picture under its paragraph, full width; Mac = a
  620 text column and a 340 picture column beside it, level with its paragraph, never overlapping). A year, a
  country or a decade chapter is `PictureChapter` in `rr-archive-ui/archive-parts.tsx` (Option C: the first
  picture beside the title, the rest small under the text, `ContactStrip`). Both read in `.read`
  (`archive.module.css`, a container: the column beside the text only where it fits), body text `text-body`,
  pictures with 8px corners and the album shadow (`--photo-radius`, `--photo-shadow`), the caption small and
  grey under it. A picture that may be gone is `ArchiveImg` (`rr-archive-ui/archive-picture.tsx`, a quiet
  "Picture not found" tile). A tap opens the one `Lightbox`.
- **The ending of an archive reading page: Read on** (Brooks, 2026-11-10, lezers/2026-11-10-verder-lezen):
  `rr-archive-ui/read-on.tsx` (`ReadOn prev next moreTitle more`): Previous/Next in the page's own series (the
  decade/year card: picture, name, one line), then ONE named "More from ..." of at most four picture cards in a
  plain grid (never a carousel). It comes right after the text and before the sources line, on every reading page
  of all four archives (decade, year, model, country, theme, conversion, album, MK1 source part, article). The
  pairs and groups come only from `lib/archive-related.ts` (pure, tested: `neighbours`, `albumSeries`,
  `yearsOfHeadings`, `decadesOfSpans`, `galleriesCited`, `linkMentions`, `mkNeighbours`): what the data ties
  together, never a guess. In the same file: `DoorChips` (a short row of doors under an intro: "Decades",
  "Models") and `UsedIn` (on an album, the stories that show it). The brochure reader's last page leads on too
  (`end` on `read/[id]/reader.tsx`, from `archiveReaderEnd` in `lib/archive-reader.ts`).
- **A history on a line with dates in the gutter** (2026-11-02): `(app)/timeline-rail.tsx` (`TimelineRow`, `KIND_DOT`,
  `KindIcon`, `PhotoStrip`: a line's photos large under it, up to 3 then +N), shared by the car page's service timeline and the archive register (`(app)/archive-register.tsx`).
- **A 3D model to turn** (STL / 3MF, 2026-11-03): `app/model-viewer.tsx` (`ModelViewer`), the reading and the coarse
  copy for customers in `lib/print-model.ts`. **A printed part's versions**: `app/print-timeline.tsx` (`PrintTimeline`,
  on `TimelineRow`), in the part's Versions popup and the catalogue's What's new. A model file is a version, never
  replaced (`(app)/parts/print-actions.ts`); a customer turns only the coarse copy (`/api/print-preview/[id]`).
- **Weeks ahead, cars side by side** (the planning, 2026-10-27): `(app)/week-timeline.tsx` (`Lanes`, `CarBar`,
  `WeekHead`, `LoadBars`, `WeekRows`), the numbers from `lib/workshop-planning.ts` (pure, tested). **A car seen from above
  in her own paint**: `CarTopView` in `(app)/blueprints/[id]/car-top-views.tsx` with `body`/`roof` (the Cars icon's Mini,
  never a new drawing). **A row that opens a step inside the same popup**: `NavRow` with `onClick` instead of `href`
  (`tone="warning"` for one that needs a look).
- **A watermark out of a PDF**: `lib/pdf-watermark.ts` (finds and cuts, lossless), `lib/pdf-content-ops.ts` (a
  page's content stream as operations); out of scanned pages without PixelBin: `lib/scan-watermark.ts` (pixels)
  and `lib/pdf-scan-images.ts` (a scan's picture out of and back into the PDF); **PixelBin's wm_remove**:
  `lib/pixelbin-watermark.ts`, the one call.
- **Selling an app or a document**: `lib/paywall.ts` (rules) + `lib/paywall-server.ts` (who may, trial, pay); never a check of your own.
- **Sharing a public link** (the phone's share sheet, else copy): `app/share-link-button.tsx` (`ShareLinkButton`), first used by a shared colour (`/k/<id>`). A colour's codes for sale: `colourOffer` / `colourCodesOpen` in `lib/paywall-server.ts`.
- **Euros: the sign goes BEFORE the amount, everywhere** ("€ 37.500", never "37.500 €"; Brooks, 2026-12-19, "euro teken ervoor graag"; it was after since 2026-10-27; £ and $ in front too). `lib/format.ts` `money()` (with cents, any currency), `euroAmount()` (a number in euros, whole by default),
  `withEuroSign()` (an already formatted number text); `lib/price-locale.ts` `carPriceIn()` (a car's price);
  `lib/work-order.ts` `withCurrencySign()` / `fmtEur()`; `lib/sheets.ts` `fmtMoney()`. A field that shows the sign
  uses `TextRow suffix="€"` or a "€" next to the field on its right, never before it. No `Intl` `style: "currency"`
  and no `` `€ ${...}` `` of your own. A price that comes from the website keeps the website's own text.
- **Two cars that are one**: `lib/car-merge.ts` (`mergeCars`, finds every column that points at a car from the
  database itself, a `premerge` copy first); whether a site car looks like one of ours: `lib/car-twins.ts`.
- **Tasks onto an invoice by their code**: `lib/invoice-code-link.ts` (`linkTasksByCode`); an invoice that is a
  photo or PDF is read by `lib/invoice-read.ts`; never a link of your own.
- **A page that came over from claude.ai** (an artifact app): `(app)/app-frame.tsx` (`AppFrame`, the frame in the
  window's free part) + `api/apps/[app]/page` + `lib/app-store.ts`; see `apps.md`, never a second runtime.

## One design system: tokens, `src/app/ui/`, checked in CI (since 2026-10-15)

Brooks: "als ik ergens één dingetje aanpas, dat hij het dan ook ergens anders aanpast. Dus als ik wil dat de
knoppen groter zijn, dan zijn over de hele pagina alles overal de knoppen groter." So a measure lives ONCE and
every page reads it. **The handbook is `src/app/ui/README.md`**: one section per subject (measures, colour,
buttons with a word, round buttons, icons, selected, frame, popup, search, forms, empty), each with its one
piece, its rules and its check. Read it before you draw anything (Brooks: "het is vooral voor jou, hoe bouw
jij? Maar het moet wel gestructureerd zijn"). In short:
- **The measures** are `src/app/ui/tokens.css` (`@theme`, so each is a Tailwind class): `size-hit` (44px, all
  you press), `size-btn-nav` (44, the phone bar's navigation: back, bell, Settings), `size-btn` (40, a glass
  circle over a photo or a map), `size-btn-round` (36, every other round
  button: a popup's ✕ ✓ ‹, on a page, over a photo), `size-btn-small` (28, inside a row: remove, info, send),
  `h-btn-mac` (28, the Mac toolbar), `size-glyph` / `size-glyph-sheet` (the icon in them), `px-gutter` /
  `sm:px-gutter-wide` (the page's side margin) and `pt-page-top` / `sm:pt-page-top-wide` (room under the bar),
  `ease-sheet` and `--ui-sheet-ms` (how a popup slides up). Colours are the tokens in globals.css (`bg-paper`,
  `bg-card`, `bg-sunken`, `text-ink`, `text-stone-brand`, `border-line`, `border-sep`, `bg-brick`, `text-danger`
  ...), light and dark. A page never writes the number or the hex behind one.
- **Corners, width and rows** (Brooks 2026-12-10: "overal gelijk trekken", "ja richting" on
  `/mnt/project-files/gedeelde-maten/hoeken-v1.png`, owner and customer alike): seven corners, one per role, in
  tokens.css: `rounded-sm` 4 (a mark, a badge), `rounded-lg` 8 (a chip, label, icon box), `rounded-field` 10 (a field,
  a button, a small photo), `rounded-card` 14 (a tile, photo, popover), `rounded-tile` 18 (a big tile), `rounded-panel`
  22 (a panel, a big card), `rounded-group` 26 (a card of rows); a sheet `rounded-t-sheet`, round `rounded-full`. The
  old names md/xl/2xl/3xl land on the same roles but CI `own-radius` counts them. Widths (Brooks 10 Dec,
  `breedtes-v1.png`, round UP, never narrower): `max-w-tag` 104 (small cap), `max-w-cell` 132 (first column of a phone table), `max-w-name` 176 (name cap), `max-w-label` 256, `max-w-popover` 340, `max-w-card` 420,
  `max-w-sheet` 520, `max-w-column` 560 (the reading/form column, `FORM_COLUMN`), `max-w-wide` 760, `max-w-page` 1100 (every page 916-1180 folded into it, 18 Dec);
  under 220 and printed paper (A4 794) stay their own. A list row `min-h-row` / `md:min-h-row-mac` (52 / 44, iOS 26 Settings; 46-50 folded into it 10 Dec), something pressed `min-h-hit` (44). Change the token and every page
  follows. CI `own-radius`, `own-width`, `own-row-height` count hand-typed ones (ratchet, only down).
  Spacing (Brooks 19 Dec): padding, margin, gap, space and min-h use the step scale only (4px grid plus 2/6/10/14: `p-1.5`, `gap-3`, `min-h-18`), never `p-[15px]`; CI `own-spacing` (over 96px, min-h over 120, stays free).
  Colour by role (Brooks 19 Dec): no Tailwind palette colour (`emerald-600`, `amber-500`) and no `bg-[rgba(...)]`; use success, warning, danger, brick, indigo, system-purple/-yellow/-teal/-gray, or `ink/NN` for alpha. CI `own-palette`.
  Shadows and layers (Brooks 19 Dec): a drop shadow is `shadow-panel/-edge/-lift/-raise/-float/-pop/-up/-deep` (tokens.css), never `shadow-[0_Npx_Npx ...]`; a layer from z-50 up is `z-(--z-NAME)`, local stacking z-0 to z-40 stays. CI `own-shadow`.
  Motion (Brooks 19 Dec, "gelijk glad trekken"): curves are `--ease-move/-fade/-spring/-exit/-standard` and times `--dur-tap/-fast/-base/-slow` (`ui/tokens.css`); every keyframe lives once in `ui/motion.css` (module CSS names one with `global(name)`), never in a page; under reduced motion the `--dur-*` times become 1 ms, so use the tokens in `transition`/`animation` and it follows by itself. 79 keyframes and about 90 loose `cubic-bezier` moved; CI `own-motion` now reads style sheets and stays 0. Amounts (Brooks 19 Dec): an amount with the euro sign is `euroAmount()` or `money()` from `lib/format.ts` (sign before the figure, always grouped), never a hand-built `toFixed`/`toLocaleString`/`Intl.NumberFormat` + " €"; a stored price line (`car.priceTag`) is shown through `priceTagText()` (display only, the stored text stays); a unit sign sits left of its input; CI `own-money` also sees a euro after a figure. Errors (19 Dec): a line saying what went wrong under a form is `<FormError>` (`ui/form-error.tsx`, `box` for one that stands alone), a failure with no form to sit under is `showError(text)`; CI `own-error`. Dates (19 Dec): a date or time as text is `localeDate()` / `localeTime()` from `lib/format.ts`, never a loose `toLocaleDateString`/`toLocaleTimeString`; CI `own-date`. Plates and VINs (19 Dec): `plateText()` (Dutch plate with dashes, other as typed in capitals) and `vinText()` (17 characters in the three ISO 3779 parts) from `lib/format.ts`, never `{car.registration}` / `{car.vin}` dropped in raw; CI `own-plate`. Colour in CSS modules (19 Dec): a hex that equals a fixed token (`--stage-*`, `--elevated*`, `--system-gray`) is that token, `var(--stage-ink)`, never the bare hex; 86 swapped, the rest of the module hex and rgba (about 250: join, archive, vin, login, coming-in) have no equal token and wait for a Mac look.
  Amounts (Brooks 19 Dec): an amount with the euro sign is `euroAmount()` or `money()` from `lib/format.ts` (sign before the figure, always grouped), never a hand-built `toFixed`/`toLocaleString`/`Intl.NumberFormat` + " €"; a stored price line (`car.priceTag`) is shown through `priceTagText()` (display only, the stored text stays); a unit sign sits left of its input; CI `own-money` also sees a euro after a figure. Errors (19 Dec): a line saying what went wrong under a form is `<FormError>` (`ui/form-error.tsx`, `box` for one that stands alone), a failure with no form to sit under is `showError(text)`; CI `own-error`. Dates (19 Dec): a date or time as text is `localeDate()` / `localeTime()` from `lib/format.ts`, never a loose `toLocaleDateString`/`toLocaleTimeString`; CI `own-date`. Plates and VINs (19 Dec): `plateText()` (Dutch plate with dashes, other as typed in capitals) and `vinText()` (17 characters in the three ISO 3779 parts) from `lib/format.ts`, never `{car.registration}` / `{car.vin}` dropped in raw; CI `own-plate`. Colour in CSS modules (19 Dec): no bare hex, `rgb()` or `hsl()` in a `*.module.css` outside a `--x:` line; use a token (`var(--stage-ink)`, or the fixed set in globals.css `:root`: `--white`, `--black`, `--neutral-*`, `--stage-*`), alpha as `color-mix(in srgb, var(--black) 50%, transparent)`. CI `own-css-colour`. File fields (19 Dec): a file to pick is `<FilePick>` (`ui/file-pick.tsx`, dashed box, file name after a pick), never the bare browser "Choose file" button; plain twin `.file-pick` in ai-rules.
  Amounts (Brooks 19 Dec): an amount with the euro sign is `euroAmount()` or `money()` from `lib/format.ts` (sign before the figure, always grouped), never a hand-built `toFixed`/`toLocaleString`/`Intl.NumberFormat` + " €"; a stored price line (`car.priceTag`) is shown through `priceTagText()` (display only, the stored text stays); a unit sign sits left of its input; CI `own-money` also sees a euro after a figure. Errors (19 Dec): a line saying what went wrong under a form is `<FormError>` (`ui/form-error.tsx`, `box` for one that stands alone), a failure with no form to sit under is `showError(text)`; CI `own-error`. Dates (19 Dec): a date or time as text is `localeDate()` / `localeTime()` from `lib/format.ts`, never a loose `toLocaleDateString`/`toLocaleTimeString`; CI `own-date`. Plates and VINs (19 Dec): `plateText()` (Dutch plate with dashes, other as typed in capitals) and `vinText()` (17 characters in the three ISO 3779 parts) from `lib/format.ts`, never `{car.registration}` / `{car.vin}` dropped in raw; CI `own-plate`. Colour in CSS modules (19 Dec): no bare hex, `rgb()` or `hsl()` in a `*.module.css` outside a `--x:` line; use a token (`var(--stage-ink)`, or the fixed set in globals.css `:root`: `--white`, `--black`, `--neutral-*`, `--stage-*`), alpha as `color-mix(in srgb, var(--black) 50%, transparent)`. CI `own-css-colour`. File fields (19 Dec): a file to pick is `<FilePick>` (`ui/file-pick.tsx`, dashed box, file name after a pick), never the bare browser "Choose file" button; plain twin `.file-pick` in ai-rules.
- **Type** (Brooks, 2026-12-17, one scale for the app and the website, Apple's Dynamic Type; phone / Mac pixels): `text-large-title` 34 / 34,
  `text-title` 22 / 20 (every bold line from 18 to 22), `text-body` 17 / 15, `text-subheadline` 15 / 13, `text-footnote` 13 / 12,
  `text-caption` 12 / 11, `text-display` 64 (the shop's Mac title), in tokens.css. Text is SF Pro, numbers,
  codes and prices Plex Mono (`font-mono`), Taurus only in the logo. The website (Framer) has the same mix:
  text styles Brooks/Tekst, Tekst vet, Klein in "System Default", headings, buttons and labels in Plex Mono.
  Never `text-[13px]` or `text-sm` in a page; CI `own-text-size` counts both; only 3 named Hero numbers (44/52 magazine, 56/66 car price) carry an `own-ui: Hero` flag.
- **Buttons with a word** are `btn(kind)` (`ui/button.ts`): primary (one per screen), secondary, quiet, tinted (Apple's tinted button: the likely step in a row of small actions, e.g. Link beside a grey Ignore, Brooks 2026-12-03),
  danger, blueprint (`btn("blueprint")` on `BLUEPRINT_PAPER`: every "Make it a Blueprint" wears it, Brooks 2026-11-10), pay (`btn("pay")`: the checkout's one black Pay with the amount, Apple Pay's look, only where she pays; Brooks 2026-12-04, kassa-schets-v3), whatsapp + mail (`btn("whatsapp")` green with WhatsApp's own logo `WhatsAppLogo`, `btn("mail")` blue with `Envelope`, white words: the pair that reaches us, side by side, never the screen's step; Brooks 2026-12-09, Get in touch page); the Apple Pay sheet's rows `DetailRow` and `TextRow lead` (label column, value after it) in `(app)/form-rows.tsx`; a button with only an icon is round (`ROUND`). **Icons** come only from `(app)/icons.tsx`, sized by
  `size-icon` / `size-glyph` / `size-glyph-sheet`, one weight (`ICON` in `ui/icon-rules.ts`; never a file named icon.* under src/app: Next makes it the app icon route and the build fails), the text's colour.
  **Selected** is always the accent blue with white, said to a screen reader too: `PICKED_ROW` (a row open
  beside its list, aria-current), `PICKED_TABLE_ROW(on)` (a picked row of a table, e.g. Shop orders, aria-current), `CHIP(on)` (filters, aria-pressed), `PICKED_TILE(on)` + `TILE_TICK(on)` (photo tiles you tick, e.g. cars sent along in a mail), `SEGMENT_ON` (views), and the switch
  for on/off (`ui/selected.ts`).
- **A shop order** is the one `OrderCard` (`ui/order-card.tsx`, side staff or customer); the workshop adds its own rows through `more` with `OrderRow` (name, text, a link or switch at its end), as Shop orders does for Payment, Invoice and Packing list (Brooks 2026-12-04).
- **The pieces** come through one door, `src/app/ui/index.ts`: `ROUND` (class strings for a round button on an
  element of your own) and `RoundButton` / `RoundLink` (`label` required, it is the aria-label), `HIT` / `HIT_Y` / `HIT_Y_24` / `HIT_Y_44` / `HIT_44` / `HIT_44_ABS` (already absolute)
  (the invisible 44 press around a control that looks 28-36, or 24: the size rule of 2026-10-28, `ui/hit.ts`), `ROW_TEXT` (the text size of a row you build yourself in a grouped list: 17 on the phone, body on the Mac, `ui/row-text.ts`), `BADGE` (`ui/badge.ts`, the red count on an icon, one size app-wide), `row-line` / `row-line-text` (globals.css, the hairline between rows that starts at the text: `row-line` on every row but the first, `row-line-text` on the text when a photo, icon or tick stands before it; CI `own-row-line`, Brooks 2026-12-10), `ROW_COUNT` (`ui/badge.ts`, a count at the end of a row, a 22 circle with the number in the true middle; colour from the caller), `HOME_ICON` / `HOME_NAME` / `HOME_BADGE` / `SQUIRCLE_MASK` (`ui/home-screen.ts`, the iPhone home screen measured on Brooks's phone 2026-11-21: 64 pt icon, one-line name, 24 pt badge, the icons' squircle for anything drawn in CSS), `FoldRow` (`ui/fold-row.tsx`, a row in a `FormGroup` that opens in place with a turning chevron, Apple's disclosure row: long text waits behind it), `LinkTiles` (`ui/link-tiles.tsx`, a sideways row of word tiles, kicker / name / value, each a link, the last one "All N" to the whole list; a place's own colour on the kicker), `PlaceHero` (`ui/place-hero.tsx`, the head of a place's card made like the top of its own website: their picture as a 16:9 cover (or a band in their colour), logo tile half over its foot and the name beside it, never words over their picture; the sheet's head floats over the cover with only its close (no empty band, Brooks 2026-11-25 "wit space?") and takes its title back once this name scrolls away; `linkIcon` puts a clear-glass round button on the cover's corner for their site, `tagline` one short line in their colour under the place), `PlaceActions` (`ui/place-actions.tsx`, the row of equal tiles under a place's picture, as Apple Maps shows Call, Website and Directions: icon above one word, the first filled, the rest tinted, more scroll sideways on one line; a place's own colour comes in through `readableAccent` of `lib/accent.ts`, which keeps its hue and moves only its lightness to WCAG AA on both cards), `PreviewNote` (`ui/preview-note.tsx`, the one "Preview. This is what a client sees." note for staff over a customer page: shop, product, costing sheet `?preview=1`, Brooks 2026-12-04), `EmptyState`
  (never an empty page: a title, at most one line, the one action), `FRAME` / `BLEED` / `BLEED_PAD` (the page
  frame of both shells and how a row runs edge to edge), `FORM_COLUMN` (a form or short list on its own
  page: 560px in the middle of the Mac window, never stuck to the left; Brooks 2026-11-10), `FORM_TWO_COLUMNS` (a record page with several short forms: two such columns side by side on the Mac, one on a phone; Brooks 2026-12-10 "weer zon smal scherm wil ik niet"), `PANE_TWO_COLUMNS` (the same two columns for a page that opens in a `SplitWindow` pane beside a list (a machine, a craftsman, a person in Lent): a container query on the pane at 50rem, so a narrow Mac window keeps one column; 2026-12-17), `SplitWindow` + `SplitRow` / `OpenFirstOnMac` (`(app)/split-window.tsx`, `split-row.tsx`: a folder of pages on the Mac as a Finder column with the picked page beside it, as System Settings; Settings, Machines, Craftsmen, Lent; Brooks 2026-12-16), `PAPER_AND_SIDE` + `SIDE_COLUMN` (a paper such as a contract or costing sheet with its settings beside it on the Mac, the settings staying in view; stacked on a phone; Brooks 2026-12-10 "mac kan toch naast"), `CarsCard` in `(app)/klant/customer-card.tsx` (a customer's cars: own car with a key on an indigo tile, liked cars with a heart on a pink tile (`DoorIcon`; a pink heart means "liked" everywhere), + Car; the Chat side panel of a car question too; the same block on the Blueprint and the Klant page, Brooks 2026-12-10 "niet elke keer opnieuw maar delen"), and the shared pieces listed above (SetPageHeader,
  SheetShell and its wrappers, useConfirm, SearchField with `small` for a Mac column, form-rows, DoorList,
  FinderColumn, ProgressView).
- **The live sheet** is Settings > Building blocks (`/settings/design`, Brooks "ja" 2026-12-11 on
  `bouwblokken-v3.png`): every piece under its SwiftUI name in five groups, our ONE block drawn by the real
  component, every loose copy the check still finds as a tile (where, which line), and what Apple says. The counts
  are the CI's own: the rules live in `scripts/design-system-rules.mjs` (shared by the check and the page,
  `src/lib/building-blocks.ts`) and twins come from `check-twins.mjs`. A new `own-*` rule goes into one block of
  `BLOCKS` in the same change (`building-blocks.test.ts` refuses a rule without a block). Show Brooks a change of a
  measure there.
  Under the copies, "Fold them in" (Brooks 2026-12-16) sends the fold as a feedback item titled
  `Fold <name>` (a GitHub issue for Claude, `settings/design/actions.ts`); while it is open the page shows
  "Asked · <status> ›" instead. Whoever picks it up folds page by page and lowers the baseline.
- **The check** is `scripts/check-design-system.mjs` in CI, a ratchet like the house rules
  (`scripts/design-system-baseline.json`, never grow it): it fails on a hand-built round button (rounded-full
  with a numeric square size), a hex colour in a class or style, a `fixed inset-0` layer of a page's own, a
  search input outside SearchField, the page frame's margins typed by hand (`-mx-3`, `sm:-mx-6`, `md:-mt-8`),
  a bare "No ... yet" paragraph, a lucide-react import or small `<svg>` icon in a page, a blue text button
  by hand, and a picked state by hand (or `.is-active` without aria). Round buttons, search fields and the
  frame are at 0 already; colours, overlays, empty texts, icons, buttons and picked states are counted and
  only go down. To change how all buttons look, change tokens.css,
  never one page.
- **No empty room under a page** (Brooks, 2026-10-15: "wat doet de lege witruimte hier onderaan? Dat is toch
  niet nodig?"): FRAME holds the room under the last row for both shells (tab bar clearance on a phone, 32px on a
  Mac, the running timer's room only while it shows, `.floating-foot` in globals.css). Until then the workshop
  added 112px for the phone's tab bar on a Mac too, plus 160px for a timer that mostly was not there. A page
  adds no `pb-24`+, `min-h-screen` or `100vh` of its own (check `own-foot`).
- Both shells read the same frame since that day: the workshop's side margin went from 12 to 16px, the
  customer's from 14 to 16 (and 20 to 24 on a tablet), so the two sides line up.

### Every piece also has a twin for the other apps (Brooks 2026-12-19: "niet dat ik blijf controleren")

- `scripts/kit-twins.json` + `scripts/check-kit-twins.mjs` (CI): every file in `src/app/ui` has one line: `twin: <plain class>` (it exists in ai-rules `bouwblokken/plain/brooks-kit.css`, hand-written in `plain-extras.css`), `app-only: <why>`, or `todo` (count only goes down, max 14). A new piece without a line fails. A new token in `tokens.css` needs nothing: `make-plain.sh` turns the whole file into `plain/brooks-measures.css`. Money/dates/plates/VIN: `lib/format.ts` has a twin `plain/brooks-format.js`; ai-rules `check-twins.mjs` hashes both, so the sync PR goes red until the twin follows. HomeSwipe, CHEF and brooks-cad fail their CI when their kit is >48 h behind, and a weekly sweep (ai-rules `GLOBAL_RULES.md`) lowers loose `own-*` counts.

### One block, one place: the twins check and behaviour (Brooks 2026-12-10)

Brooks: "eigenlijk moet er een controle zijn en dan zeggen he dit samentrekken" and "alle knoppen gelijktrekken of
alle animaties of alle opening van pop ups". Two checks, both ratchets (only growth fails):
- `scripts/check-twins.mjs`: every component under `src/app` gets a fingerprint (its elements in order, its
  classes); two in different files that score 72%+ are twins. A twin with one side in a shared file (`src/app/ui/`,
  `SHARED` in the script) is a copy of that shared block: use it. Any other twin: lift it into one block in
  `src/app/ui/` and add it to the list above. Baseline `scripts/twins-baseline.json`. `--report` lists every pair
  from 50% with advice; the workflow `twins-weekly.yml` puts that list in Monday's run summary for the round.
- `scripts/check-variant-slots.mjs` (18 Dec, metro thread: the plain popup missed `SheetCorner`): every variant of a block
  (popup / side / zoom in `sheet-shell.tsx`; segments / line / list in `ui/steps.tsx`) must offer the same slots. A
  variant that cannot says why in `except`; an exception no longer needed fails. A new block with variants goes in
  `BLOCKS` in the script.
- In `check-design-system.mjs`: `own-press` (a press other than the kit's `active:scale-95`), `own-motion` (a curve,
  time or `@keyframes` typed in a page instead of `--ease-move`/`--ease-fade`/`--ui-sheet-ms`), `own-portal` (a
  layer of its own via `createPortal` instead of the one sheet, hold menu or `showUndo`). Which press and which
  motion is right belongs to the button behaviours work; these checks only stop new ones of a page's own.
- One SwiftUI piece, one block (Brooks 2026-12-10, "Kun je niet de hele swiftui overnemen?"): `own-toggle` (Toggle =
  `SWITCH`/`ToggleRow`), `own-segmented` (Picker = `SEGMENTED`, `PageSwitch`, chips), `own-menu` (Menu = hold-menu and
  the bar's menus), `own-spinner` (ProgressView; any other spinner, `animate-spin` or bare "Loading…"). Ratchets, counted per element.
Alike on purpose: `// own-ui: <why, Brooks date>` on the line above.

### How a button moves: the 11 behaviours (Brooks 2026-12-09, direction "ja" 2026-12-16)

Picture: `mockups/knop-gedrag.html` (`/mnt/project-files/stijlgids/knop-gedrag/`). Each behaviour lives in ONE shared
piece, so every page gets it; a page never moves a button its own way. Built one PR at a time, in this order.

| # | Behaviour | Where | Piece | State |
|---|---|---|---|---|
| 1 | Copy -> "Copied ✓" in place, green, 1.5 s | everywhere | `ui/copy-button.tsx` (`CopyButton`, `useCopy`, `CopiedWord`, `copyText`); hold-to-copy rows `app/hold-copy.tsx` use it. CI `own-copy` | built |
| 2 | Spinner -> tick inside the button (Make, Send, Share, Publish): the word steps aside, the button keeps its width, a drawn tick for 1.4 s unless `failed`; typing stays "Saved ✓", the white veil only for photos going up | everywhere | `ui/busy-label.tsx` (`BusyLabel` inside the btn, `useBusyState`, `BusyTick`); `SubmitButton`, `SaveButton` and the popup's foot button use it. CI `own-busy`. Rows (`LinkRow`, `PanelRow`) and photo tiles keep their own word for now: a spinner on the right of a row is its own step later | built |
| 3 | A grey button says why on a tap: one short line under it for 3 s, what to do ("Type a name first"); a screen reader hears it with the button. Busy (nr 2) and done stay plain grey | everywhere | `ui/why.tsx` (`<Why why={...}>` around the button); a popup's `action.why`, a dialog button's `why`, `PanelHead` `main.why`. CI `own-why` | built |
| 5 | Switch with a small spring | everywhere | `SWITCH` (`ui/toggle.tsx`): pressed, the knob stretches 27 -> 33 px towards the other side; let go, it springs a little past its place (`--ease-spring`, 380 ms, the knob only). Not on a disabled or read-only switch. Reaches `Toggle`, `ToggleButton`, `ToggleRow` | built |
| 7 | A list unfolds under its field, the page stays put: it hangs from the field's foot over what is below, in its own layer (a card never clips it), never taller than the room above the keyboard; picks (chips) go under the field, never above it | everywhere | `MenuRow` (`MenuPopover`) for a choice; `ui/field-list.tsx` (`FieldList`, `FIELD_LIST_ANCHOR`, `inFieldList`) for a search field's list; its rows `FieldListRow` (name, grey `sub` line, `trail`) and `FieldListPhoto` (a result's picture, 36 high, 4:3 badge/car or `square` product, grey tile with a faint sign when a row has none; Brooks 2026-12-16 "als er een plaatje is wordt plaatje getoond"). It scrolls inside its own max height. CI `own-field-list`; measured by `scripts/live-check/field-still.mjs` (field and the block under it move 0 px) | built |
| 11 | What OPENS grows out of where she tapped (a button that DOES gets nr 2) | standard | `sheet-shell.tsx`, `zoom-card.tsx`, `ui/grow-flight.tsx` | to build |
| 4 | Shake on a wrong code | code fields only | `login/code/code-form.tsx` | to build |
| 6 | + opens a short menu | only with 2-4 ways to add | the bar's round + and `MenuPopover` (glass) | to build |
| 8 | Hold to confirm | only real danger without Undo | `confirm-store.tsx` | to build |
| 9 | Slide to confirm | never | | not doing |
| 10 | Liquid glass | only what floats | `MATERIAL` | have it |

New UI work starts as a mockup — see `mockups/README.md` for the status-line convention. A mockup
with no status line is incomplete, same as code with no test.


## App icons: Apple's guideline is ours (since 2026-10-14)

Renk, sending developer.apple.com/design/human-interface-guidelines/app-icons: "hier staat alles
uitgelegd ... wellicht ook voor onze human interface guidelines". An icon in the app (the apps on More,
`mockups/more-apps.html`) follows that page. [Apple] In short:
- **One idea, a minimal number of shapes.** Find what captures the place and say it simply. No scenes,
  no lists with rows, no receipts or screens: "avoid replicating UI components".
- **Filled, overlapping shapes**, the ones behind partly see-through, which gives the depth. No
  outlines, no thin lines, no sharp corners; clearly defined edges, nothing feathered.
- **A plain ground**: one colour or a gradient that deepens downwards. The canvas need not be full.
- **No text**, except a brand's own letter (the B of Blueprint).
- Apple's shape is a superellipse, not a rounded square; Apple draws highlights and shadows itself, we
  imitate them once in the kit and never per icon.
Renk's own additions on top [Own]: first look at what the place already has in colour and mark (in the
app and on brooks-motors.com) and reuse an existing mark; it must pop ("niet soft en mattig"), pure
grounds, pure white; not every icon white and not every icon coloured; no dark variant; judge every icon
among Apple's own before showing it. The tool and its steps: `scripts/app-icons/` (README there),
`npm run icons`. More's first screen is a screen of these apps since 2026-10-14 (`(app)/more/page.tsx`, `APP_GROUPS`), the
PNGs in `public/app-icons/<place>.png` written by `scripts/app-icons/export.mjs` (its `CHOSEN` is Renk's pick per
place; Suppliers and Tools & guides are PROVISIONAL there until he picks). A red count only
where something waits on him.
- **Load the WebP, never the PNG, in the app's own screens** (Brooks 2026-11-03: "niet te groot geladen op
  telefoon"): `appIconSrc(icon)` from `lib/apps-catalog.ts` gives `/app-icons/<icon>.webp`, 180 px (60 pt x 3),
  about a sixth of the 240 px PNG (all icons 1.5 MB as PNG, about 0.4 MB as WebP). `export.mjs` writes both
  (`scripts/app-icons/webp.mjs`); the PNG stays only for apple-touch-icons and landing pages.
- **An opened folder is Apple's iOS 26 folder** (Brooks's screenshot, 2026-11-03): its name big and left
  (`text-large-title`), the apps on clear glass (`.folder-glass` in globals.css), very round corners. The Reach
  folder (`REACH_FOLDER`) also shows `(app)/more/reach-top.tsx` on top: the numbers of `lib/reach-glance.ts`,
  the same the Reach page shows.


## `md:` means width AND height (since 2026-09-14)

A phone held sideways is 852 wide and 393 tall, and used to get the Mac layout (sidebar,
second pane, toolbar) in 393px of height. So "desktop" is `(width >= 48rem) and (height >=
500px)`: globals.css redefines `md:` and `max-md:` with `@custom-variant`, the plain media
queries there and in `lib/appearance.tsx` repeat the condition literally, and JS reads
`DESKTOP_MEDIA` / `PHONE_MEDIA` from `src/lib/desktop-media.ts`. Never write
`matchMedia("(min-width: 768px)")` or a bare `@media (min-width: 768px)` again. An iPad is
744 tall at least, so it stays desktop; `sm:` (640px) is width-only and does apply sideways.
The one-screen decks (Home, /mine) cannot fit in 393px: garage-deck.tsx gives them a
standing phone's height under 500px tall and lets the page scroll.

## globals.css: keep the comment before a rule short and ASCII

Twice now (the discreet-mode rule on 2026-09-05, the showroom-photo rule on 2026-09-06) a plain
CSS rule vanished from the served stylesheet because the comment right above it was long and held
a non-ASCII character (box-drawing `─`, an em-dash). The build drops the rule silently. Write the
comment short and in ASCII, and after adding a rule to globals.css, grep the served chunk for the
selector before trusting a screenshot. And know the OTHER way a rule goes missing, found 2026-09-14:
the dev server (Turbopack, persistent cache) sometimes keeps serving the previous globals.css,
through a restart as well. A new rule was absent, later a changed value (9.5rem kept coming
back); both looked like the build dropping them, neither was. What brought the current file
through every time: one more real content change (a trailing newline). So: curl the served chunk,
and if it lags, append a newline and curl again before blaming a comment, a `max()` or a `calc()`.

## Discreet mode — tag internal money with `money-internal`, never branch a page

Renk shows customers his own app ("ik kan soms met klanten in mijn portaal kijken"), so since
2026-09-05 there is one switch — since 2026-11-20 the "Client view" row with a small switch at the foot
of the Mac sidebar (Brooks: "één knop ... links onderin ... schakelaar", `DiscreetSwitch sidebar`), the
row on /more on a phone — that sets a cookie (`lib/discreet.ts`), which `AppShell` turns into `data-discreet="1"` on
`.app-shell`. The rule is CSS (`globals.css`, `.app-shell[data-discreet="1"] .money-internal`): a
figure that is OURS and not the customer's blurs out and stops being selectable. So when you print a
margin, what a car has cost, an hourly rate, unbilled hours, a supplier or purchase price, put
`money-internal` on the element that holds it (a wrapper is fine). Do NOT tag what the customer may
see anyway — an asking price, a sale price, an invoice total, a retail shop price — and do not build a
second code path or hide the row: the layout must not jump when the switch flips with a customer
beside you. Tagged so far: the car page's money panel and Deal rows and sold price note, the sheet's
hourly rate, the part page's Suppliers & prices body, the shopping list's prices, Home's To order
prices, the Shop's "we pay" lines and its merge list. Anything new that shows internal money gets the class the day it is written.


# Forms are rows on cards, the Apple way (since 2026-10-14)

`mockups/forms-apple-way.html`. Renk on New work order: "dit soort menu's zijn wel heel erg invullend ... van
die boxes ... Het ziet er niet vet of mooi uit. Hoe zou Apple zo'n pagina inrichten?", then "Dit is super" and
"allemaal goed, afhankelijk natuurlijk van hoeveel info erop staat". So:
- **No box around a field.** A form is cards of rows (`(app)/form-rows.tsx`): `FormGroup` (a card, a heading
  above, one short line under it), `TextRow` (name left, value right, `suffix` for € and %),
  `TitleRow` (the name of the thing, large), `MenuRow` (a choice: "English ⌃⌄" close together, a ✓ menu from
  the row; Renk: "een Apple standaard dingetje"; its value button alone is `MenuButton`, for a row built
  elsewhere, e.g. the part page's Category, Type, Clients can, Sets "Add", 2026-12-11), `ToggleRow` (the iPhone switch), `NoteRow`, `LinkRow`,
  `NavRow` (a door, ›; `picked` = the row whose popup is open, blue like `PICKED_ROW`, 2026-12-11), `PickedRow` + `PickList` (a long list such as a car: it slides in within the same
  popup with ‹ and a search; never a `<select>` of a hundred cars). New work order and a work order's
  Settings are built from them; the other forms follow one at a time, each shown to Renk first.
- **One sheet.** `bottom-sheet.tsx` is only a wrapper of `sheet-shell.tsx` now. On a phone every sheet has
  the grabber; a popup that creates something has the round ✕ top left and the blue ✓ top right (iOS 26).
  It is pulled by its grabber or head only, rests at half (a `half` popup) and whole, closes from its lowest
  place; a tap stays a tap (`lib/tap-slop.ts`, 10px; a throw travels 60px). Little on it opens half, a form
  opens whole.
- **A tap stays a tap everywhere**: every drag waits for `TAP_SLOP` and measures from where it crossed it.
  Not drawing (a signature, the pen) and not two-finger zoom.


# Icons on a page of doors, never on a list of fields (since 2026-10-13)

`mockups/settings-hub.html`. Renk: "het is vooral voor de main settings page ... en daarna niet meer,
tenzij je een general settings page hebt", and of one colour for everything: "dan helpt het voor mijn
gevoel niet echt". A row that takes you to another place may wear an icon; a row that holds a value never
does. Built from `(app)/door-list.tsx` (`DoorList`, `DoorIcon`, `DOOR_LINE`): the app's Settings
(`/settings`, four groups: who, The workshop, Paper & money, The app; which row goes where and what it
wears is `LOOK` in that page, by address) and your account on top of Settings (`/settings/account`). The colour says what
KIND of door it is, seven tones in `DoorTone`, not one per row; a new door takes an existing tone. The
hairline between rows starts at the text. A car's Settings stays plain rows
(`vehicles/[id]/settings/settings-list.tsx`) with a field on top that narrows them as you type; do not
give a field an icon. Not done: the customer's /account, More on the phone, the Settings of a customer
and of a work order.
On a Mac the app's Settings is a Finder window like the Mac's own System Settings
(`mockups/settings-mac-columns.html`, Renk's two screenshots of it): `settings/layout.tsx` keeps the doors
in a `FinderColumn` (`settings-doors`, `settings-column.tsx`: a field that narrows the names, the picked row
blue, a dot where something waits) and the chosen page opens beside it; `/settings` itself is only what
stands there before a pick. The doors are ONE list, `settings/doors.tsx` (`settingsDoors`), for the phone's
page and the Mac's column; what a row says at its end is `settings/notes.ts`. The column is the owner's:
an editor on The Check or Import gets the page without it. Team & access and Raw archive mirrors live
outside the folder; Team & access wears the same column (`team/layout.tsx`), Raw archive mirrors opens
without it. **The large head (icon, name, sentence) stands only on `/settings` itself**: Renk, the same
day, on such a head on every page: "MacBook heeft dat enkel op de general page ... het is meer een
uitzondering dan een vaste regel". A page under it has its name beside the back pill (`SetPageHeader
toolbar`) and starts with `settings/settings-head.tsx`: the sentence on what is arranged there, small, and
a control of the whole page beside it. Workshop's fields are rows that save themselves (name left, value
right, a line under the group; on a phone the name small above the value); the other nine pages still have
their own forms.


Every button answers the pointer since 2026-10-12 (Renk on a Mac: "hij laat niet zien dat het een knop is ... nu is er 0 feedback"): Tailwind 4 gives a `<button>` the default arrow, so globals.css sets `cursor: pointer`, a slight shade on hover and a small press (`scale(.97)`) on every `button` and `[role="button"]`, at zero specificity (`:where`) so a component's own hover still wins; `.btn` keeps its own. A hand-rolled button needs nothing extra; do not add `cursor-pointer` per button.

**The press, as Apple (Brooks 2026-12-17, "waarom niet hetzelfde als apple doen"; board `/mnt/project-files/stijlgids/druk-feedback/`):** one answer per kind, all in globals.css, nothing per page.
- Filled button (`btn()`): darker on press, no shrink. Plain button or icon: dims to 0.6. Glass button (`glass-btn`, `map-glass`, `ROUND.nav`'s `glass-press`): swells to 1.06 and lights up (iOS 26 Liquid Glass).
- Row (a full-width button, a `flex`/`grid`/`block` link): greys like a Settings row, never shrinks. Text link, tab: dims to 0.55. Photo tile: may shrink a little (App Store card); that is PR 2's fold.
- Mac pointer (`@media (hover: hover)`), our own rule since native Mac rows show nothing: row link light grey, photo-only link lifts (scale 1.02 + shadow, iPad pointer lift), other links dim to 0.7, buttons shade. Live check: `style-audit.mjs` `no-press` reads hover on the Mac and is a must there too.
- Disabled: every button at 0.5, as `btn()`; a tap on one that says why shows the `Why` pill. Keyboard: the focus ring, and a row link lights up blue under it.


# A popup and the phone's keyboard (since 2026-10-14)

Renk, on New car on his iPhone: "als ik ging typen ... dan zag ik de foto's die er aan de achtergrond waren ... er weer onderdoor". iOS does not make the screen smaller for its keyboard in one fixed way: it scrolls the page behind until the field shows (the fixed popup rides up with it and the page shows under it and through the keyboard's glass), a little further every time, and with the page at its end the field stays under the keyboard. So `(app)/sheet-shell.tsx` does it itself, once for every popup: while the keyboard is up (the visual viewport well under the tallest it has been; `clientHeight` is no measure, iOS shrinks it only sometimes) the popup stands in the visual viewport, its own list scrolls the field clear of the edge (`reveal`), the page behind is not drawn (`html[data-popup-typing]`; nothing fixed can cover what iOS shows behind its keyboard) and is put back where it was when the keyboard goes. Seen on the iPhone simulator, light and dark, on the customer's To do popup. A dev server's hot reload with the keyboard open leaves the measure wrong: reload the page before judging. Chat's own field (`ComposerDock`) is a different piece and was not touched.

## Mails in dark mode (Brooks, 2026-11-01)

Gmail's apps (iOS/Android) and some Samsung/Outlook builds darken a light mail themselves and ignore `prefers-color-scheme`; a plain black logo then vanishes ("dubbel donker"). So: the black logo in a mail is a transparent PNG with a solid white halo (`public/brand/*-halo.png`, made with Pillow: dilate the alpha, fill white, paste the ink), and the white variant stays for clients that follow `prefers-color-scheme` (`blueprint-mail-layout.ts`). Never use a logo whose halo is nearly transparent. Check a changed mail the way a reader does: send a test mail to yourself (`blueprint-test-mails.ts`) and open it on the iPhone in Apple Mail AND the Gmail app with dark mode on; a picture of the logo on black is not a check. For many devices at once use Litmus or Email on Acid.

## The phone's top bar has a hard edge (Brooks 2026-11-15)

Where menu buttons and text sit at the top, the bar is solid paper to its own foot with one hairline once the page has
scrolled (`.top-scrim-short`): no fade, no blur ("daar gewoon geen fade-out", after seeing glass and a soft edge built).
The buttons wear the regular glass (`--material-*`, the same recipe as the bottom bar; `src/app/ui/README.md` section 13). A soft edge is only for a photographic page (the black scrim over a photo), and
may be tried once more on one very photographic page, nowhere else.

## A photo under the phone's bar stays clean (Brooks 2026-11-15)

A page whose photo runs up under the bar (`SetPageHeader onPhoto`, the photo marked `data-bar-photo="clean"`: the
Showroom's For sale card, `CarHero flush` on a car's page in the portal) puts no haze and no blur over the photo. The
bar's dots, pill and the page's name (`.bar-title-pill`) are liquid glass instead (`header[data-clean]` in globals.css, the one recipe for glass over a
photo: `--glass-photo-bg`, `-blur`, `-border`, `-shadow`; use these, never a new tint): the photo shows through, a lit top
rim, a soft lift, white signs in light and dark; the cells inside the pill stay flat (never glass on glass). Brooks on
the first flat grey version: "niet helemaal on point".
Once the photo has left, the bar is the hard paper edge again. A card above the photo (the portal's `.photo-nudge`)
switches the flush off, so the photo never slides under it. `data-bar-photo=""` keeps the old black scrim (stuck page, Apps wall).

## The phone's bottom bar is liquid glass (Brooks 2026-11-15)

`.bottom-pill` in globals.css floats over the page: white at 0.72 (dark: `rgb(30 30 30 / .68)`; a little more than the card's 0.6, because a browser that skips the blur at the top of a page would show the row under it as readable ghost text), `blur(24px) saturate(180%)`,
a 1px light rim and a soft shadow, the same recipe as the glass card on the website's homepage. Nothing sits under it: no
band, no fade, no solid foot (the old `.bottom-mute` is gone, both shells). Glass stays on floating controls and over
photos, never on lists, forms or text cards, and never glass on glass. Since 2026-11-15 that recipe is the kit's
regular glass (`--material-glass-*`, `MATERIAL` in `src/app/ui/material.ts`): the top bar's dots and pill, the Mac
toolbar's dots and every `.glass-btn` read the same tokens; a control on the page itself is the fill.

## Which popup, where, how big (Brooks 2026-12-16)

One question picks the kind; each kind has one place and one size. A new popup chooses a row, never its own height or spot. It opens from what was tapped (a button or tile: it grows out of it; a row on a phone: from below), holds the cursor in its first field or the composer, and shows its blue button without scrolling. CI `own-overlay` refuses a layer of its own.

| What is it | Use | Mac | iPhone | Example |
|---|---|---|---|---|
| Details of a chosen row, list stays visible | Inspector (`SheetShell side`, opt-in) | right, does not block | sheet | car owner, part, colour |
| Short task or question | Sheet fitted (the default since 2026-12-17) | middle card | as high as content | new, pick, registration status |
| Conversation or list to act on | Sheet `large` | wide middle card | to the safe area | proposal chat, shopping list, notifications |
| Something to look at | Sheet `cover` / Lightbox / `FULL_SCREEN` | full | full | document preview, photo, reader, wiring |
| Story from a tile | Zoom card (`zoom-card.tsx`) | grows from tile | grows from tile | VIN decode, service history |
| Up to 7 actions | `MenuPopover` | under the button | under the button | section menu, invoice |
| Yes/no, danger | confirm dialog (`confirm-store.tsx`) | middle | middle | delete |

Named full-screen exceptions (not popups): see `SYSTEM["own-overlay"]` in `scripts/design-system-rules.mjs`.

## Corners: one block that the others take (Brooks 2026-12-18)

Brooks: "een apart bouwblok waarin we die definities hebben, die worden dan opgepakt door al die andere bouwblokken". The block is `src/app/ui/corners.ts` + the rules in `tokens.css`; on the Bouwblokken page it is **Corners** (group Style). No block or page does its own corner sum.

| Rule | Where it lives | Checked by |
|---|---|---|
| Concentric: outer = inner + gap (`outerRadius`, `innerRadius`, class `concentric`) | `corners.ts`, `tokens.css` | live audit `concentric` |
| Corner button: offset = radius - size / 2 (`cornerOffset`, class `corner-button`) | `corners.ts`, `tokens.css` | live audit `corner-button` |
| Squircle: every `rounded-*` role gets `corner-shape: squircle` by itself, never a circle or pill | `tokens.css` | live audit `squircle-circle` (must) |
| Safe area: a fixed control on a phone edge uses `edge-top` / `edge-bottom`, `--home-bar` or `env(safe-area-inset-*)` | `tokens.css` | CI `own-edge-safe` |
| Text and the curve: side padding clears the corner arc by 4 px (`textInset(radius, boxHeight, textHeight)`) | `corners.ts` | live audit `text-in-curve` (look, measured on the line box, so a little strict) |
| Optical alignment: a glyph is centred on its ink (<= 0.5 px) | `icon-rules.ts`, `glyph-bounds.ts`, `round.ts` | live audit `off-centre`, icon-centre test |

A new block that has a rounded corner takes its numbers from here: a radius from the seven roles, a corner button from `cornerOffset`, nothing typed by hand (`own-radius`). `corner-shape` is Chromium 139+; elsewhere the plain round stays. A radius that is half the box (a circle) must be `rounded-full`.

## Corners: concentric, squircle, safe areas (Brooks 2026-12-18)

Four rules. Apple's own: a concentric corner is the container's radius minus the distance between the corners (SwiftUI
`ConcentricRectangle`, WWDC25 session 356); a capsule is half its height.

1. **Outer radius = inner radius + padding** for nested cards, popups, inputs and buttons.
2. **A round corner button**: offset from the edge = container radius − button size / 2, so its middle is the corner arc's
   own centre. Mac popup (`Shell`), inspector and zoom card all have radius 26 (`rounded-group`) and a 36 circle in a
   44 tap area, so 8 from the side and the top (tap area 4). Never a corner button on a radius it cannot sit in
   (18 − 18 = 0). The title sits on the buttons' middle line (head 52 high (`min-h-row`)).
3. **Squircle**: the class `squircle` (globals.css, `corner-shape: squircle`) beside the border-radius, on popup and card
   surfaces. Only Chromium 139+ draws it today; Safari and Firefox keep the plain round, which is fine. Never on a circle:
   a squircle turns a round button into a rounded square.
4. **Safe areas**: a fixed control along the screen's edge on a phone or PWA uses `env(safe-area-inset-top)` and
   `env(safe-area-inset-bottom)`.

Guarded by `src/app/(app)/sheet-corner-slot.test.ts` (radius 26, 4 tap offset, `squircle` on the popup surfaces).

## Block change = everywhere (Brooks 2026-12-17)

Every change to a shared block (tokens, `src/app/ui`, the fixed pieces above, `ai-rules/bouwblokken`) is applied to every place that uses it, in both shells and on the website. The only exception (Brooks 2026-12-17): he explicitly says "maak extra optie" or "uitbreiding"; then the block gets a separate variant, nothing else.
- Before building: grep the block's users; the sketch and the first report say "Dit verandert overal: <list>" and show one other screen as proof.
- PR: `## Raakt` opens with "Dit verandert overal: ..." (or "Uitzondering: extra optie, <Brooks date>", or "n.v.t."); CI `De 10` (`scripts/check-ten.mjs`) refuses a shared-file change without it.
- A look changed locally instead of in the block is a loose copy: the own-* ratchets in `check-design-system.mjs` and `check-twins.mjs` flag it and their baselines never grow.
- Website (Framer) and other apps (HomeSwipe, CHEF) take the change through `bouwblokken/` sync; a block change that is not synced there is not done.

## HIG patterns: a workbook, not a brake (Brooks 2026-12-18)

Brooks: the HIG shows what feedback etc. is expected and gives much to reuse, so we build faster. **Rule: before a new screen or behaviour, read our short summary of that pattern in `docs/agents/hig/<name>.md` (7 now: launching, onboarding, searching, undo-and-redo, feedback, entering-data, loading) and reuse the block that already does it; say which summary in the PR. Open the real page (`developer.apple.com/design/human-interface-guidelines/<name>`, JSON `developer.apple.com/tutorials/data/design/human-interface-guidelines/<name>.json`) only when the summary lacks the case or is over 6 months old; a new pattern gets a new summary (max 15 lines, with link).** Take what helps us, leave the rest. Audit below = code read 2026-12-18, not a live walk.

| Pattern | Apple says | We do | Gap / next |
|---|---|---|---|
| Launching | Launch instantly; launch screen = first screen, no text/logo/ads; splash only at the start of onboarding; restore previous state | Plain paper splash PNGs per iPhone size, no B (#1409); `scripts/make-splash.mjs` | Never bring a logo screen back. Check state restore (scroll, last tab) per shell: open |
| Onboarding | Fast, fun, optional; teach by doing; contextual tips over one long flow; skippable tutorial not repeated but findable; permissions when needed; ratings/purchases only after use | `ui/coach-tour.tsx` first-visit tours (once, `User.tou`), `docs/agents/coming-in.md` | Keep tours skippable and re-findable in Settings; no licence text in the flow; ask a permission at first use of the feature |
| Searching | One clear place; show scope (placeholder/title); recents + suggestions; clearable history; search = filter in a list | `SearchField`, `search-start.tsx` (6 recents on device only, Clear, suggestions, both shells), `FieldList` | Scope in the placeholder of every list search; one search for everything stays the goal |
| Undo and redo | Predict the result with a short label ("Undo Name"); show the result; many steps; no own gestures; buttons only when needed | `showUndo` / `UndoBar` (`ui/undo-toast.tsx`, 27 callers) after move, split, delete | Bar text already says what happened ("X is back"); the Undo button's screen-reader name is now "Undo: <that text>" (HIG "Undo Name"). Open: scroll to / flash a restored item that is off screen; no redo/shake on web |
| Feedback | Match the weight to the news: status passive near the thing; alert only for critical, ideally actionable; warn only for unexpected irreversible loss; confirm only important success; say why a command can't run; use more than colour | Press/hover on all tappables (#1875/#1882), Why pill on a disabled button, `ConfirmStore` with `danger`, `DoneTick`, `money-internal` | Don't confirm expected deletes with an alert when Undo exists; every "nothing happened" gets a line saying why |
| Entering data | Prefill from the system; label clearly; secure field for secrets, never prefill a password; pick over type; paste/drop; validate as you type; Next only when required data is in | `TextField`/`TextRow`, VIN/plate scan, RDW prefill, `inputMode`/`autoComplete` in 175 files, `FieldList` | Validate inline (not on submit) in long forms; disable Next until required fields are in and say what is missing |
| Loading | Show something at once; placeholders; let people do other things; say it loads, how long if known (determinate vs indeterminate) | `ProgressView` (the one Apple spinner, CI `own-spinner`), `ui/skeleton.tsx`, `FormBusy` | Audit 2026-12-18: no bare "Loading…" text left (every "Loading…" is the screen-reader label of `ProgressView`; model viewer and dealer popup moved to it). Skeleton only where the layout is known; long jobs (scan, upload) use determinate progress |

Order of work (one small PR each, in the existing look): 1 Loading text → ProgressView (done); 2 Undo label (done) + restored-item cue; 3 inline validation + Next gating; 4 launch state restore check. A new look goes to the coordinator as one picture first.
