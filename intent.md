# Intent

## The team's problem

A recruiting and people team of three loses hours every day to work that
could be prepared for them: reading a pile of candidate messages, checking
timesheets line by line, and chasing candidates who have gone quiet. While
they do this by hand, good candidates wait, small mistakes get through, and
hiring slows down. The company pays twice: for the lost hours, and for every
good candidate who gives up and leaves.

The team will only accept a tool that meets four conditions:

1. It runs on their own file.
2. It saves time they can measure.
3. It gets its answers right.
4. A person makes the final decision. Nothing is sent to anyone without a
   human checking it first.

## The tool I picked and why

I picked tool B, the attendance checker. It reads a CSV of work hours and
leave, flags unusual patterns, and explains each flag in one sentence. A
person then confirms or dismisses every flag.

Why B:

- It can be tested without argument. A planted problem is either found or
  not, so the score does not depend on anyone's opinion.
- Checking timesheets by hand is slow and easy to get wrong, and a missed
  mistake ends up in someone's pay.
- Spreadsheet formulas already catch some of this (duplicates, long days),
  but they cannot highlight a row that is missing, and they do not compare
  each person against their own usual pattern. That gap is what I built.

How it is built:

- Rules in code do the detection, because the hours arithmetic has to be
  exact and repeatable.
- AI was used to build the tool. At run time it can only reword the
  explanation sentence; this is off by default, and a reworded sentence is
  rejected if it changes any date or number.
- The measured part is a Node script. A one-page upload-and-review screen
  sits on top of it and is not part of the score.

## Acceptance test, as numbers

Sample data (fictional): 12 people, 4 weeks (2 to 27 Nov 2026), 220 rows.
I planted 10 known problems and 7 look-alikes that must not be flagged.
The targets were written down before any code.

| Measure | Target |
|---|---|
| Planted problems found | At least 9 of 10 |
| Must-catch problems found | 9 of 9 |
| False flags | At most 1 |
| Explanations right (one sentence, right person, date and figure) | 100% of found flags |
| Rows silently dropped | 0 |
| Run time on the sample | Under 2 seconds |
| Reviewer time on the sample | 10 minutes or less with the tool, and at least 70% less than by hand (stopwatch, same person) |

The 10 planted problems:

| # | Planted problem | Must catch |
|---|---|---|
| P1 | Clock-in with no clock-out | Yes |
| P2 | One day of 13.75 hours | Yes |
| P3 | Annual leave and clock times on the same day | Yes |
| P4 | A working day with no row at all | Yes |
| P5 | The same row entered twice | Yes |
| P6 | A 55-hour week with no single day over 12 hours | Yes |
| P7 | Late four times against the person's own usual start | Yes |
| P8 | Three sick days next to a weekend | Yes |
| P9 | Clock-in and clock-out swapped | Yes |
| P10 | Leaving 8 minutes earlier every day for two weeks | No (stretch) |

The 7 look-alikes: a part-timer who never works Thursday or Friday, an
early-shift worker, a person late only twice, approved annual leave, an
11.5-hour day under the limit, one illness across a weekend, and a company
holiday with no rows for anyone.

The answer key is in `data/ground_truth.json`. The score is printed by
`node scripts/eval.mjs`.

## What I left out to fit 4 hours

- Tools A and C. One tool that works and is measured is the whole task.
- Slow drift (P10). Spotting a gradual change needs trend rules, which are
  where false flags come from. It is the known miss.
- Buddy punching. A file of times cannot show who pressed the button.
- Night shifts that cross midnight. They are flagged as impossible times.
- Other date and time formats. Dates must be YYYY-MM-DD and times HH:MM;
  anything else is listed as "not checked" instead of being guessed.
- Break time. Hours are clock-out minus clock-in.
- A settings screen. The limits (12 hours a day, 48 a week, 20 minutes
  late) are placeholders in the code, not the team's real policy.
- Logins, a database and saved reviews. Decisions live in the browser until
  the reviewed list is downloaded.
- Sending anything. The tool produces a list for a person; it sends no
  messages.
- A test on a real export. The sample data and the rules were written
  together, so the real test is the team's own file.