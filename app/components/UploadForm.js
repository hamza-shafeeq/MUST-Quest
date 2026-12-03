'use client';

import { useState } from 'react';

export default function UploadForm({ busy, onCheck }) {
  const [file, setFile] = useState(null);

  function submit(event) {
    event.preventDefault();
    if (file) onCheck(file);
  }

  return (
    <form className="upload" onSubmit={submit}>
      <label className="upload-label" htmlFor="timesheet">
        Timesheet file
      </label>
      <div className="upload-row">
        <input
          id="timesheet"
          type="file"
          accept=".csv,text/csv"
          aria-describedby="timesheet-help"
          onChange={(event) => setFile(event.target.files[0] ?? null)}
        />
        <button className="button button-brand" type="submit" disabled={!file || busy}>
          {busy ? 'Checking the file' : 'Check this file'}
        </button>
      </div>
      <p id="timesheet-help" className="hint">
        A CSV with the columns employee_id, date, clock_in and clock_out. The columns name and
        leave_type are optional. Write dates as 2026-11-04 and times as 09:02.
      </p>
    </form>
  );
}
