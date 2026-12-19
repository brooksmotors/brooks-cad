---
name: "brooks-style-judge"
description: "Claude as the Brooks style judge: before ANY screen, change or mockup of the app or website is shown to Brooks or merged, measure it live (scripts/live-check/style-audit.mjs), run the taste checklist against Apple's own apps, fix what is off, and only then show it. Use for every UI change, every new screen, 'is dit onze stijl', 'doe het zoals Apple', 'check de stijl', and the weekly sweep."
---

# The style judge

Brooks, 2026-11-10: "waarom moet ik zeggen van he dit is niet onze stijl of gebruik meer apple doe dit zo. Waarom
moet ik alles bedenken, jij moet mij hierin gaan vervangen."

So Claude is the judge of the house style, not Brooks. A screen reaches Brooks only after it has passed this
skill, and Brooks never gets a style question that Apple already answers. If he still has to correct a style
point, that is a miss of this skill: add the lesson here the same day (step 6).

The one door to every style rule is `docs/agents/apple-way.md` (part 0 says which file holds what and who wins
when two rules disagree). This skill is the procedure. The rules it checks live in their own files (read the one you need, do not copy):
`emil-apple-design` (how it feels, Emil's plugin) + `.claude/skills/brooks-apple/SKILL.md` (Apple HIG and our choices on top), `src/app/ui/README.md` + `docs/agents/design-system.md`
(the pieces and measures), `docs/agents/house-rules.md` (the ten house rules), `docs/agents/writing-style.md` (texts).

When Brooks comments on a look, answer with one of the four answers of `docs/agents/apple-way.md` (part 2, moment 5):
Apple says the same, Apple says nothing, against Apple but accepted (goes on the list in part 3), or against Apple
and it harms someone. A choice on that list is never reported or "fixed" again.

## When it runs

- Before a mockup, a before/after or a merge question goes to Brooks (no screenshot passes without it).
- On every new screen, both shells (`(app)` workshop and `(portal)` customer), iPhone 390 x 844 and Mac 1440 x 900,
  light and dark.
- Weekly, one Apple chapter by eye over the whole app (the rota in `docs/agents/apple-way.md`, part 2, moment 2), and
  `node scripts/apple/hig-rules.mjs` to see whether Apple changed a page.
- Weekly, with the app manager's Monday run: `--all-customer` and `--all-staff`, findings fixed or routed.

## Step 1: measure (the script)

```
node scripts/live-check/style-audit.mjs --customer /mine /account          # customer pages, as the demo customer
node scripts/live-check/style-audit.mjs /vehicles /todo                     # workshop pages, as the read-only test owner
node scripts/live-check/style-audit.mjs --all-customer --all-staff --out style-audit   # the main pages only (quick)
node scripts/live-check/style-audit.mjs --every [--customer]                           # EVERY page in the code + its popups and menus
node scripts/live-check/style-audit.mjs --changed origin/main~1..origin/main          # after a deploy: only what the change touched
node scripts/live-check/style-audit.mjs /vehicles --popups                             # named pages with their popups and menus
```

Never say "all pages" after `--all-*`: that is about 40 main pages of more than 400. Only `--every` is all, and its
`pages.json` says how many of the code's pages were measured and which had no live example. After every deploy of
a visible change run `--changed` on the merge range (Brooks 2026-11-19: "ook een nieuwe pagina checken als die
live gaat").

A page that looks right can still be stuck (Brooks 2026-11-25: the shop's "Add to set" popup cut off, nothing to
click; no check saw it, because they all look at a page as it loads). So a list with a Select bar is also clicked
through, on the Mac and the iPhone: `node scripts/live-check/select-bar-check.mjs` (ticks two rows on a SHORT list,
opens what the bar offers, closes it, and clicks the page under it). Run it after every change to the shop, its bar
or a popup that hangs on a bar, and in the weekly sweep. A new bar with a popup gets its own steps in that script.

It is read-only (GET only) and writes `style-audit.md`, `style-audit.json` and one picture per "must" finding with
the spot ringed in red. It measures what a browser can:

| Rule | Level | Source |
| --- | --- | --- |
| page never wider than the screen; text never cut off without "…" | must | brooks-apple "lessons from the live check" |
| contrast 4.5:1 (3:1 large); no faded (opacity) readable text | must / look | WCAG 1.4.3, house rule 8 |
| text 11 px or more (tab bar labels 10); sizes from the type scale | must / look | Apple type, tokens.css |
| tap target 24 x 24 or more unless spaced (2.5.8); every control has a name | must | WCAG 2.5.8, 4.1.2 |
| field has a label, not only a placeholder | look | Apple forms, WCAG 3.3.2 |
| one blue primary button per screen | look | house rule, `btn("primary")` |
| one h1 per page | look | brooks-apple lessons |
| chip rows on ONE line | must | Brooks 2026-10-28 |
| euro BEFORE the amount | must | AGENTS.md |
| no raw `{x}`, `undefined`, `NaN` on screen | must | |
| popup ✕ black (light) / white (dark), never grey | must | Brooks 2026-11-10 |
| round top buttons glass B, never white with a border | must | Brooks 2026-11-10 (PR #541) |
| texts never overlap | must | AGENTS.md look-yourself rule |
| running text at most ~90 characters a line | look | reader bots (Baymard 50-75) |
| never a nearly empty page | must | `EmptyState` |

Fix every "must" before anything else. A "look" is your call with step 2; when you keep one, say why in one line.
A false alarm is a bug in the script: fix the script, do not ignore the rule.

**Press and motion (2026-11-19).** The same run holds every link and button on the first screen down
(Chrome's forced `:active`) and reads how it moves:

- `no-press` (must): it looks exactly the same while held. Every control answers the finger. Buttons do through
  the global rule in globals.css, a row link greys, any other link dims; a new kind of control needs its own answer.
- `odd-curve` (look): it moves on a curve outside the one set in `src/app/ui/tokens.css` (`--ease-move` for what
  travels, grows or is pressed, `--ease-fade` for colour and opacity, linear only for a spinner). Never write a
  `cubic-bezier(...)` or `ease-out` of a page's own.

`--no-press` skips the pass when you only want the layout rules.

## Step 2: judge the taste (what a script cannot see)

Look at your own screenshots, one screen at a time, and go down this list. Each line is something Brooks or Renk
once had to say themselves.

**The style guide first** (Brooks 2026-12-04: "niet dat je weer een nieuwe knop maakt")
- [ ] Every button, round button, picked look, search field, back button, icon and text size on the screen is one of
      the style guide's variants (`docs/agents/design-system.md`, "The style guide"). One that is not: it changes to the
      nearest variant, or it carries `// own-ui: <why, Brooks date>`. Never a sixth button or a new size of its own.

**Shape**
- [ ] Name the Apple app this screen is like (Settings, Wallet, Photos, Maps, Mail, Messages, Music, Files, Find My)
      and open it next to ours (apple.com / HIG pictures / his screenshots). Where ours differs without a written
      reason, ours changes.
- [ ] Settings-like pages are iOS Settings: grouped inset cards of rows, a short label on the left, value or switch
      on the right, a chevron row for each deeper place, small section labels. Few groups; anything rarely used goes
      one level deeper behind a row (Brooks chose "Privacy and chat" as one row, PR #558).
- [ ] One purpose per page, one primary action. No big buttons inside modules: the row itself opens.
- [ ] Buttons keep their places (Brooks 2026-11-15, Gum: "knoppen altijd op dezelfde plek houden"): when one screen
      shows item after item, the same buttons stand in the same order and spot on every item; the state only decides
      which one is blue or dimmed, never which are there. Text above them has a fixed height (one line, the rest
      behind ⓘ) and a toast lies over the page, so nothing shifts under a thumb.
- [ ] A screen where you answer someone is Messages (Brooks 2026-11-19 on the Blueprint answer: "mag een stuk schoner",
      "herdesign"): who or what it is about, the lines straight on the page, ONE answer card with a + and the one blue
      button. What goes along with the answer sits behind the +, every other action (check mail, mark, open elsewhere,
      delete) is a row of the bar's ⋯, never a button or blue link on the page.
      The field stands fixed at the foot of the screen (the shared `ComposerDock`, riding the keyboard, never floating up
      under the last line), the thread scrolls above it and opens at its end, and an opened conversation has no tab bar
      until you go back (header `person` mode, as Chat). Brooks 2026-11-19: "het type boxje altijd onderin vast",
      "waarom staat de navbar er dan nog in"; first said 2026-10-21 for Chat.
- [ ] Filters: never every option laid out as a row of chips (Brooks 2026-11-19, the wheel list: "nou zet je gewoon
      alle filteropties neer ... een soort drop-down"). Two or three chips for the main cut; a choice with more answers
      (a size, a width, a brand) is ONE chip that opens a menu with a tick (`MenuPopover`), as Apple's pull-down
      buttons do, and names what is picked.
- [ ] Nothing twice: no second door, no repeat of what the hero already shows, no duplicate page.
- [ ] No empty room: no big "0", no grey box, no empty tile; `EmptyState` with icon, one line and one action.
- [ ] No missing-field nags (orange warnings) on tiles; missing data waits quietly in its popup.

**Pieces**
- [ ] Top and floating buttons: glass B (`.glass-btn`, `--bar-btn`), one size, a single button is a dot, several
      share ONE pill in the order + · ⋯ · bell · settings; back is a bare ‹. On the Mac the toolbar pill ‹ ›.
- [ ] Popup ✕: black in light, white in dark. Every popup is `sheet-shell.tsx`.
- [ ] Maps: as little glass as Apple Maps, one pill on the right, zoom buttons only on the Mac.
- [ ] 44 is the TAP area, not the visible size: controls in bars, rows and chips look 32-36 with an invisible 44.
      No padding that makes text lists taller. Chip rows fit on one line (shrink the padding, or one row that
      scrolls). Compact text links in data rows (an invoice link, a part name) keep their size: bigger made them
      worse (Brooks 2026-11-03); the script reports them as "look".
- [ ] Photos keep their own shape (first screen between 4:3 and square), no blurred fill, tiles 3:2 with the focus
      point; a car is always tappable to its own page.
- [ ] A product shot on white (parts, shop) sits in a white well edge to edge, also in dark, the whole part in view,
      like the Apple Store's tiles: no grey mat or margin around it, and not zoomed in (Brooks 2026-11-10: a white
      block with a grey border "is ook niks").

- [ ] One icon per concept, app-wide (Brooks 2026-11-10: "je kan niet op twee verschillende plekken een verschillend
      logo of icoon hebben"): sale, service, documents, chat, archive, settings... each has ONE line icon, and at most
      one app icon besides it, in the same colour everywhere. A new screen takes the icon `nav-data.ts` already uses.
      The map so far (Brooks 2026-11-11 corrected it): Settings `Gear` (a person is only for a profile), Archive as a
      place `Landmark` (the box `ArchiveBox` is only the "put away" action, it felt like throwing away), Apps
      `AppsIcon`, Service AND oil `Droplet`, paint `Palette`, invoice / Jortt / bookkeeping / sale `Receipt` (always the
      euro sign, never lucide's dollar one), The Check `ClipboardCheck`, To do `SquareCheck`, MOT `BadgeCheck`, part
      numbers `Hash`, photo `Camera`, notifications `Bell`, active now `Activity`.

**Colour and type**
- [ ] One accent (#0071e3; small blue text #0066cc on grey); status through `text-success` / `text-warning`.
- [ ] Dark: pure black page, see-through fills, labels on fills in ink, never grey on grey.
- [ ] Type from the scale only (`text-title` 28, `text-heading` 20, `text-body` 15, `text-small` 13, `text-caption`
      12, `text-label` 11); section labels small caps.

**Words**
- [ ] Labels of 1-3 words, in her language (`appT`), never a Dutch word on an English screen or the other way, never
      a staff or debug word on the customer side.
- [ ] Prices "37.500 €"; car texts follow `writing-style.md`; nothing invented.
- [ ] Privacy: a customer sees of another customer only her username, else "Owner of <car>".

## Step 3: the bots

Then the test bots (`.claude/skills/brooks-kopers/`; Imme has no brief file in the repo yet): Willemijn (design), Imme (speed, simple), Gijsbert (SEO,
bugs), Mariette (texts), and for long reading pages Lotte, Henk, Ria (`lezers.md`). Their findings count; when one
clashes with a rule of Brooks, name it. Each gives a mark and what it misses for a 10; the MERGE question goes to
Brooks only when every mark is 10, or after three rounds with the reason (`docs/agents/definition-of-10.md`). Showing a
picture mid-build needs Voorcheck 9/10 (brooks-werkwijze rule 7), scored ONLY on the 10 points of
`docs/agents/voorcheck-rubric.md` with proof per deduction and the previous round carried forward (Brooks 2026-12-16:
rounds contradicted each other); an honest 8 after 3+ rounds may be shown, never below 8.

## Step 4: decide yourself

Brooks does not decide style. Pick Apple's answer and build it. Ask him only about money, legal, publishing outside
the app, or a direction with no Apple precedent at all, and then with ONE recommended option. Never send an
"A or B?" on a look.

## Step 5: show it

A visible change goes to Brooks with before/after screenshots (iPhone + Mac, the change-overview format: red goes,
blue moves, purple new, and a list of what is gone), plus one line "Stijlcheck: 0 must, bots: …", and opens with the honest mark: "Dit is een N. Voor een 10: … Is dit de
richting?" (`docs/agents/definition-of-10.md`, 1b). An invisible fix
(contrast, names, tap areas that look the same) merges itself on green CI.

## Step 6: learn

When Brooks (or Renk, or Tom) still corrects a look:
1. Fix it everywhere it occurs (grep both shells), not only on the screen he named.
2. Add the lesson to step 2 here, with his words and the date, in the same PR.
3. If a browser can measure it, add the rule to `style-audit.mjs`.
