# The Apple way: how we use Apple's guide

Brooks, 2026-11-19: "Weet je zeker dat je dan echt alles hebt wat voor ons geldt ... heb je ze ook omgezet in hoe je
ze gaat gebruiken: om pagina's te bouwen, oude pagina's te controleren, workflows, aanpassingen, als ik commentaar
lever op een design ... en hoe ga je dingen invullen die niet door Apple omschreven zijn?"

This file is the answer. It has four parts: **the register** (every page of Apple's guide, where it lives with us
and what checks it), **the six moments** (what to do when), **on purpose different** (where we knowingly do not
follow Apple, who decided, why) and **what Apple does not describe** (how a piece of our own gets the Apple touch). Part 5 is the weekly loop that
makes it better and better, part 6 holds Brooks's own UX rules.

The rules themselves are not copied here. They are in `.claude/skills/brooks-apple/SKILL.md` (Apple, in our words),
`src/app/ui/README.md` (the pieces and measures) and `docs/agents/house-rules.md` (the ten house rules). Apple's own
sentences are fetched fresh by `node scripts/apple/hig-rules.mjs` (see the end of part 1).

## Part 0. One guide, one door

Brooks, 2026-11-19: "Hebben we niet dubbele Apple Way dingen of style guides? Het moet gewoon een algemeen ding
worden die we gebruiken."

**This file is the one door.** Every design job, in every chat, starts here. The other files are rooms behind it:
each holds one kind of thing, and nothing is written in two rooms. A rule found twice is a mistake: keep it in its
own room and leave a pointer in the other.

| Room | Holds only | Never holds |
|---|---|---|
| `docs/agents/apple-way.md` (this file) | how we use it all: the register, the six moments, where we differ on purpose, Brooks's UX rules, the weekly loop | sizes, colours, Apple's rules in full |
| Emil's skills, copied as `.claude/skills/emil-*` (`emil-apple-design`, `emil-animate`, `emil-review-animations` ...) | how it should feel: motion, springs, gestures, materials, type. Never edited by hand; refreshed weekly (`emil-sync.mjs --pull`) | our choices |
| `.claude/skills/brooks-apple/SKILL.md` | what Apple's HIG says, in our words, and every place we differ from Emil | Emil's text (it points to it) |
| `src/app/ui/README.md` | the pieces and every measure of the kit | why |
| `docs/agents/design-system.md` | the list of shared pieces and the pitfalls of building them | measures (they are in the kit) |
| `docs/agents/house-rules.md` | the ten house rules for how a page works | looks |
| `.claude/skills/brooks-style-judge/SKILL.md` | the procedure of judging a screen, and the taste list | rules of its own |
| `docs/agents/definition-of-10.md` | when a job is finished: the one question at the start (sketch or a 10), the seven lines of the 10, the bots' marks, the lock in CI, the weekly round | rules of its own (each line points back to its room) |

There is no other style guide. Since 2026-12-03 (Brooks: "zijn skills gebruiken, die hij elke keer update, en daarnaast
een eigen skill met onze eigen dingen") Emil's skills are the base and `brooks-apple` is our layer on top; the old
copy "apple-design" in Brooks's own account (301 lines, still asks for Reduce Motion) is retired. Every difference
with Emil and Apple as pictures side by side: `docs/agents/emil-vs-brooks.html`. Project memory holds what Brooks
said and when, never a rule that is not also here.

**Who wins when two rules disagree**, from strongest to weakest:

1. the law and WCAG AA (somebody is shut out or harmed);
2. **what Brooks decided** (part 6, and part 3 for a look);
3. Apple's guide (`brooks-apple`), then Emil's skills;
4. a piece of our own (part 4).

So a rule of Brooks that goes against Apple simply wins, as long as it harms nobody. It is not asked again and
not "fixed" back. In the same change it is written into part 3 ("on purpose different") with his name, the date
and the reason, and he is told once, in one sentence, that it differs from Apple. Only when it lands in 1 does
Claude advise against it, with Apple's way shown beside his.

Checked on 2026-11-19: of the 25 rules in part 6, two go against Apple (chips on one line, the top bar's hard
edge); both are already on the list in part 3. The other 23 say the same as Apple or cover what Apple leaves open.

## Part 1. The register

Read on 2026-11-19: **102 pages** of the Human Interface Guidelines, **1,433 rules** (the bold lead sentence of
each guideline). The pages for Vision Pro, Apple Watch, Apple TV, CarPlay, games and Apple hardware were left out:
47 pages that can never apply to a web app on an iPhone and a Mac.

How to read "Checked by":

- a **script** measures at least part of the page: CI (`check-design-system`, `check-house-rules`, eslint
  `jsx-a11y`, `check-drift`) or the style audit (`scripts/live-check/style-audit.mjs`, run by the style judge);
- **by eye** means only the judge's taste list, the bots or a real iPhone catch it. This is where mistakes still
  slip through;
- **none** means the page does not apply to us.

A script on a page never covers all of its rules. "Checked" means: the measurable ones are measured, the rest is
still judgement.

| How it is checked | Pages | Rules |
|---|---|---|
| A script measures part of it | 33 | 497 |
| Only by eye | 53 | 674 |
| Does not apply to us | 16 | 262 |

| Apple page | Rules | For us | Where it lives with us | Checked by |
|---|---|---|---|---|
| [accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | 29 | yes | skill 30; `hit.ts`; `docs/agents/shells-and-navigation.md` | eslint jsx-a11y; audit contrast, tap-too-small, no-name, text-too-small |
| [action-sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets) | 9 | yes | skill 21; `confirm-store.tsx`, `bottom-sheet.tsx` | house rule 7 (never `confirm()`) |
| [activity-views](https://developer.apple.com/design/human-interface-guidelines/activity-views) | 10 | partly | the system share sheet through `navigator.share` | none needed (the system draws it) |
| [alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) | 18 | yes | skill 21; `confirm-store.tsx` | house rule 7; by eye for the wording |
| [app-icons](https://developer.apple.com/design/human-interface-guidelines/app-icons) | 23 | partly | skill 40; `scripts/app-icons`; `docs/agents/design-system.md` (app icons) | by eye |
| [apple-pay](https://developer.apple.com/design/human-interface-guidelines/apple-pay) | 52 | no | payments go through Mollie | none |
| [boxes](https://developer.apple.com/design/human-interface-guidelines/boxes) | 4 | yes | cards (`bg-card`, forms as rows on cards) | by eye; no radius token yet |
| [branding](https://developer.apple.com/design/human-interface-guidelines/branding) | 9 | yes | skill 51; tokens in `globals.css`; logo only in the opening | CI own-colour; by eye |
| [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) | 36 | yes | skill 19; `btn()`, `ROUND`, `RoundButton` | CI own-button, own-round-button; audit one-primary, no-press, tap-too-small |
| [charting-data](https://developer.apple.com/design/human-interface-guidelines/charting-data) | 10 | partly | skill 47; Cijfers pages | by eye |
| [charts](https://developer.apple.com/design/human-interface-guidelines/charts) | 22 | partly | skill 47; Cijfers | by eye |
| [collaboration-and-sharing](https://developer.apple.com/design/human-interface-guidelines/collaboration-and-sharing) | 8 | partly | share links, co-owners; `navigator.share` | by eye |
| [collections](https://developer.apple.com/design/human-interface-guidelines/collections) | 6 | yes | skill 51; car grids, photo grids, card rows | by eye |
| [color](https://developer.apple.com/design/human-interface-guidelines/color) | 24 | yes | skill 37; colour tokens in `globals.css`; house rule 8 | CI own-colour, check-drift; audit contrast |
| [color-wells](https://developer.apple.com/design/human-interface-guidelines/color-wells) | 1 | partly | her colours, colour pages | by eye |
| [column-views](https://developer.apple.com/design/human-interface-guidelines/column-views) | 3 | yes | Mac Finder pages (`finder-column.tsx`) | by eye |
| [combo-boxes](https://developer.apple.com/design/human-interface-guidelines/combo-boxes) | 4 | partly | car pick (`car-pick-list.ts`) | by eye |
| [context-menus](https://developer.apple.com/design/human-interface-guidelines/context-menus) | 18 | yes | skill 22; `hold-menu.tsx`; house rule 9 | by eye |
| [dark-mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) | 14 | yes | skill 33; every token has a dark value | audit contrast (light and dark); by eye |
| [disclosure-controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls) | 4 | yes | rows that open, `<details>` summaries | audit tap-too-small |
| [drag-and-drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop) | 27 | yes | skill 26; task board, photo order | by eye (touch drag needs an alternative) |
| [edit-menus](https://developer.apple.com/design/human-interface-guidelines/edit-menus) | 11 | partly | skill 51; the system menu on selected text; her text `own-text.tsx` | by eye |
| [entering-data](https://developer.apple.com/design/human-interface-guidelines/entering-data) | 9 | yes | skill 23; `form-rows.tsx`, `auto-save.tsx` | audit placeholder-only; house rule 3 |
| [feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) | 7 | yes | skill 29; "Saved", `confirm-store.tsx`, Undo bar | house rules; script check-undo-rules (by hand) |
| [file-management](https://developer.apple.com/design/human-interface-guidelines/file-management) | 18 | partly | uploads, PDFs; every file once via `lib/storage.ts` | by eye |
| [focus-and-selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection) | 11 | yes | skill 31; `PICKED_ROW`, focus rings | CI own-selected; eslint jsx-a11y |
| [gauges](https://developer.apple.com/design/human-interface-guidelines/gauges) | 4 | no | none in the app | none |
| [generative-ai](https://developer.apple.com/design/human-interface-guidelines/generative-ai) | 25 | yes | Ask, Claude thinking (`thinking-wipers.tsx`), auto replies | by eye; see "On purpose different" (no AI line) |
| [gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) | 26 | yes | skill 10, 27; `tap-slop.ts`, `swipe-row.tsx`, sheet drag | by eye; the six native tests |
| [going-full-screen](https://developer.apple.com/design/human-interface-guidelines/going-full-screen) | 11 | partly | `photo-zoom.tsx`, `FULL_SCREEN`, `ScreenLayer` | CI own-overlay |
| [icons](https://developer.apple.com/design/human-interface-guidelines/icons) | 17 | yes | skill 39; `(app)/icons.tsx`, `ui/icon-rules.ts` | CI own-icon; audit no-name |
| [image-views](https://developer.apple.com/design/human-interface-guidelines/image-views) | 7 | yes | skill 41; `photo-zoom.tsx` | eslint alt text |
| [image-wells](https://developer.apple.com/design/human-interface-guidelines/image-wells) | 2 | partly | photo upload tiles | by eye |
| [images](https://developer.apple.com/design/human-interface-guidelines/images) | 23 | partly | skill 41; `lib/storage.ts`, photo ratio rule | by eye |
| [inclusion](https://developer.apple.com/design/human-interface-guidelines/inclusion) | 8 | yes | skill 48; `docs/agents/writing-style.md` | bots (Mariette, readers) |
| [keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards) | 11 | yes | skill 31; shortcuts on the Mac | by eye |
| [labels](https://developer.apple.com/design/human-interface-guidelines/labels) | 4 | yes | skill 43; `text-ink`, `text-stone-brand` | audit faded-text, contrast |
| [launching](https://developer.apple.com/design/human-interface-guidelines/launching) | 11 | yes | skill 34; skeletons, scroll memory | by eye |
| [layout](https://developer.apple.com/design/human-interface-guidelines/layout) | 25 | yes | skill 35; `FRAME`, `BLEED`, `px-gutter`; `md:` rule | CI own-frame, own-foot; audit overlap, text-off-screen, no-sideways-scroll |
| [lists-and-tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | 17 | yes | skill 25; `door-list.tsx`, `swipe-row.tsx`, `letter-index.tsx` | by eye; row heights not yet one token |
| [live-photos](https://developer.apple.com/design/human-interface-guidelines/live-photos) | 7 | no | not used | none |
| [loading](https://developer.apple.com/design/human-interface-guidelines/loading) | 7 | yes | skill 29; `ui/progress-view.tsx`, route `loading.tsx` skeletons | by eye |
| [lockups](https://developer.apple.com/design/human-interface-guidelines/lockups) | 3 | no | tvOS | none |
| [machine-learning](https://developer.apple.com/design/human-interface-guidelines/machine-learning) | 59 | no | native Core ML; our part is under generative-ai | none |
| [managing-accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts) | 16 | yes | login codes, Google for staff, delete account | by eye |
| [managing-notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications) | 5 | yes | skill 44; push, notifications centre | by eye |
| [maps](https://developer.apple.com/design/human-interface-guidelines/maps) | 25 | partly | /kaart, the shoot map; `.map-glass`, `map-pin` | audit tap-too-small; by eye |
| [materials](https://developer.apple.com/design/human-interface-guidelines/materials) | 11 | yes | skill 38; `MATERIAL`, `--material-*` | audit glass-b; ~60 inline `backdrop-blur` not yet in CI |
| [menus](https://developer.apple.com/design/human-interface-guidelines/menus) | 25 | yes | skill 22, 53; ⋯ menus (house rule 9) | by eye |
| [modality](https://developer.apple.com/design/human-interface-guidelines/modality) | 8 | yes | skill 20; house rules 5, 6, 7 (one popup, two deep) | CI own-overlay, house rules |
| [motion](https://developer.apple.com/design/human-interface-guidelines/motion) | 15 | yes | skill 1-11; `--ease-move`, `--ease-fade`, `--ui-sheet-ms` | audit odd-curve, no-press |
| [multitasking](https://developer.apple.com/design/human-interface-guidelines/multitasking) | 7 | no | the browser and iOS do this | none |
| [notifications](https://developer.apple.com/design/human-interface-guidelines/notifications) | 27 | yes | skill 44; push, bell, notifications centre; nothing from the workshop reaches a customer | by eye; privacy hard rule |
| [offering-help](https://developer.apple.com/design/human-interface-guidelines/offering-help) | 15 | yes | skill 45; tips, tooltips on the Mac | by eye |
| [onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) | 11 | yes | skill 45; /join, first sign-in | bot Joost (first-time user) |
| [outline-views](https://developer.apple.com/design/human-interface-guidelines/outline-views) | 11 | partly | Finder list view on the Mac | by eye |
| [page-controls](https://developer.apple.com/design/human-interface-guidelines/page-controls) | 12 | partly | photo dots on the car page | by eye |
| [panels](https://developer.apple.com/design/human-interface-guidelines/panels) | 12 | yes | Mac inspector (`sheet-shell.tsx`, `--ui-inspector-w`) | CI own-overlay |
| [path-controls](https://developer.apple.com/design/human-interface-guidelines/path-controls) | 1 | no | house rule 2: no breadcrumbs | CI house rules |
| [photo-editing](https://developer.apple.com/design/human-interface-guidelines/photo-editing) | 4 | no | native extension | none |
| [pickers](https://developer.apple.com/design/human-interface-guidelines/pickers) | 6 | yes | skill 24; native date and select inputs | by eye |
| [playing-audio](https://developer.apple.com/design/human-interface-guidelines/playing-audio) | 18 | no | no audio in the app yet | none |
| [playing-haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics) | 7 | partly | skill 28; `lib/haptic.ts` (iOS switch trick; Safari has no Vibration API) | by eye, on a real iPhone only |
| [playing-video](https://developer.apple.com/design/human-interface-guidelines/playing-video) | 31 | partly | reels and car videos; never autoplay with sound | by eye |
| [pointing-devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices) | 26 | yes | skill 31; hover and pointer on the Mac | by eye |
| [pop-up-buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons) | 6 | yes | skill 51; native `<select>`, sort choices | by eye |
| [popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) | 16 | yes | skill 20; Mac popups from `sheet-shell.tsx` | CI own-overlay |
| [printing](https://developer.apple.com/design/human-interface-guidelines/printing) | 9 | partly | Brooks paper print (`work-orders-and-sales.md`) | by eye |
| [privacy](https://developer.apple.com/design/human-interface-guidelines/privacy) | 21 | yes | skill 46; hard rule "Privacy between people"; `docs/compliance/` | check-server-action-auth; by eye |
| [progress-indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators) | 13 | yes | skill 29; `ui/progress-view.tsx`, `form-busy.tsx` | by eye |
| [pull-down-buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons) | 7 | yes | skill 51; ⋯ and + buttons | by eye |
| [rating-indicators](https://developer.apple.com/design/human-interface-guidelines/rating-indicators) | 2 | no | none in the app | none |
| [ratings-and-reviews](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews) | 5 | no | no rating prompt in the app | none |
| [right-to-left](https://developer.apple.com/design/human-interface-guidelines/right-to-left) | 17 | no | skill 48, 51; no RTL language offered yet | none (applies the day Arabic or Hebrew is added) |
| [scroll-views](https://developer.apple.com/design/human-interface-guidelines/scroll-views) | 20 | yes | skill 42; inner columns, card rows left-right only | audit no-sideways-scroll; by eye |
| [search-fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) | 21 | yes | skill 32; `SearchField` | CI own-search; audit placeholder-only |
| [searching](https://developer.apple.com/design/human-interface-guidelines/searching) | 10 | yes | skill 32; `SearchField`, pull-down search | CI own-search |
| [segmented-controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls) | 14 | yes | skill 24; `SEGMENT_ON` | CI own-selected; filter and choice buttons: 15 looks measured, piece still to make |
| [settings](https://developer.apple.com/design/human-interface-guidelines/settings) | 13 | yes | Settings as one place (`shells-and-navigation.md`) | by eye |
| [sf-symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols) | 14 | partly | licence forbids them on the web; own set in `icons.tsx` follows their weights | CI own-icon |
| [sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) | 17 | yes | skill 20; `sheet-shell.tsx` and its wrappers | CI own-overlay; house rules 5, 6 |
| [sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars) | 13 | yes | Mac left column (`nav-data.ts`) | audit mac-left-column |
| [sign-in-with-apple](https://developer.apple.com/design/human-interface-guidelines/sign-in-with-apple) | 26 | no | not offered | none |
| [sliders](https://developer.apple.com/design/human-interface-guidelines/sliders) | 11 | partly | skill 43; few (configurator) | by eye |
| [split-views](https://developer.apple.com/design/human-interface-guidelines/split-views) | 14 | yes | skill 42; Mac page + inspector | by eye |
| [status-bars](https://developer.apple.com/design/human-interface-guidelines/status-bars) | 3 | partly | `theme-color`, safe areas | by eye on a real iPhone |
| [steppers](https://developer.apple.com/design/human-interface-guidelines/steppers) | 3 | partly | skill 43; amounts on work orders | audit tap-too-small |
| [tab-bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) | 15 | yes | skill 32; `bottom-bar.tsx`, `portal-nav.tsx` (62px, measured on Apple Music) | by eye; measured live |
| [tab-views](https://developer.apple.com/design/human-interface-guidelines/tab-views) | 6 | yes | skill 51; sub-views by `?v=` | by eye |
| [text-fields](https://developer.apple.com/design/human-interface-guidelines/text-fields) | 16 | yes | skill 23; `form-rows.tsx` | audit placeholder-only; eslint labels |
| [text-views](https://developer.apple.com/design/human-interface-guidelines/text-views) | 4 | yes | skill 23; her text, notes | by eye |
| [the-menu-bar](https://developer.apple.com/design/human-interface-guidelines/the-menu-bar) | 26 | no | native Mac menu bar; the browser owns it | none |
| [toggles](https://developer.apple.com/design/human-interface-guidelines/toggles) | 19 | yes | skill 24; native switch (also the only haptic on iOS) | by eye |
| [token-fields](https://developer.apple.com/design/human-interface-guidelines/token-fields) | 3 | partly | chips in search and filters (`CHIP`) | CI own-selected; audit chips-one-line |
| [toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) | 30 | yes | skill 32; `mobile-top-bar.tsx`, `SetPageHeader`, max 3 buttons | CI own-round-button; house rules 2, 4; audit close-black-or-white |
| [typography](https://developer.apple.com/design/human-interface-guidelines/typography) | 26 | yes | skill 15, 36; `text-*` tokens; `TextSizeScope` | CI own-text-size; audit text-too-small, off-scale-size, line-length |
| [undo-and-redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo) | 8 | yes | skill 29; Undo bar | script check-undo-rules (by hand) |
| [virtual-keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards) | 12 | yes | skill 23; `inputMode`, a popup and the phone keyboard | by eye on a real iPhone |
| [voiceover](https://developer.apple.com/design/human-interface-guidelines/voiceover) | 9 | yes | skill 30 | eslint jsx-a11y; audit no-name |
| [web-views](https://developer.apple.com/design/human-interface-guidelines/web-views) | 2 | no | we are the web page | none |
| [windows](https://developer.apple.com/design/human-interface-guidelines/windows) | 20 | no | the browser owns the window | none |
| [writing](https://developer.apple.com/design/human-interface-guidelines/writing) | 15 | yes | skill 34; `writing-style.md`; `app-words` | audit raw-text; script check-app-words (by hand); bots |

**Keeping it true.** `node scripts/apple/hig-rules.mjs` fetches every page above again, counts the rules and
compares them with `scripts/apple/hig-snapshot.json`. A page whose count changed, or a new page in Apple's
contents list, is printed: read it, update the skill and this register, then `--update`. `--print <page>` shows
one page's rules as Apple writes them today. Run it with the app manager's Monday round and before any big design job.

**The pieces that still have no script** (in the order they hurt most): corner radii (a `--radius-scale` exists, but no
radius tokens and 20+ hand-written values), filter and choice buttons (15 looks), list row heights, materials (about 60 inline `backdrop-blur`),
loading and empty moments, gestures. Each gets the same three steps: measure Apple's own screen, make ONE token or
piece in `src/app/ui`, add a check so a page cannot write its own.

## Part 2. The six moments

### 1. A new page

1. **Name its Apple twin first**, before any drawing: the Apple app that does the same job.

   | Our page is | Look at |
   |---|---|
   | a list of things with a detail | Mail, Notes, Reminders |
   | settings, a form, a profile | Settings, Contacts |
   | a conversation | Messages |
   | a shop, an offer, a landing | App Store (Today), Apple Store |
   | photos | Photos |
   | a map | Maps, Find My |
   | numbers and progress | Health, Stocks, Fitness |
   | files and folders on the Mac | Finder |
   | tabs of a few places | Music, App Store |

2. **Build from the kit only** (`src/app/ui`, the shared pieces list). A piece that is missing is made in the kit
   first, never in the page.
3. **Read the register rows of every piece the page uses** (a list with a filter and a popup: lists-and-tables,
   segmented-controls, sheets) and the matching skill sections.
4. **Draw the mockup on the real page, from the kit**: start from a screenshot of the live page it lands in, real
   data (never XXX numbers or empty photo boxes), only tokens and pieces that exist in `src/app/ui` (or a kit piece you
   will add first), the page's own language, so the sketch promises nothing the build cannot keep; best, a rough first
   version in the app itself as the sketch (Brooks 2026-12-03). Before Brooks chooses, lay
   the sketch beside the house rules and the shared pieces; every clash goes into that one choice, with advice
   ("your blue button vs one primary button: I keep blue"). After his yes the sketch is the contract
   (`definition-of-10.md` part 4, `brooks-werkwijze` habit 4).
5. Mockup, then the style judge (`brooks-style-judge`: the script, the taste list, the bots), then Brooks, with
   one picture. Before the first drawing, Brooks gets the one question of `definition-of-10.md` (a sketch or a 10);
   the work is finished only when the 10 there holds, every bot's mark included.
6. **Measured again the moment it is live.** After the deploy:
   `node scripts/live-check/style-audit.mjs --changed <merge range>` (for a customer page also with `--customer`).
   It reads from git which pages the change touched, opens them on the live app with their popups and menus, and
   a "must" is fixed before the work is called done. A daily scheduled task does the same for everything that
   reached main that day, so a page nobody measured by hand is still caught within a day.

**A page is everything that can be on the screen** (Brooks, 2026-11-19: "Ook menus en alles. Gewoon elke pagina,
elke pop-up, alles moet volgens deze methode gebouwd worden"): every sub-page, every popup (sheet, peek, new
popup, confirmation), every menu (the ... menu, a hold menu, a picker). Each has its own Apple twin page in the
register (sheets, alerts, menus, context-menus, pop-up-buttons) and is built from the kit the same way. "All pages"
never means the main pages: the count comes from the code (`--every` reads every `page.tsx`), not from a list
someone wrote down.

### 2. Checking old pages

- Every Monday the style audit runs with `--every` on both sides (workshop, and `--customer`): every page the
  code has, each popup and menu it opens. Every "must" is fixed that week. The run writes `pages.json`: how many
  pages the code has, which were measured, and which have no example on the live app (a page with an id that
  nothing links to); those are named in the weekly picture, never silently counted as fine.
- The "by eye" rows of the register are walked **one Apple chapter a week** over the whole app (week 1 lists and
  rows, week 2 buttons and choices, week 3 popups and menus, week 4 forms, week 5 navigation and bars, week 6
  loading, empty and feedback, then again). The same Apple twin lies beside every page.
- A finding is fixed **everywhere it matches**, both shells, never on one page. If it can be measured it goes into
  the script the same day, so the same mistake cannot come back.

### 3. A workflow (several screens after each other)

Apple's pages for a flow are onboarding, entering-data, modality, feedback, loading and undo-and-redo. In our words:

- one small, easy thing per step, the easiest first; never a question the app can answer itself;
- a step that interrupts is a popup, short, at most two deep, with an obvious way out; a long job is a page;
- every step answers at once (pressed, busy, done); what was typed is kept when she goes back;
- the end says it is done and offers the next step; a mistake is undone, not confirmed away;
- the first-time bot (Joost) walks the whole flow without help before Brooks sees it.

### 4. A change to something that exists

1. Is it the piece or the page? A look belongs to the **piece**: change the token or the kit file and it changes
   everywhere. Show it on three different pages, before and after.
2. Only the page: it may place and fill pieces, never restyle them. No number, hex, radius or curve in a page.
3. Run the style audit on the page and its neighbours; read the register rows of the piece you touched.
4. A change that breaks an Apple rule on purpose goes on the list in part 3, in the same pull request.

### 5. Brooks comments on a design

Every comment gets one of four answers, said in one sentence, with the Apple page named:

| What Brooks asks | Answer | What happens |
|---|---|---|
| **Apple says the same** | "Klopt, Apple doet het ook zo (pagina X)." | Fix it everywhere; add it to the taste list and, if measurable, to the script. It was a miss of the judge. |
| **Apple says nothing** | "Apple beschrijft dit niet; dit is het dichtste voorbeeld." | Part 4 below; the result goes into the style guide as a piece of our own. |
| **Against Apple, but it harms nobody** (taste, brand, calm) | "Dit wijkt af van Apple (pagina X: regel). Kan, want ...; ik zet het op de lijst." | Do it, and write it in part 3 with his name, the date and the reason. |
| **Against Apple and it harms someone** (unreadable, cannot be pressed, cannot be undone, shuts somebody out, against the law) | "Dit raad ik af: ... Zo doet Apple het." with Apple's way as a picture beside his | Brooks decides, except where WCAG AA or the law decides for us. |

Never silently: not doing it without saying so, and not doing it while knowing it breaks a rule. And never as an
A or B question on a look: the judge picks, Brooks sees one picture.

### 6. What Apple does not describe

See part 4.

## Part 3. On purpose different from Apple

A choice on this list is settled: bots and audits do not report it again, and nobody "fixes" it back. A new one is
added in the same pull request that builds it. Each line is looked at again when its reason stops being true.

| What Apple says | What we do | Who, when | Why |
|---|---|---|---|
| dark-mode: colours adapt to the appearance | The picked segment stays white in dark mode (the close ✕ follows SwiftUI's grey dot again since 11 Dec 2026) | Brooks, 22 and 31 Oct 2026; 11 Dec 2026 | His choice of look; contrast still passes |
| dark-mode: look good in both appearances | The Inspiration band on /garage stays light in dark mode | Renk, 6 Sep 2026 | The photos read better on light |
| scroll-views: prefer vertical; layout: adapt | Chip rows stay on ONE line and scroll sideways with a fade | Brooks, 28 Oct 2026 | A second line of chips makes a page restless |
| scroll-views: a soft scroll edge under floating bars | The top bar has a hard edge, no fade, where it holds buttons and text | Brooks, 15 Nov 2026 | Tidy; a fade only on a very photographic page |
| Apple's own Mac sidebars (Finder, Mail) pick a row with a quiet grey tint | The Mac's picked row is blue with deeper text | Brooks, 27 Oct 2026 | Easier to find; contrast fixed |
| tab-bars: the tab bar stays visible on pages pushed inside a tab | On the phone the tab bar goes on every page with a back button (‹); it stays on a tab's own page, and a page with its own bar keeps that (`tabBarGoes`, `phone-bar-buttons.ts`) | Brooks, 5 Dec 2026 | "de navbar mag weg als er een terugknop is": one way out, more room for the page |
| lists-and-tables: rows are generous (Mail 115pt, 44pt picture) | Chat rows are compact: 54px, 36px picture | Renk, 15 Sep 2026 | More conversations on one screen. **Open again:** Brooks, 19 Nov 2026, thinks it may be too small |
| accessibility: 44pt controls | A text row is not padded up to 44 when that makes a list taller | Brooks, 28 Oct 2026 | "Te hoog"; the press area still reaches 44 without growing the row |
| pointing-devices: native Mac rows and links show nothing under the pointer | On the Mac every row and link answers the pointer (row grey, photo tile lifts, link dims) | Brooks, 17 Dec 2026 | "altijd een feedback, zodat er duidelijkheid is over wat mogelijk is" |
| buttons: a disabled control does not react | A tap on a disabled button that knows why shows the `Why` pill | Brooks, 9 Dec 2026 | A grey button says why |
| motion: make motion optional (Reduce Motion) | No Reduce Motion or Reduce Transparency switch of our own | Brooks, 27 Oct 2026 | Dropped on his word; our motion is short and follows the finger |
| alerts: no alert for an action that can be undone | Deleting an order still asks | Claude, 27 Oct 2026, told to Brooks | The parts on it go too and cannot be brought back |
| generative-ai: communicate where your app uses AI | No AI line on answers to customers | Brooks, 15 Nov 2026 | His decision, knowing EU AI Act art. 50; switch `SOCIAL_AUTO_SEND=0` |
| typography: Mac body 13 pt, window title 13 pt (Dynamic Type, Mac column) | The Mac keeps nearly today's sizes: body 15, subheadline 13, footnote 12, caption 11, window title `text-title` 20 bold; the phone follows Apple (34/22/17/15/13/12) | Brooks, 17 Dec 2026 ("Apple Mac sizes are too small", v5 "Ja") | Apple's 13 pt body is too small for this web app; 6 styles + `text-display` 64, no size of a page's own |
| accessibility: support larger text sizes | Zoom is locked app-wide; reading lists have their own text size buttons | Brooks, 15 Oct 2026 | His own design choice: an app, not a web page, under the finger |
| iPhone home screen: a folder shows its apps as a 3 x 3 grid of small icons | An Apps folder is a glass tile with a pocket: its sign (in the concept colour; Orders & more a box, not the Shop cart) on the front, its first three apps sticking out above (`FolderIcon`, `apps-home.tsx`) | Brooks, 21 Nov 2026 | "Dat je weet wat er in die mappen te vinden is"; macOS Tahoe also gives a folder a sign |
| sheets: a sheet has Cancel / Done in its top corners (Contacts, Calendar) | A small phone popup (as high as its content) has no ✓ on top: Close + one blue button at its foot; a full-height popup keeps ✕ / ✓ on top (`sheet-shell.tsx`). The grabber and ✕ follow Apple since 11 Dec: fitted = ✕, resizable = grabber + ✕ | Brooks, 3 Dec 2026; 11 Dec 2026 | Apple Pay does the same; on 11 Dec he chose Apple's grabber rule ("Zoals Apple") |
| tab-bars: a tab is an SF Symbol with a system-font label | The iPhone bar shows the picked place as a black pill with its sign filled in and its name in Brooks's own handwriting; the other places are hand-drawn signs without a word (`hand-bar.tsx`, `ui/hand-label.tsx`, `PlaceIcon`) | Brooks, 3-4 Dec 2026 | His own hand makes the app his; every word passed a blind reading test (11 of 11) |
| color: the accent colour marks what can be acted on | The sign-in page (/login and its steps) has a BLACK main pill ("Maak een account", "Ga verder") and a grey Google pill, not our blue; a slow pastel glow in the colour of her car drifts behind it (`login/frame.tsx`, `lib/login-glow.ts`) | Brooks, 9 Dec 2026 (picture v7c/v7f, "ja beter live") | Like Pixlpin's Circles and Apple's own "Sign in with Apple"; the glow is Apple Music's moving cover colour |
| no page; the system's Dutch format is "€ 37.500" | The euro sign comes BEFORE the amount everywhere (Brooks 2026-12-19; after since 2026-10-27) | Brooks | House style ("€ 37.500") |

**Cannot, so not a choice** (Apple's licence or the browser decides):

- SF Symbols and embedding the SF fonts are not allowed on the web: own icon set drawn to their weights, `system-ui` for text.
- iOS Safari has no vibration: the only haptic is the native switch (`lib/haptic.ts`).
- The system draws the share sheet, the keyboard, the edit menu and the status bar; we only choose when they show.
- Home Screen widgets, Live Activities, Siri and Spotlight need a native app.

**Looks like a difference but is Apple's own rule:** bar and row controls look 28 to 36 and press 44 (gestures:
"Make tap targets bigger, not the controls themselves"); a brand font in the logo and Plex Mono for numbers
(branding: "Consider using a custom font"); one accent colour on the one main action (color, materials).

**Look at real apps first** (Brooks 2026-12-03: "bij een nieuwe pagina best Pixelpin of Mobbin gebruiken, om vergelijkbare
apps te zoeken"; "geen geld, zelf zoeken"): for every NEW page or screen, step 1 of the work order starts with about
three comparable real apps, found by the thread itself on the FREE public parts of Mobbin and Pixelpin (no paid
account, nothing bought, no login of Brooks's). Where a paywall stops it, take the app's own App Store pictures
or website instead. Show them next to our sketch (iPhone + Mac) with one line each on what we take over and what
we do not. They are the "Apple twin" line of De 10 when Apple has no page of its own; for a page Apple does describe,
the Apple page is still named first. Names and links only, no pictures stored in the repo.

**Brooks can see it** (2026-12-03): every design message to him opens with the line "Ontwerpbasis: emil-apple-design +
brooks-apple geladen · Apple-tegenhanger: ... · Voorbeelden: ..." (`brooks-apple`, section "Show Brooks it was used").

**Cloud threads** (test 2026-12-03): a thread starts in the folder above the repo, so `.claude/settings.json` (hooks,
plugins) is not read there; skills in `.claude/skills` are. Therefore Emil's skills are copies in the repo, and the
cloud environment's setup script runs `scripts/install-user-hooks.py`, which puts the repo's hooks (guard-db and the
design lock) in the session's own settings with absolute paths.

**How the skills are made to be used** (Brooks 2026-12-03: "hoe zorgen we dat ze gebruikt gaan worden?"): three locks,
none depends on a session remembering. `scripts/design-skill-guard.py` (hooks in `.claude/settings.json`): a prompt
about a screen or look gets the reminder; an edit of a `src/app` tsx or css file is refused until `emil-apple-design`
and `brooks-apple` were loaded in that session (`DESIGN_SKILL_GUARD=0` switches the lock off); CI `De 10` refuses
"Apple-rust: n.v.t." and wants the Apple twin named.

## Part 4. What Apple does not describe

Apple has no page for a wiring diagram, a car's build sheet, a 3D tyre, a work order or an archive of brochures.
A piece of our own still gets the Apple touch by going down this ladder, and stopping at the first step that answers:

1. **Does an Apple app do the same job?** Then that screen is the reference: ask Brooks for the screenshot and
   measure it (3 px per pt on an iPhone shot). A wiring drawing behaves like Maps (pinch, pan, tap a thing for a
   card from below). A car's papers behave like Files and Wallet. A configurator behaves like the Apple Store's.
2. **The nearest Apple piece.** A build sheet is a grouped list; a work order line is a row with a value on the
   right; a status is a label with a colour AND a word. Its rules then apply in full.
3. **Apple's principles**, when no piece is near (skill section 16 and the six native tests): the content first
   and the controls quiet; one main action; it answers the finger at once and can be interrupted; it comes from
   where it was tapped and goes back there; nothing new to learn that a standard gesture already does.
4. **Only the kit's measures.** Corners, spacing, type sizes, curves, materials and colours come from the tokens,
   never a new number. This is what makes an own piece look like it belongs: same radius, same press, same motion.
5. **Write it down.** The piece goes into `src/app/ui` (or the shared pieces list), into the style guide with the
   label **[Own]**, its Apple parent from step 1 or 2 ("behaves like Maps"), a line in this register and, where it
   can be measured, a check. `docs/agents/house-rules.md` already labels its rules [Apple], [Vercel] or [Own]; an
   [Own] rule without a named Apple parent is not finished.

When two steps disagree, the earlier one wins. When Brooks and the ladder disagree, part 2 moment 5 applies.

## Part 5. Better and better

Brooks, 2026-11-19: "zorg ook dat oude pagina's mee worden genomen. Maar ja, hoe krijgen we dit beter en beter?"

Getting better is a loop with a number, not a promise. Three numbers are kept, and each may only go down:

| Number | What it counts | Where it comes from |
|---|---|---|
| **Must findings** | measured mistakes on the live app, per page, popup and menu, and in total | the style audit with `--every`, both sides, always said together with "measured X of Y pages in the code" |
| **Pages only by eye** | Apple pages of part 1 that no script measures yet (53 on 2026-11-19) | the register |
| **Own copies** | places where a page still writes its own colour, button, text size or selected look | `check-design-system` ("Known, to tidy") |

`node scripts/apple/score.mjs <audit folders>` reads the audit's result and writes the day's line to
`/mnt/project-files/apple-kit/score-history.json`; the Monday round runs it after the audit.

The loop, every week:

1. **Measure** all pages, old ones first: a page nobody touched for months is measured exactly like a new one.
2. **Fix the kind, not the case.** The findings are grouped by kind; the biggest kind is fixed in the piece or the
   token, so every old page that uses it is repaired in one change. A page is only edited by hand when it wrote
   its own copy, and then the copy is replaced by the piece.
3. **Close the door.** Whatever was fixed by eye that week gets a measurement (a line in the style audit or in CI),
   so "pages only by eye" drops by at least one piece a week. Order: corners, filter and choice buttons, list
   rows, materials, loading and empty moments, gestures.
4. **Learn from Brooks.** Every correction he still has to make is a miss: it is fixed everywhere, written into the
   taste list the same day, measured if it can be, and counted. Fewer corrections per month is the real goal.
5. **Follow Apple and Emil.** `node scripts/apple/hig-rules.mjs` each Monday; a changed page is read and the register
   updated. Then `node scripts/apple/emil-sync.mjs`: `--pull` refreshes the copies in a PR (merged on green, invisible); a change
   marked BROOKS (it touches one of our own choices) goes to Brooks with `docs/agents/emil-vs-brooks.html` updated,
   then `--update` writes the snapshot.
6. **Score against the 10.** The same round marks the five pages furthest from a 10 and opens improvement PRs
   for them itself (`definition-of-10.md`, section 5): invisible fixes merge on green, visible ones become one
   "live?".
7. **Show it.** Brooks gets one picture a week: the three numbers against last week, and the one piece that was
   closed. Nothing else, unless a visible change needs his yes.

A week in which none of the three numbers went down is reported as such, with the reason.

## Part 6. Brooks's own UX rules

Brooks, 2026-11-19: "zo zijn er nog veel meer dingen, vooral ook UX." Apple's guide is one half; the other half is
what Brooks decided himself about how the app and the website should work. These were spread over chats and
memory, so a new chat did not apply them by itself. They live here now, with the same four answers (part 2,
moment 5) and the same loop (part 5). A rule Brooks gives in any chat is added here in the same change.

"Checked by" as in part 1: a script, or only by eye. Every "by eye" line is a candidate for a measurement.

### Choosing and deciding

| Rule | From | Checked by |
|---|---|---|
| One clear main action per page or section, at most one or two quiet alternatives. Four equal options means fewer clicks | Brooks, 14 Nov 2026 | audit `one-primary` |
| A flow asks one small, easy thing per step, the easiest first; one question per screen | Brooks, 14 Nov 2026 | by eye; bot Joost |
| Show or give first, then ask. After signing up she returns to where she came from | Brooks, Nov 2026 (onboarding) | by eye |
| A sign-up button says "Continue" / "Doorgaan", never "Register" | Brooks, 14 Nov 2026 | by eye (can be measured: the word on a button) |
| Never ask Brooks or a customer which options apply to "every car": write what is true for all | Brooks | by eye |
| Buying steps are steps for the buyer: calm, no urgency words, no counters. A no is fine | Brooks, 15 Nov 2026 | by eye; bot Mariette |
| Never leave a lead without a next step: every contact point ends in one clear thing to do | Brooks, 14 Nov 2026 | by eye |
| A work screen (Gum) has the thing itself big and two buttons, always in the same places; everything else is behind ⋯. Fixing happens on the thing itself, never in a popup or after a question | Brooks, 20 Nov 2026 | by eye |
| **Poka-Yoke (mistake-proofing)**: before building, ask *"what mistake can a customer, craftsman or AI make here?"* Make it impossible by structure (default, fixed choices, auto-save, undo, shared piece, CI gate), never with a warning or extra instruction text | Brooks, 16 Dec 2026 | by eye; CI / hooks where possible |

### What a page shows

| Rule | From | Checked by |
|---|---|---|
| Warmth never costs working room: on a work screen a welcome goes where space is empty (the Mac toolbar's greeting), never a photo band that pushes the work down ("je neemt waardevolle ruimte in") | Brooks, 21 Nov 2026 | by eye |
| Who you are, and Sign out, are always in one fixed place: the account row at the foot of the Mac sidebar (photo, name, menu), as in the App Store and Music | Brooks, 21 Nov 2026 ("ik weet niet waar ik kan inloggen of uitloggen") | by eye |
| Never a banner or slider that moves by itself: one still picture and a row she swipes herself | Brooks, 14 and 15 Nov 2026 | by eye (can be measured: a row that scrolls without a touch) |
| One layer: on a Mac a page fills the page's own card; never a second card with its own margin, radius and shadow inside it ("er is hier iets dubbel, qua de background", Chat) | Brooks, 9 Dec 2026 | audit `card-in-card` |
| Few small texts; a second line only when it says something new | Brooks | by eye |
| On the workshop board, an option of a choice that still waits for the customer (or that she said none to) is light grey, Start too, "as if it does not exist yet"; the ring to choose for her stays at full strength, and the "or" between options is one small line. Against Apple (no faded text) but fine: on purpose, workshop-only | Brooks, 21 Nov 2026 ("net alsof die nog niet bestaan", "afstanden niet te groot") | by eye |
| A customer screen always fills the page; what changed (new cars, archive news) is visible to her | Brooks | audit `empty-page`; by eye |
| Any mention of a car taps through to its page | Brooks | by eye |
| A shop part is always linked with its small photo | Brooks, 30 Oct 2026 | by eye |
| Loading shows the page's own grey shape; the B logo only when the app starts | Brooks, 14 Nov 2026 | by eye |
| A feature is introduced by one sheet from below: one real example, a headline of at most four words, one or two soft lines, ONE wide button, a round ✕ | Brooks, 12 Nov 2026 | by eye |
| A button people should press carries a picture of what it opens (a real piece: a wiring sheet, a manual cover, a paint, a number), never only a word or an icon: "mensen drukken op een kleurtje of een plaatje". Built as the archive home's doors (`rr-archive-ui/archive-doors.tsx`). Apple twin: the category tiles in Apple Music's Search | Brooks, 20 Nov 2026 | by eye |
| Tapping a card makes its photo grow into the real page, with the same cover photo, no menu in between | Brooks, 19 Nov 2026 | by eye |
| Not every page is dark: the black landing style is for /join and a few chosen places | Brooks, 15 Nov 2026 | by eye |
| The euro sign comes before the amount (Brooks 2026-12-19) | Brooks | audit `euro-before` |
| **On the Mac side by side wherever it fits**: a thing and what belongs to it stand next to each other, never stacked under it with empty space beside (paper left, its settings right and staying in view; list left, the opened row right). The phone stacks them, the thing first. Shared: `PAPER_AND_SIDE` + `SIDE_COLUMN`, `FORM_TWO_COLUMNS`, `PANE_TWO_COLUMNS` (a page in a `SplitWindow` pane), `SplitWindow`. Apple twin: Pages and Numbers (document + inspector), System Settings | Brooks, 10 Dec 2026 ("waarom staat het niet naast elkaar maar onder? mac kan toch naast, en kan dat op meer plekken") | by eye |
| The hairline between two rows starts at the text, never under the photo or icon, and runs to the card's right edge; the last row has none. Apple twin: Mail, Contacts, Settings (inset separators). Built on the shared `row-line` / `row-line-text` (globals.css, CI `own-row-line`), the Cars list (`CAR_LINE`, `cars-column.tsx`), the door lists (`DOOR_LINE`) and form rows | Brooks, 10 Dec 2026 (issue 1530: "dit ziet er niet uit die lijn zo", then "zet in apple style rules") | by eye (can be measured: a row's top border that starts at the card edge while the row has a photo or icon) |
| **Approved piece, reuse it** ("strak en chic"): the ask card on /join: one white rounded card row with a green round WhatsApp icon, a bold title ("Iets anders?"), one grey subline ("WhatsApp ons. We antwoorden zelf."), a › chevron; the whole row is the link. Use it wherever a page ends with a question for us (car pages, shop, archive, Blueprint). Apple twin: a Settings row with an icon | Brooks, 20 Nov 2026 | by eye |
| **Approved piece, reuse it**: the questions list on /join: a short title ("Vragen."), plain question rows that open in place (`<details>`), the answer below, no boxes around each one, the ask card right under it. Apple twin: Apple Support's FAQ lists | Brooks, 20 Nov 2026 | by eye |

Both approved pieces are in the kit since 20 Nov 2026: `AskCard` and `QuestionList` (`src/app/ui/ask-card.tsx`),
with the /join look unchanged; /join and /accessibility use them. A new page takes them from `@/app/ui`, never a
copy (`design-system.md`, the shared-pieces list).

### How it moves and answers

| Rule | From | Checked by |
|---|---|---|
| The six native tests on every screen: swipe back follows the finger, a text box never zooms, the current tab scrolls to the top, a sheet springs to its stop, a long list does not stutter, a button answers when the finger lands | Brooks, 15 Nov 2026 | audit `no-press`; the rest on a real iPhone |
| Gestures and sheets behave the same in the whole app | Brooks | CI `own-overlay`; by eye |
| Four kinds, as Apple's (Brooks 21 Nov: "4 varianten"): **full** (`cover`: the whole screen, behind the clock, only the grabber, as Apple Music's player; for something to look at, such as a document), **large** (to the safe area's edge, where Apple's stands: 59pt measured; ✕ left, ✓ right; making or changing), **small** (`half`: half the screen, Apple's "medium", grows to large; a quick pick; it floats 8px in from the sides and the bottom, as iOS 26's partial-height sheets do, WWDC25 "Build a SwiftUI/UIKit app with the new design"; a large sheet pulled down floats the same way, measured on Contacts' New Contact), and **page** (`zoom-card.tsx`: grows from its card, ‹ top left and no ✕ on a phone, the tab bar stays in front, swipe back from the left edge; ✕ stays on the Mac). Every sheet is pulled away from anywhere at its top and leaves at the finger's speed (`ui/sheet-drag.ts`); its top corners are 42 (`rounded-t-sheet`, measured on the player) | Brooks, 21 Nov 2026 | CI `check-design-system` `own-sheet-radius`; `/settings/design` shows all four; by eye |
| **A popup is as high as what is in it** ("Een pop-up moet zo hoog als dat de content die erin zit bestaat, vaak"): a short question, a tick or a signature hugs its content and leaves the page visible above it (`SheetShell calm fit short`), as Apple Pay's sheet does; large only for a form or list that needs the room | Brooks, 3 Dec 2026 (sign popup on the costing sheet) | by eye |
| A row of cards scrolls left and right only, never drags up and down | Brooks, 13 Nov 2026 | by eye |
| Reference sits where the work is: what a job needs (torque, later more) stands in the task itself, under Parts and Hours ("Torque onder parts en uren"), only when the job is about it, and on the car under Service; never a search ("de torque gewoon bij de task on hand"). Apple twin: Notes/Mail showing an attachment inside the item | Brooks, 25 Nov 2026 | `torque-book.test.ts` (`rowsForTask`); by eye |
| Pull-down search needs a firm, deliberate pull; never a sudden jump to a search page | Brooks, 15 Nov 2026 | by eye |
| At most three buttons in the top bar, with a hard edge | Brooks, 15 Nov 2026 | by eye (can be measured: buttons in the bar) |
| Chips stay on one line | Brooks, 28 Oct 2026 | audit `chips-one-line` |
| **An icon, a letter or a number sits in the exact middle of its circle**, measured on the ink, at most 0.5 px off ("anders zit hij net iets erboven. Dit zie je direct"). Icons come from `icons.tsx` and are drawn in the middle of their grid (a lucide glyph that is not gets a moved `viewBox`); text in a circle wears `TEXT_CIRCLE` (`round-text`: the line trimmed to cap height and baseline); a symbol that is not a letter (+, ✉) is an icon, never a typed character. Only Apple's optical exception stays: the play triangle sits right of its box middle. Apple twin: SF Symbols in a circle (Phone's keypad, Messages' initials) | Brooks, 20 Nov 2026 | CI `icon-centre.test.ts`, `check-design-system` `own-text-circle`; audit `off-centre` (`scripts/live-check/centre.mjs`) |
| Glass only over photos and on what floats, never on lists, forms or text cards; in balance on black | Brooks, 15 and 16 Nov 2026 | audit `glass-b`; by eye |
| A conversation is like Messages: only the car, the talk and the reply; attachments behind +, the rest behind ⋯ | Brooks, 19 Nov 2026 | by eye |
| Type straight away: a list you add lines to (parts, to-dos) ends in an always-open empty row, as in Reminders and Numbers. Enter adds and the cursor stays for the next; never an add field that only opens after a ＋ | Brooks, 20 Nov 2026 | by eye |
| A thing in a search list has a quick look: tap its photo, hold the row (iPhone) or right-click (Mac) and it shows large with Add and Open (`ui/quick-look.tsx`), the list unchanged under it | Brooks, 20 Nov 2026 | by eye |

### How Brooks is asked

| Rule | From |
|---|---|
| A proposal is a picture (before and after), never a list of options; ONE recommended action at a time | Brooks, 15 and 19 Nov 2026 |
| Never "A or B" on a look: Claude judges, Brooks sees one picture | Brooks, 10 Nov 2026 |
| Little text: only what he must do or see | Brooks, 15 Nov 2026 |
| A choice is made on the picture of the thing itself where it shows (the country on the plate's own blue band, `CarPlateField onCountry`), not in a separate row beside it | Brooks, 26 Nov 2026 |

**Next measurements for this part**, cheapest first: the word on a sign-up button, the number of buttons in the top
bar, a row that moves without a touch. Each one moves a line above from "by eye" to "audit".

- **Only the last pick is blue** (Brooks 2026-12-17, macOS Finder twin): in a path of picks (sidebar/strip place, parent columns, the tree above the pick) the earlier ones are soft grey (`finderRow("path")`, token `--path`, text and counts stay ink); the last is a soft blue plate with blue ink (`--picked`, `--picked-ink`). The iPhone bottom bar shows one place: grey pill `--bar-picked` (darker than the glass in dark mode) with blue sign and word, like Apple Music. Picture: `mockups/een-pad-selectie.html`.
