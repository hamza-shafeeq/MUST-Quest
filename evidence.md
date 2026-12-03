# Evidence: attendance checker (Quest task B)

## In short

The tool reads a CSV of work hours and leave, flags unusual patterns, and
explains each flag in one sentence. It does not message or notify anyone. A
person decides what happens with each flag.

It runs in two ways that share one checker: a script in the terminal, and a
web page on the reviewer's own machine. In the page the reviewer uploads the
file, confirms or dismisses each flag, and downloads the reviewed list.

The Quest brief lists a user interface beyond a simple script or notebook as
out of scope. The web page goes beyond that. It is included because the
reviewer time was measured with it. intent.md says the page is not part of the
score. That holds for the detection results, which come from the script. The
reviewer time is the exception.

On the sample file it finds 9 of the 10 planted problems, raises no false
flags, and runs in about 13 milliseconds. Timed with a stopwatch, checking the
sample took 25 minutes by hand and 5 to 7 minutes with the tool, which is at
least 72 percent less. If the team checks one such file every four weeks, that
is about 1 minute saved per working day. One planted problem, slowly shrinking
hours, is not detected.

## Targets and results

The targets are the ones listed in intent.md, and in README.md under
"Acceptance targets (set before coding)". The results are from `npm run eval`
on 3 December 2026, on a Mac (macOS 27.2.1, Node.js 25.4.0).

| Check | Target | Result | Status |
|---|---|---|---|
| Planted problems found | at least 9 of 10 | 9 of 10 | Pass |
| Must-catch problems found | all 9 that are not marked stretch | 9 of 9 | Pass |
| False flags | at most 1 | 0 | Pass |
| Explanations right | every found flag | 9 of 9 | Pass |
| Rows silently dropped | 0 | 0 (all 220 rows were read) | Pass |
| Run time | under 2 seconds | 13 ms | Pass |
| Reviewer time | 10 minutes or less with the tool, and at least 70 percent less than by hand | 5 to 7 minutes with the tool and 25 by hand, which is 72 percent less at the slower time | Pass |

Scorecard output, unedited:

    PASS  Planted problems found   9 / 10       target >= 9
    PASS  Must-catch found         9 / 9        target all
    PASS  False flags              0            target <= 1
    PASS  Explanations right       9 / 9        target all
    PASS  Unreadable rows          0            target 0
    PASS  Run time (ms)            13           target < 2000
    PASS  Reviewer minutes saved   18 (72%)     target tool <= 10 min, >= 70% less
    Missed: P10 HOURS_DRIFT|E11|

The run time depends on the machine. Every other line is the same on every
run.

### What the sample contains

`data/sample_attendance.csv` is written by `scripts/make-sample.mjs`. It has
220 rows for 12 made-up people over 4 weeks, 2 to 27 November 2026. The
generator uses no randomness, so the file is identical every time it is made.
The answer key is `data/ground_truth.json`.

| # | Planted problem | Who and when | Found |
|---|---|---|---|
| P1 | A clock-in with no clock-out | Bilal Ahmed, 2026-11-04 | Yes |
| P2 | A day of 13.75 hours, shown as 13.8 (the limit is 12) | Sana Malik, 2026-11-12 | Yes |
| P3 | Annual leave and clock times on the same day | Omar Farooq, 2026-11-17 | Yes |
| P4 | A normal working day with no row at all | Zainab Raza, 2026-11-19 | Yes |
| P5 | The same row twice | Ayesha Khan, 2026-11-06 | Yes |
| P6 | 55 hours in one week (the limit is 48), with no single day over the daily limit | Farhan Ali, week of 2026-11-23 | Yes |
| P7 | Late on 4 days | Usman Tariq | Yes |
| P8 | 3 sick days next to a weekend | Hira Siddiqui | Yes |
| P9 | A clock-out earlier than the clock-in | Nadia Hussain, 2026-11-24 | Yes |
| P10 (stretch) | A clock-out that moves 8 minutes earlier every working day for two weeks | Mariam Javed, 2026-11-16 to 2026-11-27 | No |

The sample also holds 7 look-alike cases that must not be flagged. None of
them was flagged.

- D1: Hamza Sheikh works part-time, Monday to Wednesday. The Thursdays and
  Fridays are not absences.
- D2: Nadia Hussain works an early shift from 07:00. That is normal for that
  person.
- D3: Imran Qureshi is late on 2 days. The threshold is 3.
- D4: Imran Qureshi is on annual leave for 3 days. Leave with no clock times
  is not an absence.
- D5: Imran Qureshi works an 11.5-hour day. The limit is 12.
- D6: Sana Malik has 2 sick days next to a weekend. The threshold is 3.
- D7: Monday 9 November is a holiday with no rows for anyone. Nobody is
  flagged as absent.

### What the reviewer sees

Output of `npm run check` on the sample:

    220 rows, 12 people, 2026-11-02 to 2026-11-27

    [Fix the record] Bilal Ahmed has a clock-in at 09:02 on 2026-11-04 but no clock-out, so that day's hours cannot be counted.
    [Fix the record] Ayesha Khan has 2 rows for 2026-11-06 (file lines 49 and 50), which would count that day twice.
    [Fix the record] Omar Farooq is marked as ANNUAL leave on 2026-11-17 but also has clock times (09:01 to 17:28), so one of the two records is wrong.
    [Fix the record] Nadia Hussain has a clock-out (07:00) that is not after the clock-in (15:30) on 2026-11-24, which looks like swapped or mistyped times.
    [Check with the person] Sana Malik is recorded as working 13.8 hours on 2026-11-12 (08:55 to 22:40), above the 12-hour daily limit.
    [Check with the person] Zainab Raza has no hours and no leave recorded for Thursday 2026-11-19, a day of the week they normally work.
    [Check with the person] Farhan Ali logged 55 hours in the week starting 2026-11-23, above the 48-hour weekly limit.
    [Pattern] Usman Tariq clocked in at least 20 minutes after their usual 09:02 start on 4 days (2026-11-03, 2026-11-11, 2026-11-18, 2026-11-24).
    [Pattern] Hira Siddiqui has 3 sick days next to a weekend (2026-11-06, 2026-11-16, 2026-11-27), which is a pattern to ask about and not proof of anything.

    9 flags. Nothing was sent or changed; a person decides what happens next.

The web page shows the same nine sentences in the same order and the same
three groups. Each flag has a Confirm button, a Dismiss button and a note
field. The reviewed list can be downloaded as a CSV once every flag has a
decision.

## Time saved

Target: 10 minutes or less with the tool, and at least 70 percent less than by
hand.

| Run | Minutes |
|---|---|
| By hand: find the problems in `data/sample_attendance.csv` in a spreadsheet and decide on each one | 25 |
| With the tool, in the web page: upload the file and decide on every flag | 5 to 7 |
| Saved | 18 to 20, which is 72 to 80 percent |

The target is met at the slower tool time: 7 minutes is under the 10-minute
limit, and 18 minutes saved out of 25 is 72 percent.

Per day: about 1 minute saved per working day. This assumes the team checks
one file like this one every four weeks. Four weeks have 20 working days, and
18 to 20 minutes saved over 20 days is 0.9 to 1.0 minutes a day. How often the
team checks a file is an assumption. It was not measured.

How it was timed: I timed both runs with the stopwatch on my phone. I did the
by-hand run first and the run with the tool after it. The run with the tool
was done in the web page.

The two times are entered by hand at the top of `scripts/eval.mjs`, with 7
minutes for the tool. The scorecard line "Reviewer minutes saved" repeats
them. It does not measure them.

I timed myself, and I am the author of the tool, so these are not the times of
a reviewer who sees the file for the first time.

## What still fails

### In the checker

1. **Slowly shrinking hours are not detected.** In the sample, Mariam Javed's
   clock-out moves 8 minutes earlier every working day from 16 to 27 November,
   from 17:22 to 16:10. No check looks for a gradual change, so nothing is
   flagged. This is planted problem P10. It is marked "stretch" in the answer
   key, which is why the target is 9 of 10.
2. **A night shift is flagged as an error.** A shift that ends after midnight,
   for example 22:00 to 06:00, is reported as a clock-out that is not after
   the clock-in, because each row is read as one calendar day. Its hours are
   also left out of the weekly total.
3. **A split shift is flagged as a duplicate.** Two rows for one person on one
   date are always reported as a duplicate, and only the first row is counted.
   Someone who clocks out for a break and back in is flagged wrongly, and that
   day's hours are undercounted.
4. **Some absences cannot be seen.**
   - The tool needs to see each weekday at least twice to learn which days a
     person normally works. In a file that covers one week, no absence is
     flagged at all.
   - A missing day is only detected between a person's first and last row in
     the file. A missing first or last day is not flagged.
   - A weekday on which fewer than half of the people have a row is treated as
     a holiday, and nobody is flagged for it.
5. **The patterns only suit a file of about one month.** "Late several times"
   and "sick days next to weekends" trigger at 3 days in the file, however
   long the file is. A file covering several months would flag many people. A
   file covering a few days can never reach the threshold.
6. **Only one date format and one time format are read.** Dates must be
   YYYY-MM-DD and times HH:MM on a 24-hour clock. A row in another format, or
   with no employee id, is not checked. It is listed with its line number and
   the reason, and nothing is guessed.
7. **The limits are placeholders, not the team's policy.** 12 hours a day, 48
   hours a week, 20 minutes late, the 3-day thresholds, and Saturday and
   Sunday as the weekend are defaults at the top of `lib/checker.mjs`.
   Changing them means editing that file. Public holidays cannot be entered
   from the command line.

### In the evidence

1. **One sample, and not an independent one.** Every result comes from one
   generated file of 220 rows, 12 people and 4 weeks. The checker, the sample
   and the answer key were all written with the same AI tool, so the scorecard
   is not an independent test. The tool has not been measured on a real
   export.
2. **"Explanations right" is a narrow check.** It confirms that each
   explanation is one sentence and contains the name, the date and the figure
   listed for it in the answer key. Nobody rated the sentences for clarity or
   tone.
3. **The "not checked" list is not covered by the scorecard.** The sample has
   no badly formatted row. The line "Unreadable rows 0" shows that every row of
   the sample was read. It does not test that a bad row is reported.
4. **The time comparison is one person's.** I timed my own by-hand check and
   my own check with the tool, on one sample file. I did the by-hand check
   first, so I already knew the problems in the file when I used the tool. A
   reviewer seeing the flags for the first time would probably need longer to
   decide.
5. **The web page has no automated test.** The scorecard tests the checker,
   which the page and the script share. It does not test the page's buttons,
   notes or download. On the sample, the page returns the same nine sentences
   as the script.
6. **The optional AI rewording has not been measured.** The web page can ask
   Claude to reword the flag sentences when an API key is set. No key was set
   for any result in this document, so every sentence shown here is a fixed
   one.

## What already existed, what was reused, what was built

Before building, I looked at existing attendance systems and at spreadsheet
formulas.

- The existing systems I looked at have biometric login. That stops one person
  punching in for another, but someone still has to review the records.
- Those platforms only work with the data in their own database. They cannot
  check separate data, such as a CSV file.
- Spreadsheet formulas can only highlight rows that are in the sheet. They
  cannot point out a row that is missing, such as a working day with no entry.

Reused:

- Papa Parse, version 5.7.1, reads the CSV.
- Node.js built-in modules read the files and time the run. The script and the
  scorecard need nothing else.
- Next.js 16.5.0 and React 19.3.1 run the web page.
- The Anthropic SDK, version 1.16.0, is used only by the optional AI rewording
  in the web page.

Built for this Quest:

- Nine checks in `lib/checker.mjs`: missing punch, times out of order,
  duplicate row, leave and work on one day, no hours and no leave, very long
  day, high weekly hours, late several times, sick days next to weekends.
- A one-sentence explanation for each flag, made from the figures in the
  flagged rows, so that every sentence can be checked against the file.
- The sample generator, with 10 planted problems, 7 look-alike cases and an
  answer key.
- The scorecard, `scripts/eval.mjs`, which compares the flags with the answer
  key and exits with an error if a target is missed.
- The web page for the review: an upload, a decision and a note on each flag,
  and a download of the reviewed list.

## How AI was used, and how its output was checked

I used Claude (model Fable 5.2, max effort) to write the code in this folder
and to generate the sample data. Claude also drafted this document from the
scorecard results and from my notes.

The checks are fixed rules, not an AI model. The same file always gives the
same flags, and no data leaves the machine when the script or the scorecard
runs.

The only AI inside the tool is optional. The web page can ask Claude to reword
the flag sentences. This is off unless an API key is set. It was off for every
result in this document, and it has not been measured. A reworded sentence is
used only if it is one sentence, keeps every date and figure, and adds no new
number. Otherwise the fixed sentence is shown.

The code Claude wrote is not taken on trust. It is judged by the scorecard:

- The answer key fixes what must be found: 10 planted problems, each with the
  person, the date and the kind of problem.
- The 7 look-alike cases fix what must not be flagged. Any extra flag counts
  as a false flag.
- Each explanation must be one sentence and must contain the name, the date
  and the figure from the answer key.
- `npm run eval` exits with an error when a target is missed, so a change that
  breaks a check shows up on the next run.

I also checked the result myself. I went through the sample by hand in a
spreadsheet and found the same problems that the tool flags.

## The habit I dropped

I used to do the same things over and over again by hand instead of reusing
what was already there. This Quest had a time limit, so I dropped that habit.
I relied on AI for the most time-consuming parts.

## How to run everything again

Needs Node.js. These results are from version 25.4.0.

    npm install
    npm run sample    (writes data/sample_attendance.csv, 220 rows)
    npm run eval      (prints the scorecard)
    npm run check     (prints the 9 flags for the sample)
    npm run dev       (starts the web page at http://localhost:3000)

Run `npm run sample` before `npm run eval`. The scorecard is only valid for
the generated file. If the sample has been edited by hand, the results change.

In the web page: choose `data/sample_attendance.csv`, press "Check this file",
confirm or dismiss each of the 9 flags, then press "Download reviewed list".

To check another file: `node scripts/check.mjs path/to/file.csv`. The file
needs the columns employee_id, date, clock_in and clock_out. The columns name
and leave_type are optional.

## Safeguards

- **The numbers can be reproduced.** The sample generator has no randomness,
  and the scorecard gives the same result on every run, apart from the run
  time.
- **No messages are sent.** The script and the scorecard read a file and print
  text. They make no network requests. The web page runs on the reviewer's own
  machine: the uploaded file goes to the local server only, and the reviewed
  list is saved on the reviewer's computer. A person reads the flags and
  decides.
- **Two things do use the network.** Starting the web page downloads two fonts
  from Google, with no attendance data involved. If an API key is set, the
  optional AI rewording sends the flag sentences to the Anthropic API, with
  the person's name replaced by a placeholder.
- **No real personal data.** Every name and record in the sample is made up by
  the generator.
- **No API key.** None is needed, and there is none in the folder. The
  optional AI rewording reads its key from an environment variable.
