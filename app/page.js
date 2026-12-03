'use client';

import { useState } from 'react';
import { BRAND, TallyMark } from './components/brand';
import UploadForm from './components/UploadForm';
import Overview from './components/Overview';
import ReviewCard from './components/ReviewCard';
import FlagList from './components/FlagList';
import { toCsv } from './components/format';

export default function Home() {
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState(null);
  const [review, setReview] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function checkFile(file) {
    setBusy(true);
    setError('');
    setResult(null);
    setReview({});
    setFileName(file.name);
    const body = new FormData();
    body.append('file', file);
    try {
      const response = await fetch('/api/check', { method: 'POST', body });
      const json = await response.json();
      if (response.ok) {
        setResult(json);
      } else {
        const first = json.unreadable?.[0];
        const detail = first ? ` First problem: line ${first.line}, ${first.reason}.` : '';
        setError((json.error || 'The file could not be read.') + detail);
      }
    } catch {
      setError('The checker did not respond. Make sure the app is still running, then try again.');
    } finally {
      setBusy(false);
    }
  }

  function decide(key, decision) {
    setReview((previous) => {
      const current = previous[key] ?? {};
      const next = current.decision === decision ? undefined : decision;
      return { ...previous, [key]: { ...current, decision: next } };
    });
  }

  function addNote(key, note) {
    setReview((previous) => ({ ...previous, [key]: { ...(previous[key] ?? {}), note } }));
  }

  const flags = (result?.flags ?? []).map((flag, index) => ({ ...flag, number: index + 1 }));
  const unreadable = result?.unreadable ?? [];

  function downloadReviewed() {
    const blob = new Blob([toCsv(flags, review)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reviewed_flags_${result.summary.from}_to_${result.summary.to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="hero">
        <div className="hero-inner">
          <header className="topbar">
            <div className="brand">
              <TallyMark size={30} />
              <span>{BRAND.name}</span>
            </div>
            <p className="promise">Sends nothing to anyone. You decide on every flag.</p>
          </header>
          <div className="hero-copy">
            <h1>Find what looks off in a timesheet</h1>
            <p>
              Upload the export. {BRAND.name} lists the unusual days and patterns, and says why in
              one sentence each.
            </p>
          </div>
          <TallyMark className="hero-mark" size={280} />
        </div>
      </div>

      <main className="page">
        <UploadForm busy={busy} onCheck={checkFile} />

        {error && (
          <div className="notice" role="alert">
            <strong>This file was not checked.</strong> {error}
          </div>
        )}

        {result && (
          <>
            <Overview fileName={fileName} summary={result.summary} flags={flags} />

            {unreadable.length > 0 && (
              <div className="notice" role="alert">
                <strong>
                  {unreadable.length} {unreadable.length === 1 ? 'row was' : 'rows were'} not checked.
                </strong>{' '}
                Fix them in the file and upload it again.
                <ul>
                  {unreadable.slice(0, 10).map((row) => (
                    <li key={row.line}>
                      Line {row.line}: {row.reason}
                    </li>
                  ))}
                  {unreadable.length > 10 && <li>And {unreadable.length - 10} more.</li>}
                </ul>
              </div>
            )}

            {flags.length === 0 ? (
              <p className="empty">
                No flags. Nothing in this file looks unusual against the current rules.
              </p>
            ) : (
              <>
                <ReviewCard flags={flags} review={review} onDownload={downloadReviewed} />
                <FlagList flags={flags} review={review} onDecide={decide} onNote={addNote} />
              </>
            )}

            {result.aiNote && <p className="ai-note">{result.aiNote}</p>}
          </>
        )}
      </main>

      <footer className="footer">
        <TallyMark size={18} />
        <span>{BRAND.name} is a prototype. The sample data is fictional.</span>
      </footer>
    </>
  );
}
