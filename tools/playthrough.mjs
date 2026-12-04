// Plays through the whole learning path in a headless browser, the way a learner would,
// and reports anything that goes wrong. Also saves screenshots of the main screens.
//
//   python -m http.server 8765          (in the project folder, in another terminal)
//   node tools/playthrough.mjs [site URL] [screenshot folder]
//
// Defaults: http://127.0.0.1:8765/ and a "pythonlearn-playthrough" folder in the system
// temp folder. Pass https://leomatus.github.io/pythonlearn/ to test the live site.
// Needs Node 22+ and Chrome, Edge or Chromium. Set BROWSER=/path/to/browser if it isn't found.
//
// It answers wrong once on each learn card, fails one skip test and passes another,
// checks that no reward screen opens before its Complete/Collect button is clicked,
// and ends with every step done and every badge earned.

import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL_ = process.argv[2] || "http://127.0.0.1:8765/";
const OUT = process.argv[3] || join(tmpdir(), "pythonlearn-playthrough");
const PORT = 9334;

function findBrowser() {
  if (process.env.BROWSER) return process.env.BROWSER;
  const candidates = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
  ];
  const found = candidates.find((p) => existsSync(p));
  if (!found) { console.error("No Chrome, Edge or Chromium found. Set BROWSER=/path/to/browser."); process.exit(2); }
  return found;
}

mkdirSync(OUT, { recursive: true });
console.log("Testing", URL_, "| screenshots in", OUT);
const chrome = spawn(findBrowser(), ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(OUT, "profile")}`,
  "--window-size=1440,1000", "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets = [];
for (let i = 0; i < 300 && !targets.some((t) => t.type === "page"); i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch {}
  await sleep(200);
}
const page = targets.find((t) => t.type === "page");
if (!page) { console.error(`The browser didn't open a page within a minute (is something else using port ${PORT}?).`); chrome.kill(); process.exit(2); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const waiters = new Map(); const logs = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push("CONSOLE " + m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiters.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return "EVAL-ERROR " + r.result.exceptionDetails.exception?.description; return r.result?.result?.value; };
const shot = async (name, full = false) => { const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, "base64")); };
const waitFor = async (expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr)) return true; await sleep(150); } console.log("TIMEOUT waiting for", expr); return false; };
const go = async (hash) => { await ev(`location.hash = ${JSON.stringify(hash)}`); await sleep(350); };
const closeStory = async () => { if (await ev(`!document.getElementById('overlay').hidden`)) { await ev(`document.querySelector('.story-close').click()`); await sleep(300); } };

// In-page helper: click the right (or a wrong) option of the question inside `root`.
await send("Runtime.enable"); await send("Page.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `
  window.__answer = (root, q, wantRight) => {
    const norm = (s) => s.replace(/\\s+/g, " ").trim();
    const textOf = (o) => { const d = document.createElement("div"); d.innerHTML = o.out !== undefined ? o.out.replace(/</g, "&lt;") : o.t; return norm(d.textContent); };
    const target = q.options.find((o) => !!o.ok === wantRight);
    const btn = [...root.querySelectorAll(".option")].find((b) => norm(b.querySelector(".opt-body").textContent) === textOf(target) && !b.disabled);
    if (!btn) return "NO-BUTTON";
    btn.click();
    return btn.className;
  };` });
await send("Page.navigate", { url: URL_ });
await sleep(1500);
await shot("01-home");
console.log("python ready:", await waitFor(`PY.status === 'ready'`, 90000));


const problems = [];
let shotsTaken = new Set();
const once = async (key, name, full) => { if (!shotsTaken.has(key)) { shotsTaken.add(key); await shot(name, full); } };

async function playStep(sid, { quizWrong = 0 } = {}) {
  await go("#" + sid);
  const kind = await ev(`STEPS[${JSON.stringify(sid)}].kind`);
  const rendered = await ev(`!!document.querySelector('.lesson, .task-page') && !document.querySelector('.hero')`);
  if (!rendered) { problems.push(`${sid}: page did not render (locked?)`); return; }
  if (kind === "intro") {
    await once("intro", `02-intro-${sid}`, true);
    await ev(`document.getElementById('btn-start').click()`);
  } else if (kind === "learn") {
    const n = await ev(`STEPS[${JSON.stringify(sid)}].questions.length`);
    for (let k = 0; k < n; k++) {
      // first question of each card: answer wrong once to exercise retry
      if (k === 0) {
        const r = await ev(`__answer(document.querySelectorAll('.question')[${k}], STEPS[${JSON.stringify(sid)}].questions[${k}], false)`);
        if (!String(r).includes("is-wrong")) problems.push(`${sid} q${k + 1}: wrong answer not marked (${r})`);
        if (!shotsTaken.has("learn-wrong")) { await sleep(300); await once("learn-wrong", `03-learn-wrong-${sid}`, true); }
      }
      const r = await ev(`__answer(document.querySelectorAll('.question')[${k}], STEPS[${JSON.stringify(sid)}].questions[${k}], true)`);
      if (!String(r).includes("is-right")) problems.push(`${sid} q${k + 1}: right answer not marked (${r})`);
    }
    await sleep(1200);
    if (await ev(`!document.getElementById('overlay').hidden`)) problems.push(`${sid}: reward opened by itself`);
    if (await ev(`State.isCompleted(${JSON.stringify(sid)})`)) problems.push(`${sid}: completed before clicking Complete`);
    await once("learn-complete-btn", `04b-learn-complete-button-${sid}`);
    await ev(`document.getElementById('btn-complete').click()`);
    await sleep(300);
    if (!(await ev(`State.isCompleted(${JSON.stringify(sid)})`))) problems.push(`${sid}: learn not completed`);
    await closeStory();
  } else if (kind === "task") {
    await waitFor(`!!document.querySelector('.CodeMirror')`);
    await once("task", `05-task-${sid}`);
    await ev(`document.querySelector('.CodeMirror').CodeMirror.setValue(STEPS[${JSON.stringify(sid)}].solution)`);
    await ev(`document.getElementById('btn-submit').click()`);
    await sleep(200);
    await waitFor(`!document.getElementById('btn-submit')?.disabled`, 20000);
    const b = await ev(`document.getElementById('status-banner')?.innerText`);
    if (!String(b).startsWith("All")) problems.push(`${sid}: submit banner "${b}"`);
    await sleep(1200);
    if (await ev(`!document.getElementById('overlay').hidden`)) problems.push(`${sid}: reward opened by itself`);
    await once("task-claim", `05b-task-passed-${sid}`);
    await ev(`document.getElementById('btn-claim').click()`);
    await waitFor(`!document.getElementById('overlay').hidden`, 5000);
    const eyebrows = await ev(`[...document.querySelectorAll('.slide-eyebrow')].map(e=>e.textContent).join(' | ')`);
    console.log(`  ${sid}: ${eyebrows}`);
    if (String(eyebrows).match(/Chapter .. complete/i) && !shotsTaken.has("chapter-slide")) {
      const idx = await ev(`[...document.querySelectorAll('.slide-eyebrow')].findIndex(e=>/chapter .* complete/i.test(e.textContent))`);
      for (let s = 0; s < idx; s++) { await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))`); await sleep(200); }
      await sleep(1200);
      await once("chapter-slide", `08-chapter-complete-${sid}`);
    }
    await closeStory();
  } else if (kind === "recap") {
    await once("recap", `06-recap-${sid}`, true);
    await ev(`document.getElementById('btn-recap-done').click()`);
  } else if (kind === "quiz") {
    const n = await ev(`STEPS[${JSON.stringify(sid)}].questions.length`);
    for (let k = 0; k < n; k++) {
      await ev(`__answer(document.getElementById('quiz-q'), STEPS[${JSON.stringify(sid)}].questions[${k}], ${k >= quizWrong})`);
      await sleep(120);
      if (k === 0 && !shotsTaken.has("quiz")) await once("quiz", `07-quiz-wrong-${sid}`, true);
      await ev(`document.getElementById('btn-next-q').click()`);
      await sleep(150);
    }
    await sleep(300);
    await once("quiz-result", `07-quiz-result-${sid}`, true);
    const c = await ev(`State.data.completed[${JSON.stringify(sid)}]`);
    if (!c || c.correct !== n - quizWrong) problems.push(`${sid}: quiz result ${JSON.stringify(c)}`);
    await sleep(1200);
    if (await ev(`!document.getElementById('overlay').hidden`)) problems.push(`${sid}: reward opened by itself`);
    await ev(`document.getElementById('btn-claim').click()`);
    await waitFor(`!document.getElementById('overlay').hidden`, 3000);
    await closeStory();
  }
  await sleep(150);
  if (!(await ev(`State.isCompleted(${JSON.stringify(sid)})`))) problems.push(`${sid}: not completed`);
}

const chapterSteps = await ev(`Object.fromEntries(CHAPTERS.map(c=>[c.id,c.steps]))`);

// Locked step should bounce to home
await go("#functions-def");
console.log("locked step shows home:", await ev(`!!document.querySelector('.hero')`));

// Chapter 1: one wrong answer in the quiz
for (const s of chapterSteps.basics) await playStep(s, { quizWrong: 1 });
console.log("after ch1:", await ev(`JSON.stringify({xp: State.data.xp, level: State.levelInfo().level, badges: State.data.badges})`));

// Chapter 2: fail the skip test, then play normally with a perfect quiz
await go("#functions-skip");
await ev(`document.getElementById('btn-skip-start').click()`); await sleep(200);
const sk2 = await ev(`CHAPTERS[1].skipTest.length`);
for (let k = 0; k < sk2; k++) { await ev(`__answer(document.getElementById('quiz-q'), CHAPTERS[1].skipTest[${k}], ${k >= 2})`); await sleep(100); await ev(`document.getElementById('btn-next-q').click()`); await sleep(150); }
await sleep(300);
await shot("09-skip-failed", true);
console.log("skip test (3/5) failed:", await ev(`!State.isSkipped(CHAPTERS[1])`), "| ch3 locked:", !(await ev(`State.chapterOpen(CHAPTERS[2])`)));
for (const s of chapterSteps.functions) await playStep(s);
for (const s of chapterSteps.conditions) await playStep(s);

// Chapter 4: pass the skip test
await go("#lists-intro"); await shot("10-intro-with-skip", true);
await go("#lists-skip");
await ev(`document.getElementById('btn-skip-start').click()`); await sleep(200);
for (let k = 0; k < 5; k++) { await ev(`__answer(document.getElementById('quiz-q'), CHAPTERS[3].skipTest[${k}], true)`); await sleep(100); await ev(`document.getElementById('btn-next-q').click()`); await sleep(150); }
await sleep(1200);
console.log("skip story opened by itself:", await ev(`!document.getElementById('overlay').hidden`));
await shot("11a-skip-passed-card", true);
await ev(`document.getElementById('btn-claim').click()`); await sleep(900);
console.log("skip passed:", await ev(`State.isSkipped(CHAPTERS[3])`), "| loops open:", await ev(`State.chapterOpen(CHAPTERS[4])`), "| badges:", await ev(`State.data.badges.join(',')`));
await shot("11-skip-passed-story");
await closeStory();
await go("#map"); await sleep(300);
await shot("12-home-midway", true);
console.log("next step after skip:", await ev(`State.nextStep()`));

for (const s of chapterSteps.loops) await playStep(s);
console.log("graduate before lists:", await ev(`State.data.badges.includes('graduate')`));
for (const s of chapterSteps.lists) await playStep(s);
console.log("graduate after lists:", await ev(`State.data.badges.includes('graduate')`));

await go("#map"); await sleep(400);
await shot("13-home-end", true);
console.log("final:", await ev(`JSON.stringify({xp: State.data.xp, level: State.levelInfo().level, done: Object.keys(State.data.completed).length + '/' + State.ORDER.length, badges: State.data.badges})`));
console.log("hero cta:", await ev(`document.querySelector('.hero-cta').innerText`));

// Mobile screenshots
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await go("#loops-range"); await sleep(500); await shot("14-mobile-learn");
await go("#loops-quiz"); await sleep(500); await shot("15-mobile-quiz");
await go("#map"); await sleep(500); await shot("16-mobile-home");

console.log("PROBLEMS:", problems.length ? "\n  " + problems.join("\n  ") : "none");
console.log("LOGS:", logs.length ? "\n  " + logs.join("\n  ") : "none");
ws.close(); chrome.kill();
process.exit(problems.length || logs.length ? 1 : 0);
