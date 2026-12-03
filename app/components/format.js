const DAY_MS = 86400000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TONE_ORDER = ['fix', 'check', 'pattern', 'other'];

export const TYPE_LABELS = {
  MISSING_PUNCH: 'Missing punch',
  IMPOSSIBLE_TIMES: 'Times out of order',
  DUPLICATE_ENTRY: 'Duplicate row',
  LEAVE_WORK_CONFLICT: 'Leave and work on one day',
  UNEXPLAINED_ABSENCE: 'No hours, no leave',
  LONG_SHIFT: 'Very long day',
  WEEKLY_HOURS_HIGH: 'High weekly hours',
  REPEATED_LATE: 'Late several times',
  SICK_NEXT_TO_WEEKEND: 'Sick days next to weekends',
};

export const GROUPS = [
  {
    kind: 'Fix the record',
    tone: 'fix',
    short: 'to fix',
    shortOne: 'to fix',
    help: 'The record is wrong or incomplete. Correct it before payroll.',
  },
  {
    kind: 'Check with the person',
    tone: 'check',
    short: 'to check',
    shortOne: 'to check',
    help: 'The record may be right. Ask before changing anything.',
  },
  {
    kind: 'Pattern',
    tone: 'pattern',
    short: 'patterns',
    shortOne: 'pattern',
    help: 'Seen across several days. A reason to ask, not proof of anything.',
  },
];

const longDay = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const toTime = (isoDate) => Date.parse(`${isoDate}T00:00:00Z`);
const toIso = (time) => new Date(time).toISOString().slice(0, 10);

export function toneOf(kind) {
  return GROUPS.find((group) => group.kind === kind)?.tone ?? 'other';
}

export function topTone(flags) {
  return TONE_ORDER.find((tone) => flags.some((flag) => toneOf(flag.kind) === tone)) ?? 'other';
}

export function formatDay(isoDate) {
  return longDay.format(new Date(toTime(isoDate)));
}

export function formatShort(isoDate) {
  return shortDay.format(new Date(toTime(isoDate)));
}

export function period(from, to) {
  const fromYear = from.slice(0, 4);
  const toYear = to.slice(0, 4);
  const start = fromYear === toYear ? formatShort(from) : `${formatShort(from)} ${fromYear}`;
  return `${start} to ${formatShort(to)} ${toYear}`;
}

export function formatWhen(flag) {
  if (!flag.when) return 'Across the file';
  const day = formatDay(flag.when);
  return flag.type === 'WEEKLY_HOURS_HIGH' ? `Week of ${day}` : day;
}

function flagDates(flag) {
  const listed = (flag.tokens ?? []).filter((token) => ISO_DATE.test(token));
  if (listed.length > 0) return listed;
  return flag.when ? [flag.when] : [];
}

// One cell per calendar day, from the Monday before the first date to the Sunday after the last.
export function buildCalendar(from, to, flags) {
  const start = toTime(from);
  const end = toTime(to);
  const byDay = new Map();
  const weeks = [];
  for (const flag of flags) {
    if (flag.type === 'WEEKLY_HOURS_HIGH' && flag.when) {
      weeks.push({ start: toTime(flag.when), flag });
      continue;
    }
    for (const iso of flagDates(flag)) {
      if (!byDay.has(iso)) byDay.set(iso, []);
      byDay.get(iso).push(flag);
    }
  }

  const gridStart = start - ((new Date(start).getUTCDay() + 6) % 7) * DAY_MS;
  const gridEnd = end + ((7 - new Date(end).getUTCDay()) % 7) * DAY_MS;
  const cells = [];
  for (let time = gridStart; time <= gridEnd; time += DAY_MS) {
    const date = new Date(time);
    const iso = toIso(time);
    const inRange = time >= start && time <= end;
    cells.push({
      iso,
      day: date.getUTCDate(),
      weekend: date.getUTCDay() === 0 || date.getUTCDay() === 6,
      inRange,
      dayFlags: inRange ? (byDay.get(iso) ?? []) : [],
      weekFlags: inRange
        ? weeks.filter((week) => time >= week.start && time < week.start + 7 * DAY_MS).map((week) => week.flag)
        : [],
    });
  }
  return cells;
}

export function toCsv(flags, review) {
  const cell = (value) => {
    const text = String(value ?? '');
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = ['decision', 'note', 'group', 'type', 'employee_id', 'name', 'when', 'explanation'];
  const lines = flags.map((flag) => {
    const entry = review[flag.key] ?? {};
    return [entry.decision, entry.note, flag.kind, flag.type, flag.employeeId, flag.name, flag.when, flag.explanation]
      .map(cell)
      .join(',');
  });
  return [header.join(','), ...lines].join('\n');
}
