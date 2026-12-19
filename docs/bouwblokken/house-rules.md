# The house rules for UI, part popups, error pages

Moved word for word out of AGENTS.md on 2026-10-21 so it no longer loads on every turn. Read it before working in this area.

## The house rules for UI: one pattern per situation (since 2026-10-09)

Renk: "consistentie is soms ver weg", "navigatie moet overal zelfde zijn". The app grew page by
page and every session re-invented back, save and popup. These rules are his picks on
`mockups/ui-rules.html`, each labelled with where it comes from, because he wants to know when
he is doing something different: **[Apple]** = Apple's Human Interface Guidelines, **[Vercel]**
= Vercel's Web Interface Guidelines (the guidelines, not their dashboard), **[Own]** = Renk's
own choice that Apple and Vercel do not back. Keep the label when you quote a rule. The app does
not follow all of this yet: the deviations are listed per rule in that mockup and get fixed one
at a time, each shown to Renk first (see the tidy round). New work follows the rules from today.

1. **Back.** ‹ goes one step up, to the page you opened this from; a swipe from the left edge
   does the same. [Apple] The button is the round glass chevron with no name, where you are
   reads under the title (Renk 2026-10-10, mockups/back-with-name.html). [Apple iOS 26; iOS
   7–18 named it] That page comes back exactly as you left
   it: same tab, filter and scroll position, so tab and filter live in the URL. [Vercel] A page
   opened cold (a push, a shared link, Chat) goes up to its parent in the structure, in its
   default state, and never out of the app (`replaceNav`, "bars never sink").
   Worked out 2026-10-14 (Renk: "als ik op terug druk, dat ik weer bij het begin van het scherm
   zit", mockups/back-where-you-were.html). **Back is always where you were, however long ago**:
   never a rule by time (you could not tell beforehand which you get). [Apple; W3C COGA "Let
   Users Go Back": "Always let the user return to a previous point"; WCAG 3.2 Predictable] What
   comes back: every tab, chip, filter, sort, unfolded "More" and picked row, because each lives
   in the address through `useUrlChoice` (src/app/use-url-choice.ts: written in place, no new
   history step; a default leaves the address plain) [Vercel: "URL reflects state"]; the scroll
   of the page AND of every column that scrolls by itself (`(app)/scroll-memory.ts`, by its place
   in the page); and the row you opened, marked for a moment with the keyboard focus on it, so a
   screen reader lands there too. **Starting over is your own tap** on the place you are on (its
   tab in the phone bar or its sidebar row, the link with `aria-current="page"`): the address
   loses its switches and every column goes to the top. [Apple: tap the tab you are on] So a
   switch that a link on the page leaves from is a `useUrlChoice`, never a bare `useState`; a
   choice that is a preference rather than a place (List · Grid · Gallery, a column's width)
   stays remembered on the device.
2. **Back on the Mac is only the ‹ › pill** in the toolbar, with the sidebar showing where you
   are. No breadcrumbs, no "← Name" or "Back to …" links inside a page; every page has the pill.
   [Apple] The pill is the browser's back and must always work. [Vercel]
3. **Saving: what you type saves itself; a button only for what goes out.** A typed fact,
   text or price saves itself and says "Saved ✓" (`src/app/auto-save.tsx`; a whole form:
   `src/app/auto-form.tsx`), also when a customer will later read it (Renk 2026-10-10, pick
   4A, as he chose for the asking price on 2026-09-07). A button stays for a press that
   CREATES a row, SENDS, SHARES or PUBLISHES something, or is dangerous (delete, a password, a
   role). [Own, in line with Apple] Never lose an edit silently; show it is saving and that it
   worked. [Vercel]
4. **Where Save sits:** on a page, top right in the bar, Cancel or ‹ top left, never a Save
   at the foot of a page's form, never two. Enter does the same as Save. [Apple] A page declares it
   once with `SetPageHeader action`; the phone bar and, since 2026-10-10, the Mac toolbar
   (`desktop-page-bar.tsx`) both draw it. Do not draw a Mac-only Save in the content.
   **In a popup** (Brooks 2026-12-03, `mockups/popup-hoogte.html`): a phone popup is as high as what is in it,
   never past the clock's line. A SMALL popup (as high as its content; on a Mac the card in
   the middle) has no ✕ or ✓ in its corners: Close and its one blue button (Add, Save, Sign & send, Pay) stand
   side by side at its foot, Close left, like Apple Pay and the Mac's own sheets. A small popup that saves itself
   has only the ✕ on a phone (Apple, 2026-12-11) and one Close at its foot on a Mac. A FULL popup (one that reaches the clock's line: a long list, search, a map; `large`)
   keeps ✕ top left and ✓ top right. All of it is drawn by `(app)/sheet-shell.tsx` from `action`; a popup never
   draws its own foot buttons or corner buttons. A two-answer popup (a line of her costing sheet: Skip | Do it,
   Brooks 2026-12-03, `mockups/offerte-tekenen-twee.html`): `action.alt` replaces Close with the second answer, as
   an Apple alert's two choices; swipe, Esc and the shade still close. [Own, Apple Pay]
   **The grabber and the ✕ as Apple's sheets** (Brooks 2026-12-11, chose "Zoals Apple" on the popup redesign,
   HIG Sheets: "Include a grabber in a resizable sheet", a Close button "in most sheets"; replaces "never both" of
   2026-12-05): on a phone a FITTED popup (as high as its content, `fit`/small) has the ✕ and no grabber, unless
   Close already stands at its foot (then neither on top); a RESIZABLE popup (a half sheet) has the grabber AND
   the ✕; grown to full, or a FULL popup, the ✕ alone. `(app)/sheet-top.ts` decides, `sheet-top.test.ts` tries
   every case and refuses a page that draws a grabber next to a ✕ of its own. On the Mac the inspector stands
   10 px from the window on every side, radius 26, title and ✕ on one line (popup plaatje v6). [Apple]
5. **A page is a place; everything ON a place opens in the popup.** A place is a thing's own
   home (a car, a customer, a work order) or a list you browse: a full page. Its settings, its
   To do, a list that belongs to it, and editing one field open as the ONE bottom popup
   (`(app)/sheet.tsx` over an intercepted route with its own address, or `(app)/bottom-sheet.tsx`
   for Cancel · title · Save). A field's photos sit in the same popup under the value, with
   "+ Photo"; each photo saves itself. [Own: Apple would push a page or use Edit → Done] The
   next step of the SAME thing (Settings → Engine number) slides in WITHIN that popup with
   "‹ Settings". [Apple] A popup over a popup is allowed since 2026-10-14 (Renk: "het kan soms
   appropriate zijn dat een pop-up over een pop-up komt"), for ANOTHER thing you look at or pick
   for a moment and then come back from to the first one as you left it: a part or colour (the
   `@peek` sheet), a photo, a picker (a car, a task, a file), a confirmation. Two deep at most;
   each closes with its own ✕, Escape or Back onto the one under it, and that one is unchanged.
   [Own; Apple's HIG says one sheet at a time, Apple's own Maps and Find My stack them] When in
   doubt which of the two it is, ask Renk. The popup has its own address, back and
   Escape close it, focus stays inside while open, and swiping it away first asks when
   something typed would be lost. [Vercel, Apple] No drawers, side sheets or a second kind of
   sheet: every popup is built on `(app)/sheet-shell.tsx` (✕ top right, title centred, the
   Saved word or ‹ top left). The exceptions that stay overlays: the photo viewer, a
   confirmation, the ⋯ menu, and on the Mac the basket as a side panel beside the Shop (Renk
   2026-10-10, pick 3A). [Own exception; Apple: a Mac side panel] Renk's picks of
   2026-10-10 on `mockups/app-rules-choices.html`: a work order's Settings is the popup
   behind ⚙ while Money, Client and Changes stayed its pages (they were its tabs) until 2026-10-14, when Renk made them popups too; an opened
   task on the work order is the popup too, one at a time, `?task=<itemId>` in the address
   (`task-drawer/task-popup.tsx`), not an unfold between the rows. Since 2026-10-14 its content is F
   (mockups/task-popup-clearer.html: the total for the client with the timer, Status and Billing as rows,
   Description, Parts, Hours, Internal each a card with a button that says what it adds, ••• top left), and on
   a Mac it is not a popup but a column beside the list (`FinderColumn` id `task-dock`), a click on another
   row swaps it. The task's chat is that
   same popup's second view (Task · Chat, `&view=chat`, 2026-10-10), on a phone and a Mac; the
   floating box and the phone's chat page are gone (the old `/projects/<id>/tasks/<item>/chat`
   redirects). The person's card in Chat and New conversation are popups too (below, Chat).
6. **Making something new opens the popup:** Cancel · New … · Add, and you land on the new
   thing after (`(app)/new-popup.tsx`, opened by `?new=…` on the list so "+" menus, links and
   Back work; short "new" pages redirect there). [Apple] A list you fill fast keeps its typing row (tasks, To do, order lines).
   [Apple, as Reminders] Something long stays a page (writing a document or post, The Check).
   No `window.prompt`. [Vercel]
   Since 2026-10-10 (Renk, `mockups/place-or-popup.html` 5A) that holds on the customer side too: her
   short add/send forms are popups with the button top right: add a paper (`/garage/[id]/papers/add`),
   suggest a colour (`colours/suggest`) and ask for a number correction (`numbers`), each ONE view
   (`*-view.tsx`) used by the intercepted `@sheet/(.)…` route and by the same address opened cold. The
   add-your-car wizard (`/mine/add/**`) stays pages because it is long, but each step's main button
   (Add, Send) is `SetPageHeader action` top right, never a button at the foot.
7. **One thing, one screen.** The same action looks the same from every door: a mileage
   reading, a service, "something else" each have one popup, opened identically from the
   Service tab, the specification, the logbook and the customer's side; an old URL for a page
   that did it opens that popup. [Apple] Every confirmation is our own dialog
   (`confirm-store.tsx`, the dangerous button red), never `confirm()`, `alert()` or `prompt()`.
   [Vercel, Apple]
8. **Colour.** The light accent is #0071e3, Apple's button blue on apple.com (Renk 2026-10-10 on
   mockups/accent-blue.html: #0062cc "heel donker", iOS's #007aff fails, "B is goed"). [Own choice,
   close to Apple] It passes 4.5:1 on white and for white text on a button (4.7), and falls just
   short on the grey page (4.35) and the light-blue tint (4.1): a known, chosen exception, so the
   dev axe check leaves out contrast notes in exactly the accent colour (`a11y-dev-check.tsx`).
   Every other colour must pass: secondary text is #636366 (a grey chosen in Settings →
   Appearance overrides --stone and must pass too). Dark mode keeps Apple's #0a84ff.
   Status colours (Renk 2026-10-10, pick B on mockups/status-colours.html): as TEXT, green and
   orange are Apple's accessible variants, `--success-text` #248a3d and `--warning-text` #c43200,
   which `text-success` / `text-warning` use through `--text-color-*`; fills, toggles and dots
   keep the bright `--success` / `--warning`. Red is #d70015 everywhere in light mode, so white
   text on a red button or count badge reads. [Apple, "Increase Contrast" colours] Colour
   status TEXT with the `text-…` utilities or the `-text` tokens, never `color: var(--success)`.
   Readable text never uses the secondary grey at reduced opacity (`text-stone-brand/NN`, `text-stone-400`, or `opacity` on stone text): write plain `text-stone-brand`; only icons, chevrons, drag handles, separators, `placeholder:` and disabled states may stay faint.

9. **A ⋯ menu holds actions, not doors** (Renk 2026-10-10, mockups/place-or-popup.html pick 4A). An entry
   that does something with THIS page (Sync, Start The Check, Select, Print, Close) stays; a link to another
   place leaves the menu and lives in the one nav list: `SUB_PLACES` in `(app)/nav-data.ts` draws indented
   rows under the place you are in on the Mac sidebar and the same rows on /more (`MORE`). Moved on
   2026-10-10: Cars' ⋯ lost The journey, Models, Colours, Styles & languages and The Check (now under Cars);
   Shop's ⋯ is gone (Orders, Suppliers, Categories, Needs a link, Email import, QR labels are under Shop);
   Hunt's ⋯ is gone (Fixed addresses, WhatsApp messages under Hunt); Library's and Service's ⋯ are gone
   (Service guide, Tools & guides under Library; Models is under Cars); the Workshop ⋯ lost To do (under
   Workshop); The Check's ⋯ lost "Edit the list" (now Settings > The Check); a customer's Settings is the gear, not a ⋯.
   A new page that used to be "behind the dots" gets a `SUB_PLACES` row, never a ⋯ line.
   The work order's ⋯ went on 2026-10-14 (see "The work order's bar holds six things").
   **One door per page in the menu** (Brooks, 2026-10-27: "dezelfde dingen op twee plekken in het menu ook
   niet"): a page is a row under ONE place or a Settings door, never both. The Check's list and For sale are
   Settings doors only since that day (no row under Cars, no app on the Apps screen).

10. **Short, clear, on purpose** (Renk 2026-10-13, mockups/short-pages.html: "pagina's simpel, strak,
   doelbewust ... kort, krachtig, duidelijk"). One page, one purpose, said in its title. [Apple] A page fits
   one screen where it can: what does not fit becomes a row that says its value now ("History · 12 of 14")
   and opens its one thing in the popup; no form of more than about eight rows. [Apple, progressive
   disclosure] No paragraph under a field: the label and the value explain it, at most one short line of
   help per screen and only for what would otherwise go wrong. [Own] A label is one to three words, help
   one sentence of about twelve words at most; two things never share a name and one thing never has two.
   [WCAG 3.1; W3C cognitive accessibility] One filled button per screen. [Apple] The example is the
   valuation page (`projects/[id]/valuation/[itemId]/valuation-form.tsx`): rows, each part addressed by
   `?part=`, one form that saves itself. Older long pages are tidied one at a time, each shown to Renk
   first; not counted by the check script yet.

**Checked in CI:** `scripts/check-house-rules.mjs` scans `src/app` for rule 7 (`window.confirm`/`alert`/`prompt`,
and bare `alert(`/`prompt(`; a bare `confirm(` in a file that calls `useConfirm()` is our own and passes), rule 2
(`<Breadcrumbs>`, links reading "←", "‹", "Back to …" or only a chevron) and rule 1 (a `page.tsx` in `(app)`,
`(portal)` or the standalone shell routes without a `SetPageHeader back` of its own or one import away; tab roots
are listed in the script). It is a ratchet against `scripts/house-rules-baseline.json`: existing violations are
recorded and only MORE of them, or any in a file not in the baseline, fail the build. **Never grow the baseline.**
`--update-baseline` is only for after you removed violations; never run it to make a new one pass.

Already decided before this list and still standing: menus per "few menus, simple" (the tab bar
and the sidebar are one list; account and switches behind the initials; a ⋯ holds actions on
this thing only, never doors to other sections), and one search field per device.

## The phone's top bar holds three buttons at most (Brooks, 2026-11-15)

"We hebben soms gewoon te veel knoppen in de menubar boven." One rule, in `(app)/phone-bar-buttons.ts`, used by both shells:
a tab's front page (Today, Cars, Workshop, Chat, Apps) shows the page's one main action, ⋯ and the bell; Library, a second
action, Search and Settings are rows in ⋯. A page one step in shows no bell, search or settings (one step back), only its own
buttons, at most three, the rest in ⋯. Paging arrows stay; a mode with its own Done sets `keep` on its corners. The Mac
toolbar is unchanged. A new page just lists its corners; the bar folds them.

## A part opens as the popup over where you were (since 2026-10-11)

Renk: "de popup is de pagina". `/parts/[id]` is one view (`parts/[id]/part-view.tsx`, `PartView`):
the address opened cold is the plain page, and a tap on a part anywhere in `(app)` is caught by the
layout's `@peek` slot (`(app)/@peek/(.)parts/[id]`) and drawn in `peek-sheet.tsx`: `SheetShell` with
`half` (a phone opens it at half height, the first scroll makes it full; the Mac panel is unchanged),
closing goes back in history to the spot you were. There is no separate quick view any more:
`PartLink` and `usePartLightbox().openPart` are plain navigations. Link to a part with a normal
link; do not draw another preview. A second thing that should open this way gets its own
`(.)…` folder under `@peek` and uses `PeekSheet`, which hides itself once the address is no longer its own. A colour opened the same way from 2026-10-13; since 2026-11-12 it is always the whole page (Brooks: "deze pagina niet als popup openen maar volledig"), and a paint with a colour is its 3D Mini as a configurator (`colours/colour-studio.tsx`: back, Undo, ⋯ and Done only, the parts in a sheet, everything else behind "About this colour"). On a Mac one click still shows it in the Finder's inspector. The part page itself was redrawn the same week
(`mockups/part-page.html`): one order for every kind of part, a row with a chevron opens a sub-view of the
part as a popup, addressed by QUERY on the part's own address, never by a path of its own
(`part-href.ts` builds them): `/parts/<id>?v=price`, `v=offer&o=<offerId>`, `v=offer-new`, `v=set`,
`v=details&f=<field>`, `v=note&n=<noteId>`, `v=note-new`, `v=notes`, `v=relation&r=<id>`,
`v=relation-new&k=<kind>`, `v=print`, `v=labour`, `v=variants`, `v=add-to-car`, `v=add-to-set`. They
are drawn once (`sub-views.tsx` `PartSubView`, framed by `sub-frame.tsx`). Cold, `PartView` renders the
page AND the sub-view popup (`part-sub-popup.tsx`, closing = `closeSubView`); tapped from a list, the
`@peek` twin renders only the sub-view inside `PeekSheet` (round ‹ = one step back onto the part's
popup, ✕ = back to the list). Because the route never changes, a save or `router.refresh()` keeps the
popup (the old path addresses with `@peek` twins lost it on a part opened cold). The old paths
(`/parts/<id>/price`, `/notes/new` ...) are `redirects` in next.config.ts; `/parts/<id>/label` is still a
real page. Link to a sub-view with `partViewHref`, never a path. No form unfolds in the page. Notes are
`PartUpdate` rows
with any number of photos and files (`PartUpdateFile`, staff only in paper-access.ts). Do NOT add a catch-all
(`[...rest]`) to `@peek`: eslint's no-html-link-for-pages then flags every `<a href>` in the app.

## Error pages: one component (since 2026-09-29)

A dead link and a broken page both render `src/app/stuck-page.tsx` (Renk's photo of the Mini stuck on
the shingle, full screen; `mockups/error-pages.html`): `not-found.tsx` at the root ("Seems you're
stuck"), `error.tsx` at the root AND in `(app)` and `(portal)` so a broken page keeps its shell
("Something is broken", Try again = Next 16.3's `retry()`), and `global-error.tsx`. A new error
boundary renders `BrokenPage` too; do not draw another one. `c/[token]/error.tsx` stays its own on
purpose: it tells a buyer mid-signature that the signature was not lost.

## Photos: link first (Brooks 2026-12-18)

A photo from a supplier page (Mini Spares, Somerford, LR sites) is a link with credit, not a stored copy: `Photo.url` is
the source address, `caption` the credit, `thumbUrl` a 480 px q72 cache so a dead link still shows a picture
(`savePhotoIfNew`, `lib/photo-link.ts`; `PartPhoto` `fallback`, the gallery `onError`). Own photos (uploads, Brooks's
originals, no `url:` hash) are stored whole, never linked, never touched, and win the main spot (`pickMain`). Anything
we do store is compressed (`saveImageBuffer`). Existing stored supplier photos: list first
(`scripts/photos/link-supplier-photos.ts`, read-only), re-point after the link is tested, delete only after Brooks
saw the list.
The conversion of stored copies is `scripts/photos/link-stored-supplier-photos.ts` (dry run by default; `--apply` runs in the
background at deploy, 900 pages a time, a page once; exact picture match only, ddsmetal stays stored, never deletes a file;
ledger `<volume>/photo-link-ledger.jsonl`, undo with `--rollback`). The big files go only a week later, with Brooks's yes.
