// Pure functions: the same code runs from the CLI, the eval and the Next.js route.
// The limits below are placeholders. Set them to the team's own policy.
export const DEFAULT_CONFIG = {
  weekendDays: [6, 0],             // 0 = Sunday ... 6 = Saturday
  holidays: [],                    // extra 'YYYY-MM-DD' dates nobody is expected to work
  maxShiftHours: 12,               // a single day longer than this is flagged
  maxWeekHours: 48,                // a Monday-to-Sunday total above this is flagged
  lateMinutes: 20,                 // minutes after the person's own usual start
  lateMinDays: 3,                  // late on this many days in the file -> one flag
  minDaysForPattern: 5,            // worked days needed before judging "usual"
  sickLeaveTypes: ['SICK'],        // set to [] to switch the sick-day pattern off
  sickNextToWeekendMin: 3,         // sick days touching a weekend -> one flag
  partialLeaveTypes: ['HALF_DAY'], // leave that may share a day with clock times
};

const DAY_MS = 86400000;
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const KIND_ORDER = ['Fix the record', 'Check with the person', 'Pattern'];
const KIND = {
  MISSING_PUNCH: KIND_ORDER[0],
  IMPOSSIBLE_TIMES: KIND_ORDER[0],
  DUPLICATE_ENTRY: KIND_ORDER[0],
  LEAVE_WORK_CONFLICT: KIND_ORDER[0],
  UNEXPLAINED_ABSENCE: KIND_ORDER[1],
  LONG_SHIFT: KIND_ORDER[1],
  WEEKLY_HOURS_HIGH: KIND_ORDER[1],
  REPEATED_LATE: KIND_ORDER[2],
  SICK_NEXT_TO_WEEKEND: KIND_ORDER[2],
};

const ALIASES = new Map(Object.entries({
  employee_id: 'employee_id', emp_id: 'employee_id', id: 'employee_id', employee_code: 'employee_id',
  name: 'name', employee: 'name', employee_name: 'name',
  date: 'date', work_date: 'date',
  clock_in: 'clock_in', in: 'clock_in', time_in: 'clock_in', check_in: 'clock_in',
  clock_out: 'clock_out', out: 'clock_out', time_out: 'clock_out', check_out: 'clock_out',
  leave_type: 'leave_type', leave: 'leave_type',
}));
const REQUIRED = ['employee_id', 'date', 'clock_in', 'clock_out'];

const canon = (h) =>
  ALIASES.get(String(h).replace(/^\ufeff/, '').trim().toLowerCase().replace(/[\s-]+/g, '_'));
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const weekdayOf = (t) => new Date(t).getUTCDay();
const mondayOf = (t) => t - ((weekdayOf(t) + 6) % 7) * DAY_MS;
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const hours1 = (m) => String(Math.round(m / 6) / 10); // minutes -> hours, one decimal

// All dates are handled in UTC so the result does not depend on the machine's timezone.
function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return iso(t) === s ? t : null; // rejects dates like 2026-02-31
}

function parseTime(s) {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(s);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return +m[1] * 60 + +m[2];
}

function median(nums) {
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function normalize(rawRows) {
  const rows = [];
  const unreadable = [];
  rawRows.forEach((raw, i) => {
    const line = i + 2; // line 1 is the header
    const r = {};
    for (const [header, value] of Object.entries(raw)) {
      const key = canon(header);
      if (key) r[key] = String(value ?? '').trim();
    }
    const date = parseDate(r.date ?? '');
    const start = r.clock_in ? parseTime(r.clock_in) : null;
    const end = r.clock_out ? parseTime(r.clock_out) : null;
    if (!r.employee_id) {
      unreadable.push({ line, reason: 'no employee_id' });
    } else if (date === null) {
      unreadable.push({ line, reason: `date "${r.date ?? ''}" is not YYYY-MM-DD` });
    } else if ((r.clock_in && start === null) || (r.clock_out && end === null)) {
      unreadable.push({ line, reason: 'a clock time is not HH:MM' });
    } else {
      rows.push({
        line, id: r.employee_id, name: r.name || r.employee_id,
        date, start, end, leave: (r.leave_type ?? '').toUpperCase(),
      });
    }
  });
  return { rows, unreadable };
}

export function analyze(rawRows, userConfig = {}) {
  const cfg = { ...DEFAULT_CONFIG, ...userConfig };
  const empty = { flags: [], unreadable: [], summary: null };

  if (!rawRows.length) return { ...empty, error: 'The file has no data rows.' };
  const present = new Set(Object.keys(rawRows[0]).map(canon));
  const missing = REQUIRED.filter((c) => !present.has(c));
  if (missing.length) return { ...empty, error: `Missing column(s): ${missing.join(', ')}.` };

  const { rows, unreadable } = normalize(rawRows);
  if (!rows.length) return { ...empty, unreadable, error: 'No row could be read. Check the date and time formats.' };

  const flags = [];
  const flag = (type, who, when, tokens, template) =>
    flags.push({
      key: `${type}|${who.id}|${when}`,
      type, kind: KIND[type], employeeId: who.id, name: who.name, when, tokens, template,
      explanation: template.replace('[NAME]', () => who.name),
    });

  // 1. Duplicates. Keep the first row per person per date so hours are never counted twice.
  const days = new Map();
  const dupes = new Map();
  for (const r of rows) {
    const k = `${r.id}|${r.date}`;
    if (!days.has(k)) { days.set(k, r); continue; }
    if (!dupes.has(k)) dupes.set(k, [days.get(k).line]);
    dupes.get(k).push(r.line);
  }
  for (const [k, lines] of dupes) {
    const d = days.get(k);
    flag('DUPLICATE_ENTRY', d, iso(d.date), [iso(d.date), `${lines.length} rows`],
      `[NAME] has ${lines.length} rows for ${iso(d.date)} (file lines ${lines.join(' and ')}), which would count that day twice.`);
  }

  // 2. Checks on a single day.
  for (const d of days.values()) {
    const date = iso(d.date);
    const hasIn = d.start !== null;
    const hasOut = d.end !== null;
    const fullLeave = d.leave !== '' && !cfg.partialLeaveTypes.includes(d.leave);
    d.minutes = null;
    d.entry = hasIn || hasOut || d.leave !== '';

    if (fullLeave && (hasIn || hasOut)) {
      flag('LEAVE_WORK_CONFLICT', d, date, [date, d.leave],
        `[NAME] is marked as ${d.leave} leave on ${date} but also has clock times (${hasIn ? hhmm(d.start) : 'none'} to ${hasOut ? hhmm(d.end) : 'none'}), so one of the two records is wrong.`);
    } else if (hasIn !== hasOut) {
      flag('MISSING_PUNCH', d, date, [date, hhmm(hasIn ? d.start : d.end)], hasIn
        ? `[NAME] has a clock-in at ${hhmm(d.start)} on ${date} but no clock-out, so that day's hours cannot be counted.`
        : `[NAME] has a clock-out at ${hhmm(d.end)} on ${date} but no clock-in, so that day's hours cannot be counted.`);
    }

    if (hasIn && hasOut) {
      if (d.end <= d.start) {
        flag('IMPOSSIBLE_TIMES', d, date, [date, hhmm(d.start), hhmm(d.end)],
          `[NAME] has a clock-out (${hhmm(d.end)}) that is not after the clock-in (${hhmm(d.start)}) on ${date}, which looks like swapped or mistyped times.`);
      } else {
        d.minutes = d.end - d.start;
        if (d.minutes > cfg.maxShiftHours * 60) {
          flag('LONG_SHIFT', d, date, [date, hours1(d.minutes)],
            `[NAME] is recorded as working ${hours1(d.minutes)} hours on ${date} (${hhmm(d.start)} to ${hhmm(d.end)}), above the ${cfg.maxShiftHours}-hour daily limit.`);
        }
      }
    }
  }

  // 3. Group by person.
  const people = new Map();
  for (const d of days.values()) {
    if (!people.has(d.id)) people.set(d.id, { id: d.id, name: d.name, days: [] });
    people.get(d.id).days.push(d);
  }

  // 4. Which dates are working days? A weekday counts when at least half the people
  //    have an entry, so a holiday nobody worked is detected without any setup.
  let from = Infinity;
  let to = -Infinity;
  const entriesOn = new Map();
  for (const d of days.values()) {
    from = Math.min(from, d.date);
    to = Math.max(to, d.date);
    if (!d.entry) continue;
    if (!entriesOn.has(d.date)) entriesOn.set(d.date, new Set());
    entriesOn.get(d.date).add(d.id);
  }
  const workingDays = [];
  for (let t = from; t <= to; t += DAY_MS) {
    if (cfg.weekendDays.includes(weekdayOf(t)) || cfg.holidays.includes(iso(t))) continue;
    if ((entriesOn.get(t)?.size ?? 0) * 2 >= people.size) workingDays.push(t);
  }

  // 5. Checks across one person's rows.
  for (const p of people.values()) {
    p.days.sort((a, b) => a.date - b.date);
    const first = p.days[0].date;
    const last = p.days[p.days.length - 1].date;
    const byDate = new Map(p.days.map((d) => [d.date, d]));

    // Weekly total
    const weeks = new Map();
    for (const d of p.days) {
      if (d.minutes === null) continue;
      const monday = mondayOf(d.date);
      weeks.set(monday, (weeks.get(monday) ?? 0) + d.minutes);
    }
    for (const [monday, mins] of weeks) {
      if (mins > cfg.maxWeekHours * 60) {
        flag('WEEKLY_HOURS_HIGH', p, iso(monday), [iso(monday), hours1(mins)],
          `[NAME] logged ${hours1(mins)} hours in the week starting ${iso(monday)}, above the ${cfg.maxWeekHours}-hour weekly limit.`);
      }
    }

    // Repeatedly late, judged against this person's own usual start
    const worked = p.days.filter((d) => d.minutes !== null);
    if (worked.length >= cfg.minDaysForPattern) {
      const usual = median(worked.map((d) => d.start));
      const late = worked.filter((d) => d.start >= usual + cfg.lateMinutes);
      if (late.length >= cfg.lateMinDays) {
        const dates = late.map((d) => iso(d.date));
        flag('REPEATED_LATE', p, '', [`${late.length} days`, ...dates],
          `[NAME] clocked in at least ${cfg.lateMinutes} minutes after their usual ${hhmm(Math.round(usual))} start on ${late.length} days (${dates.join(', ')}).`);
      }
    }

    // Sick days that touch a weekend
    const isWeekend = (t) => cfg.weekendDays.includes(weekdayOf(t));
    const sick = p.days.filter((d) => cfg.sickLeaveTypes.includes(d.leave) && !isWeekend(d.date)
      && (isWeekend(d.date - DAY_MS) || isWeekend(d.date + DAY_MS)));
    if (sick.length >= cfg.sickNextToWeekendMin) {
      const dates = sick.map((d) => iso(d.date));
      flag('SICK_NEXT_TO_WEEKEND', p, '', [`${sick.length} sick days`, ...dates],
        `[NAME] has ${sick.length} sick days next to a weekend (${dates.join(', ')}), which is a pattern to ask about and not proof of anything.`);
    }

    // Unexplained absence: only on weekdays this person normally works
    const expected = new Set();
    for (let wd = 0; wd < 7; wd++) {
      const same = workingDays.filter((t) => t >= first && t <= last && weekdayOf(t) === wd);
      const attended = same.filter((t) => byDate.get(t)?.entry).length;
      if (same.length >= 2 && attended * 2 >= same.length) expected.add(wd);
    }
    for (const t of workingDays) {
      if (t < first || t > last || !expected.has(weekdayOf(t)) || byDate.get(t)?.entry) continue;
      flag('UNEXPLAINED_ABSENCE', p, iso(t), [iso(t)],
        `[NAME] has no hours and no leave recorded for ${DAY_NAMES[weekdayOf(t)]} ${iso(t)}, a day of the week they normally work.`);
    }
  }

  flags.sort((a, b) =>
    KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)
    || a.when.localeCompare(b.when) || a.employeeId.localeCompare(b.employeeId));

  return {
    flags,
    unreadable,
    summary: { rows: rawRows.length, employees: people.size, from: iso(from), to: iso(to) },
  };
}
