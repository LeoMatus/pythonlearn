/* =========================================================================
   Small wrapper around CodeMirror 5, with a plain <textarea> fallback
   in case the CDN can't be reached.
   ========================================================================= */

/* -------------------------------------------------------------------------
   Python-aware indentation, modelled on how VS Code / PyCharm behave:
   - Enter keeps the current line's indentation, adds one level after a line
     ending in ":", and removes one after return / break / continue / raise.
   - Tab and Backspace move in whole 4-space steps.
   - Typing the ":" of elif / else / except / finally snaps the line back
     in line with its matching if / for / while / try.
   ------------------------------------------------------------------------- */
const PyIndent = (() => {
  const UNIT = 4;
  const leading = (s) => s.match(/^ */)[0].length;

  // Drop a trailing # comment, ignoring # inside strings.
  function stripComment(s) {
    let quote = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === "#") return s.slice(0, i);
    }
    return s;
  }

  function unclosedBrackets(s) {
    let depth = 0;
    let quote = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) depth--;
    }
    return depth > 0;
  }

  function enter(cm) {
    if (cm.listSelections().length > 1) return CodeMirror.Pass;
    if (cm.somethingSelected()) cm.replaceSelection("");
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line);
    const before = line.slice(0, cur.ch);

    // Cursor sits in the leading whitespace: push the line down, keep its indent.
    if (/^ *$/.test(before)) {
      cm.replaceRange("\n", { line: cur.line, ch: 0 });
      cm.setCursor({ line: cur.line + 1, ch: cur.ch });
      return;
    }

    const code = stripComment(before).trimEnd();
    // Inside an open bracket: let CodeMirror align the continuation line.
    if (unclosedBrackets(code)) return cm.execCommand("newlineAndIndent");

    let indent = leading(line);
    if (code.endsWith(":")) indent += UNIT;
    else if (/^\s*(return|break|continue|raise)\b/.test(code)) indent = Math.max(0, indent - UNIT);

    const keepFrom = before.trimEnd().length;              // trim trailing spaces
    const afterWs = leading(line.slice(cur.ch));            // and spaces carried to the new line
    cm.operation(() => {
      cm.replaceRange("\n" + " ".repeat(indent), { line: cur.line, ch: keepFrom }, { line: cur.line, ch: cur.ch + afterWs });
      cm.setCursor({ line: cur.line + 1, ch: indent });
    });
  }

  function tab(cm) {
    const multiLine = cm.listSelections().some((r) => r.anchor.line !== r.head.line);
    if (multiLine) return cm.indentSelection("add");
    const ch = cm.getCursor("from").ch;
    cm.replaceSelection(" ".repeat(UNIT - (ch % UNIT)), "end");
  }

  function shiftTab(cm) {
    cm.indentSelection("subtract");
  }

  function backspace(cm) {
    if (cm.somethingSelected() || cm.listSelections().length > 1) return CodeMirror.Pass;
    const cur = cm.getCursor();
    const before = cm.getLine(cur.line).slice(0, cur.ch);
    if (cur.ch > 0 && /^ +$/.test(before)) {
      const target = Math.floor((cur.ch - 1) / UNIT) * UNIT;
      cm.replaceRange("", { line: cur.line, ch: target }, cur);
      return;
    }
    return CodeMirror.Pass;
  }

  const PARTNERS = {
    elif: ["if", "elif"],
    else: ["if", "elif", "for", "while", "try", "except"],
    except: ["try", "except"],
    finally: ["try", "except", "else"],
  };

  // After typing ":" on an elif/else/except/finally line, align it with its partner.
  function snapClause(cm, lineNo) {
    const line = cm.getLine(lineNo);
    const m = line.match(/^( *)(elif|else|except|finally)\b.*:\s*$/);
    if (!m) return;
    const cur = m[1].length;
    let minSeen = cur;
    for (let i = lineNo - 1; i >= 0; i--) {
      const text = cm.getLine(i);
      const trimmed = text.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const ind = leading(text);
      if (ind > minSeen) continue; // deeper nested code, skip
      const kw = (trimmed.match(/^[a-z]+/) || [""])[0];
      if (PARTNERS[m[2]].includes(kw) && stripComment(trimmed).trimEnd().endsWith(":")) {
        if (ind !== cur) {
          const pos = cm.getCursor();
          cm.replaceRange(" ".repeat(ind), { line: lineNo, ch: 0 }, { line: lineNo, ch: cur });
          if (pos.line === lineNo) cm.setCursor({ line: lineNo, ch: Math.max(0, pos.ch + ind - cur) });
        }
        return;
      }
      minSeen = ind;
    }
  }

  // Overlay that marks each 4-space level of leading whitespace, for indent guides.
  // (CodeMirror overlays must be stateless, so look back at the line instead.)
  const guides = {
    token(stream) {
      const inLeadingSpace = /^ *$/.test(stream.string.slice(0, stream.pos));
      // Alternate the class per level so CodeMirror doesn't merge them into one span.
      if (inLeadingSpace && stream.match("    ")) return `indent-guide ig-${(stream.pos / 4) % 2}`;
      stream.skipToEnd();
      return null;
    },
  };

  // Gaps in the closebrackets add-on for Python's prefixed strings (f"...", r"..."):
  // it won't pair a quote typed right after a letter, and at the end of f"...{x}" it
  // adds a new pair instead of stepping over the closing quote.
  const quote = (ch) => (cm) => {
    if (!cm.getOption("autoCloseBrackets") || cm.somethingSelected() || cm.listSelections().length > 1) return CodeMirror.Pass;
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line);
    const before = line.slice(0, cur.ch);
    const next = line.charAt(cur.ch);
    if (next === ch && before.endsWith("}")) {
      cm.setCursor({ line: cur.line, ch: cur.ch + 1 });
      return;
    }
    if (!/(^|[^\w])(f|r|b|u|fr|rf|br|rb)$/i.test(before)) return CodeMirror.Pass;
    if (next && !/[\s)\]}:,]/.test(next)) return CodeMirror.Pass;
    cm.replaceSelection(ch + ch);
    cm.setCursor({ line: cur.line, ch: cur.ch + 1 });
  };
  const prefixedQuotes = { "'\"'": quote('"'), "'''": quote("'") };

  return { enter, tab, shiftTab, backspace, snapClause, guides, prefixedQuotes };
})();

window.Editor = {
  create(host, { value, onChange, onRun, onSubmit }) {
    if (window.CodeMirror) {
      const cm = CodeMirror(host, {
        value,
        mode: "python",
        theme: "pl",
        lineNumbers: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        matchBrackets: true,
        // Typing ( [ { " ' adds the closing one too; Enter between a pair opens it up.
        // (override: Python mode has its own settings that would replace these; triples is what it uses.)
        autoCloseBrackets: { explode: "()[]{}", triples: "'\"", override: true },
        viewportMargin: Infinity,
        extraKeys: {
          Enter: PyIndent.enter,
          Tab: PyIndent.tab,
          "Shift-Tab": PyIndent.shiftTab,
          Backspace: PyIndent.backspace,
          "Ctrl-Enter": () => onRun(),
          "Cmd-Enter": () => onRun(),
          "Shift-Ctrl-Enter": () => onSubmit(),
          "Shift-Cmd-Enter": () => onSubmit(),
        },
      });
      cm.addOverlay(PyIndent.guides);
      cm.addKeyMap(PyIndent.prefixedQuotes); // added last, so it's tried before the add-on
      // Line heights change when the code font finishes loading, so measure again then.
      if (document.fonts) document.fonts.ready.then(() => cm.refresh());
      cm.on("inputRead", (cm, change) => {
        if (change.text.join("").endsWith(":")) PyIndent.snapClause(cm, change.from.line);
      });
      cm.on("change", () => onChange(cm.getValue()));
      let marked = null;
      return {
        getValue: () => cm.getValue(),
        setValue: (v) => cm.setValue(v),
        focus: () => cm.focus(),
        refresh: () => cm.refresh(),
        markLine(n) {
          this.clearMarks();
          if (!n || n < 1 || n > cm.lineCount()) return;
          marked = cm.addLineClass(n - 1, "background", "cm-error-line");
          cm.scrollIntoView({ line: n - 1, ch: 0 }, 80);
        },
        clearMarks() {
          if (marked) { cm.removeLineClass(marked, "background", "cm-error-line"); marked = null; }
        },
      };
    }

    // Fallback
    const ta = document.createElement("textarea");
    ta.className = "fallback-editor";
    ta.spellcheck = false;
    ta.value = value;
    host.appendChild(ta);
    ta.addEventListener("input", () => onChange(ta.value));
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const col = ta.selectionStart - ta.value.lastIndexOf("\n", ta.selectionStart - 1) - 1;
        ta.setRangeText(" ".repeat(4 - (col % 4)), ta.selectionStart, ta.selectionEnd, "end");
        onChange(ta.value);
      } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        e.shiftKey ? onSubmit() : onRun();
      }
    });
    return {
      getValue: () => ta.value,
      setValue: (v) => { ta.value = v; },
      focus: () => ta.focus(),
      refresh() {},
      markLine() {},
      clearMarks() {},
    };
  },

  /** Syntax-highlight a static code sample into an element. */
  highlight(el, code) {
    if (window.CodeMirror && CodeMirror.runMode) {
      el.classList.add("cm-s-pl");
      CodeMirror.runMode(code, "python", el);
    } else {
      el.textContent = code;
    }
  },
};
