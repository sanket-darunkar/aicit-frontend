import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { trackApplication } from '../services/careerService.js';

const STATUS_CONFIG = {
  APPLIED:             { label: 'Applied',              color: 'bg-blue-100 text-blue-800',     icon: '📋' },
  UNDER_REVIEW:        { label: 'Under Review',         color: 'bg-amber-100 text-amber-800',   icon: '🔍' },
  SHORTLISTED:         { label: 'Shortlisted',          color: 'bg-purple-100 text-purple-800', icon: '⭐' },
  INTERVIEW_SCHEDULED: { label: 'Interview Scheduled',  color: 'bg-indigo-100 text-indigo-800', icon: '📅' },
  SELECTED:            { label: 'Selected',             color: 'bg-emerald-100 text-emerald-800', icon: '🎉' },
  NOT_SELECTED:        { label: 'Not Selected',         color: 'bg-red-100 text-red-700',       icon: '❌' },
};

export default function ApplicationTrackPage() {
  const [searchParams] = useSearchParams();
  const [refInput, setRefInput] = useState(searchParams.get('ref') || '');
  const [result,   setResult]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  // Auto-search if ref is in URL
  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) handleSearch(ref);
  }, []); // eslint-disable-line

  const handleSearch = (ref) => {
    const r = (ref || refInput).trim().toUpperCase();
    if (!r) return;
    setLoading(true);
    setError('');
    setResult(null);
    trackApplication(r)
      .then(res => setResult(res.data?.data))
      .catch(err => {
        const msg = err?.message || '';
        if (msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('404')) {
          setError('No application found with that reference number. Please check and try again.');
        } else {
          setError(msg || 'Failed to look up application. Please try again.');
        }
      })
      .finally(() => setLoading(false));
  };

  const cfg = result ? (STATUS_CONFIG[result.status] || { label: result.status, color: 'bg-gray-100 text-gray-700', icon: '📋' }) : null;

  return (
    <div className="min-h-screen bg-surface-50 py-12 px-4">
      <div className="max-w-lg mx-auto">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-primary-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75l-2.489-2.489m0 0a3.375 3.375 0 10-4.773-4.773 3.375 3.375 0 004.774 4.774zM21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Track Your Application</h1>
          <p className="text-gray-500 text-sm">Enter your reference number to check the latest status.</p>
        </div>

        {/* Search input */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 shadow-sm">
          <div className="flex gap-3">
            <input
              type="text"
              value={refInput}
              onChange={e => setRefInput(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="AICIT-JOB-YYYYMMDD-XXXXXX"
              className="flex-1 text-sm border border-gray-200 rounded-xl px-4 py-2.5 font-mono
                         focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
            />
            <button
              onClick={() => handleSearch()}
              disabled={loading || !refInput.trim()}
              className="bg-primary-700 hover:bg-primary-800 disabled:opacity-50 text-white
                         text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap">
              {loading ? '…' : 'Track'}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {/* Result */}
        {result && cfg && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            {/* Status */}
            <div className="text-center mb-5">
              <div className="text-4xl mb-3">{cfg.icon}</div>
              <span className={`inline-flex items-center text-sm font-bold px-4 py-1.5 rounded-full ${cfg.color}`}>
                {cfg.label}
              </span>
            </div>

            {/* Details */}
            <div className="space-y-3 border-t border-gray-100 pt-5">
              {[
                { label: 'Reference Number', value: result.referenceNumber, mono: true },
                { label: 'Position',         value: result.jobTitle },
                { label: 'Company',          value: result.companyName },
                { label: 'Applicant',        value: result.fullName },
                { label: 'Applied On',       value: result.appliedAt ? new Date(result.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—' },
              ].map(({ label, value, mono }) => value && (
                <div key={label} className="flex justify-between items-baseline gap-4">
                  <span className="text-xs text-gray-500 shrink-0">{label}</span>
                  <span className={`text-sm font-medium text-gray-900 text-right ${mono ? 'font-mono' : ''}`}>{value}</span>
                </div>
              ))}
            </div>

            {/* Status note */}
            {result.statusNote && (
              <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
                <span className="font-semibold">Note from Team: </span>{result.statusNote}
              </div>
            )}

            {/* Confirmation email status */}
            <div className="mt-4 text-xs text-gray-500 text-center">
              {result.confirmationSent
                ? '✓ Confirmation email sent'
                : 'Confirmation email pending'}
            </div>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link to="/careers" className="text-sm text-primary-700 hover:underline">
            ← Back to Jobs
          </Link>
        </div>
      </div>
    </div>
  );
}
