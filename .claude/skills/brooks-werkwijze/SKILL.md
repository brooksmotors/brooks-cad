---
name: "brooks-werkwijze"
description: "Five working habits for every change in the Brooks app: a plan that names every page it touches before building, evidence before saying klaar, and the root cause before a fix, the approved sketch as the contract, and short threads with a handover block. Use for every build job, bug fix and 'is dit klaar' moment, next to brooks-apple for anything visible."
---

# Brooks werkwijze: the five habits

Brooks, 2026-12-03: "ik heb het gevoel dat er zo weinig structuur en overzicht is ... en dat als ik een scale update doe, alle pagina's niet meegenomen worden, of dat ik ergens werk en het andere deel kapot gaat."
These three habits come from the Superpowers plugin (github.com/obra/superpowers, MIT, Jesse Vincent: `writing-plans`,
`verification-before-completion`, `systematic-debugging`), cut down to what fits our setup. We do NOT use its mandatory
TDD, worktree or subagent workflow: our own work order (picture, his direction, build, merge) and `docs/agents/working-method.md` stay.

## 1. A plan that names every place before building

Before the first edit of a change that touches a shared piece, a token, a rule or a pattern that repeats, write the
plan in the thread (one short list, no document):

- **What and why**, in one sentence, and what "klaar" looks like (acceptance criteria, as `working-method.md` says).
- **Every place it reaches:** grep the whole repo for the pattern or piece (`rg`), in BOTH shells (`src/app/(app)/` and
  `src/app/(portal)/`), and list the files or screens. "Scale update", a new token, a shared piece changed: the list is
  what makes every page come along. A place left out is named with the reason.
- **What could break next to it:** the pieces that use what you change (shared pieces list in AGENTS.md), and the one
  check that would catch it (a test, `check:ci`, the style audit, a screenshot).
- **Steps** small enough that each ends in something you can check (vertical slices: schrijf nooit meer dan ~100 regels code zonder tussentijds te testen/verifiëren).

At the end, walk the list again: every line is done, or said not done.

## 2. Evidence before "klaar"

No success word without the output in the same message. "Should work", "looks right", "the agent said it passed" are not evidence.

1. Name the command or look that proves the claim (tests, `npm run check:ci`, `style-audit.mjs --changed`, the live screenshot).
2. Run it fresh. Read the whole result, count the failures.
3. Say what you saw. If it fails, say so with the output.
4. **Bij elke refactor / opschoning — 4 vragen:** (a) zelfde output voor elke input? (b) zelfde error-gedrag? (c) zelfde side-effects/volgorde? (d) alle bestaande tests groen zonder de tests aan te passen?

| Claim | Needs | Not enough |
|---|---|---|
| Fixed | the original symptom no longer happens | the code changed |
| Passes | this run's output, 0 failures | an earlier run, "should" |
| Visible change done | live screenshots iPhone 390x844 and Mac | it builds |
| Every page | `--every` and the list from habit 1 | the main pages |

| Rationalisatie (smoes) | Werkelijkheid (geen uitzondering) |
|---|---|
| "Klein tekst-/config-wijziginkje, check niet nodig" | Draai de gerichte check of `npm run check:ci`. |
| "Raakt maar één pagina" | Grep altijd (`rg`) in `(app)/` én `(portal)/`. |
| "Voorcheck doe ik bij de merge wel" | `voorcheck-gate.py` blokkeert bij elk tonen, ook halverwege. |
| "Ik refactor dit naastliggende stuk meteen mee" | Strikte taakscope: geen drive-by refactoring. |

A command that was not run is listed as not run.

## 3. Root cause before a fix

For a bug, a red CI or something that "suddenly breaks": no fix before you know why.

1. Read the error to the end (line, file, code). Reproduce it, or say you cannot.
2. What changed (`git log`, the diff, a new dependency or setting)? Where does it stop being true: follow the data backwards.
3. Say the cause in one sentence, with the proof. Then fix the cause, once, and check with habit 2.
4. A fix that did not work: stop and go back to 1; do not stack a second guess on the first.
5. When the cause is a missing rule or check, add it in the same change (a line in `docs/agents/`, a CI check).

## 4. The approved sketch is the contract

Brooks, 2026-12-03: "nu wordt er iets voorgesteld en dan bouw je het heel anders. Dat is gewoon niet hoe ik eigenlijk
wil dat het werkt." (The ignition check differed on seven points from his picture: title gone, the three-choice start
gone, no photos in the rows, a label hidden, a grey instead of a blue button, English, a red frame. Each time the
builder silently chose a house rule or shared piece over the sketch.)

1. **Draw the sketch ON the real page** (Brooks 2026-12-03 21:15, "ja dat is goed"): start from a screenshot of the live
   page (or the page it lands in, e.g. the existing set page), with real data (real part names, counts, photos; never
   XXX numbers or empty photo boxes) and only existing kit pieces, in the page's language. Best of all: a rough first
   version in the app itself behind a preview, shown as the sketch. A sketch on an empty canvas with fake data is what
   made builds drift (#1318: 3 parts drawn, 2 built, a drop icon instead of the kit photo; #1322: a calm set list drawn,
   the busy product page built).
   **Before Brooks chooses:** lay it beside the house rules and the shared pieces. Every clash goes into his one
   choice, with advice. Never after.
2. **After his yes, build the sketch.** Number every element of it in the PR's "## Checklist plaatje" before the first
   edit. A new clash while building: stop and ask one question; never choose silently.
3. **Before "klaar" or the merge question:** make one side-by-side picture yourself (sketch | built, iPhone 390x844 +
   Mac), tick each element only when it matches, and list every difference under "## Afwijkingen van het plaatje"
   (with Brooks's yes) or write "geen". Attach the picture. CI `De 10` refuses an unticked element or an empty block.
4. **A fresh checker, not the builder** (Brooks 2026-12-03): before the merge question a fresh agent (Agent tool,
   no build context) gets only the sketch, the built screenshots (iPhone + Mac) and the numbered checklist, and lists
   every difference it sees. Each one is fixed or goes under Afwijkingen with Brooks's yes. The PR says what it
   found: "Frisse controle: <n> verschillen, <what was done>" (CI `De 10` refuses the PR without that line).
5. **Number the picture, not a word list** (Brooks 2026-12-04, after PR 1358 built a floating glass strip where the
   approved picture had a window frame with the page as a card): the checklist is drawn ON the picture, numbers in
   the image, and covers the layout itself (frame, corners, what lies on what, where the top row sits), not only the
   pieces. A word list made from the picture loses what you did not think of; what has no number is not built.
6. **A difference is never parked.** Build it as the picture, or ask Brooks BEFORE with a decision card. Under
   "Afwijkingen" only "geen" or a line with "Brooks ja <yyyy-mm-dd>"; "wacht op ja" is refused by CI `De 10`, and so
   is a PR without "Naast het plaatje: <image>" (picture and build side by side at the same size, shown with the
   merge question).

7. **A gate at SHOWING, not only at the merge** (Brooks 2026-12-10, after a messy unchecked picture in the wiring
   thread: "dat mag nooit meer zo gebeuren ... waarom is er niet in de basis van het bouwen al een poort?"). No picture,
   screenshot, mockup or build reaches Brooks, mid-build too, before a FRESH agent (Agent tool, general-purpose, never a
   fork, never the builder) ran apple-design (emil-apple-design + brooks-apple) and brooks-style-judge (style-audit +
   taste list, bots where visible) against the approved picture, scoring the 10 fixed points of
   `docs/agents/voorcheck-rubric.md` (proof per deduction, previous round in its prompt). Below 9/10 is not shown: fix,
   check again; after 3+ rounds that keep disagreeing an honest 8 may be shown, never below 8 (Brooks 2026-12-16). The checker
   ends its report with `VOORCHECK <path> <N>/10` per picture; the message carries
   `Voorcheck: N/10 · frisse agent · <wat gefixt>`. A change bigger than text (e.g. buttons per row) gets a new picture
   first; never bolt UI onto a built screen. Enforced by the hook `scripts/voorcheck-gate.py` (refuses the message
   otherwise; it checks the exact bytes, so a picture changed after its check needs a new check).

## 5. Short threads, clean handovers (against context rot)

Brooks, 2026-12-04: keep threads short so old chat does not steer the work, "zonder dat ik het zelf hoef te bewaken".

1. **One thread, one bounded task.** A new step that is new work, or being stuck, starts a fresh thread (ask the
   coordinator), not a longer one.
2. **Stop signs:** lots of steering, old choices coming back, the same question twice, or ~40+ messages. Then stop,
   write the block below, and let a fresh thread continue from it.
3. **The handover block**, after every finished step or PR (max 8 lines, in the thread and into project memory):

   ```
   Doel: <one sentence>
   Gekozen richting: <what Brooks chose> + <link/path to the approved picture>
   Wat is af: <PR numbers, merged or open>
   Volgende stap: <one step, who>
   Open vragen: <for Brooks, or "geen">
   Relevante bestanden: <paths>
   ```
4. **In doubt, read the source, not the chat:** the current code on `origin/main`, the approved picture, the PR and
   `docs/agents/`. Chat memory (and a compacted summary) can be out of date.
