# The house rules for UI, part popups, error pages, photos

One pattern per situation. Code comments quote these by number, so a number never changes meaning. Where a choice is Brooks's own and
not Apple's, it says [Own].

## The ten rules

1. **Back is always where you were, however long ago.** ‹ or a swipe from the left edge goes one step back to the page as you left it:
   tab, chip, filter, sort, unfolded "More", picked row and scroll of the page and of each column. So whatever a link leaves from lives in
   the address through `useUrlChoice`, never a bare `useState`; scroll is `(app)/scroll-memory.ts`. A preference (list or grid, a
   column's width) stays on the device. Opened cold (push, shared link), ‹ goes up to the parent, never out of the app (`replaceNav`).
   Starting over is a tap on the place you are already on. The ‹ has no name beside it.
2. **On the Mac, Back is only the ‹ › pill** in the toolbar. No breadcrumbs, no "Back to ..." link in a page.
3. **What you type saves itself** and says "Saved ✓" (`app/auto-save.tsx`, a whole form `app/auto-form.tsx`), also when a customer
   reads it later. A button only for what creates, sends, shares, publishes or is dangerous. Never lose an edit silently.
4. **Where Save sits**: on a page top right in the bar (`SetPageHeader action`, drawn on both devices), never at the foot, never two.
   Enter does the same. In a popup `sheet-shell.tsx` draws it from `action`:
   - small popup: Close and its one blue button side by side at the foot; one that saves itself has ✕ on a phone, one Close on a Mac;
   - full popup (`large`): ✕ top left, ✓ top right; two answers (Skip | Do it): `action.alt` replaces Close;
   - grabber and ✕ (Brooks 2026-12-11, as Apple): fitted = ✕ and no grabber, half = both, full = ✕ alone. `(app)/sheet-top.ts` decides.
5. **A page is a place; what is ON a place opens in the popup.** A place is a thing's own home (a car, a customer, a work order) or a
   list you browse. Its settings, To do, one field with its photos: the one popup, with its own address, closed by Back and Escape. The
   next step of the same thing slides in within that popup. Another thing you look at for a moment (a part, a photo, a picker, a
   confirmation) may lie over it, two deep at most, and leaves the one below unchanged. [Own] Swiping away asks first when typed text
   would be lost. On a Mac an opened task is a column beside the list, and the Shop's basket a side panel.
6. **Making something new opens the popup** (`(app)/new-popup.tsx`, `?new=...` on the list) and lands you on the new thing. A list you
   fill fast keeps its typing row; something long (a document, The Check, adding your car) stays a page. Both shells.
7. **One thing, one screen**: the same action looks the same from every door, and an old address opens that same popup. Every question is
   our own dialog (`confirm-store.tsx`), never `confirm()`, `alert()` or `prompt()`.
8. **Colour**: the accent is #0071e3 (dark #0a84ff), a chosen exception that falls just short of 4.5:1 on grey; every other colour
   passes. Status as text is `text-success`, `text-warning`, `text-danger`; fills and dots keep the bright tokens. Text never uses the
   secondary grey at reduced opacity; only icons, separators, placeholders and disabled states may be faint.
9. **A ⋯ menu holds actions on this page, never doors.** A link to another place is a row in `SUB_PLACES` (`(app)/nav-data.ts`), which
   draws the Mac sidebar and /more. A page stands under ONE place or in Settings, never both.
10. **Short, clear, on purpose**: one page, one purpose, said in its title; one filled button. What does not fit one screen becomes a row
    that says its value now ("History · 12 of 14") and opens its one thing; no form over about eight rows. Label one to three words, help
    one sentence of about twelve, and only where it would otherwise go wrong. Two things never share a name, one thing never has two.

CI `scripts/check-house-rules.mjs` counts rules 1, 2 and 7 against a baseline that only goes down.

## The phone's top bar holds three buttons at most (Brooks 2026-11-15)

`(app)/phone-bar-buttons.ts`, both shells. A tab's front page: its one main action, ⋯ and the bell; the rest are rows in ⋯. A page one
step in: only its own buttons. Paging arrows stay; a mode with its own Done sets `keep`. A page just lists its corners, the bar folds them.

## A part opens as the popup over where you were

- `/parts/[id]` is one view (`PartView`): cold it is the page, tapped inside `(app)` the `@peek` slot draws it in `PeekSheet`. Link with a plain link; no second preview. Another thing that opens this way gets its own folder under `@peek`.
- A part's sub-views are a QUERY on its own address, never a path: build them with `partViewHref` (`part-href.ts`), drawn once by `PartSubView`. That keeps the popup through a save or `router.refresh()`. `/parts/<id>/label` is a real page.
- A colour always opens as the whole page (Brooks 2026-11-12); on a Mac one click still shows it in the inspector.
- Never a catch-all (`[...rest]`) in `@peek`: eslint then flags every `<a href>` in the app.

## Error pages: one component

`src/app/stuck-page.tsx`, used by `not-found.tsx`, the `error.tsx` of root, `(app)` and `(portal)`, and `global-error.tsx`. A new
boundary renders `BrokenPage`. `c/[token]/error.tsx` stays its own: it tells a buyer mid-signature that the signature was not lost.

## Photos: link first (Brooks 2026-12-18)

- A supplier's photo (Mini Spares, Somerford, LR sites) is a link with credit: `Photo.url` the source, `caption` the credit, `thumbUrl` a small cache for a dead link (`savePhotoIfNew`, `lib/photo-link.ts`).
- Our own photos (uploads, originals) are stored whole, never linked, never touched, and win the main spot (`pickMain`). Whatever we store is compressed (`saveImageBuffer`).
- Stored supplier copies are re-pointed by `scripts/photos/link-stored-supplier-photos.ts`: exact picture match only, dry run by default, undo with `--rollback`. Deleting the big files needs Brooks's yes.
