/* =========================================================================
   Runs learner code with Pyodide (real CPython compiled to WebAssembly).

   Preferred: inside a Web Worker, so the page stays responsive and a stuck
   program can be killed. If the worker can't start (some hosts restrict
   workers), it falls back to running Pyodide on the page itself.

   Infinite loops are stopped from inside Python by a trace function that
   checks the clock, which works in both modes. In worker mode the worker is
   also terminated as a last resort.
   ========================================================================= */

window.PY = (() => {
  const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";
  const TIME_LIMIT_S = 4;          // Python-side limit per run
  const HARD_TIMEOUT_MS = 9000;    // worker kill, if the Python-side limit fails
  const ALIVE_TIMEOUT_MS = 6000;   // worker must say hello within this time
  const LOAD_TIMEOUT_MS = 90000;   // Pyodide must be ready within this time

  // Python side: run user code in a fresh namespace under a time limit, then evaluate each check.
  // Checks can read what the program printed (__printed__) and capture what a call prints (__pl_printed).
  const HARNESS = String.raw`
import io, json, sys, time, traceback

class PLTimeout(BaseException):
    pass

class PLTee:
    """Passes output through to the console and keeps a copy for the checks."""
    def __init__(self, real):
        self.real = real
        self.parts = []
    def write(self, s):
        self.parts.append(s)
        return self.real.write(s)
    def flush(self):
        self.real.flush()

def __pl_printed(fn):
    real = sys.stdout
    buf = io.StringIO()
    sys.stdout = buf
    try:
        fn()
    finally:
        sys.stdout = real
    return buf.getvalue()

def __pl_format(e):
    kind = type(e).__name__
    line = None
    message = str(e)
    if isinstance(e, SyntaxError):
        line = e.lineno
        message = e.msg
    else:
        for frame in traceback.extract_tb(e.__traceback__):
            if frame.filename == "<your code>":
                line = frame.lineno
    return {"kind": kind, "message": message, "line": line}

def __pl_guard(limit):
    deadline = time.monotonic() + limit
    count = [0]
    def tracer(frame, event, arg):
        count[0] += 1
        if count[0] % 200 == 0 and time.monotonic() > deadline:
            raise PLTimeout()
        return tracer
    return tracer

def __pl_main(user_code, tests_json, limit):
    ns = {"__name__": "__main__"}
    out = {"error": None, "tests": [], "timeout": False}
    real_out = sys.stdout
    tee = PLTee(real_out)
    sys.stdout = tee
    sys.settrace(__pl_guard(limit))
    try:
        try:
            exec(compile(user_code, "<your code>", "exec"), ns)
        except PLTimeout:
            out["timeout"] = True
            return json.dumps(out)
        except BaseException as e:
            out["error"] = __pl_format(e)
            return json.dumps(out)
        extras = {"__printed__": "".join(tee.parts), "__pl_printed": __pl_printed}
        for t in json.loads(tests_json):
            entry = {"label": t["label"], "expected": t["expected"]}
            try:
                got = eval(t["expr"], ns, extras)
                expected = eval(t["expected"], {})
                entry["got"] = repr(got)
                entry["passed"] = bool(got == expected)
            except PLTimeout:
                out["timeout"] = True
                return json.dumps(out)
            except BaseException as e:
                err = __pl_format(e)
                entry["got"] = err["kind"] + ": " + err["message"]
                entry["passed"] = False
                entry["crashed"] = True
            out["tests"].append(entry)
        return json.dumps(out)
    finally:
        sys.settrace(None)
        sys.stdout = real_out
        sys.stdout.flush()
`;

  /* ---- output capture shared by both modes ---------------------------- */
  function makeCapture() {
    const LIMIT = 20000;
    let buf = [];
    let size = 0;
    return {
      push(s) { if (size < LIMIT) { buf.push(s); size += s.length + 1; } },
      reset() { buf = []; size = 0; },
      text() { return buf.join("\n") + (size >= LIMIT ? "\n… (output cut off, too many lines)" : ""); },
    };
  }

  /* ---- worker mode ----------------------------------------------------- */
  // Serialised with toString(), so it must not use outer variables.
  function workerMain(indexURL, harness, limit) {
    postMessage({ type: "alive" });
    const report = (err) => postMessage({ type: "load-error", error: String((err && err.message) || err) });
    self.addEventListener("unhandledrejection", (e) => report(e.reason));

    const LIMIT = 20000;
    let buf = [];
    let size = 0;
    const push = (s) => { if (size < LIMIT) { buf.push(s); size += s.length + 1; } };
    let py = null;

    (async () => {
      try {
        importScripts(indexURL + "pyodide.js");
        py = await loadPyodide({ indexURL });
        py.setStdout({ batched: push });
        py.setStderr({ batched: push });
        py.runPython(harness);
        postMessage({ type: "ready" });
      } catch (err) {
        report(err);
      }
    })();

    onmessage = (e) => {
      const { id, code, tests } = e.data;
      buf = [];
      size = 0;
      let result;
      try {
        const main = py.globals.get("__pl_main");
        const json = main(code, JSON.stringify(tests || []), limit);
        main.destroy();
        result = JSON.parse(json);
      } catch (err) {
        result = { error: { kind: "InternalError", message: String(err), line: null }, tests: [] };
      }
      let stdout = buf.join("\n");
      if (size >= LIMIT) stdout += "\n… (output cut off, too many lines)";
      postMessage({ type: "result", id, stdout, ...result });
    };
  }

  function startWorker() {
    return new Promise((resolve, reject) => {
      let worker;
      try {
        const src = `(${workerMain.toString()})(${JSON.stringify(PYODIDE_URL)}, ${JSON.stringify(HARNESS)}, ${TIME_LIMIT_S});`;
        worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
      } catch (err) {
        reject(err);
        return;
      }

      const pending = new Map();
      let nextId = 1;
      let settled = false;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(aliveTimer);
        clearTimeout(loadTimer);
        worker.terminate();
        reject(err instanceof Error ? err : new Error(String(err)));
      };
      const aliveTimer = setTimeout(() => fail(new Error("The background worker didn’t start.")), ALIVE_TIMEOUT_MS);
      const loadTimer = setTimeout(() => fail(new Error("Python took too long to load.")), LOAD_TIMEOUT_MS);

      const engine = {
        mode: "worker",
        run(code, tests) {
          return new Promise((res) => {
            const id = nextId++;
            const timer = setTimeout(() => {
              pending.delete(id);
              worker.terminate();
              restart();
              res({ timeout: true, stdout: "", error: null, tests: [] });
            }, HARD_TIMEOUT_MS);
            pending.set(id, { res, timer });
            worker.postMessage({ id, code, tests });
          });
        },
      };

      worker.onmessage = (e) => {
        const msg = e.data;
        if (msg.type === "alive") { clearTimeout(aliveTimer); return; }
        if (msg.type === "ready") {
          if (settled) return;
          settled = true;
          clearTimeout(loadTimer);
          resolve(engine);
          return;
        }
        if (msg.type === "load-error") { fail(new Error(msg.error)); return; }
        const p = pending.get(msg.id);
        if (p) {
          clearTimeout(p.timer);
          pending.delete(msg.id);
          p.res(msg);
        }
      };
      worker.onerror = (e) => {
        e.preventDefault?.();
        fail(new Error(e.message || "The background worker failed to start."));
      };
    });
  }

  /* ---- page (main thread) mode ---------------------------------------- */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Couldn’t download Python (" + src + ")."));
      document.head.appendChild(s);
    });
  }

  async function startMainThread() {
    if (!window.loadPyodide) {
      await withTimeout(loadScript(PYODIDE_URL + "pyodide.js"), 30000, "Downloading Python’s loader timed out (it may be blocked here).");
    }
    const py = await withTimeout(loadPyodide({ indexURL: PYODIDE_URL }), LOAD_TIMEOUT_MS, "Python took too long to load.");
    const cap = makeCapture();
    py.setStdout({ batched: (s) => cap.push(s) });
    py.setStderr({ batched: (s) => cap.push(s) });
    py.runPython(HARNESS);
    return {
      mode: "page",
      async run(code, tests) {
        await new Promise((r) => setTimeout(r, 30)); // let the UI paint "Running…" first
        cap.reset();
        let result;
        try {
          const main = py.globals.get("__pl_main");
          const json = main(code, JSON.stringify(tests || []), TIME_LIMIT_S);
          main.destroy();
          result = JSON.parse(json);
        } catch (err) {
          result = { error: { kind: "InternalError", message: String(err), line: null }, tests: [] };
        }
        return { stdout: cap.text(), ...result };
      },
    };
  }

  function withTimeout(promise, ms, message) {
    return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error(message)), ms))]);
  }

  /* ---- engine lifecycle ----------------------------------------------- */
  let status = "loading";
  let mode = null; // "worker" or "page" once Python is ready
  let lastError = null;
  const statusListeners = [];
  function setStatus(s) {
    status = s;
    statusListeners.forEach((fn) => fn(s));
  }

  async function startEngine() {
    setStatus("loading");
    lastError = null;
    let engine;
    try {
      engine = await startWorker();
    } catch (err) {
      console.warn("Python worker unavailable, running Python on the page instead:", err);
      try {
        engine = await startMainThread();
      } catch (err2) {
        lastError = err2;
        console.error("Python failed to load:", err2);
        setStatus("error");
        throw err2;
      }
    }
    mode = engine.mode;
    setStatus("ready");
    return engine;
  }

  let enginePromise = null;
  function restart() {
    enginePromise = startEngine();
    enginePromise.catch(() => {});
  }

  /**
   * Run code. With tests it also evaluates the checks.
   * Resolves to { stdout, error, tests, timeout } or { loadFailed, loadError }.
   */
  async function run(code, tests = []) {
    let engine;
    try {
      engine = await enginePromise;
    } catch (err) {
      return { loadFailed: true, loadError: String((err && err.message) || err), stdout: "", error: null, tests: [] };
    }
    setStatus("running");
    const result = await engine.run(code, tests);
    if (status === "running") setStatus("ready");
    return result;
  }

  function onStatus(fn) { statusListeners.push(fn); fn(status); }

  restart();

  return {
    run,
    onStatus,
    TIMEOUT_MS: TIME_LIMIT_S * 1000,
    get status() { return status; },
    get mode() { return mode; },
    get lastError() { return lastError; },
  };
})();
