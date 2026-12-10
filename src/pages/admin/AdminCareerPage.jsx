import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PageHeader, Modal,
  ErrorBanner, LoadingState, EmptyState,
} from '../../components/ui/index.js';
import {
  getCareerDashboard,
  adminListCategories, adminCreateCategory, adminUpdateCategory, adminDeleteCategory,
  adminListJobs, adminCreateJob, adminUpdateJob, adminSetJobStatus, adminDeleteJob,
  adminListApplications, adminGetApplication,
  adminUpdateApplicationStatus, adminBulkUpdateStatus,
  adminResumeDownloadUrl,
  adminInstituteWiseAnalytics,
} from '../../services/careerService.js';
import { adminApi, BASE_URL } from '../../services/api.js';

// ─────────────────────────────────────────────────────────────
// HOW THE API CLIENT WORKS (critical for data access):
//
// adminApi interceptor: (res) => res.data
//   axios response  = { data: bodyJson, status, ... }
//   resolved value  = bodyJson = { success, message, data: T }
//
// So every .then(r => ...) receives { success, message, data: T }
// Correct access:  r.data           → T
// Wrong access:    r.data?.data     → always undefined (double-unwrap)
//
// Error interceptor wraps to: new Error(message)
// So in catch blocks:  e.message    → correct
//                      e?.response  → always undefined (no .response on Error)
// ─────────────────────────────────────────────────────────────

// ── Helpers ───────────────────────────────────────────────────
const JOB_TYPES  = ['FULL_TIME','PART_TIME','INTERNSHIP','WORK_FROM_HOME','FREELANCE','CONTRACT'];
const EXP_LEVELS = ['FRESHER','ZERO_TO_ONE','ONE_TO_THREE','THREE_TO_FIVE','FIVE_PLUS'];
const JOB_STATUSES = ['DRAFT','PUBLISHED','CLOSED','ARCHIVED'];
const APP_STATUSES = [
  'APPLIED','UNDER_REVIEW','SHORTLISTED',
  'INTERVIEW_SCHEDULED','SELECTED','NOT_SELECTED',
];

const jTypeLabel = {
  FULL_TIME:'Full-Time', PART_TIME:'Part-Time', INTERNSHIP:'Internship',
  WORK_FROM_HOME:'WFH', FREELANCE:'Freelance', CONTRACT:'Contract',
};
const expLabel = {
  FRESHER:'Fresher', ZERO_TO_ONE:'0–1yr', ONE_TO_THREE:'1–3yr',
  THREE_TO_FIVE:'3–5yr', FIVE_PLUS:'5+yr',
};

const statusLabel = (s) =>
  s.replace(/_/g,' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

const statusColorClass = (s) => {
  const m = {
    APPLIED:'bg-blue-100 text-blue-800',
    UNDER_REVIEW:'bg-amber-100 text-amber-800',
    SHORTLISTED:'bg-purple-100 text-purple-800',
    INTERVIEW_SCHEDULED:'bg-indigo-100 text-indigo-800',
    SELECTED:'bg-emerald-100 text-emerald-800',
    NOT_SELECTED:'bg-red-100 text-red-700',
  };
  return m[s] || 'bg-gray-100 text-gray-700';
};

const emptyJobForm = () => ({
  title:'', companyName:'', categoryId:'', jobType:'FULL_TIME',
  locationCity:'', locationState:'', workFromHome:false,
  salaryDisplay:'', qualification:'', experienceLevel:'FRESHER',
  skillsRequired:'', description:'', responsibilities:'',
  benefits:'', applicationDeadline:'', vacancies:'',
  contactEmail:'', externalApplyUrl:'', status:'DRAFT', featured:false,
});

const emptyCatForm = () => ({
  name:'', slug:'', description:'', active:true, sortOrder:0,
});

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Shared input class
const iCls = 'mt-1 w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30';

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ label, value, colorClass = 'text-primary-700' }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className={`text-3xl font-extrabold mb-1 ${colorClass}`}>{value ?? 0}</div>
      <div className="text-xs text-gray-500 font-medium">{label}</div>
    </div>
  );
}

// ── Tab bar ───────────────────────────────────────────────────
function TabBar({ tab, onChange }) {
  const tabs = [
    { id:'dashboard',    label:'Dashboard' },
    { id:'jobs',         label:'Jobs' },
    { id:'applications', label:'Applications' },
    { id:'categories',   label:'Categories' },
    { id:'analytics',    label:'Analytics' },
  ];
  return (
    <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl mb-6 overflow-x-auto">
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`flex-1 min-w-max text-xs font-semibold px-4 py-2.5 rounded-xl transition-all duration-150
            ${tab === t.id ? 'bg-white text-primary-800 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ── Dashboard tab ─────────────────────────────────────────────
function DashboardTab() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    setLoading(true);
    getCareerDashboard()
      // r = { success, message, data: CareerDashboardResponse }
      .then(r => setData(r.data || null))
      .catch(e => setError(e.message || 'Failed to load dashboard stats.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  if (error)   return (
    <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 text-sm">
      {error}
    </div>
  );
  if (!data)   return <EmptyState title="No data" description="Dashboard data unavailable." />;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-3">Jobs</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
          <StatCard label="Total Jobs"    value={data.totalJobs} />
          <StatCard label="Published"     value={data.publishedJobs}  colorClass="text-emerald-600" />
          <StatCard label="Active (live)" value={data.activeJobs}     colorClass="text-blue-700" />
          <StatCard label="Draft"         value={data.draftJobs}      colorClass="text-amber-600" />
          <StatCard label="Closed"        value={data.closedJobs}     colorClass="text-red-600" />
        </div>
      </div>
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-3">Applications</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard label="Total"        value={data.totalApplications} />
          <StatCard label="Applied"      value={data.appliedCount}            colorClass="text-blue-700" />
          <StatCard label="Under Review" value={data.underReviewCount}        colorClass="text-amber-600" />
          <StatCard label="Shortlisted"  value={data.shortlistedCount}        colorClass="text-purple-700" />
          <StatCard label="Interview"    value={data.interviewScheduledCount} colorClass="text-indigo-700" />
          <StatCard label="Selected"     value={data.selectedCount}           colorClass="text-emerald-700" />
        </div>
      </div>
      {data.jobsByCategory?.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-gray-700 mb-3">Jobs by Category</h3>
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {data.jobsByCategory.map((c, i) => (
              <div key={c.categoryId}
                className={`flex items-center justify-between px-5 py-3 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                <span className="text-sm text-gray-700">{c.categoryName}</span>
                <span className="text-sm font-bold text-primary-700">{c.jobCount}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {data.topJobs?.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-gray-700 mb-3">Top Jobs by Applications</h3>
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {data.topJobs.map((j, i) => (
              <div key={j.id}
                className={`flex items-center justify-between px-5 py-3.5 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                <div>
                  <div className="text-sm font-semibold text-gray-900">{j.title}</div>
                  <div className="text-xs text-gray-500">{j.companyName}</div>
                </div>
                <span className="text-sm font-bold text-primary-700">{j.applicationCount} apps</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Jobs tab ──────────────────────────────────────────────────
function JobsTab({ categories }) {
  const [jobs,    setJobs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [page,    setPage]    = useState(0);
  const [total,   setTotal]   = useState(0);
  const [filters, setFilters] = useState({ status:'', search:'', categoryId:'' });
  const [modal,   setModal]   = useState(null);
  const [form,    setForm]    = useState(emptyJobForm());
  const [saving,  setSaving]  = useState(false);
  const [formErr, setFormErr] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    adminListJobs({ ...filters, page, size: 15 })
      // r = { success, message, data: PagedResponse<JobResponse> }
      // r.data = PagedResponse = { content, totalElements, totalPages, ... }
      .then(r => {
        const pg = r.data;
        setJobs(pg?.content || []);
        setTotal(pg?.totalElements || 0);
      })
      .catch(e => setError(e.message || 'Failed to load jobs.'))
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm(emptyJobForm()); setFormErr(''); setModal({ mode:'create' }); };

  const openEdit = (j) => {
    setForm({
      title: j.title,
      companyName: j.companyName,
      categoryId: j.categoryId || '',
      jobType: j.jobType,
      locationCity: j.locationCity || '',
      locationState: j.locationState || '',
      workFromHome: j.workFromHome || false,
      salaryDisplay: j.salaryDisplay || '',
      qualification: j.qualification || '',
      experienceLevel: j.experienceLevel,
      skillsRequired: j.skillsRequired || '',
      description: j.description || '',
      responsibilities: j.responsibilities || '',
      benefits: j.benefits || '',
      applicationDeadline: j.applicationDeadline || '',
      vacancies: j.vacancies || '',
      contactEmail: j.contactEmail || '',
      externalApplyUrl: j.externalApplyUrl || '',
      status: j.status,
      featured: j.featured || false,
    });
    setFormErr('');
    setModal({ mode:'edit', job: j });
  };

  const handleSave = async () => {
    if (!form.title.trim())       { setFormErr('Title is required');       return; }
    if (!form.companyName.trim()) { setFormErr('Company name is required'); return; }
    if (!form.description.trim()) { setFormErr('Description is required'); return; }

    setSaving(true);
    setFormErr('');

    const payload = {
      ...form,
      categoryId:          form.categoryId ? Number(form.categoryId) : null,
      vacancies:           form.vacancies   ? Number(form.vacancies)   : null,
      applicationDeadline: form.applicationDeadline || null,
    };

    try {
      if (modal.mode === 'create') await adminCreateJob(payload);
      else                         await adminUpdateJob(modal.job.id, payload);
      setModal(null);
      load();
    } catch (e) {
      // e is new Error(message) from the interceptor — use e.message
      setFormErr(e.message || 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (j, status) => {
    if (!window.confirm(`Change "${j.title}" to ${status}?`)) return;
    try {
      await adminSetJobStatus(j.id, status);
      load();
    } catch (e) {
      alert('Status change failed: ' + (e.message || 'Unknown error'));
    }
  };

  const handleDelete = async (j) => {
    if (!window.confirm(`Delete "${j.title}"? This cannot be undone.`)) return;
    try {
      await adminDeleteJob(j.id);
      load();
    } catch (e) {
      alert(e.message || 'Delete failed.');
    }
  };

  const fSet = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <input type="text" placeholder="Search title or company…"
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
          className="text-sm border border-gray-200 rounded-xl px-3.5 py-2.5 w-56
                     focus:outline-none focus:ring-2 focus:ring-primary-500/30" />
        <select value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-white
                     focus:outline-none focus:ring-2 focus:ring-primary-500/30">
          <option value="">All Statuses</option>
          {JOB_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.categoryId}
          onChange={e => setFilters(f => ({ ...f, categoryId: e.target.value }))}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-white
                     focus:outline-none focus:ring-2 focus:ring-primary-500/30">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="ml-auto">
          <button onClick={openCreate}
            className="bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold
                       px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2">
            + Post New Job
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 mb-5 text-sm">
          {error}
          <button onClick={load} className="ml-3 underline font-semibold">Retry</button>
        </div>
      )}
      {loading && <LoadingState />}

      {!loading && !error && jobs.length === 0 && (
        <EmptyState title="No jobs found"
          description={filters.status || filters.search || filters.categoryId
            ? 'No jobs match your current filters.'
            : 'No job listings yet. Click "+ Post New Job" to create one.'} />
      )}

      {!loading && jobs.length > 0 && (
        <>
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden mb-3">
            {jobs.map((j, i) => (
              <div key={j.id}
                className={`flex items-start gap-4 px-5 py-4 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-gray-900 truncate">{j.title}</span>
                    {j.featured && (
                      <span className="text-[10px] font-bold bg-gold-100 text-gold-800 px-2 py-0.5 rounded-full">
                        ★ Featured
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {j.companyName} · {jTypeLabel[j.jobType] || j.jobType}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full
                      ${j.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800'
                        : j.status === 'CLOSED'  ? 'bg-red-100 text-red-700'
                        : j.status === 'DRAFT'   ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-600'}`}>
                      {j.status}
                    </span>
                    <span className="text-xs text-gray-400">
                      {j.applicationCount} apps · {j.viewCount} views
                    </span>
                    {(j.locationCity || j.locationState) && (
                      <span className="text-xs text-gray-400">
                        {[j.locationCity, j.locationState].filter(Boolean).join(', ')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                  <button onClick={() => openEdit(j)}
                    className="text-xs font-medium text-primary-700 hover:underline px-2">Edit</button>
                  {j.status !== 'PUBLISHED' && (
                    <button onClick={() => handleStatus(j, 'PUBLISHED')}
                      className="text-xs font-medium text-emerald-700 hover:underline px-2">Publish</button>
                  )}
                  {j.status === 'PUBLISHED' && (
                    <button onClick={() => handleStatus(j, 'CLOSED')}
                      className="text-xs font-medium text-red-600 hover:underline px-2">Close</button>
                  )}
                  <button onClick={() => handleDelete(j)}
                    className="text-xs font-medium text-red-500 hover:underline px-2">Delete</button>
                </div>
              </div>
            ))}
          </div>
          <div className="text-sm text-gray-500">{total} total job{total !== 1 ? 's' : ''}</div>
        </>
      )}

      {/* Job Form Modal */}
      {modal && (
        <Modal open onClose={() => setModal(null)}
          title={modal.mode === 'create' ? 'Post New Job' : 'Edit Job'}
          size="xl">
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {formErr && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
                {formErr}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-600">Job Title *</label>
                <input value={form.title} onChange={e => fSet('title', e.target.value)} className={iCls} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Company / Organisation *</label>
                <input value={form.companyName} onChange={e => fSet('companyName', e.target.value)} className={iCls} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Category</label>
                <select value={form.categoryId} onChange={e => fSet('categoryId', e.target.value)} className={iCls}>
                  <option value="">— None —</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Job Type</label>
                <select value={form.jobType} onChange={e => fSet('jobType', e.target.value)} className={iCls}>
                  {JOB_TYPES.map(t => <option key={t} value={t}>{jTypeLabel[t] || t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Experience Level</label>
                <select value={form.experienceLevel} onChange={e => fSet('experienceLevel', e.target.value)} className={iCls}>
                  {EXP_LEVELS.map(e => <option key={e} value={e}>{expLabel[e] || e}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">City</label>
                <input value={form.locationCity} onChange={e => fSet('locationCity', e.target.value)} className={iCls}
                  placeholder="e.g. Nagpur" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">State</label>
                <input value={form.locationState} onChange={e => fSet('locationState', e.target.value)} className={iCls}
                  placeholder="e.g. Maharashtra" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Salary Display</label>
                <input value={form.salaryDisplay} onChange={e => fSet('salaryDisplay', e.target.value)} className={iCls}
                  placeholder="₹12,000 – ₹20,000 / month" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Vacancies</label>
                <input type="number" min="1" value={form.vacancies}
                  onChange={e => fSet('vacancies', e.target.value)} className={iCls}
                  placeholder="e.g. 2" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Application Deadline</label>
                <input type="date" value={form.applicationDeadline}
                  onChange={e => fSet('applicationDeadline', e.target.value)} className={iCls} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Status</label>
                <select value={form.status} onChange={e => fSet('status', e.target.value)} className={iCls}>
                  {JOB_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-600">Qualification / Eligibility</label>
                <input value={form.qualification} onChange={e => fSet('qualification', e.target.value)} className={iCls}
                  placeholder="e.g. 12th Pass / Any Graduate" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-600">Skills Required</label>
                <input value={form.skillsRequired} onChange={e => fSet('skillsRequired', e.target.value)} className={iCls}
                  placeholder="e.g. MS Office, Tally, Communication" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-600">Job Description *</label>
                <textarea value={form.description} onChange={e => fSet('description', e.target.value)}
                  rows={5} className={iCls + ' resize-y'} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-600">Responsibilities</label>
                <textarea value={form.responsibilities} onChange={e => fSet('responsibilities', e.target.value)}
                  rows={3} className={iCls + ' resize-y'} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-600">Benefits / Perks</label>
                <textarea value={form.benefits} onChange={e => fSet('benefits', e.target.value)}
                  rows={2} className={iCls + ' resize-y'} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-600">Contact Email (optional)</label>
                <input type="email" value={form.contactEmail}
                  onChange={e => fSet('contactEmail', e.target.value)} className={iCls}
                  placeholder="careers@aicit.org.in" />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.featured}
                    onChange={e => fSet('featured', e.target.checked)}
                    className="w-4 h-4 rounded text-gold-500 border-gray-300 focus:ring-gold-500" />
                  <span className="text-xs font-medium text-gray-700">Featured (shown at top)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.workFromHome}
                    onChange={e => fSet('workFromHome', e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 border-gray-300 focus:ring-teal-500" />
                  <span className="text-xs font-medium text-gray-700">Work From Home</span>
                </label>
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t border-gray-100 mt-4">
            <button onClick={handleSave} disabled={saving}
              className="bg-primary-700 hover:bg-primary-800 disabled:opacity-60 text-white
                         text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors">
              {saving ? 'Saving…' : modal.mode === 'create' ? 'Post Job' : 'Save Changes'}
            </button>
            <button onClick={() => setModal(null)}
              className="border border-gray-200 text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Applications tab ──────────────────────────────────────────
function ApplicationsTab() {
  const [apps,        setApps]        = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [page,        setPage]        = useState(0);
  const [total,       setTotal]       = useState(0);
  const [filters,     setFilters]     = useState({ status:'', search:'', jobId:'' });
  const [selected,    setSelected]    = useState(new Set());
  const [detail,      setDetail]      = useState(null);
  const [statusModal, setStatusModal] = useState(null);
  const [statusVal,   setStatusVal]   = useState('');
  const [statusNote,  setStatusNote]  = useState('');
  const [saving,      setSaving]      = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    adminListApplications({ ...filters, page, size: 20 })
      // r.data = PagedResponse<JobApplicationResponse>
      .then(r => {
        const pg = r.data;
        setApps(pg?.content || []);
        setTotal(pg?.totalElements || 0);
      })
      .catch(e => setError(e.message || 'Failed to load applications.'))
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  const handleUpdateStatus = async () => {
    if (!statusVal) return;
    setSaving(true);
    try {
      if (statusModal?.bulk) {
        await adminBulkUpdateStatus([...selected], statusVal, statusNote);
        setSelected(new Set());
      } else {
        await adminUpdateApplicationStatus(statusModal.id, { status: statusVal, note: statusNote });
      }
      setStatusModal(null);
      load();
    } catch (e) {
      alert(e.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleSelect = (id) => {
    setSelected(prev => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id); else s.add(id);
      return s;
    });
  };

  const openDetail = (id) => {
    // r.data = JobApplicationResponse
    adminGetApplication(id)
      .then(r => setDetail(r.data || null))
      .catch(e => alert(e.message || 'Could not load application.'));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <input type="text" placeholder="Search name, email, ref…"
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
          className="text-sm border border-gray-200 rounded-xl px-3.5 py-2.5 w-56
                     focus:outline-none focus:ring-2 focus:ring-primary-500/30" />
        <select value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-white
                     focus:outline-none focus:ring-2 focus:ring-primary-500/30">
          <option value="">All Statuses</option>
          {APP_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
        {selected.size > 0 && (
          <button
            onClick={() => { setStatusVal('UNDER_REVIEW'); setStatusNote(''); setStatusModal({ bulk:true }); }}
            className="text-sm font-semibold bg-indigo-700 hover:bg-indigo-800 text-white
                       px-4 py-2.5 rounded-xl transition-colors">
            Update {selected.size} Selected
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 mb-5 text-sm">
          {error}
        </div>
      )}
      {loading && <LoadingState />}
      {!loading && !error && apps.length === 0 && (
        <EmptyState title="No applications" description="Applications will appear here once students apply." />
      )}

      {!loading && apps.length > 0 && (
        <>
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden mb-3">
            {apps.map((a, i) => (
              <div key={a.id}
                className={`flex items-start gap-4 px-5 py-4 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                <input type="checkbox" checked={selected.has(a.id)}
                  onChange={() => toggleSelect(a.id)}
                  className="mt-1 w-4 h-4 rounded text-primary-600 border-gray-300" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-gray-900">{a.fullName}</span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${statusColorClass(a.status)}`}>
                      {statusLabel(a.status)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">{a.email} · {a.jobTitle}</div>
                  <div className="text-xs text-gray-400 mt-0.5 font-mono">{a.referenceNumber}</div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                  <button onClick={() => openDetail(a.id)}
                    className="text-xs font-medium text-primary-700 hover:underline">View</button>
                  <button
                    onClick={() => { setStatusVal(a.status); setStatusNote(''); setStatusModal({ id:a.id, name:a.fullName }); }}
                    className="text-xs font-medium text-indigo-700 hover:underline">Status</button>
                  {a.resumeAttached && (
                    <a href="#"
                      onClick={e => {
                        e.preventDefault();
                        const url = `${BASE_URL}/api/admin/careers/applications/${a.id}/resume`;
                        adminApi.get(`/api/admin/careers/applications/${a.id}/resume`,
                          { responseType: 'blob' })
                          .then(blob => {
                            const link = document.createElement('a');
                            link.href = URL.createObjectURL(blob);
                            link.download = a.resumeFilename || 'resume.pdf';
                            link.click();
                            URL.revokeObjectURL(link.href);
                          })
                          .catch(() => alert('Could not download resume.'));
                      }}
                      className="text-xs font-medium text-teal-700 hover:underline">Resume</a>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 disabled:opacity-40 hover:bg-gray-50">←</button>
            <span className="text-gray-500">Page {page + 1} · {total} total</span>
            <button disabled={apps.length < 20} onClick={() => setPage(p => p + 1)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 disabled:opacity-40 hover:bg-gray-50">→</button>
          </div>
        </>
      )}

      {/* Detail Modal */}
      {detail && (
        <Modal open onClose={() => setDetail(null)} title="Application Detail">
          <div className="space-y-3 text-sm max-h-[70vh] overflow-y-auto">
            {[
              ['Reference',      detail.referenceNumber, true],
              ['Position',       detail.jobTitle],
              ['Company',        detail.companyName],
              ['Status',         detail.statusLabel || statusLabel(detail.status || '')],
              ['Applicant',      detail.fullName],
              ['Email',          detail.email],
              ['Mobile',         detail.mobile],
              ['City',           detail.city],
              ['State',          detail.state],
              ['Qualification',  detail.qualification],
              ['Institute',      detail.instituteName],
              ['Computer Courses', detail.computerCourses],
              ['Skills',         detail.skills],
              ['Experience',     detail.experienceSummary],
              ['Applied At',     detail.appliedAt
                ? new Date(detail.appliedAt).toLocaleString('en-IN') : null],
            ].filter(([, v]) => v).map(([l, v, mono]) => (
              <div key={l} className="flex gap-3">
                <span className="text-xs text-gray-500 w-32 shrink-0 pt-0.5">{l}</span>
                <span className={`text-sm text-gray-900 ${mono ? 'font-mono text-xs' : ''}`}>{v}</span>
              </div>
            ))}
            {detail.statusNote && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-xs text-blue-800">
                <strong>Note:</strong> {detail.statusNote}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Status Update Modal */}
      {statusModal && (
        <Modal open onClose={() => setStatusModal(null)}
          title={statusModal.bulk
            ? `Update ${selected.size} Applications`
            : `Update: ${statusModal.name}`}>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-600">New Status</label>
              <select value={statusVal} onChange={e => setStatusVal(e.target.value)}
                className={iCls}>
                {APP_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Note (optional — sent in email)</label>
              <textarea value={statusNote} onChange={e => setStatusNote(e.target.value)}
                rows={3} className={iCls + ' resize-none'} />
            </div>
            <div className="flex gap-3">
              <button onClick={handleUpdateStatus} disabled={saving}
                className="bg-primary-700 hover:bg-primary-800 disabled:opacity-60 text-white
                           text-sm font-semibold px-6 py-2.5 rounded-xl">
                {saving ? 'Updating…' : 'Update Status'}
              </button>
              <button onClick={() => setStatusModal(null)}
                className="border border-gray-200 text-sm px-5 py-2.5 rounded-xl hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Categories tab ────────────────────────────────────────────
function CategoriesTab({ categories, reload }) {
  const [modal,  setModal]  = useState(null);
  const [form,   setForm]   = useState(emptyCatForm());
  const [saving, setSaving] = useState(false);
  const [err,    setErr]    = useState('');

  const openCreate = () => { setForm(emptyCatForm()); setErr(''); setModal({ mode:'create' }); };
  const openEdit = (c) => {
    setForm({ name:c.name, slug:c.slug, description:c.description||'', active:c.active, sortOrder:c.sortOrder });
    setErr('');
    setModal({ mode:'edit', cat:c });
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setErr('Name is required'); return; }
    if (!form.slug.trim()) { setErr('Slug is required'); return; }
    setSaving(true); setErr('');
    try {
      if (modal.mode === 'create') await adminCreateCategory(form);
      else                         await adminUpdateCategory(modal.cat.id, form);
      setModal(null); reload();
    } catch (e) {
      setErr(e.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try { await adminDeleteCategory(c.id); reload(); }
    catch (e) { alert(e.message || 'Delete failed.'); }
  };

  const fSet = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div>
      <div className="flex justify-end mb-5">
        <button onClick={openCreate}
          className="bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl">
          + Add Category
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {categories.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-gray-500">No categories yet.</div>
        )}
        {categories.map((c, i) => (
          <div key={c.id}
            className={`flex items-center justify-between px-5 py-3.5 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
            <div>
              <span className="text-sm font-semibold text-gray-900 mr-2">{c.name}</span>
              <span className="text-xs text-gray-400 font-mono">{c.slug}</span>
              {!c.active && (
                <span className="ml-2 text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                  Inactive
                </span>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => openEdit(c)} className="text-xs text-primary-700 hover:underline">Edit</button>
              <button onClick={() => handleDelete(c)} className="text-xs text-red-600 hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <Modal open onClose={() => setModal(null)}
          title={modal.mode === 'create' ? 'Add Category' : 'Edit Category'}>
          <div className="space-y-4">
            {err && (
              <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {err}
              </div>
            )}
            <div>
              <label className="text-xs font-medium text-gray-600">Name *</label>
              <input value={form.name}
                onChange={e => { fSet('name', e.target.value); if (!modal.cat) fSet('slug', slugify(e.target.value)); }}
                className={iCls} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Slug *</label>
              <input value={form.slug} onChange={e => fSet('slug', e.target.value)}
                className={iCls + ' font-mono'} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Description</label>
              <input value={form.description} onChange={e => fSet('description', e.target.value)} className={iCls} />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-xs font-medium text-gray-600">Sort Order</label>
                <input type="number" value={form.sortOrder}
                  onChange={e => fSet('sortOrder', Number(e.target.value))} className={iCls} />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.active}
                    onChange={e => fSet('active', e.target.checked)}
                    className="w-4 h-4 rounded text-primary-600 border-gray-300" />
                  <span className="text-xs font-medium text-gray-700">Active</span>
                </label>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={handleSave} disabled={saving}
                className="bg-primary-700 hover:bg-primary-800 disabled:opacity-60 text-white
                           text-sm font-semibold px-6 py-2.5 rounded-xl">
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button onClick={() => setModal(null)}
                className="border border-gray-200 text-sm px-5 py-2.5 rounded-xl hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Analytics tab ─────────────────────────────────────────────
function AnalyticsTab() {
  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    adminInstituteWiseAnalytics()
      // r.data = List<Map>
      .then(r => setRows(r.data || []))
      .catch(e => setError(e.message || 'Failed to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  if (error)   return <ErrorBanner message={error} />;
  if (!rows.length) return (
    <EmptyState title="No analytics yet"
      description="Institute-wise data appears once applications are submitted." />
  );

  return (
    <div>
      <h3 className="text-sm font-bold text-gray-700 mb-4">Institute-wise Application Analytics</h3>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="grid grid-cols-5 gap-4 px-5 py-3 bg-gray-50 border-b border-gray-100
                        text-xs font-bold text-gray-500 uppercase tracking-wider">
          <div className="col-span-2">Institute</div>
          <div className="text-right">Total</div>
          <div className="text-right">Shortlisted</div>
          <div className="text-right">Selected</div>
        </div>
        {rows.map((r, i) => (
          <div key={i}
            className={`grid grid-cols-5 gap-4 px-5 py-3.5 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
            <div className="col-span-2">
              <div className="text-sm font-medium text-gray-900">{r.instituteName || 'Independent'}</div>
              {r.instituteId && <div className="text-xs text-gray-400">ID: {r.instituteId}</div>}
            </div>
            <div className="text-sm font-bold text-gray-900 text-right">{r.totalApplications}</div>
            <div className="text-sm font-semibold text-purple-700 text-right">{r.shortlisted}</div>
            <div className="text-sm font-bold text-emerald-700 text-right">{r.selected}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function AdminCareerPage() {
  const [tab,        setTab]        = useState('dashboard');
  const [categories, setCategories] = useState([]);

  const loadCategories = useCallback(() => {
    adminListCategories()
      // r.data = List<JobCategoryResponse>
      .then(r => setCategories(r.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  return (
    <div>
      <PageHeader
        title="Career Connect"
        subtitle="Job listings, student applications, and institute-level career analytics"
      />
      <TabBar tab={tab} onChange={setTab} />
      {tab === 'dashboard'    && <DashboardTab />}
      {tab === 'jobs'         && <JobsTab categories={categories} />}
      {tab === 'applications' && <ApplicationsTab />}
      {tab === 'categories'   && <CategoriesTab categories={categories} reload={loadCategories} />}
      {tab === 'analytics'    && <AnalyticsTab />}
    </div>
  );
}
