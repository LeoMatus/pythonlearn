/* =========================================================================
   Lesson content: the learning path.

   Each chapter is a list of steps:
     intro  - what the chapter covers (no quiz)
     learn  - one new concept + 1–2 quick-check questions
     task   - a practical coding task (write code / fix the bug), checked by tests
     recap  - cheat sheet, built automatically from the chapter's learn cards
     quiz   - mixed chapter quiz
     task with boss: true - the chapter's final, bigger task

   Rule: never use a piece of Python before a learn card has introduced it.
   Each learn card lists what it introduces in `introduces`;
   tools/check-content.mjs verifies the rule.

   Strings marked html may contain markup: escape < > & as &lt; &gt; &amp;.
   Code fields (example, starter, solution, question.code) are plain text.
   ========================================================================= */

(() => {
window.TASK_TYPES = {
  write: { label: "Write code" },
  fix: { label: "Fix the bug" },
};

/* ---- check helpers (the expressions run in Python after the learner's code) ---- */
const py = (s) => JSON.stringify(s); // a JSON string is also a valid Python string literal
const returns = (call, expected, shown = expected) => ({ label: `${call} → ${shown}`, expr: call, expected });
const varIs = (name, expected) => ({ label: `${name} is ${expected}`, expr: name, expected });
const lineIs = (n, text) => ({
  label: `Line ${n} prints: ${text}`,
  expr: `(__printed__.strip().splitlines() + [''] * 20)[${n - 1}]`,
  expected: py(text),
});
const printsOnly = (text, label) => ({ label, expr: "__printed__.strip()", expected: py(text) });
const callPrints = (call, text) => ({
  label: text ? `${call} prints ${text.split("\n").join(" / ")}` : `${call} prints nothing`,
  expr: `__pl_printed(lambda: ${call}).strip()`,
  expected: py(text),
});

/* ---- question helpers ---- */
// An option is either { t: html } (text) or { out: "plain output text" } shown as program output.
const ok = (o) => ({ ...o, ok: true });

window.CHAPTERS = [];
window.STEPS = {};

function chapter(ch) {
  ch.steps = ch.flow.map((s) => {
    s.chapter = ch.id;
    window.STEPS[s.id] = s;
    return s.id;
  });
  delete ch.flow;
  window.CHAPTERS.push(ch);
}

const intro = (chId) => ({ id: `${chId}-intro`, kind: "intro", title: "What you’ll learn" });
const recap = (chId) => ({ id: `${chId}-recap`, kind: "recap", title: "Cheat sheet" });

/* ====================================================================== */
/* 01  Values & variables                                                  */
/* ====================================================================== */
chapter({
  id: "basics",
  number: "01",
  title: "Values & variables",
  tagline: "Make Python show, store and calculate things.",
  color: "lime",
  minutes: 15,
  why: `
    <p>Every program, from a calculator to a music app, does the same three basic things: it <strong>stores</strong> information, <strong>works</strong> with it, and <strong>shows</strong> a result.</p>
    <p>This chapter teaches you all three in Python. By the end you’ll write a small paycheck calculator.</p>`,
  outcomes: [
    "Show text and numbers with <code>print()</code>",
    "Store values in variables",
    "Do math with numbers",
    "Build sentences out of values with f-strings",
  ],
  flow: [
    intro("basics"),

    {
      id: "basics-print",
      kind: "learn",
      title: "print() and text",
      introduces: ["print", "#"],
      summary: `<code>print(...)</code> shows a value in the output. Text (a <em>string</em>) goes inside quotes, numbers don’t. <code>#</code> starts a comment.`,
      body: `
        <p>When you run a program, Python reads it <strong>line by line, from top to bottom</strong>. To make it show something, use <code>print()</code>. Whatever you put inside the brackets appears in the output.</p>
        <p><code>print</code> is one of Python’s built-in <strong>functions</strong>: a named command that you run by writing its name followed by brackets. In chapter 2 you’ll make your own.</p>
        <p>Text in Python is called a <strong>string</strong>. A string always goes inside quotes: <code>"Hello"</code> or <code>'Hello'</code>. Both kinds work, as long as you use the same kind at both ends. If your text contains an apostrophe, like <em>I’m</em>, wrap it in double quotes: <code>"I'm here"</code>.</p>
        <p>Numbers don’t need quotes: <code>print(42)</code>.</p>
        <p>A line that starts with <code>#</code> is a <strong>comment</strong>. Python skips it completely. It’s a note for humans.</p>`,
      example:
`# This line is a comment. Python ignores it.
print("Hello, world!")
print('Single quotes work too')
print("I'm using double quotes here")
print(42)`,
      questions: [
        {
          q: "Which line prints the word <strong>Hello</strong>?",
          options: [
            ok({ t: `<code>print("Hello")</code>`, why: "The text is in quotes, inside the brackets of <code>print</code>." }),
            { t: `<code>print(Hello)</code>`, why: "Without quotes, Python thinks <code>Hello</code> is the name of something it should already know, and stops with an error. Text needs quotes." },
            { t: `<code>print "Hello"</code>`, why: "<code>print</code> needs brackets around what it shows." },
            { t: `<code>"Hello"(print)</code>`, why: "The command comes first, then the brackets with the value inside: <code>print(...)</code>." },
          ],
        },
        {
          q: "What does this show in the output?",
          code: `print("2 + 3")`,
          options: [
            { out: "5", why: "The quotes make it text. Python shows text exactly as written, it doesn’t calculate it." },
            ok({ out: "2 + 3", why: "Inside quotes it’s just text, so Python prints it exactly as written." }),
            { out: `"2 + 3"`, why: "The quotes mark where the text starts and ends. They aren’t printed themselves." },
            { t: "An error", why: "This is valid: a piece of text inside <code>print()</code>." },
          ],
        },
      ],
    },

    {
      id: "basics-hello",
      kind: "task",
      type: "write",
      title: "Hello, world",
      xp: 20,
      tip: `Output must match <strong>exactly</strong>: capital letters, commas and full stops all count. Computers are picky like that.`,
      mission: `
        <p>Every programmer’s first program. Make your program print these two lines, exactly like this:</p>
        <pre class="output-sample">Hello, world!
I'm learning Python.</pre>`,
      starter:
`# Print the two lines below this comment
`,
      tests: [
        lineIs(1, "Hello, world!"),
        lineIs(2, "I'm learning Python."),
      ],
      hints: [
        `You need two <code>print()</code> lines, one for each line of output. Each one shows a string, so put the text in quotes.`,
        `The second line contains an apostrophe. If you wrap it in single quotes, Python thinks the string ends at the apostrophe. Use double quotes: <code>print("I'm learning Python.")</code>`,
      ],
      solution:
`print("Hello, world!")
print("I'm learning Python.")
`,
    },

    {
      id: "basics-variables",
      kind: "learn",
      title: "Variables",
      introduces: ["="],
      summary: `<code>name = value</code> stores a value under a name. Use the name without quotes to get the value back. Storing again replaces the old value.`,
      body: `
        <p>A <strong>variable</strong> is a name that stores a value, so you can use it later. You create one with <code>=</code>.</p>
        <p>Read <code>=</code> as <em>“store”</em>, not <em>“equals”</em>: <code>city = "Oslo"</code> means “store "Oslo" under the name city”.</p>
        <p>To use the value, write the name <strong>without quotes</strong>. <code>print(city)</code> shows <em>Oslo</em>, but <code>print("city")</code> shows the word <em>city</em>.</p>
        <p>You can give a variable a new value at any time. The old value is replaced.</p>
        <p>Variable names use lowercase letters, numbers and underscores, like <code>first_name</code>. No spaces, and they can’t start with a number. Python is case-sensitive: <code>Age</code> and <code>age</code> are two different names.</p>`,
      example:
`city = "Oslo"
age = 25
print(city)
print(age)

age = 26        # a new value replaces the old one
print(age)`,
      questions: [
        {
          q: "What does this print?",
          code: `x = 5\nx = 8\nprint(x)`,
          options: [
            ok({ out: "8", why: "Line 2 replaces 5 with 8, and <code>print</code> runs after that." }),
            { out: "5", why: "<code>x</code> was 5, but line 2 stored a new value. Only the latest value is kept." },
            { out: "5\n8", why: "There’s only one <code>print</code>, at the end, when <code>x</code> is already 8." },
            { t: "An error", why: "Giving a variable a new value is completely normal." },
          ],
        },
        {
          q: "What does this print?",
          code: `name = "Ada"\nprint("name")`,
          options: [
            { out: "Ada", why: "Look at the quotes inside <code>print</code>. They make it the text “name”, not the variable." },
            ok({ out: "name", why: "With quotes it’s just the text <em>name</em>. To show the value, write <code>print(name)</code> without quotes." }),
            { out: `"Ada"`, why: "Quotes are never printed, and here the variable isn’t even used." },
            { t: "An error", why: "Printing a piece of text is valid, even if it happens to match a variable’s name." },
          ],
        },
      ],
    },

    {
      id: "basics-math",
      kind: "learn",
      title: "Numbers and math",
      introduces: ["+", "-", "*", "/", "%", "+=", "-="],
      summary: `<code>+ - * /</code> do math and <code>%</code> gives the remainder. <code>/</code> always gives a decimal number. <code>x += 5</code> is short for <code>x = x + 5</code>.`,
      body: `
        <p>Python is a great calculator. These are the basic operators:</p>
        <ul class="op-list">
          <li><code>+</code><span>add</span></li>
          <li><code>-</code><span>subtract</span></li>
          <li><code>*</code><span>multiply</span></li>
          <li><code>/</code><span>divide</span></li>
          <li><code>%</code><span>remainder after dividing</span></li>
        </ul>
        <p>Whole numbers like <code>5</code> are called <strong>integers</strong>. Numbers with a decimal point like <code>2.5</code> are <strong>floats</strong>. Dividing with <code>/</code> always gives a float: <code>10 / 2</code> is <code>5.0</code>.</p>
        <p><code>%</code> gives what’s left over after dividing: <code>7 % 3</code> is <code>1</code>, because 3 fits into 7 twice with 1 left over. You’ll use it later to check whether a number is even.</p>
        <p>Math follows the usual order: <code>*</code> and <code>/</code> before <code>+</code> and <code>-</code>. Use brackets to change the order.</p>
        <p>Updating a variable is so common that it has a shortcut: <code>score += 5</code> means <code>score = score + 5</code>. Likewise, <code>score -= 5</code> subtracts.</p>`,
      example:
`price = 12
quantity = 3
total = price * quantity
print(total)        # 36

print(10 / 4)       # 2.5
print(7 % 3)        # 1
print(2 + 3 * 4)    # 14
print((2 + 3) * 4)  # 20

total += 5
print(total)        # 41`,
      questions: [
        {
          q: "What does this print?",
          code: `print(7 / 2)`,
          options: [
            ok({ out: "3.5", why: "<code>/</code> always gives the exact answer, as a float." }),
            { out: "3", why: "That would mean throwing away the decimal part. <code>/</code> keeps it." },
            { out: "1", why: "That’s the remainder, which is what <code>7 % 2</code> gives." },
            { out: "3.0", why: "7 divided by 2 is 3.5, and <code>/</code> keeps the .5." },
          ],
        },
        {
          q: "What does this print?",
          code: `score = 10\nscore += 5\nscore -= 3\nprint(score)`,
          options: [
            ok({ out: "12", why: "10, plus 5 is 15, minus 3 is 12." }),
            { out: "15", why: "Don’t forget the third line: <code>-= 3</code> subtracts 3." },
            { out: "10", why: "<code>+=</code> and <code>-=</code> change the variable itself." },
            { out: "18", why: "<code>-=</code> subtracts, it doesn’t add." },
          ],
        },
      ],
    },

    {
      id: "basics-order",
      kind: "task",
      type: "write",
      title: "Order total",
      xp: 25,
      tip: `Use the variable names, not the numbers. If the price changes later, your code still works. That’s the whole point of variables.`,
      mission: `
        <p>An online shop sells mugs. The starting values are already in the code. Work out the order:</p>
        <ul class="rules">
          <li><span><code>subtotal</code></span><strong>price × quantity</strong></li>
          <li><span><code>total</code></span><strong>subtotal + shipping</strong></li>
        </ul>
        <p>Store the answers in variables named <code>subtotal</code> and <code>total</code>, then print <code>total</code>.</p>`,
      starter:
`price = 15
quantity = 3
shipping = 5

# Calculate subtotal and total here

`,
      tests: [
        varIs("subtotal", "45"),
        varIs("total", "50"),
        printsOnly("50", "Prints 50"),
      ],
      hints: [
        `Use the variable names instead of typing the numbers: <code>subtotal = price * quantity</code>.`,
        `Then <code>total = subtotal + shipping</code>, and finally <code>print(total)</code>, without quotes.`,
      ],
      solution:
`price = 15
quantity = 3
shipping = 5

subtotal = price * quantity
total = subtotal + shipping
print(total)
`,
    },

    {
      id: "basics-fstrings",
      kind: "learn",
      title: "Building text: f-strings",
      introduces: ["f-string", "str"],
      summary: `<code>f"Hi {name}"</code> puts values into text. <code>"text" + 5</code> crashes; use an f-string or <code>str(5)</code> instead.`,
      body: `
        <p>You can join strings together with <code>+</code>: <code>"Hi " + name</code>. But you can’t add a number to a string. <code>"Age: " + 30</code> crashes with a <strong>TypeError</strong>, because Python won’t guess whether you meant text or math.</p>
        <p>One fix is <code>str()</code>, which turns a value into a string: <code>"Age: " + str(30)</code>.</p>
        <p>The easier way is an <strong>f-string</strong>. Put an <code>f</code> right before the opening quote, and write variables inside curly braces <code>{ }</code>. Python fills in the values, numbers included. You can even calculate inside the braces.</p>
        <p>Forget the <code>f</code> and Python prints the braces as they are: <code>{name}</code>.</p>`,
      example:
`name = "Ada"
age = 36

print("Hi " + name)                   # Hi Ada
print("Age: " + str(age))             # Age: 36
print(f"{name} is {age} years old")   # Ada is 36 years old
print(f"Next year: {age + 1}")        # Next year: 37`,
      questions: [
        {
          q: "What does this print?",
          code: `item = "tea"\nprice = 3\nprint(f"{item} costs {price}")`,
          options: [
            ok({ out: "tea costs 3", why: "The f-string fills in both values, the number included." }),
            { out: "{item} costs {price}", why: "That’s what you’d get without the <code>f</code> in front." },
            { out: "item costs price", why: "The braces tell Python to use the variables’ values, not their names." },
            { t: "An error", why: "f-strings handle numbers fine. That’s exactly what makes them handy." },
          ],
        },
        {
          q: "What happens when this runs?",
          code: `print("Total: " + 20)`,
          options: [
            ok({ t: "It crashes with a <strong>TypeError</strong>", why: "<code>+</code> can add two numbers or join two strings, but not one of each." }),
            { t: "It prints <code>Total: 20</code>", why: "Python won’t mix text and a number with <code>+</code>. You’d need <code>str(20)</code> or an f-string." },
            { t: "It prints <code>Total: </code>", why: "Python doesn’t skip the number quietly. It stops with an error." },
            { t: "It prints <code>20</code>", why: "Python doesn’t drop the text either. It stops with an error." },
          ],
        },
      ],
    },

    {
      id: "basics-receipt",
      kind: "task",
      type: "fix",
      title: "Broken receipt",
      xp: 25,
      tip: `Read error messages from the end. The last part says <em>what</em> went wrong, and the line number says <em>where</em>.`,
      mission: `
        <p>This receipt program crashes, and even once that’s fixed, one line looks wrong. Fix it so the output is exactly:</p>
        <pre class="output-sample">You bought coffee for 4 dollars
Thanks, Ada!</pre>
        <p>There are <strong>two bugs</strong>.</p>`,
      starter:
`item = "coffee"
price = 4
name = "Ada"

print("You bought " + item + " for " + price + " dollars")
print("Thanks, {name}!")
`,
      tests: [
        lineIs(1, "You bought coffee for 4 dollars"),
        lineIs(2, "Thanks, Ada!"),
      ],
      hints: [
        `Run it. The TypeError points at line 5: <code>price</code> is a number, and you can’t <code>+</code> a number onto text.`,
        `Line 5: wrap <code>price</code> in <code>str()</code>, or rewrite the line as an f-string. Line 6: the braces only work in an f-string, so it’s missing the <code>f</code> before the opening quote.`,
      ],
      solution:
`item = "coffee"
price = 4
name = "Ada"

print(f"You bought {item} for {price} dollars")
print(f"Thanks, {name}!")
`,
    },

    recap("basics"),

    {
      id: "basics-quiz",
      kind: "quiz",
      title: "Chapter quiz",
      questions: [
        {
          q: "What does this print?",
          code: `a = 4\nb = a * 2\na = 10\nprint(b)`,
          options: [
            ok({ out: "8", why: "<code>b</code> was calculated while <code>a</code> was still 4. Changing <code>a</code> afterwards doesn’t update <code>b</code>." }),
            { out: "20", why: "<code>b</code> got its value on line 2, when <code>a</code> was 4. It doesn’t recalculate later." },
            { out: "10", why: "That’s the new value of <code>a</code>, but the code prints <code>b</code>." },
            { t: "An error", why: "Everything here is valid." },
          ],
        },
        {
          q: "Which variable name is <strong>not</strong> allowed?",
          options: [
            ok({ t: "<code>2nd_place</code>", why: "Names can’t start with a number." }),
            { t: "<code>second_place</code>", why: "Valid: letters and an underscore." },
            { t: "<code>place2</code>", why: "Valid: numbers are fine, just not at the start." },
            { t: "<code>Place</code>", why: "Valid, although Python style prefers lowercase names." },
          ],
        },
        {
          q: "What does this print?",
          code: `print(10 % 4)`,
          options: [
            ok({ out: "2", why: "4 fits into 10 twice (8), with 2 left over." }),
            { out: "2.5", why: "That’s <code>10 / 4</code>. <code>%</code> gives the remainder." },
            { out: "0", why: "4 doesn’t divide 10 evenly: there’s 2 left over." },
            { out: "40", why: "<code>%</code> isn’t multiplication. It gives the remainder after dividing." },
          ],
        },
        {
          q: "What does this print?",
          code: `name = "Sam"\nprint(f"Hi {name}!")`,
          options: [
            ok({ out: "Hi Sam!", why: "The f-string puts the value of <code>name</code> in the braces." }),
            { out: "Hi {name}!", why: "That would happen without the <code>f</code>. Here it’s there." },
            { out: "Hi name!", why: "The braces insert the variable’s value, not its name." },
            { out: `"Hi Sam!"`, why: "The quotes aren’t printed." },
          ],
        },
        {
          q: "What does this print?",
          code: `print(9 / 3)`,
          options: [
            ok({ out: "3.0", why: "<code>/</code> always gives a float, even when it divides evenly." }),
            { out: "3", why: "Close, but <code>/</code> always gives a float, so there’s a <code>.0</code>." },
            { out: "0", why: "That’s <code>9 % 3</code>, the remainder." },
            { out: "3.3", why: "9 divided by 3 is exactly 3." },
          ],
        },
        {
          q: "What does this print?",
          code: `count = 1\ncount += count\ncount += 2\nprint(count)`,
          options: [
            ok({ out: "4", why: "1 + 1 is 2, then + 2 is 4." }),
            { out: "3", why: "Line 2 adds <code>count</code> to itself: 1 + 1 = 2. Then + 2 makes 4." },
            { out: "5", why: "Go line by line: 1, then 2, then 4." },
            { out: "1", why: "<code>+=</code> changes the variable each time." },
          ],
        },
      ],
    },

    {
      id: "basics-boss",
      kind: "task",
      type: "write",
      boss: true,
      title: "Paycheck",
      xp: 50,
      tip: `Build it one step at a time: calculate one variable, print it, click <strong>Run</strong>, then do the next one.`,
      mission: `
        <p>Build a mini paycheck calculator. The starting values are given. Create:</p>
        <ul class="rules">
          <li><span><code>weekly_pay</code></span><strong>hours × rate</strong></li>
          <li><span><code>total_pay</code></span><strong>weekly_pay × weeks</strong></li>
        </ul>
        <p>Then print these two lines, using f-strings and your variables:</p>
        <pre class="output-sample">Kim earns 950 a week
That's 3800 in 4 weeks</pre>`,
      starter:
`name = "Kim"
hours = 38
rate = 25
weeks = 4

`,
      tests: [
        varIs("weekly_pay", "950"),
        varIs("total_pay", "3800"),
        lineIs(1, "Kim earns 950 a week"),
        lineIs(2, "That's 3800 in 4 weeks"),
      ],
      hints: [
        `Start with <code>weekly_pay = hours * rate</code> and <code>total_pay = weekly_pay * weeks</code>.`,
        `Line 1: <code>print(f"{name} earns {weekly_pay} a week")</code>. Line 2 contains an apostrophe, so use double quotes around the f-string.`,
      ],
      solution:
`name = "Kim"
hours = 38
rate = 25
weeks = 4

weekly_pay = hours * rate
total_pay = weekly_pay * weeks

print(f"{name} earns {weekly_pay} a week")
print(f"That's {total_pay} in {weeks} weeks")
`,
    },
  ],
  skipTest: [
    {
      q: "What does this print?",
      code: `x = 3\ny = x\nx = x + 1\nprint(x + y)`,
      options: [
        ok({ out: "7", why: "<code>y</code> got 3, then <code>x</code> became 4. 4 + 3 = 7." }),
        { out: "8", why: "<code>y</code> was set while <code>x</code> was 3, and it doesn’t follow later changes." },
        { out: "6", why: "<code>x</code> changed to 4 on line 3." },
        { t: "An error", why: "Everything here is valid." },
      ],
    },
    {
      q: "What does this print?",
      code: `print(f"{2 * 3} apples")`,
      options: [
        ok({ out: "6 apples", why: "Python calculates what’s inside the braces." }),
        { out: "2 * 3 apples", why: "Inside an f-string’s braces, Python evaluates the expression." },
        { out: "{6} apples", why: "The braces themselves aren’t printed." },
        { t: "An error", why: "Calculating inside the braces is allowed." },
      ],
    },
    {
      q: "What does this print?",
      code: `print("5" + "5")`,
      options: [
        ok({ out: "55", why: "Both are strings, so <code>+</code> joins them." }),
        { out: "10", why: "The quotes make them text, so they’re joined, not added." },
        { t: "An error", why: "Joining two strings is fine. Only mixing a string and a number fails." },
        { out: "5 + 5", why: "<code>+</code> runs, joining the two strings." },
      ],
    },
    {
      q: "What does this print?",
      code: `total = 20\ntotal -= 5\ntotal = total * 2\nprint(total)`,
      options: [
        ok({ out: "30", why: "20 − 5 = 15, then 15 × 2 = 30." }),
        { out: "35", why: "The subtraction happens first: 15 × 2 = 30." },
        { out: "40", why: "Don’t skip line 2: it subtracts 5 first." },
        { out: "15", why: "Line 3 doubles it afterwards." },
      ],
    },
    {
      q: "Which line crashes?",
      options: [
        ok({ t: `<code>print("Age: " + 30)</code>`, why: "A string and a number can’t be joined with <code>+</code>." }),
        { t: `<code>print(f"Age: {30}")</code>`, why: "f-strings handle numbers fine." },
        { t: `<code>print("Age: " + str(30))</code>`, why: "<code>str()</code> turns the number into text first, so this works." },
        { t: `<code>print("Age: 30")</code>`, why: "This is just a string." },
      ],
    },
  ],
});

/* ====================================================================== */
/* 02  Functions                                                           */
/* ====================================================================== */
chapter({
  id: "functions",
  number: "02",
  title: "Functions",
  tagline: "Package code into your own reusable commands.",
  color: "violet",
  minutes: 15,
  why: `
    <p>So far your code runs once, top to bottom. A <strong>function</strong> lets you package a piece of code under a name and run it whenever you like, with different inputs each time.</p>
    <p>From here on, most tasks ask you to write a function. The checks then call it with several inputs, just like the automatic tests professional developers write.</p>`,
  outcomes: [
    "Create a function with <code>def</code> and run it",
    "Give it inputs with parameters",
    "Send a result back with <code>return</code>, and know how that differs from <code>print</code>",
  ],
  flow: [
    intro("functions"),

    {
      id: "functions-def",
      kind: "learn",
      title: "def: your own command",
      introduces: ["def", "pass"],
      summary: `<code>def name():</code> defines a function. Its indented lines are the body. Call it with <code>name()</code>. Defining it alone doesn’t run anything. <code>pass</code> is a placeholder meaning “do nothing”.`,
      body: `
        <p>You’ve already used built-in functions like <code>print()</code> and <code>str()</code>. Now you’ll make your own.</p>
        <p>Start with <code>def</code>, then a name, brackets and a colon. The lines that belong to the function are <strong>indented</strong> by 4 spaces underneath. The editor does this for you: press <kbd>Enter</kbd> after the colon.</p>
        <p>Defining a function doesn’t run it. It’s like writing down a recipe. To run it, you <strong>call</strong> it: write its name followed by brackets, like <code>say_hi()</code>. You can call it as many times as you like.</p>
        <p>The first line back at the left edge is no longer part of the function.</p>
        <p>A function can’t be empty. If you want to fill it in later, write <code>pass</code> in it, which means “do nothing”.</p>`,
      example:
`def say_hi():
    print("Hi there!")
    print("Welcome back.")

say_hi()    # runs both lines
say_hi()    # and again

def later():
    pass    # nothing here yet`,
      questions: [
        {
          q: "What does this program print?",
          code: `def greet():\n    print("Hello")`,
          options: [
            ok({ t: "Nothing", why: "The function is defined but never called. You’d need a line with <code>greet()</code> for it to run." }),
            { out: "Hello", why: "Only if something calls <code>greet()</code>. Defining it just writes the recipe down." },
            { out: "greet", why: "<code>def</code> doesn’t print anything by itself." },
            { t: "An error", why: "This is a valid function. It just never gets called." },
          ],
        },
        {
          q: "Which line correctly starts a function?",
          options: [
            ok({ t: "<code>def greet():</code>", why: "<code>def</code>, a name, brackets and a colon." }),
            { t: "<code>def greet()</code>", why: "It’s missing the colon at the end. Python needs it to know the body follows." },
            { t: "<code>define greet():</code>", why: "The keyword is <code>def</code>." },
            { t: "<code>def greet:</code>", why: "The brackets are required, even when they’re empty." },
          ],
        },
      ],
    },

    {
      id: "functions-banner",
      kind: "task",
      type: "write",
      title: "Welcome banner",
      xp: 20,
      tip: `Indentation tells Python where the function ends. The first line back at the left edge is no longer part of it.`,
      mission: `
        <p>Write a function <code>banner()</code> that prints these three lines:</p>
        <pre class="output-sample">=====
WELCOME
=====</pre>
        <p>Then call it once, below the function.</p>`,
      starter:
`# Define banner() here


# Then call it here
`,
      tests: [
        callPrints("banner()", "=====\nWELCOME\n====="),
        printsOnly("=====\nWELCOME\n=====", "Your program calls banner() once"),
      ],
      hints: [
        `Start with <code>def banner():</code> and put three indented <code>print()</code> lines under it.`,
        `After the function, back at the left edge with no indent, write <code>banner()</code> to call it.`,
      ],
      solution:
`def banner():
    print("=====")
    print("WELCOME")
    print("=====")


banner()
`,
    },

    {
      id: "functions-params",
      kind: "learn",
      title: "Parameters: giving input",
      introduces: [],
      summary: `<code>def greet(name):</code> takes a parameter. <code>greet("Ada")</code> runs it with <code>name</code> set to "Ada". Several parameters are separated by commas and matched in order.`,
      body: `
        <p>A function gets much more useful when you can hand it information. The names inside the brackets are <strong>parameters</strong>: variables that get their value when the function is called.</p>
        <p>Call <code>greet("Ada")</code> and, inside the function, <code>name</code> is "Ada". Call <code>greet("Bo")</code> and it’s "Bo". Same code, different input.</p>
        <p>Need more than one? Separate them with commas. The values you pass are matched to the parameters <strong>in order</strong>: the first value goes to the first parameter, and so on.</p>`,
      example:
`def greet(name):
    print(f"Hi {name}!")

greet("Ada")      # Hi Ada!
greet("Bo")       # Hi Bo!

def introduce(name, city):
    print(f"{name} lives in {city}")

introduce("Mia", "Lisbon")   # Mia lives in Lisbon`,
      questions: [
        {
          q: "What does this print?",
          code: `def double(n):\n    print(n * 2)\n\ndouble(4)\ndouble(10)`,
          options: [
            ok({ out: "8\n20", why: "Each call runs the function with a different value for <code>n</code>." }),
            { out: "8", why: "The function is called twice, so it prints twice." },
            { out: "n * 2\nn * 2", why: "<code>n * 2</code> isn’t in quotes, so Python calculates it." },
            { out: "4\n10", why: "The function prints <code>n * 2</code>, not <code>n</code>." },
          ],
        },
        {
          q: "What does this print?",
          code: `def info(name, age):\n    print(f"{name} is {age}")\n\ninfo(7, "Bo")`,
          options: [
            ok({ out: "7 is Bo", why: "Values are matched by position: the first goes to <code>name</code>, the second to <code>age</code>. Order matters!" }),
            { out: "Bo is 7", why: "That’s what was probably meant, but Python matches by position, not by meaning." },
            { t: "An error", why: "Python doesn’t check what kind of value each parameter should be. It fills them in order." },
            { out: "name is age", why: "The braces insert the values of the parameters." },
          ],
        },
      ],
    },

    {
      id: "functions-welcome",
      kind: "task",
      type: "write",
      title: "Welcome message",
      xp: 25,
      tip: `Click <strong>Run</strong> to see what your call at the bottom prints. <strong>Submit</strong> then checks the function with other names too.`,
      mission: `
        <p>Write <code>welcome(name, city)</code> so that it prints a welcome message. For example, <code>welcome("Ada", "Oslo")</code> prints:</p>
        <pre class="output-sample">Welcome, Ada from Oslo!</pre>`,
      starter:
`def welcome(name, city):
    pass


welcome("Ada", "Oslo")
`,
      tests: [
        callPrints(`welcome("Ada", "Oslo")`, "Welcome, Ada from Oslo!"),
        callPrints(`welcome("Sam", "Lima")`, "Welcome, Sam from Lima!"),
        callPrints(`welcome("Li", "Rome")`, "Welcome, Li from Rome!"),
      ],
      hints: [
        `Replace <code>pass</code> with one <code>print()</code> that uses an f-string with both parameters.`,
        `<code>print(f"Welcome, {name} from {city}!")</code>. Watch the comma and the exclamation mark.`,
      ],
      solution:
`def welcome(name, city):
    print(f"Welcome, {name} from {city}!")


welcome("Ada", "Oslo")
`,
    },

    {
      id: "functions-return",
      kind: "learn",
      title: "return: getting a result back",
      introduces: ["return", "None"],
      summary: `<code>return value</code> sends a result back to whoever called the function, and ends the function. Without <code>return</code>, a function gives back <code>None</code>.`,
      body: `
        <p><code>print</code> shows a value to a <em>human</em>. But often your code needs the result itself, to keep working with it. That’s what <code>return</code> does: it sends a value <strong>back</strong> to the line that called the function.</p>
        <p>You can store the returned value in a variable, print it, or use it in a calculation. A function can even use another function’s result.</p>
        <p>Two rules to remember. When Python reaches <code>return</code>, the function <strong>stops right there</strong>. And a function without a <code>return</code> gives back <code>None</code>, Python’s word for “nothing”.</p>`,
      example:
`def add(a, b):
    return a + b

result = add(2, 3)
print(result)            # 5
print(add(10, 1) * 2)    # 22

def with_tax(price):
    return price + price * 25 / 100

print(with_tax(add(30, 10)))   # 50.0`,
      questions: [
        {
          q: "What does this print?",
          code: `def add(a, b):\n    return a + b\n\nresult = add(2, 3)\nprint(result * 10)`,
          options: [
            ok({ out: "50", why: "<code>add(2, 3)</code> returns 5, which is stored in <code>result</code>. 5 × 10 = 50." }),
            { out: "23", why: "<code>add</code> returns the number 5, not the text “23”." },
            { out: "5", why: "The last line multiplies the result by 10." },
            { t: "Nothing", why: "The last line prints. <code>return</code> doesn’t print, but <code>print</code> does." },
          ],
        },
        {
          q: "What does this print?",
          code: `def double(x):\n    print(x * 2)\n\ny = double(5)\nprint(y)`,
          options: [
            ok({ out: "10\nNone", why: "<code>double</code> prints 10, but it has no <code>return</code>, so <code>y</code> is <code>None</code>." }),
            { out: "10\n10", why: "<code>double</code> only prints. Without a <code>return</code>, <code>y</code> gets <code>None</code>." },
            { out: "10", why: "There are two <code>print</code> calls: one inside the function, one at the end." },
            { out: "None", why: "Calling <code>double(5)</code> still runs its <code>print</code>, so 10 appears first." },
          ],
        },
      ],
    },

    {
      id: "functions-area",
      kind: "task",
      type: "fix",
      title: "Room planner",
      xp: 25,
      tip: `If a check says it got <code>None</code>, the function finished without reaching a <code>return</code>.`,
      mission: `
        <p><code>area(width, height)</code> should <strong>return</strong> the area of a room (width × height) so other code can use it. Right now the last line says the room is <em>None</em> square meters.</p>
        <p>There are <strong>two bugs</strong>.</p>`,
      starter:
`def area(width, height):
    print(width + height)


size = area(3, 4)
print(f"The room is {size} square meters")
`,
      tests: [
        returns("area(3, 4)", "12"),
        returns("area(5, 5)", "25"),
        returns("area(2.5, 4)", "10.0"),
        returns("area(10, 1)", "10"),
      ],
      hints: [
        `Run it. The last line says <em>None</em>: the function <em>prints</em> its answer instead of <em>returning</em> it.`,
        `Change <code>print(...)</code> to <code>return ...</code>, and check the math: the area is width <strong>times</strong> height.`,
      ],
      solution:
`def area(width, height):
    return width * height


size = area(3, 4)
print(f"The room is {size} square meters")
`,
    },

    recap("functions"),

    {
      id: "functions-quiz",
      kind: "quiz",
      title: "Chapter quiz",
      questions: [
        {
          q: "What does this print?",
          code: `def f():\n    return 5\n    print("done")\n\nprint(f())`,
          options: [
            ok({ out: "5", why: "<code>return</code> ends the function, so the <code>print</code> inside it never runs." }),
            { out: "5\ndone", why: "Nothing after <code>return</code> runs." },
            { out: "done\n5", why: "<code>return</code> comes first and ends the function immediately." },
            { out: "None", why: "The function returns 5." },
          ],
        },
        {
          q: "What does <code>return</code> do?",
          options: [
            ok({ t: "Sends a value back to where the function was called, and ends the function", why: "Exactly. The caller can then store or use that value." }),
            { t: "Shows a value in the output", why: "That’s <code>print</code>. <code>return</code> shows nothing by itself." },
            { t: "Runs the function again from the top", why: "<code>return</code> ends the function." },
            { t: "Stores the value in a variable called <code>return</code>", why: "<code>return</code> is a keyword, not a variable." },
          ],
        },
        {
          q: "What does this print?",
          code: `def square(n):\n    return n * n\n\nprint(square(3) + square(4))`,
          options: [
            ok({ out: "25", why: "9 + 16 = 25." }),
            { out: "49", why: "Each call is squared separately: 9 and 16." },
            { out: "916", why: "The results are numbers, so <code>+</code> adds them." },
            { out: "7", why: "Each value is squared before adding." },
          ],
        },
        {
          q: "What happens when this runs?",
          code: `def hi(name):\n    print(f"Hi {name}")\n\nhi()`,
          options: [
            ok({ t: "It crashes with a <strong>TypeError</strong>", why: "<code>hi</code> needs one value for <code>name</code>, and the call doesn’t give one." }),
            { out: "Hi", why: "Python doesn’t fill in missing values. It stops with an error." },
            { out: "Hi None", why: "A missing value isn’t replaced with <code>None</code>. It’s an error." },
            { t: "Nothing is printed, without an error", why: "Calling a function with too few values is an error." },
          ],
        },
        {
          q: "What does this print?",
          code: `def label(x):\n    pass\n\nprint(label(3))`,
          options: [
            ok({ out: "None", why: "<code>label</code> has no <code>return</code>, so it gives back <code>None</code>." }),
            { out: "3", why: "The function does nothing with <code>x</code> and returns nothing." },
            { t: "Nothing", why: "The <code>print</code> at the end prints whatever comes back: <code>None</code>." },
            { t: "An error", why: "<code>pass</code> makes this a valid, empty function." },
          ],
        },
        {
          q: "You need the price with tax so the rest of your code can use it. What should the last line of the function be?",
          options: [
            ok({ t: "<code>return price * 1.25</code>", why: "<code>return</code> hands the value back to the caller." }),
            { t: "<code>print(price * 1.25)</code>", why: "Printing only shows the value. The rest of the code gets <code>None</code>." },
            { t: "<code>price * 1.25</code>", why: "This calculates the value and then throws it away." },
            { t: "<code>result = price * 1.25</code>", why: "The value is stored inside the function, but without <code>return</code> the caller still gets <code>None</code>." },
          ],
        },
      ],
    },

    {
      id: "functions-boss",
      kind: "task",
      type: "write",
      boss: true,
      title: "Shop calculator",
      xp: 50,
      tip: `Functions can call other functions. Build <code>subtotal</code> first, then use it in <code>order_total</code>, and use that in <code>receipt</code>.`,
      mission: `
        <p>Write three functions that work together:</p>
        <ul class="rules">
          <li><span><code>subtotal(price, quantity)</code></span><strong>returns price × quantity</strong></li>
          <li><span><code>order_total(price, quantity, shipping)</code></span><strong>returns subtotal + shipping</strong></li>
          <li><span><code>receipt(item, price, quantity, shipping)</code></span><strong>returns a text</strong></li>
        </ul>
        <p><code>receipt("mug", 15, 3, 5)</code> should <strong>return</strong> the string:</p>
        <pre class="output-sample">3 x mug = 50</pre>`,
      starter:
`def subtotal(price, quantity):
    pass


def order_total(price, quantity, shipping):
    pass


def receipt(item, price, quantity, shipping):
    pass


print(receipt("mug", 15, 3, 5))   # should print: 3 x mug = 50
`,
      tests: [
        returns("subtotal(15, 3)", "45"),
        returns("subtotal(2, 10)", "20"),
        returns("order_total(15, 3, 5)", "50"),
        returns("order_total(4, 2, 0)", "8"),
        returns(`receipt("mug", 15, 3, 5)`, py("3 x mug = 50")),
        returns(`receipt("pen", 2, 10, 3)`, py("10 x pen = 23")),
      ],
      hints: [
        `<code>subtotal</code> is one line: <code>return price * quantity</code>. In <code>order_total</code>, call it: <code>return subtotal(price, quantity) + shipping</code>.`,
        `<code>receipt</code> must <em>return</em> a string, not print it. Store <code>order_total(price, quantity, shipping)</code> in a variable, then return an f-string that uses <code>quantity</code>, <code>item</code> and that variable.`,
      ],
      solution:
`def subtotal(price, quantity):
    return price * quantity


def order_total(price, quantity, shipping):
    return subtotal(price, quantity) + shipping


def receipt(item, price, quantity, shipping):
    total = order_total(price, quantity, shipping)
    return f"{quantity} x {item} = {total}"


print(receipt("mug", 15, 3, 5))   # should print: 3 x mug = 50
`,
    },
  ],
  skipTest: [
    {
      q: "What does this print?",
      code: `def f(a, b):\n    return a - b\n\nprint(f(10, 3) + f(3, 10))`,
      options: [
        ok({ out: "0", why: "7 + (−7) = 0. The order of the values matters." }),
        { out: "14", why: "The second call is <code>3 - 10</code>, which is −7." },
        { out: "7", why: "Both calls are added together: 7 + (−7)." },
        { out: "-14", why: "The first call gives 7 and the second gives −7." },
      ],
    },
    {
      q: "What does this print?",
      code: `def f():\n    print("A")\n    return "B"\n\nprint(f())`,
      options: [
        ok({ out: "A\nB", why: "The function prints A, then returns B, which the outer <code>print</code> shows." }),
        { out: "B", why: "Calling <code>f()</code> also runs its <code>print(\"A\")</code>." },
        { out: "A", why: "The returned B is printed by the outer <code>print</code>." },
        { out: "B\nA", why: "A is printed while the function runs, before it returns." },
      ],
    },
    {
      q: "What does this print?",
      code: `def g(x):\n    x = x + 1\n\nprint(g(1))`,
      options: [
        ok({ out: "None", why: "<code>g</code> changes its own <code>x</code> but returns nothing." }),
        { out: "2", why: "Without a <code>return</code>, the 2 never leaves the function." },
        { out: "1", why: "The function returns nothing, so it’s <code>None</code>." },
        { t: "An error", why: "This is valid; it just returns <code>None</code>." },
      ],
    },
    {
      q: "Which statement is true?",
      options: [
        ok({ t: "A function’s code runs only when the function is called", why: "<code>def</code> only defines it." }),
        { t: "<code>def</code> runs the function immediately", why: "<code>def</code> only defines it. A call runs it." },
        { t: "A function must have at least one parameter", why: "Empty brackets are fine." },
        { t: "<code>return</code> and <code>print</code> do the same thing", why: "<code>print</code> shows, <code>return</code> hands a value back." },
      ],
    },
    {
      q: "What does this print?",
      code: `def shout(word):\n    return f"{word}!"\n\nmsg = shout("hey") + shout("you")\nprint(msg)`,
      options: [
        ok({ out: "hey!you!", why: "Both returned strings are joined, with no space added." }),
        { out: "hey! you!", why: "<code>+</code> joins strings without adding a space." },
        { out: "None", why: "<code>shout</code> returns a string." },
        { t: "An error", why: "Joining two strings with <code>+</code> is fine." },
      ],
    },
  ],
});

/* ====================================================================== */
/* 03  Conditions                                                          */
/* ====================================================================== */
chapter({
  id: "conditions",
  number: "03",
  title: "Conditions",
  tagline: "Teach your code to make decisions.",
  color: "orange",
  minutes: 20,
  why: `
    <p>Real programs react to what happens. <em>Is the password long enough? Is the cart empty? Is the visitor old enough?</em></p>
    <p>In this chapter your code learns to ask questions and choose what to do based on the answer.</p>`,
  outcomes: [
    "Compare values and get <code>True</code> or <code>False</code>",
    "Choose between two paths with <code>if</code> and <code>else</code>",
    "Handle more cases with <code>elif</code>",
    "Combine conditions with <code>and</code>, <code>or</code> and <code>not</code>",
  ],
  flow: [
    intro("conditions"),

    {
      id: "conditions-compare",
      kind: "learn",
      title: "True, False and comparisons",
      introduces: ["True", "False", "==", "!=", "<", ">", "<=", ">="],
      summary: `Comparisons (<code>== != &lt; &gt; &lt;= &gt;=</code>) give <code>True</code> or <code>False</code>. One <code>=</code> stores, two <code>==</code> compare.`,
      body: `
        <p>Python has a special kind of value for yes-or-no answers: <code>True</code> and <code>False</code>, with a capital first letter. They’re called <strong>booleans</strong>.</p>
        <p>You get them by comparing values:</p>
        <ul class="op-list">
          <li><code>==</code><span>equal to</span></li>
          <li><code>!=</code><span>not equal to</span></li>
          <li><code>&lt;</code><span>less than</span></li>
          <li><code>&gt;</code><span>greater than</span></li>
          <li><code>&lt;=</code><span>less than or equal to</span></li>
          <li><code>&gt;=</code><span>greater than or equal to</span></li>
        </ul>
        <p>Careful: one <code>=</code> <em>stores</em> a value, two <code>==</code> <em>compare</em> two values. Mixing them up is the most common beginner bug.</p>
        <p>A comparison is a value like any other: you can print it, store it, or <code>return</code> it.</p>`,
      example:
`age = 20
print(age >= 18)        # True
print(age == 30)        # False
print("cat" != "dog")   # True

is_adult = age >= 18
print(is_adult)         # True`,
      questions: [
        {
          q: "What does this print?",
          code: `print(5 >= 5)`,
          options: [
            ok({ out: "True", why: "5 equals 5, and <code>&gt;=</code> means greater than <em>or equal to</em>." }),
            { out: "False", why: "<code>5 &gt; 5</code> would be False, but <code>&gt;=</code> includes equal." },
            { out: "5", why: "A comparison gives <code>True</code> or <code>False</code>, not a number." },
            { t: "An error", why: "Comparing two numbers is valid." },
          ],
        },
        {
          q: "Which checks whether <code>age</code> is exactly 18?",
          options: [
            ok({ t: "<code>age == 18</code>", why: "Two equals signs compare." }),
            { t: "<code>age = 18</code>", why: "One <code>=</code> stores 18 in <code>age</code>. It doesn’t compare anything." },
            { t: "<code>age === 18</code>", why: "That’s JavaScript. Python uses <code>==</code>." },
            { t: "<code>age =&gt; 18</code>", why: "That isn’t a Python operator. <code>&gt;=</code> means greater than or equal to." },
          ],
        },
      ],
    },

    {
      id: "conditions-adult",
      kind: "task",
      type: "write",
      title: "Age check",
      xp: 20,
      tip: `Test the edges. 17, 18 and 19 are where bugs like to hide.`,
      mission: `
        <p>Write <code>is_adult(age)</code>. It should return <code>True</code> if <code>age</code> is 18 or more, and <code>False</code> otherwise.</p>`,
      starter:
`def is_adult(age):
    pass


print(is_adult(20))
`,
      tests: [
        returns("is_adult(20)", "True"),
        returns("is_adult(18)", "True"),
        returns("is_adult(17)", "False"),
        returns("is_adult(5)", "False"),
      ],
      hints: [
        `A comparison already <em>is</em> <code>True</code> or <code>False</code>, so you can return it directly.`,
        `<code>return age &gt;= 18</code>. “18 or more” includes 18 itself, so use <code>&gt;=</code>, not <code>&gt;</code>.`,
      ],
      solution:
`def is_adult(age):
    return age >= 18


print(is_adult(20))
`,
    },

    {
      id: "conditions-if",
      kind: "learn",
      title: "if and else",
      introduces: ["if", "else"],
      summary: `<code>if condition:</code> runs its indented block only when the condition is True. <code>else:</code> runs otherwise. Exactly one of them runs.`,
      body: `
        <p><code>if</code> runs a block of code <strong>only when</strong> a condition is True. Like <code>def</code>, the line ends with a colon and the block underneath is indented.</p>
        <p>Add <code>else</code> for what should happen otherwise. Exactly one of the two blocks runs, never both.</p>
        <p>Inside a function, you can <code>return</code> a different value in each block.</p>`,
      example:
`temperature = 25

if temperature > 20:
    print("T-shirt weather")
else:
    print("Bring a jacket")

def sign(n):
    if n < 0:
        return "negative"
    else:
        return "not negative"

print(sign(-4))     # negative`,
      questions: [
        {
          q: "What does this print?",
          code: `temp = 10\nif temp > 20:\n    print("warm")\nelse:\n    print("cold")\nprint("done")`,
          options: [
            ok({ out: "cold\ndone", why: "10 &gt; 20 is False, so the <code>else</code> block runs. The last line isn’t indented, so it always runs." }),
            { out: "cold", why: "The last line isn’t part of the <code>else</code> block, so it runs too." },
            { out: "warm\ndone", why: "10 isn’t greater than 20." },
            { out: "warm\ncold\ndone", why: "Only one of the two blocks ever runs." },
          ],
        },
        {
          q: "What’s wrong with this code?",
          code: `if score > 50\n    print("pass")`,
          options: [
            ok({ t: "The colon after the condition is missing", why: "<code>if</code> lines end with <code>:</code>, just like <code>def</code>." }),
            { t: "<code>score</code> must be in quotes", why: "<code>score</code> is a variable, so no quotes." },
            { t: "<code>print</code> shouldn’t be indented", why: "It should be: it belongs to the <code>if</code>." },
            { t: "Nothing", why: "Look at the end of the first line." },
          ],
        },
      ],
    },

    {
      id: "conditions-even",
      kind: "task",
      type: "write",
      title: "Even or odd",
      xp: 25,
      tip: `Remember <code>%</code> from chapter 1? <code>n % 2</code> is the remainder after dividing by 2. For even numbers, it’s 0.`,
      mission: `
        <p>Write <code>even_or_odd(n)</code>. It should return the string <code>"even"</code> if <code>n</code> is even, and <code>"odd"</code> otherwise.</p>`,
      starter:
`def even_or_odd(n):
    pass


print(even_or_odd(4))
`,
      tests: [
        returns("even_or_odd(4)", py("even")),
        returns("even_or_odd(7)", py("odd")),
        returns("even_or_odd(0)", py("even")),
        returns("even_or_odd(13)", py("odd")),
        returns("even_or_odd(100)", py("even")),
      ],
      hints: [
        `A number is even when <code>n % 2 == 0</code>. Use that as the condition after <code>if</code>.`,
        `Inside the <code>if</code>: <code>return "even"</code>. Under <code>else:</code>: <code>return "odd"</code>. Both are strings, so they need quotes.`,
      ],
      solution:
`def even_or_odd(n):
    if n % 2 == 0:
        return "even"
    else:
        return "odd"


print(even_or_odd(4))
`,
    },

    {
      id: "conditions-elif",
      kind: "learn",
      title: "elif: more than two paths",
      introduces: ["elif"],
      summary: `<code>if</code> / <code>elif</code> / <code>else</code> are checked from top to bottom, and only the first block that’s True runs. Order matters.`,
      body: `
        <p>When there are more than two options, add <code>elif</code> (short for “else if”) between <code>if</code> and <code>else</code>. You can have as many as you need.</p>
        <p>Python checks the conditions <strong>from top to bottom</strong> and runs only the <strong>first</strong> block that’s True. Everything after that is skipped, even if it would also be True.</p>
        <p>So order matters: put the most specific checks first.</p>`,
      example:
`def describe(temp):
    if temp > 30:
        return "hot"
    elif temp > 15:
        return "nice"
    elif temp > 0:
        return "chilly"
    else:
        return "freezing"

print(describe(31))   # hot
print(describe(20))   # nice
print(describe(-5))   # freezing`,
      questions: [
        {
          q: "What does this print?",
          code: `score = 85\nif score >= 50:\n    print("pass")\nelif score >= 80:\n    print("great")\nelse:\n    print("fail")`,
          options: [
            ok({ out: "pass", why: "85 &gt;= 50 is True, so the first block runs and the rest are skipped. To get “great”, the &gt;= 80 check must come first." }),
            { out: "great", why: "Python stops at the first True condition, and that’s &gt;= 50." },
            { out: "pass\ngreat", why: "Only one block in an if/elif/else chain runs." },
            { out: "fail", why: "<code>else</code> only runs when every condition above it is False." },
          ],
        },
        {
          q: "When does the <code>else</code> block run?",
          options: [
            ok({ t: "When none of the conditions above it are True", why: "It’s the fallback." }),
            { t: "Always, after the other blocks", why: "Only one block in the chain runs." },
            { t: "Whenever the last <code>elif</code> is False", why: "Every condition above it must be False, not just the last one." },
            { t: "Never, if there is an <code>elif</code>", why: "<code>else</code> still works as the fallback." },
          ],
        },
      ],
    },

    {
      id: "conditions-ticket",
      kind: "task",
      type: "write",
      title: "Ticket booth",
      xp: 30,
      tip: `Read the rules carefully: “under 12” and “65 or older” tell you whether 12 and 65 themselves count.`,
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
    pass


print(ticket_price(8))
`,
      tests: [
        returns("ticket_price(8)", "5"),
        returns("ticket_price(11)", "5"),
        returns("ticket_price(12)", "12"),
        returns("ticket_price(40)", "12"),
        returns("ticket_price(64)", "12"),
        returns("ticket_price(65)", "7"),
        returns("ticket_price(90)", "7"),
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


print(ticket_price(8))
`,
    },

    {
      id: "conditions-logic",
      kind: "learn",
      title: "and, or, not",
      introduces: ["and", "or", "not"],
      summary: `<code>a and b</code>: both must be True. <code>a or b</code>: at least one must be True. <code>not a</code> flips True and False. Write a full comparison on each side.`,
      body: `
        <p>Sometimes one condition isn’t enough. Combine them:</p>
        <ul class="op-list">
          <li><code>a and b</code><span>True only if <strong>both</strong> are True</span></li>
          <li><code>a or b</code><span>True if <strong>at least one</strong> is True</span></li>
          <li><code>not a</code><span>flips True to False, and False to True</span></li>
        </ul>
        <p>Write a full comparison on each side: <code>age &gt;= 13 and age &lt;= 19</code>. Writing <code>age &gt;= 13 and &lt;= 19</code> is an error.</p>`,
      example:
`age = 25
has_ticket = True

if age >= 18 and has_ticket:
    print("Come in!")

is_weekend = False
if not is_weekend:
    print("Back to work")

day = "Sunday"
if day == "Saturday" or day == "Sunday":
    print("Weekend!")`,
      questions: [
        {
          q: "What does this print?",
          code: `age = 20\nhas_ticket = False\nprint(age >= 18 and has_ticket)`,
          options: [
            ok({ out: "False", why: "<code>and</code> needs both sides to be True, and <code>has_ticket</code> is False." }),
            { out: "True", why: "The age check is True, but <code>and</code> needs both sides." },
            { out: "20", why: "The result of <code>and</code> here is True or False." },
            { t: "An error", why: "Combining two booleans with <code>and</code> is valid." },
          ],
        },
        {
          q: "Which condition is True when <code>x</code> is between 1 and 10 (including 1 and 10)?",
          options: [
            ok({ t: "<code>x &gt;= 1 and x &lt;= 10</code>", why: "Both comparisons must hold." }),
            { t: "<code>x &gt;= 1 or x &lt;= 10</code>", why: "With <code>or</code>, almost every number passes. 500 is &gt;= 1, for example." },
            { t: "<code>x &gt;= 1 and &lt;= 10</code>", why: "Each side needs a full comparison, so this is an error." },
            { t: "<code>not x &gt; 10</code>", why: "This also lets through 0 and negative numbers." },
          ],
        },
      ],
    },

    {
      id: "conditions-ride",
      kind: "task",
      type: "fix",
      title: "Roller coaster gate",
      xp: 25,
      tip: `Read the rule out loud: “at least 120 cm <strong>and</strong> at least 8 years old”. The code should say the same thing.`,
      mission: `
        <p>Riders must be <strong>at least 120 cm tall</strong> and <strong>at least 8 years old</strong>. <code>can_ride(height, age)</code> should return <code>True</code> or <code>False</code>.</p>
        <p>Right now some kids are let on who shouldn’t be, and some are turned away who should be allowed. There are <strong>two bugs</strong>.</p>`,
      starter:
`def can_ride(height, age):
    if height > 120 or age >= 8:
        return True
    else:
        return False


print(can_ride(120, 8))   # should be True
print(can_ride(150, 6))   # should be False
`,
      tests: [
        returns("can_ride(120, 8)", "True"),
        returns("can_ride(150, 6)", "False"),
        returns("can_ride(110, 10)", "False"),
        returns("can_ride(121, 9)", "True"),
        returns("can_ride(119, 30)", "False"),
      ],
      hints: [
        `Both rules must be met. Which do you need: <code>and</code> or <code>or</code>?`,
        `“At least 120” includes 120 itself, so the height check needs <code>&gt;=</code> too.`,
      ],
      solution:
`def can_ride(height, age):
    if height >= 120 and age >= 8:
        return True
    else:
        return False


print(can_ride(120, 8))   # should be True
print(can_ride(150, 6))   # should be False
`,
    },

    recap("conditions"),

    {
      id: "conditions-quiz",
      kind: "quiz",
      title: "Chapter quiz",
      questions: [
        {
          q: "What does this print?",
          code: `x = 7\nif x > 10:\n    print("big")\nelif x > 5:\n    print("medium")\nelse:\n    print("small")`,
          options: [
            ok({ out: "medium", why: "7 isn’t &gt; 10, but it is &gt; 5." }),
            { out: "small", why: "The <code>elif</code> is True, so <code>else</code> never runs." },
            { out: "big", why: "7 isn’t greater than 10." },
            { out: "medium\nsmall", why: "Only one block runs." },
          ],
        },
        {
          q: "What does this print?",
          code: `name = "Ada"\nprint(name == "ada")`,
          options: [
            ok({ out: "False", why: "Comparing text is case-sensitive: “A” and “a” are different characters." }),
            { out: "True", why: "Python compares the text character by character, and “A” isn’t “a”." },
            { out: "Ada", why: "A comparison gives True or False." },
            { t: "An error", why: "Comparing two strings is valid." },
          ],
        },
        {
          q: "You want to print “teen” for ages 13 to 19. Which <code>if</code> line works?",
          options: [
            ok({ t: "<code>if age &gt;= 13 and age &lt;= 19:</code>", why: "Both conditions must hold." }),
            { t: "<code>if age &gt;= 13 or age &lt;= 19:</code>", why: "With <code>or</code>, every age passes." },
            { t: "<code>if age &gt;= 13 and &lt;= 19:</code>", why: "Each side needs a full comparison." },
            { t: "<code>if age = 13 and age = 19:</code>", why: "<code>=</code> stores. And no age can be both 13 and 19." },
          ],
        },
        {
          q: "What does this print?",
          code: `def check(n):\n    if n > 0:\n        return "positive"\n    return "not positive"\n\nprint(check(5))\nprint(check(-1))`,
          options: [
            ok({ out: "positive\nnot positive", why: "<code>return</code> ends the function, so for 5 the second <code>return</code> never runs. No <code>else</code> needed." }),
            { out: "positive\npositive", why: "For −1 the <code>if</code> is False, so it reaches the last line." },
            { out: "not positive\nnot positive", why: "For 5 the function returns early, inside the <code>if</code>." },
            { t: "An error", why: "A function can have more than one <code>return</code>." },
          ],
        },
        {
          q: "What does this print?",
          code: `print(10 != 10)`,
          options: [
            ok({ out: "False", why: "<code>!=</code> asks “are they different?” They aren’t." }),
            { out: "True", why: "<code>!=</code> means “not equal”, and 10 equals 10." },
            { out: "0", why: "Comparisons give True or False." },
            { t: "An error", why: "<code>!=</code> is a normal comparison." },
          ],
        },
        {
          q: "What does this print?",
          code: `x = 4\nif x % 2 == 0 and x > 3:\n    print("yes")\nelse:\n    print("no")`,
          options: [
            ok({ out: "yes", why: "4 is even and greater than 3, so both sides are True." }),
            { out: "no", why: "4 % 2 is 0, and 4 &gt; 3. Both sides are True." },
            { out: "yes\nno", why: "Only one block runs." },
            { t: "An error", why: "Combining <code>%</code>, <code>==</code> and <code>and</code> is valid." },
          ],
        },
      ],
    },

    {
      id: "conditions-boss",
      kind: "task",
      type: "write",
      boss: true,
      title: "Grade machine",
      xp: 50,
      tip: `Write down a few scores and the grade you expect for each, especially the edges like 90, 89 and 100. Then check your code against them.`,
      mission: `
        <p>Write <code>grade(score)</code> that turns a test score into a letter:</p>
        <ul class="rules">
          <li><span>90 to 100</span><strong>"A"</strong></li>
          <li><span>80 to 89</span><strong>"B"</strong></li>
          <li><span>70 to 79</span><strong>"C"</strong></li>
          <li><span>60 to 69</span><strong>"D"</strong></li>
          <li><span>0 to 59</span><strong>"F"</strong></li>
          <li><span>Below 0 or above 100</span><strong>"invalid"</strong></li>
        </ul>`,
      starter:
`def grade(score):
    pass


print(grade(85))
`,
      tests: [
        returns("grade(95)", py("A")),
        returns("grade(90)", py("A")),
        returns("grade(100)", py("A")),
        returns("grade(89)", py("B")),
        returns("grade(75)", py("C")),
        returns("grade(60)", py("D")),
        returns("grade(59)", py("F")),
        returns("grade(0)", py("F")),
        returns("grade(101)", py("invalid")),
        returns("grade(-5)", py("invalid")),
      ],
      hints: [
        `Handle the invalid scores <em>first</em>: <code>if score &lt; 0 or score &gt; 100:</code>. Then go from the top grade down with <code>elif</code>.`,
        `Only the first True block runs. So once you’ve checked <code>score &gt;= 90</code>, the next check can simply be <code>elif score &gt;= 80:</code>, because scores of 90 or more never get that far.`,
      ],
      solution:
`def grade(score):
    if score < 0 or score > 100:
        return "invalid"
    elif score >= 90:
        return "A"
    elif score >= 80:
        return "B"
    elif score >= 70:
        return "C"
    elif score >= 60:
        return "D"
    else:
        return "F"


print(grade(85))
`,
    },
  ],
  skipTest: [
    {
      q: "What does this print?",
      code: `x = 15\nif x > 10 and x < 20:\n    print("in")\nelse:\n    print("out")`,
      options: [
        ok({ out: "in", why: "15 is both &gt; 10 and &lt; 20." }),
        { out: "out", why: "Both conditions are True for 15." },
        { out: "in\nout", why: "Only one block runs." },
        { t: "An error", why: "This is valid." },
      ],
    },
    {
      q: "What does this print?",
      code: `n = 30\nif n > 10:\n    print("A")\nelif n > 20:\n    print("B")\nelse:\n    print("C")`,
      options: [
        ok({ out: "A", why: "The first True condition wins, even though n &gt; 20 is also True." }),
        { out: "B", why: "Python stops at the first True condition: n &gt; 10." },
        { out: "A\nB", why: "Only one block in the chain runs." },
        { out: "C", why: "Both conditions are True, so <code>else</code> doesn’t run." },
      ],
    },
    {
      q: "What does this print?",
      code: `print("b" != "B")`,
      options: [
        ok({ out: "True", why: "Text comparisons are case-sensitive, so they are different." }),
        { out: "False", why: "Lowercase and uppercase letters are different characters." },
        { out: "b", why: "A comparison gives True or False." },
        { t: "An error", why: "This is a valid comparison." },
      ],
    },
    {
      q: "What happens with <code>if age = 18:</code>?",
      options: [
        ok({ t: "Python stops with a SyntaxError", why: "A condition needs <code>==</code>. A single <code>=</code> isn’t allowed there." }),
        { t: "It checks whether age is 18", why: "That needs <code>==</code>." },
        { t: "It sets age to 18 and runs the block", why: "Python doesn’t allow that. It’s a SyntaxError." },
        { t: "It is always True", why: "It doesn’t run at all. It’s a SyntaxError." },
      ],
    },
    {
      q: "What does this print?",
      code: `def size(n):\n    if n >= 10:\n        return "big"\n    return "small"\n\nprint(size(10))`,
      options: [
        ok({ out: "big", why: "10 &gt;= 10 is True, so it returns “big” and stops." }),
        { out: "small", why: "<code>&gt;=</code> includes 10." },
        { out: "big\nsmall", why: "<code>return</code> ends the function." },
        { out: "None", why: "Both paths return something." },
      ],
    },
  ],
});

/* ====================================================================== */
/* 04  Lists                                                               */
/* ====================================================================== */
chapter({
  id: "lists",
  number: "04",
  title: "Lists",
  tagline: "Keep many values together, in order.",
  color: "cyan",
  minutes: 15,
  why: `
    <p>A shopping cart, a playlist, the scores in a game: most real data comes in groups. A <strong>list</strong> keeps many values under one name, in order.</p>
    <p>Lists are also what you’ll loop over in the next chapter, so this one sets you up for that.</p>`,
  outcomes: [
    "Create lists and count their items with <code>len()</code>",
    "Get and change items by their position (index)",
    "Add items with <code>.append()</code> and check what’s in a list with <code>in</code>",
  ],
  flow: [
    intro("lists"),

    {
      id: "lists-basics",
      kind: "learn",
      title: "Making a list",
      introduces: ["[]", "len"],
      summary: `<code>[a, b, c]</code> makes a list, and <code>[]</code> is an empty one. <code>len(x)</code> counts the items in a list, or the characters in a string.`,
      body: `
        <p>A list is written with square brackets, with the items separated by commas. It can hold any values: strings, numbers, or a mix. <code>[]</code> is an empty list.</p>
        <p><code>len()</code> tells you how many items a list has. It works on strings too, where it counts the characters.</p>
        <p>A list is a value like any other, so you can store it in a variable, pass it to a function and return it.</p>`,
      example:
`fruits = ["apple", "banana", "cherry"]
prices = [3, 5, 2]
empty = []

print(fruits)         # ['apple', 'banana', 'cherry']
print(len(fruits))    # 3
print(len(empty))     # 0
print(len("hello"))   # 5`,
      questions: [
        {
          q: "What does this print?",
          code: `print(len(["a", "b", "c", "d"]))`,
          options: [
            ok({ out: "4", why: "<code>len</code> counts the items, just as you would: 4." }),
            { out: "3", why: "<code>len</code> counts all the items: there are 4." },
            { out: "d", why: "<code>len</code> gives a count, not an item." },
            { t: "An error", why: "<code>len</code> works on lists." },
          ],
        },
        {
          q: "Which one is a list of three numbers?",
          options: [
            ok({ t: "<code>[1, 2, 3]</code>", why: "Square brackets, with commas between the items." }),
            { t: "<code>(1, 2, 3)</code>", why: "Round brackets make something else, not a list. Lists use square brackets." },
            { t: `<code>"1, 2, 3"</code>`, why: "That’s a single string." },
            { t: "<code>[1 2 3]</code>", why: "The items need commas between them." },
          ],
        },
      ],
    },

    {
      id: "lists-index",
      kind: "learn",
      title: "Indexes: items by position",
      introduces: [],
      summary: `<code>items[0]</code> is the first item and <code>items[-1]</code> the last. Indexes go from 0 to <code>len(items) - 1</code>. <code>items[i] = x</code> replaces an item.`,
      body: `
        <p>Each item in a list has a position, called its <strong>index</strong>. Python starts counting at <strong>0</strong>: the first item is <code>fruits[0]</code> and the second is <code>fruits[1]</code>.</p>
        <p>Negative indexes count from the end: <code>fruits[-1]</code> is the last item, <code>fruits[-2]</code> the one before it.</p>
        <p>Asking for an index that doesn’t exist gives an <strong>IndexError</strong>. A list of 3 items has the indexes 0, 1 and 2, so <code>fruits[3]</code> fails.</p>
        <p>You can also replace an item: <code>fruits[1] = "kiwi"</code>.</p>`,
      example:
`fruits = ["apple", "banana", "cherry"]

print(fruits[0])     # apple
print(fruits[2])     # cherry
print(fruits[-1])    # cherry (the last one)

fruits[1] = "kiwi"
print(fruits)        # ['apple', 'kiwi', 'cherry']`,
      questions: [
        {
          q: "What does this print?",
          code: `colors = ["red", "green", "blue"]\nprint(colors[1])`,
          options: [
            ok({ out: "green", why: "Index 1 is the second item, because counting starts at 0." }),
            { out: "red", why: "That’s index 0. Python starts counting at 0." },
            { out: "blue", why: "That’s index 2." },
            { t: "An error", why: "Index 1 exists in a list of three items." },
          ],
        },
        {
          q: "What happens here?",
          code: `colors = ["red", "green", "blue"]\nprint(colors[3])`,
          options: [
            ok({ t: "It crashes with an <strong>IndexError</strong>", why: "Three items have the indexes 0, 1 and 2. There’s no index 3." }),
            { out: "blue", why: "blue is at index 2. Index 3 doesn’t exist." },
            { out: "red", why: "Python doesn’t wrap around to the start." },
            { out: "None", why: "Python stops with an error instead." },
          ],
        },
      ],
    },

    {
      id: "lists-ends",
      kind: "task",
      type: "write",
      title: "First and last",
      xp: 25,
      tip: `<code>[-1]</code> always means “the last item”, however long the list is.`,
      mission: `
        <p>Write two functions:</p>
        <ul class="rules">
          <li><span><code>first_item(items)</code></span><strong>returns the first item</strong></li>
          <li><span><code>last_item(items)</code></span><strong>returns the last item</strong></li>
        </ul>
        <p>They should work for a list of any length (with at least one item).</p>`,
      starter:
`def first_item(items):
    pass


def last_item(items):
    pass


print(first_item(["a", "b", "c"]))
print(last_item(["a", "b", "c"]))
`,
      tests: [
        returns(`first_item(["a", "b", "c"])`, py("a")),
        returns("first_item([7])", "7"),
        returns(`last_item(["a", "b", "c"])`, py("c")),
        returns("last_item([1, 2, 3, 4, 5])", "5"),
        returns("last_item([7])", "7"),
      ],
      hints: [
        `The first item is always at index <code>0</code>: <code>return items[0]</code>.`,
        `For the last item, use <code>items[-1]</code>. It works for any length, so you don’t need <code>len()</code>.`,
      ],
      solution:
`def first_item(items):
    return items[0]


def last_item(items):
    return items[-1]


print(first_item(["a", "b", "c"]))
print(last_item(["a", "b", "c"]))
`,
    },

    {
      id: "lists-change",
      kind: "learn",
      title: "Growing lists and checking with in",
      introduces: [".append", "in"],
      summary: `<code>items.append(x)</code> adds <code>x</code> to the end. <code>x in items</code> and <code>x not in items</code> give True or False.`,
      body: `
        <p>Lists can grow. <code>.append(x)</code> adds <code>x</code> to the <strong>end</strong> of a list. The dot means <code>append</code> belongs to the list: it’s a function attached to a value, which is called a <strong>method</strong>.</p>
        <p><code>in</code> checks whether a value is in a list and gives <code>True</code> or <code>False</code>, which makes it perfect for an <code>if</code>. <code>not in</code> is the opposite.</p>
        <p>Note: <code>.append()</code> changes the list itself and returns <code>None</code>. Write <code>cart.append("milk")</code> on its own line, not <code>cart = cart.append("milk")</code>.</p>`,
      example:
`cart = ["milk"]
cart.append("eggs")
cart.append("bread")
print(cart)              # ['milk', 'eggs', 'bread']

print("eggs" in cart)    # True
print("tea" in cart)     # False

if "tea" not in cart:
    cart.append("tea")
print(len(cart))         # 4`,
      questions: [
        {
          q: "What does this print?",
          code: `nums = [1, 2]\nnums.append(3)\nnums.append(1)\nprint(nums)`,
          options: [
            ok({ out: "[1, 2, 3, 1]", why: "Each <code>.append()</code> adds to the end, duplicates included." }),
            { out: "[1, 2, 3]", why: "<code>.append()</code> doesn’t check for duplicates." },
            { out: "[1, 1, 2, 3]", why: "<code>.append()</code> always adds to the end. It doesn’t sort." },
            { out: "None", why: "The list itself is printed, not what <code>.append()</code> returned." },
          ],
        },
        {
          q: "What does this print?",
          code: `pets = ["cat", "dog"]\nprint("Dog" in pets)`,
          options: [
            ok({ out: "False", why: "“Dog” with a capital D isn’t the same string as “dog”." }),
            { out: "True", why: "Text is case-sensitive, so “Dog” isn’t in the list." },
            { out: "1", why: "<code>in</code> gives True or False, not a position." },
            { t: "An error", why: "<code>in</code> works on any list." },
          ],
        },
      ],
    },

    {
      id: "lists-unique",
      kind: "task",
      type: "write",
      title: "No duplicates",
      xp: 25,
      tip: `Indentation decides what belongs to the <code>if</code>. The <code>return</code> should run in both cases, so it goes after the <code>if</code>, not inside it.`,
      mission: `
        <p>Write <code>add_unique(items, new_item)</code>. If <code>new_item</code> isn’t in the list yet, append it. Then return the list.</p>
        <p><code>add_unique(["milk"], "eggs")</code> returns <code>['milk', 'eggs']</code>, but <code>add_unique(["milk"], "milk")</code> returns <code>['milk']</code>.</p>`,
      starter:
`def add_unique(items, new_item):
    pass


print(add_unique(["milk"], "eggs"))
`,
      tests: [
        returns(`add_unique(["milk"], "eggs")`, `["milk", "eggs"]`, `['milk', 'eggs']`),
        returns(`add_unique(["milk", "eggs"], "milk")`, `["milk", "eggs"]`, `['milk', 'eggs']`),
        returns(`add_unique([], "tea")`, `["tea"]`, `['tea']`),
        returns("add_unique([1, 2], 2)", "[1, 2]"),
      ],
      hints: [
        `Check first: <code>if new_item not in items:</code>.`,
        `Inside the <code>if</code>: <code>items.append(new_item)</code>. Then, after the <code>if</code> (one indent less), <code>return items</code>.`,
      ],
      solution:
`def add_unique(items, new_item):
    if new_item not in items:
        items.append(new_item)
    return items


print(add_unique(["milk"], "eggs"))
`,
    },

    {
      id: "lists-podium",
      kind: "task",
      type: "fix",
      title: "Podium mix-up",
      xp: 25,
      tip: `When the wrong item comes out of a list, check the index first. Off-by-one mistakes are the most common list bug there is.`,
      mission: `
        <p><code>results</code> is a list of runners, fastest first. <code>podium(results)</code> should return the top three, like this:</p>
        <pre class="output-sample">Gold: Ana, Silver: Ben, Bronze: Cy</pre>
        <p>Right now it names the wrong runners, and it crashes when there are exactly three. Fix the indexes.</p>`,
      starter:
`def podium(results):
    gold = results[1]
    silver = results[2]
    bronze = results[3]
    return f"Gold: {gold}, Silver: {silver}, Bronze: {bronze}"


print(podium(["Ana", "Ben", "Cy", "Dee"]))
`,
      tests: [
        returns(`podium(["Ana", "Ben", "Cy", "Dee"])`, py("Gold: Ana, Silver: Ben, Bronze: Cy")),
        returns(`podium(["X", "Y", "Z"])`, py("Gold: X, Silver: Y, Bronze: Z")),
        returns(`podium(["P", "Q", "R", "S", "T"])`, py("Gold: P, Silver: Q, Bronze: R")),
      ],
      hints: [
        `Run it. Ana, the winner, isn’t on the podium at all. Which index does the first item have?`,
        `Shift every index down by one: <code>results[0]</code>, <code>results[1]</code> and <code>results[2]</code>.`,
      ],
      solution:
`def podium(results):
    gold = results[0]
    silver = results[1]
    bronze = results[2]
    return f"Gold: {gold}, Silver: {silver}, Bronze: {bronze}"


print(podium(["Ana", "Ben", "Cy", "Dee"]))
`,
    },

    recap("lists"),

    {
      id: "lists-quiz",
      kind: "quiz",
      title: "Chapter quiz",
      questions: [
        {
          q: "What does this print?",
          code: `items = [10, 20, 30]\nprint(items[-1] + items[0])`,
          options: [
            ok({ out: "40", why: "The last item (30) plus the first (10)." }),
            { out: "50", why: "<code>items[-1]</code> is the last item, 30." },
            { out: "30", why: "Both items are added together." },
            { t: "An error", why: "Both indexes exist." },
          ],
        },
        {
          q: "What does this print?",
          code: `nums = [5, 8, 2]\nnums[0] = 1\nprint(nums)`,
          options: [
            ok({ out: "[1, 8, 2]", why: "Index 0, the first item, is replaced." }),
            { out: "[5, 1, 2]", why: "Index 0 is the first item, not the second." },
            { out: "[1, 5, 8, 2]", why: "Assigning to an index replaces the item. It doesn’t insert a new one." },
            { out: "1", why: "The whole list is printed." },
          ],
        },
        {
          q: "What does this print?",
          code: `letters = ["a", "b"]\nletters.append("c")\nprint(len(letters))`,
          options: [
            ok({ out: "3", why: "After <code>.append()</code> there are three items." }),
            { out: "2", why: "<code>.append()</code> changed the list before <code>len</code> counted it." },
            { out: "c", why: "<code>len</code> counts the items." },
            { out: "[a, b, c]", why: "<code>len</code> gives a number." },
          ],
        },
        {
          q: "A list has 6 items. What is the index of the last one?",
          options: [
            ok({ t: "<code>5</code>", why: "Indexes go from 0 to 5. That’s always <code>len - 1</code>." }),
            { t: "<code>6</code>", why: "Counting starts at 0, so the last index is 5." },
            { t: "<code>-6</code>", why: "<code>-6</code> is the <em>first</em> item, counting back from the end. The last is <code>-1</code> or 5." },
            { t: "<code>0</code>", why: "0 is the first item." },
          ],
        },
        {
          q: "What does this print?",
          code: `cart = ["tea"]\nresult = cart.append("milk")\nprint(result)`,
          options: [
            ok({ out: "None", why: "<code>.append()</code> changes the list and returns <code>None</code>." }),
            { out: "['tea', 'milk']", why: "That’s what <code>cart</code> is now, but <code>result</code> holds what <code>.append()</code> returned: <code>None</code>." },
            { out: "milk", why: "<code>.append()</code> doesn’t return the added item." },
            { t: "An error", why: "This runs fine. It just isn’t useful." },
          ],
        },
        {
          q: "What does this print?",
          code: `names = ["Ana", "Bo"]\nif "Cy" not in names:\n    names.append("Cy")\nprint(names)`,
          options: [
            ok({ out: "['Ana', 'Bo', 'Cy']", why: "“Cy” wasn’t in the list, so it was appended." }),
            { out: "['Ana', 'Bo']", why: "<code>not in</code> is True here, so the append runs." },
            { out: "['Cy', 'Ana', 'Bo']", why: "<code>.append()</code> adds to the end." },
            { out: "True", why: "The list is printed, not the condition." },
          ],
        },
      ],
    },

    {
      id: "lists-boss",
      kind: "task",
      type: "write",
      boss: true,
      title: "Playlist manager",
      xp: 50,
      tip: `An empty list has no index 0, so <code>[][0]</code> crashes. Check for an empty playlist <em>before</em> you use an index.`,
      mission: `
        <p>Write three functions for a music app:</p>
        <ul class="rules">
          <li><span><code>add_song(playlist, song)</code></span><strong>append if new, return the playlist</strong></li>
          <li><span><code>now_playing(playlist)</code></span><strong>"Now playing: &lt;first song&gt;"</strong></li>
          <li><span><code>playlist_info(playlist)</code></span><strong>"3 songs, ends with &lt;last song&gt;"</strong></li>
        </ul>
        <p>For an empty playlist, <code>now_playing</code> returns <code>"Playlist is empty"</code> and <code>playlist_info</code> returns <code>"0 songs"</code>.</p>`,
      starter:
`def add_song(playlist, song):
    pass


def now_playing(playlist):
    pass


def playlist_info(playlist):
    pass


songs = ["Intro", "Hey"]
print(add_song(songs, "Outro"))
print(now_playing(songs))
print(playlist_info(songs))
`,
      tests: [
        returns(`add_song(["Intro"], "Outro")`, `["Intro", "Outro"]`, `['Intro', 'Outro']`),
        returns(`add_song(["Intro"], "Intro")`, `["Intro"]`, `['Intro']`),
        returns(`now_playing(["Hey", "Ho"])`, py("Now playing: Hey")),
        returns(`now_playing([])`, py("Playlist is empty")),
        returns(`playlist_info(["a", "b", "c"])`, py("3 songs, ends with c")),
        returns(`playlist_info([])`, py("0 songs")),
      ],
      hints: [
        `For the empty cases, start with <code>if len(playlist) == 0:</code> and return the special text. Put the normal case after it.`,
        `<code>now_playing</code>: <code>return f"Now playing: {playlist[0]}"</code>. <code>playlist_info</code>: use <code>len(playlist)</code> for the count and <code>playlist[-1]</code> for the last song.`,
      ],
      solution:
`def add_song(playlist, song):
    if song not in playlist:
        playlist.append(song)
    return playlist


def now_playing(playlist):
    if len(playlist) == 0:
        return "Playlist is empty"
    return f"Now playing: {playlist[0]}"


def playlist_info(playlist):
    if len(playlist) == 0:
        return "0 songs"
    return f"{len(playlist)} songs, ends with {playlist[-1]}"


songs = ["Intro", "Hey"]
print(add_song(songs, "Outro"))
print(now_playing(songs))
print(playlist_info(songs))
`,
    },
  ],
  skipTest: [
    {
      q: "What does this print?",
      code: `x = ["a", "b", "c"]\nprint(x[len(x) - 1])`,
      options: [
        ok({ out: "c", why: "<code>len(x) - 1</code> is 2, the last index." }),
        { t: "An IndexError", why: "<code>x[3]</code> would fail, but this is <code>x[2]</code>." },
        { out: "b", why: "<code>len(x)</code> is 3, so the index is 2: the third item." },
        { out: "3", why: "The index is used to get an item from the list." },
      ],
    },
    {
      q: "What does this print?",
      code: `x = [1, 2, 3]\nx[1] = x[0] + x[2]\nprint(x)`,
      options: [
        ok({ out: "[1, 4, 3]", why: "Index 1 becomes 1 + 3." }),
        { out: "[4, 2, 3]", why: "Index 1 is the second item." },
        { out: "[1, 3, 3]", why: "<code>x[0] + x[2]</code> is 1 + 3 = 4." },
        { out: "[1, 2, 3, 4]", why: "Assigning to an index replaces that item." },
      ],
    },
    {
      q: "What does this print?",
      code: `x = ["a"]\nx.append("b")\nprint("b" in x and len(x) == 2)`,
      options: [
        ok({ out: "True", why: "“b” is now in the list, and it has 2 items." }),
        { out: "False", why: "Both parts are True after the append." },
        { out: "2", why: "<code>and</code> of two comparisons gives True or False." },
        { t: "An error", why: "This is valid." },
      ],
    },
    {
      q: "What happens here?",
      code: `print(["a", "b"][2])`,
      options: [
        ok({ t: "It crashes with an <strong>IndexError</strong>", why: "The indexes are only 0 and 1." }),
        { out: "b", why: "<code>b</code> is at index 1." },
        { out: "None", why: "A missing index is an error, not None." },
        { out: "a", why: "Python doesn’t wrap around." },
      ],
    },
    {
      q: "What does this print?",
      code: `nums = [3, 1, 2]\nnums.append(nums[0])\nprint(nums)`,
      options: [
        ok({ out: "[3, 1, 2, 3]", why: "<code>nums[0]</code> is 3, which is appended to the end." }),
        { out: "[3, 1, 2, 0]", why: "The <em>item</em> at index 0 is appended, not the index." },
        { out: "[3, 3, 1, 2]", why: "<code>.append()</code> adds to the end." },
        { out: "None", why: "The list is printed." },
      ],
    },
  ],
});

/* ====================================================================== */
/* 05  Loops                                                               */
/* ====================================================================== */
chapter({
  id: "loops",
  number: "05",
  title: "Loops",
  tagline: "Do it again. And again. Automatically.",
  color: "pink",
  minutes: 25,
  why: `
    <p>Computers are great at repetition. A <strong>loop</strong> runs the same code many times: once for every item in a cart, every song in a playlist, or until something happens.</p>
    <p>This is where your lists and conditions start working together. Loops are where many beginners get stuck, so this chapter has some extra practice.</p>`,
  outcomes: [
    "Run code for every item in a list with <code>for</code>",
    "Add things up and count them with the accumulator pattern",
    "Loop over numbers with <code>range()</code>",
    "Repeat until something changes with <code>while</code>, and stop early with <code>break</code>",
  ],
  flow: [
    intro("loops"),

    {
      id: "loops-for",
      kind: "learn",
      title: "for: once per item",
      introduces: ["for"],
      summary: `<code>for item in items:</code> runs the indented block once for every item, with <code>item</code> holding the current one.`,
      body: `
        <p>A <code>for</code> loop runs its indented block <strong>once for every item</strong> in a list. Each time round, the loop variable holds the next item.</p>
        <p><code>for song in playlist:</code> reads almost like English: <em>for each song in the playlist, do this</em>. You choose the variable name, so pick one that describes a single item.</p>
        <p>The lines after the loop, back at the original indent, run once, after the loop has finished.</p>`,
      example:
`playlist = ["Intro", "Hey", "Outro"]

for song in playlist:
    print(f"Now playing: {song}")

print("Playlist finished")

for letter in "hi":     # strings work too, one character at a time
    print(letter)`,
      questions: [
        {
          q: "What does this print?",
          code: `for n in [1, 2, 3]:\n    print(n * 10)`,
          options: [
            ok({ out: "10\n20\n30", why: "The block runs three times, once per item." }),
            { out: "60", why: "Nothing is added up here. Each item is printed on its own." },
            { out: "10", why: "The loop runs for every item, not just the first." },
            { out: "[10, 20, 30]", why: "Each <code>print</code> shows one number on its own line." },
          ],
        },
        {
          q: "What does this print?",
          code: `for name in ["Ana", "Bo"]:\n    print("Hi")\nprint("Bye")`,
          options: [
            ok({ out: "Hi\nHi\nBye", why: "“Hi” is inside the loop (twice). “Bye” is after it (once)." }),
            { out: "Hi\nBye\nHi\nBye", why: "<code>print(\"Bye\")</code> isn’t indented, so it isn’t part of the loop." },
            { out: "Hi\nBye", why: "The loop runs once per name: twice." },
            { out: "Ana\nBo\nBye", why: "The loop prints the text “Hi”, not the names." },
          ],
        },
      ],
    },

    {
      id: "loops-greet",
      kind: "task",
      type: "write",
      title: "Greet everyone",
      xp: 20,
      tip: `Not sure what a loop is doing? Put a <code>print()</code> inside it and click <strong>Run</strong>. Professional developers debug like this all the time.`,
      mission: `
        <p>Write <code>greet_all(names)</code> that prints a greeting for every name in the list, one per line. <code>greet_all(["Ana", "Bo"])</code> prints:</p>
        <pre class="output-sample">Hi, Ana!
Hi, Bo!</pre>`,
      starter:
`def greet_all(names):
    pass


greet_all(["Ana", "Bo"])
`,
      tests: [
        callPrints(`greet_all(["Ana", "Bo"])`, "Hi, Ana!\nHi, Bo!"),
        callPrints(`greet_all(["Cy"])`, "Hi, Cy!"),
        callPrints(`greet_all(["X", "Y", "Z"])`, "Hi, X!\nHi, Y!\nHi, Z!"),
        callPrints("greet_all([])", ""),
      ],
      hints: [
        `Replace <code>pass</code> with <code>for name in names:</code>, and put one <code>print()</code> inside it.`,
        `Inside the loop: <code>print(f"Hi, {name}!")</code>, indented under the <code>for</code>.`,
      ],
      solution:
`def greet_all(names):
    for name in names:
        print(f"Hi, {name}!")


greet_all(["Ana", "Bo"])
`,
    },

    {
      id: "loops-accumulate",
      kind: "learn",
      title: "Adding up: the accumulator pattern",
      introduces: [],
      summary: `Start a variable <em>before</em> the loop (<code>total = 0</code>, <code>count = 0</code> or <code>[]</code>), update it <em>inside</em> the loop, and <code>return</code> it <em>after</em> the loop.`,
      body: `
        <p>To add up a list, use the <strong>accumulator pattern</strong>, in three steps:</p>
        <ul class="op-list">
          <li><code>1</code><span>create a variable <strong>before</strong> the loop</span></li>
          <li><code>2</code><span>update it <strong>inside</strong> the loop</span></li>
          <li><code>3</code><span>use it <strong>after</strong> the loop</span></li>
        </ul>
        <p>The same idea works for counting: start with <code>count = 0</code> and do <code>count += 1</code> inside an <code>if</code>. It also works for building a new list: start with <code>[]</code> and <code>.append()</code> inside the loop.</p>
        <p>Watch the indentation of <code>return</code>. Inside the loop, it ends the whole function during the first pass. It belongs after the loop.</p>`,
      example:
`def total(prices):
    result = 0              # 1. before the loop
    for price in prices:
        result += price     # 2. inside the loop
    return result           # 3. after the loop

print(total([4, 6, 10]))    # 20

def count_big(numbers):
    count = 0
    for n in numbers:
        if n > 10:
            count += 1
    return count

print(count_big([5, 20, 11, 3]))   # 2`,
      questions: [
        {
          q: "What does this print?",
          code: `total = 0\nfor n in [2, 4, 6]:\n    total += n\nprint(total)`,
          options: [
            ok({ out: "12", why: "0 + 2 + 4 + 6." }),
            { out: "6", why: "That’s the last item. <code>+=</code> adds each item to the total." },
            { out: "2\n6\n12", why: "<code>print</code> is after the loop, so it runs once." },
            { out: "0", why: "The loop updates <code>total</code> before it’s printed." },
          ],
        },
        {
          q: "What does this print?",
          code: `def first_sum(nums):\n    total = 0\n    for n in nums:\n        total += n\n        return total\n\nprint(first_sum([5, 6, 7]))`,
          options: [
            ok({ out: "5", why: "<code>return</code> is indented inside the loop, so the function ends during the first pass." }),
            { out: "18", why: "That would be right if <code>return</code> came after the loop. Look at its indent." },
            { out: "7", why: "The function returns during the first pass, not the last." },
            { out: "None", why: "It does return, just too early." },
          ],
        },
      ],
    },

    {
      id: "loops-steps",
      kind: "task",
      type: "fix",
      title: "Step counter",
      xp: 25,
      tip: `Lines with the same indent belong together. A <code>return</code> lined up with the loop’s body is part of the loop.`,
      mission: `
        <p><code>total_steps(days)</code> should add up a list of daily step counts. Right now it only ever gives back one day.</p>
        <p>There are <strong>two bugs</strong>.</p>`,
      starter:
`def total_steps(days):
    total = 0
    for steps in days:
        total = steps
        return total


print(total_steps([4000, 6000, 5000]))   # should be 15000
`,
      tests: [
        returns("total_steps([4000, 6000, 5000])", "15000"),
        returns("total_steps([100])", "100"),
        returns("total_steps([1, 2, 3, 4])", "10"),
        returns("total_steps([])", "0"),
      ],
      hints: [
        `Run it. You only get the first day back. Look at how far <code>return</code> is indented.`,
        `Move <code>return total</code> out of the loop (one indent less), and change <code>total = steps</code> to <code>total += steps</code> so it adds instead of replacing.`,
      ],
      solution:
`def total_steps(days):
    total = 0
    for steps in days:
        total += steps
    return total


print(total_steps([4000, 6000, 5000]))   # should be 15000
`,
    },

    {
      id: "loops-passing",
      kind: "task",
      type: "write",
      title: "Pass count",
      xp: 25,
      tip: `This is the accumulator pattern again, with an <code>if</code> inside the loop.`,
      mission: `
        <p>Write <code>count_passing(scores)</code> that returns how many scores are <strong>50 or higher</strong>.</p>
        <p><code>count_passing([30, 50, 75, 49])</code> returns <code>2</code>.</p>`,
      starter:
`def count_passing(scores):
    pass


print(count_passing([30, 50, 75, 49]))
`,
      tests: [
        returns("count_passing([30, 50, 75, 49])", "2"),
        returns("count_passing([100, 99])", "2"),
        returns("count_passing([10, 20])", "0"),
        returns("count_passing([])", "0"),
      ],
      hints: [
        `Start with <code>count = 0</code> before the loop. Inside the loop, check each score with <code>if</code>.`,
        `<code>if score &gt;= 50:</code> then <code>count += 1</code>. After the loop, <code>return count</code>.`,
      ],
      solution:
`def count_passing(scores):
    count = 0
    for score in scores:
        if score >= 50:
            count += 1
    return count


print(count_passing([30, 50, 75, 49]))
`,
    },

    {
      id: "loops-range",
      kind: "learn",
      title: "range(): looping over numbers",
      introduces: ["range"],
      summary: `<code>range(stop)</code> counts from 0 up to <code>stop - 1</code>. <code>range(start, stop)</code> starts at <code>start</code>. The stop number is never included.`,
      body: `
        <p>Sometimes you don’t have a list. You just want to repeat something a number of times, or go through a series of numbers. <code>range()</code> produces numbers for a <code>for</code> loop:</p>
        <ul class="op-list">
          <li><code>range(5)</code><span>0, 1, 2, 3, 4</span></li>
          <li><code>range(1, 6)</code><span>1, 2, 3, 4, 5</span></li>
          <li><code>range(len(items))</code><span>every index of the list</span></li>
        </ul>
        <p>The rule that trips everyone up: the <strong>stop number is not included</strong>. <code>range(5)</code> stops <em>before</em> 5. That’s why it gives exactly 5 numbers, starting at 0.</p>
        <p>Use <code>range(len(items))</code> when you need each item’s <em>position</em>, for example to number them. When you just need the items, a plain <code>for item in items</code> is simpler.</p>`,
      example:
`for i in range(3):
    print(i)            # 0, then 1, then 2

for n in range(1, 4):
    print(n * 10)       # 10, then 20, then 30

names = ["Ana", "Bo", "Cy"]
for i in range(len(names)):
    print(f"{i + 1}. {names[i]}")   # 1. Ana, 2. Bo, 3. Cy`,
      questions: [
        {
          q: "What does this print?",
          code: `for i in range(1, 4):\n    print(i)`,
          options: [
            ok({ out: "1\n2\n3", why: "It starts at 1 and stops <em>before</em> 4." }),
            { out: "1\n2\n3\n4", why: "The stop number is never included." },
            { out: "0\n1\n2\n3", why: "The first number is the start, 1." },
            { out: "1\n4", why: "<code>range</code> gives every number in between, not just the ends." },
          ],
        },
        {
          q: "How many times does a loop over <code>range(10)</code> run?",
          options: [
            ok({ t: "10 times", why: "0 to 9: ten numbers." }),
            { t: "9 times", why: "It starts at 0, so 0 to 9 is ten numbers." },
            { t: "11 times", why: "10 itself isn’t included." },
            { t: "Once", why: "<code>range(10)</code> gives ten numbers to loop over." },
          ],
        },
      ],
    },

    {
      id: "loops-cart",
      kind: "task",
      type: "fix",
      title: "Broken cart total",
      xp: 25,
      tip: `If you only need the items and not their positions, <code>for price in prices</code> is simpler and leaves less room for mistakes than <code>range</code>.`,
      mission: `
        <p>A colleague wrote <code>cart_total(prices)</code> to add up a shopping cart, using <code>range()</code> to go through the indexes. The code runs without crashing, but the totals are wrong.</p>
        <p>There are <strong>two bugs</strong>. Find them and fix them.</p>`,
      starter:
`def cart_total(prices):
    total = 0
    for i in range(1, len(prices)):
        total = prices[i]
    return total


print(cart_total([10, 20, 30]))   # should be 60
`,
      tests: [
        returns("cart_total([10, 20, 30])", "60"),
        returns("cart_total([5])", "5"),
        returns("cart_total([99, 1])", "100"),
        returns("cart_total([2.5, 2.5, 5])", "10.0"),
        returns("cart_total([])", "0"),
      ],
      hints: [
        `Run it. With <code>[10, 20, 30]</code> it returns <code>30</code>, which is only the <em>last</em> price. What does <code>total = ...</code> do to the total on every pass?`,
        `Bug 1: <code>total = prices[i]</code> <em>replaces</em> the total instead of adding to it, so use <code>+=</code>. Bug 2: <code>range(1, ...)</code> starts at index 1, so the first item is skipped. Use <code>range(len(prices))</code>.`,
      ],
      solution:
`def cart_total(prices):
    total = 0
    for i in range(len(prices)):
        total += prices[i]
    return total


print(cart_total([10, 20, 30]))   # should be 60
`,
    },

    {
      id: "loops-while",
      kind: "learn",
      title: "while and break",
      introduces: ["while", "break"],
      summary: `<code>while condition:</code> repeats as long as the condition is True, so something inside must change it. <code>break</code> leaves a loop immediately.`,
      body: `
        <p>A <code>while</code> loop repeats <strong>as long as</strong> its condition is True. Use it when you don’t know in advance how many rounds you’ll need.</p>
        <p>Something inside the loop must eventually make the condition False. Otherwise it runs forever: an <strong>infinite loop</strong>. On this site, your code is stopped after a few seconds.</p>
        <p><code>break</code> jumps out of a loop immediately, in both <code>while</code> and <code>for</code> loops. It’s handy when you’ve found what you were looking for.</p>`,
      example:
`countdown = 3
while countdown > 0:
    print(countdown)
    countdown -= 1      # without this, it never ends
print("Liftoff!")

for n in [4, 7, 12, 3]:
    if n > 10:
        print(f"Found {n}")
        break`,
      questions: [
        {
          q: "What does this print?",
          code: `n = 3\nwhile n > 0:\n    print(n)\n    n -= 1`,
          options: [
            ok({ out: "3\n2\n1", why: "When <code>n</code> reaches 0, <code>n &gt; 0</code> is False and the loop ends." }),
            { out: "3\n2\n1\n0", why: "When <code>n</code> is 0 the condition is False, so 0 is never printed." },
            { out: "2\n1\n0", why: "<code>print</code> comes before <code>n -= 1</code>, so 3 is printed first." },
            { t: "It never stops", why: "<code>n -= 1</code> makes the condition False eventually." },
          ],
        },
        {
          q: "What does this print?",
          code: `for x in [1, 5, 8, 2]:\n    if x > 6:\n        break\n    print(x)`,
          options: [
            ok({ out: "1\n5", why: "At 8, <code>break</code> ends the loop before anything else is printed." }),
            { out: "1\n5\n8", why: "<code>break</code> runs before <code>print(x)</code> for 8." },
            { out: "1\n5\n2", why: "<code>break</code> doesn’t skip one item. It ends the whole loop." },
            { out: "8", why: "<code>print</code> runs for each item until the <code>break</code>." },
          ],
        },
      ],
    },

    {
      id: "loops-double",
      kind: "task",
      type: "write",
      title: "Doubling money",
      xp: 30,
      tip: `Use <code>while</code> when you don’t know how many rounds you need. Here, you don’t know how many years it will take.`,
      mission: `
        <p>A savings account starts at <code>start</code> and doubles every year. Write <code>years_to_reach(start, goal)</code> that returns how many years it takes until the balance is <strong>at least</strong> <code>goal</code>.</p>
        <p><code>years_to_reach(100, 1000)</code> returns <code>4</code> (100 → 200 → 400 → 800 → 1600). If the start is already enough, it returns <code>0</code>.</p>`,
      starter:
`def years_to_reach(start, goal):
    pass


print(years_to_reach(100, 1000))
`,
      tests: [
        returns("years_to_reach(100, 1000)", "4"),
        returns("years_to_reach(100, 100)", "0"),
        returns("years_to_reach(1, 2)", "1"),
        returns("years_to_reach(5, 41)", "4"),
        returns("years_to_reach(500, 100)", "0"),
      ],
      hints: [
        `Use two variables: <code>balance = start</code> and <code>years = 0</code>. Then loop <code>while balance &lt; goal:</code>.`,
        `Inside the loop: <code>balance = balance * 2</code> and <code>years += 1</code>. After the loop, <code>return years</code>.`,
      ],
      solution:
`def years_to_reach(start, goal):
    balance = start
    years = 0
    while balance < goal:
        balance = balance * 2
        years += 1
    return years


print(years_to_reach(100, 1000))
`,
    },

    recap("loops"),

    {
      id: "loops-quiz",
      kind: "quiz",
      title: "Chapter quiz",
      questions: [
        {
          q: "What does this print?",
          code: `count = 0\nfor w in ["hi", "hello", "hey"]:\n    if len(w) > 2:\n        count += 1\nprint(count)`,
          options: [
            ok({ out: "2", why: "“hello” and “hey” are longer than 2 characters." }),
            { out: "3", why: "“hi” has exactly 2 characters, which isn’t &gt; 2." },
            { out: "1", why: "“hey” has 3 characters, so it counts too." },
            { out: "10", why: "The loop counts words, it doesn’t add up their lengths." },
          ],
        },
        {
          q: "What does this print?",
          code: `for i in range(3):\n    print("ha")`,
          options: [
            ok({ out: "ha\nha\nha", why: "<code>range(3)</code> gives 3 numbers, so the block runs 3 times." }),
            { out: "ha\nha", why: "0, 1, 2 is three rounds." },
            { out: "0\n1\n2", why: "The loop prints “ha”, not <code>i</code>." },
            { out: "hahaha", why: "Each <code>print</code> starts a new line." },
          ],
        },
        {
          q: "What does this print?",
          code: `nums = [3, 8, 1]\nbiggest = nums[0]\nfor n in nums:\n    if n > biggest:\n        biggest = n\nprint(biggest)`,
          options: [
            ok({ out: "8", why: "<code>biggest</code> is replaced whenever a larger number shows up." }),
            { out: "3", why: "8 is bigger than 3, so <code>biggest</code> gets updated." },
            { out: "1", why: "1 isn’t bigger than 8, so it doesn’t replace it." },
            { out: "12", why: "Nothing is added up here. The code keeps the largest value." },
          ],
        },
        {
          q: "Which of these loops never ends?",
          options: [
            ok({ t: "A <code>while</code> loop whose condition never becomes False", why: "That’s exactly what an infinite loop is." }),
            { t: "A <code>for</code> loop over a list of 1000 items", why: "It runs 1000 times, then stops." },
            { t: "A <code>for</code> loop with <code>break</code> inside", why: "<code>break</code> can only end a loop sooner." },
            { t: "<code>for i in range(1000000):</code>", why: "That’s a lot of rounds, but it does finish." },
          ],
        },
        {
          q: "What does this print?",
          code: `result = []\nfor n in range(1, 4):\n    result.append(n * n)\nprint(result)`,
          options: [
            ok({ out: "[1, 4, 9]", why: "1, 2 and 3, each squared." }),
            { out: "[1, 4, 9, 16]", why: "<code>range(1, 4)</code> stops before 4." },
            { out: "[0, 1, 4, 9]", why: "<code>range(1, 4)</code> starts at 1." },
            { out: "14", why: "The squares are appended to a list, not added up." },
          ],
        },
        {
          q: "What does this print?",
          code: `total = 0\nfor i in range(4):\n    total += i\nprint(total)`,
          options: [
            ok({ out: "6", why: "0 + 1 + 2 + 3." }),
            { out: "10", why: "<code>range(4)</code> stops before 4: 0 + 1 + 2 + 3." },
            { out: "4", why: "The numbers are added up, not counted." },
            { out: "3", why: "<code>+=</code> adds every number, not just the last one." },
          ],
        },
      ],
    },

    {
      id: "loops-boss",
      kind: "task",
      type: "write",
      boss: true,
      title: "FizzBuzz",
      xp: 60,
      tip: `“Divisible by 3” means <code>i % 3 == 0</code>. And <code>str()</code> from chapter 1 turns a number into a string.`,
      mission: `
        <p>A classic programming interview question. Write <code>fizzbuzz(n)</code> that returns a <strong>list</strong> of strings, one for each number from 1 to <code>n</code>:</p>
        <ul class="rules">
          <li><span>Divisible by 3 and 5</span><strong>"FizzBuzz"</strong></li>
          <li><span>Divisible by 3</span><strong>"Fizz"</strong></li>
          <li><span>Divisible by 5</span><strong>"Buzz"</strong></li>
          <li><span>Anything else</span><strong>the number as text</strong></li>
        </ul>
        <p><code>fizzbuzz(5)</code> returns <code>['1', '2', 'Fizz', '4', 'Buzz']</code>.</p>`,
      starter:
`def fizzbuzz(n):
    pass


print(fizzbuzz(15))
`,
      tests: [
        returns("fizzbuzz(5)", `["1", "2", "Fizz", "4", "Buzz"]`, `['1', '2', 'Fizz', '4', 'Buzz']`),
        returns("fizzbuzz(1)", `["1"]`, `['1']`),
        returns("fizzbuzz(15)[-1]", py("FizzBuzz")),
        returns("fizzbuzz(10)[9]", py("Buzz")),
        returns("len(fizzbuzz(100))", "100"),
        returns("fizzbuzz(0)", "[]"),
      ],
      hints: [
        `Start with <code>result = []</code>, loop <code>for i in range(1, n + 1):</code> (remember, the stop isn’t included), and <code>return result</code> after the loop.`,
        `Check the FizzBuzz case <em>first</em>: <code>if i % 3 == 0 and i % 5 == 0:</code>. Otherwise 15 would match the <code>% 3</code> check first and only become “Fizz”. In the <code>else</code>, append <code>str(i)</code>.`,
      ],
      solution:
`def fizzbuzz(n):
    result = []
    for i in range(1, n + 1):
        if i % 3 == 0 and i % 5 == 0:
            result.append("FizzBuzz")
        elif i % 3 == 0:
            result.append("Fizz")
        elif i % 5 == 0:
            result.append("Buzz")
        else:
            result.append(str(i))
    return result


print(fizzbuzz(15))
`,
    },
  ],
  skipTest: [
    {
      q: "What does this print?",
      code: `t = 0\nfor x in [1, 2, 3]:\n    t += x * 2\nprint(t)`,
      options: [
        ok({ out: "12", why: "2 + 4 + 6." }),
        { out: "6", why: "Each item is doubled before it’s added." },
        { out: "8", why: "The total is 2 + 4 + 6 = 12." },
        { out: "2\n4\n6", why: "<code>print</code> is after the loop." },
      ],
    },
    {
      q: "What does this print?",
      code: `for i in range(2, 5):\n    print(i)`,
      options: [
        ok({ out: "2\n3\n4", why: "It starts at 2 and stops before 5." }),
        { out: "2\n3\n4\n5", why: "The stop number isn’t included." },
        { out: "0\n1\n2\n3\n4", why: "The first argument is the start." },
        { out: "3\n4", why: "The start number is included." },
      ],
    },
    {
      q: "What does this print?",
      code: `n = 1\nwhile n < 20:\n    n = n * 3\nprint(n)`,
      options: [
        ok({ out: "27", why: "1 → 3 → 9 → 27, and 27 &lt; 20 is False, so it stops." }),
        { out: "9", why: "9 &lt; 20 is still True, so it runs once more." },
        { out: "20", why: "<code>n</code> only takes the values 1, 3, 9 and 27." },
        { t: "It never stops", why: "<code>n</code> grows until the condition is False." },
      ],
    },
    {
      q: "What does this print?",
      code: `def f(items):\n    for x in items:\n        return x\n\nprint(f([7, 8, 9]))`,
      options: [
        ok({ out: "7", why: "<code>return</code> inside the loop ends the function on the first item." }),
        { out: "9", why: "The function returns during the first pass." },
        { out: "7\n8\n9", why: "<code>return</code> ends the function at once." },
        { out: "None", why: "It returns 7 during the first pass." },
      ],
    },
    {
      q: "What does this print?",
      code: `out = []\nfor w in ["a", "bb", "ccc"]:\n    if len(w) == 2:\n        break\n    out.append(w)\nprint(out)`,
      options: [
        ok({ out: "['a']", why: "At “bb” the loop breaks, before it’s appended." }),
        { out: "['a', 'ccc']", why: "<code>break</code> ends the whole loop, so “ccc” is never reached." },
        { out: "['a', 'bb']", why: "<code>break</code> runs before the append." },
        { out: "[]", why: "“a” is appended before the loop reaches “bb”." },
      ],
    },
  ],
});

window.BADGES = [
  { id: "first-steps",  name: "First Steps",  desc: "Complete your first coding task",                 symbol: "1", color: "lime",   shape: "circle" },
  { id: "perfect-run",  name: "Perfect Run",  desc: "Pass a coding task on the first try, no hints",   symbol: "★", color: "orange", shape: "burst" },
  { id: "bug-squasher", name: "Bug Squasher", desc: "Fix your first bug",                              symbol: "!", color: "pink",   shape: "square" },
  { id: "sharp-mind",   name: "Sharp Mind",   desc: "Get every answer right in a chapter quiz",        symbol: "?", color: "cyan",   shape: "hex" },
  { id: "boss-slayer",  name: "Boss Slayer",  desc: "Beat your first boss task",                       symbol: "⚔", color: "violet", shape: "burst" },
  { id: "fast-track",   name: "Fast Track",   desc: "Test out of a chapter with a skip test",          symbol: "»", color: "orange", shape: "square" },
  { id: "clean-sweep",  name: "Clean Sweep",  desc: "Finish a chapter without using any hints",        symbol: "✓", color: "lime",   shape: "circle" },
  { id: "loop-master",  name: "Loop Master",  desc: "Finish the Loops chapter",                        symbol: "∞", color: "pink",   shape: "hex" },
  { id: "graduate",     name: "Graduate",     desc: "Finish every chapter on the path",                symbol: "◆", color: "violet", shape: "circle" },
];
})();
