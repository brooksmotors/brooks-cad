# The 10: what "finished" means

The 10 is written down once, here, so Brooks never has to describe the end result. Every visible job is checked against
it: by a script where one can measure it, by fresh eyes where only an eye can. It holds no rules of its own: each line
points to the file with the rule and to the check. Who decides what is in ai-rules `GLOBAL_RULES.md`: a new screen or
other look is one picture to Brooks before building; the rest is built to a 10, merged and reported in one line.

A mark is honest: the number of lines below that hold, never rounded up. It goes in the PR, with what is still missing.

## 2. The 10

A visible change is a 10 when every line holds. Each line names where the rule lives and what checks it.

| # | Line | The rule lives in | Checked by |
|---|---|---|---|
| 1 | **Done is written down first**: one sentence, what it looks like, on which device, which check is green | `working-method.md` ("Every task says what done is") | the PR's "Klaar betekent" line (CI `De 10`) |
| 2 | **Works on iPhone 390 x 844 and Mac 1440 x 900, light and dark**: nothing overlaps, nothing is cut off, no empty space, every popup and menu included | AGENTS.md "Look at it yourself"; `security-and-operations.md` | `scripts/live-check/shoot.mjs` (SCHEME=dark for dark); `style-audit.mjs` 0 "must" (its `off-centre`: every icon and letter in the exact middle of its circle, at most 0.5 px) |
| 3 | **Apple calm**: the Apple twin is named, built from the kit only, the taste list is walked, Brooks's own UX rules hold | `apple-way.md` parts 2 and 6; `brooks-style-judge` | `style-audit.mjs`; CI `check-design-system`, `check-house-rules`, eslint `jsx-a11y`; the judge's taste list |
| 4 | **Fast and findable** | below | `scripts/live-check/lighthouse.mjs`; Gijsbert with `seo-checklist.md` |
| 5 | **Every bot gives a 10** | `.claude/skills/brooks-kopers/` (website), `.claude/skills/brooks-tester/` (inside the app) | the bot round, section 3 |
| 6 | **Before/after shown**: live now vs new, iPhone + Mac, one picture labelled NU and NIEUW | `brooks-kopers/lessons.md` ("How a result goes to Brooks") | the PR carries it |
| 7 | **Self-review**: point by point against line 1 and Brooks's ask, tests and checks run, edge cases named, everything skipped listed | `working-method.md` ("Before you say klaar") | a fresh reviewer (subagent, not the author) before Brooks sees it |

**Fast and findable, the numbers.** These are Google's own lines, not ours:

- Lighthouse performance, accessibility, best practices and SEO each **90 or more** on the phone (Lighthouse calls
  90-100 "good": developer.chrome.com/docs/lighthouse/performance/performance-scoring).
- **LCP 2.5 s or less, CLS 0.1 or less**, and INP 200 ms or less, the "good" Core Web Vitals (web.dev/articles/vitals).
  Lighthouse cannot press a button, so in the lab it measures **TBT 200 ms or less** as INP's stand-in.
- A website page also passes Gijsbert's `seo-checklist.md` on the published HTML (title, description, one h1,
  alt texts, hreflang, structured data, nothing that only lives in an overlay).
- An app page behind the login is not for Google: line 4 is then speed only (LCP/CLS from the live check), and the
  PR says "n.v.t.: behind login" for findable.

`node scripts/live-check/lighthouse.mjs` measures the website's top pages, one car page and the app's /join
(`--every` = the whole sitemap, `--desktop` = Mac). It needs a Chrome with a normal network: on GitHub (the weekly
run) or on the Mac, not in a cloud session (the proxy breaks Chrome's TLS); there, read the weekly run's table.

## 3. The bots give a mark

The bots already exist; this only adds the mark. Who looks at what (`.claude/skills/brooks-kopers/`):

| Bot | Looks at | Always |
|---|---|---|
| **Willemijn** (`willemijn.md`) | form, colour, photos, feeling | yes |
| **Mariette** (`mariette.md`) | every word, titles, page build | yes |
| **Gijsbert** (`gijsbert.md`) | bugs, motion, links, SEO | yes |
| **Joost** (first-time user, `lessons.md`, `app-round.md`) | can someone new do it without help, in every customer state | yes |
| **Imme** | speed and simplicity | yes |
| buyers b1-b8 (`buyers.json`) / customers c1-c5 (`customers.json`) | the page's real task: buy, ask, find her car's papers | on a website page / customer page |
| readers Lotte, Henk, Ria (`lezers.md`) | finding and reading long pages | on reading pages (archive, Library, stories) |
| **Remi** (`remi.md`) | prices, small print, trust | on a page with money or terms |

Every bot ends its report with `"score": <1-10>` and `"for_a_10": [what is still missing]`. The loop:

1. Run the bots (one Agent call per bot, as the skill says) **on the live page, right after the deploy** (Brooks
   2026-12-16: the bots browse the live site, so a PR could never earn their 10 before merge; six PRs stuck on it
   and 146 of 386 merged with the lock red anyway). Before merge the look is guarded by the fresh
   human review (skill `mens-route`, only GROEN merges). Under 9 after the deploy: the thread fixes forward at once in a
   new PR; something broken (a page errors, `/api/health` red): a revert PR first, then the fix.
   Credits (Brooks 2026-12-16, "vraagt dit niet teveel ai credits?"): one round after the deploy, only on a visible
   change, only the bots that fit the page (the three "always" bots + the one whose page it is), on the cheapest model
   that does the job (Sonnet). Invisible changes run no bots. The daily gate review is a script, no AI.
2. Anything under 10: fix what `for_a_10` names, everywhere it matches (both shells), and run that bot again.
3. **At most three rounds.** Still under 10 after three: stop and say why in one line in the result. Usually it
   needs something only Brooks has (a real photo, a price, a choice of his); ask that one thing.
4. A point that goes against a choice Brooks already made (apple-way part 3, the judge's "settled choices") does
   not count against the mark: the bot is told, the choice stays.
5. Honest limit, said once per report: bots lean agreeable and are not real customers. A 10 from the bots means
   "no friction found", not "it sells".

## 4. How it is checked (the lock)

A rule only in a document is a wish (`working-method.md`: hard rules are locks). So:

- **Every PR that changes something visible** (`src/app` pages, popups and styles, `src/components`, the design
  system, `public/` images) carries the filled-in **"## De 10"** block from `.github/pull_request_template.md`.
  CI `De 10` (`.github/workflows/ten.yml`, `scripts/check-ten.mjs`) fails the PR when the block is missing, a line
  is neither ticked nor "n.v.t.: <why>". The Bots line is ticked "na live"; its marks are not a lock before merge
  (they come after the deploy, part 3), and Brooks's own typed "merge NNNN" passes a red De 10 through
  `node scripts/safe-merge.mjs NNNN --brooks "<his words>"`, never a red test. "Apple-rust" is never n.v.t.: it is ticked and
  names the Apple twin (Brooks 2026-12-03, after four visible PRs in a row skipped it with "n.v.t."). A PR that touches those files but changes
  nothing on screen writes one line instead: `Zichtbaar: nee, <why>`. Editing the description re-runs the check.
- **A change to a shared piece** (`src/app/ui`, `globals.css`, `sheet-shell`, `form-rows`, the header pieces ...; list in
  `scripts/check-ten.mjs` `isShared`) also carries a **"## Raakt"** block: every page, popup or screen it reaches, from a
  grep, both shells (Brooks 2026-12-03: "als ik een scale update doe, worden alle pagina's dan meegenomen?"). Empty is
  refused; "n.v.t.: <why>" when it reaches none. This applies even with "Zichtbaar: nee".
- **The sketch is the contract** (Brooks 2026-12-03: "nu wordt er iets voorgesteld en dan bouw je het heel anders. Dat is
  gewoon niet hoe ik eigenlijk wil dat het werkt"; the ignition check, PR #1315, differed on seven points from the
  approved picture because the builder chose a house rule or shared piece over it). A visible PR names its sketch in
  the De 10 block (`Plaatje: <path or link>`, or `n.v.t.: <why>`). With a sketch it carries **"## Checklist plaatje"**,
  every element numbered and ticked when the build matches it, and **"## Afwijkingen van het plaatje"**: each
  difference with Brooks's yes, or "geen". An unticked element or an empty block is refused. The side-by-side picture
  (sketch | built, iPhone + Mac) goes in the PR (`brooks-werkwijze` habit 4). The sketch is
  drawn on the real page with real data, and a fresh agent (not the builder) compares sketch and build before the
  merge; the PR carries its result as `Frisse controle: <n> verschillen, <what was done>` (Brooks 2026-12-03,
  after #1318 and #1322 drifted from a sketch drawn on an empty canvas with fake data).
- The check reads what the thread wrote; it cannot see the screen. So the screenshots and bot reports behind each
  ticked line are attached in the thread, and the fresh reviewer (line 7) checks that the ticks are true.
- After the deploy: `style-audit.mjs --changed <merge range>` on the live app, as AGENTS.md already says.

## 5. Every week: score the live pages and improve them by itself

**Paused 2026-12-22** (Brooks: more economical): the Monday round is off. The light weekly check (Mon 11:47 Amsterdam)
reads step 1's table and reports the worst pages to the coordinator; steps 2-4 run only when asked.

Part of the app manager's Monday round (scheduled task, Mon 08:47 Amsterdam), which already runs the style audit
`--every`, `scripts/apple/score.mjs` and the customer-app sweep. The 10 adds one step to it:

1. **Measure.** GitHub runs `.github/workflows/ten-weekly.yml` at 07:17 Amsterdam: Lighthouse on the live pages,
   phone and Mac; the table is in the run's summary and its artifact. The round reads it, together with the
   style audit and the sweep of the same morning.
2. **Mark.** The round picks the **five pages furthest from a 10** (most "must" findings, lowest Lighthouse,
   oldest bot mark) and runs the always-bots on them for a mark and `for_a_10`.
3. **Improve.** For each page under 10 the round opens an improvement PR itself, the kind before the case (fix the
   piece or token, so every page that uses it gets better; apple-way part 5):
   - an **invisible** fix (speed, image size, alt text, a heading, a missing label, contrast that looks the same)
     merges itself once CI is green and the bots agree;
   - a **visible** fix to a measured fault ships after the human review (`mens-route`); another look is one picture to
     Brooks first;
   - the **website** (Framer) is publishing: proposals with before/after, Brooks says "live".
4. **Show it.** One line in the Monday message: how many pages are a 10 this week against last week, and the one
   piece that was closed. A week without progress is said, with the reason.

The history is kept in `/mnt/project-files/apple-kit/ten-history.json` (one line a week: pages measured, pages at
a 10, under a Lighthouse line, bots' average), next to the Apple way's own `score-history.json`.

## 6. Where this comes from

It is Anthropic's own way of working with Claude Code (code.claude.com/docs/en/best-practices, read 2026-11-20)
and the talk in `working-method.md`, made concrete for Brooks. Checked line by line; it matches:

| Anthropic says | Here |
|---|---|
| "say what 'fixed' looks like up front" (Write a specific prompt) | line 1, "Klaar betekent" |
| "Brainstorm with Claude first" | one picture before a new screen |
| "Give Claude something it can run that comes back pass or fail", so it closes the loop itself | `style-audit.mjs`, `lighthouse.mjs`, CI, the bots' marks |
| review "by someone who didn't write the code ... a fresh subagent that never saw your conversation" | line 7, the fresh reviewer |
| "Enforce the rules that can't have exceptions" (a rule in a file is not a lock) | CI `De 10` |
| after two failed corrections, write a better prompt instead of a third | at most three bot rounds, then name what is missing |

When Brooks still has to correct a finished 10, that is a miss of this file: the lesson goes into the line it
belongs to (and its check, if it can be measured) the same day, exactly as apple-way part 5 step 4 says.
