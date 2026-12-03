// Run: node scripts/make-sample.mjs
// Deterministic: no randomness, so the planted answers never move.
import { mkdirSync, writeFileSync } from 'node:fs';

const DAY = 86400000;
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const employees = [
  ['E01', 'Ayesha Khan', 540],
  ['E02', 'Bilal Ahmed', 540],
  ['E03', 'Sana Malik', 540],
  ['E04', 'Usman Tariq', 540],
  ['E05', 'Hira Siddiqui', 540],
  ['E06', 'Omar Farooq', 540],
  ['E07', 'Zainab Raza', 540],
  ['E08', 'Hamza Sheikh', 540],  // D1: part-time, Monday to Wednesday
  ['E09', 'Nadia Hussain', 420], // D2: early shift, starts 07:00
  ['E10', 'Farhan Ali', 540],
  ['E11', 'Mariam Javed', 540],
  ['E12', 'Imran Qureshi', 540],
];

// Working days: Mon 2 Nov to Fri 27 Nov 2026, minus a holiday on Mon 9 Nov (D7).
const dates = [];
for (let t = Date.UTC(2026, 10, 2); t <= Date.UTC(2026, 10, 27); t += DAY) {
  const iso = new Date(t).toISOString().slice(0, 10);
  const wd = new Date(t).getUTCDay();
  if (wd !== 0 && wd !== 6 && iso !== '2026-11-09') dates.push({ iso, wd });
}

// Baseline: about 8.5 hours a day with a few minutes of harmless variation.
const rows = new Map();
employees.forEach(([id, name, start], e) => {
  dates.forEach(({ iso, wd }, d) => {
    if (id === 'E08' && wd > 3) return;
    rows.set(`${id}|${iso}`, {
      employee_id: id,
      name,
      date: iso,
      clock_in: hhmm(start + ((e * 7 + d * 3) % 11) - 5),
      clock_out: hhmm(start + 510 + ((e * 5 + d * 2) % 13) - 6),
      leave_type: '',
    });
  });
});
const set = (id, iso, patch) => Object.assign(rows.get(`${id}|${iso}`), patch);
const leave = (id, type, days) =>
  days.forEach((iso) => set(id, iso, { clock_in: '', clock_out: '', leave_type: type }));

// ---- Planted problems ----
set('E02', '2026-11-04', { clock_in: '09:02', clock_out: '' });                            // P1
set('E03', '2026-11-12', { clock_in: '08:55', clock_out: '22:40' });                       // P2
set('E06', '2026-11-17', { clock_in: '09:01', clock_out: '17:28', leave_type: 'ANNUAL' }); // P3
rows.delete('E07|2026-11-19');                                                             // P4
['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'].forEach((iso) =>
  set('E10', iso, { clock_in: '08:00', clock_out: '19:00' }));                             // P6
set('E04', '2026-11-03', { clock_in: '09:38' });                                           // P7
set('E04', '2026-11-11', { clock_in: '09:45' });
set('E04', '2026-11-18', { clock_in: '09:41' });
set('E04', '2026-11-24', { clock_in: '09:52' });
leave('E05', 'SICK', ['2026-11-06', '2026-11-16', '2026-11-27']);                          // P8
set('E09', '2026-11-24', { clock_in: '15:30', clock_out: '07:00' });                       // P9
dates.slice(9).forEach(({ iso }, i) =>
  set('E11', iso, { clock_out: hhmm(1050 - 8 * (i + 1)) }));                               // P10 (stretch)

// ---- Look-alikes that must NOT be flagged ----
set('E12', '2026-11-10', { clock_in: '09:27' });                                           // D3
set('E12', '2026-11-25', { clock_in: '09:42' });
leave('E12', 'ANNUAL', ['2026-11-16', '2026-11-17', '2026-11-18']);                        // D4
set('E12', '2026-11-05', { clock_in: '09:00', clock_out: '20:30' });                       // D5
leave('E03', 'SICK', ['2026-11-20', '2026-11-23']);                                        // D6

const out = [...rows.values()].sort(
  (a, b) => a.date.localeCompare(b.date) || a.employee_id.localeCompare(b.employee_id));
const dup = out.findIndex((r) => r.employee_id === 'E01' && r.date === '2026-11-06');
out.splice(dup + 1, 0, { ...out[dup] });                                                   // P5

const csv = ['employee_id,name,date,clock_in,clock_out,leave_type',
  ...out.map((r) => [r.employee_id, r.name, r.date, r.clock_in, r.clock_out, r.leave_type].join(','))]
  .join('\n') + '\n';

const dir = new URL('../data/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL('sample_attendance.csv', dir), csv);
console.log(`Wrote ${out.length} rows to data/sample_attendance.csv`);
