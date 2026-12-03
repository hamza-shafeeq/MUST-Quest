// Run: node scripts/eval.mjs
import { readFileSync } from 'node:fs';
import Papa from 'papaparse';
import { analyze } from '../lib/checker.mjs';

// Stopwatch numbers, filled in by a person. Leave null until measured.
const MANUAL_MINUTES = 25; // checking the sample by hand in a spreadsheet
const TOOL_MINUTES = 7;    // the run in the web page took 5 to 7 minutes; the slower time is used

const read = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8');
const truth = JSON.parse(read('ground_truth.json'));

const t0 = performance.now();
const { data } = Papa.parse(read('sample_attendance.csv'), { header: true, skipEmptyLines: true });
const result = analyze(data);
const ms = Math.round(performance.now() - t0);
if (result.error) {
  console.error(result.error);
  process.exit(1);
}

const byKey = new Map(result.flags.map((f) => [f.key, f]));
const plantedKeys = new Set(truth.planted.map((p) => p.key));
const mustCatch = truth.planted.filter((p) => !p.stretch);
const mustFound = mustCatch.filter((p) => byKey.has(p.key));
const found = truth.planted.filter((p) => byKey.has(p.key));
const missed = truth.planted.filter((p) => !byKey.has(p.key));
const falseFlags = result.flags.filter((f) => !plantedKeys.has(f.key));
const oneSentence = (s) => s.endsWith('.') && !/[.!?]\s/.test(s.slice(0, -1));
const explained = found.filter((p) => {
  const s = byKey.get(p.key).explanation;
  return oneSentence(s) && p.mustMention.every((m) => s.includes(m));
});

const checks = [
  ['Planted problems found', `${found.length} / ${truth.planted.length}`, '>= 9', found.length >= 9],
  ['Must-catch found', `${mustFound.length} / ${mustCatch.length}`, 'all', mustFound.length === mustCatch.length],
  ['False flags', `${falseFlags.length}`, '<= 1', falseFlags.length <= 1],
  ['Explanations right', `${explained.length} / ${found.length}`, 'all', explained.length === found.length],
  ['Unreadable rows', `${result.unreadable.length}`, '0', result.unreadable.length === 0],
  ['Run time (ms)', `${ms}`, '< 2000', ms < 2000],
];
if (MANUAL_MINUTES !== null && TOOL_MINUTES !== null) {
  const saved = MANUAL_MINUTES - TOOL_MINUTES;
  const share = saved / MANUAL_MINUTES;
  checks.push(['Reviewer minutes saved', `${saved} (${Math.round(share * 100)}%)`,
    'tool <= 10 min, >= 70% less', TOOL_MINUTES <= 10 && share >= 0.7]);
}

for (const [label, got, target, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(24)} ${got.padEnd(12)} target ${target}`);
}
if (MANUAL_MINUTES === null || TOOL_MINUTES === null) {
  console.log('----  Reviewer minutes saved   not measured yet: time both runs with a stopwatch');
}
for (const p of missed) console.log(`Missed: ${p.id} ${p.key}`);
for (const f of falseFlags) console.log(`False flag: ${f.key} -> ${f.explanation}`);
if (checks.some((c) => !c[3])) process.exitCode = 1;
