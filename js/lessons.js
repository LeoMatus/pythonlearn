/* =========================================================================
   Lesson content.
   Everything a learner sees in a task lives here, so adding a task means
   adding an entry to TASKS and listing its id in a chapter.
   ========================================================================= */

window.TASK_TYPES = {
  write: { label: "Write code", short: "Write" },
  fix:   { label: "Fix the bug", short: "Fix" },
  predict: { label: "Predict the output", short: "Predict" },
  quiz:  { label: "Quiz", short: "Quiz" },
};

window.CHAPTERS = [
  {
    id: "conditions",
    number: "01",
    title: "Conditions",
    tagline: "Teach your code to make decisions.",
    color: "lime",
    tasks: ["conditions-ticket"],
  },
  {
    id: "loops",
    number: "02",
    title: "Loops",
    tagline: "Do it again. And again. Automatically.",
    color: "pink",
    tasks: ["loops-cart"],
  },
];

window.COMING_SOON = [
  { number: "03", title: "Lists", color: "violet" },
  { number: "04", title: "Functions", color: "orange" },
  { number: "05", title: "Dictionaries", color: "cyan" },
];

window.TASKS = {
  /* ---------------------------------------------------------------- */
  "conditions-ticket": {
    id: "conditions-ticket",
    chapter: "conditions",
    type: "write",
    title: "Ticket booth",
    xp: 30,
    concept: {
      title: "if / elif / else",
      body: `
        <p>Programs make decisions all the time: <em>is the user logged in? is the cart empty? is the password long enough?</em>
        In Python you write those decisions with <code>if</code>, <code>elif</code> (“else if”) and <code>else</code>.</p>
        <p>Python checks the conditions <strong>from top to bottom</strong> and runs the <strong>first</strong> block that is true. Everything below it is skipped.</p>`,
      example:
`temperature = 31

if temperature > 30:
    print("Hot day")
elif temperature > 15:
    print("Nice day")
else:
    print("Bring a jacket")`,
    },
    tip: `<code>=</code> <em>stores</em> a value, <code>==</code> <em>compares</em> two values. Mixing them up is the most common beginner bug.
          The comparison operators are <code>&lt;</code> <code>&gt;</code> <code>&lt;=</code> <code>&gt;=</code> <code>==</code> <code>!=</code>.`,
    mission: `
      <p>A cinema needs a function that works out the ticket price from a visitor’s age:</p>
      <ul class="rules">
        <li><span>Under 12</span><strong>5</strong></li>
        <li><span>65 or older</span><strong>7</strong></li>
        <li><span>Everyone else</span><strong>12</strong></li>
      </ul>
      <p>Finish <code>ticket_price(age)</code> so it <strong>returns</strong> the right price.</p>`,
    starter:
`def ticket_price(age):
    # Your code here
    pass


# Click Run to try it out:
print(ticket_price(8))
`,
    tests: [
      { label: "ticket_price(8) → 5",   expr: "ticket_price(8)",  expected: "5" },
      { label: "ticket_price(11) → 5",  expr: "ticket_price(11)", expected: "5" },
      { label: "ticket_price(12) → 12", expr: "ticket_price(12)", expected: "12" },
      { label: "ticket_price(40) → 12", expr: "ticket_price(40)", expected: "12" },
      { label: "ticket_price(64) → 12", expr: "ticket_price(64)", expected: "12" },
      { label: "ticket_price(65) → 7",  expr: "ticket_price(65)", expected: "7" },
      { label: "ticket_price(90) → 7",  expr: "ticket_price(90)", expected: "7" },
    ],
    hints: [
      `Start with <code>if age &lt; 12:</code> followed by an indented <code>return 5</code>. Then add an <code>elif</code> for seniors and an <code>else</code> for everyone else.`,
      `Check the boundaries. “Under 12” is <code>age &lt; 12</code>, so a 12-year-old pays full price. “65 or older” is <code>age &gt;= 65</code>. Every branch needs its own <code>return</code>.`,
    ],
    solution:
`def ticket_price(age):
    if age < 12:
        return 5
    elif age >= 65:
        return 7
    else:
        return 12
`,
  },

  /* ---------------------------------------------------------------- */
  "loops-cart": {
    id: "loops-cart",
    chapter: "loops",
    type: "fix",
    title: "Broken cart total",
    xp: 25,
    concept: {
      title: "for loops",
      body: `
        <p>A <code>for</code> loop runs the same block once for <strong>every item</strong> in a collection: every price in a cart, every line in a file, every user in a list.</p>
        <p>A very common pattern is the <strong>accumulator</strong>. Start a variable at 0, then add to it on every pass through the loop.</p>`,
      example:
`steps = [4200, 8100, 6500]
total = 0

for day in steps:
    total += day      # same as: total = total + day

print(total)          # 18800`,
    },
    tip: `Stuck on a loop? Put a <code>print()</code> inside it to see what happens on each pass, then click <strong>Run</strong>. Professional developers debug this way all the time.`,
    mission: `
      <p>A colleague wrote <code>cart_total(prices)</code> to add up a shopping cart. The code runs without crashing, but the totals are wrong.</p>
      <p>There are <strong>two bugs</strong>. Find them and fix them.</p>`,
    starter:
`def cart_total(prices):
    total = 0
    for i in range(1, len(prices)):
        total = prices[i]
    return total


# Click Run to see what it gives:
print(cart_total([10, 20, 30]))   # should be 60
`,
    tests: [
      { label: "cart_total([10, 20, 30]) → 60",    expr: "cart_total([10, 20, 30])",   expected: "60" },
      { label: "cart_total([5]) → 5",              expr: "cart_total([5])",            expected: "5" },
      { label: "cart_total([99, 1]) → 100",        expr: "cart_total([99, 1])",        expected: "100" },
      { label: "cart_total([2.5, 2.5, 5]) → 10.0", expr: "cart_total([2.5, 2.5, 5])",  expected: "10.0" },
      { label: "cart_total([]) → 0",               expr: "cart_total([])",             expected: "0" },
    ],
    hints: [
      `Run the code. With <code>[10, 20, 30]</code> it returns <code>30</code>, which is only the <em>last</em> price. What does <code>total = ...</code> do to the total on every pass?`,
      `Bug 1: <code>total = prices[i]</code> <em>replaces</em> the total instead of adding to it. Use <code>+=</code>. Bug 2: <code>range(1, ...)</code> starts at index 1, so the first item is skipped.`,
    ],
    solution:
`def cart_total(prices):
    total = 0
    for price in prices:
        total += price
    return total
`,
  },
};

window.BADGES = [
  { id: "first-steps",  name: "First Steps",  desc: "Complete your first task",                       symbol: "1",  color: "lime",   shape: "circle" },
  { id: "perfect-run",  name: "Perfect Run",  desc: "Pass a task on the first try, with no hints",     symbol: "★",  color: "orange", shape: "burst" },
  { id: "bug-squasher", name: "Bug Squasher", desc: "Fix your first bug",                             symbol: "!",  color: "pink",   shape: "square" },
  { id: "loop-master",  name: "Loop Master",  desc: "Finish every task in the Loops chapter",          symbol: "∞",  color: "violet", shape: "hex" },
  { id: "clean-sweep",  name: "Clean Sweep",  desc: "Finish a whole chapter without using any hints",  symbol: "✓",  color: "cyan",   shape: "circle" },
];
