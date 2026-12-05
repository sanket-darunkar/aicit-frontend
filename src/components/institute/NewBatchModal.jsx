import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  listStudents,
  createSingleBatch,
  fetchStudentPhoto,
} from '../../services/instituteService.js';
import { searchPublicCourses } from '../../services/publicService.js';
import BatchPaymentPanel from './BatchPaymentPanel.jsx';
import CourseFinder from '../common/CourseFinder.jsx';
import BulkEntryFlow from './BulkEntryFlow.jsx';

/**
 * NewBatchModal — drives both the SINGLE and BULK certificate flows.
 * Steps:
 *   mode  → choose single | bulk
 *   single:  form → preview → payment
 *   bulk:    table entry (or paste from Excel) → summary → payment
 * Props: onClose(), onComplete() — called after a batch is created & UTR submitted.
 */
export default function NewBatchModal({ onClose, onComplete }) {
  const [mode, setMode] = useState(null);        // null | 'single' | 'bulk'
  const [batch, setBatch] = useState(null);      // created BatchResponse → shows payment

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-2 sm:px-4">
      <div className={`bg-white rounded-3xl shadow-hero max-h-[92vh] overflow-y-auto transition-all
                       ${mode === 'bulk' ? 'max-w-5xl w-full' : 'max-w-2xl w-full'}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white rounded-t-3xl z-10">
          <h3 className="text-lg font-heading font-bold text-primary-900">
            {batch ? 'Payment' : 'New Certificate Application'}
          </h3>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100" aria-label="Close">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {batch ? (
            <BatchPaymentPanel
              batch={batch}
              onClose={() => { onComplete?.(); }}
              onPaid={() => { /* stay on confirmation; user closes via Done */ }}
            />
          ) : mode === null ? (
            <ModeChooser onPick={setMode} />
          ) : mode === 'single' ? (
            <SingleFlow onBack={() => setMode(null)} onCreated={setBatch} />
          ) : (
            <BulkEntryFlow onBack={() => setMode(null)} onCreated={setBatch} />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Mode chooser ──────────────────────────────────────────────
function ModeChooser({ onPick }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <button onClick={() => onPick('single')}
        className="card-flat text-left p-5 hover:shadow-card-hover transition-shadow border border-gray-100 rounded-2xl">
        <div className="text-2xl mb-2">🎓</div>
        <div className="font-heading font-bold text-primary-900">Single certificate</div>
        <p className="text-sm text-gray-500 mt-1">Apply for one student. Enter the certificate fee as communicated by our team.</p>
      </button>
      <button onClick={() => onPick('bulk')}
        className="card-flat text-left p-5 hover:shadow-card-hover transition-shadow border border-gray-100 rounded-2xl">
        <div className="text-2xl mb-2">📝</div>
        <div className="font-heading font-bold text-primary-900">Bulk Certificate Entry</div>
        <p className="text-sm text-gray-500 mt-1">Enter multiple students at once. Set one certificate rate for the whole batch — or paste straight from Excel.</p>
      </button>
    </div>
  );
}

// ── Single flow ───────────────────────────────────────────────
/** Returns today's date as YYYY-MM-DD for the date input default value. */
function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function SingleFlow({ onBack, onCreated }) {
  const [students, setStudents] = useState([]);
  const [course, setCourse]     = useState(null);
  const [form, setForm]         = useState({
    studentId: '', courseId: '', marks: '', grade: '',
    issueDate: todayIso(),   // default to today; institute can change
    amount: '',              // empty → server uses UNIT_AMOUNT (₹250)
  });
  const [step, setStep]         = useState('form');   // form | preview
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);    // registration photo of the selected student

  useEffect(() => {
    listStudents({ size: 100 }).then(r => setStudents(r.data?.content ?? [])).catch(() => {});
  }, []);

  const student = students.find(s => String(s.id) === String(form.studentId));

  // Reuse the passport photo uploaded at Add-Student registration —
  // no duplicate upload, no duplicate storage.
  useEffect(() => {
    setPhotoUrl(null);
    if (!student || !student.hasPhoto) return;
    let cancelled = false;
    fetchStudentPhoto(student.id)
      .then((blob) => {
        if (cancelled || !blob || blob.size === 0) return;
        setPhotoUrl(URL.createObjectURL(blob));
      })
      .catch(() => { /* preview only — warning chip below if missing */ });
    return () => { cancelled = true; };
  }, [student]);

  const goPreview = (e) => {
    e.preventDefault();
    if (!form.studentId || !form.courseId) { setError('Select a student and a course.'); return; }
    if (form.amount && (isNaN(Number(form.amount)) || Number(form.amount) <= 0)) {
      setError('Certificate fee must be a positive number.'); return;
    }
    setError(null);
    setStep('preview');
  };

  const create = async () => {
    setLoading(true); setError(null);
    try {
      const payload = {
        studentId: parseInt(form.studentId, 10),
        courseId:  parseInt(form.courseId, 10),
        marks:     form.marks || null,
        grade:     form.grade || null,
        issueDate: form.issueDate || null,
        amount:    form.amount ? parseFloat(form.amount) : null,
      };
      const res = await createSingleBatch(payload);
      onCreated(res.data);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  const displayAmount = form.amount ? `₹${parseFloat(form.amount).toLocaleString('en-IN')}` : 'As communicated by our team';

  if (step === 'preview') {
    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-2 text-sm">
          <Row label="Student"    value={`${student?.fullName ?? '—'} (${student?.studentId ?? ''})`} />
          <Row label="Photo"      value={student?.hasPhoto ? '✓ On file (reused from registration)' : '✗ Missing — update the student record'} />
          <Row label="Course"     value={course?.name ?? '—'} />
          {form.marks     && <Row label="Marks"      value={form.marks} />}
          {form.grade     && <Row label="Grade"      value={form.grade} />}
          {form.issueDate && <Row label="Issue Date" value={new Date(form.issueDate + 'T00:00:00').toLocaleDateString('en-IN')} />}
          <div className="border-t border-gray-200 pt-2 flex items-center justify-between">
            <span className="font-semibold text-gray-700">Certificate Fee</span>
            <span className="text-sm font-semibold text-primary-900">{displayAmount}</span>
          </div>
        </div>
        {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>}
        <div className="flex gap-3 justify-between">
          <button onClick={() => setStep('form')} className="btn-ghost text-sm">← Edit</button>
          <button onClick={create} disabled={loading} className="btn-primary text-sm disabled:opacity-50">
            {loading ? 'Creating…' : 'Create & proceed to payment'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={goPreview} className="space-y-4">
      <div>
        <label className="label label-req">Student</label>
        <select required value={form.studentId}
          onChange={e => setForm(f => ({ ...f, studentId: e.target.value }))} className="input">
          <option value="">Select student…</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.fullName} ({s.studentId})</option>)}
        </select>
      </div>

      {/* Registration photo — reused for this application, never re-uploaded */}
      {student && (
        <div className={`flex items-center gap-3 rounded-xl border p-3
          ${student.hasPhoto ? 'border-gray-100 bg-gray-50' : 'border-amber-200 bg-amber-50'}`}>
          {photoUrl ? (
            <img src={photoUrl} alt={student.fullName}
              className="w-14 h-[74px] object-cover rounded-lg border border-gray-200 bg-white flex-shrink-0" />
          ) : (
            <div className="w-14 h-[74px] rounded-lg border border-dashed border-amber-300 bg-white flex flex-col items-center justify-center text-amber-400 flex-shrink-0">
              <span className="text-lg">📷</span>
              <span className="text-[8px] font-semibold text-center leading-tight">NO PHOTO</span>
            </div>
          )}
          <div className="text-xs">
            {student.hasPhoto ? (
              <p className="text-gray-600">
                ✓ Passport photo from the student record will be used for certificate preparation
                — nothing to upload again.
              </p>
            ) : (
              <>
                <p className="text-amber-800 font-semibold">
                  This student has no passport photo on file.
                </p>
                <p className="text-amber-700 mt-0.5">
                  AICIT needs the photo to prepare the physical certificate. Please add it to the
                  student record before submitting.
                </p>
                <Link to={`/institute/students/${student.id}/edit`}
                  className="inline-block mt-1.5 px-3 py-1.5 text-[11px] font-semibold text-amber-900 border border-amber-300 bg-white hover:bg-amber-100 rounded-lg">
                  → Update student photo
                </Link>
              </>
            )}
          </div>
        </div>
      )}
      <CourseFinder
        label="Course"
        required
        fetcher={searchPublicCourses}
        value={course}
        onChange={(c) => { setCourse(c); setForm(f => ({ ...f, courseId: c ? c.id : '' })); }}
      />
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Marks</label>
          <input type="text" value={form.marks} placeholder="e.g. 450/500"
            onChange={e => setForm(f => ({ ...f, marks: e.target.value }))} className="input" />
        </div>
        <div>
          <label className="label">Grade</label>
          <input type="text" value={form.grade} placeholder="e.g. A+"
            onChange={e => setForm(f => ({ ...f, grade: e.target.value }))} className="input" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Issue Date</label>
          <input type="date" value={form.issueDate}
            onChange={e => setForm(f => ({ ...f, issueDate: e.target.value }))}
            className="input" />
          <p className="text-[11px] text-gray-400 mt-1">Date to appear on the physical certificate.</p>
        </div>
        <div>
          <label className="label">Certificate Fee (₹)</label>
          <input type="number" min="1" step="0.01" inputMode="decimal"
            value={form.amount} placeholder="e.g. 250"
            onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="input" />
          <p className="text-[11px] text-gray-400 mt-1">Leave blank if told separately.</p>
        </div>
      </div>
      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>}
      <div className="flex gap-3 justify-between pt-1">
        <button type="button" onClick={onBack} className="btn-ghost text-sm">← Back</button>
        <button type="submit" className="btn-primary text-sm">Continue →</button>
      </div>
    </form>
  );
}

// ── Small helpers ─────────────────────────────────────────────
function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 text-right">{value}</span>
    </div>
  );
}
