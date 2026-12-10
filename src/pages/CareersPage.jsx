import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  getFeaturedJobs, getLatestJobs, getJobCategories,
  getCareerStats, searchPublicJobs,
} from '../services/careerService.js';
import { SITE } from '../config/siteConfig.js';

// ── Helpers ───────────────────────────────────────────────────
const JOB_TYPE_LABELS = {
  FULL_TIME: 'Full-Time', PART_TIME: 'Part-Time', INTERNSHIP: 'Internship',
  FREELANCE: 'Freelance', CONTRACT: 'Contract', WORK_FROM_HOME: 'Work From Home',
};
const EXP_LABELS = {
  FRESHER: 'Fresher', ZERO_TO_ONE: '0–1 Year',
  ONE_TO_THREE: '1–3 Years', THREE_TO_FIVE: '3–5 Years', FIVE_PLUS: '5+ Years',
};
const STATUS_COLORS = {
  PUBLISHED: 'bg-emerald-100 text-emerald-800',
  CLOSED:    'bg-red-100 text-red-700',
};

function typeBadgeClass(type) {
  const map = {
    FULL_TIME: 'bg-blue-100 text-blue-800',
    PART_TIME: 'bg-purple-100 text-purple-800',
    INTERNSHIP: 'bg-amber-100 text-amber-800',
    WORK_FROM_HOME: 'bg-teal-100 text-teal-800',
    FREELANCE: 'bg-orange-100 text-orange-800',
    CONTRACT: 'bg-gray-100 text-gray-700',
  };
  return map[type] || 'bg-gray-100 text-gray-700';
}

function formatSalary(job) {
  if (job.salaryDisplay) return job.salaryDisplay;
  if (job.salaryMin && job.salaryMax)
    return `₹${(job.salaryMin/1000).toFixed(0)}K – ₹${(job.salaryMax/1000).toFixed(0)}K / month`;
  if (job.salaryMin) return `From ₹${(job.salaryMin/1000).toFixed(0)}K / month`;
  return null;
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7)  return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

function deadlineBadge(deadline) {
  if (!deadline) return null;
  const days = Math.ceil((new Date(deadline) - Date.now()) / 86400000);
  if (days < 0) return <span className="text-xs text-red-600 font-medium">Deadline passed</span>;
  if (days === 0) return <span className="text-xs text-red-600 font-bold">Last day!</span>;
  if (days <= 3) return <span className="text-xs text-orange-600 font-medium">Closes in {days}d</span>;
  return <span className="text-xs text-gray-500">Apply by {new Date(deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>;
}

// ── Job Card ──────────────────────────────────────────────────
function JobCard({ job, onApply }) {
  const salary = formatSalary(job);
  const isExpired = job.deadlineExpired || !job.acceptingApplications;

  return (
    <article className={`group bg-white rounded-2xl border transition-all duration-200 flex flex-col
      ${isExpired ? 'border-gray-200 opacity-75' : 'border-gray-200 hover:border-primary-300 hover:shadow-lg hover:shadow-primary-100/40'}`}>

      {/* Featured ribbon */}
      {job.featured && !isExpired && (
        <div className="bg-gradient-to-r from-gold-500 to-amber-500 text-white text-[10px] font-bold
                        tracking-widest uppercase px-4 py-1 rounded-t-2xl text-center">
          ★ Featured Opportunity
        </div>
      )}

      <div className="p-5 flex flex-col flex-1">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <Link to={`/careers/${job.id}`}
              className="text-base font-semibold text-gray-900 hover:text-primary-700 transition-colors line-clamp-2 leading-snug">
              {job.title}
            </Link>
            <div className="text-sm text-gray-600 mt-0.5 font-medium">{job.companyName}</div>
          </div>
          <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg ${typeBadgeClass(job.jobType)}`}>
            {JOB_TYPE_LABELS[job.jobType] || job.jobType}
          </span>
        </div>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {(job.locationCity || job.locationState) && (
            <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/>
              </svg>
              {[job.locationCity, job.locationState].filter(Boolean).join(', ')}
            </span>
          )}
          {job.workFromHome && (
            <span className="inline-flex items-center gap-1 text-xs text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full font-medium">
              🏠 Work From Home
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
            {EXP_LABELS[job.experienceLevel] || job.experienceLevel}
          </span>
          {job.categoryName && (
            <span className="inline-flex items-center gap-1 text-xs text-primary-700 bg-primary-50 px-2.5 py-1 rounded-full">
              {job.categoryName}
            </span>
          )}
        </div>

        {/* Qualification */}
        {job.qualification && (
          <p className="text-xs text-gray-500 mb-2 line-clamp-1">
            <span className="font-medium">Eligibility:</span> {job.qualification}
          </p>
        )}

        {/* Skills */}
        {job.skillsRequired && (
          <p className="text-xs text-gray-500 mb-3 line-clamp-1">
            <span className="font-medium">Skills:</span> {job.skillsRequired}
          </p>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100">
          <div className="flex flex-col gap-0.5">
            {salary && (
              <span className="text-sm font-semibold text-emerald-700">{salary}</span>
            )}
            <div className="flex items-center gap-2">
              {deadlineBadge(job.applicationDeadline)}
              {!isExpired && (
                <span className="text-xs text-gray-400">{timeAgo(job.publishedAt || job.createdAt)}</span>
              )}
              {isExpired && (
                <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Closed</span>
              )}
            </div>
          </div>
          {!isExpired ? (
            <button
              onClick={() => onApply(job)}
              className="shrink-0 bg-primary-700 hover:bg-primary-800 text-white text-xs font-semibold
                         px-4 py-2 rounded-xl transition-colors duration-150 shadow-sm">
              Apply Now →
            </button>
          ) : (
            <Link to={`/careers/${job.id}`}
              className="shrink-0 text-xs font-medium text-gray-500 hover:text-primary-700 transition-colors">
              View Details
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

// ── Stat Card ─────────────────────────────────────────────────
function StatCard({ value, label, icon }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl px-6 py-5 text-center text-white">
      <div className="text-3xl font-extrabold mb-1">{value}</div>
      <div className="text-sm text-blue-200 font-medium">{label}</div>
    </div>
  );
}

// ── Institute Partnership Section ──────────────────────────────
function InstitutePartnershipSection() {
  const benefits = [
    { icon: '🎯', title: 'Career opportunities for your students', desc: 'Give your students access to real job opportunities right after completing their courses.' },
    { icon: '📊', title: 'Institute-level performance reports', desc: 'Track how many of your students applied, got shortlisted, and were selected — all in your dashboard.' },
    { icon: '📱', title: 'Shareable job opportunities', desc: 'Share job listings directly with students via WhatsApp or copy the link — one click.' },
    { icon: '🏆', title: 'Stronger institute credibility', desc: 'Genuine career support makes your institute stand out when students choose where to study.' },
    { icon: '🤝', title: 'Support beyond certification', desc: 'Position your institute as a career partner, not just a certificate provider.' },
    { icon: '📈', title: 'Improved student engagement', desc: 'Students actively engaged with career opportunities stay more motivated during their courses.' },
  ];

  return (
    <section className="bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800 py-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 bg-gold-500/20 border border-gold-400/30
                          text-gold-300 text-xs font-bold tracking-widest uppercase px-4 py-1.5
                          rounded-full mb-5">
            For Institute Owners
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4 leading-tight">
            Don't Just Train Students.
            <span className="block text-gold-400">Help Them Build Careers.</span>
          </h2>
          <p className="text-blue-200 text-lg max-w-2xl mx-auto leading-relaxed">
            Partner with AICIT and connect your students with career opportunities beyond the classroom.
          </p>
        </div>

        {/* Benefits grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
          {benefits.map((b, i) => (
            <div key={i}
              className="bg-white/8 border border-white/12 rounded-2xl p-6
                         hover:bg-white/12 hover:border-gold-400/30 transition-all duration-200">
              <div className="text-3xl mb-3">{b.icon}</div>
              <h3 className="text-white font-semibold text-sm mb-2">{b.title}</h3>
              <p className="text-blue-300 text-xs leading-relaxed">{b.desc}</p>
            </div>
          ))}
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/register-institute"
            className="inline-flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400
                       text-white font-bold px-8 py-4 rounded-2xl transition-all duration-150
                       shadow-xl shadow-gold-900/40 text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
            </svg>
            Become an AICIT Partner Institute
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center gap-2 border border-white/30
                       text-white font-semibold px-8 py-4 rounded-2xl hover:bg-white/10
                       transition-all duration-150 text-sm">
            Contact Our Partnership Team →
          </Link>
        </div>
      </div>
    </section>
  );
}

// ── Filter Bar ────────────────────────────────────────────────
function FilterBar({ filters, categories, onChange, onReset }) {
  const JOB_TYPES = [
    { v: '', l: 'All Types' }, { v: 'FULL_TIME', l: 'Full-Time' },
    { v: 'PART_TIME', l: 'Part-Time' }, { v: 'INTERNSHIP', l: 'Internship' },
    { v: 'WORK_FROM_HOME', l: 'Work From Home' }, { v: 'FREELANCE', l: 'Freelance' },
    { v: 'CONTRACT', l: 'Contract' },
  ];
  const EXP_LEVELS = [
    { v: '', l: 'Any Experience' }, { v: 'FRESHER', l: 'Fresher' },
    { v: 'ZERO_TO_ONE', l: '0–1 Year' }, { v: 'ONE_TO_THREE', l: '1–3 Years' },
    { v: 'THREE_TO_FIVE', l: '3–5 Years' }, { v: 'FIVE_PLUS', l: '5+ Years' },
  ];

  const hasFilters = Object.values(filters).some(v => v !== '' && v !== false);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-700">Filter Jobs</h3>
        {hasFilters && (
          <button onClick={onReset} className="text-xs text-primary-600 hover:underline font-medium">
            Clear filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {/* Search */}
        <div className="sm:col-span-2 lg:col-span-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z"/>
            </svg>
            <input
              type="text"
              placeholder="Search by job title, company or skills…"
              value={filters.search}
              onChange={e => onChange('search', e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl
                         focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
            />
          </div>
        </div>

        {/* Category */}
        <select value={filters.categoryId} onChange={e => onChange('categoryId', e.target.value)}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 bg-white">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        {/* Job type */}
        <select value={filters.jobType} onChange={e => onChange('jobType', e.target.value)}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 bg-white">
          {JOB_TYPES.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
        </select>

        {/* Experience */}
        <select value={filters.expLevel} onChange={e => onChange('expLevel', e.target.value)}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 bg-white">
          {EXP_LEVELS.map(e => <option key={e.v} value={e.v}>{e.l}</option>)}
        </select>

        {/* State */}
        <input type="text" placeholder="State (e.g. Maharashtra)"
          value={filters.state} onChange={e => onChange('state', e.target.value)}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500" />

        {/* City */}
        <input type="text" placeholder="City (e.g. Pune)"
          value={filters.city} onChange={e => onChange('city', e.target.value)}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500" />

        {/* Qualification */}
        <input type="text" placeholder="Qualification (e.g. Graduate)"
          value={filters.qualification} onChange={e => onChange('qualification', e.target.value)}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500" />

        {/* Skills */}
        <input type="text" placeholder="Skills (e.g. Tally, MS Office)"
          value={filters.skills} onChange={e => onChange('skills', e.target.value)}
          className="text-sm border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500" />

        {/* WFH toggle */}
        <label className="flex items-center gap-2.5 cursor-pointer px-3 py-2.5">
          <input type="checkbox" checked={filters.wfh === 'true'}
            onChange={e => onChange('wfh', e.target.checked ? 'true' : '')}
            className="w-4 h-4 rounded text-primary-600 border-gray-300 focus:ring-primary-500" />
          <span className="text-sm text-gray-700">Work From Home only</span>
        </label>
      </div>
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────
function JobSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
        </div>
        <div className="h-6 w-20 bg-gray-100 rounded-lg" />
      </div>
      <div className="flex gap-2 mb-3">
        <div className="h-5 w-24 bg-gray-100 rounded-full" />
        <div className="h-5 w-20 bg-gray-100 rounded-full" />
      </div>
      <div className="h-3 bg-gray-100 rounded w-full mb-2" />
      <div className="h-3 bg-gray-100 rounded w-5/6 mb-4" />
      <div className="flex justify-between pt-3 border-t border-gray-100">
        <div className="h-5 w-28 bg-gray-100 rounded" />
        <div className="h-8 w-24 bg-gray-200 rounded-xl" />
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
const EMPTY_FILTERS = {
  search: '', jobType: '', categoryId: '', state: '', city: '',
  wfh: '', expLevel: '', qualification: '', skills: '',
};

export default function CareersPage() {
  const navigate     = useNavigate();
  const [searchParams] = useSearchParams();

  const [jobs,       setJobs]       = useState([]);
  const [featured,   setFeatured]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats,      setStats]      = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [page,       setPage]       = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [total,      setTotal]      = useState(0);
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });

  // Load categories and stats once
  useEffect(() => {
    getJobCategories().then(r => setCategories(r.data?.data || [])).catch(() => {});
    getCareerStats().then(r => setStats(r.data?.data || null)).catch(() => {});
    getFeaturedJobs().then(r => setFeatured(r.data?.data || [])).catch(() => {});
  }, []);

  // Debounced job search
  const searchTimer = useRef(null);
  const doSearch = useCallback((f, pg) => {
    setLoading(true);
    setError('');
    searchPublicJobs({ ...f, page: pg, size: 12 })
      .then(r => {
        const d = r.data?.data;
        setJobs(d?.content || []);
        setTotalPages(d?.totalPages || 0);
        setTotal(d?.totalElements || 0);
      })
      .catch(() => setError('Failed to load jobs. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => doSearch(filters, 0), 400);
    setPage(0);
    return () => clearTimeout(searchTimer.current);
  }, [filters, doSearch]);

  // Page change doesn't debounce
  useEffect(() => {
    if (page > 0) doSearch(filters, page);
  }, [page]); // eslint-disable-line

  const handleFilterChange = (key, val) => {
    setFilters(prev => ({ ...prev, [key]: val }));
  };
  const resetFilters = () => setFilters({ ...EMPTY_FILTERS });

  const handleApply = (job) => navigate(`/careers/${job.id}/apply`);

  const hasActiveSearch = Object.values(filters).some(v => v !== '' && v !== false);

  return (
    <div className="min-h-screen bg-surface-50">

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800 pt-16 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-gold-500/20 border border-gold-400/30
                          text-gold-300 text-xs font-bold tracking-widest uppercase px-4 py-1.5
                          rounded-full mb-6">
            AICIT Career Connect
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-5 leading-tight">
            Learn. Get Certified.
            <span className="block text-gold-400">Build Your Career.</span>
          </h1>
          <p className="text-blue-200 text-lg max-w-2xl mx-auto leading-relaxed mb-8">
            Real job opportunities for AICIT-trained computer professionals.
            Browse, filter and apply directly — no login required.
          </p>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto sm:max-w-none sm:grid-cols-3 sm:gap-6">
              <StatCard value={stats.activeJobs ?? 0} label="Active Jobs" icon="💼" />
              <StatCard value={stats.totalApplications ?? 0} label="Applications" icon="📋" />
              <StatCard value={stats.studentsSelected ?? 0} label="Students Selected" icon="🎉" />
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* ── Featured jobs (only when no active search) ──── */}
        {!hasActiveSearch && featured.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1 h-6 bg-gold-500 rounded-full" />
              <h2 className="text-xl font-bold text-gray-900">Featured Opportunities</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featured.slice(0, 3).map(job => (
                <JobCard key={job.id} job={job} onApply={handleApply} />
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar filters ─────────────────────────── */}
          <aside className="lg:w-72 shrink-0">
            <div className="sticky top-24">
              <FilterBar
                filters={filters}
                categories={categories}
                onChange={handleFilterChange}
                onReset={resetFilters}
              />

              {/* Category quick-links */}
              {categories.length > 0 && (
                <div className="mt-5 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Browse by Category</h3>
                  <ul className="space-y-1">
                    {categories.map(c => (
                      <li key={c.id}>
                        <button
                          onClick={() => handleFilterChange('categoryId', String(c.id))}
                          className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors
                            ${filters.categoryId === String(c.id)
                              ? 'bg-primary-50 text-primary-700 font-semibold'
                              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                          {c.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Partner CTA card */}
              <div className="mt-5 bg-gradient-to-br from-primary-900 to-primary-800 rounded-2xl p-5 text-white">
                <h3 className="text-sm font-bold mb-2">Own a Computer Institute?</h3>
                <p className="text-xs text-blue-200 mb-4 leading-relaxed">
                  Share these jobs with your students and track their career progress.
                </p>
                <Link to="/register-institute"
                  className="block text-center bg-gold-500 hover:bg-gold-400 text-white text-xs
                             font-bold px-4 py-2.5 rounded-xl transition-colors">
                  Become a Partner →
                </Link>
              </div>
            </div>
          </aside>

          {/* ── Job results ──────────────────────────────── */}
          <div className="flex-1 min-w-0">
            {/* Result header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {hasActiveSearch ? 'Search Results' : 'All Available Jobs'}
                </h2>
                {!loading && (
                  <p className="text-sm text-gray-500 mt-0.5">
                    {total > 0 ? `${total} job${total === 1 ? '' : 's'} found` : 'No jobs found'}
                  </p>
                )}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 mb-6 text-sm">
                {error}
              </div>
            )}

            {/* Loading skeletons */}
            {loading && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {Array.from({ length: 6 }).map((_, i) => <JobSkeleton key={i} />)}
              </div>
            )}

            {/* Jobs grid */}
            {!loading && jobs.length > 0 && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
                  {jobs.map(job => (
                    <JobCard key={job.id} job={job} onApply={handleApply} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center gap-2">
                    <button
                      onClick={() => setPage(p => Math.max(0, p - 1))}
                      disabled={page === 0}
                      className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-200
                                 disabled:opacity-40 hover:bg-gray-50 transition-colors">
                      ← Previous
                    </button>
                    <span className="px-4 py-2 text-sm text-gray-600">
                      Page {page + 1} of {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={page >= totalPages - 1}
                      className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-200
                                 disabled:opacity-40 hover:bg-gray-50 transition-colors">
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Empty state */}
            {!loading && jobs.length === 0 && !error && (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No jobs found</h3>
                <p className="text-gray-500 text-sm mb-6">
                  {hasActiveSearch
                    ? 'Try adjusting your filters or search term.'
                    : 'No job listings are available right now. Check back soon.'}
                </p>
                {hasActiveSearch && (
                  <button onClick={resetFilters}
                    className="bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold
                               px-6 py-2.5 rounded-xl transition-colors">
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Institute Partnership Section ───────────────────── */}
      <InstitutePartnershipSection />

      {/* ── For Students Section ────────────────────────────── */}
      <section className="bg-white py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-4">
            For AICIT Students
          </h2>
          <p className="text-gray-600 text-base mb-10 max-w-xl mx-auto">
            Completed your AICIT course? Browse jobs suited to your skills and apply directly.
            No login, no registration — just your details and your resume.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {[
              { step: '1', title: 'Find a Job', desc: 'Browse listings filtered by your skills, location and job type.' },
              { step: '2', title: 'Apply Directly', desc: 'Fill out the form, upload your resume and submit. No account needed.' },
              { step: '3', title: 'Track Your Status', desc: 'Get email updates and check status anytime with your reference number.' },
            ].map(s => (
              <div key={s.step} className="bg-surface-50 rounded-2xl p-6 border border-gray-100">
                <div className="w-8 h-8 bg-primary-700 text-white text-sm font-extrabold rounded-full
                                flex items-center justify-center mb-4">
                  {s.step}
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
