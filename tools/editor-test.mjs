// Types into the site's real code editor (CodeMirror + js/editor.js) key by key and checks
// the result: auto-closing brackets and quotes, and the Python indentation rules.
//
//   cd tools && npm install        (once: installs jsdom, a browser simulation)
//   node tools/editor-test.mjs
//
// It loads the same CodeMirror files as index.html (downloaded from the CDN each run),
// runs them in jsdom and sends key presses through CodeMirror's own key handling.
// Exits with code 1 if anything is wrong.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
let JSDOM;
try { ({ JSDOM } = require("jsdom")); } catch {
  console.error("jsdom isn't installed. Run this once:  cd tools && npm install");
  process.exit(2);
}

const html = readFileSync(root + "index.html", "utf8");
const cdn = [...html.matchAll(/<script src="(https:[^"]*codemirror[^"]*)"/g)].map((m) => m[1]).filter((u) => !u.includes("runmode"));
const dom = new JSDOM(`<!DOCTYPE html><div id="host"></div>`, { runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
// jsdom has no layout; CodeMirror only needs these to exist.
w.document.createRange = () => ({ setEnd() {}, setStart() {}, getBoundingClientRect: () => ({ left: 0, right: 0, top: 0, bottom: 0 }), getClientRects: () => ({ length: 0, left: 0, right: 0 }) });
for (const url of cdn) w.eval(await (await fetch(url)).text());
w.eval(readFileSync(root + "js/editor.js", "utf8"));
const { CodeMirror } = w;
const host = w.document.getElementById("host");
w.Editor.create(host, { value: "", onChange() {}, onRun() {}, onSubmit() {} });
const cm = host.querySelector(".CodeMirror").CodeMirror;

function evt(extra) {
  const e = { type: "", keyCode: 0, charCode: 0, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, prevented: false,
    preventDefault() { this.prevented = true; }, stopPropagation() {}, ...extra };
  return e;
}
function key(name) {
  const e = evt({ type: "keydown", keyCode: { Enter: 13, Backspace: 8 }[name] });
  cm.triggerOnKeyDown(e);
  if (!e.prevented) throw new Error("unhandled key " + name);
}
function type(text) {
  for (const ch of text) {
    if (ch === "\n") { key("Enter"); continue; }
    const e = evt({ type: "keypress", target: cm.getInputField(), charCode: ch.charCodeAt(0), keyCode: ch.charCodeAt(0) });
    cm.triggerOnKeyPress(e);
    if (!e.prevented) {
      // What the browser's text input would do.
      const from = cm.getCursor();
      cm.replaceSelection(ch, null, "+input");
      CodeMirror.signal(cm, "inputRead", cm, { from, text: [ch] });
    }
  }
}
function state() {
  const c = cm.getCursor();
  const lines = cm.getValue().split("\n");
  lines[c.line] = lines[c.line].slice(0, c.ch) + "|" + lines[c.line].slice(c.ch);
  return lines.join("\n");
}

const cases = [
  ["string in print, typed fully", [["t", 'print("hi")']], 'print("hi")|'],
  ["opening only", [["t", 'print("hi']], 'print("hi|")'],
  ["apostrophe inside a string", [["t", 'print("it\'s")']], 'print("it\'s")|'],
  ["single quotes", [["t", "x = 'a'"]], "x = 'a'|"],
  ["f-string, typed fully", [["t", 'msg = f"Hi {name}!"']], 'msg = f"Hi {name}!"|'],
  ["f-string, opening only", [["t", 'msg = f"Hi {name']], 'msg = f"Hi {name|}"'],
  ["f-string in print", [["t", "print(f'{a} and {b}')"]], "print(f'{a} and {b}')|"],
  ["list typed fully", [["t", "nums = [1, 2, 3]"]], "nums = [1, 2, 3]|"],
  ["def with params", [["t", "def greet(name, age):\nreturn age"]], "def greet(name, age):\n    return age|"],
  ["nested call", [["t", "print(len(nums))"]], "print(len(nums))|"],
  ["index into list", [["t", "x = nums[0]"]], "x = nums[0]|"],
  ["backspace removes empty pair", [["t", "print("], ["k", "Backspace"]], "print|"],
  ["backspace removes empty quotes", [["t", 'x = "'], ["k", "Backspace"]], "x = |"],
  ["backspace inside text is normal", [["t", 'x = "ab'], ["k", "Backspace"]], 'x = "a|"'],
  ["no pair before a word", [["t", "abc"], ["home"], ["t", "("]], "(|abc"],
  ["Enter opens a list", [["t", "nums = [\n1,"]], "nums = [\n    1,|\n]"],
  ["Enter opens a call", [["t", "print(\n"]], "print(\n    |\n)"],
  ["if with string compare", [["t", 'if name == "Ana":\nprint("hi")']], 'if name == "Ana":\n    print("hi")|'],
  ["else snaps back", [["t", "if x:\nprint(1)\nelse:"]], "if x:\n    print(1)\nelse:|"],
  ["return after def", [["t", "def f(x):\nreturn x * 2\n"]], "def f(x):\n    return x * 2\n|"],
  ["dict", [["t", "d = {'a': 1}"]], "d = {'a': 1}|"],
  ["word ending in f is not a prefix", [["t", "elif"], ["t", '"']], 'elif"|'],
  ["for over range", [["t", "for i in range(1, len(prices)):\ntotal = total + prices[i]"]], "for i in range(1, len(prices)):\n    total = total + prices[i]|"],
  ["f-string ending in {x}, double quotes", [["t", 'print(f"{a}")']], 'print(f"{a}")|'],
  ["f-string ending in {x}, then more code", [["t", 'msg = f"{a}" + "!"']], 'msg = f"{a}" + "!"|'],
  ["closing quote after } in a normal string", [["t", 'x = "}"']], 'x = "}"|'],
  ["triple quotes", [["t", '"""']], '"""|"""'],
  ["Enter after an argument", [["t", "print(a,\nb"]], null],
  ["select then type a quote wraps it", [["t", "hi"], ["selall"], ["t", '"']], '"hi|"'],
  ["closing ) typed over", [["t", "len(x))"]], "len(x))|"],
  ["append", [["t", 'names.append("Bo")']], 'names.append("Bo")|'],
];
let fails = 0;
for (const [name, actions, expected] of cases) {
  cm.setValue("");
  for (const [kind, arg] of actions) {
    if (kind === "t") type(arg);
    else if (kind === "k") key(arg);
    else if (kind === "home") cm.setCursor(0, 0);
    else if (kind === "selall") cm.execCommand("selectAll");
  }
  const got = state();
  const ok = expected === null || got === expected;
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok && expected !== null ? "" : expected === null ? "\n     got:      " + JSON.stringify(got) : "\n     got:      " + JSON.stringify(got) + "\n     expected: " + JSON.stringify(expected)}`);
}
console.log(fails ? `${fails} FAILED` : "ALL OK");
process.exit(fails ? 1 : 0);
