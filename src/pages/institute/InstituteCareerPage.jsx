import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PageHeader, EmptyState, LoadingState, ErrorBanner,
} from '../../components/ui/index.js';
import {
  instituteListJobs, instituteCareerSummary, instituteListApplications,
} from '../../services/careerService.js';

const JOB_TYPE_LABELS = {
  FULL_TIME:'Full-Time', PART_TIME:'Part-Time', INTERNSHIP:'Internship',
  WORK_FROM_HOME:'WFH', FREELANCE:'Freelance', CONTRACT:'Contract',
};
const STATUS_CONFIG = {
  APPLIED:             { label:'Applied',             color:'bg-blue-100 text-blue-800' },
  UNDER_REVIEW:        { label:'Under Review',        color:'bg-amber-100 text-amber-800' },
  SHORTLISTED:         { label:'Shortlisted',         color:'bg-purple-100 text-purple-800' },
  INTERVIEW_SCHEDULED: { label:'Interview Scheduled', color:'bg-indigo-100 text-indigo-800' },
  SELECTED:            { label:'Selected',            color:'bg-emerald-100 text-emerald-800' },
  NOT_SELECTED:        { label:'Not Selected',        color:'bg-red-100 text-red-700' },
};

// ── Summary card ──────────────────────────────────────────────
function SummaryCard({ label, value, colorClass = 'text-primary-700' }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 text-center">
      <div className={`text-3xl font-extrabold mb-1 ${colorClass}`}>{value ?? 0}</div>
      <div className="text-xs text-gray-500 font-medium">{label}</div>
    </div>
  );
}

// ── Job card for institutes (share-focused) ───────────────────
function InstituteJobCard({ job }) {
  const salary = job.salaryDisplay;
  const isExpired = job.deadlineExpired || !job.acceptingApplications;
  const shareUrl = `${window.location.origin}/careers/${job.id}`;
  const whatsappText = `Job Opportunity: ${job.title} at ${job.companyName}\nApply here: ${shareUrl}`;

  const copyLink = () => {
    navigator.clipboard?.writeText(shareUrl)
      .then(() => alert('Link copied! Share with your students.'))
      .catch(() => {});
  };

  return (
    <div className={`bg-white rounded-2xl border p-5 ${isExpired ? 'border-gray-200 opacity-70' : 'border-gray-200 hover:border-primary-300 hover:shadow-md hover:shadow-primary-100/30 transition-all'}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <Link to={`/careers/${job.id}`} target="_blank"
            className="text-sm font-semibold text-gray-900 hover:text-primary-700 transition-colors line-clamp-2">
            {job.title}
          </Link>
          <div className="text-xs text-gray-500 mt-0.5">{job.companyName}</div>
        </div>
        <span className={`shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full
          ${isExpired ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>
          {isExpired ? 'Closed' : 'Open'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3 text-xs">
        <span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full font-medium">
          {JOB_TYPE_LABELS[job.jobType] || job.jobType}
        </span>
        {(job.locationCity || job.locationState) && (
          <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
            📍 {[job.locationCity, job.locationState].filter(Boolean).join(', ')}
          </span>
        )}
        {job.workFromHome && <span className="bg-teal-100 text-teal-800 px-2.5 py-1 rounded-full">🏠 WFH</span>}
      </div>

      {salary && (
        <div className="text-sm font-semibold text-emerald-700 mb-3">{salary}</div>
      )}

      {job.qualification && (
        <p className="text-xs text-gray-500 mb-3 line-clamp-1">
          <span className="font-medium">Eligibility:</span> {job.qualification}
        </p>
      )}

      {/* Share buttons */}
      {!isExpired && (
        <div className="flex gap-2 pt-3 border-t border-gray-100">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank" rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 bg-green-500 hover:bg-green-600
                       text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a.666.666 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
            </svg>
            Share on WhatsApp
          </a>
          <button onClick={copyLink}
            className="flex-1 flex items-center justify-center gap-1.5 bg-gray-100 hover:bg-gray-200
                       text-gray-700 text-xs font-semibold px-3 py-2 rounded-xl transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"/>
            </svg>
            Copy Link
          </button>
        </div>
      )}
    </div>
  );
}

// ── Tab nav ───────────────────────────────────────────────────
function TabBar({ tab, onChange }) {
  const tabs = [
    { id:'overview',      label:'Career Overview' },
    { id:'jobs',          label:'Available Jobs' },
    { id:'applications',  label:'Student Applications' },
  ];
  return (
    <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl mb-6 overflow-x-auto">
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`flex-1 min-w-max text-xs font-semibold px-5 py-2.5 rounded-xl transition-all duration-150
            ${tab === t.id ? 'bg-white text-primary-800 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function InstituteCareerPage() {
  const [tab,     setTab]     = useState('overview');
  const [summary, setSummary] = useState(null);
  const [jobs,    setJobs]    = useState([]);
  const [apps,    setApps]    = useState([]);
  const [loading, setLoading] = useState({ jobs: true, apps: true, summary: true });
  const [errors,  setErrors]  = useState({});
  const [jobPage, setJobPage] = useState(0);
  const [jobTotal, setJobTotal] = useState(0);
  const [appPage, setAppPage] = useState(0);
  const [appTotal, setAppTotal] = useState(0);

  useEffect(() => {
    // Career summary
    instituteCareerSummary()
      .then(r => setSummary(r.data?.data))
      .catch(() => setErrors(e => ({ ...e, summary: true })))
      .finally(() => setLoading(l => ({ ...l, summary: false })));
  }, []);

  const loadJobs = useCallback((pg = 0) => {
    setLoading(l => ({ ...l, jobs: true }));
    instituteListJobs({ page: pg, size: 12 })
      .then(r => {
        const d = r.data?.data;
        setJobs(d?.content || []);
        setJobTotal(d?.totalElements || 0);
      })
      .catch(() => setErrors(e => ({ ...e, jobs: true })))
      .finally(() => setLoading(l => ({ ...l, jobs: false })));
  }, []);

  const loadApps = useCallback((pg = 0) => {
    setLoading(l => ({ ...l, apps: true }));
    instituteListApplications({ page: pg, size: 15 })
      .then(r => {
        const d = r.data?.data;
        setApps(d?.content || []);
        setAppTotal(d?.totalElements || 0);
      })
      .catch(() => setErrors(e => ({ ...e, apps: true })))
      .finally(() => setLoading(l => ({ ...l, apps: false })));
  }, []);

  useEffect(() => { loadJobs(jobPage); }, [jobPage, loadJobs]);
  useEffect(() => { loadApps(appPage); }, [appPage, loadApps]);

  return (
    <div>
      <PageHeader
        title="Career Connect"
        subtitle="Share job opportunities with students and track their career progress"
      />

      <TabBar tab={tab} onChange={setTab} />

      {/* ── Overview tab ──────────────────────────────────── */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {loading.summary ? <LoadingState /> : summary ? (
            <>
              {/* Stats */}
              <div>
                <h3 className="text-sm font-bold text-gray-700 mb-3">Your Students' Career Stats</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  <SummaryCard label="Total Applications" value={summary.totalApplications} />
                  <SummaryCard label="Shortlisted" value={summary.shortlistedCount} colorClass="text-purple-700" />
                  <SummaryCard label="Interviews" value={summary.interviewScheduledCount} colorClass="text-indigo-700" />
                  <SummaryCard label="Selected" value={summary.selectedCount} colorClass="text-emerald-700" />
                  <SummaryCard label="Not Selected" value={summary.notSelectedCount} colorClass="text-red-600" />
                  <SummaryCard label="Active Jobs" value={summary.activeJobs} colorClass="text-blue-700" />
                </div>
              </div>

              {/* Guidance */}
              <div className="bg-gradient-to-br from-primary-900 to-primary-800 rounded-2xl p-7 text-white">
                <h3 className="text-base font-bold mb-2">Help Your Students Build Careers</h3>
                <p className="text-blue-200 text-sm mb-5 leading-relaxed">
                  Share available job listings with your students via WhatsApp or by copying the link.
                  Students apply directly — no login needed. Track their progress here.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button onClick={() => setTab('jobs')}
                    className="bg-gold-500 hover:bg-gold-400 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-colors">
                    View Available Jobs →
                  </button>
                  <Link to="/careers" target="_blank"
                    className="border border-white/30 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-white/10 transition-colors text-center">
                    Open Public Job Portal
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-gray-500">Could not load career summary.</div>
          )}
        </div>
      )}

      {/* ── Jobs tab ──────────────────────────────────────── */}
      {tab === 'jobs' && (
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-bold text-gray-700">Available Job Opportunities</h3>
              <p className="text-xs text-gray-500 mt-0.5">Share these jobs with your students. Apply by clicking "Share on WhatsApp" or "Copy Link".</p>
            </div>
            <span className="text-xs text-gray-500">{jobTotal} jobs</span>
          </div>

          {errors.jobs && <ErrorBanner message="Failed to load jobs." />}
          {loading.jobs && <LoadingState />}
          {!loading.jobs && jobs.length === 0 && (
            <EmptyState title="No jobs available" description="New job opportunities will appear here when published." />
          )}
          {!loading.jobs && jobs.length > 0 && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
                {jobs.map(j => <InstituteJobCard key={j.id} job={j} />)}
              </div>
              {jobTotal > 12 && (
                <div className="flex justify-center gap-2 text-sm">
                  <button disabled={jobPage === 0} onClick={() => setJobPage(p => p - 1)}
                    className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 hover:bg-gray-50">←</button>
                  <span className="px-4 py-2 text-gray-500">Page {jobPage + 1}</span>
                  <button disabled={jobs.length < 12} onClick={() => setJobPage(p => p + 1)}
                    className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 hover:bg-gray-50">→</button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Applications tab ──────────────────────────────── */}
      {tab === 'applications' && (
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-bold text-gray-700">Student Applications</h3>
              <p className="text-xs text-gray-500 mt-0.5">Applications from students who listed your institute. Contact details are partially masked for privacy.</p>
            </div>
            <span className="text-xs text-gray-500">{appTotal} total</span>
          </div>

          {errors.apps && <ErrorBanner message="Failed to load applications." />}
          {loading.apps && <LoadingState />}
          {!loading.apps && apps.length === 0 && (
            <EmptyState title="No applications yet" description="When your students apply for jobs using your institute name, they will appear here." />
          )}

          {!loading.apps && apps.length > 0 && (
            <>
              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden mb-4">
                {apps.map((a, i) => {
                  const sc = STATUS_CONFIG[a.status] || { label: a.status, color: 'bg-gray-100 text-gray-700' };
                  return (
                    <div key={a.id} className={`flex items-start gap-4 px-5 py-4 ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-gray-900">{a.fullName}</span>
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${sc.color}`}>
                            {sc.label}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {a.email} · {a.jobTitle} at {a.companyName}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {a.qualification && <span className="mr-3">{a.qualification}</span>}
                          {a.skills && <span className="text-gray-400 truncate max-w-[200px] inline-block align-bottom">{a.skills}</span>}
                        </div>
                      </div>
                      <div className="text-xs text-gray-400 shrink-0 text-right">
                        {a.appliedAt ? new Date(a.appliedAt).toLocaleDateString('en-IN', { day:'numeric', month:'short' }) : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
              {appTotal > 15 && (
                <div className="flex justify-center gap-2 text-sm">
                  <button disabled={appPage === 0} onClick={() => setAppPage(p => p - 1)}
                    className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 hover:bg-gray-50">←</button>
                  <span className="px-4 py-2 text-gray-500">Page {appPage + 1}</span>
                  <button disabled={apps.length < 15} onClick={() => setAppPage(p => p + 1)}
                    className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 hover:bg-gray-50">→</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
