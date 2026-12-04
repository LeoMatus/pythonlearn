// Runs every task's solution and starter code through the site's real Python harness,
// using Python on this computer (no browser needed).
//
//   node tools/verify-tasks.mjs
//
// Every solution must pass all its checks, and every starter must fail at least one
// (otherwise the task is already solved before the learner starts).
// Needs `python` (3.10 or newer) on the PATH. Exits with code 1 if anything is wrong.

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
const runner = readFileSync(root + "js/python-runner.js", "utf8");
const harness = runner.match(/const HARNESS = String\.raw`([\s\S]*?)`;/)[1];
const tasks = Object.values(ctx.window.STEPS).filter((s) => s.kind === "task");

let py = harness + "\nimport json as _j\nres = {}\n";
for (const t of tasks) {
  for (const which of ["solution", "starter"]) {
    py += `res[${JSON.stringify(t.id + "|" + which)}] = json.loads(__pl_main(${JSON.stringify(t[which])}, ${JSON.stringify(JSON.stringify(t.tests))}, 4))\n`;
  }
}
py += "sys.stdout = sys.__stdout__\nprint('@@RESULT@@' + _j.dumps(res))\n";

const file = join(mkdtempSync(join(tmpdir(), "pythonlearn-")), "verify-tasks.py");
writeFileSync(file, py);
const text = execFileSync("python", ["-I", file], { encoding: "utf8" });
const res = JSON.parse(text.split("@@RESULT@@")[1]);

let bad = 0;
for (const t of tasks) {
  const s = res[t.id + "|solution"];
  const st = res[t.id + "|starter"];
  const solOk = !s.error && !s.timeout && s.tests.length === t.tests.length && s.tests.every((x) => x.passed);
  const starterFails = st.error || st.timeout || st.tests.some((x) => !x.passed);
  if (!solOk || !starterFails) bad++;
  console.log(`${solOk ? "ok  " : "FAIL"} solution | ${starterFails ? "ok  " : "FAIL"} starter fails | ${t.id}` +
    (solOk ? "" : "  " + JSON.stringify(s.error || s.tests.filter((x) => !x.passed))));
}
console.log(bad ? `${bad} task(s) with problems` : `All ${tasks.length} tasks OK.`);
process.exit(bad ? 1 : 0);
