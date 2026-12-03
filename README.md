# Attendance checker (Quest task B)

Fictional sample data. Reads a CSV of work hours and leave, flags unusual
patterns, and explains each flag in one sentence. The tool sends nothing to
anyone, and a person decides on every flag.

## What is in this folder

- intent.md: the team's problem, the chosen tool and the acceptance targets
- directive.md: how the tool was built with AI, step by step
- evidence.md: the measured results, the time saved and what still fails
- lib/checker.mjs: the nine checks
- lib/explain.mjs: the optional AI wording, off by default
- scripts/: the sample generator, the checker script and the scorecard
- app/: the web page for the review
- data/: the sample file and its answer key

## Run

    npm install
    npm run sample    (writes data/sample_attendance.csv)
    npm run eval      (scorecard against data/ground_truth.json)
    npm run check     (flags for the sample file)
    npm run dev       (upload page at http://localhost:3000)

To check your own file: node scripts/check.mjs path/to/file.csv

Optional AI wording: set ANTHROPIC_API_KEY before npm run dev. Only the flag
sentences are sent, with the name replaced by a placeholder.

## Acceptance targets (set before coding)

- Planted problems found: at least 9 of 10
- False flags: at most 1
- Explanations right: every found flag
- Rows silently dropped: 0
- Run time: under 2 seconds
- Reviewer time: 10 minutes or less with the tool, and at least 70 percent
  less than by hand (stopwatch)

## Measured results

Output of npm run eval on 3 December 2026 (Node.js 25.4.0), after npm run
sample:

    PASS  Planted problems found   9 / 10       target >= 9
    PASS  Must-catch found         9 / 9        target all
    PASS  False flags              0            target <= 1
    PASS  Explanations right       9 / 9        target all
    PASS  Unreadable rows          0            target 0
    PASS  Run time (ms)            13           target < 2000
    PASS  Reviewer minutes saved   18 (72%)     target tool <= 10 min, >= 70% less
    Missed: P10 HOURS_DRIFT|E11|

The run time depends on the machine. Every other line is the same on every
run. What still fails, and the rest of the evidence, is in evidence.md.
