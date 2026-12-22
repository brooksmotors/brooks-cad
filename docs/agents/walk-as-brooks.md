# Walk as Brooks: is the app usable right now? (Brooks 21 Dec)

"De app moet door mij bruikbaar zijn en direct bruikbaar." Green tests do not show that. This check does, in two halves. Both are needed before a visible change is "klaar".

## 1. The machine half: `npm run walk` (Linux: `xvfb-run -a npm run walk`, about a minute)
The real app in its own fake world: no `~/projecten`, no browser, no Kees call, no print.
- **The road**: new part, begin in Claude, forgotten link, fetch with nothing there, fetch, test print, does not fit, new version, real print, done, chat, back. With the printer off.
- **The printer** off, ready, busy and with a fault; choosing a spool; typing a weight.
- **The smallest window and the dark look.**
- **Every button of every screen**, pressed once.
A stop is ROOD when: no headline, not exactly one main button, the main button is below the fold, text is cut off or behind the menu, a button is too small, stands there twice or does nothing, a technical word shows, or the app gives an error. Report and pictures: `work/walk/`.
New screen or new step = a new stop in `scripts/walk-as-brooks.mjs`, in the same PR.

## 2. The human half: read the pictures as Brooks
Open every picture in `work/walk/` and answer without looking at the code:
1. Where am I, and what do I do now? If it takes thinking, it is ROOD.
2. Does something stand here twice, or could it go? Then it goes.
3. After the press: do I see that it worked, and what comes next?
4. When it fails (printer off, nothing in Downloads): does it say what I do about it?

## 3. On the Mac, once per release
Install the app, open the real door project (Deurbak) and walk from "Ophalen" to the print lying ready in Bambu Studio. Prepare only, **never press Print**. Write down every moment of doubt and fix it.

## Never test in the app he is using (Brooks 22 Dec)
A test on his Mac once clicked through the window he was working in; to him the app jumped by itself. So:
- Test in a separate copy: own name (not "Brooks CAD.app" in /Applications), own `--user-data-dir`, own debugging port, own HOME with copied projects, window off screen. Remove the copy afterwards.
- Never attach a script to the normal app and never leave it running with `BROOKS_CAD_NO_STUDIO=1` or a debugging port.
- Quitting his app to install a new version needs his yes every time.

## Scrolling
`npm run walk -- scroll`: every screen to the end and back with real wheel steps, with slow answers and a refresh in between. The screen and the place may not change. A page that loads in steps checks `here()` (`pageHere()` in renderer.js) after every wait; a refresh is `show(view, { keep: true })` or the project's own `__pjPrep`.
