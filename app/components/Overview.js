'use client';

import { GROUPS, buildCalendar, formatDay, period, topTone } from './format';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function CalendarCell({ cell }) {
  if (!cell.inRange) return <span className="cal cal-out" aria-hidden="true" />;

  const marked = cell.dayFlags.length > 0 ? cell.dayFlags : cell.weekFlags;
  const label = formatDay(cell.iso);

  if (marked.length === 0) {
    return (
      <span className={`cal ${cell.weekend ? 'cal-weekend' : 'cal-clear'}`} title={`${label}: no flags`}>
        {cell.day}
      </span>
    );
  }

  const first = marked.reduce((a, b) => (a.number < b.number ? a : b));
  const look = cell.dayFlags.length > 0 ? 'cal-solid' : 'cal-week';
  const summary = `${label}: ${marked.map((flag) => flag.name).join(', ')}`;

  return (
    <a
      className={`cal ${look} tone-${topTone(marked)}`}
      href={`#flag-${first.number}`}
      title={summary}
      aria-label={`${summary}. Go to flag ${first.number}.`}
    >
      {cell.day}
      {cell.dayFlags.length > 1 && (
        <span className="cal-count" aria-hidden="true">
          {cell.dayFlags.length}
        </span>
      )}
    </a>
  );
}

export default function Overview({ fileName, summary, flags }) {
  const cells = buildCalendar(summary.from, summary.to, flags);
  const counts = GROUPS.map((group) => ({
    ...group,
    count: flags.filter((flag) => flag.kind === group.kind).length,
  })).filter((group) => group.count > 0);

  return (
    <section className="overview" aria-label="Summary of the file">
      <div>
        <h2 className="overview-title">{fileName}</h2>
        <dl className="fact-grid">
          <div className="fact">
            <dt>People</dt>
            <dd>{summary.employees}</dd>
          </div>
          <div className="fact">
            <dt>Rows read</dt>
            <dd>{summary.rows}</dd>
          </div>
          <div className="fact">
            <dt>Period</dt>
            <dd className="fact-text">{period(summary.from, summary.to)}</dd>
          </div>
          <div className="fact">
            <dt>Flags</dt>
            <dd>{flags.length}</dd>
            <dd className="fact-breakdown">
              {counts.map((group) => (
                <span className="dot-item" key={group.kind}>
                  <i className={`dot tone-${group.tone}`} aria-hidden="true" />
                  {group.count} {group.count === 1 ? group.shortOne : group.short}
                </span>
              ))}
            </dd>
          </div>
        </dl>
      </div>

      {cells.length <= 84 && (
        <div className="calendar">
          <h3 className="calendar-title">Flagged days</h3>
          <div className="calendar-grid">
            {WEEKDAYS.map((day, index) => (
              <span className="calendar-head" key={index} aria-hidden="true">
                {day}
              </span>
            ))}
            {cells.map((cell) => (
              <CalendarCell key={cell.iso} cell={cell} />
            ))}
          </div>
          <p className="calendar-key">
            A filled day has a flag on that date. An outlined day belongs to a flagged week. Select
            a day to jump to its flag.
          </p>
        </div>
      )}
    </section>
  );
}
