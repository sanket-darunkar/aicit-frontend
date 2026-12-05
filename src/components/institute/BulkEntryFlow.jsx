import React, {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { Link } from 'react-router-dom';
import { listStudents, createBulkRows } from '../../services/instituteService.js';
import { searchPublicCourses } from '../../services/publicService.js';

/**
 * BulkEntryFlow — redesigned bulk certificate entry.
 *
 * Key changes from the previous version:
 *  - Single shared "Certificate Rate" field (not per-row).  Total = count × rate.
 *  - Marks field is optional (many certificate types don't require it).
 *  - Sticky summary bar always visible.
 *  - "Apply date to all rows" convenience.
 *  - Error-jump navigation so users can find bad rows in a large table.
 *  - Search/filter within entered rows.
 *  - Virtualised rows for large datasets — only ~20 rows rendered at a time.
 *  - Double-submit guard with a ref flag (not just loading state).
 *  - Row count capped at 200; paste-from-Excel works as before.
 *
 * Props: onBack(), onCreated(batch)
 */

const MAX_ROWS = 200;
const PAGE_SIZE = 20;        // rows visible at a time (pagination)
const DEFAULT_RATE = '';     // blank until user enters their communicated rate

let rowSeq = 0;
const todayIso = () => new Date().toISOString().slice(0, 10);

const blankRow = () => ({
  key: ++rowSeq,
  name: '',
  code: '',
  courseText: '',
  course: null,
  marks: '',
  grade: '',
  issueDate: todayIso(),
  errors: {},
  serverError: '',
  status: '',
});

// ── Client-side matching ──────────────────────────────────────
function matchStudent(students, code, name) {
  const c = (code ?? '').trim().toLowerCase();
  if (c) {
    const byCode = students.find(s => (s.studentId ?? '').toLowerCase() === c);
    if (byCode) return byCode;
  }
  const n = (name ?? '').trim().toLowerCase();
  if (n) {
    const hits = students.filter(s => (s.fullName ?? '').toLowerCase() === n);
    if (hits.length === 1) return hits[0];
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
const isDateLike = (v) =>
  /\d{2,4}[-/]\d{1,2}[-/]\d{1,4}/.test(v ?? '') || /^\d{4}-\d{2}-\d{2}$/.test(v ?? '');
const isAmountLike = (v) => /^₹?\d+(\.\d{1,2})?$/.test((v ?? '').trim());

function normaliseDate(raw) {
  if (!raw) return todayIso();
  // d/m/yyyy or dd/mm/yyyy → yyyy-mm-dd
  const m = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    const yr = m[3].length === 2 ? '20' + m[3] : m[3];
    return `${yr}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return raw.includes('-') ? raw : todayIso();
}

function parsePasted(text) {
  const out = [];
  for (const line of (text ?? '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = (line.includes('\t') ? line.split('\t') : line.split(',')).map(c => c.trim());
    if (!cells.some(Boolean)) continue;
    if (looksLikeHeader(cells)) continue;
    // Expected columns: Name, Student ID, Course, Marks, Grade, Issue Date
    // Skip cert-type column if it appears in position 3 (after course)
    const filtered = [];
    for (const c of cells) {
      if (isTypeColumn(c) && filtered.length === 3) continue;
      if (isAmountLike(c)) continue; // skip old per-row fee column; rate is now shared
      filtered.push(c);
    }
    out.push({
      name:       filtered[0] ?? '',
      code:       filtered[1] ?? '',
      courseText: filtered[2] ?? '',
      marks:      filtered[3] ?? '',
      grade:
        filtered[4] && !isDateLike(filtered[4]) ? filtered[4] : '',
      issueDate: (() => {
        const raw = filtered.find((v, i) => i >= 4 && isDateLike(v));
        return normaliseDate(raw ?? '');
      })(),
    });
  }
  return out;
}

// ── Helpers ───────────────────────────────────────────────────
function formatINR(n) {
  return Number(n).toLocaleString('en-IN');
}

export default function BulkEntryFlow({ onBack, onCreated }) {
  const [students, setStudents] = useState(null);
  const [courses, setCourses]   = useState(null);
  const [rows, setRows]         = useState(() => [blankRow(), blankRow(), blankRow()]);

  // Shared rate (₹ per certificate, communicated by admin)
  const [rate, setRate]         = useState(DEFAULT_RATE);
  const [rateError, setRateError] = useState('');

  // "Apply date to all" convenience
  const [sharedDate, setSharedDate] = useState(todayIso());

  // Search within entered rows
  const [search, setSearch]     = useState('');

  // Pagination for the table
  const [tablePage, setTablePage] = useState(0);

  // Paste box
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  // Submission
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [result, setResult]     = useState(null);
  const [touched, setTouched]   = useState(false);

  // Double-submit guard
  const submittingRef = useRef(false);

  const nameInputRef = useRef(null);

  // ── Load students + courses ───────────────────────────────
  useEffect(() => {
    (async () => {
      const acc = [];
      try {
        for (let page = 0; page < 10; page++) {
          const body = await listStudents({ page, size: 100 });
          const content = body?.data?.content ?? [];
          acc.push(...content);
          if ((body?.data?.last ?? true) || content.length === 0) break;
        }
      } catch { /* server validates bad IDs */ }
      setStudents(acc);
    })();
    (async () => {
      const acc = [];
      try {
        for (let page = 0; page < 5; page++) {
          const body = await searchPublicCourses({ page, size: 100 });
          const content = body?.data?.content ?? [];
          acc.push(...content);
          if ((body?.data?.last ?? true) || content.length === 0) break;
        }
      } catch { /* server validates bad courses */ }
      setCourses(acc);
    })();
  }, []);

  // ── Row helpers ───────────────────────────────────────────
  const addRow = () =>
    setRows(rs => rs.length >= MAX_ROWS ? rs : [...rs, blankRow()]);

  const removeRow = (key) =>
    setRows(rs => rs.length <= 1 ? [blankRow()] : rs.filter(r => r.key !== key));

  const duplicateRow = (key) =>
    setRows(rs => {
      const idx = rs.findIndex(r => r.key === key);
      if (idx < 0 || rs.length >= MAX_ROWS) return rs;
      const clone = { ...rs[idx], key: ++rowSeq, status: '', serverError: '', errors: {} };
      const next = [...rs];
      next.splice(idx + 1, 0, clone);
      return next;
    });

  const clearAll = () => {
    setRows([blankRow(), blankRow(), blankRow()]);
    setError(''); setResult(null); setTouched(false);
    setSearch(''); setTablePage(0);
    nameInputRef.current?.focus();
  };

  const applyDateToAll = () => {
    if (!sharedDate) return;
    setRows(rs => rs.map(r => ({ ...r, issueDate: sharedDate })));
  };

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

  // ── Validation ────────────────────────────────────────────
  const rateNum = parseFloat(rate);
  const rateValid = rate.trim() !== '' && Number.isFinite(rateNum) && rateNum > 0;

  const validate = useCallback((rs) => {
    const seen = new Map();
    return rs.map((r, globalIdx) => {
      const errors = {};
      const student = r.code || r.name
        ? matchStudent(students ?? [], r.code, r.name) : null;
      const course = r.course ?? matchCourse(courses ?? [], r.courseText);
      const isFilled =
        r.name.trim() || r.code.trim() || r.courseText.trim() ||
        r.marks.trim() || r.grade.trim();

      if (isFilled) {
        if (!student) {
          errors.code = r.code
            ? `No student found with ID "${r.code}"`
            : 'Enter a valid Student ID or full name';
        }
        if (!course) {
          errors.courseText = r.courseText
            ? `Course "${r.courseText}" not found`
            : 'Course is required';
        }
        if (student && course) {
          const key = `${student.id}|${course.id}`;
          if (seen.has(key)) {
            errors.code = `Duplicate of row ${seen.get(key)} (same student & course)`;
          } else {
            seen.set(key, globalIdx + 1);
          }
        }
      }
      return { ...r, errors, _student: student, _course: course };
    });
  }, [students, courses]);

  const validated = useMemo(() => validate(rows), [rows, validate]);

  const filledRows = useMemo(
    () => validated.filter(r =>
      r.name.trim() || r.code.trim() || r.courseText.trim() ||
      r.marks.trim() || r.grade.trim()),
    [validated]
  );

  const errorRows = useMemo(
    () => filledRows.filter(r => Object.keys(r.errors).length > 0 || r.serverError),
    [filledRows]
  );

  const readyRows = useMemo(
    () => filledRows.filter(r => Object.keys(r.errors).length === 0 && !r.serverError),
    [filledRows]
  );

  // Ready rows whose matched student record has no registration photo.
  // Photos are reused from Add-Student — nothing is uploaded here, so a
  // missing photo must be fixed on the student record before submission.
  const missingPhotoStudents = useMemo(
    () => readyRows
      .map(r => r._student ?? matchStudent(students ?? [], r.code, r.name))
      .filter(s => s && !s.hasPhoto),
    [readyRows, students]
  );

  // Total = count × shared rate (server-authoritative; frontend is display-only)
  const displayTotal = rateValid ? readyRows.length * rateNum : null;

  // ── Filtered + paginated rows for the table ───────────────
  const filteredValidated = useMemo(() => {
    if (!search.trim()) return validated;
    const q = search.trim().toLowerCase();
    return validated.filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q) ||
      r.courseText.toLowerCase().includes(q)
    );
  }, [validated, search]);

  const totalTablePages = Math.max(1, Math.ceil(filteredValidated.length / PAGE_SIZE));
  const safeTablePage   = Math.min(tablePage, totalTablePages - 1);
  const pageRows        = filteredValidated.slice(safeTablePage * PAGE_SIZE, (safeTablePage + 1) * PAGE_SIZE);

  // Global row index for display numbering
  const globalIndexOf = (row) => validated.indexOf(row);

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
    if (!text || (!text.includes('\n') && !text.includes('\t'))) return;
    e.preventDefault();
    fillFromPasted(parsePasted(text), rowKey);
  };

  // ── Error row navigation ──────────────────────────────────
  const jumpToErrorRow = (errorRow) => {
    const globalIdx = validated.indexOf(errorRow);
    if (globalIdx < 0) return;
    // If searching, clear the search first so the row is visible
    setSearch('');
    const targetPage = Math.floor(globalIdx / PAGE_SIZE);
    setTablePage(targetPage);
    // Scroll to highlight — give React one tick to render
    setTimeout(() => {
      document.getElementById(`row-${errorRow.key}`)?.scrollIntoView({
        behavior: 'smooth', block: 'center',
      });
    }, 50);
  };

  // ── Submit ────────────────────────────────────────────────
  const submit = async () => {
    setTouched(true);
    setError('');

    if (!rateValid) {
      setRateError('Enter the certificate rate communicated by AICIT (e.g. 100).');
      return;
    }
    setRateError('');

    if (filledRows.length === 0) {
      setError('Add at least one student before submitting.');
      return;
    }
    if (errorRows.length > 0) {
      setError(
        `${errorRows.length} row${errorRows.length > 1 ? 's need' : ' needs'} attention before you can submit.`
      );
      return;
    }
    if (readyRows.length === 0) {
      setError('No valid rows to submit.');
      return;
    }

    // Double-submit guard
    if (submittingRef.current) return;
    submittingRef.current = true;

    const payload = readyRows.map(r => {
      const s = r._student ?? matchStudent(students ?? [], r.code, r.name);
      const c = r._course ?? r.course ?? matchCourse(courses ?? [], r.courseText);
      return {
        studentId: s.studentId,
        course:    c.code,
        marks:     r.marks.trim() || null,
        grade:     r.grade.trim() || null,
        issueDate: r.issueDate || null,
        // Send the shared rate so the backend stores the agreed amount per cert
        amount:    rateNum,
      };
    });

    setLoading(true);
    try {
      const res    = await createBulkRows(payload);
      const data   = res.data;
      const skipped = data.skippedRows ?? [];

      // Mark rows with server errors
      setRows(rs => {
        const readyList = rs.filter(r => Object.keys(r.errors).length === 0 && !r.serverError);
        return rs.map(r => {
          const readyIdx = readyList.findIndex(rr => rr.key === r.key);
          if (readyIdx < 0) return r;
          const skippedRow = skipped.find(s => s.rowNumber === readyIdx + 1);
          if (skippedRow) {
            return {
              ...r,
              serverError: (skippedRow.errors ?? []).join('; ') || 'Skipped by the server',
              status: '',
            };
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
      submittingRef.current = false;
    }
  };

  // ── Result screen ─────────────────────────────────────────
  if (result) {
    const failedRows  = rows.filter(r => r.serverError);
    const totalAmt    = result.batch?.totalAmount ?? 0;
    const certCount   = result.batch?.certificateCount ?? result.createdCount ?? 0;
    const unitAmt     = result.batch?.unitAmount ?? rateNum;

    return (
      <div className="space-y-5">
        {/* Success banner */}
        <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xl flex-shrink-0">
              ✓
            </div>
            <div>
              <div className="font-heading font-bold text-green-800 text-lg">
                Batch submitted successfully
              </div>
              <div className="text-sm text-green-700 mt-0.5">
                Batch <span className="font-mono font-semibold">{result.batch.batchCode}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Summary card */}
        <div className="rounded-xl border border-gray-100 bg-gray-50 divide-y divide-gray-100">
          <div className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-gray-500">Certificates</span>
            <span className="font-semibold text-gray-800">{certCount}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-gray-500">Rate per certificate</span>
            <span className="font-semibold text-gray-800">₹{formatINR(unitAmt)}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-bold text-gray-700">Total payable</span>
            <span className="text-xl font-bold text-primary-900">
              ₹{formatINR(totalAmt)}
            </span>
          </div>
        </div>

        {/* Failed rows */}
        {failedRows.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="text-sm font-semibold text-amber-800 mb-2">
              {failedRows.length} row{failedRows.length > 1 ? 's were' : ' was'} not submitted
            </div>
            <ul className="text-xs text-amber-800 space-y-1 max-h-28 overflow-y-auto">
              {failedRows.map(r => (
                <li key={r.key}>
                  Row "{r.name || r.code}" · {r.courseText} — {r.serverError}
                </li>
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
          <button onClick={() => onCreated(result.batch)} className="btn-primary text-sm">
            Proceed to payment →
          </button>
        </div>
      </div>
    );
  }

  const loadingData = students === null || courses === null;

  // ── Main UI ───────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── Step 1: Certificate Rate ───────────────────────── */}
      <div className="rounded-xl border border-primary-100 bg-primary-50/40 p-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-bold text-primary-900 mb-1">
              Certificate Rate
              <span className="ml-1 text-red-500">*</span>
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Enter the ₹ per certificate amount communicated to you by AICIT.
              The same rate applies to all certificates in this application.
            </p>
            <div className="relative max-w-xs">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">₹</span>
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={rate}
                onChange={e => { setRate(e.target.value); setRateError(''); }}
                placeholder="e.g. 100"
                className={`w-full pl-7 pr-4 py-2.5 text-sm border rounded-xl bg-white
                  font-semibold text-gray-900 placeholder:text-gray-400
                  focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent
                  ${rateError ? 'border-red-300 bg-red-50/30' : 'border-primary-200'}`}
              />
            </div>
            {rateError && (
              <p className="text-xs text-red-600 mt-1">{rateError}</p>
            )}
          </div>

          {/* Live total preview */}
          {rateValid && readyRows.length > 0 && (
            <div className="rounded-xl bg-white border border-primary-200 px-4 py-3 text-right flex-shrink-0 min-w-[160px]">
              <div className="text-xs text-gray-400 uppercase font-semibold">Total</div>
              <div className="text-2xl font-bold text-primary-900 mt-0.5">
                ₹{formatINR(displayTotal)}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">
                {readyRows.length} × ₹{formatINR(rateNum)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Step 2: Issue Date shortcut ────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm font-semibold text-gray-700 flex-shrink-0">Issue Date:</label>
          <input
            type="date"
            value={sharedDate}
            onChange={e => setSharedDate(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white
              focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent"
          />
          <button
            onClick={applyDateToAll}
            type="button"
            className="text-xs font-semibold text-primary-700 border border-primary-200
              bg-primary-50 hover:bg-primary-100 rounded-lg px-3 py-2 transition-colors">
            Apply to all rows
          </button>
        </div>
        <span className="text-xs text-gray-400">
          or set individually per row below
        </span>
      </div>

      {/* ── Toolbar ────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={addRow}
          disabled={rows.length >= MAX_ROWS}
          className="btn-ghost text-sm border border-primary-200 disabled:opacity-40">
          + Add Student
        </button>
        <button
          onClick={() => setPasteOpen(o => !o)}
          className="btn-ghost text-sm border border-primary-200">
          📋 Paste from Excel
        </button>
        <button
          onClick={clearAll}
          className="btn-ghost text-sm border border-gray-200 text-gray-600">
          Clear All
        </button>

        {/* Search */}
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M21 21l-4.35-4.35m0 0A7 7 0 105.65 5.65a7 7 0 0011.3 11.3z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={e => { setSearch(e.target.value); setTablePage(0); }}
              placeholder="Find student…"
              className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white
                focus:outline-none focus:ring-2 focus:ring-primary-400 w-40"
            />
          </div>
          <span className="text-xs text-gray-400 flex-shrink-0">
            {filledRows.length} entered · {readyRows.length} ready
          </span>
        </div>
      </div>

      {/* ── Paste box ──────────────────────────────────────── */}
      {pasteOpen && (
        <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-4 space-y-2">
          <div className="text-xs text-gray-600">
            Copy rows from Excel / Google Sheets (columns:{' '}
            <b>Name, Student ID, Course, Marks, Grade, Issue Date</b>) and paste below.
            Marks, Grade, and Issue Date are optional.
          </div>
          <textarea
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            rows={5}
            placeholder={
              'Rahul Sharma\t26-001\tTyping\t90\tA\t03/12/2026\n' +
              'Priya Patil\t26-002\tTyping\t85\tB\t03/12/2026'
            }
            className="input font-mono text-xs"
          />
          <div className="flex gap-2">
            <button
              onClick={() => {
                fillFromPasted(parsePasted(pasteText), rows[0].key);
                setPasteOpen(false);
                setPasteText('');
              }}
              disabled={!pasteText.trim()}
              className="btn-primary text-xs px-4 py-2 disabled:opacity-50">
              Fill table
            </button>
            <button onClick={() => setPasteOpen(false)} className="btn-ghost text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Error row navigation ───────────────────────────── */}
      {touched && errorRows.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-red-700">
              {errorRows.length} row{errorRows.length > 1 ? 's need' : ' needs'} attention
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {errorRows.slice(0, 20).map(r => {
              const idx = validated.indexOf(r) + 1;
              return (
                <button
                  key={r.key}
                  onClick={() => jumpToErrorRow(r)}
                  className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700 hover:bg-red-200 transition-colors">
                  Row {idx}: {r.name || r.code || '—'}
                </button>
              );
            })}
            {errorRows.length > 20 && (
              <span className="text-xs text-red-500">+{errorRows.length - 20} more</span>
            )}
          </div>
        </div>
      )}

      {/* ── Missing photo warning ──────────────────────────── */}
      {students !== null && missingPhotoStudents.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <div className="text-sm font-semibold text-amber-800 mb-1">
            📷 {missingPhotoStudents.length} ready student{missingPhotoStudents.length > 1 ? 's have' : ' has'} no passport photo on file
          </div>
          <p className="text-xs text-amber-700 mb-2">
            AICIT reuses the photo uploaded during Add Student registration to prepare the physical
            certificate. Add the photo to the student record before submitting so no manual
            matching is needed later.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {missingPhotoStudents.slice(0, 30).map(s => (
              <Link key={s.id} to={`/institute/students/${s.id}/edit`}
                className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 hover:bg-amber-200 transition-colors">
                {s.fullName} ({s.studentId}) → update
              </Link>
            ))}
            {missingPhotoStudents.length > 30 && (
              <span className="text-xs text-amber-600 self-center">+{missingPhotoStudents.length - 30} more</span>
            )}
          </div>
        </div>
      )}

      {/* ── Table ──────────────────────────────────────────── */}
      <div
        className={`rounded-2xl border overflow-hidden ${
          errorRows.length && touched ? 'border-red-200' : 'border-gray-100'
        }`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[780px]">
            <thead className="table-header">
              <tr>
                <th className="table-th">#</th>
                <th className="table-th">Student Name</th>
                <th className="table-th">Student ID</th>
                <th className="table-th">Course</th>
                <th className="table-th">Marks</th>
                <th className="table-th">Grade</th>
                <th className="table-th">Issue Date</th>
                <th className="table-th w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 bg-white">
              {pageRows.map(r => {
                const student = r._student ?? (r.code || r.name
                  ? matchStudent(students ?? [], r.code, r.name) : null);
                const course = r._course ?? r.course ??
                  matchCourse(courses ?? [], r.courseText);
                const rowBad = touched && (Object.keys(r.errors).length > 0 || !!r.serverError);
                const globalIdx = globalIndexOf(r);
                return (
                  <tr
                    key={r.key}
                    id={`row-${r.key}`}
                    className={
                      r.status === 'created'
                        ? 'bg-green-50/60'
                        : rowBad
                          ? 'bg-red-50/40'
                          : ''
                    }>
                    <td className="table-td text-gray-400 select-none w-10">
                      {globalIdx + 1}
                    </td>

                    {/* Student name */}
                    <td className="px-2 py-2 min-w-[150px]">
                      <CellInput
                        value={r.name}
                        onPaste={e => handlePaste(e, r.key)}
                        onChange={v => setCell(r.key, 'name', v)}
                        invalid={touched && !!r.errors.code && !r.code}
                        placeholder="Full name"
                        inputRef={globalIdx === 0 ? nameInputRef : undefined}
                      />
                    </td>

                    {/* Student ID */}
                    <td className="px-2 py-2 min-w-[120px]">
                      <div>
                        <CellInput
                          value={r.code}
                          onChange={v => setCell(r.key, 'code', v)}
                          invalid={touched && (!!r.errors.code || !!r.serverError)}
                          placeholder="e.g. 26-001"
                          listId={`sl-${r.key}`}
                        />
                        <datalist id={`sl-${r.key}`}>
                          {(students ?? []).slice(0, 300).map(s => (
                            <option key={s.id} value={s.studentId}>{s.fullName}</option>
                          ))}
                        </datalist>
                        {student && (
                          <div className="text-[10px] text-trust-700 mt-0.5 truncate">
                            ✓ {student.fullName}
                            {student.hasPhoto
                              ? <span className="text-gray-400" title="Registration photo on file"> · 📷</span>
                              : <span className="text-amber-600 font-semibold" title="No photo on file — update the student record"> · 📷 no photo</span>}
                          </div>
                        )}
                        {touched && r.errors.code && (
                          <div className="text-[10px] text-red-600 mt-0.5 leading-tight">
                            {r.errors.code}
                          </div>
                        )}
                        {touched && r.serverError && (
                          <div className="text-[10px] text-red-600 mt-0.5 leading-tight">
                            {r.serverError}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Course */}
                    <td className="px-2 py-2 min-w-[160px]">
                      <div>
                        <CellInput
                          value={r.courseText}
                          onChange={v => setCell(r.key, 'courseText', v)}
                          invalid={touched && !!r.errors.courseText}
                          placeholder="Course name or code"
                          listId={`cl-${r.key}`}
                        />
                        <datalist id={`cl-${r.key}`}>
                          {(courses ?? []).map(c => (
                            <option key={c.id} value={c.name}>{c.code}</option>
                          ))}
                        </datalist>
                        {course && (
                          <div className="text-[10px] text-trust-700 mt-0.5 truncate">
                            ✓ {course.name}
                          </div>
                        )}
                        {touched && r.errors.courseText && (
                          <div className="text-[10px] text-red-600 mt-0.5 leading-tight">
                            {r.errors.courseText}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Marks (optional) */}
                    <td className="px-2 py-2 w-24">
                      <CellInput
                        value={r.marks}
                        onChange={v => setCell(r.key, 'marks', v)}
                        placeholder="e.g. 90"
                        small
                      />
                    </td>

                    {/* Grade (optional) */}
                    <td className="px-2 py-2 w-16">
                      <CellInput
                        value={r.grade}
                        onChange={v => setCell(r.key, 'grade', v)}
                        placeholder="A"
                        small
                      />
                    </td>

                    {/* Issue Date */}
                    <td className="px-2 py-2 w-36">
                      <input
                        type="date"
                        value={r.issueDate}
                        onChange={e => setCell(r.key, 'issueDate', e.target.value)}
                        className="w-full px-2 py-2 text-sm border border-gray-200 rounded-lg bg-white
                          focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent
                          hover:border-gray-300"
                      />
                    </td>

                    {/* Row actions */}
                    <td className="table-td w-20">
                      <div className="flex items-center gap-0.5 justify-center">
                        <button
                          onClick={() => duplicateRow(r.key)}
                          disabled={rows.length >= MAX_ROWS}
                          title="Duplicate row"
                          className="p-1.5 rounded-lg text-gray-300 hover:text-primary-500
                            hover:bg-primary-50 transition-colors disabled:opacity-30">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"
                            stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round"
                              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => removeRow(r.key)}
                          title="Remove row"
                          className="p-1.5 rounded-lg text-gray-300 hover:text-red-500
                            hover:bg-red-50 transition-colors">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"
                            stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* Empty state when searching */}
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-sm text-gray-400">
                    {search
                      ? `No rows match "${search}"`
                      : 'No rows yet — click + Add Student or paste from Excel'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination within the table */}
        {totalTablePages > 1 && (
          <div className="border-t border-gray-100 px-4 py-2 bg-gray-50 flex items-center justify-between gap-2">
            <span className="text-xs text-gray-500">
              Showing rows {safeTablePage * PAGE_SIZE + 1}–
              {Math.min((safeTablePage + 1) * PAGE_SIZE, filteredValidated.length)} of{' '}
              {filteredValidated.length}
            </span>
            <div className="flex gap-1">
              <button
                disabled={safeTablePage === 0}
                onClick={() => setTablePage(p => Math.max(0, p - 1))}
                className="px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white hover:bg-gray-100
                  disabled:opacity-40 transition-colors">
                ← Prev
              </button>
              {Array.from({ length: totalTablePages }, (_, i) => i)
                .filter(i => Math.abs(i - safeTablePage) <= 2)
                .map(i => (
                  <button
                    key={i}
                    onClick={() => setTablePage(i)}
                    className={`w-7 h-7 text-xs rounded-lg border transition-colors ${
                      i === safeTablePage
                        ? 'bg-primary-800 text-white border-primary-800'
                        : 'border-gray-200 bg-white hover:bg-gray-100 text-gray-600'
                    }`}>
                    {i + 1}
                  </button>
                ))}
              <button
                disabled={safeTablePage >= totalTablePages - 1}
                onClick={() => setTablePage(p => Math.min(totalTablePages - 1, p + 1))}
                className="px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white hover:bg-gray-100
                  disabled:opacity-40 transition-colors">
                Next →
              </button>
            </div>
          </div>
        )}

        {/* Mobile scroll hint */}
        <div className="sm:hidden px-3 py-2 bg-gray-50 text-[11px] text-gray-400 border-t border-gray-100">
          Swipe the table sideways to see all columns →
        </div>
      </div>

      {/* ── Loading indicator ─────────────────────────────── */}
      {loadingData && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Spinner /> Loading your students &amp; courses…
        </div>
      )}

      {/* ── Error banner ──────────────────────────────────── */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      {/* ── Sticky summary + submit ───────────────────────── */}
      <div className="sticky bottom-0 z-20 -mx-1 px-1 pb-1">
        <div className="rounded-2xl border border-primary-100 bg-white/95 backdrop-blur shadow-card-hover p-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            {/* Summary */}
            <div className="flex-1 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs text-gray-400 uppercase font-semibold">Students</div>
                <div className="text-lg font-bold text-gray-800">{readyRows.length}</div>
              </div>
              <div>
                <div className="text-xs text-gray-400 uppercase font-semibold">Rate</div>
                <div className="text-lg font-bold text-gray-800">
                  {rateValid ? `₹${formatINR(rateNum)}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-400 uppercase font-semibold">Total</div>
                <div className="text-lg font-bold text-primary-900">
                  {displayTotal !== null ? `₹${formatINR(displayTotal)}` : '—'}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 justify-end flex-shrink-0">
              <button onClick={onBack} className="btn-ghost text-sm">
                ← Back
              </button>
              <button
                onClick={submit}
                disabled={loading || loadingData}
                className="btn-primary text-sm disabled:opacity-50 min-w-[160px]">
                {loading
                  ? <><Spinner /> Submitting…</>
                  : readyRows.length > 0
                    ? `Submit ${readyRows.length} Certificate${readyRows.length !== 1 ? 's' : ''}`
                    : 'Submit'}
              </button>
            </div>
          </div>

          {/* Validation status hint */}
          {touched && errorRows.length === 0 && readyRows.length > 0 && (
            <div className="mt-2 text-xs text-trust-700 flex items-center gap-1">
              <span>✓</span>
              <span>
                All {readyRows.length} row{readyRows.length > 1 ? 's are' : ' is'} valid
                {displayTotal !== null && ` · Total ₹${formatINR(displayTotal)}`}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Shared cell input ─────────────────────────────────────────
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
      <circle className="opacity-25" cx="12" cy="12" r="10"
        stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
