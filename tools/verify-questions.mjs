// Checks every multiple-choice question (learn cards, chapter quizzes, skip tests).
//
//   node tools/verify-questions.mjs
//
// - Every question must have exactly one option marked correct.
// - For questions with code and output-style options, the code is run with Python on this
//   computer and the real output must match the correct option and no wrong option.
// Text answers can't be checked automatically, so they are listed to read through by eye.
// Needs `python` on the PATH. Exits with code 1 if anything is wrong.

import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(root + "js/lessons.js", "utf8"), ctx);
const { CHAPTERS, STEPS } = ctx.window;

const qs = [];
for (const s of Object.values(STEPS)) (s.questions || []).forEach((q, i) => qs.push({ where: `${s.id} q${i + 1}`, q }));
for (const c of CHAPTERS) c.skipTest.forEach((q, i) => qs.push({ where: `${c.id} skip q${i + 1}`, q }));

let py = "import io, sys, json\nres = []\n";
const withCode = qs.filter((x) => x.q.code);
for (const x of withCode) {
  py += `buf = io.StringIO(); sys.stdout = buf\ntry:\n    exec(${JSON.stringify(x.q.code)}, {})\n    err = None\nexcept Exception as e:\n    err = type(e).__name__\nsys.stdout = sys.__stdout__\nres.append([buf.getvalue(), err])\n`;
}
py += "print(json.dumps(res))\n";
const file = join(mkdtempSync(join(tmpdir(), "pythonlearn-")), "verify-questions.py");
writeFileSync(file, py);
const res = JSON.parse(execFileSync("python", ["-I", file], { encoding: "utf8" }));

let bad = 0;
let checked = 0;
const other = [];
withCode.forEach((x, i) => {
  const [stdout, err] = res[i];
  const right = x.q.options.filter((o) => o.ok);
  if (right.length !== 1) { bad++; console.log("NOT EXACTLY ONE CORRECT:", x.where); return; }
  const o = right[0];
  const actual = err ? `ERROR ${err}` : stdout.replace(/\n$/, "");
  if (o.out !== undefined) {
    checked++;
    if (o.out !== actual) { bad++; console.log(`MISMATCH ${x.where}: marked ${JSON.stringify(o.out)} but real ${JSON.stringify(actual)}`); }
    x.q.options.filter((p) => !p.ok && p.out !== undefined && p.out === actual).forEach(() => { bad++; console.log("WRONG OPTION EQUALS REAL OUTPUT", x.where); });
  } else {
    other.push(`${x.where}: marked "${o.t.replace(/<[^>]+>/g, "")}" | real: ${JSON.stringify(actual)}`);
  }
});
qs.filter((x) => !x.q.code).forEach((x) => {
  if (x.q.options.filter((o) => o.ok).length !== 1) { bad++; console.log("NOT EXACTLY ONE CORRECT:", x.where); }
});

console.log(`${qs.length} questions, ${checked} output answers verified automatically.`);
if (other.length) console.log("Text answers to read through:\n  " + other.join("\n  "));
console.log(bad ? `${bad} problem(s)` : "No problems.");
process.exit(bad ? 1 : 0);
