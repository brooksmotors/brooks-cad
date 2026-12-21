# Working on Brooks CAD from Antigravity (or any non-Claude tool)

You get the same rules as Claude: `AGENTS.md` is the single source (locks, building, kit, navigation, simple + poka-yoke). Also read the global way of working: `~/.gemini/GEMINI.md` is linked to ai-rules `GLOBAL_RULES.md` (public repo `brooksmotors/ai-rules`). Where the two disagree, `AGENTS.md` wins for this repo. Hooks that guard Claude (`merge-gate`, `guard-cad`, `nvidia-guard`) do NOT run in your tool: the locks are yours to keep by hand.

## Start (Mac.home, user brooksmotors only)
- Repo: `/Users/brooksmotors/projecten/brooks-cad`. Never edit on `main`: `git worktree add ../_scratch/<name> origin/main` (or a clone), branch, PR. Remove the worktree and its `node_modules` when done.
- Setup in a worktree: `npm ci`, `node scripts/build-viewer.mjs`.
- Run a test window, never the installed app: `npx electron . --remote-debugging-port=9336 --user-data-dir=<scratch profile>`. Drive it over CDP (`Runtime.evaluate`, `Input.dispatchMouseEvent`, `Page.captureScreenshot`); real mouse clicks for buttons that ignore a synthetic `.click()`.
- Test on a COPY of a project (`cp -R ~/projecten/<project> ~/projecten/zz-test-<name>`), move the copy to the Trash after. Never test on the real project.
- `npm run check:ci` before every push. Docs-only change: say so in the PR.

## Hands off
- The installed `/Applications/Brooks CAD.app`: never overwrite, never quit, never force-quit. Installing a build needs Brooks's yes for that exact action and Brooks quitting the app himself (old app goes to the Trash, not deleted).
- Printing, printer settings, ordering, new external services: Brooks's yes first. Printer IP/code/serial never in repo, log or PR.
- Private repo `brooksmotors/brooks-motors-app` and any file with real customer data (customers, cars, prices, invoices): not for an external model. This repo is public and fine.
- Originals (STL/3MF/STEP/F3D) are copied, never changed.

## Review like Brooks (what went wrong before)
- Tap EVERY row of EVERY list (Chat list, Home cards, search hits, project files) in idle and while Kees works; a row that opens nothing is ROOD.
- Open each screen at 1280x860 and 420x780, with and without data (project with and without photo, with a long chat). Measure, do not guess: a page that shrinks to 550 px wide shipped once.
- Count the "Ja" cards for a normal job (write a script in the project, copy a file): the target is 0.
- A fresh build signed ad-hoc makes macOS ask for folder access again after every update; that is known, not your bug.

## Interviewing Brooks
You may interview Brooks yourself when he starts a session with you. Rules: Dutch, short, one question at a time, closed questions with your advice first ("Advies: ja, want …"), no jargon. Ask only for what the files cannot answer (look at `AGENTS.md`, `docs/agents/`, `git log`, the real screen first). Brooks decides: new look (show 1 picture first), money, legal, messages to outsiders, new external service, "niet live". Everything else you decide, build and report in one line. Write each answer down in the PR description (or `docs/agents/`) so the next tool does not ask again.
