/* =========================================================================
   Player state: XP, levels, badges, per-step progress.
   Stored in localStorage only (no accounts).
   ========================================================================= */

window.State = (() => {
  const STORE_KEY = "pythonlearn.v2";

  // Total XP needed to reach each level (index 0 = level 1).
  const LEVELS = [0, 40, 100, 180, 280, 400, 540, 700, 880, 1080, 1300, 1550, 1830, 2140];

  const HINT_COST = 0.2;        // each hint removes 20% of the task's XP
  const SOLUTION_REWARD = 0.25; // viewing the solution caps the reward at 25%
  const SOLUTION_UNLOCK_ATTEMPTS = 3;
  const QUESTION_XP = 5;        // right on the first try
  const RETRY_XP = 2;           // right after a wrong answer (quick checks only)
  const SKIP_PASS_RATIO = 0.8;  // share of skip-test answers needed to skip a chapter

  const ORDER = CHAPTERS.flatMap((c) => c.steps);

  function fresh() {
    return { xp: 0, badges: [], completed: {}, tasks: {}, skipped: {} };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return fresh();
      return Object.assign(fresh(), JSON.parse(raw));
    } catch {
      return fresh();
    }
  }

  let data = load();

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
  }

  function reset() {
    data = fresh();
    save();
  }

  /* ---- structure --------------------------------------------------- */
  const chapterById = (id) => CHAPTERS.find((c) => c.id === id);
  const chapterOf = (step) => chapterById(step.chapter);

  /** The most XP a step can give. */
  function stepXp(step) {
    if (step.kind === "task") return step.xp;
    if (step.kind === "learn" || step.kind === "quiz") return step.questions.length * QUESTION_XP;
    return 0;
  }

  const chapterXp = (ch) => ch.steps.reduce((sum, id) => sum + stepXp(STEPS[id]), 0);
  const learnSteps = (ch) => ch.steps.map((id) => STEPS[id]).filter((s) => s.kind === "learn");

  /* ---- progress ---------------------------------------------------- */
  function taskState(id) {
    if (!data.tasks[id]) {
      data.tasks[id] = { code: null, attempts: 0, hintsUsed: 0, solutionViewed: false };
    }
    return data.tasks[id];
  }

  const isCompleted = (id) => !!data.completed[id];
  const isSkipped = (ch) => !!data.skipped[ch.id];
  const chapterDone = (ch) => ch.steps.every(isCompleted);
  const chapterCleared = (ch) => chapterDone(ch) || isSkipped(ch);
  const chapterStarted = (ch) => ch.steps.some(isCompleted);

  function chapterOpen(ch) {
    const i = CHAPTERS.indexOf(ch);
    return i <= 0 || chapterCleared(CHAPTERS[i - 1]);
  }

  function isUnlocked(id) {
    const step = STEPS[id];
    if (!step) return false;
    const ch = chapterOf(step);
    if (!chapterOpen(ch)) return false;
    if (isSkipped(ch)) return true;
    const i = ch.steps.indexOf(id);
    return i === 0 || isCompleted(ch.steps[i - 1]);
  }

  /** The step the learner should do next: the first unfinished step of the first chapter they haven't cleared. */
  function nextStep() {
    for (const ch of CHAPTERS) {
      if (!chapterOpen(ch)) return null;
      if (chapterCleared(ch)) continue;
      return ch.steps.find((id) => !isCompleted(id)) || null;
    }
    return null;
  }

  /** The step that follows this one on the path, if it's unlocked. */
  function stepAfter(id) {
    const next = ORDER[ORDER.indexOf(id) + 1];
    return next && isUnlocked(next) ? next : null;
  }

  function levelInfo(xp = data.xp) {
    let level = 1;
    for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i]) level = i + 1;
    const floor = LEVELS[level - 1];
    const ceil = LEVELS[level] ?? floor + 350;
    return { level, xp, floor, next: ceil, progress: Math.min(1, (xp - floor) / (ceil - floor)) };
  }

  /* ---- task rewards ------------------------------------------------ */
  const hintCost = (task) => Math.round(task.xp * HINT_COST);
  const solutionReward = (task) => Math.round(task.xp * SOLUTION_REWARD);

  function rewardFor(task) {
    const ts = taskState(task.id);
    if (ts.solutionViewed) return solutionReward(task);
    return Math.max(0, Math.round(task.xp * (1 - HINT_COST * ts.hintsUsed)));
  }

  const solutionUnlocked = (task) => taskState(task.id).attempts >= SOLUTION_UNLOCK_ATTEMPTS;

  /* ---- badges ------------------------------------------------------ */
  const isTask = (s) => s && s.kind === "task";
  const BADGE_RULES = {
    "first-steps":  () => ORDER.some((id) => isTask(STEPS[id]) && isCompleted(id)),
    "perfect-run":  (ctx) => isTask(ctx.step) && ctx.attempts === 1 && ctx.hintsUsed === 0 && !ctx.solutionViewed,
    "bug-squasher": (ctx) => isTask(ctx.step) && ctx.step.type === "fix",
    "sharp-mind":   (ctx) => ctx.step && ctx.step.kind === "quiz" && ctx.perfect,
    "boss-slayer":  (ctx) => isTask(ctx.step) && !!ctx.step.boss,
    "fast-track":   (ctx) => ctx.skipped === true,
    "clean-sweep":  () => CHAPTERS.some((ch) => chapterDone(ch) &&
      ch.steps.every((id) => {
        const done = data.completed[id];
        return !isTask(STEPS[id]) || (done.hintsUsed === 0 && !done.solutionViewed);
      })),
    "loop-master":  () => chapterDone(chapterById("loops")),
    "graduate":     () => CHAPTERS.every(chapterDone),
  };

  function awardBadges(ctx) {
    const earned = BADGES.filter((b) => !data.badges.includes(b.id) && BADGE_RULES[b.id] && BADGE_RULES[b.id](ctx));
    earned.forEach((b) => data.badges.push(b.id));
    return earned;
  }

  /**
   * Mark a step as done and award XP.
   * For tasks the XP comes from attempts and hints; for other steps pass `xp`.
   * Returns a summary for the reward screens.
   */
  function complete(step, { xp = 0, perfect = false, correct = null } = {}) {
    const ch = chapterOf(step);
    const before = levelInfo();
    const wasDone = chapterDone(ch);
    const ts = isTask(step) ? taskState(step.id) : { attempts: 1, hintsUsed: 0, solutionViewed: false };

    if (isCompleted(step.id)) {
      return { alreadyDone: true, xpGained: 0, before, after: before, newBadges: [], chapterDone: null };
    }

    const xpGained = isTask(step) ? rewardFor(step) : xp;
    data.xp += xpGained;
    data.completed[step.id] = {
      xp: xpGained,
      attempts: ts.attempts,
      hintsUsed: ts.hintsUsed,
      solutionViewed: ts.solutionViewed,
      perfect,
      correct,
      at: Date.now(),
    };

    const newBadges = awardBadges({ step, perfect, attempts: ts.attempts, hintsUsed: ts.hintsUsed, solutionViewed: ts.solutionViewed });
    save();
    return {
      alreadyDone: false,
      xpGained,
      before,
      after: levelInfo(),
      newBadges,
      attempts: ts.attempts,
      hintsUsed: ts.hintsUsed,
      solutionViewed: ts.solutionViewed,
      chapterDone: !wasDone && chapterDone(ch) ? ch : null,
    };
  }

  /** A passed skip test: the chapter counts as cleared, and its steps stay open to do later for XP. */
  function skipChapter(ch, xp) {
    const before = levelInfo();
    data.skipped[ch.id] = true;
    data.xp += xp;
    const newBadges = awardBadges({ skipped: true });
    save();
    return { xpGained: xp, before, after: levelInfo(), newBadges, chapterDone: null };
  }

  /** Numbers for the "chapter complete" slide. */
  function chapterStats(ch) {
    const done = ch.steps.map((id) => ({ step: STEPS[id], info: data.completed[id] })).filter((x) => x.info);
    const tasks = done.filter((x) => isTask(x.step));
    return {
      xp: done.reduce((s, x) => s + x.info.xp, 0),
      maxXp: chapterXp(ch),
      tasks: tasks.length,
      firstTry: tasks.filter((x) => x.info.attempts === 1).length,
      hints: tasks.reduce((s, x) => s + x.info.hintsUsed, 0),
    };
  }

  return {
    ORDER,
    SOLUTION_UNLOCK_ATTEMPTS,
    QUESTION_XP,
    RETRY_XP,
    SKIP_PASS_RATIO,
    get data() { return data; },
    save, reset, taskState,
    chapterOf, chapterById, stepXp, chapterXp, learnSteps,
    isCompleted, isSkipped, chapterDone, chapterCleared, chapterStarted, chapterOpen,
    isUnlocked, nextStep, stepAfter,
    levelInfo, hintCost, solutionReward, rewardFor, solutionUnlocked,
    complete, skipChapter, chapterStats,
  };
})();
