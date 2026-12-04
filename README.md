# pythonlearn

A gamified way to learn Python: short lessons, quick checks, real Python running in the browser, XP, levels and badges.

**Play it:** https://leomatus.github.io/pythonlearn/

## The path

Five chapters, done in order: Values & variables, Functions, Conditions, Lists, Loops.

Every chapter works the same way:

1. **Intro.** What you'll learn and why it matters.
2. **Learn card** for each new concept: a short explanation, an example you can edit and run, and 1–2 multiple-choice quick checks. Wrong answers explain why they're wrong.
3. **Coding task** right after the concept it practises (write code, or fix the bug), checked automatically.
4. **Cheat sheet.** All the chapter's learn cards on one page.
5. **Chapter quiz.** Mixed questions, one answer each.
6. **Boss task.** A bigger task that combines the whole chapter.

Each chapter also has a **skip test**. Get at least 80% right and the next chapter unlocks straight away. The skipped steps stay open to do later for XP.

## How it works

- Plain HTML, CSS and JavaScript. No build step.
- Python runs in the browser with [Pyodide](https://pyodide.org/), in a Web Worker so infinite loops can be stopped.
- The code editor is [CodeMirror 5](https://codemirror.net/5/), with Python-aware indentation.
- Progress (XP, badges, saved code) is stored in the browser's `localStorage`.

## Project layout

| Path | What it is |
|---|---|
| `index.html` | Page shell |
| `css/styles.css` | All styling |
| `js/lessons.js` | Lesson content: chapters, steps, questions, tasks, checks, badges |
| `js/state.js` | XP, levels, badges, unlocking and progress |
| `js/python-runner.js` | Runs learner code with Pyodide and evaluates the checks |
| `js/editor.js` | Code editor setup and indentation rules |
| `js/app.js` | Screens: map, intro, learn card, task, cheat sheet, quiz, skip test, reward slides |
| `tools/` | Checks for content and behaviour (see below) |
| `CLAUDE.md` | Design decisions and working rules, for Claude Code |

## Adding content

Add steps to a chapter's `flow` in `js/lessons.js`. The one rule: **never use a piece of Python before a learn card has explained it.** Each learn card lists what it teaches in `introduces`. After changing content, run:

```sh
node tools/check-content.mjs
```

It walks the path in order and reports any keyword, built-in, method or operator that appears in an example, starter, solution, hint or question before it was introduced.

## Run locally

```sh
python -m http.server 8765
```

Then open http://127.0.0.1:8765/.

## Checks

Run these from the project folder. Each one exits with an error code if it finds a problem.

| Command | What it checks | Needs |
|---|---|---|
| `node tools/check-content.mjs` | Nothing is used before a learn card introduces it | Node |
| `node tools/verify-tasks.mjs` | Every task's solution passes its checks, and every starter fails | Node, Python 3.10+ |
| `node tools/verify-questions.mjs` | Each question has one right answer; output answers match what the code really prints | Node, Python |
| `node tools/editor-test.mjs` | Typing in the editor: auto-closing brackets and quotes, indentation | Node, plus `cd tools && npm install` once |
| `node tools/playthrough.mjs [url]` | Plays the whole path in a headless browser, with screenshots | Node 22+, Chrome/Edge/Chromium, the local server running |

`playthrough.mjs` tests http://127.0.0.1:8765/ by default; pass `https://leomatus.github.io/pythonlearn/` to test the live site. If it can't find your browser, set `BROWSER=/path/to/browser`.
