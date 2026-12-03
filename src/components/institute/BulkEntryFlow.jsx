import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listStudents, createBulkRows } from '../../services/instituteService.js';
import { searchPublicCourses } from '../../services/publicService.js';

/**
 * BulkEntryFlow — table-based bulk certificate entry.
 *
 * Rows reference EXISTING students (picked by name or the institute's own
 * student code) and existing courses (name or code). Marks + optional grade.
 * The certificate type (Typing / General) is derived from the course, exactly
 * as the PDF generator does.
 *
 * Supports pasting rows copied from Excel/Google Sheets (tab- or
 * comma-separated) via the paste box or directly into the first row's
 * Student Name cell.
 *
 * Props: onBack(), onCreated(batch) — called with the created BatchResponse
 * so the modal can move on to payment.
 */

const MAX_ROWS = 200;

let rowSeq = 0;
const blankRow = () => ({
  key: ++rowSeq,
  name: '', code: '', courseText: '', course: null,
  marks: '', grade: '',
  errors: {},        // field → message
  serverError: '',   // reason a row was skipped server-side
  status: '',        // '' | 'created'
});

const certTypeOf = (course) =>
  course && /typing/i.test(course.name ?? '') ? 'Typing' : course ? 'General' : '';

// ── Client-side matching against the loaded students/courses ──
function matchStudent(students, code, name) {
  const c = (code ?? '').trim().toLowerCase();
  if (c) {
    const byCode = students.find(s => (s.studentId ?? '').toLowerCase() === c);
    if (byCode) return byCode;
  }
  const n = (name ?? '').trim().toLowerCase();
  if (n) {
    const byName = students.filter(s => (s.fullName ?? '').toLowerCase() === n);
    if (byName.length === 1) return byName[0];   // unique name match only
  }
  return null;
}

function matchCourse(courses, text) {
  const t = (text ?? '').trim().toLowerCase();
  if (!t) return null;
  return (
    courses.find(c => (c.code ?? '').toLowerCase() === t) ??
    courses.find(c => (c.name ?? '').toLowerCase() === t) ??
    null
  );
}

// ── Excel / Sheets paste parsing ─────────────────────────────
function looksLikeHeader(cells) {
  const joined = cells.join(' ').toLowerCase();
  return /name/.test(joined) && /(id|course|student)/.test(joined);
}

const isTypeColumn = (v) => /typing|general|certificate|^type$/i.test(v ?? '');

function parsePasted(text) {
  const out = [];
  for (const line of (text ?? '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = (line.includes('\t') ? line.split('\t') : line.split(',')).map(c => c.trim());
    if (!cells.some(Boolean)) continue;
    if (looksLikeHeader(cells)) continue;
    // Expected column order: Name, Student ID, Course, Marks, Grade (Certificate Type column ignored)
    out.push({
      name:  cells[0] ?? '',
      code:  cells[1] ?? '',
      courseText: cells[2] ?? '',
      marks: cells[3] ?? '',
      grade: cells[4] && !isTypeColumn(cells[4]) ? cells[4] : '',
    });
  }
  return out;
}

export default function BulkEntryFlow({ onBack, onCreated }) {
  const [students, setStudents]       = useState(null);  // null = loading
  const [courses, setCourses]         = useState(null);
  const [rows, setRows]               = useState([blankRow(), blankRow(), blankRow()]);
  const [pasteOpen, setPasteOpen]     = useState(false);
  const [pasteText, setPasteText]     = useState('');
  const [loading, setLoading]         = useState(false); // submit in flight
  const [error, setError]             = useState('');
  const [result, setResult]           = useState(null);  // BulkCreateResult
  const [touched, setTouched]         = useState(false); // show inline errors after first submit attempt
  const nameInputRef = useRef(null);

  // Load this institute's students (paged loop) + the public course catalog once.
  useEffect(() => {
    (async () => {
      const acc = [];
      try {
        for (let page = 0; page < 10; page++) {   // cap at 1000 students
          const body = await listStudents({ page, size: 100 });
          const content = body?.data?.content ?? [];
          acc.push(...content);
          const last = body?.data?.last ?? true;
          if (last || content.length === 0) break;
        }
      } catch { /* fall back to manual code entry + server validation */ }
      setStudents(acc);
    })();
    (async () => {
      const acc = [];
      try {
        for (let page = 0; page < 5; page++) {     // cap at 500 courses
          const body = await searchPublicCourses({ page, size: 100 });
          const content = body?.data?.content ?? [];
          acc.push(...content);
          const last = body?.data?.last ?? true;
          if (last || content.length === 0) break;
        }
      } catch { /* server validation still catches bad courses */ }
      setCourses(acc);
    })();
  }, []);

  // ── Row helpers ───────────────────────────────────────────
  const addRow = () =>
    setRows(rs => (rs.length >= MAX_ROWS ? rs : [...rs, blankRow()]));

  const removeRow = (key) =>
    setRows(rs => (rs.length <= 1 ? [blankRow()] : rs.filter(r => r.key !== key)));

  const clearAll = () => {
    setRows([blankRow(), blankRow(), blankRow()]);
    setError(''); setResult(null); setTouched(false);
    nameInputRef.current?.focus();
  };

  // Resolve name/code text against the loaded students list.
  const resolveStudent = (row) => matchStudent(students ?? [], row.code, row.name);

  const setCell = (key, field, value) =>
    setRows(rs => rs.map(r => {
      if (r.key !== key) return r;
      const next = { ...r, [field]: value, serverError: '' };
      if (field === 'code' || field === 'name') {
        const m = matchStudent(students ?? [], next.code, next.name);
        if (m) { next.code = m.studentId; next.name = m.fullName; }
      }
      if (field === 'courseText') {
        next.course = matchCourse(courses ?? [], value);
      }
      return next;
    }));

  // ── Validation (per row, computed live) ────────────────────
  const validate = useCallback((rs) => {
    const seen = new Map();
    return rs.map(r => {
      const errors = {};
      const student = r.code || r.name ? resolveStudent(r) : null;
      const course  = r.course ?? matchCourse(courses ?? [], r.courseText);
      if (r.name.trim() || r.code.trim() || r.courseText.trim() || r.marks.trim() || r.grade.trim()) {
        if (!student) errors.code = r.code
          ? `No student found with ID “${r.code}” in your institute`
          : 'Enter a valid Student ID or full name (pick from suggestions)';
        if (!course) errors.courseText = r.courseText
          ? `Course “${r.courseText}” not found`
          : 'Course is required';
        if (!r.marks.trim()) errors.marks = 'Marks are required';
        if (student && course) {
          const key = `${student.id}|${course.id}`;
          if (seen.has(key)) errors.code = `Duplicate of row ${seen.get(key)} (same student & course)`;
          else seen.set(key, rs.indexOf(r) + 1);
        }
      }
      return { ...r, errors, _student: student, _course: course };
    });
  }, [students, courses, resolveStudent]);

  const validated = useMemo(() => validate(rows), [rows, validate]);

  const filledRows = validated.filter(r =>
    r.name.trim() || r.code.trim() || r.courseText.trim() || r.marks.trim() || r.grade.trim());
  const errorRows  = filledRows.filter(r => Object.keys(r.errors).length > 0 || r.serverError);
  const readyRows   = filledRows.filter(r => Object.keys(r.errors).length === 0 && !r.serverError);

  // ── Paste ─────────────────────────────────────────────────
  const fillFromPasted = (parsed, startRowKey) => {
    if (!parsed.length) return;
    setRows(rs => {
      const startIdx = Math.max(0, rs.findIndex(r => r.key === startRowKey));
      const next = [...rs];
      parsed.forEach((p, i) => {
        const row = { ...blankRow(), ...p };
        const m = matchStudent(students ?? [], row.code, row.name);
        if (m) { row.code = m.studentId; row.name = m.fullName; }
        row.course = matchCourse(courses ?? [], row.courseText);
        if (startIdx + i < next.length) next[startIdx + i] = row;
        else next.push(row);
      });
      return next;
    });
  };

  const handlePaste = (e, rowKey) => {
    const text = e.clipboardData?.getData('text');
    if (!text || (!text.includes('\n') && !text.includes('\t'))) return; // normal paste
    e.preventDefault();
    fillFromPasted(parsePasted(text), rowKey);
  };

  // ── Submit ────────────────────────────────────────────────
  const submit = async () => {
    setTouched(true);
    setError('');
    if (filledRows.length === 0) { setError('Add at least one student before submitting.'); return; }
    if (errorRows.length > 0)   { setError(`Fix the ${errorRows.length} highlighted row${errorRows.length > 1 ? 's' : ''} before submitting.`); return; }
    if (readyRows.length === 0) { setError('No valid rows to submit.'); return; }

    const payload = readyRows.map(r => {
      const s = r._student ?? resolveStudent(r);
      const c = r._course ?? r.course ?? matchCourse(courses ?? [], r.courseText);
      return {
        studentId: s.studentId,
        course:    c.code,
        marks:     r.marks.trim(),
        grade:     r.grade.trim() || null,
      };
    });

    setLoading(true);
    try {
      const res = await createBulkRows(payload);
      const data   = res.data;                     // BulkCreateResult
      const skipped = data.skippedRows ?? [];       // rowNumber is 1-based over payload

      // Apply the outcome to the table: created rows are consumed, skipped rows stay.
      setRows(rs => {
        const readyList = rs.filter(r => Object.keys(r.errors).length === 0 && !r.serverError);
        const byKey = new Map(readyList.map((r, i) => [r.key, i]));
        return rs.map(r => {
          const i = byKey.get(r.key);
          if (i === undefined) return r;             // not part of this submission
          const skippedRow = skipped.find(s => s.rowNumber === i + 1);
          if (skippedRow) {
            return { ...r, serverError: (skippedRow.errors ?? []).join('; ') || 'Skipped by the server', status: '' };
          }
          return { ...r, status: 'created', serverError: '' };
        });
      });

      if (data.createdCount > 0 && data.batch) {
        setResult(data);
      } else {
        setError('None of the rows could be submitted. See the reasons shown on each row, fix them and try again.');
      }
    } catch (err) {
      setError(err.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Result summary screen ──────────────────────────────────
  if (result) {
    const failedRows = rows.filter(r => r.serverError);
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xl">✓</div>
            <div>
              <div className="font-heading font-bold text-green-800">
                {result.createdCount} application{result.createdCount === 1 ? '' : 's'} submitted
              </div>
              <div className="text-sm text-green-700">
                Batch {result.batch.batchCode} · {result.batch.certificateCount} certificate{result.batch.certificateCount === 1 ? '' : 's'} · ₹{result.batch.totalAmount} total
              </div>
            </div>
          </div>
        </div>

        {failedRows.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="text-sm font-semibold text-amber-800 mb-2">
              {failedRows.length} row{failedRows.length > 1 ? 's were' : ' was'} not submitted (kept in the table below)
            </div>
            <ul className="text-xs text-amber-800 space-y-1 max-h-28 overflow-y-auto">
              {failedRows.map(r => (
                <li key={r.key}>Row “{r.name || r.code}” · {r.courseText} — {r.serverError}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-3 justify-between">
          <button
            onClick={() => {
              setResult(null);
              setRows(rs => {
                const kept = rs.filter(r => r.status !== 'created');
                return kept.length ? kept : [blankRow(), blankRow()];
              });
            }}
            className="btn-ghost text-sm">
            {failedRows.length > 0 ? '← Fix remaining rows' : '← Enter more students'}
          </button>
          <button
            onClick={() => onCreated(result.batch)}
            className="btn-primary text-sm">
            Proceed to payment →
          </button>
        </div>
      </div>
    );
  }

  const loadingData = students === null || courses === null;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h4 className="font-heading font-bold text-primary-900">Bulk Certificate Entry</h4>
        <p className="text-sm text-gray-500 mt-0.5">
          Enter multiple students at once using a simple form — no CSV needed.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={addRow} disabled={rows.length >= MAX_ROWS}
          className="btn-ghost text-sm border border-primary-200 disabled:opacity-40">
          + Add Student
        </button>
        <button onClick={() => { setPasteOpen(o => !o); }}
          className="btn-ghost text-sm border border-primary-200">
          📋 Paste from Excel
        </button>
        <button onClick={clearAll} className="btn-ghost text-sm border border-gray-200 text-gray-600">
          Clear All
        </button>
        <span className="ml-auto text-xs text-gray-400">
          {filledRows.length} entered · {readyRows.length} ready
        </span>
      </div>

      {/* Paste box */}
      {pasteOpen && (
        <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-4 space-y-2">
          <div className="text-xs text-gray-600">
            Copy student rows from Excel / Google Sheets (columns: <b>Name, Student ID, Course, Marks, Grade</b>)
            and paste them below. The table fills automatically.
          </div>
          <textarea
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            rows={5}
            placeholder={'Rahul Sharma\t26-001\tTyping\t90\tA\nPriya Patil\t26-002\tTyping\t85\tB'}
            className="input font-mono text-xs"
          />
          <div className="flex gap-2">
            <button
              onClick={() => { fillFromPasted(parsePasted(pasteText), rows[0].key); setPasteOpen(false); setPasteText(''); }}
              disabled={!pasteText.trim()}
              className="btn-primary text-xs px-4 py-2 disabled:opacity-50">
              Fill table
            </button>
            <button onClick={() => setPasteOpen(false)} className="btn-ghost text-xs">Cancel</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className={`rounded-2xl border ${errorRows.length && touched ? 'border-red-200' : 'border-gray-100'} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="table-header">
              <tr>
                <th className="table-th">#</th>
                <th className="table-th">Student Name</th>
                <th className="table-th">Student ID</th>
                <th className="table-th">Course</th>
                <th className="table-th">Marks</th>
                <th className="table-th">Certificate Type</th>
                <th className="table-th">Grade</th>
                <th className="table-th w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 bg-white">
              {validated.map((r, i) => {
                const student = r._student ?? (r.code || r.name ? resolveStudent(r) : null);
                const course  = r._course ?? r.course ?? matchCourse(courses ?? [], r.courseText);
                const rowBad  = touched && (Object.keys(r.errors).length > 0 || !!r.serverError);
                return (
                  <tr key={r.key} className={r.status === 'created' ? 'bg-green-50/60' : rowBad ? 'bg-red-50/40' : ''}>
                    <td className="table-td text-gray-400">{i + 1}</td>

                    {/* Student name */}
                    <td className="px-2 py-2 min-w-[170px]">
                      <CellInput
                        value={r.name}
                        onPaste={e => handlePaste(e, r.key)}
                        onChange={v => setCell(r.key, 'name', v)}
                        invalid={touched && (r.errors.code && !r.code)}
                        placeholder="Full name"
                        inputRef={i === 0 ? nameInputRef : undefined}
                      />
                    </td>

                    {/* Student ID */}
                    <td className="px-2 py-2 min-w-[130px]">
                      <div className="relative">
                        <CellInput
                          value={r.code}
                          onChange={v => setCell(r.key, 'code', v)}
                          invalid={touched && (!!r.errors.code || !!r.serverError)}
                          placeholder="e.g. 26-001"
                          listId={`students-${r.key}`}
                        />
                        <datalist id={`students-${r.key}`}>
                          {(students ?? []).slice(0, 500).map(s => (
                            <option key={s.id} value={s.studentId}>{s.fullName}</option>
                          ))}
                        </datalist>
                        {student && (
                          <div className="text-[10px] text-trust-700 mt-0.5 truncate">✓ {student.fullName}</div>
                        )}
                        {touched && r.errors.code && (
                          <div className="text-[10px] text-red-600 mt-0.5 leading-tight">{r.errors.code}</div>
                        )}
                      </div>
                    </td>

                    {/* Course */}
                    <td className="px-2 py-2 min-w-[180px]">
                      <div>
                        <CellInput
                          value={r.courseText}
                          onChange={v => setCell(r.key, 'courseText', v)}
                          invalid={touched && (!!r.errors.courseText || (!r.errors.code && !!r.serverError))}
                          placeholder="Course name or code"
                          listId={`courses-${r.key}`}
                        />
                        <datalist id={`courses-${r.key}`}>
                          {(courses ?? []).map(c => (
                            <option key={c.id} value={c.name}>{c.code}</option>
                          ))}
                        </datalist>
                        {touched && (r.errors.courseText || r.serverError) && (
                          <div className="text-[10px] text-red-600 mt-0.5 leading-tight">
                            {r.errors.courseText || r.serverError}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Marks */}
                    <td className="px-2 py-2 w-24">
                      <CellInput
                        value={r.marks}
                        onChange={v => setCell(r.key, 'marks', v)}
                        invalid={touched && !!r.errors.marks}
                        placeholder="90"
                        small
                      />
                      {touched && r.errors.marks && (
                        <div className="text-[10px] text-red-600 mt-0.5">{r.errors.marks}</div>
                      )}
                    </td>

                    {/* Certificate type (derived) */}
                    <td className="table-td w-28">
                      {course ? (
                        <span className={`badge ${/typing/i.test(course.name) ? 'badge-gold' : 'badge-blue'}`}>
                          {certTypeOf(course)}
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>

                    {/* Grade */}
                    <td className="px-2 py-2 w-20">
                      <CellInput
                        value={r.grade}
                        onChange={v => setCell(r.key, 'grade', v)}
                        placeholder="A"
                        small
                      />
                    </td>

                    {/* Remove */}
                    <td className="table-td text-center">
                      <button
                        onClick={() => removeRow(r.key)}
                        title="Remove row"
                        className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile hint */}
        <div className="sm:hidden px-3 py-2 bg-gray-50 text-[11px] text-gray-400 border-t border-gray-100">
          Swipe the table sideways to see all columns →
        </div>
      </div>

      {/* Status messages */}
      {loadingData && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Spinner /> Loading your students & courses…
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>
      )}
      {touched && readyRows.length > 0 && errorRows.length === 0 && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
          All {readyRows.length} row{readyRows.length > 1 ? 's are' : ' is'} valid and ready to submit.
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 justify-between pt-1">
        <button onClick={onBack} className="btn-ghost text-sm">← Back</button>
        <button
          onClick={submit}
          disabled={loading || loadingData || readyRows.length === 0}
          className="btn-primary text-sm disabled:opacity-50">
          {loading
            ? <><Spinner /> Submitting…</>
            : `Submit All Applications${readyRows.length ? ` (${readyRows.length})` : ''}`}
        </button>
      </div>
    </div>
  );
}

// ── Small building blocks ─────────────────────────────────────
function CellInput({ value, onChange, onPaste, invalid, placeholder, listId, small, inputRef }) {
  return (
    <input
      ref={inputRef}
      type="text"
      list={listId}
      value={value}
      placeholder={placeholder}
      onPaste={onPaste}
      onChange={e => onChange(e.target.value)}
      className={`w-full ${small ? 'px-2 py-2' : 'px-3 py-2'} text-sm border rounded-lg bg-white
        text-gray-900 placeholder:text-gray-300
        focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent
        transition-shadow ${invalid ? 'border-red-300 bg-red-50/40' : 'border-gray-200 hover:border-gray-300'}`}
    />
  );
}

function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
