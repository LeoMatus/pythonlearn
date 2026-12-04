// Checks the lesson content for Python that is used before a learn card has introduced it.
//
//   node tools/check-content.mjs
//
// It walks the chapters in order. Each learn card adds its `introduces` list to what
// the learner knows. Every piece of code (examples, starters, solutions, quiz code,
// and <code> snippets in text) must only use keywords, built-ins, methods and
// operators that are already known. Exits with code 1 if anything is found.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(root + "js/lessons.js", "utf8"), ctx);
const { CHAPTERS, STEPS } = ctx.window;

const KEYWORDS = new Set("def return if elif else for while break continue in not and or True False None pass import from class try except finally raise lambda with as is global nonlocal del yield assert async await".split(" "));
const BUILTINS = new Set("print len range str int float input list dict set tuple sum min max abs round sorted type bool enumerate zip open isinstance map filter any all reversed".split(" "));
const OPERATORS = ["**=", "//=", "**", "//", "+=", "-=", "*=", "/=", "%=", "==", "!=", "<=", ">=", "<", ">", "=", "+", "-", "*", "/", "%"];

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const codeInHtml = (html) => [...String(html || "").matchAll(/<code>([\s\S]*?)<\/code>/g)].map((m) => decode(m[1]));

/** Returns the set of constructs used in a piece of Python code. */
function scan(code, found = new Set()) {
  let i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i];
    if (c === "#") { found.add("#"); while (i < n && code[i] !== "\n") i++; continue; }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < n && /\w/.test(code[j])) j++;
      const word = code.slice(i, j);
      if (/^[fFrRbB]{1,2}$/.test(word) && (code[j] === '"' || code[j] === "'")) {
        i = readString(code, j, /f/i.test(word), found);
        continue;
      }
      let k = i - 1;
      while (k >= 0 && code[k] === " ") k--;
      if (code[k] === ".") {
        let m = j;
        while (m < n && code[m] === " ") m++;
        if (code[m] === "(") found.add("." + word);
      } else if (KEYWORDS.has(word) || BUILTINS.has(word)) {
        found.add(word);
      }
      i = j;
      continue;
    }
    if (/\d/.test(c)) { while (i < n && /[\d.]/.test(code[i])) i++; continue; }
    if (c === '"' || c === "'") { i = readString(code, i, false, found); continue; }
    if (c === "[") { found.add("[]"); i++; continue; }
    const op = OPERATORS.find((o) => code.startsWith(o, i));
    if (op) { found.add(op); i += op.length; continue; }
    i++;
  }
  return found;
}

function readString(code, i, isF, found) {
  const q = code.startsWith(code[i].repeat(3), i) ? code[i].repeat(3) : code[i];
  let j = i + q.length;
  let body = "";
  while (j < code.length && !code.startsWith(q, j)) {
    if (code[j] === "\\") { body += code[j] + (code[j + 1] || ""); j += 2; continue; }
    if (code[j] === "\n" && q.length === 1) break; // unterminated: stop at line end
    body += code[j++];
  }
  if (isF) {
    found.add("f-string");
    for (const m of body.matchAll(/\{([^{}]*)\}/g)) scan(m[1], found);
  }
  return j + q.length;
}

function sources(step) {
  const out = [];
  const add = (where, text) => text && out.push({ where, text });
  const addHtml = (where, html) => codeInHtml(html).forEach((t) => add(where, t));
  const questions = (qs, label) => (qs || []).forEach((q, n) => {
    add(`${label} ${n + 1} code`, q.code);
    addHtml(`${label} ${n + 1}`, q.q);
    q.options.forEach((o) => { addHtml(`${label} ${n + 1} option`, o.t); addHtml(`${label} ${n + 1} explanation`, o.why); });
  });
  if (step.kind === "learn") {
    add("example", step.example);
    addHtml("text", step.body);
    addHtml("summary", step.summary);
    questions(step.questions, "question");
  }
  if (step.kind === "task") {
    add("starter", step.starter);
    add("solution", step.solution);
    addHtml("mission", step.mission);
    addHtml("tip", step.tip);
    step.hints.forEach((h, n) => addHtml(`hint ${n + 1}`, h));
  }
  if (step.kind === "quiz") questions(step.questions, "question");
  return out;
}

const known = new Set();
const problems = [];
const check = (where, list) => {
  for (const { where: part, text } of list) {
    for (const t of scan(text)) {
      if (!known.has(t)) problems.push(`${where} (${part}): uses "${t}" before it is introduced`);
    }
  }
};

for (const ch of CHAPTERS) {
  for (const id of ch.steps) {
    const step = STEPS[id];
    if (step.kind === "learn") (step.introduces || []).forEach((t) => known.add(t));
    check(id, sources(step));
  }
  check(`${ch.id} skip test`, sources({ kind: "quiz", questions: ch.skipTest }));
}

if (problems.length) {
  console.log(`${problems.length} problem(s):\n` + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log(`OK: ${Object.keys(STEPS).length} steps checked; nothing is used before it is introduced.`);
