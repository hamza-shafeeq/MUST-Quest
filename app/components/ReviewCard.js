'use client';

import { toneOf } from './format';

export default function ReviewCard({ flags, review, onDownload }) {
  const decided = flags.filter((flag) => review[flag.key]?.decision).length;
  const ready = flags.length > 0 && decided === flags.length;
  const percent = flags.length > 0 ? Math.round((decided / flags.length) * 100) : 0;

  return (
    <section className="review" aria-label="Review progress">
      <div className="review-status">
        <h2>Your review</h2>
        <p role="status">
          {decided} of {flags.length} decided
        </p>
        <div className="meter" aria-hidden="true">
          <div className="meter-fill" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div>
        <ol className="slots">
          {flags.map((flag) => {
            const decision = review[flag.key]?.decision;
            const state =
              decision === 'Confirmed' ? 'confirmed' : decision === 'Dismissed' ? 'dismissed' : 'open';
            return (
              <li key={flag.key}>
                <a
                  className={`slot slot-${state} tone-${toneOf(flag.kind)}`}
                  href={`#flag-${flag.number}`}
                  aria-label={`Flag ${flag.number}, ${flag.name}, ${decision ?? 'not decided'}`}
                >
                  {flag.number}
                </a>
              </li>
            );
          })}
        </ol>
        <p className="legend">
          <span className="legend-item">
            <i className="key key-open" aria-hidden="true" />
            Not decided
          </span>
          <span className="legend-item">
            <i className="key key-confirmed" aria-hidden="true" />
            Confirmed
          </span>
          <span className="legend-item">
            <i className="key key-dismissed" aria-hidden="true" />
            Dismissed
          </span>
        </p>
      </div>

      <div className="review-action">
        <button className="button button-brand" type="button" onClick={onDownload} disabled={!ready}>
          Download reviewed list
        </button>
        <p>
          {ready
            ? 'Every flag has a decision. The list is ready.'
            : 'Decide on every flag to unlock the download.'}
        </p>
      </div>
    </section>
  );
}
