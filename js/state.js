/* =========================================================================
   Player state: XP, levels, badges, per-task progress.
   Stored in localStorage only (no accounts).
   ========================================================================= */

window.State = (() => {
  const STORE_KEY = "pythonlearn.v1";

  // Total XP needed to reach each level (index 0 = level 1).
  const LEVELS = [0, 40, 100, 180, 280, 400, 550, 720, 920, 1150];

  const HINT_COST = 0.2;        // each hint removes 20% of the task's XP
  const SOLUTION_REWARD = 0.25; // viewing the solution caps the reward at 25%
  const SOLUTION_UNLOCK_ATTEMPTS = 3;

  const ORDER = CHAPTERS.flatMap((c) => c.tasks);

  function fresh() {
    return { xp: 0, badges: [], completed: {}, tasks: {} };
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

  function taskState(id) {
    if (!data.tasks[id]) {
      data.tasks[id] = { code: null, attempts: 0, hintsUsed: 0, solutionViewed: false };
    }
    return data.tasks[id];
  }

  function isCompleted(id) { return !!data.completed[id]; }

  function isUnlocked(id) {
    const i = ORDER.indexOf(id);
    if (i <= 0) return true;
    return isCompleted(ORDER[i - 1]);
  }

  function nextTask() {
    return ORDER.find((id) => !isCompleted(id)) || null;
  }

  function levelInfo(xp = data.xp) {
    let level = 1;
    for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i]) level = i + 1;
    const floor = LEVELS[level - 1];
    const ceil = LEVELS[level] ?? floor + 300;
    return {
      level,
      xp,
      floor,
      next: ceil,
      intoLevel: xp - floor,
      levelSize: ceil - floor,
      progress: Math.min(1, (xp - floor) / (ceil - floor)),
    };
  }

  function hintCost(task) { return Math.round(task.xp * HINT_COST); }

  function rewardFor(task) {
    const ts = taskState(task.id);
    if (ts.solutionViewed) return Math.round(task.xp * SOLUTION_REWARD);
    return Math.max(0, Math.round(task.xp * (1 - HINT_COST * ts.hintsUsed)));
  }

  function solutionUnlocked(task) {
    return taskState(task.id).attempts >= SOLUTION_UNLOCK_ATTEMPTS;
  }

  function chapterOf(task) { return CHAPTERS.find((c) => c.id === task.chapter); }

  /* ---- badges ---------------------------------------------------- */
  const BADGE_RULES = {
    "first-steps":  () => Object.keys(data.completed).length >= 1,
    "perfect-run":  (ctx) => ctx.attempts === 1 && ctx.hintsUsed === 0 && !ctx.solutionViewed,
    "bug-squasher": (ctx) => ctx.task.type === "fix",
    "loop-master":  () => CHAPTERS.find((c) => c.id === "loops").tasks.every(isCompleted),
    "clean-sweep":  () => CHAPTERS.some((c) =>
      c.tasks.every((id) => {
        const done = data.completed[id];
        return done && done.hintsUsed === 0 && !done.solutionViewed;
      })),
  };

  /** Called when every check passes. Returns a summary for the reward screen. */
  function complete(task) {
    const ts = taskState(task.id);
    const before = levelInfo();

    if (isCompleted(task.id)) {
      return { alreadyDone: true, xpGained: 0, before, after: before, newBadges: [], attempts: ts.attempts, hintsUsed: ts.hintsUsed };
    }

    const xpGained = rewardFor(task);
    data.xp += xpGained;
    data.completed[task.id] = {
      xp: xpGained,
      attempts: ts.attempts,
      hintsUsed: ts.hintsUsed,
      solutionViewed: ts.solutionViewed,
      at: Date.now(),
    };

    const ctx = { task, attempts: ts.attempts, hintsUsed: ts.hintsUsed, solutionViewed: ts.solutionViewed };
    const newBadges = BADGES.filter((b) => !data.badges.includes(b.id) && BADGE_RULES[b.id] && BADGE_RULES[b.id](ctx));
    newBadges.forEach((b) => data.badges.push(b.id));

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
    };
  }

  return {
    ORDER,
    SOLUTION_UNLOCK_ATTEMPTS,
    get data() { return data; },
    save, reset, taskState, isCompleted, isUnlocked, nextTask,
    levelInfo, hintCost, rewardFor, solutionUnlocked, chapterOf, complete,
  };
})();
