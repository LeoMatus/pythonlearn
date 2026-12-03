# pythonlearn

A gamified way to learn Python: short tasks, real Python running in the browser, XP, levels and badges.

**Play it:** https://leomatus.github.io/pythonlearn/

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
| `js/lessons.js` | Lesson content: chapters, tasks, tests, hints, badges |
| `js/state.js` | XP, levels, badges and progress |
| `js/python-runner.js` | Runs learner code with Pyodide |
| `js/editor.js` | Code editor setup and indentation rules |
| `js/app.js` | Screens: map, task page, reward slides |

To add a task, add an entry to `TASKS` in `js/lessons.js` and list its id in a chapter.

## Run locally

```sh
python -m http.server 8765
```

Then open http://127.0.0.1:8765/.
