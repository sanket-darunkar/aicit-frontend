import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  getPublicJobDetail, submitJobApplication, searchInstitutesForCareers,
} from '../services/careerService.js';

const STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh',
  'Andaman & Nicobar Islands','Chandigarh','Dadra & Nagar Haveli','Daman & Diu',
  'Lakshadweep','Puducherry',
];

const QUALIFICATIONS = [
  '8th Pass','10th Pass (SSC)','12th Pass (HSC)','ITI','Diploma','Graduate – B.A.',
  'Graduate – B.Com','Graduate – B.Sc','Graduate – B.E./B.Tech','Graduate – BCA',
  'Graduate – BBA','Post Graduate – M.A.','Post Graduate – M.Com','Post Graduate – M.Sc',
  'Post Graduate – MCA','Post Graduate – MBA','Post Graduate – M.E./M.Tech','Other',
];

function FieldLabel({ label, required }) {
  return (
    <label className="block text-sm font-medium text-gray-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
  );
}
function FieldError({ msg }) {
  if (!msg) return null;
  return <p className="text-xs text-red-600 mt-1">{msg}</p>;
}
function inputClass(err) {
  return `w-full text-sm border rounded-xl px-3.5 py-2.5 focus:outline-none
    focus:ring-2 focus:ring-primary-500/30 transition
    ${err ? 'border-red-400 bg-red-50 focus:border-red-400' : 'border-gray-200 focus:border-primary-500 bg-white'}`;
}

// ── Institute Searchable Dropdown ─────────────────────────────
function InstituteDropdown({ value, onChange, onIndependent, independent }) {
  const [query,       setQuery]       = useState('');
  const [results,     setResults]     = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [open,        setOpen]        = useState(false);
  const [displayName, setDisplayName] = useState('');
  const timer = useRef(null);
  const ref   = useRef(null);

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const search = (q) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!q.trim()) { setResults([]); return; }
      setLoading(true);
      searchInstitutesForCareers({ search: q, size: 15 })
        .then(r => setResults(r.data?.data || []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 350);
  };

  const select = (inst) => {
    onChange({ id: inst.id, name: inst.name });
    setDisplayName(inst.name);
    setQuery(inst.name);
    setOpen(false);
  };

  const handleQueryChange = (e) => {
    setQuery(e.target.value);
    setDisplayName('');
    onChange(null);
    search(e.target.value);
    setOpen(true);
  };

  if (independent) return null;

  return (
    <div ref={ref} className="relative">
      <input
        type="text"
        placeholder="Search institute name or type manually…"
        value={query}
        onChange={handleQueryChange}
        onFocus={() => setOpen(true)}
        className={inputClass(false)}
      />
      {open && (results.length > 0 || loading) && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
          {loading && (
            <div className="px-4 py-3 text-xs text-gray-500">Searching…</div>
          )}
          {results.map(inst => (
            <button key={inst.id} type="button" onClick={() => select(inst)}
              className="w-full text-left px-4 py-3 hover:bg-primary-50 transition-colors border-b border-gray-50 last:border-0">
              <div className="text-sm font-medium text-gray-900">{inst.name}</div>
              {(inst.city || inst.state) && (
                <div className="text-xs text-gray-500">{[inst.city, inst.state].filter(Boolean).join(', ')}</div>
              )}
            </button>
          ))}
          {!loading && results.length === 0 && query.trim() && (
            <div className="px-4 py-3 text-xs text-gray-500">No AICIT institutes found. You can type the name manually.</div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Success State ─────────────────────────────────────────────
function SuccessView({ referenceNumber, jobTitle, email }) {
  return (
    <div className="max-w-lg mx-auto text-center py-12 px-4">
      {/* Success icon */}
      <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg className="w-10 h-10 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
      </div>

      <h1 className="text-2xl font-extrabold text-gray-900 mb-2">Application Submitted!</h1>
      <p className="text-gray-600 text-sm mb-6">
        Your application for <strong>{jobTitle}</strong> has been received successfully.
      </p>

      {/* Reference number */}
      <div className="bg-primary-50 border border-primary-200 rounded-2xl px-6 py-5 mb-6 text-left">
        <div className="text-xs text-primary-700 font-semibold uppercase tracking-widest mb-1">
          Your Reference Number
        </div>
        <div className="text-xl font-extrabold text-primary-900 tracking-wide font-mono">
          {referenceNumber}
        </div>
        <div className="text-xs text-gray-500 mt-2">
          Save this number to track your application status.
        </div>
      </div>

      <p className="text-sm text-gray-500 mb-8">
        A confirmation email has been sent to <strong>{email}</strong>.
        You will be notified when your application status changes.
      </p>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link to="/careers"
          className="bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold
                     px-6 py-3 rounded-xl transition-colors">
          Browse More Jobs
        </Link>
        <Link to={`/careers/track?ref=${referenceNumber}`}
          className="border border-gray-200 hover:bg-gray-50 text-gray-700 text-sm font-semibold
                     px-6 py-3 rounded-xl transition-colors">
          Track Application
        </Link>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function JobApplyPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job,     setJob]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [jobError, setJobError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted,  setSubmitted]  = useState(false);
  const [refNumber,  setRefNumber]  = useState('');

  const [form, setForm] = useState({
    fullName: '', email: '', mobile: '', city: '', state: '',
    qualification: '', computerCourses: '', skills: '', experienceSummary: '',
    instituteId: null, instituteNameText: '', independent: false,
    consentGiven: false,
  });
  const [resume,  setResume]  = useState(null);
  const [errors,  setErrors]  = useState({});

  useEffect(() => {
    getPublicJobDetail(id)
      .then(r => {
        const j = r.data?.data;
        setJob(j);
        if (!j?.acceptingApplications) setJobError('This job is no longer accepting applications.');
      })
      .catch(() => setJobError('Job not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const validate = () => {
    const e = {};
    if (!form.fullName.trim())    e.fullName    = 'Full name is required';
    if (!form.email.trim())       e.email       = 'Email is required';
    else if (!/^[^@]+@[^@]+\.[^@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.mobile.trim())      e.mobile      = 'Mobile number is required';
    else if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) e.mobile = 'Enter a valid 10-digit mobile number';
    if (!form.consentGiven)       e.consentGiven = 'You must agree to the data sharing consent';
    if (resume && resume.size > 2 * 1024 * 1024) e.resume = 'Resume must be under 2 MB';
    if (resume) {
      const type = resume.type;
      if (!['application/pdf','application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(type)) {
        e.resume = 'Only PDF, DOC or DOCX files are accepted';
      }
    }
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSubmitting(true);
    setSubmitError('');

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      mobile: form.mobile.trim(),
      city: form.city.trim() || undefined,
      state: form.state || undefined,
      qualification: form.qualification || undefined,
      computerCourses: form.computerCourses.trim() || undefined,
      skills: form.skills.trim() || undefined,
      experienceSummary: form.experienceSummary.trim() || undefined,
      independent: form.independent,
      instituteId: !form.independent && form.instituteId ? form.instituteId : undefined,
      instituteNameText: !form.independent && !form.instituteId && form.instituteNameText.trim()
        ? form.instituteNameText.trim() : undefined,
      consentGiven: true,
    };

    try {
      const res = await submitJobApplication(id, payload, resume);
      const ref = res.data?.data?.referenceNumber;
      setRefNumber(ref);
      setSubmitted(true);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to submit application. Please try again.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-200 border-t-primary-700 rounded-full" />
      </div>
    );
  }
  if (jobError) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">{jobError}</h1>
        <Link to="/careers" className="text-primary-700 hover:underline text-sm">Browse other jobs</Link>
      </div>
    );
  }
  if (submitted) {
    return (
      <div className="min-h-screen bg-surface-50 py-10">
        <SuccessView referenceNumber={refNumber} jobTitle={job?.title} email={form.email} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100 px-4 py-3">
        <div className="max-w-3xl mx-auto text-xs text-gray-500 flex items-center gap-2">
          <Link to="/careers" className="hover:text-primary-700">Careers</Link>
          <span>/</span>
          <Link to={`/careers/${id}`} className="hover:text-primary-700 truncate max-w-[180px]">{job?.title}</Link>
          <span>/</span>
          <span className="text-gray-700">Apply</span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-7">
          <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Apply for Position</h1>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-primary-700 font-semibold text-base">{job?.title}</span>
            <span className="text-gray-400">·</span>
            <span className="text-gray-600 text-sm">{job?.companyName}</span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            No account required. All fields marked * are required.
          </p>
        </div>

        {submitError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 mb-6 text-sm">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">

          {/* Personal details */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-widest mb-5">
              Personal Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <FieldLabel label="Full Name" required />
                <input type="text" value={form.fullName} onChange={e => set('fullName', e.target.value)}
                  placeholder="As per your certificate" className={inputClass(errors.fullName)} />
                <FieldError msg={errors.fullName} />
              </div>
              <div>
                <FieldLabel label="Email Address" required />
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                  placeholder="your@email.com" className={inputClass(errors.email)} />
                <FieldError msg={errors.email} />
              </div>
              <div>
                <FieldLabel label="Mobile Number" required />
                <input type="tel" value={form.mobile} onChange={e => set('mobile', e.target.value)}
                  placeholder="10-digit mobile number" maxLength={10} className={inputClass(errors.mobile)} />
                <FieldError msg={errors.mobile} />
              </div>
              <div>
                <FieldLabel label="City" />
                <input type="text" value={form.city} onChange={e => set('city', e.target.value)}
                  placeholder="Your city" className={inputClass(false)} />
              </div>
              <div>
                <FieldLabel label="State" />
                <select value={form.state} onChange={e => set('state', e.target.value)}
                  className={inputClass(false)}>
                  <option value="">Select state</option>
                  {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel label="Highest Qualification" />
                <select value={form.qualification} onChange={e => set('qualification', e.target.value)}
                  className={inputClass(false)}>
                  <option value="">Select qualification</option>
                  {QUALIFICATIONS.map(q => <option key={q} value={q}>{q}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Skills & experience */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-widest mb-5">
              Skills & Experience
            </h2>
            <div className="space-y-5">
              <div>
                <FieldLabel label="Completed Computer Courses" />
                <input type="text" value={form.computerCourses} onChange={e => set('computerCourses', e.target.value)}
                  placeholder="e.g. DCA, Tally, MS-CIT, Web Designing" className={inputClass(false)} />
                <p className="text-xs text-gray-500 mt-1">Mention courses completed at AICIT or other institutes.</p>
              </div>
              <div>
                <FieldLabel label="Key Skills" />
                <input type="text" value={form.skills} onChange={e => set('skills', e.target.value)}
                  placeholder="e.g. MS Office, Tally Prime, Graphic Design, Python" className={inputClass(false)} />
              </div>
              <div>
                <FieldLabel label="Work Experience / Summary" />
                <textarea value={form.experienceSummary} onChange={e => set('experienceSummary', e.target.value)}
                  rows={4} placeholder="Briefly describe your work experience, if any. Freshers may leave this blank."
                  className={inputClass(false) + ' resize-y'} />
              </div>
            </div>
          </div>

          {/* Institute */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-widest mb-5">
              Institute Details
            </h2>

            <div className="mb-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={form.independent}
                  onChange={e => set('independent', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-primary-600 border-gray-300 focus:ring-primary-500" />
                <span className="text-sm text-gray-700">
                  <span className="font-medium">I am an Independent Applicant</span>
                  <span className="block text-xs text-gray-500 mt-0.5">I am not associated with any computer institute.</span>
                </span>
              </label>
            </div>

            {!form.independent && (
              <div className="space-y-4">
                <div>
                  <FieldLabel label="Institute Name" />
                  <InstituteDropdown
                    value={form.instituteId}
                    onChange={inst => {
                      set('instituteId', inst?.id || null);
                      set('instituteNameText', inst?.name || '');
                    }}
                    independent={form.independent}
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    Search for your AICIT-registered institute. If not listed, type the name manually below.
                  </p>
                </div>
                {!form.instituteId && (
                  <div>
                    <FieldLabel label="Institute Name (if not registered with AICIT)" />
                    <input type="text" value={form.instituteNameText}
                      onChange={e => set('instituteNameText', e.target.value)}
                      placeholder="Enter institute name manually"
                      className={inputClass(false)} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Resume */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-widest mb-5">
              Resume
            </h2>
            <div className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors
              ${errors.resume ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-primary-300 hover:bg-primary-50/30'}`}>
              {resume ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-primary-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/>
                      </svg>
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium text-gray-900">{resume.name}</div>
                      <div className="text-xs text-gray-500">{(resume.size / 1024).toFixed(0)} KB</div>
                    </div>
                  </div>
                  <button type="button" onClick={() => setResume(null)}
                    className="text-xs text-red-600 hover:underline">Remove</button>
                </div>
              ) : (
                <>
                  <svg className="w-8 h-8 text-gray-400 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"/>
                  </svg>
                  <p className="text-sm text-gray-600 mb-2">
                    <label className="text-primary-700 hover:underline cursor-pointer font-medium">
                      Click to upload
                      <input type="file" accept=".pdf,.doc,.docx" className="sr-only"
                        onChange={e => { const f = e.target.files?.[0]; if (f) setResume(f); }} />
                    </label>
                    {' '}your resume
                  </p>
                  <p className="text-xs text-gray-500">PDF, DOC or DOCX · Max 2 MB</p>
                </>
              )}
            </div>
            <FieldError msg={errors.resume} />
            <p className="text-xs text-gray-500 mt-2">Optional but recommended. Only the hiring team will view your resume.</p>
          </div>

          {/* Consent */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={form.consentGiven}
                onChange={e => set('consentGiven', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-primary-600 border-gray-300 focus:ring-primary-500" />
              <span className="text-sm text-gray-700 leading-relaxed">
                I consent to AICIT and the hiring organisation storing and using my application details
                for recruitment purposes. I confirm that all information provided is accurate.
                <span className="text-red-500 ml-1">*</span>
              </span>
            </label>
            <FieldError msg={errors.consentGiven} />
          </div>

          {/* Submit */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button type="submit" disabled={submitting}
              className="flex-1 bg-primary-700 hover:bg-primary-800 disabled:opacity-60
                         text-white font-bold text-sm py-3.5 px-8 rounded-2xl
                         transition-all duration-150 shadow-md shadow-primary-200
                         flex items-center justify-center gap-2">
              {submitting ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Submitting…
                </>
              ) : 'Submit Application →'}
            </button>
            <Link to={`/careers/${id}`}
              className="text-center border border-gray-200 hover:bg-gray-50 text-gray-700
                         text-sm font-semibold py-3.5 px-8 rounded-2xl transition-colors">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
