# Design system: what is fixed, what is free, which block

Fixed: tokens, blocks, press areas, contrast, and what Brooks turned down. Free: composition, hierarchy, imagery and rhythm of a
screen; make those as good as you can. Measures, colour, button kinds and materials are explained once in `src/app/ui/README.md`;
this file says which block exists, when, and what goes wrong. How to design a screen: skill `brooks-apple`. The code and `/settings/design` win over both.

## Apple's design principles decide a conflict (Brooks 2026-12-18)

[HIG, Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles). When two blocks or rules disagree, come back here.

- **Purpose**: create value, keep focused. **Agency**: stay out of the way, easy to skip, help people recover (Undo).
- **Responsibility**: be open about what happens and why, collect only what is needed. **Familiarity**: known concepts, consistent behaviour, clear feedback.
- **Flexibility**: accessibility from the start, every input method, each platform with intention. **Simplicity**: only what is necessary, clear hierarchy (not minimalism).
- **Craft**: iterate, maintain. **Delight**: a defining moment, never decoration.

## A change travels (Brooks 2026-12-17)

- This app repeats its patterns in two shells. A change to one page is usually incomplete: grep the pattern (component, class, copy) in `(app)` and `(portal)` and change every real match.
- A change to a shared block reaches every user of it. The PR's `## Raakt` opens with "Dit verandert overal: <list>" (CI `De 10`). Only Brooks's "maak extra optie" makes a variant.
- Fits: use it. Almost: extend the block. Missing: build it in `src/app/ui`, draw it on `/settings/design`, add a line here and in `scripts/kit-twins.json`.
- A place that must differ carries `// own-ui: <why, Brooks yyyy-mm-dd>` on the line above.
- Other apps get the block through the sync (ai-rules `bouwblokken/`); the website (Framer) is changed by hand, published only with Brooks's yes.

### The checks (all ratchets: a baseline only goes down)

- `scripts/check-design-system.mjs`: the `own-*` rules, listed in `design-system-rules.mjs`. A new rule belongs to one block of `BLOCKS` in `src/lib/building-blocks.ts`.
- `scripts/check-twins.mjs`: two components that look alike for 72% or more; `--report` lists pairs from 50%. `check-kit-twins.mjs`: every ui file has a line `twin:`, `app-only:` or `todo`.
- `scripts/check-variant-slots.mjs`: every variant of a block offers the same slots, or says why not in `except`.
- `src/lib/style-guide.test.ts`: button kinds and text sizes.

## The style guide: the few looks a piece may have (Brooks 2026-12-04)

Picture: `/mnt/project-files/stijlgids/`. A new kind or size needs Brooks's yes.

| Piece | Looks | From |
|---|---|---|
| Text button | primary (one per screen), small primary in a row, secondary grey, tinted (the likely step among small ones), danger red. Cancel is plain blue text. Fixed extras: `blueprint`, `pay` (black, checkout only), `whatsapp` + `mail` (the pair that reaches us), `onCover` / `onCoverQuiet` | `btn(kind, small)` |
| Round button | bar 44, over a photo or map 40, everywhere else 36, in a row 28 (press 44) | `ROUND`, `RoundButton`, `RoundLink`, `CornerButton` |
| Picked | blue: row, chip, white raised segment, photo tick, round tick in a long list, tile with a blue edge. Agreeing is green. On a path only the last pick is blue, earlier ones grey. The iPhone bar: grey pill with blue sign | `PICKED_ROW`, `PICKED_TABLE_ROW`, `CHIP` / `CHIP_ROW`, `SEGMENTED`, `TILE_TICK`, `ROW_TICK`, `CHOICE_TILE`, `AGREE_BOX`, `finderRow("path")` |
| Switch | in a list row only | `ToggleRow`, `SWITCH` |
| Icon | one drawn set; Kees is always his green lamp (`DrawnKees`) | `(app)/icons.tsx` |
| Text | the seven sizes of `tokens.css`; numbers, codes and prices in Plex Mono (`font-mono`), Taurus only in the logo | `text-large-title` ... `text-caption`, `text-display`. New look (`LOOK_NEW`, sizes of the approved picture, Brooks 2026-12-23): `text-page` (the page's name in the phone's button row), `text-name`, `text-block`, `text-lead`, `text-row`, `text-fact`, `text-minor`, only inside `.look-new` |
| Glass | on what floats; clear glass only over a photo; a fill on the page; never glass on glass | `MATERIAL` |
| Product photo tile | white card, or a backdrop tile in the photo's own ground (`backdropOf`); the shop's choice between the two is still Brooks's | `ui/backdrop.ts` |

## Values as text

One helper each; never `toFixed`, `toLocaleString` or `Intl.NumberFormat` in a page.

| Value | Helper |
|---|---|
| Money: sign BEFORE the figure, "€ 37.500" (Brooks 2026-12-19), £ and $ too | `money()`, `euroAmount()`, `withEuroSign()` in `lib/format.ts`; `carPriceIn()` in `lib/price-locale.ts`; `fmtEur()` / `withCurrencySign()` in `lib/work-order.ts`; a stored price line `priceTagText()`; in a field `TextRow prefix="€"`. A price from the website keeps the website's text |
| A price stored ex VAT | `ui/vat-price.tsx` (`useVatPrice` + `VatSwitch`) |
| Date, time | `localeDate()`, `localeTime()` |
| Plate, VIN | `plateText()`, `vinText()` |
| A car's name | `lib/vehicle-name.ts` |
| Archive title and counts | `displayTitle`, `countOf` in `lib/archive-title.ts` |

Our own money (margin, cost, hourly rate, unbilled hours, purchase price) wears `money-internal`, so Client view (`lib/discreet.ts`)
blurs it without moving the layout. Not what a customer may see (asking price, invoice total). Never a second code path.

## Measures that are easy to get wrong

- Corners by role: `rounded-sm` badge, `rounded-lg` chip, `rounded-field` field, button, small photo, `rounded-card` tile, photo, popover, `rounded-tile` big tile, `rounded-panel` panel, `rounded-group` card of rows, `rounded-t-sheet`, `rounded-full`.
- Widths: `max-w-tag`, `max-w-cell`, `max-w-name`, `max-w-label`, `max-w-popover`, `max-w-card`, `max-w-sheet`, `max-w-column` (reading and forms), `max-w-wide`, `max-w-page`. Between two: the wider one.
- Rows `min-h-row md:min-h-row-mac`. Spacing from the step scale, never `p-[15px]`. Shadows `shadow-panel` ... `shadow-deep`. Colour by role, alpha as `ink/NN` or `color-mix()`.
- Layers `z-(--z-NAME)`. A menu that must rise above a sheet is drawn in `body`: a sticky parent with its own z-index holds it under.
- Motion: `--ease-*`, `--dur-*`; keyframes live in `ui/motion.css`. Reduced motion follows by itself.

### Corners (Brooks 2026-12-18): `ui/corners.ts` + `tokens.css`, no sums in a page

- Concentric: outer = inner + gap (`concentric`, `outerRadius`, `innerRadius`). A box between a card and its buttons: the larger of card - gap and button/2 + padding (`corner-holds`, `boxRadius`), plain round, no squircle.
- A corner button sits on the arc's own centre: offset = radius - size / 2 (`corner-button`, `cornerOffset`). Popups have radius 26 with a 36 button in a 44 press: 8 from the edges. Never on a radius it cannot sit in.
- Every `rounded-*` role is a squircle by itself (Chromium 139+, elsewhere plain round); a circle or pill never is, so half-the-box is `rounded-full`.
- Safe area: `edge-top`, `edge-bottom`, `--home-bar` or `env(safe-area-inset-*)` (CI `own-edge-safe`).
- Text clears the curve by 4 px (`textInset`); a glyph is centred on its ink, at most 0.5 px off.

## Which popup (Brooks 2026-12-16)

One question picks the kind. It opens from what was tapped, holds the cursor in its first field, shows its blue button without scrolling. Every sheet closes on Back (`usePopupStep`).

| What is it | Use | Mac | iPhone |
|---|---|---|---|
| Details of a picked row, list stays | `SheetShell side` | inspector right, page usable | sheet |
| Short task or question | `SheetShell` (default, fitted) | middle card | as high as its content |
| Conversation or list to act on | `SheetShell large` | wide middle card | to the safe area |
| Quick pick | `SheetShell half` | middle card | half the screen |
| Something to look at | `SheetShell cover`, `Lightbox`; `FULL_SCREEN` for a piece that must stay mounted | full | full |
| A thing from a shelf, one by one (product, manual, wheel, paper) | `ShelfOpen` + `BookCard`: check this FIRST for anything opened from a tile or list | grows from the tile | same |
| Tool or story from a tile | `ZoomCard` (`wide`, `side`, `onBack`) | grows from the tile | page with a back step |
| Up to 7 actions | `MenuPopover` | under the button | same |
| Yes / no, danger | `useConfirm`, never `confirm()` | middle | middle |

- A photo tile grows into what it opens; a plain button or row does not (sheet from below, card fades in). Details: `growing-cards.md`.
- A small popup has Close + its blue button at the foot (`action.alt` for a two-answer one); a full one ✕ / ✓ on top. Grabber and ✕: house rule 4.
- `SheetCorner` puts a card's own button beside its ✕. Title `SHEET_TITLE`. Choices inside: `ActionGroup` + `ActionRow`, never full-width pills.
- A sheet pulled by the finger uses `ui/sheet-drag.ts`; no thresholds of its own.
- With a phone's keyboard up, `sheet-shell.tsx` keeps the popup in the visual viewport and hides the page behind. A hot reload with the keyboard open leaves that measure wrong: reload before judging.
- Full-screen pages that are no popup: `SYSTEM["own-overlay"]` in `design-system-rules.mjs`.

## The blocks

Check this list before writing UI or logic. "Never" = never a copy in a page.

### Page and navigation

- **Header, back**: `SetPageHeader` (`(app)/page-header-store.tsx`), drawn by `mobile-top-bar.tsx` and the Mac toolbar. One round ‹ (`CornerButton kind="back"`, `RoundLink`); never "‹ Back" text. `titleAction` = the name opens a popup, `titleMenu` a menu, `titleHref` a page; `pinned` = small title at once; `toolbar views` = a switch in the bar.
- **Back keeps the place**: `(app)/scroll-memory.ts`, `useUrlChoice`: a pick lives in the address.
- **Mac strip and focus pages**: `(app)/place-strip.tsx`; a page without bars is named in `FOCUS_PAGES` (`(app)/nav-data.ts`).
- **Place signs, handwriting**: `PlaceIcon`, `ui/hand-label.tsx`, `(app)/hand-bar.tsx`. A new word in `ui/hand-words.ts` only after a blind reading test. **An app's own places**: `(app)/app-tabs.tsx`.
- **Frame**: `FRAME` holds side margins and the room under the last row; no `pb-24`, `min-h-screen` or `100vh`. `BLEED`, `FORM_COLUMN`, `FORM_TWO_COLUMNS`, `PANE_TWO_COLUMNS`, `PAPER_AND_SIDE` + `SIDE_COLUMN`.
- **List beside its page (Mac)**: `(app)/list-detail.tsx` `ListDetail` (pick in `?f=`), `SplitWindow` + `SplitRow` (a folder of pages, as System Settings), `finder-column.tsx`, `finder-view.tsx`.
- **Doors**: `(app)/door-list.tsx`: `DoorList`, `DoorGrid` (the quiet rest). An icon stands on a door, never on a field; its colour is the kind (`DoorTone`), not one per row. A large head with icon and sentence only on `/settings` itself.
- **Sidebar**: `(app)/sidebar-frame.tsx`. **A to Z**: `(app)/letter-index.tsx`. **Text size of a list**: `TextSizeScope`.
- **Owner | Client**: `lib/owner-client-views.ts`; Client is her own page with `?preview=1` and `PreviewNote`.

### Search and lists

- **Search**: a list page always has `TuckedSearch` (or `TuckedFilter`) on top on a phone; other pages have none and are pulled down (`pull-to-search.tsx`); never both. Mac: the toolbar's one field (`SetPageSearch`). In a popup `SearchField`. Its results: `ui/field-list.tsx` (`FieldList`, `FieldListRow`, `FieldListPhoto`) over the page, which stays put.
- **Long list**: `lib/use-growing-list.tsx`, `.draw-when-near`; photos `loading="lazy"`. **Pick a car**: `lib/car-pick-list.ts`. **Merge duplicates**: `ui/merge-pick-list.tsx`.
- **Type straight into a list**: an always-open empty row at the end; Enter adds and the cursor stays. Never a field behind a button.
- **Row extras**: hairline `row-line` / `row-line-text`, `ROW_TEXT`, `ROW_COUNT`, `BADGE`, `FoldRow`, `ShowMore` (a history: `limit={4} scroll`, 10 rows at most, older ones by search; Brooks 2026-12-22), `swipe-row.tsx`, `RowMenu` (a ⋯ in a clipped list), `HoldCopy`.
- **What waits on you**: `TodayNotices` fed by `today-notices.ts`: a low row per thing under its car's photo, people first, the rest in "N can wait". A new wait adds `facts` and `vehicleId`, not a list.
- **A car as a photo**: `CarTile` in `CAR_GRID` (Home, Cars): nothing on the photo; ring, state and dots in the text; edge orange = our turn, red = advert wrong.

### Forms

- **Cards of rows**, no box around a field: `(app)/form-rows.tsx` (`FormGroup`, `TextRow`, `TitleRow`, `MenuRow`, `SelectRow`, `ToggleRow`, `NoteRow`, `LinkRow`, `NavRow`, `PickedRow` + `PickList`, `DetailRow`). Up to 7 choices open as a menu, more as a list with search. Outside a row: `PullDown`, never a raw `<select>` of 7 or fewer.
- **Saving**: `app/auto-save.tsx`, `app/auto-form.tsx`; going up: `app/form-busy.tsx`. **Count**: `CountStepper`. **File**: `FilePick`. **Wrong**: `<FormError>` under the form, `showError()` without one.
- **Menu**: `MenuPopover` in `app/chat/hold-menu.tsx` (hold, right-click or button); a page's own items through `CornerMenu` / `menuRows()`.
- **Steps**: `Steps` (`segments` phone, `line`, `list` Mac).
- **Keyboard**: `lib/keyboard.ts`; every bar at a phone's foot says `data-kb`: `ride`, `float`, `hide`, `layer`, `sheet` or `mac`. Never `visualViewport.height` in a page.
- **Speaking**: `useDictation()` + `MicButton` or `ListeningKees`, `HeardWords`, `VoiceWave`. Never a red mic.

### Feedback and waiting

- **Busy**: `ProgressView`; a page that loads is its skeleton (`ui/skeleton.tsx`; a new `loading.tsx` re-exports `page-loading.tsx`); Claude thinking is `ThinkingWipers`. Never the B as a loader, never a bare "Loading…". Waits of many seconds may show `DidYouKnow`.
- **Undo** after a move, split or delete: `showUndo`. **Copy**: `CopyButton`, `useCopy`, `copyText`. **Empty**: `EmptyState`. **Stuck**: `app/stuck-page.tsx`.
- **Report a screen**: `FeedbackTab`, once in `staff-chrome.tsx`.

### Photos, drawings, 3D

- **Small picture**: `smallImage(url, 160 / 320 / 640 / 1080)`, never the full file in a small box. **A part's photo** `PartPhoto`, **a car's in a row** `CarThumb`, **a model's** `ModelPicture`, **a Mini in a colour** `MiniThumb`, **a person** `PersonPhoto`, **file gone** `StandInImg`, **one fact on a photo** `PhotoTag`.
- **Look closer**: `QuickLook` (tap on a row's photo, hold, right-click; `HoverPeek` on the Mac), `Lightbox`, `usePhotoZoom` + `PhotoPane`. **Straighten**: `StraightenPhoto`, offered, never applied by itself.
- **Parts taken apart (drawing or 3D kit) with their list**: `PartsView`. **A kit in 3D**: `KitStage` in its stage slot; shapes and parts list per kit in `src/lib/kit-3d/` (example: brakes), door on the set's page `parts/[id]/kit/kit-door.tsx`. On a page beside choices: `inPage` + `shape`, a changed choice swaps the parts and keeps her angle (example: `/shop/exhaust`, `kit-3d/exhaust.ts`). Draw every part from several product photos; a torque only with its book. **Drawing with numbers**: `TapDrawing`; a part on its drawing: `ui/drawing-crop.tsx`. **Where a number sits**: `NumberSpotsPanel`.
- **Map**: `MapFrame` + `MapZoom`. **Canvas**: `CanvasStage`, `CanvasPanel`, `CanvasControls`, `CanvasInfo`, `ViewSwitch`; phone `ScreenLayer`; a drawing with panels `DrawingStage`.
- **3D**: `ModelViewer` (customers turn only the coarse copy), `WheelTurn`, `tyreMesh`, `OnTheMini`. three.js loads after the picture and is disposed on close.

### Cars, papers, work

- **Car's top** `CarHero` (customer: `CarPass`); **customer's cars** `CarsCard`; **contract as a row** `ContractRow`; **papers that matter most** `PaperHero`; **timeline** `TimelineRow` in `timeline-rail.tsx`; **printed part's versions** `PrintTimeline`; **weeks ahead** `week-timeline.tsx`; **car from above** `CarTopView`.
- **A paper she signs**: words in `lib/contract-sheet.ts` (page and PDF draw it), look in `s/[token]/a4-paper.tsx`, `PaperZoom`, `FillBar`, `AgreeSheet`. Free blocks: `PaperBlock`, `PaperAddBlock`, `PhotoPicker`; legal blocks never come off.
- **A stack of papers**: `StackScan`; rules in `lib/paper-stack-plan.ts`. **Papers rule**: a paper the car can still be signed over or exported with (kentekencard, tenaamstellingscode, deel II, export papers) is never kept (Brooks 2026-11-21).
- **Options on a part**: `PartModeSwitch` (In / Out / Client picks), `ChoiceTiles`, `ExtraSwitch`; "Replaces" is a minus line (`pricedByProducts` in `lib/sheets.ts`).
- **Sets**: sums in `lib/set-tree.ts`; the shop goes step by step (`store/store-set.tsx`, questions are Brooks's words, empty stays empty). `ui/set-list.tsx` is the approved list for work orders, not used yet. A set in a set keeps its own choices, never flattened.
- **Ignition**: `VerdictCard`, `ignitionFields` + `ChoicePopup`, `lib/ignition-set.ts`.
- **Order**: `OrderCard` + `OrderRow`; bag and checkout `ui/order-lines.tsx`.
- **Money logic**: `lib/paywall.ts` (selling an app or document), `lib/invoice-code-link.ts`, `lib/invoice-read.ts`. **Two cars that are one**: `lib/car-merge.ts`, `lib/car-twins.ts`. **Watermark out of a PDF**: `lib/pdf-watermark.ts`, `lib/scan-watermark.ts`.

### Chat and Kees

- `ui/chat-kit.tsx`: `ChatBubble` (the last of a run has the tail; `more` = one of the same side follows), `ChatBar` + `BAR_FIELD` + `SendCapsule`, `NativeComposer`; list `ChatListRow`. A page never writes the class `bubble`.
- Compared with Apple's Messages kit: no blue unread dot (we show the count and the wait) and no centred avatar capsule, on purpose.
- An answer from Claude `RichAnswer`; what Brooks wrote, in her language `app/own-text.tsx`. A question at a page's end: `QuestionList` then `AskCard`, only when someone is reachable (`reachableNow()`).

### Archive and guides

- `ArchiveDoors`, `ArchivePicker` with `lib/archive-list.ts`; `ArchiveContents` (from 5 chapters), `StoryFlow` / `PictureChapter`, `ReadOn` (the ending of every reading page), `FactoryPublications`, `SendCopyForm`, `src/app/ref-folders/`. Links come from data (`lib/archive-related.ts`), never a guess. More: `archive-and-library.md`.
- A guide as steps: `GuideLayout` in `lib/guides.ts`. A place's card: `PlaceHero`, `PlaceActions`, `LinkTiles`. A public link: `ShareLinkButton`. A page from claude.ai: `(app)/app-frame.tsx` (`apps.md`).

## How a control answers (Brooks 2026-12-09 / 12-17)

Each behaviour lives in one piece; a page adds nothing.

- **The press, as Apple** (globals.css): a filled button darkens, a plain button or icon dims, glass swells and lights up, a row greys, a text link dims, a photo tile may shrink a little. Mac pointer: rows light grey, a photo lifts. Disabled is 0.5.
- Copy becomes "Copied ✓" in place. Make, Send, Publish: spinner, then a tick inside the button at the same width (`BusyLabel`, `useBusyState`).
- A grey button says why on a tap (`Why`, `action.why`). A switch has a small spring. A list unfolds under its field.
- A torque is `<Torque>203 Nm</Torque>` (`ui/torque.tsx`), never bare text: dotted line, point or tap shows the other unit; `inRow` inside a tappable row; it also finds torques in a sentence.
- A tap stays a tap: drags wait for `TAP_SLOP` (`lib/tap-slop.ts`), except drawing and two-finger zoom. Shared motion: `lib/gesture.ts`, `edge-back.tsx`.
- Not built: shake on a wrong code, hold to confirm for danger without Undo. Turned down: slide to confirm.

## The phone's bars (Brooks 2026-11-15)

- Top: solid paper with one hairline after scrolling; he turned down fade and blur there.
- A photo under the bar stays clean: `onPhoto` + `data-bar-photo="clean"`, controls and name in liquid glass from `--glass-photo-bg` and its family. Once the photo is gone, the paper bar is back.
- Bottom: `.bottom-pill` floats in glass with nothing under it: no band, no fade.

## Pitfalls that cost us time

- **`md:` is width AND height** (a phone on its side is 852 x 393): `DESKTOP_MEDIA` / `PHONE_MEDIA`, never a bare 768px query. `sm:` is width only.
- **globals.css**: a long or non-ASCII comment above a rule made the build drop that rule. And the dev server can serve an old stylesheet: curl the chunk, and if it lags, make one more content change.
- **App zoom** does not scale `vh`, `dvh`, `vw`: write `var(--dvh)`, `var(--dvw)`.
- **Mails in dark mode**: Gmail darkens a light mail itself, so the black logo carries a solid white halo (`public/brand/*-halo.png`). Check in Apple Mail and Gmail on the iPhone, not on a picture.
- **App icons**: one idea in few filled, overlapping shapes on a plain ground, no text, no outlines, judged among Apple's own. Tool: `scripts/app-icons/`. In the app load the WebP (`appIconSrc`). An open folder is `.folder-glass`.

## HIG patterns: a workbook, not a brake (Brooks 2026-12-18)

Before a new screen or behaviour, read our summary in `docs/agents/hig/` (launching, onboarding, searching, undo-and-redo, feedback,
entering-data, loading) and reuse the block it names. Open Apple's page only when the summary lacks the case or is over 6 months old; a
new pattern gets a new summary of at most 15 lines. Still open: scroll to a restored item that is off screen, check inline in long
forms and say what is missing before Next, restore scroll and tab at launch.
