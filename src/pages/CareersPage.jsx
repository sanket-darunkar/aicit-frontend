import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  getFeaturedJobs, getJobCategories,
  getCareerStats, searchPublicJobs,
} from '../services/careerService.js';

// ── Helpers ───────────────────────────────────────────────────
const JOB_TYPE_LABELS = {
  FULL_TIME: 'Full-Time', PART_TIME: 'Part-Time', INTERNSHIP: 'Internship',
  FREELANCE: 'Freelance', CONTRACT: 'Contract', WORK_FROM_HOME: 'Work From Home',
};
const EXP_LABELS = {
  FRESHER: 'Fresher', ZERO_TO_ONE: '0–1 Year',
  ONE_TO_THREE: '1–3 Years', THREE_TO_FIVE: '3–5 Years', FIVE_PLUS: '5+ Years',
};
const JOB_TYPE_BADGE = {
  FULL_TIME:       'bg-blue-50 text-blue-700 ring-1 ring-blue-100',
  PART_TIME:       'bg-purple-50 text-purple-700 ring-1 ring-purple-100',
  INTERNSHIP:      'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
  WORK_FROM_HOME:  'bg-teal-50 text-teal-700 ring-1 ring-teal-100',
  FREELANCE:       'bg-orange-50 text-orange-700 ring-1 ring-orange-100',
  CONTRACT:        'bg-gray-100 text-gray-600',
};

// Category icons for the category chips
const CATEGORY_ICONS = {
  'computer-operator':    '🖥️',
  'data-entry':           '⌨️',
  'accounts-finance':     '📊',
  'back-office':          '🗂️',
  'graphic-design':       '🎨',
  'it-support':           '🔧',
  'software-development': '💻',
  'digital-marketing':    '📱',
  'telecalling':          '📞',
  'other':                '🔵',
};

function formatSalary(job) {
  if (job.salaryDisplay) return job.salaryDisplay;
  if (job.salaryMin && job.salaryMax) {
    const lo = Math.round(job.salaryMin / 1000);
    const hi = Math.round(job.salaryMax / 1000);
    return `₹${lo}K – ₹${hi}K / mo`;
  }
  if (job.salaryMin) return `From ₹${Math.round(job.salaryMin / 1000)}K / mo`;
  return null;
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 7)  return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

function deadlineInfo(deadline) {
  if (!deadline) return null;
  const days = Math.ceil((new Date(deadline) - Date.now()) / 86400000);
  if (days < 0) return { text: 'Deadline passed', urgent: true };
  if (days === 0) return { text: 'Closing today!', urgent: true };
  if (days <= 3) return { text: `${days}d left`, urgent: true };
  return { text: `Apply by ${new Date(deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`, urgent: false };
}

// ── Job Card ──────────────────────────────────────────────────
function JobCard({ job, featured = false }) {
  const salary   = formatSalary(job);
  const isClosed = job.deadlineExpired || !job.acceptingApplications;
  const dl       = deadlineInfo(job.applicationDeadline);
  const loc      = [job.locationCity, job.locationState].filter(Boolean).join(', ');

  return (
    <article className={`bg-white rounded-2xl border flex flex-col overflow-hidden transition-all duration-200
      ${isClosed
        ? 'border-gray-200 opacity-70'
        : featured
          ? 'border-gold-200 shadow-md hover:shadow-lg hover:border-gold-300'
          : 'border-gray-200 hover:shadow-md hover:border-primary-200'}`}>

      {featured && !isClosed && (
        <div className="bg-amber-50 border-b border-amber-100 px-4 py-2 flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
          </svg>
          <span className="text-xs font-semibold text-amber-700">Featured Opportunity</span>
        </div>
      )}

      <div className="p-5 flex flex-col flex-1">
        {/* Company + type badge */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <Link to={`/careers/${job.id}`}
              className="block text-base font-semibold text-gray-900 hover:text-primary-700 transition-colors leading-snug mb-1">
              {job.title}
            </Link>
            <div className="flex items-center gap-1.5 text-sm text-gray-500">
              <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21"/>
              </svg>
              <span className="font-medium text-gray-700">{job.companyName}</span>
            </div>
          </div>
          <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg ${JOB_TYPE_BADGE[job.jobType] || 'bg-gray-100 text-gray-600'}`}>
            {JOB_TYPE_LABELS[job.jobType] || job.jobType}
          </span>
        </div>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {loc && (
            <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-full">
              <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/>
              </svg>
              {loc}
            </span>
          )}
          {job.workFromHome && (
            <span className="inline-flex items-center gap-1 text-xs text-teal-700 bg-teal-50 border border-teal-100 px-2.5 py-1 rounded-full">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"/>
              </svg>
              Remote
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-full">
            {EXP_LABELS[job.experienceLevel] || job.experienceLevel}
          </span>
          {job.categoryName && (
            <span className="inline-flex items-center gap-1 text-xs text-primary-700 bg-primary-50 border border-primary-100 px-2.5 py-1 rounded-full">
              {job.categoryName}
            </span>
          )}
        </div>

        {/* Qualification */}
        {job.qualification && (
          <p className="text-xs text-gray-500 mb-2 leading-relaxed">
            <span className="font-semibold text-gray-600">Eligibility:</span> {job.qualification}
          </p>
        )}

        {/* Skills */}
        {job.skillsRequired && (
          <p className="text-xs text-gray-500 mb-3 line-clamp-1">
            <span className="font-semibold text-gray-600">Skills:</span> {job.skillsRequired}
          </p>
        )}

        <div className="flex-1" />

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100">
          <div className="flex flex-col gap-0.5">
            {salary && (
              <span className="text-sm font-bold text-emerald-700">{salary}</span>
            )}
            <div className="flex items-center gap-2 flex-wrap">
              {dl && (
                <span className={`text-xs font-medium ${dl.urgent ? 'text-red-600' : 'text-gray-400'}`}>
                  {dl.text}
                </span>
              )}
              {!isClosed && !dl && (
                <span className="text-xs text-gray-400">{timeAgo(job.publishedAt || job.createdAt)}</span>
              )}
              {isClosed && (
                <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Closed</span>
              )}
            </div>
          </div>
          {!isClosed ? (
            <Link to={`/careers/${job.id}/apply`}
              className="shrink-0 bg-primary-700 hover:bg-primary-800 text-white text-xs font-semibold
                         px-4 py-2 rounded-xl transition-colors shadow-sm flex items-center gap-1.5">
              Apply Now
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/>
              </svg>
            </Link>
          ) : (
            <Link to={`/careers/${job.id}`}
              className="text-xs font-medium text-gray-500 hover:text-primary-700 transition-colors">
              View Details →
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

// ── Skeleton ──────────────────────────────────────────────────
function JobSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="space-y-2 flex-1 mr-3">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
        </div>
        <div className="h-6 w-20 bg-gray-100 rounded-lg flex-shrink-0" />
      </div>
      <div className="flex gap-2 mb-3">
        <div className="h-5 w-24 bg-gray-100 rounded-full" />
        <div className="h-5 w-20 bg-gray-100 rounded-full" />
      </div>
      <div className="h-3 bg-gray-100 rounded w-full mb-2" />
      <div className="h-3 bg-gray-100 rounded w-5/6 mb-5" />
      <div className="flex justify-between pt-3 border-t border-gray-100">
        <div className="h-4 w-28 bg-gray-100 rounded" />
        <div className="h-8 w-24 bg-gray-200 rounded-xl" />
      </div>
    </div>
  );
}

// ── Stats Hero ─────────────────────────────────────────────────
function HeroStat({ value, label }) {
  return (
    <div className="text-center">
      <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">{value}</div>
      <div className="text-xs sm:text-sm text-blue-200 mt-0.5">{label}</div>
    </div>
  );
}

// ── Filter Bar ────────────────────────────────────────────────
const JOB_TYPES_OPTIONS = [
  { v: '', l: 'All Types' }, { v: 'FULL_TIME', l: 'Full-Time' },
  { v: 'PART_TIME', l: 'Part-Time' }, { v: 'INTERNSHIP', l: 'Internship' },
  { v: 'WORK_FROM_HOME', l: 'Work From Home' }, { v: 'FREELANCE', l: 'Freelance' },
  { v: 'CONTRACT', l: 'Contract' },
];
const EXP_LEVELS_OPTIONS = [
  { v: '', l: 'Any Experience' }, { v: 'FRESHER', l: 'Fresher' },
  { v: 'ZERO_TO_ONE', l: '0–1 Year' }, { v: 'ONE_TO_THREE', l: '1–3 Years' },
  { v: 'THREE_TO_FIVE', l: '3–5 Years' }, { v: 'FIVE_PLUS', l: '5+ Years' },
];

const selectClass = `w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-white text-gray-700
  focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-colors`;
const inputClass = `w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-white text-gray-700
  focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-colors placeholder:text-gray-400`;

function FilterPanel({ filters, categories, onChange, onReset }) {
  const hasFilters = Object.values(filters).some(v => v !== '' && v !== false);
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/>
          </svg>
          <span className="text-sm font-semibold text-gray-800">Filters</span>
        </div>
        {hasFilters && (
          <button onClick={onReset}
            className="text-xs text-primary-600 hover:text-primary-800 font-semibold transition-colors">
            Clear all
          </button>
        )}
      </div>

      <div className="p-5 space-y-4">
        {/* Search */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Search</label>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z"/>
            </svg>
            <input type="text" placeholder="Job title, company or skills…"
              value={filters.search} onChange={e => onChange('search', e.target.value)}
              className={`${inputClass} pl-9`} />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Category</label>
          <select value={filters.categoryId} onChange={e => onChange('categoryId', e.target.value)} className={selectClass}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {/* Job Type */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Job Type</label>
          <select value={filters.jobType} onChange={e => onChange('jobType', e.target.value)} className={selectClass}>
            {JOB_TYPES_OPTIONS.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </div>

        {/* Experience */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Experience</label>
          <select value={filters.expLevel} onChange={e => onChange('expLevel', e.target.value)} className={selectClass}>
            {EXP_LEVELS_OPTIONS.map(e => <option key={e.v} value={e.v}>{e.l}</option>)}
          </select>
        </div>

        {/* Location */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Location</label>
          <div className="space-y-2">
            <input type="text" placeholder="State (e.g. Maharashtra)"
              value={filters.state} onChange={e => onChange('state', e.target.value)}
              className={inputClass} />
            <input type="text" placeholder="City (e.g. Pune)"
              value={filters.city} onChange={e => onChange('city', e.target.value)}
              className={inputClass} />
          </div>
        </div>

        {/* WFH */}
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input type="checkbox" checked={filters.wfh === 'true'}
            onChange={e => onChange('wfh', e.target.checked ? 'true' : '')}
            className="w-4 h-4 rounded text-primary-600 border-gray-300 focus:ring-primary-500 cursor-pointer" />
          <span className="text-sm text-gray-700">Remote / Work From Home only</span>
        </label>
      </div>

      {/* Category quick-links */}
      {categories.length > 0 && (
        <div className="border-t border-gray-100 px-5 py-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">Browse by Category</p>
          <div className="space-y-0.5">
            <button onClick={() => onChange('categoryId', '')}
              className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors
                ${filters.categoryId === '' ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}>
              All Categories
            </button>
            {categories.map(c => (
              <button key={c.id} onClick={() => onChange('categoryId', String(c.id))}
                className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors flex items-center gap-2
                  ${filters.categoryId === String(c.id) ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}>
                <span>{CATEGORY_ICONS[c.slug] || '🔵'}</span>
                <span>{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Institute Partnership Section ─────────────────────────────
function InstitutePartnerSection() {
  const benefits = [
    {
      icon: (
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0"/>
        </svg>
      ),
      title: 'Real career opportunities for your students',
      desc:  'Give students access to genuine job listings right after completing their courses — turning your institute into a career gateway.',
    },
    {
      icon: (
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"/>
        </svg>
      ),
      title: 'Institute-level performance tracking',
      desc:  'Monitor how many of your students applied, got shortlisted and selected — all visible in your institute dashboard.',
    },
    {
      icon: (
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"/>
        </svg>
      ),
      title: 'Stronger institute credibility',
      desc:  'Genuine placement support differentiates your institute when students choose where to study.',
    },
    {
      icon: (
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"/>
        </svg>
      ),
      title: 'Share job links directly with students',
      desc:  'Copy a job listing URL and share it via WhatsApp, email or SMS — one click to get students applying.',
    },
    {
      icon: (
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/>
        </svg>
      ),
      title: 'Increase student engagement',
      desc:  'Students actively looking at career opportunities stay motivated throughout their training.',
    },
    {
      icon: (
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"/>
        </svg>
      ),
      title: 'Support beyond certification',
      desc:  'Position your institute as a career partner — not just a certificate provider — building lasting student trust.',
    },
  ];

  return (
    <section className="bg-primary-950 py-20 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <span className="inline-block bg-gold-500/20 border border-gold-400/30 text-gold-300
                           text-xs font-bold tracking-widest uppercase px-4 py-1.5 rounded-full mb-5">
            For Institute Partners
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4 leading-tight">
            Empower Your Students
            <br className="hidden sm:block" />
            <span className="text-gold-400"> Beyond Certification.</span>
          </h2>
          <p className="text-blue-200 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            AICIT partner institutes don't just train students — they launch careers.
            Join the network and give your students a genuine competitive edge.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
          {benefits.map((b, i) => (
            <div key={i}
              className="bg-white/5 border border-white/10 rounded-2xl p-6
                         hover:bg-white/8 hover:border-white/20 transition-all duration-200">
              <div className="w-9 h-9 bg-primary-800 rounded-xl flex items-center justify-center mb-4">
                {b.icon}
              </div>
              <h3 className="text-white font-semibold text-sm mb-2">{b.title}</h3>
              <p className="text-blue-300/80 text-xs leading-relaxed">{b.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 sm:p-10 text-center">
          <h3 className="text-xl sm:text-2xl font-bold text-white mb-3">
            Ready to offer career support to your students?
          </h3>
          <p className="text-blue-200 text-sm mb-8 max-w-lg mx-auto">
            Becoming an AICIT partner institute is free. Apply today and get
            access to the student career portal, placement tracking and more.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register-institute"
              className="inline-flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400
                         text-white font-bold px-8 py-3.5 rounded-xl transition-colors shadow-lg text-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
              </svg>
              Become an AICIT Partner Institute
            </Link>
            <Link to="/contact"
              className="inline-flex items-center justify-center gap-2 border border-white/25
                         text-white/90 font-semibold px-8 py-3.5 rounded-xl hover:bg-white/8
                         hover:border-white/40 transition-all text-sm">
              Contact the Partnership Team
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/>
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Popular Categories Section ─────────────────────────────────
function PopularCategories({ categories, onSelect, activeId }) {
  if (!categories.length) return null;
  return (
    <section className="bg-surface-50 border-b border-gray-200 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 overflow-x-auto pb-1 scrollbar-thin" style={{ scrollbarWidth: 'none' }}>
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide whitespace-nowrap">
            Browse by:
          </span>
          <button onClick={() => onSelect('')}
            className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full border whitespace-nowrap transition-all
              ${!activeId ? 'bg-primary-700 text-white border-primary-700 shadow-sm' : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300 hover:text-primary-700'}`}>
            All Jobs
          </button>
          {categories.map(c => (
            <button key={c.id} onClick={() => onSelect(String(c.id))}
              className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full border whitespace-nowrap transition-all
                ${activeId === String(c.id) ? 'bg-primary-700 text-white border-primary-700 shadow-sm' : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300 hover:text-primary-700'}`}>
              <span className="text-sm leading-none">{CATEGORY_ICONS[c.slug] || '🔵'}</span>
              {c.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Empty State ────────────────────────────────────────────────
function EmptyJobsState({ hasFilters, onReset }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z"/>
        </svg>
      </div>
      <h3 className="text-base font-semibold text-gray-800 mb-2">
        {hasFilters ? 'No matching jobs found' : 'No job listings available right now'}
      </h3>
      <p className="text-sm text-gray-500 mb-6 max-w-xs mx-auto">
        {hasFilters
          ? 'Try broadening your search or clearing some filters.'
          : 'New opportunities are added regularly. Check back soon or sign up for notifications.'}
      </p>
      {hasFilters && (
        <button onClick={onReset}
          className="bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold
                     px-5 py-2.5 rounded-xl transition-colors">
          Clear Filters
        </button>
      )}
    </div>
  );
}

// ── Error State ────────────────────────────────────────────────
function ErrorState({ message, onRetry }) {
  return (
    <div className="bg-white rounded-2xl border border-red-200 p-10 text-center">
      <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
        </svg>
      </div>
      <h3 className="text-base font-semibold text-gray-800 mb-2">Could not load job listings</h3>
      <p className="text-sm text-gray-500 mb-5">{message}</p>
      <button onClick={onRetry}
        className="bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold
                   px-5 py-2.5 rounded-xl transition-colors">
        Try Again
      </button>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
const EMPTY_FILTERS = {
  search: '', jobType: '', categoryId: '', state: '', city: '',
  wfh: '', expLevel: '', qualification: '', skills: '',
};

export default function CareersPage() {
  const [jobs,       setJobs]       = useState([]);
  const [featured,   setFeatured]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats,      setStats]      = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [page,       setPage]       = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [total,      setTotal]      = useState(0);
  const [filters,    setFilters]    = useState({ ...EMPTY_FILTERS });

  // Load categories and stats once
  useEffect(() => {
    getJobCategories().then(r => setCategories(r.data?.data || [])).catch(() => {});
    getCareerStats().then(r => setStats(r.data?.data || null)).catch(() => {});
    getFeaturedJobs().then(r => setFeatured(r.data?.data || [])).catch(() => {});
  }, []);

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
      .catch(err => setError(err?.message || 'Could not connect to the server. Please check your internet connection and try again.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => doSearch(filters, 0), 400);
    setPage(0);
    return () => clearTimeout(searchTimer.current);
  }, [filters, doSearch]);

  useEffect(() => {
    if (page > 0) doSearch(filters, page);
  }, [page]); // eslint-disable-line

  const handleFilterChange = (key, val) => setFilters(prev => ({ ...prev, [key]: val }));
  const resetFilters = () => setFilters({ ...EMPTY_FILTERS });

  const hasActiveSearch = Object.values(filters).some(v => v !== '' && v !== false);

  return (
    <div className="min-h-screen bg-surface-50">

      {/* ── Hero ────────────────────────────────────────── */}
      <section className="bg-primary-950 pt-14 pb-16 px-4 relative overflow-hidden">
        {/* Subtle background pattern */}
        <div className="absolute inset-0 bg-dot-pattern bg-dot-md opacity-[0.04]" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-primary-950/80" aria-hidden="true" />

        <div className="relative max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 bg-gold-500/15 border border-gold-400/25
                           text-gold-300 text-xs font-bold tracking-widest uppercase px-4 py-1.5
                           rounded-full mb-6">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd"/>
              <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z"/>
            </svg>
            AICIT Career Connect
          </span>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-white mb-5 leading-tight text-balance">
            Your Skills.{' '}
            <span className="text-gold-400">Your Future.</span>
            <br />
            Your Opportunity.
          </h1>
          <p className="text-blue-200 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed mb-10">
            Real job opportunities for AICIT-trained professionals across India.
            Browse, filter and apply directly — no login required.
          </p>

          {/* Stats */}
          {stats && (
            <div className="inline-flex items-center divide-x divide-white/15 bg-white/8 border border-white/12 rounded-2xl overflow-hidden">
              {[
                { value: stats.activeJobs ?? 0, label: 'Active Listings' },
                { value: stats.totalApplications ?? 0, label: 'Applications Received' },
                { value: stats.studentsSelected ?? 0, label: 'Students Placed' },
              ].map((s, i) => (
                <div key={i} className="px-6 py-4">
                  <HeroStat value={s.value} label={s.label} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Category bar ────────────────────────────────── */}
      <PopularCategories
        categories={categories}
        onSelect={id => handleFilterChange('categoryId', id)}
        activeId={filters.categoryId}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* ── Featured jobs ────────────────────────────── */}
        {!hasActiveSearch && featured.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-1 h-6 bg-gold-500 rounded-full" />
              <h2 className="text-lg font-bold text-gray-900">Featured Opportunities</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featured.slice(0, 3).map(job => (
                <JobCard key={job.id} job={job} featured />
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col lg:flex-row gap-7">

          {/* ── Sidebar ──────────────────────────────── */}
          <aside className="lg:w-64 xl:w-72 shrink-0">
            <div className="sticky top-6 space-y-5">
              <FilterPanel
                filters={filters}
                categories={categories}
                onChange={handleFilterChange}
                onReset={resetFilters}
              />

              {/* Partner CTA */}
              <div className="bg-gradient-to-br from-primary-900 to-primary-800 rounded-2xl p-5 text-white">
                <div className="w-8 h-8 bg-gold-500/20 rounded-xl flex items-center justify-center mb-3">
                  <svg className="w-4 h-4 text-gold-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21"/>
                  </svg>
                </div>
                <h3 className="text-sm font-bold text-white mb-1.5">Own a Computer Institute?</h3>
                <p className="text-xs text-blue-200 mb-4 leading-relaxed">
                  Share jobs with your students and track their career progress from your dashboard.
                </p>
                <Link to="/register-institute"
                  className="block text-center bg-gold-500 hover:bg-gold-400 text-white text-xs
                             font-bold px-4 py-2.5 rounded-xl transition-colors">
                  Become a Partner →
                </Link>
              </div>

              {/* Track application */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-800 mb-2">Track Your Application</h3>
                <p className="text-xs text-gray-500 mb-3 leading-relaxed">
                  Already applied? Check your application status anytime.
                </p>
                <Link to="/careers/track"
                  className="block text-center border border-primary-200 text-primary-700 text-xs
                             font-semibold px-4 py-2.5 rounded-xl hover:bg-primary-50 transition-colors">
                  Track Status →
                </Link>
              </div>
            </div>
          </aside>

          {/* ── Job results ────────────────────────────── */}
          <div className="flex-1 min-w-0">
            {/* Result header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {hasActiveSearch ? 'Search Results' : 'All Available Jobs'}
                </h2>
                {!loading && !error && (
                  <p className="text-sm text-gray-500 mt-0.5">
                    {total > 0 ? `${total} job${total === 1 ? '' : 's'} found` : 'No jobs found'}
                  </p>
                )}
              </div>
            </div>

            {/* Error */}
            {error && !loading && (
              <ErrorState message={error} onRetry={() => doSearch(filters, page)} />
            )}

            {/* Loading */}
            {loading && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {Array.from({ length: 6 }).map((_, i) => <JobSkeleton key={i} />)}
              </div>
            )}

            {/* Jobs grid */}
            {!loading && !error && jobs.length > 0 && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
                  {jobs.map(job => <JobCard key={job.id} job={job} />)}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
                    <button
                      onClick={() => setPage(p => Math.max(0, p - 1))}
                      disabled={page === 0}
                      className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 bg-white
                                 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors">
                      ← Previous
                    </button>
                    <span className="px-4 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-xl">
                      {page + 1} of {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={page >= totalPages - 1}
                      className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 bg-white
                                 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors">
                      Next →
                    </button>
                  </nav>
                )}
              </>
            )}

            {/* Empty */}
            {!loading && !error && jobs.length === 0 && (
              <EmptyJobsState hasFilters={hasActiveSearch} onReset={resetFilters} />
            )}
          </div>
        </div>
      </div>

      {/* ── Institute Partnership ────────────────────────── */}
      <InstitutePartnerSection />

      {/* ── How It Works ────────────────────────────────── */}
      <section className="bg-white py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="eyebrow mb-5">For Students</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-3">
            Apply in 3 Simple Steps
          </h2>
          <p className="text-gray-500 text-base mb-12 max-w-xl mx-auto">
            No account, no login. Just your details, your resume, and your ambition.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {[
              {
                step: '01',
                title: 'Find a Job',
                desc: 'Browse listings filtered by your skills, qualification, location and job type.',
                icon: (
                  <svg className="w-5 h-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z"/>
                  </svg>
                ),
              },
              {
                step: '02',
                title: 'Apply Directly',
                desc: 'Fill out the form, upload your resume and submit your application in minutes.',
                icon: (
                  <svg className="w-5 h-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75"/>
                  </svg>
                ),
              },
              {
                step: '03',
                title: 'Track Your Status',
                desc: 'Get a confirmation email with your reference number and track progress anytime.',
                icon: (
                  <svg className="w-5 h-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                  </svg>
                ),
              },
            ].map(s => (
              <div key={s.step} className="bg-surface-50 rounded-2xl p-6 border border-gray-100 text-left">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center">
                    {s.icon}
                  </div>
                  <span className="text-xs font-bold text-primary-400 uppercase tracking-widest">
                    Step {s.step}
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <Link to="/careers/track"
              className="inline-flex items-center gap-2 text-primary-700 hover:text-primary-900 font-semibold text-sm transition-colors">
              Already applied? Track your application status
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/>
              </svg>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
