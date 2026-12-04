# pythonlearn: notes for Claude

A gamified website for learning Python. It's live at https://leomatus.github.io/pythonlearn/ (GitHub Pages, from `main`, root folder). Pushing to `main` redeploys it in about 30 seconds. The README covers the layout, the chapter flow and how to add content.

## The rule that matters most

**Never use a piece of Python before a learn card has explained it.** This covers built-in functions, keywords, methods, operators and syntax, anywhere the learner sees code: examples, starter code, the bug in a fix task, hints, solutions, quiz code and `<code>` snippets in text. Each learn card lists what it teaches in `introduces`.

The owner called this "very important". It came up because an early demo used `range(1, len(prices))` before `range` had been taught. `node tools/check-content.mjs` catches most cases; still think about it whenever you write or reorder content.

## Agreed design decisions

- **Audience:** students and career switchers. Practical, clear tone.
- **Stack:** plain HTML, CSS and JavaScript with Pyodide (Python in the browser). No build step, static hosting. Progress is kept in the browser's `localStorage`, with no accounts.
- **Game features:** XP, levels and badges. No streaks and no leaderboard. Hints cost XP. The full solution unlocks only after several failed attempts.
- **Look:** mostly dark, with saturated "pop" colour accents (think Spotify Wrapped).
- **Path:** chapters 01–05 are Values & variables, Functions, Conditions, Lists, Loops. Loops goes for-each, then accumulator, then `range`, then `while`/`break`.
- **Chapter flow:**
  - A short intro (no quiz).
  - For each concept: a learn card (short explanation, runnable example, 1–2 multiple-choice quick checks whose wrong answers explain why), then a practical task.
  - At the end: cheat sheet, mixed chapter quiz, boss task.
- **Short theory snippets just before each task**, not one big theory block at the start.
- **Size:** the first five chapters are deliberately compact (3–4 concepts each). Later, harder chapters should have **more repetition** so learners really understand.
- **Unlocking:** strictly in order. Each chapter also has a skip test (80% to pass) so experienced learners can test out; skipped steps stay open to do for XP.
- **Rewards:** the reward screen never opens by itself. Learners click "Complete concept", "Complete task" or "Collect XP" when they're ready, so they can read the explanations first.
- **Editor:** brackets and quotes close automatically (CodeMirror's closebrackets add-on, plus a small fix for f-strings in `js/editor.js`), alongside VS Code-style Python indentation.

## How to work on it

- Build and test locally first (`python -m http.server 8765`, then open http://127.0.0.1:8765/). The owner reviews the change before anything goes live.
- **Ask before committing or pushing.** Pushing to `main` publishes to the live site.
- After content changes, run the checks in `tools/` (see the README). After pushing, check that the live site serves the new files.
- An earlier copy was published as a Claude artifact, but Pyodide hung there when shared with people outside the organisation, so GitHub Pages is the real home. Don't treat the artifact as the place people use.
