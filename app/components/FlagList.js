'use client';

import { GROUPS, TYPE_LABELS, formatWhen } from './format';

const CHOICES = [
  ['Confirmed', 'Confirm', 'Needs follow-up'],
  ['Dismissed', 'Dismiss', 'Record is fine'],
];

function FlagRow({ flag, entry, onDecide, onNote }) {
  const decision = entry?.decision;
  const state =
    decision === 'Confirmed' ? 'confirmed' : decision === 'Dismissed' ? 'dismissed' : 'open';

  return (
    <li id={`flag-${flag.number}`} className={`flag flag-${state}`}>
      <span className="flag-number" aria-hidden="true">
        {flag.number}
      </span>
      <div className="flag-who">
        <strong>{flag.name}</strong>
        <span className="flag-when">{formatWhen(flag)}</span>
        <span className="badge">{TYPE_LABELS[flag.type] ?? flag.type}</span>
      </div>
      <div className="flag-body">
        <p>{flag.explanation}</p>
        <input
          className="note"
          type="text"
          value={entry?.note ?? ''}
          placeholder="Add a note (optional)"
          aria-label={`Note for flag ${flag.number}, ${flag.name}`}
          onChange={(event) => onNote(flag.key, event.target.value)}
        />
      </div>
      <div
        className="flag-actions"
        role="group"
        aria-label={`Decision for flag ${flag.number}, ${flag.name}`}
      >
        {CHOICES.map(([value, label, meaning]) => (
          <button
            key={value}
            type="button"
            className="choice"
            aria-pressed={decision === value}
            onClick={() => onDecide(flag.key, value)}
          >
            <span className="choice-label">{decision === value ? value : label}</span>
            <span className="choice-meaning">{meaning}</span>
          </button>
        ))}
      </div>
    </li>
  );
}

export default function FlagList({ flags, review, onDecide, onNote }) {
  const known = new Set(GROUPS.map((group) => group.kind));
  const groups = [...GROUPS, { kind: 'Other', tone: 'other', help: '' }]
    .map((group) => ({
      ...group,
      flags: flags.filter((flag) =>
        group.kind === 'Other' ? !known.has(flag.kind) : flag.kind === group.kind),
    }))
    .filter((group) => group.flags.length > 0);

  return groups.map((group) => (
    <section className={`group tone-${group.tone}`} key={group.kind}>
      <header className="group-head">
        <span className="group-marker" aria-hidden="true" />
        <div>
          <h2>{group.kind}</h2>
          <p>
            {group.flags.length} {group.flags.length === 1 ? 'flag' : 'flags'}. {group.help}
          </p>
        </div>
      </header>
      <ul className="flags">
        {group.flags.map((flag) => (
          <FlagRow
            key={flag.key}
            flag={flag}
            entry={review[flag.key]}
            onDecide={onDecide}
            onNote={onNote}
          />
        ))}
      </ul>
    </section>
  ));
}
