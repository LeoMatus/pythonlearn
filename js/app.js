/* =========================================================================
   App: routing, home map, the step pages (intro, learn, task, cheat sheet,
   quiz, skip test) and the reward "story" screens.
   ========================================================================= */

(() => {
  const $view = document.getElementById("view");
  const $overlay = document.getElementById("overlay");
  const $toasts = document.getElementById("toasts");

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  /* ---------------------------------------------------------------- */
  /* Labels                                                            */
  /* ---------------------------------------------------------------- */
  // How a construct from `introduces` is shown to the learner.
  const TERM_LABELS = {
    print: "print()", len: "len()", str: "str()", range: "range()", ".append": ".append()",
    "#": "# comments", "f-string": "f-strings", "[]": "[ ] lists", "=": "= variables",
  };
  const termLabel = (t) => TERM_LABELS[t] || t;

  function stepLabel(step) {
    if (step.kind === "task") return step.boss ? "Boss task" : TASK_TYPES[step.type].label;
    return { intro: "Intro", learn: "Learn", recap: "Cheat sheet", quiz: "Chapter quiz" }[step.kind];
  }
  function stepIcon(step) {
    if (step.kind === "task") return step.boss ? "★" : step.type === "fix" ? "!" : "›_";
    return { intro: "◆", learn: "Aa", recap: "≡", quiz: "?" }[step.kind];
  }

  /* ---------------------------------------------------------------- */
  /* HUD (top bar), status, toasts                                     */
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
  /* Home                                                              */
  /* ---------------------------------------------------------------- */
  function stepNode(id, i) {
    const s = STEPS[id];
    const info = State.data.completed[id];
    const unlocked = State.isUnlocked(id);
    const state = info ? "done" : unlocked ? "open" : "locked";
    const max = State.stepXp(s);
    const xp = info ? (max ? `+${info.xp} XP` : "") : max ? `${max} XP` : "";
    const icon = info ? "✓" : unlocked ? "→" : "🔒";
    const tag = unlocked ? "a" : "div";
    return `
      <${tag} class="task-node is-${state} kind-${s.kind} ${s.boss ? "is-boss" : ""}" ${unlocked ? `href="#${id}"` : ""}>
        <span class="node-index" aria-hidden="true">${stepIcon(s)}</span>
        <span class="node-main">
          <span class="node-type">${stepLabel(s)}</span>
          <span class="node-title">${esc(s.title)}</span>
        </span>
        <span class="node-xp">${xp}</span>
        <span class="node-icon">${icon}</span>
      </${tag}>`;
  }

  function renderHome() {
    const d = State.data;
    const li = State.levelInfo();
    const total = State.ORDER.length;
    const done = Object.keys(d.completed).length;
    const nextId = State.nextStep();
    const next = nextId && STEPS[nextId];
    const nextChapter = next && State.chapterOf(next);

    const chapters = CHAPTERS.map((ch) => {
      const open = State.chapterOpen(ch);
      const isDone = State.chapterDone(ch);
      const skipped = State.isSkipped(ch);
      const stepsDone = ch.steps.filter(State.isCompleted).length;
      const xpDone = ch.steps.reduce((s, id) => s + (d.completed[id]?.xp || 0), 0);
      const current = nextChapter === ch;
      const pill = isDone ? `<span class="pill pill--solid">Complete</span>`
        : skipped ? `<span class="pill pill--solid">Skipped</span>`
        : !open ? `<span class="pill">🔒 Locked</span>` : "";
      const canSkip = open && !isDone && !skipped;
      return `
        <article class="chapter chapter--${ch.color} ${open ? "" : "is-locked"} ${isDone ? "is-done" : ""}">
          <div class="chapter-num"><span>${ch.number}</span></div>
          <div class="chapter-body">
            <div class="chapter-head">
              <h3>${esc(ch.title)}</h3>
              ${pill}
            </div>
            <p class="chapter-tagline">${esc(ch.tagline)}</p>
            <div class="chapter-progress">
              <span class="chapter-bar"><i style="width:${(stepsDone / ch.steps.length) * 100}%"></i></span>
              <span>${stepsDone}/${ch.steps.length} steps · ${xpDone}/${State.chapterXp(ch)} XP · about ${ch.minutes} min</span>
            </div>
            <details class="chapter-steps" ${current ? "open" : ""}>
              <summary>${current ? "Hide steps" : "Show steps"}</summary>
              <div class="task-list">${ch.steps.map(stepNode).join("")}</div>
            </details>
            ${canSkip ? `<a class="skip-link" href="#${ch.id}-skip">Already know this? Take the skip test →</a>` : ""}
          </div>
        </article>`;
    }).join("");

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
        <p class="eyebrow">Python, one step at a time</p>
        <h1 class="hero-title">Learn Python.<br><span class="hl">Level up.</span></h1>
        <p class="lede">Short lessons, quick checks, and real Python running right in your browser. Earn XP for every win and unlock badges as you go.</p>
        <div class="hero-cta">
          ${next
            ? `<a class="btn btn-primary btn-big" href="#${next.id}">${done ? "Continue" : "Start"}: ${esc(nextChapter.title)} · ${esc(next.title)} <span aria-hidden="true">→</span></a>`
            : `<span class="btn btn-big btn-static">You’ve finished the whole path. More chapters are coming.</span>`}
        </div>
        <div class="stats">
          <div class="stat stat--violet"><span class="stat-num">${li.level}</span><span class="stat-label">Level</span></div>
          <div class="stat stat--pink"><span class="stat-num">${li.xp}</span><span class="stat-label">Total XP</span></div>
          <div class="stat stat--lime"><span class="stat-num">${done}<small>/${total}</small></span><span class="stat-label">Steps done</span></div>
          <div class="stat stat--orange"><span class="stat-num">${d.badges.length}<small>/${BADGES.length}</small></span><span class="stat-label">Badges</span></div>
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">The path</h2>
        <div class="chapters">${chapters}</div>
      </section>

      <section class="section">
        <h2 class="section-title">Badges</h2>
        <div class="badges">${badges}</div>
      </section>

      <footer class="footer">
        <span>Progress is saved in this browser.</span>
        <button class="link-btn" id="reset-progress">Reset progress</button>
      </footer>`;

    $view.querySelectorAll(".chapter-steps").forEach((det) => {
      det.addEventListener("toggle", () => { det.querySelector("summary").textContent = det.open ? "Hide steps" : "Show steps"; });
    });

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

  /* ---------------------------------------------------------------- */
  /* Shared step page parts                                            */
  /* ---------------------------------------------------------------- */
  function stepHeader(step) {
    const ch = State.chapterOf(step);
    const idx = ch.steps.indexOf(step.id) + 1;
    const track = ch.steps.map((id) => {
      const s = STEPS[id];
      const cls = [
        id === step.id ? "is-current" : "",
        State.isCompleted(id) ? "is-done" : "",
        s.boss ? "is-boss" : "",
      ].join(" ");
      const title = `${stepLabel(s)}: ${s.title}`;
      return State.isUnlocked(id)
        ? `<a class="track-seg ${cls}" href="#${id}" title="${esc(title)}" aria-label="${esc(title)}"></a>`
        : `<span class="track-seg is-locked ${cls}" title="${esc(title)} (locked)"></span>`;
    }).join("");
    return `
      <div class="step-head">
        <a href="#map" class="back">← Back to map</a>
        <div class="step-track" aria-label="Chapter progress">${track}</div>
        <p class="crumbs"><span class="crumb-num">${ch.number}</span> ${esc(ch.title)} · Step ${idx} of ${ch.steps.length} · ${stepLabel(step)}</p>
      </div>`;
  }

  /** "Continue" link to the step after this one (or back to the map). */
  function nextLink(step, text) {
    const nextId = State.stepAfter(step.id);
    if (!nextId) return `<a class="btn btn-primary btn-big" href="#map">Back to map →</a>`;
    const n = STEPS[nextId];
    return `<a class="btn btn-primary btn-big" href="#${nextId}">${text || `Next: ${esc(n.title)}`} <span aria-hidden="true">→</span></a>`;
  }

  /** Mark a step without XP (intro, cheat sheet) as done, then move on. */
  function completeAndGo(step) {
    if (!State.isCompleted(step.id)) {
      const summary = State.complete(step, { xp: 0 });
      if (summary.newBadges.length || summary.chapterDone) { showReward(step, summary); return; }
    }
    const nextId = State.stepAfter(step.id);
    location.hash = nextId ? `#${nextId}` : "#map";
  }

  /* Run a snippet and show its output (used by "Try it" on learn cards). */
  async function runSnippet(code, consoleEl) {
    consoleEl.innerHTML = `<span class="muted">${waitingText("Running…")}</span>`;
    const result = await PY.run(code);
    if (result.loadFailed) {
      consoleEl.innerHTML = `<span class="err">Python couldn’t be loaded. Check your connection and reload the page.</span>`;
      return;
    }
    if (result.timeout) {
      consoleEl.innerHTML = `<span class="err">Stopped: the code ran for more than ${PY.TIMEOUT_MS / 1000} seconds. Infinite loop?</span>`;
      return;
    }
    renderConsole(consoleEl, result);
  }

  function renderConsole(el, result) {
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

  /* ---------------------------------------------------------------- */
  /* Questions                                                         */
  /* ---------------------------------------------------------------- */
  const optionBody = (o) => (o.out !== undefined ? `<pre class="opt-out">${esc(o.out)}</pre>` : `<span class="opt-text">${o.t}</span>`);

  /**
   * Show one multiple-choice question.
   * mode "retry": wrong answers explain why and can be retried (quick checks).
   * mode "once": the first answer counts and the right one is revealed (quizzes).
   * onDone receives { firstTry, correct }.
   */
  function mountQuestion(el, q, { mode, label, onDone }) {
    const opts = shuffle(q.options);
    el.innerHTML = `
      <div class="question">
        ${label ? `<p class="q-label">${label}</p>` : ""}
        <div class="q-text">${q.q}</div>
        ${q.code ? `<pre class="code-sample q-code"></pre>` : ""}
        <div class="options">
          ${opts.map((o, k) => `
            <button class="option" data-k="${k}">
              <span class="opt-key">${"ABCD"[k]}</span>
              <span class="opt-body">${optionBody(o)}</span>
            </button>`).join("")}
        </div>
        <div class="q-feedback" aria-live="polite" hidden></div>
      </div>`;
    if (q.code) Editor.highlight(el.querySelector(".q-code"), q.code);

    const buttons = [...el.querySelectorAll(".option")];
    const feedback = el.querySelector(".q-feedback");
    let wrong = 0;
    let finished = false;

    const say = (kind, html) => {
      feedback.hidden = false;
      feedback.className = `q-feedback is-${kind}`;
      feedback.innerHTML = html;
    };

    buttons.forEach((btn) => {
      btn.onclick = () => {
        if (finished || btn.disabled) return;
        const o = opts[Number(btn.dataset.k)];
        if (o.ok) {
          finished = true;
          btn.classList.add("is-right");
          buttons.forEach((b) => { b.disabled = true; });
          say("right", `<strong>${wrong ? "That’s it." : "Correct!"}</strong> ${o.why}`);
          onDone({ firstTry: wrong === 0, correct: true });
          return;
        }
        wrong++;
        btn.classList.add("is-wrong");
        btn.disabled = true;
        if (mode === "retry") {
          say("wrong", `<strong>Not quite.</strong> ${o.why} <span class="q-retry">Try another answer.</span>`);
          return;
        }
        finished = true;
        const right = opts.find((p) => p.ok);
        buttons.forEach((b) => {
          b.disabled = true;
          if (opts[Number(b.dataset.k)] === right) b.classList.add("is-answer");
        });
        say("wrong", `<strong>Not quite.</strong> ${o.why}<span class="q-answer"><strong>The answer:</strong> ${right.why}</span>`);
        onDone({ firstTry: false, correct: false });
      };
    });
  }

  /**
   * One-question-at-a-time quiz runner (chapter quizzes and skip tests).
   * Calls onFinish(correctCount) after the last question.
   */
  function runQuiz(host, questions, { color, onFinish }) {
    let i = 0;
    let correct = 0;
    const show = () => {
      const q = questions[i];
      host.innerHTML = `
        <div class="quiz">
          <div class="quiz-top">
            <span class="quiz-count">Question ${i + 1} of ${questions.length}</span>
            <span class="quiz-bar"><i style="width:${(i / questions.length) * 100}%"></i></span>
            <span class="quiz-score">${correct} right</span>
          </div>
          <div class="card quiz-card" id="quiz-q"></div>
          <div class="quiz-next" id="quiz-next"></div>
        </div>`;
      mountQuestion(host.querySelector("#quiz-q"), q, {
        mode: "once",
        onDone: ({ correct: ok }) => {
          if (ok) correct++;
          host.querySelector(".quiz-score").textContent = `${correct} right`;
          const last = i === questions.length - 1;
          const nextEl = host.querySelector("#quiz-next");
          nextEl.innerHTML = `<button class="btn btn-primary" id="btn-next-q">${last ? "See results" : "Next question"} →</button>`;
          const btn = nextEl.querySelector("button");
          btn.focus({ preventScroll: true });
          btn.onclick = () => {
            if (last) { onFinish(correct); return; }
            i++;
            show();
            window.scrollTo({ top: 0 });
          };
        },
      });
    };
    show();
  }

  /* ---------------------------------------------------------------- */
  /* Intro                                                             */
  /* ---------------------------------------------------------------- */
  function renderIntro(step) {
    const ch = State.chapterOf(step);
    const steps = ch.steps.map((id) => STEPS[id]);
    const count = (fn) => steps.filter(fn).length;
    const learnCount = count((s) => s.kind === "learn");
    const taskCount = count((s) => s.kind === "task" && !s.boss);
    const canSkip = !State.chapterDone(ch) && !State.isSkipped(ch);

    $view.innerHTML = `
      <div class="lesson accent-${ch.color}">
        ${stepHeader(step)}
        <section class="intro-hero bg-${ch.color}">
          <p class="intro-num">Chapter ${ch.number}</p>
          <h1 class="intro-title">${esc(ch.title)}</h1>
          <p class="intro-tagline">${esc(ch.tagline)}</p>
        </section>

        <section class="card">
          <p class="eyebrow">Why it matters</p>
          <div class="prose prose-lg">${ch.why}</div>
        </section>

        <section class="card">
          <p class="eyebrow">By the end you can</p>
          <ul class="outcomes">${ch.outcomes.map((o) => `<li>${o}</li>`).join("")}</ul>
        </section>

        <section class="card">
          <p class="eyebrow">How this chapter works</p>
          <div class="flow-row">
            <div class="flow-item"><strong>${learnCount}</strong><span>learn cards, each with a quick check</span></div>
            <div class="flow-item"><strong>${taskCount}</strong><span>coding tasks, right after the idea they use</span></div>
            <div class="flow-item"><strong>1</strong><span>cheat sheet and chapter quiz</span></div>
            <div class="flow-item is-boss"><strong>★</strong><span>boss task that puts it all together</span></div>
          </div>
          <p class="muted-note">About ${ch.minutes} minutes · up to ${State.chapterXp(ch)} XP</p>
        </section>

        <div class="lesson-actions">
          <button class="btn btn-primary btn-big" id="btn-start">${State.isCompleted(step.id) ? "Continue" : "Start the chapter"} <span aria-hidden="true">→</span></button>
        </div>

        ${canSkip ? `
          <section class="card skip-card">
            <div>
              <p class="eyebrow">Already know this?</p>
              <p>Take the skip test: ${plural(ch.skipTest.length, "question")}. Get ${Math.ceil(ch.skipTest.length * State.SKIP_PASS_RATIO)} right and the next chapter unlocks straight away. You can still come back here for the XP.</p>
            </div>
            <a class="btn btn-ghost" href="#${ch.id}-skip">Take the skip test</a>
          </section>` : ""}
      </div>`;

    document.getElementById("btn-start").onclick = () => completeAndGo(step);
  }

  /* ---------------------------------------------------------------- */
  /* Learn card                                                        */
  /* ---------------------------------------------------------------- */
  function renderLearn(step) {
    const ch = State.chapterOf(step);
    const done = State.isCompleted(step.id);
    const terms = (step.introduces || []).map((t) => `<span class="new-chip">${esc(termLabel(t))}</span>`).join("");

    $view.innerHTML = `
      <div class="lesson accent-${ch.color}">
        ${stepHeader(step)}
        <p class="eyebrow eyebrow-accent">New concept</p>
        <h1 class="lesson-title">${esc(step.title)}</h1>
        ${terms ? `<div class="new-chips"><span class="new-label">New:</span>${terms}</div>` : ""}
        ${done ? `<div class="practice-banner">✓ Done, +${State.data.completed[step.id].xp} XP earned. Answer again any time to practise.</div>` : ""}

        <section class="card">
          <div class="prose prose-lg">${step.body}</div>
        </section>

        <section class="card try-card">
          <div class="try-head">
            <div>
              <p class="eyebrow">Try it</p>
              <p class="try-sub">This is real Python. Change something and run it again.</p>
            </div>
            <button class="link-btn" id="try-reset">Reset</button>
          </div>
          <div class="mini-editor" id="try-editor"></div>
          <div class="try-actions">
            <button class="btn btn-ghost btn-small" id="try-run">▶ Run <kbd>Ctrl+Enter</kbd></button>
          </div>
          <pre class="console" id="try-console"><span class="muted">Click Run to see the output.</span></pre>
        </section>

        <section class="card check-card">
          <p class="eyebrow eyebrow-accent">Quick check</p>
          <div id="questions" class="questions"></div>
        </section>

        <div class="lesson-actions" id="lesson-footer"></div>
      </div>`;

    const consoleEl = document.getElementById("try-console");
    const editor = Editor.create(document.getElementById("try-editor"), {
      value: step.example,
      onChange: () => {},
      onRun: () => runSnippet(editor.getValue(), consoleEl),
      onSubmit: () => {},
    });
    document.getElementById("try-run").onclick = () => runSnippet(editor.getValue(), consoleEl);
    document.getElementById("try-reset").onclick = () => editor.setValue(step.example);
    setTimeout(() => editor.refresh(), 0);

    const footer = document.getElementById("lesson-footer");
    const showFooter = (xpText) => {
      footer.innerHTML = `${xpText ? `<span class="xp-pop">${xpText}</span>` : ""}${nextLink(step)}`;
    };
    if (done) showFooter("");
    else footer.innerHTML = `<p class="muted-note">Answer the question${step.questions.length === 1 ? "" : "s"} above to continue.</p>`;

    const host = document.getElementById("questions");
    let xp = 0;
    let remaining = step.questions.length;
    let allFirstTry = true;
    step.questions.forEach((q, n) => {
      const el = document.createElement("div");
      host.appendChild(el);
      mountQuestion(el, q, {
        mode: "retry",
        label: step.questions.length > 1 ? `Question ${n + 1} of ${step.questions.length}` : "",
        onDone: ({ firstTry }) => {
          xp += firstTry ? State.QUESTION_XP : State.RETRY_XP;
          allFirstTry = allFirstTry && firstTry;
          remaining--;
          if (remaining > 0 || done) {
            if (remaining === 0) showFooter("");
            return;
          }
          footer.innerHTML = `
            <button class="btn btn-primary btn-big" id="btn-complete">Complete concept <span class="btn-xp">+${xp} XP</span> <span aria-hidden="true">→</span></button>
            <span class="muted-note">${allFirstTry ? "All right on the first try!" : "Take your time to read the explanations."}</span>`;
          footer.scrollIntoView({ block: "nearest", behavior: "smooth" });
          document.getElementById("btn-complete").onclick = () => {
            const summary = State.complete(step, { xp, perfect: allFirstTry });
            renderHud();
            if (summary.newBadges.length || summary.after.level > summary.before.level) {
              showReward(step, summary, { sub: "Concept learned." });
              return;
            }
            toast(`+${summary.xpGained} XP · Concept learned.`, ch.color);
            const nextId = State.stepAfter(step.id);
            location.hash = nextId ? `#${nextId}` : "#map";
          };
        },
      });
    });
  }

  /* ---------------------------------------------------------------- */
  /* Cheat sheet                                                       */
  /* ---------------------------------------------------------------- */
  function renderRecap(step) {
    const ch = State.chapterOf(step);
    const cards = State.learnSteps(ch).map((s, i) => `
      <article class="card recap-card">
        <p class="eyebrow">${i + 1}. <a href="#${s.id}">${esc(s.title)}</a></p>
        <div class="prose">${s.summary}</div>
        <pre class="code-sample" data-example="${s.id}"></pre>
      </article>`).join("");

    $view.innerHTML = `
      <div class="lesson lesson--wide accent-${ch.color}">
        ${stepHeader(step)}
        <p class="eyebrow eyebrow-accent">Chapter ${ch.number} recap</p>
        <h1 class="lesson-title">Cheat sheet: ${esc(ch.title)}</h1>
        <p class="lesson-lede">Everything from this chapter on one page. Read it through before the quiz, and come back to it whenever you need to.</p>
        <div class="recap-grid">${cards}</div>
        <div class="lesson-actions">
          <button class="btn btn-primary btn-big" id="btn-recap-done">${State.isCompleted(step.id) ? "Continue" : "Got it, on to the quiz"} <span aria-hidden="true">→</span></button>
        </div>
      </div>`;

    $view.querySelectorAll("[data-example]").forEach((el) => Editor.highlight(el, STEPS[el.dataset.example].example));
    document.getElementById("btn-recap-done").onclick = () => completeAndGo(step);
  }

  /* ---------------------------------------------------------------- */
  /* Chapter quiz                                                      */
  /* ---------------------------------------------------------------- */
  function renderQuiz(step) {
    const ch = State.chapterOf(step);
    const done = State.isCompleted(step.id);
    const recapId = `${ch.id}-recap`;

    $view.innerHTML = `
      <div class="lesson accent-${ch.color}">
        ${stepHeader(step)}
        <p class="eyebrow eyebrow-accent">Chapter ${ch.number}</p>
        <h1 class="lesson-title">Chapter quiz</h1>
        <p class="lesson-lede">${plural(step.questions.length, "question")} mixing everything from ${esc(ch.title)}. One answer each, ${State.QUESTION_XP} XP per right answer. Each answer is explained, right or wrong.
          ${State.isUnlocked(recapId) ? `Need a refresher first? <a href="#${recapId}">Open the cheat sheet</a>.` : ""}</p>
        ${done ? `<div class="practice-banner">✓ Done: ${State.data.completed[step.id].correct ?? "?"}/${step.questions.length} right, +${State.data.completed[step.id].xp} XP. You can take it again for practice.</div>` : ""}
        <div id="quiz-host"></div>
      </div>`;

    runQuiz(document.getElementById("quiz-host"), step.questions, {
      color: ch.color,
      onFinish: (correct) => {
        const n = step.questions.length;
        if (done) {
          showQuizResult(step, correct, n, null);
          return;
        }
        const summary = State.complete(step, { xp: correct * State.QUESTION_XP, perfect: correct === n, correct });
        renderHud();
        showQuizResult(step, correct, n, summary);
        document.getElementById("btn-claim").onclick = () => showReward(step, summary, {
          sub: correct === n ? "A perfect score!" : "Quiz complete.",
          stats: [[`${correct}/${n}`, "right answers"]],
        });
      },
    });
  }

  function showQuizResult(step, correct, n, summary) {
    document.getElementById("quiz-host").innerHTML = `
      <section class="card result-card">
        <p class="eyebrow">Your score</p>
        <p class="result-score">${correct}<small>/${n}</small></p>
        <p>${correct === n ? "Every answer right. You’ve got this chapter down."
          : correct >= n - 1 ? "Nearly perfect. Read the explanation for the one you missed."
          : "Good effort. The cheat sheet covers anything that felt shaky."}</p>
        <div class="lesson-actions">${summary
          ? `<button class="btn btn-primary btn-big" id="btn-claim">Collect <span class="btn-xp">+${summary.xpGained} XP</span> <span aria-hidden="true">→</span></button>`
          : nextLink(step)}</div>
      </section>`;
  }

  /* ---------------------------------------------------------------- */
  /* Skip test                                                         */
  /* ---------------------------------------------------------------- */
  function renderSkip(ch) {
    const n = ch.skipTest.length;
    const need = Math.ceil(n * State.SKIP_PASS_RATIO);
    $view.innerHTML = `
      <div class="lesson accent-${ch.color}">
        <div class="step-head">
          <a href="#map" class="back">← Back to map</a>
          <p class="crumbs"><span class="crumb-num">${ch.number}</span> ${esc(ch.title)} · Skip test</p>
        </div>
        <p class="eyebrow eyebrow-accent">Skip test</p>
        <h1 class="lesson-title">Already know ${esc(ch.title.toLowerCase())}?</h1>
        <p class="lesson-lede">${plural(n, "question")} covering the whole chapter. Get at least ${need} right and the next chapter unlocks straight away.
          The steps of this chapter stay open, so you can still do them later for XP.</p>
        <div id="quiz-host">
          <div class="lesson-actions">
            <button class="btn btn-primary btn-big" id="btn-skip-start">Start the skip test →</button>
            <a class="btn btn-ghost btn-big" href="#${ch.id}-intro">No thanks, do the chapter</a>
          </div>
        </div>
      </div>`;

    document.getElementById("btn-skip-start").onclick = () => {
      runQuiz(document.getElementById("quiz-host"), ch.skipTest, {
        color: ch.color,
        onFinish: (correct) => {
          const passed = correct >= need;
          const nextCh = CHAPTERS[CHAPTERS.indexOf(ch) + 1];
          let summary = null;
          if (passed) {
            summary = State.skipChapter(ch, correct * State.QUESTION_XP);
            renderHud();
          }
          document.getElementById("quiz-host").innerHTML = `
            <section class="card result-card">
              <p class="eyebrow">${passed ? "Passed" : "Not this time"}</p>
              <p class="result-score">${correct}<small>/${n}</small></p>
              <p>${passed
                ? `Nicely done. ${esc(ch.title)} is marked as skipped${nextCh ? ` and ${esc(nextCh.title)} is unlocked` : ""}.`
                : `You needed ${need}. No problem: the chapter will fill the gaps, and it goes quickly when parts of it are familiar.`}</p>
              <div class="lesson-actions">
                ${passed
                  ? `<button class="btn btn-primary btn-big" id="btn-claim">Collect <span class="btn-xp">+${summary.xpGained} XP</span> <span aria-hidden="true">→</span></button>`
                  : `<a class="btn btn-primary btn-big" href="#${ch.steps[0]}">Start the chapter →</a>`}
                <a class="btn btn-ghost btn-big" href="#map">Back to map</a>
              </div>
            </section>`;
          if (passed) {
            document.getElementById("btn-claim").onclick = () => showReward(STEPS[ch.steps[0]], summary, {
              eyebrow: `${ch.title} · Skip test`,
              sub: nextCh ? `Chapter skipped. ${nextCh.title} is unlocked.` : "Chapter skipped.",
              stats: [[`${correct}/${n}`, "right answers"]],
            });
          }
        },
      });
    };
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

  let current = null; // { task, editor, busy, practice }

  /** The learn card a task builds on: the closest one before it in the chapter. */
  function refresherFor(task) {
    const ch = State.chapterOf(task);
    const before = ch.steps.slice(0, ch.steps.indexOf(task.id)).map((id) => STEPS[id]);
    return before.reverse().find((s) => s.kind === "learn");
  }

  function renderTask(task) {
    const ch = State.chapterOf(task);
    const ts = State.taskState(task.id);
    const practice = State.isCompleted(task.id);
    const learn = task.boss ? null : refresherFor(task);
    const recapId = `${ch.id}-recap`;

    $view.innerHTML = `
      <div class="task-page accent-${ch.color}">
        ${stepHeader(task)}
        <h1 class="task-title">${task.boss ? `<span class="boss-tag">Boss</span>` : ""}${esc(task.title)}</h1>
        <div class="chips">
          <span class="chip chip--type">${TASK_TYPES[task.type].label}</span>
          <span class="chip chip--reward" id="chip-reward"></span>
          <span class="chip" id="chip-attempts"></span>
        </div>
        ${practice ? `<div class="practice-banner">✓ Completed, +${State.data.completed[task.id].xp} XP earned. You’re in practice mode now: hints and the solution are free.</div>` : ""}

        <div class="task-grid">
          <aside class="brief">
            <section class="card card--mission">
              <p class="eyebrow">Your mission</p>
              <div class="prose">${task.mission}</div>
            </section>

            <section class="card card--tip">
              <span class="tip-tag">Pro tip</span>
              <div class="prose">${task.tip}</div>
            </section>

            ${learn ? `
              <section class="card card--refresh">
                <p class="eyebrow">Quick refresher · <a href="#${learn.id}">${esc(learn.title)}</a></p>
                <div class="prose">${learn.summary}</div>
              </section>` : `
              <section class="card card--refresh">
                <p class="eyebrow">Boss task</p>
                <div class="prose"><p>This one uses everything from the chapter. Everything you need is on the <a href="#${recapId}">cheat sheet</a>.</p></div>
              </section>`}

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
          <span class="cost">reward drops to ${State.solutionReward(task)} XP</span>
        </button>`;
    } else {
      const left = State.SOLUTION_UNLOCK_ATTEMPTS - ts.attempts;
      solution = `
        <div class="hint-btn is-locked">
          <span>🔒 Solution</span>
          <span class="cost">unlocks after ${plural(left, "more failed attempt")}</span>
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
    renderConsole(document.getElementById("console"), result);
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
    renderConsole(document.getElementById("console"), result);
    if (result.loadFailed) { handleSpecialResults(result); return; }

    if (!practice) ts.attempts += 1;

    const passed = result.tests.filter((t) => t.passed).length;
    const allPassed = !result.timeout && !result.error && passed === task.tests.length;

    if (!handleSpecialResults(result)) {
      renderChecks(result.tests.map((t) => ({ label: t.label, state: t.passed ? "pass" : "fail", got: t.got })));
      if (allPassed) {
        banner("success", `<strong>All ${passed} checks passed!</strong>`);
        if (current.reward) addClaimButton();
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

    // Save the completion right away, so leaving the page never loses it.
    // The reward story waits until the learner clicks "Complete task".
    const summary = State.complete(task);
    renderHud();
    current.reward = {
      summary,
      opts: {
        sub: task.boss ? "Boss defeated." : "Task complete.",
        stats: [
          [summary.attempts, summary.attempts === 1 ? "attempt" : "attempts"],
          [summary.hintsUsed, summary.hintsUsed === 1 ? "hint used" : "hints used"],
          [summary.solutionViewed ? "Yes" : "No", "solution viewed"],
        ],
      },
    };
    current.practice = true; // a later Submit shouldn't count as a new attempt
    document.getElementById("chip-attempts").textContent = `Attempts: ${ts.attempts}`;
    document.getElementById("chip-reward").innerHTML = `Earned <strong>${summary.xpGained} XP</strong>`;
    addClaimButton();
  }

  function addClaimButton() {
    const { task, reward } = current;
    const el = document.getElementById("status-banner");
    el.insertAdjacentHTML("beforeend", `
      <button class="btn btn-ink" id="btn-claim">${task.boss ? "Claim your victory" : "Complete task"} <span class="btn-xp">+${reward.summary.xpGained} XP</span> <span aria-hidden="true">→</span></button>`);
    el.classList.add("has-action");
    document.getElementById("btn-claim").onclick = () => showReward(task, reward.summary, reward.opts);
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

  /**
   * Full-screen reward slides: XP, new badges, level up, chapter complete, what's next.
   * opts: { eyebrow, sub, stats: [[value, label], ...] }
   */
  let closeStory = null; // closes the open reward story, if any

  function showReward(step, summary, opts = {}) {
    if (closeStory) closeStory();
    const ch = State.chapterOf(step);
    const nextId = State.nextStep();
    const next = nextId && STEPS[nextId];
    const nextChapter = next && State.chapterOf(next);
    const slides = [];

    if (summary.xpGained > 0) {
      slides.push(`
        <div class="slide bg-${ch.color}">
          ${confetti()}
          <p class="slide-eyebrow">${esc(opts.eyebrow || `${ch.title} · ${step.title}`)}</p>
          <h2 class="slide-huge"><span class="countup" data-to="${summary.xpGained}">0</span><small>XP</small></h2>
          <p class="slide-sub">${esc(opts.sub || "Step complete.")}</p>
          ${opts.stats ? `<div class="slide-stats">${opts.stats.map(([v, l]) => `<div><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join("")}</div>` : ""}
        </div>`);
    }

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

    if (summary.chapterDone) {
      const c = summary.chapterDone;
      const st = State.chapterStats(c);
      slides.push(`
        <div class="slide bg-${c.color}">
          ${confetti()}
          <p class="slide-eyebrow">Chapter ${c.number} complete</p>
          <h2 class="slide-big">${esc(c.title)},<br>done.</h2>
          <p class="slide-sub">Your chapter in numbers:</p>
          <div class="slide-stats">
            <div><strong>${st.xp}</strong><span>of ${st.maxXp} XP earned</span></div>
            <div><strong>${st.firstTry}/${st.tasks}</strong><span>tasks solved on the first try</span></div>
            <div><strong>${st.hints}</strong><span>${st.hints === 1 ? "hint" : "hints"} used</span></div>
          </div>
        </div>`);
    }

    slides.push(`
      <div class="slide bg-ink slide--final">
        <p class="slide-eyebrow">What’s next</p>
        ${next
          ? `<h2 class="slide-big">Up next:<br><span class="text-${nextChapter.color}">${esc(next.title)}</span></h2>
             <p class="slide-sub">${esc(nextChapter.title)} · ${stepLabel(next)}</p>`
          : `<h2 class="slide-big">You cleared<br><span class="text-lime">everything.</span></h2>
             <p class="slide-sub">That’s the whole path for now. More chapters are on the way.</p>`}
        <div class="slide-actions">
          ${next ? `<a class="btn btn-primary btn-big" href="#${next.id}" data-close>Keep going →</a>` : ""}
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
      closeStory = null;
    }
    closeStory = close;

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
        // links navigate by themselves; force a re-render if the hash is unchanged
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
  // Routes are plain hashes: "#map" (or nothing) is the home map, "#<step-id>" opens a step,
  // "#<chapter-id>-skip" opens a chapter's skip test.
  const RENDER = { intro: renderIntro, learn: renderLearn, task: renderTask, recap: renderRecap, quiz: renderQuiz };

  function route() {
    const id = location.hash.slice(1);
    current = null;
    if (closeStory) closeStory();
    const step = STEPS[id];
    const skipCh = id.endsWith("-skip") && State.chapterById(id.slice(0, -5));
    if (step && State.isUnlocked(id)) RENDER[step.kind](step);
    else if (skipCh && State.chapterOpen(skipCh) && !State.chapterCleared(skipCh)) renderSkip(skipCh);
    else renderHome();
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", route);
  renderHud();
  route();
})();
