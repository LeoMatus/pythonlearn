/* =========================================================================
   App: routing, home map, task page, reward "story" screens.
   ========================================================================= */

(() => {
  const $view = document.getElementById("view");
  const $overlay = document.getElementById("overlay");
  const $toasts = document.getElementById("toasts");

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------------------------------------------------------- */
  /* HUD (top bar)                                                     */
  /* ---------------------------------------------------------------- */
  function renderHud() {
    const li = State.levelInfo();
    document.getElementById("hud-level").textContent = li.level;
    document.getElementById("hud-xpfill").style.width = `${li.progress * 100}%`;
    document.getElementById("hud-xptext").textContent = `${li.xp} / ${li.next} XP`;
  }

  PY.onStatus((s) => {
    const el = document.getElementById("py-status");
    el.dataset.status = s;
    el.querySelector(".label").textContent = {
      loading: "Starting Python…",
      ready: "Python ready",
      running: "Running…",
      error: "Python failed to load",
    }[s];
  });

  function toast(html, color = "lime") {
    const t = document.createElement("div");
    t.className = `toast toast--${color}`;
    t.innerHTML = html;
    $toasts.appendChild(t);
    setTimeout(() => t.classList.add("out"), 3200);
    setTimeout(() => t.remove(), 3700);
  }

  function badgeHtml(b, earned = true, big = false) {
    return `
      <div class="badge-shape badge-shape--${b.shape} ${earned ? `bg-${b.color}` : "is-locked"} ${big ? "is-big" : ""}">
        <span>${earned ? esc(b.symbol) : "?"}</span>
      </div>`;
  }

  /* ---------------------------------------------------------------- */
  /* Home                                                              */
  /* ---------------------------------------------------------------- */
  function renderHome() {
    const d = State.data;
    const li = State.levelInfo();
    const total = State.ORDER.length;
    const done = Object.keys(d.completed).length;
    const nextId = State.nextTask();
    const next = nextId && TASKS[nextId];

    const chapters = CHAPTERS.map((c) => {
      const tasks = c.tasks.map((id, i) => {
        const t = TASKS[id];
        const doneInfo = d.completed[id];
        const unlocked = State.isUnlocked(id);
        const state = doneInfo ? "done" : unlocked ? "open" : "locked";
        const right = doneInfo
          ? `<span class="node-xp">+${doneInfo.xp} XP</span><span class="node-icon">✓</span>`
          : unlocked
            ? `<span class="node-xp">${t.xp} XP</span><span class="node-icon">→</span>`
            : `<span class="node-xp">${t.xp} XP</span><span class="node-icon">🔒</span>`;
        const tag = unlocked ? "a" : "div";
        return `
          <${tag} class="task-node is-${state}" ${unlocked ? `href="#${id}"` : ""}>
            <span class="node-index">${i + 1}</span>
            <span class="node-main">
              <span class="node-type">${TASK_TYPES[t.type].label}</span>
              <span class="node-title">${esc(t.title)}</span>
            </span>
            ${right}
          </${tag}>`;
      }).join("");
      const chapterDone = c.tasks.every(State.isCompleted);
      const chapterOpen = State.isUnlocked(c.tasks[0]);
      return `
        <article class="chapter chapter--${c.color} ${chapterOpen ? "" : "is-locked"} ${chapterDone ? "is-done" : ""}">
          <div class="chapter-num"><span>${c.number}</span></div>
          <div class="chapter-body">
            <div class="chapter-head">
              <h3>${esc(c.title)}</h3>
              ${chapterDone ? `<span class="pill pill--solid">Complete</span>` : ""}
            </div>
            <p class="chapter-tagline">${esc(c.tagline)}</p>
            <div class="task-list">${tasks}</div>
          </div>
        </article>`;
    }).join("");

    const soon = COMING_SOON.map((c) => `
      <article class="chapter chapter--${c.color} is-soon">
        <div class="chapter-num"><span>${c.number}</span></div>
        <div class="chapter-body">
          <div class="chapter-head"><h3>${esc(c.title)}</h3><span class="pill">Coming soon</span></div>
        </div>
      </article>`).join("");

    const badges = BADGES.map((b) => {
      const earned = d.badges.includes(b.id);
      return `
        <div class="badge ${earned ? "" : "is-locked"}">
          ${badgeHtml(b, earned)}
          <div class="badge-name">${esc(b.name)}</div>
          <div class="badge-desc">${esc(b.desc)}</div>
        </div>`;
    }).join("");

    $view.innerHTML = `
      <section class="hero">
        <div class="shape shape-circle"></div>
        <div class="shape shape-burst"></div>
        <div class="shape shape-pill"></div>
        <p class="eyebrow">Python, one task at a time</p>
        <h1 class="hero-title">Learn Python.<br><span class="hl">Level up.</span></h1>
        <p class="lede">Short tasks with real Python running right in your browser. Earn XP for every win and unlock badges as you go.</p>
        <div class="hero-cta">
          ${next
            ? `<a class="btn btn-primary btn-big" href="#${next.id}">${done ? "Continue" : "Start"}: ${esc(next.title)} <span aria-hidden="true">→</span></a>`
            : `<span class="btn btn-big btn-static">All tasks done. More chapters are coming soon.</span>`}
        </div>
        <div class="stats">
          <div class="stat stat--violet"><span class="stat-num">${li.level}</span><span class="stat-label">Level</span></div>
          <div class="stat stat--pink"><span class="stat-num">${li.xp}</span><span class="stat-label">Total XP</span></div>
          <div class="stat stat--lime"><span class="stat-num">${done}<small>/${total}</small></span><span class="stat-label">Tasks done</span></div>
          <div class="stat stat--orange"><span class="stat-num">${d.badges.length}<small>/${BADGES.length}</small></span><span class="stat-label">Badges</span></div>
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">The path</h2>
        <div class="chapters">${chapters}${soon}</div>
      </section>

      <section class="section">
        <h2 class="section-title">Badges</h2>
        <div class="badges">${badges}</div>
      </section>

      <footer class="footer">
        <span>Progress is saved in this browser.</span>
        <button class="link-btn" id="reset-progress">Reset progress</button>
      </footer>`;

    document.getElementById("reset-progress").onclick = async () => {
      const ok = await ask({
        title: "Reset all progress?",
        body: "Your XP, badges and saved code will be wiped. This can’t be undone.",
        confirm: "Reset everything",
        danger: true,
      });
      if (!ok) return;
      State.reset();
      renderHud();
      renderHome();
      toast("Progress reset. Fresh start!", "violet");
    };
  }

  /* In-page confirm dialog (browser confirm() is blocked in some hosts). */
  function ask({ title, body, confirm = "OK", cancel = "Cancel", danger = false }) {
    return new Promise((resolve) => {
      const wrap = document.createElement("div");
      wrap.className = "dialog-backdrop";
      wrap.innerHTML = `
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
          <h2 id="dialog-title">${esc(title)}</h2>
          <p>${esc(body)}</p>
          <div class="dialog-actions">
            <button class="btn btn-ghost" data-answer="no">${esc(cancel)}</button>
            <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-answer="yes">${esc(confirm)}</button>
          </div>
        </div>`;
      const done = (answer) => {
        document.removeEventListener("keydown", onKey);
        wrap.remove();
        resolve(answer);
      };
      const onKey = (e) => { if (e.key === "Escape") done(false); };
      wrap.addEventListener("click", (e) => {
        const b = e.target.closest("[data-answer]");
        if (b) done(b.dataset.answer === "yes");
        else if (e.target === wrap) done(false);
      });
      document.addEventListener("keydown", onKey);
      document.body.appendChild(wrap);
      wrap.querySelector('[data-answer="no"]').focus();
    });
  }

  /* ---------------------------------------------------------------- */
  /* Task page                                                         */
  /* ---------------------------------------------------------------- */
  const ERROR_TIPS = {
    SyntaxError: "Python couldn’t read this line. Look for a missing colon <code>:</code> or an unclosed bracket or quote.",
    IndentationError: "The indentation (the spaces at the start of a line) is off. Code inside an <code>if</code>, <code>for</code> or <code>def</code> must be indented by 4 spaces.",
    NameError: "You’re using a name Python doesn’t know. Check the spelling, or make sure the variable is defined before you use it.",
    TypeError: "An operation got the wrong kind of value, for example adding a number to a piece of text.",
    IndexError: "You asked for a position that doesn’t exist in the list. Remember that the first item is index 0.",
    ZeroDivisionError: "Something was divided by zero.",
    UnboundLocalError: "A variable is used before it gets a value inside the function.",
  };

  let current = null; // { task, editor, busy }

  function renderTask(task) {
    const chapter = State.chapterOf(task);
    const ts = State.taskState(task.id);
    const practice = State.isCompleted(task.id);
    const idx = chapter.tasks.indexOf(task.id) + 1;

    $view.innerHTML = `
      <div class="task-page accent-${chapter.color}">
        <div class="task-head">
          <a href="#map" class="back">← Back to map</a>
          <p class="crumbs"><span class="crumb-num">${chapter.number}</span> ${esc(chapter.title)} · Task ${idx} of ${chapter.tasks.length}</p>
          <h1 class="task-title">${esc(task.title)}</h1>
          <div class="chips">
            <span class="chip chip--type">${TASK_TYPES[task.type].label}</span>
            <span class="chip chip--reward" id="chip-reward"></span>
            <span class="chip" id="chip-attempts"></span>
          </div>
          ${practice ? `<div class="practice-banner">✓ Completed, +${State.data.completed[task.id].xp} XP earned. You’re in practice mode now: hints and the solution are free.</div>` : ""}
        </div>

        <div class="task-grid">
          <aside class="brief">
            <section class="card">
              <p class="eyebrow">The idea</p>
              <h2 class="card-title">${esc(task.concept.title)}</h2>
              <div class="prose">${task.concept.body}</div>
              <pre class="code-sample" id="concept-example"></pre>
            </section>

            <section class="card card--tip">
              <span class="tip-tag">Pro tip</span>
              <div class="prose">${task.tip}</div>
            </section>

            <section class="card card--mission">
              <p class="eyebrow">Your mission</p>
              <div class="prose">${task.mission}</div>
            </section>

            <section class="card">
              <p class="eyebrow">Need help?</p>
              <div id="help"></div>
            </section>
          </aside>

          <section class="workbench">
            <div class="editor-card">
              <div class="editor-bar">
                <span class="dots"><i></i><i></i><i></i></span>
                <span class="filename">main.py</span>
                <span class="indent-info"><kbd>Tab</kbd> indent · <kbd>Shift+Tab</kbd> outdent · 4 spaces per level</span>
                <button class="link-btn" id="btn-reset-code">Reset code</button>
              </div>
              <div id="editor"></div>
              <div class="editor-actions">
                <button class="btn btn-ghost" id="btn-run">▶ Run <kbd>Ctrl+Enter</kbd></button>
                <button class="btn btn-primary" id="btn-submit">Submit <kbd>Ctrl+Shift+Enter</kbd></button>
              </div>
            </div>

            <div class="results-card">
              <div class="status-banner" id="status-banner" hidden></div>
              <div class="results-section">
                <p class="eyebrow">Checks</p>
                <ul class="checks" id="checks"></ul>
              </div>
              <div class="results-section">
                <p class="eyebrow">Output</p>
                <pre class="console" id="console"><span class="muted">Click Run to see what your code prints.</span></pre>
              </div>
            </div>
          </section>
        </div>
      </div>`;

    Editor.highlight(document.getElementById("concept-example"), task.concept.example);

    let saveTimer = null;
    const editor = Editor.create(document.getElementById("editor"), {
      value: ts.code ?? task.starter,
      onChange: (v) => {
        ts.code = v;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(State.save, 300);
      },
      onRun: () => run(),
      onSubmit: () => submit(),
    });
    current = { task, editor, busy: false, practice };

    renderChecks(task.tests.map((t) => ({ label: t.label, state: "idle" })));
    renderMeta();
    renderHelp();

    document.getElementById("btn-run").onclick = run;
    document.getElementById("btn-submit").onclick = submit;
    document.getElementById("btn-reset-code").onclick = async () => {
      const ok = await ask({
        title: "Start over?",
        body: "Your code in this task will be replaced with the starting code.",
        confirm: "Reset code",
      });
      if (!ok) return;
      editor.setValue(task.starter);
      editor.clearMarks();
    };
    setTimeout(() => editor.refresh(), 0);
  }

  function renderMeta() {
    const { task, practice } = current;
    const ts = State.taskState(task.id);
    const reward = State.rewardFor(task);
    const rewardEl = document.getElementById("chip-reward");
    rewardEl.innerHTML = practice ? `Practice mode` : `Reward <strong>${reward} XP</strong>`;
    rewardEl.classList.toggle("is-reduced", !practice && reward < task.xp);
    document.getElementById("chip-attempts").textContent = `Attempts: ${ts.attempts}`;
  }

  function renderHelp() {
    const { task, practice } = current;
    const ts = State.taskState(task.id);
    const cost = State.hintCost(task);
    const el = document.getElementById("help");

    const hints = task.hints.map((h, i) => {
      const n = i + 1;
      if (practice || ts.hintsUsed >= n) {
        return `<div class="hint is-open"><span class="hint-label">Hint ${n}</span><div class="prose">${h}</div></div>`;
      }
      const available = ts.hintsUsed === i;
      return `
        <button class="hint-btn" data-hint="${n}" ${available ? "" : "disabled"}>
          <span>Reveal hint ${n}</span>
          <span class="cost">−${cost} XP</span>
        </button>`;
    }).join("");

    let solution;
    const unlocked = practice || State.solutionUnlocked(task);
    if (practice || ts.solutionViewed) {
      solution = `
        <div class="hint is-open hint--solution">
          <span class="hint-label">Solution</span>
          <pre class="code-sample" id="solution-code"></pre>
          <button class="btn btn-ghost btn-small" id="btn-use-solution">Copy into editor</button>
        </div>`;
    } else if (unlocked) {
      solution = `
        <button class="hint-btn hint-btn--solution" id="btn-solution">
          <span>Show solution</span>
          <span class="cost">reward drops to ${Math.round(task.xp * 0.25)} XP</span>
        </button>`;
    } else {
      const left = State.SOLUTION_UNLOCK_ATTEMPTS - ts.attempts;
      solution = `
        <div class="hint-btn is-locked">
          <span>🔒 Solution</span>
          <span class="cost">unlocks after ${left} more failed attempt${left === 1 ? "" : "s"}</span>
          <span class="lock-meter">${Array.from({ length: State.SOLUTION_UNLOCK_ATTEMPTS }, (_, i) => `<i class="${i < ts.attempts ? "on" : ""}"></i>`).join("")}</span>
        </div>`;
    }

    el.innerHTML = `<div class="hints">${hints}${solution}</div>`;

    el.querySelectorAll("[data-hint]").forEach((b) => {
      b.onclick = () => {
        ts.hintsUsed = Number(b.dataset.hint);
        State.save();
        renderHelp();
        renderMeta();
      };
    });
    const solBtn = document.getElementById("btn-solution");
    if (solBtn) solBtn.onclick = () => {
      ts.solutionViewed = true;
      State.save();
      renderHelp();
      renderMeta();
    };
    const solCode = document.getElementById("solution-code");
    if (solCode) Editor.highlight(solCode, task.solution.trim());
    const useBtn = document.getElementById("btn-use-solution");
    if (useBtn) useBtn.onclick = () => { current.editor.setValue(task.solution); current.editor.clearMarks(); };
  }

  function renderChecks(items) {
    document.getElementById("checks").innerHTML = items.map((c) => `
      <li class="check is-${c.state}">
        <span class="check-icon">${{ idle: "", pass: "✓", fail: "✕" }[c.state]}</span>
        <span class="check-label"><code>${esc(c.label)}</code>${c.got !== undefined && c.state === "fail" ? `<span class="check-got">got <code>${esc(c.got)}</code></span>` : ""}</span>
      </li>`).join("");
  }

  function setBusy(b) {
    current.busy = b;
    document.getElementById("btn-run").disabled = b;
    document.getElementById("btn-submit").disabled = b;
  }

  function banner(kind, html) {
    const el = document.getElementById("status-banner");
    el.hidden = false;
    el.className = `status-banner is-${kind}`;
    el.innerHTML = html;
  }

  function showConsole(result) {
    const el = document.getElementById("console");
    let html = result.stdout ? esc(result.stdout) : "";
    if (result.error) {
      const e = result.error;
      html += `${html ? "\n" : ""}<span class="err">${esc(e.kind)}${e.line ? ` (line ${e.line})` : ""}: ${esc(e.message)}</span>`;
    }
    el.innerHTML = html || `<span class="muted">(nothing was printed)</span>`;
  }

  // While Python is still downloading, say so instead of a bare "Running…".
  function waitingText(runningText) {
    return PY.status === "loading"
      ? "Python is still loading (the first visit downloads about 10 MB). Your code will run as soon as it’s ready…"
      : runningText;
  }

  function handleSpecialResults(result) {
    if (result.loadFailed) {
      banner("error", `<strong>Python couldn’t be loaded.</strong> The first load needs an internet connection, so check it and reload the page.
        <span class="error-detail">Details: ${esc(result.loadError || "unknown error")}</span>`);
      document.getElementById("console").innerHTML = `<span class="err">Python isn’t available, so the code couldn’t run.</span>`;
      return true;
    }
    if (result.timeout) {
      document.getElementById("console").innerHTML = `<span class="err">Stopped: your code ran for more than ${PY.TIMEOUT_MS / 1000} seconds.</span>`;
      banner("error", `<strong>Infinite loop?</strong> Your code didn’t finish. Check that every loop has a way to end.`);
      return true;
    }
    if (result.error) {
      current.editor.markLine(result.error.line);
      const tip = ERROR_TIPS[result.error.kind];
      banner("error", `<strong>${esc(result.error.kind)}${result.error.line ? ` on line ${result.error.line}` : ""}.</strong> ${tip || esc(result.error.message)}`);
      return true;
    }
    return false;
  }

  async function run() {
    if (!current || current.busy) return;
    setBusy(true);
    current.editor.clearMarks();
    document.getElementById("console").innerHTML = `<span class="muted">${waitingText("Running…")}</span>`;
    const result = await PY.run(current.editor.getValue());
    setBusy(false);
    showConsole(result);
    if (!handleSpecialResults(result)) {
      document.getElementById("status-banner").hidden = true;
    }
  }

  async function submit() {
    if (!current || current.busy) return;
    const { task, practice } = current;
    const ts = State.taskState(task.id);
    setBusy(true);
    current.editor.clearMarks();
    renderChecks(task.tests.map((t) => ({ label: t.label, state: "idle" })));
    banner("running", waitingText("Running checks…"));

    const result = await PY.run(current.editor.getValue(), task.tests);
    setBusy(false);
    showConsole(result);
    if (result.loadFailed) { handleSpecialResults(result); return; }

    if (!practice) ts.attempts += 1;

    const passed = result.tests.filter((t) => t.passed).length;
    const allPassed = !result.timeout && !result.error && passed === task.tests.length;

    if (!handleSpecialResults(result)) {
      renderChecks(result.tests.map((t) => ({ label: t.label, state: t.passed ? "pass" : "fail", got: t.got })));
      if (allPassed) {
        banner("success", `<strong>All ${passed} checks passed!</strong>`);
      } else {
        const gotNone = result.tests.some((t) => !t.passed && t.got === "None");
        banner("fail", `<strong>${passed} of ${task.tests.length} checks passed.</strong> ${gotNone
          ? "Some calls returned <code>None</code>. Does every path through your function reach a <code>return</code>?"
          : "Look at what you got compared with what was expected."}`);
      }
    }

    if (!allPassed) {
      State.save();
      const card = document.querySelector(".editor-card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
      if (!practice && ts.attempts === State.SOLUTION_UNLOCK_ATTEMPTS && !ts.solutionViewed) {
        toast("🔓 Solution unlocked. It’s under <strong>Need help?</strong>", "orange");
      }
      renderMeta();
      renderHelp();
      return;
    }

    if (practice) {
      toast("✓ Nice, still got it.", "lime");
      return;
    }

    const summary = State.complete(task);
    renderHud();
    setTimeout(() => showReward(task, summary), 450);
  }

  /* ---------------------------------------------------------------- */
  /* Reward story (full-screen slides, Wrapped-style)                 */
  /* ---------------------------------------------------------------- */
  function confetti() {
    const colors = ["lime", "pink", "violet", "orange", "cyan"];
    const shapes = ["circle", "square", "burst", "pill"];
    return `<div class="confetti">${Array.from({ length: 14 }, (_, i) => {
      const c = colors[i % colors.length];
      const s = shapes[(i * 7) % shapes.length];
      const left = (i * 53) % 100;
      const delay = (i % 7) * 0.12;
      const size = 14 + ((i * 13) % 30);
      return `<i class="bit bit--${s} bg-${c}" style="left:${left}%;--d:${delay}s;--s:${size}px;--r:${(i * 47) % 360}deg"></i>`;
    }).join("")}</div>`;
  }

  function showReward(task, summary) {
    const chapter = State.chapterOf(task);
    const nextId = State.nextTask();
    const next = nextId && TASKS[nextId];
    const nextChapter = next && State.chapterOf(next);
    const slides = [];

    slides.push(`
      <div class="slide bg-${chapter.color}">
        ${confetti()}
        <p class="slide-eyebrow">${esc(chapter.title)} · ${esc(task.title)}</p>
        <h2 class="slide-huge"><span class="countup" data-to="${summary.xpGained}">0</span><small>XP</small></h2>
        <p class="slide-sub">Task complete.</p>
        <div class="slide-stats">
          <div><strong>${summary.attempts}</strong><span>attempt${summary.attempts === 1 ? "" : "s"}</span></div>
          <div><strong>${summary.hintsUsed}</strong><span>hint${summary.hintsUsed === 1 ? "" : "s"} used</span></div>
          <div><strong>${summary.solutionViewed ? "Yes" : "No"}</strong><span>solution viewed</span></div>
        </div>
      </div>`);

    if (summary.newBadges.length === 1) {
      const b = summary.newBadges[0];
      slides.push(`
        <div class="slide bg-ink">
          <p class="slide-eyebrow">New badge unlocked</p>
          <div class="slide-badge">${badgeHtml(b, true, true)}</div>
          <h2 class="slide-big">${esc(b.name)}</h2>
          <p class="slide-sub">${esc(b.desc)}</p>
        </div>`);
    } else if (summary.newBadges.length > 1) {
      slides.push(`
        <div class="slide bg-ink">
          <p class="slide-eyebrow">${summary.newBadges.length} new badges unlocked</p>
          <div class="slide-badges">
            ${summary.newBadges.map((b, k) => `
              <div class="slide-badges-item" style="--k:${k}">
                ${badgeHtml(b, true)}
                <strong>${esc(b.name)}</strong>
                <span>${esc(b.desc)}</span>
              </div>`).join("")}
          </div>
        </div>`);
    }

    if (summary.after.level > summary.before.level) {
      slides.push(`
        <div class="slide bg-levelup">
          ${confetti()}
          <p class="slide-eyebrow">Level up</p>
          <h2 class="slide-huge slide-level">${summary.after.level}</h2>
          <p class="slide-sub">You’re now level ${summary.after.level}. Next level at ${summary.after.next} XP.</p>
        </div>`);
    }

    slides.push(`
      <div class="slide bg-ink slide--final">
        <p class="slide-eyebrow">What’s next</p>
        ${next
          ? `<h2 class="slide-big">Up next:<br><span class="text-${nextChapter.color}">${esc(next.title)}</span></h2>
             <p class="slide-sub">${esc(nextChapter.title)} · ${TASK_TYPES[next.type].label}</p>`
          : `<h2 class="slide-big">You cleared<br><span class="text-lime">everything.</span></h2>
             <p class="slide-sub">That’s all the tasks for now. More chapters are on the way.</p>`}
        <div class="slide-actions">
          ${next ? `<a class="btn btn-primary btn-big" href="#${next.id}" data-close>Next task →</a>` : ""}
          <a class="btn btn-ghost btn-big" href="#map" data-close>Back to map</a>
        </div>
      </div>`);

    $overlay.innerHTML = `
      <div class="story">
        <div class="story-progress">${slides.map(() => `<i><b></b></i>`).join("")}</div>
        <button class="story-close" aria-label="Close" data-close>✕</button>
        ${slides.join("")}
        <p class="story-hint">Click or press → to continue</p>
      </div>`;
    $overlay.hidden = false;
    document.body.classList.add("no-scroll");

    const els = [...$overlay.querySelectorAll(".slide")];
    const bars = [...$overlay.querySelectorAll(".story-progress i")];
    let i = -1;

    function go(n) {
      if (n < 0 || n >= els.length) return;
      i = n;
      els.forEach((el, k) => el.classList.toggle("is-active", k === i));
      bars.forEach((b, k) => b.classList.toggle("is-done", k <= i));
      $overlay.querySelector(".story-hint").style.visibility = i === els.length - 1 ? "hidden" : "visible";
      const cu = els[i].querySelector(".countup");
      if (cu) countUp(cu);
    }

    function close() {
      $overlay.hidden = true;
      $overlay.innerHTML = "";
      document.body.classList.remove("no-scroll");
      document.removeEventListener("keydown", onKey);
    }

    function onKey(e) {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") { e.preventDefault(); go(i + 1); }
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === "Escape") { close(); location.hash = "#map"; }
    }

    $overlay.onclick = (e) => {
      const closer = e.target.closest("[data-close]");
      if (closer) {
        close();
        if (closer.tagName === "BUTTON") { location.hash = "#map"; }
        // links navigate by themselves; force a re-render if hash is unchanged
        if (closer.getAttribute("href") === location.hash) route();
        return;
      }
      if (e.target.closest(".slide-actions")) return;
      const x = e.clientX / window.innerWidth;
      go(x < 0.25 ? i - 1 : i + 1);
    };
    document.addEventListener("keydown", onKey);
    go(0);
  }

  function countUp(el) {
    const to = Number(el.dataset.to);
    const start = performance.now();
    const dur = 900;
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `+${Math.round(to * eased)}`;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------- */
  /* Router                                                            */
  /* ---------------------------------------------------------------- */
  // Routes are plain hashes: "#map" (or nothing) is the home map, "#<task-id>" opens a task.
  function route() {
    const id = location.hash.slice(1);
    current = null;
    if (TASKS[id] && State.isUnlocked(id)) renderTask(TASKS[id]);
    else renderHome();
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", route);
  renderHud();
  route();
})();
