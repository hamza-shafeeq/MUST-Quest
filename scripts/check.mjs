// Run: node scripts/check.mjs path/to/file.csv
import { readFileSync } from 'node:fs';
import Papa from 'papaparse';
import { analyze } from '../lib/checker.mjs';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node scripts/check.mjs <file.csv>');
  process.exit(1);
}
const { data } = Papa.parse(readFileSync(path, 'utf8'), { header: true, skipEmptyLines: true });
const result = analyze(data);
if (result.error) {
  console.error(result.error);
  process.exit(1);
}
const s = result.summary;
console.log(`${s.rows} rows, ${s.employees} people, ${s.from} to ${s.to}\n`);
for (const f of result.flags) console.log(`[${f.kind}] ${f.explanation}`);
for (const u of result.unreadable) console.log(`NOT CHECKED: line ${u.line} (${u.reason})`);
console.log(`\n${result.flags.length} flags. Nothing was sent or changed; a person decides what happens next.`);
