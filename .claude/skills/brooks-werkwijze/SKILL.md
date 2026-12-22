---
name: "brooks-werkwijze"
description: "Five working habits for every change in the Brooks app: a plan that names every place it touches, evidence before saying klaar, the root cause before a fix, the approved picture as the contract, and short threads with a handover block. Use for every build job, bug fix and 'is dit klaar' moment, next to brooks-apple for anything visible."
---

# Brooks werkwijze: the five habits

Who decides what, models and merging: ai-rules `GLOBAL_RULES.md`. This file is only about how a change is made well.

## 1. A plan that names every place

Before the first edit of a shared piece, a token, a rule or a repeating pattern, write in the PR:

- what and why in one sentence, and what done looks like;
- every place it reaches: search the whole repo, both shells (`src/app/(app)/`, `src/app/(portal)/`). A place left out is
  named with the reason;
- what could break next to it, and the check that would catch it.

Walk the list again at the end. Keep to the task: a neighbouring clean-up is its own PR.

## 2. Evidence before "klaar"

A claim comes with the output that proves it, from a run on the current code. Not run means: say not run.

| Claim | Needs |
|---|---|
| Fixed | the original symptom no longer happens |
| Passes | this code's output, 0 failures |
| Visible change done | live screenshots, iPhone 390x844 and Mac, and every new button pressed once |
| Every page | `style-audit.mjs --every` and the list from habit 1 |
| Refactor | same output, errors and order; tests green without changing them |

## 3. Root cause before a fix

Read the error to the end, reproduce it, find what changed and where it stops being true. Say the cause in one sentence
with the proof, fix that once, and check. A fix that did not work: back to the cause, no second guess on top. If a missing
rule or check let it through, add it in the same change.

## 4. The approved picture is the contract

- Draw it on the real page with real data and pieces that exist or that you will add, in the page's language.
- Settle clashes with house rules or shared pieces before showing it, inside that one picture.
- After Brooks's yes, number every element on the picture itself, including the layout (frame, corners, what lies on what),
  in the PR's "## Checklist plaatje". Build exactly that.
- Before merge: picture and build side by side at the same size, and a fresh agent that did not build lists the
  differences (`Frisse controle: <n> verschillen, <what was done>`). Each is fixed. One you want to keep needs his yes
  first, through the coordinator; CI `De 10` checks these blocks.
- A change bigger than text on a built screen gets a new picture first.

## 5. Short threads, clean handovers

One thread, one bounded task. Steering that repeats, old choices coming back or about 40 messages: write the block in the
thread and in project memory, and let a fresh thread continue.

```
Doel: <one sentence>
Gekozen richting: <what Brooks chose> + <link/path to the approved picture>
Wat is af: <PR numbers, merged or open>
Volgende stap: <one step, who>
Open vragen: <for Brooks, or "geen">
Relevante bestanden: <paths>
```

In doubt, read the source (`origin/main`, the picture, the PR, `docs/agents/`), not the chat.
