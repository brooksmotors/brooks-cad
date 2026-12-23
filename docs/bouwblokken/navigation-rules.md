# Navigation and hover: the base (Brooks 2026-12-17)

Brooks 17 Dec: "belangrijkste is de basis eerst goed neerleggen, daarna bekijken en aanpassen. eerst heel duidelijk
hebben ook met apple hig wat we willen" and, on these rules, "eens" + "oke". Research, live walk and sources:
https://claude.ai/artifact/Hs2TQJnGi6K1ZbBKUn8NbJ. Every navigation or hover change follows these rules; a change
that breaks one needs Brooks's own word beside the code (`// own-ui: <why, Brooks date>`).

The lock: `scripts/live-check/back-walk.mjs` walks the live app (iPhone + Mac) and checks the rules on the spot;
CI `Back walk` runs it daily and on demand. A new break turns it red. A break still being fixed sits in its `KNOWN`
list; the PR that fixes it takes it out (the run says "FIXED ... take it out").

Three moments (Brooks 17 Dec: "wekelijks en als controle bij nieuwe schermen met navigatie"):
- **Every PR that changes a navigation piece or adds a screen** carries `Terug-wandeling: N van M groen` (CI `De 10`,
  `checkWalk` in `scripts/check-ten.mjs`). Run the walk locally against `next dev` (APP_URL, TEST_OWNER_TOKEN) or live.
  A new screen with its own way in or back gets a walk of its own in `back-walk.mjs`.
- **Weekly**: scheduled task "Wekelijkse terug-wandeling navigatie", Monday 07:43 Amsterdam, reports to the coordinator.
- **Daily** CI `Back walk`, once the repository secret `TEST_OWNER_TOKEN` is set (missing on 17 Dec).

Keeping it: a Brooks correction on navigation goes into this file the same day, with a walk that guards it.

## The 8 navigation rules

1. **A tap is a promise.** The label or card says where you land (NN/g, information scent).
2. **Back = where you came from.** One press is one step, never two, never to the start, never a circle (NN/g, user
   control and freedom; "never a circle" is our own, #1527). Walk `mac-loop`.
3. **Back = as you left it**: same row, same scroll, filter and tab (Baymard, return to same place). Walk
   `list-keeps-place`.
4. **Back closes the popup first.** People see a popup as its own page (Baymard, back button expectations). A popup
   therefore gets a history step in the shared popup piece (`sheet-shell.tsx`), never per page. Walk `popup-back`.
5. **The tab bar says where I am.** Each tab keeps its place; tapping the tab you are on goes to its start, then to
   the top (Apple HIG tab bars, UIKit). On the iPhone the bar may change or go on deep pages (Brooks 5 + 17 Dec,
   against Apple, on the list), AS LONG AS a clear round ‹ stands there at once, also while the page loads. Walks
   `tab-retap-top`, `cold-car-back`.
6. **A popup only for a short, separate task.** One at a time, a clear close; a sub-page inside only as one straight
   route (Apple HIG modality). At most two deep (house rule 5).
7a. **Back has no words, a hold shows the path.** One round glass ‹ (iOS 26 draws no title in it); press and hold it, or right-click on the Mac, and a menu lists the pages behind, nearest first, each jump = Back as left (`back-menu.tsx`, `lib/back-step.ts backPath`). A switch between views of one thing (sheets of a model, tabs) replaces its history entry, never adds a step. Brooks 2026-12-18.
   Walk `tab-switch-back` (Mac: Carb guide Setup/Own needle switch pushed steps, ‹ walked a circle, #2142, 20 Dec): every view switch in `AppTabs`/`PageSwitch` passes `replace`.
7. **Never break the edge swipe.** The home-screen app has no browser Back, so the app gives its own ‹ and edge swipe,
   and every link opens cold with a ‹ that stays in the app (Discourse, Apple HIG). Walks `cold-car-back`,
   `mac-cold-car-back`.
8. **A page leaves the way it came.** What grew from a row or photo shrinks back into it; a plain button opens a
   sheet from below that closes downward (Brooks 25 Nov + 16 Dec; Apple's zoom transitions).

## The 6 hover rules (Mac)

1. **Hover is extra, never the only way.** What a hover card shows is also reached by click or keyboard; the iPhone
   has no hover (HIG pointing devices).
2. **Hover shows only something useful.** No decoration (HIG: "avoid gratuitous pointer effects").
3. **One look for everything that floats on hover**: same corner, rim, shadow and fill, and ONE timing to open and
   close (HIG: "use pointer effects in consistent ways"). Brooks 17 Dec: "als een bouwblok, gedeeld": one shared
   component + token, also in `ai-rules/bouwblokken`, never a look per place. Timing = 150 ms `--ease-fade`
   (`ui/tokens.css`), the same as press feedback.
4. **A hover card never covers what opened it, nor essential content.** One at a time, never a card from a card
   (HIG popovers).
5. **Click = card closed.** After a click you go where you wanted; what you typed is never lost (HIG popovers).
6. **A tooltip says what the button does**, starts with a verb and does not repeat the name (HIG offering help).

Hover STATES of rows and tiles (the light-up) belong to press feedback, not here.

## Where we differ from Apple, on purpose

| Ours | Apple | Verdict |
| --- | --- | --- |
| iPhone tab bar goes on deep pages (Brooks 5 + 17 Dec) | tab bar stays | against Apple, fine while a clear ‹ is there at once |
| ‹ skips sub-pages and circles (#1527) | ‹ is one plain step back | stricter than Apple; stops the circle |
| ‹ never leaves the place picked in the sidebar (#1592) | a tab keeps its own stack | same as Apple |
| Mac sidebar shows a card on hover (4 Dec) | Apple's sidebars have none | own choice, allowed; follows the 6 hover rules |
| Rows and links light up on hover on the Mac (brooks-apple §31) | native Mac lists do not | own choice; press-feedback work |

## Open breaks (17 Dec, in build order)

1. Fixed 17 Dec: Back closes the popup first. Every popup of the shared shell (`sheet-shell.tsx` ShellBody) and the
   Feedback screen stands on a history entry of its own (`(app)/popup-step.ts`, `usePopupStep`): a new full-screen
   popup outside the shell uses that hook too, never its own popstate code. The Mac inspector (SideBody) has no
   step (HIG: part of the window), until something is typed in a form with a Save: then Back asks first. A form that
   saves on blur needs nothing of its own: Back and Escape leave the field first (`leaveField`), so it saves. Two exceptions: a value the field cannot mean (a word in a price, `makesSense`), and a page whose fields someone outside sees at once, like a sent proposal: it says `useReadOutside(true)`. Inside such a page, what she only sees with the next version (the car price, the lines) carries `data-until-sent` and does save. `shelf-open.tsx` (address `?open=`) and `hang-panels.tsx` keep their own way.
2. Fixed 17 Dec: the Mac ‹ circle. `nav-history.tsx` replacing branch now keeps the `place` floor.
3. Fixed 17 Dec: the loading skeleton (`(app)/page-loading.tsx`) sets the round ‹ to the parent and no old title for
   a page one step in or deeper (walk `loading-back`, at most 400 ms after the address changes).
4. Fixed 17 Dec (Brooks, hover-kaart-v3): one hover block. The sidebar's list, the photo peek and every menu draw
   `MENU_PANEL` (the one glass, `--material-glass-*`) and the list rows `MenuRows` (`chat/hold-menu.tsx`); rest
   300 ms, fade 150 ms in and out (`hover-fade-in`, `.peek-fade`); a click closes it.
5. Fixed 19 Dec: measure-form opened cold now saves with `goBack(router, colours)`, never `router.back()`.
6. Fixed 19 Dec: ⌘[ / ⌘] press the Mac ‹ and › buttons (`nav-history.tsx`), one step like a click (HIG; walk `mac-keys`).

Walked since 19 Dec: customer shell (`bm_view_as=customer`, walk `customer-cold-back`), chat link cold (`cold-chat-back`),
search result then back (`search-back`), `mac-keys`. Not walked: real push/mail tokens, real standalone swipe.
