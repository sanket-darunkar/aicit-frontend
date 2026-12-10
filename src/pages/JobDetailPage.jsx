import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getPublicJobDetail } from '../services/careerService.js';

const JOB_TYPE_LABELS = {
  FULL_TIME: 'Full-Time', PART_TIME: 'Part-Time', INTERNSHIP: 'Internship',
  FREELANCE: 'Freelance', CONTRACT: 'Contract', WORK_FROM_HOME: 'Work From Home',
};
const EXP_LABELS = {
  FRESHER: 'Fresher', ZERO_TO_ONE: '0–1 Year',
  ONE_TO_THREE: '1–3 Years', THREE_TO_FIVE: '3–5 Years', FIVE_PLUS: '5+ Years',
};

function chip(label, colorClass = 'bg-gray-100 text-gray-700') {
  return (
    <span className={`inline-flex items-center text-xs font-medium px-3 py-1 rounded-full ${colorClass}`}>
      {label}
    </span>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-8">
      <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
        <span className="w-1 h-5 bg-primary-600 rounded-full inline-block" />
        {title}
      </h2>
      {children}
    </div>
  );
}

function Prose({ text }) {
  if (!text) return null;
  return (
    <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
      {text}
    </div>
  );
}

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job,     setJob]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    setLoading(true);
    getPublicJobDetail(id)
      .then(r => setJob(r.data?.data))
      .catch(() => setError('Job not found or no longer available.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-200 border-t-primary-700 rounded-full" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">📋</div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">{error || 'Job not found'}</h1>
        <p className="text-gray-500 text-sm mb-6">The job may have been closed or removed.</p>
        <Link to="/careers" className="btn-primary text-sm px-6 py-2.5">Browse All Jobs</Link>
      </div>
    );
  }

  const salary = job.salaryDisplay ||
    (job.salaryMin && job.salaryMax
      ? `₹${(job.salaryMin/1000).toFixed(0)}K – ₹${(job.salaryMax/1000).toFixed(0)}K / month`
      : job.salaryMin ? `From ₹${(job.salaryMin/1000).toFixed(0)}K / month` : null);

  const isExpired = job.deadlineExpired || !job.acceptingApplications;

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100 px-4 py-3">
        <div className="max-w-5xl mx-auto text-xs text-gray-500 flex items-center gap-2">
          <Link to="/" className="hover:text-primary-700">Home</Link>
          <span>/</span>
          <Link to="/careers" className="hover:text-primary-700">Careers</Link>
          <span>/</span>
          <span className="text-gray-700 truncate max-w-[200px]">{job.title}</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Main content ─────────────────────────────── */}
          <div className="lg:col-span-2 space-y-0">
            {/* Job header card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-5">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-xl font-extrabold text-gray-900 leading-snug mb-1">
                    {job.title}
                  </h1>
                  <p className="text-base text-primary-700 font-semibold">{job.companyName}</p>
                </div>
                {job.featured && (
                  <span className="shrink-0 bg-gold-100 text-gold-800 text-xs font-bold px-3 py-1 rounded-full">
                    ★ Featured
                  </span>
                )}
              </div>

              {/* Chips */}
              <div className="flex flex-wrap gap-2 mb-5">
                {chip(JOB_TYPE_LABELS[job.jobType] || job.jobType, 'bg-blue-100 text-blue-800')}
                {chip(EXP_LABELS[job.experienceLevel] || job.experienceLevel, 'bg-purple-100 text-purple-800')}
                {job.categoryName && chip(job.categoryName, 'bg-primary-100 text-primary-800')}
                {job.workFromHome && chip('🏠 Work From Home', 'bg-teal-100 text-teal-800')}
              </div>

              {/* Key details grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {(job.locationCity || job.locationState) && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Location</div>
                    <div className="text-sm font-semibold text-gray-800">
                      {[job.locationCity, job.locationState].filter(Boolean).join(', ')}
                    </div>
                  </div>
                )}
                {salary && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Salary</div>
                    <div className="text-sm font-semibold text-emerald-700">{salary}</div>
                  </div>
                )}
                {job.vacancies && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Vacancies</div>
                    <div className="text-sm font-semibold text-gray-800">{job.vacancies}</div>
                  </div>
                )}
                {job.applicationDeadline && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Last Date</div>
                    <div className={`text-sm font-semibold ${isExpired ? 'text-red-600' : 'text-gray-800'}`}>
                      {new Date(job.applicationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                      {isExpired && ' (Closed)'}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              {job.description && (
                <Section title="Job Description">
                  <Prose text={job.description} />
                </Section>
              )}
              {job.responsibilities && (
                <Section title="Responsibilities">
                  <Prose text={job.responsibilities} />
                </Section>
              )}
              {job.qualification && (
                <Section title="Eligibility / Qualification">
                  <Prose text={job.qualification} />
                </Section>
              )}
              {job.skillsRequired && (
                <Section title="Skills Required">
                  <div className="flex flex-wrap gap-2">
                    {job.skillsRequired.split(/[,\n]/).map(s => s.trim()).filter(Boolean).map((s, i) => (
                      <span key={i} className="bg-primary-50 text-primary-800 text-xs font-medium px-3 py-1.5 rounded-full border border-primary-100">
                        {s}
                      </span>
                    ))}
                  </div>
                </Section>
              )}
              {job.benefits && (
                <Section title="Benefits & Perks">
                  <Prose text={job.benefits} />
                </Section>
              )}
            </div>
          </div>

          {/* ── Sidebar ───────────────────────────────────── */}
          <aside className="space-y-5">
            {/* Apply card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 sticky top-24">
              {isExpired ? (
                <div className="text-center">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">Applications Closed</p>
                  <p className="text-xs text-gray-500 mb-4">This job is no longer accepting applications.</p>
                  <Link to="/careers"
                    className="block text-center bg-primary-700 hover:bg-primary-800 text-white
                               text-sm font-semibold px-5 py-3 rounded-xl transition-colors">
                    Browse Other Jobs
                  </Link>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-5 h-5 text-primary-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z"/>
                    </svg>
                  </div>
                  <p className="text-xs text-gray-500 mb-4">
                    No login required. Apply with your name, contact and resume.
                  </p>
                  <Link to={`/careers/${job.id}/apply`}
                    className="block text-center bg-primary-700 hover:bg-primary-800 text-white
                               text-sm font-bold px-5 py-3.5 rounded-xl transition-colors shadow-md
                               shadow-primary-200">
                    Apply Now →
                  </Link>
                  {job.applicationDeadline && !isExpired && (
                    <p className="text-xs text-gray-500 mt-3">
                      Apply by {new Date(job.applicationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Share */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Share This Job</h3>
              <div className="flex gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Job Opportunity: ${job.title} at ${job.companyName}\n${window.location.href}`)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600
                             text-white text-xs font-semibold px-3 py-2.5 rounded-xl transition-colors">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 22C6.486 22 2 17.514 2 12S6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/>
                  </svg>
                  WhatsApp
                </a>
                <button
                  onClick={() => { navigator.clipboard?.writeText(window.location.href); }}
                  className="flex-1 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200
                             text-gray-700 text-xs font-semibold px-3 py-2.5 rounded-xl transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"/>
                  </svg>
                  Copy Link
                </button>
              </div>
            </div>

            {/* Back link */}
            <Link to="/careers"
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-primary-700 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"/>
              </svg>
              Back to all jobs
            </Link>
          </aside>

        </div>
      </div>
    </div>
  );
}
