# The building kit (`src/app/ui/`)

> **The idea behind every piece** is Apple's [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)
> (Brooks 2026-12-18): Purpose, Agency, Responsibility, Familiarity, Flexibility, Simplicity, Craft, Delight. Short version and what each
> means for us: `docs/agents/design-system.md`, top. A new piece or a conflict between two pieces is settled there.

How every screen of the Brooks app is built. Brooks, 2026-10-15: "als ik ergens één dingetje aanpas, dat hij
het dan ook ergens anders aanpast", and "het is vooral voor jou, hoe bouw jij? Maar het moet wel gestructureerd
zijn". So: read this before you draw anything. Every subject below has its **one** piece, its rules, and a check
in CI (`scripts/check-design-system.mjs`) that fails when a page builds its own copy. The live sheet is
Settings > Building blocks (`/settings/design`): every piece drawn by the real component.

Import from `@/app/ui` (the door, `index.ts`). If a piece almost fits, extend it (a prop, a variant) here;
never copy it into a page.

| Subject | The piece | Check |
|---|---|---|
| 1. Measures | `tokens.css` | the others |
| 2. Colour | tokens in `globals.css` | own-colour |
| 3. Buttons with a word | `btn()`, `BTN` (`button.ts`) | own-button |
| 4. Round buttons, text in a circle | `ROUND`, `RoundButton`, `RoundLink`, `TEXT_CIRCLE` | own-round-button, own-text-circle |
| 5. Icons | `(app)/icons.tsx`, `ICON` (`icon-rules.ts`) | own-icon |
| 6. Selected | `CHIP`, `PICKED_ROW`, `SEGMENT_ON`, `ROW_TICK` (`selected.ts`) | own-selected |
| 7. Page frame and header | `FRAME`, `BLEED`, `SetPageHeader` | own-frame, own-foot |
| 8. Popup | `SheetShell` and its wrappers; a full-screen page `ScreenLayer`; a piece going full screen `FULL_SCREEN` | own-overlay |
| 9. Search | `SearchField` | own-search |
| 10. Forms | `form-rows.tsx` | (house rules) |
| 11. Empty | `EmptyState` | own-empty |
| 13. Materials | `MATERIAL` (`material.ts`), `--material-*` in `globals.css` | (review) |
| 13b. Scroll edge | automatic behind the phone tab bar (`[data-bottom-chrome]::before` in `globals.css`); a new floating bar needs no code, only `data-bottom-chrome` and a direct `.hand-bar` | (review) |
| 16. What waits on you, on one thing's page | `WaitsOnYou` (`waits-on-you.tsx`) | (review) |
| 14. Done, with Undo | `showUndo`, `UndoBar` (`undo-toast.tsx`); `UndoHost` once in staff-chrome.tsx | (review) |
| 15. Order summary (bag, checkout) | `OrderLine`, `OrderLines`, `OrderTotals`, `PickOneRow`, `PayBar` (`order-lines.tsx`) | (review) |
| 12. Text size (whole app) | `TextSizeCapsule`, `useTextSize` (`text-size.tsx`) | (review) |

## 1. Measures

`tokens.css`, a Tailwind `@theme`, so each measure is a class. A page writes the class, never the number.

- Pressing: `size-hit` 44. Anything a finger presses reaches at least this (a small button through
  `ROUND.small`'s invisible layer).
- Round buttons: `size-btn-nav` 44 (the phone bar's navigation: back, bell, Settings; `ROUND.nav`), `size-btn` 40
  (a glass circle over a photo or a map, `ROUND.bar`), `size-btn-round` 36 (everywhere else, and a page's corner
  buttons in the phone bar's capsule, the toolbar), `size-btn-small` 28 (in a row), `h-btn-mac` 32 (Mac toolbar).
- Buttons with a word: `--spacing-btn-text` 36, `--spacing-btn-text-small` 30. Chips: `h-chip` 32.
- Motion: `--ease-move` (travels, grows, is pressed) and `--ease-fade` (colour, opacity); Tailwind's transition
  classes take move by default. Never a curve of a page's own; the style audit reports it (`odd-curve`).
- Icons: `size-icon` 16 (beside text), `size-glyph` 22 (round bar button), `size-glyph-back` 30 (the back chevron in it), `size-glyph-sheet` 17 (popup head).
- A shop row: `min-w-row-name` 120 (the name beside its price), `max-w-price-col` 92 (the price column on a phone).
- Frame: `px-gutter` 16 / `sm:px-gutter-wide` 24, `pt-page-top` 24 / `sm:pt-page-top-wide` 32.
- Type (Brooks, 2026-12-17: "Eén letterschaal", Apple's Dynamic Type; phone / Mac pixels): `text-large-title` 34 / 34, `text-title` 22 / 20
  (every bold line from 18 to 22), `text-body` 17 / 15, `text-subheadline` 15 / 13, `text-footnote` 13 / 12, `text-caption` 12 / 11, and
  `text-display` 64 (the shop's Mac title). Size and line height only; weight stays with the page's `font-*`. Text is SF Pro
  (`font-sans`), numbers, codes and prices Plex Mono (`font-mono`), Taurus only in the logo. Never `text-[13px]` or `text-sm`: CI
  `own-text-size` counts both; 3 flagged Hero numbers stay (`own-ui: Hero`). The Mac keeps nearly today's sizes on purpose (Apple's 13 pt Mac body is too small for this app).
- Motion: `ease-sheet` and `--ui-sheet-ms` 300ms for every popup.
- Inspector: `--ui-inspector-w` 440, the Mac inspector's width to start (dragged 320 to 560, remembered).

- **The size rule** (Brooks, 2026-10-28, `hit.ts`): 44 is the press, not the look (Apple HIG; WCAG 2.5.8 floor
  24). Top navigation (back, menu, a header corner) looks 40-44. A control in a bar, row, chip, segment or toolbar
  looks 28-36 and presses 44 through `HIT` (or `HIT_Y` when its neighbours sit close left and right; `HIT_Y_24`
  for one that looks 24; `HIT_Y_44` for a small word link or text button of any height, `HIT_44` for a small icon control: both press at least 44 high without growing the row), never under 24. On a Mac the small text buttons of globals.css press 28 high and 32 wide. Only something that presses under 24 grows where you can see it. Never
  make a bar or row control look 44. A search field, a small text button and a summary line press 44 on a phone
  and 28 on a Mac by themselves (globals.css); a map pin by its class `map-pin`.

Want every button bigger? Change the token. Never one page.

## 2. Colour

One name per role, light and dark (`globals.css`): `bg-paper` the page, `bg-card` a card, `bg-sunken` a field,
`text-ink` text, `text-stone-brand` secondary text, `border-line` / `border-sep` edges, `bg-brick` /
`text-brick` the accent, `text-danger`, `text-success`, `text-warning` (status as text, house rule 8). No hex
in a class or a style. Secondary text is never faded further (`text-stone-soft` is a miss).

## 3. Buttons with a word

`btn(kind, small?)`: five kinds, one look each.

- `primary`: the one filled blue button of a screen, the step the screen is for. **One per screen.**
- `secondary`: grey fill, a second way beside it.
- `quiet`: a hairline, Cancel, Not now, a minor action.
- `danger`: red word, delete or remove; it asks first (`useConfirm`).
- `blueprint`: the website's Blueprint pill (ink, IBM Plex Mono, an arrow at the end). Every "Make it a Blueprint"
  wears it, always (Brooks, 2026-11-10); where it stands on its own, on `BLUEPRINT_PAPER` (the drafting grid).

Rules: a word says what happens ("Send the invoice", not "OK"). Save, Add and Done sit top right in the bar
(`SetPageHeader action`), never at the foot of a form (house rule 4). A button with only an icon is a round
button (section 4), never a `.btn`. Disabled: the `disabled` attribute, the kit fades it. Every button already
answers the pointer (hover shade, a small press) from `globals.css`: add nothing per button.

## 4. Round buttons

`RoundButton` / `RoundLink` (`label` is required: it is the aria-label), or `ROUND.*` on an element of your
own. Tones: `bar` (glass, the phone's bar), `sheet` / `sheet-accent` (a popup's ✕ and ✓), `plain` (grey, on a
page), `accent` (blue, add or start), `small` (in a row), `mac` (the toolbar).

**Exactly in the middle** (Brooks, 2026-11-20). What sits in a circle sits in its true middle, measured on the
ink, at most 0.5 px off. An icon from `icons.tsx` already does (each is drawn in the middle of its grid, CI
`icon-centre.test.ts`). Text in a circle (initials, a step number, a count, ✓) adds `TEXT_CIRCLE` (`round-text`):
a line box keeps room for accents and descenders, so plain centred text sits up to 2 px off; `round-text` trims the
line to cap height and baseline. A sign that is not a letter (+, ✉, ›) is an icon, never a typed character. CI
`own-text-circle`; on the live screens the style audit's `off-centre` (`scripts/live-check/centre.mjs`).

## 5. Icons

Every icon is a line in `src/app/(app)/icons.tsx`: one set drawn in Brooks's felt-pen hand (2026-12-17), the same
hand as the bottom-bar signs. Missing one? Bake it from a Lucide glyph: `node scripts/icons/hand-bake.mjs Name=lucide-name`,
then add `export const Name = (p) => <Drawn n="Name" {...p} />` in icons.tsx.

- Never import `lucide-react` in a page, never draw a small `<svg>` icon in a page.
- Size by where it stands: `size-icon`, `size-glyph`, `size-glyph-sheet`. Never a number.
- One line weight, `ICON.stroke` (1.75). `ICON.strokeBold` (2.25) only for a chevron or check that must read
  at a glance.
- Colour is the text's (`currentColor`): an icon takes its control's colour.
- Decorative: `icons.tsx` sets `aria-hidden`. The control says what it does (its word, or `aria-label`).
- One idea, one icon: the same thing wears the same icon everywhere.
- Icons stand on doors, never on fields. App icons: the pitfalls in `docs/agents/design-system.md`.

## 6. Selected

Picked is always the accent: `bg-brick text-white`. Never black, a grey or a tint of its own. Four kinds:

- **Row** open beside its list (a Finder column, Chat's list): `PICKED_ROW(on)`, with `aria-current="page"`
  on a link or `aria-selected` on an option.
- **Chip**, one of a few filters or choices: `CHIP(on)` with `aria-pressed={on}`.
- **Segment**, two to five views of one thing (List | Grid): `SEGMENTED` tray, `SEGMENT_ON` on the chosen
  child, `aria-pressed`.
- **Switch**, on or off: the iPhone switch (`ToggleRow`), never a chip.
- **Tick** before a row you pick (Select mode, or one answer of a few): `ROW_TICK(on)`, with
  `role="checkbox"`/`"radio"` and `aria-checked` on the row.

What is picked lives in the address (`useUrlChoice`) so Back brings it back (house rule 1). The tab bar and
the sidebar light where you are themselves.

## 7. Page frame and header

Both shells use `FRAME`, and FRAME also holds the room under the last row: clear of the tab bar on a phone
(`--spacing-tabbar-clear` plus the home indicator), a little air on a Mac (`--spacing-page-foot`), and the
running timer's room only while it shows. A page never adds room under itself (no `pb-24`, `min-h-screen`,
`100vh`; a phone-only `max-md:pb-…` to clear a bar of its own is fine). A page that fills the window uses
`.page-fill` / `.page-flush` and cancels the frame with `md:-mb-page-foot`. A row that runs edge to edge uses
`BLEED` / `BLEED_PAD` (or `-mx-gutter`). A page
declares its title, back and corner buttons once with `SetPageHeader`; the phone bar and the Mac toolbar draw
them. No back link inside a page (house rule 2).

## 8. Popup

Every popup is `SheetShell`: `Sheet` (over an intercepted route), `BottomSheet`, `NewPopup`, `PeekSheet`.
Two kinds on a Mac, no third (spec in `app-nalopen/spec-inspector.md`, Brooks 2026-10-21):
- **Inspector** (only for a list plus its details, `side`; Brooks 2026-12-17, replaces the default of 2026-10-31 "standaard rechts"): looking at and changing a thing. A panel on the window's right under the toolbar,
  the page making room beside it (`.app-shell[data-inspector]`), no shade, no focus trap; its left edge drags
  the width (`--ui-inspector-w`). One at a time; going deeper happens inside it (‹ back, ✕ closes all).
- **Modal** (the card in the middle): making something new (an `action`, `NewPopup`), a picker, a question or
  something too wide. This is the default: a popup is an
  inspector only when it says `side`. Which popup for what: the table in `docs/agents/design-system.md`.
A phone shows both as the sheet from the bottom.
- **Zoom card** (`ZoomCard`, `zoom-card.tsx`, Brooks 2026-10-21): a tool or story opened from a card on the page
  (VIN decode, Service history). The card grows into the whole screen (Mac: a window of at most 720 in the
  middle), a frosted ✕ floats top right (`CornerButton tone="glass"`), closing shrinks it back into the card.
  Kept in the address (`?card=`), so a page one step deeper comes back to it open.
  `wide`: a Mac window of at most 1240 instead of 720, for a tool that needs the width (the planning's timeline,
  2026-10-27); the phone is the same. `onBack`: a step inside it, ‹ top left, Escape goes back first.
A confirmation is `useConfirm`, a photo the `Lightbox`. A page that is itself the whole phone screen, under the
app's bars (the Shoot map), is `ScreenLayer`: not a popup, it sits below the bars and closes nothing. A piece
that grows to full screen and must stay mounted (the 3D Mini editor's Full screen) takes the classes `FULL_SCREEN`. Never a
`fixed inset-0` layer of your own, and never a `fixed right-0` side panel of your own (own-overlay). Rules: house rules 4 to 6 (`docs/agents/house-rules.md`).

## 9. Search

`SearchField` (`small` atop a Mac column). On a Mac the page's search is the sidebar's (`SetPageSearch`).

## 10. Forms

Cards of rows from `form-rows.tsx`. What you type saves itself
(`auto-save.tsx`, `auto-form.tsx`).

## 11. Empty

`EmptyState`: a title, at most one line, the one action. Never an empty page.

## 15. Order summary (bag, checkout, request list)

Brooks 2026-12-18: "bouw eerst building blocks voor checkout". `order-lines.tsx`: `OrderLines` + `OrderLine` (what is bought: photo, name, price, a count to change),
`OrderTotals` (shipping, total, VAT line), `PickOneRow` (one of a few in a popup, with its tick), `PayBar` (the one Pay button with the amount
and the terms line). The bag, the checkout and the request list draw them from here; moved unchanged (the bag's card keeps its tile corners
via `page="bag"` until Brooks says to make bag and checkout one).

## Adding to the kit

1. Put the piece here (or extend one), export it from `index.ts`.
2. Draw it on `/settings/design`.
3. Add its line to the table above, to "The blocks" in `docs/agents/design-system.md` and to `scripts/kit-twins.json`.
4. If a page could copy it by hand, add a rule to `check-design-system.mjs` with today's count as baseline.
   After you remove hand-built copies, `--update-baseline`. Never to let a new one pass.
5. Never name a file in `src/app` after a Next.js route file (`icon.*`, `apple-icon.*`, `opengraph-image.*`,
   `sitemap.*` ...): Next serves it as a route and the build fails. `src/app/ui/icon.ts` did that on 2026-10-15
   and no deploy went out for an hour. The design check refuses such a name.

## 12. Text size (the whole app, per person)

One setting for the whole page (menus and popups too, like Safari's page zoom), kept per person on the server
(`User.textSize`, 80 to 130 percent in steps of 10; Brooks, 2026-11-25). The capsule (one small A, one large A) stands
in the head row of the Cars list and the costing sheet on the Mac (`TextSizeScope`), in Settings > Appearance and My account; a phone has it in Settings and the task
board's menu. The root layout applies it as `zoom` and sets `--ts`: write `var(--dvh)` / `var(--dvw)`, never
`dvh`, `vh` or `vw`, because zoom does not scale those units. Never draw a second pair of buttons or a per-list size.

## 13. Materials

Apple's Human Interface Guidelines (Materials, read 2026-11-15): "Don't use Liquid Glass in the content layer",
"Use Liquid Glass effects sparingly", and clear glass "only ... over visually rich backgrounds". So three materials,
each with one recipe in `globals.css` (`--material-*`), worn through `MATERIAL` (`material.ts`):

- **Glass** (`MATERIAL.glass`, and `--bar-btn` for the phone bar's dots and pill, `.glass-btn`): a control that
  floats over a page. `MATERIAL.glassBar`: a whole floating bar (the tab bar's `.bottom-pill`, the running timer),
  the same glass with a rim and a deeper shadow.
- **Clear glass** (`MATERIAL.clear`, `.map-glass`, `ROUND.map`): a control over a photo, a video or a map.
- **Fill** (`MATERIAL.fill`, `ROUND.plain`, the `.segmented` tray, the search field): a control on the page itself.
  Never glass.

Never glass on glass: inside a shared pill the cells are flat. A page never writes `backdrop-blur` or a
`backdrop-filter` of its own. There is no CI rule for it yet: pages still hold hand-written blurs (labels on
photos, the reader's bars) to move over first. Want the glass lighter or the blur wider? Change the token. Never one page.

## 16. Steps

Where you are in a flow is `Steps` (`ui/steps.tsx`), never a bar of a page's own: `segments` (phone), `line` (one button at its end), `list` (Mac; `lines` puts one short line under every step). CI own-steps refuses a copy. Live on `/settings/design`.
