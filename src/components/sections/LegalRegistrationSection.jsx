/**
 * LegalRegistrationSection
 * ─────────────────────────
 * Public-facing "Legal, Registration & Quality" section.
 * All data comes from src/data/aicitCompliance.js.
 * No registration numbers, certificate numbers, dates, or sensitive
 * details are rendered here.
 */
import React from 'react';
import {
  ORGANIZATION,
  GOVERNMENT_REGISTRATIONS,
  CERTIFICATIONS,
  CERT_STATUS,
} from '../../data/aicitCompliance.js';

// ── Verified badge ─────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    [CERT_STATUS.ACTIVE]:     { label: 'Verified Active',  dot: 'bg-trust-500',   cls: 'bg-trust-50  text-trust-700  border-trust-200'  },
    [CERT_STATUS.REGISTERED]: { label: 'Registered',       dot: 'bg-primary-500', cls: 'bg-primary-50 text-primary-700 border-primary-200' },
    [CERT_STATUS.EXPIRED]:    { label: 'Expired',          dot: 'bg-red-400',     cls: 'bg-red-50    text-red-700    border-red-200'    },
    [CERT_STATUS.PLANNED]:    { label: 'Planned',          dot: 'bg-gray-400',    cls: 'bg-gray-100  text-gray-500   border-gray-200'   },
  };
  const cfg = map[status] ?? map[CERT_STATUS.PLANNED];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${status === CERT_STATUS.ACTIVE || status === CERT_STATUS.REGISTERED ? 'animate-pulse' : ''}`} />
      {cfg.label}
    </span>
  );
}

// ── Government registration card ───────────────────────────────
function GovtCard({ reg }) {
  return (
    <div className={`group bg-white rounded-xl border shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden
      ${reg.highlight ? 'border-gold-300' : 'border-gray-100'}`}>
      {/* Tricolor accent for highlighted (Govt of India) card */}
      {reg.highlight && (
        <div className="flex h-1">
          <div className="flex-1 bg-[#FF9933]" />
          <div className="flex-1 bg-white" />
          <div className="flex-1 bg-[#138808]" />
        </div>
      )}
      <div className="p-5 flex items-start gap-4">
        {/* Icon */}
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl flex-shrink-0
          ${reg.highlight
            ? 'bg-gradient-to-br from-primary-800 to-primary-900'
            : 'bg-primary-50'}`}>
          <span role="img" aria-hidden="true">{reg.icon}</span>
        </div>
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-heading font-bold text-primary-900 leading-snug">{reg.title}</h3>
            <StatusBadge status={reg.status} />
          </div>
          <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">{reg.description}</p>
          {reg.verificationUrl && (
            <a
              href={reg.verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2.5 text-[11px] font-semibold text-primary-600 hover:text-primary-800 hover:underline transition-colors"
            >
              Verify on {reg.portal}
              <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2.5 9.5L9.5 2.5M9.5 2.5H5M9.5 2.5V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Certification card ─────────────────────────────────────────
function CertCard({ cert }) {
  return (
    <div className="group bg-white rounded-xl border border-gray-100 shadow-card hover:shadow-card-hover transition-all duration-300 p-5 flex items-start gap-4">
      {/* Icon */}
      <div className="w-10 h-10 rounded-lg bg-trust-50 flex items-center justify-center text-xl flex-shrink-0">
        <span role="img" aria-hidden="true">{cert.icon}</span>
      </div>
      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-sm font-heading font-bold text-primary-900 leading-snug">{cert.name}</h3>
            <p className="text-[11px] text-gray-400 font-medium mt-0.5">{cert.fullName}</p>
          </div>
          {!cert.hideBadge && cert.status && <StatusBadge status={cert.status} />}
        </div>
        <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">{cert.description}</p>
      </div>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────
export default function LegalRegistrationSection() {
  return (
    <section
      id="legal-registration"
      aria-labelledby="legal-registration-heading"
      className="py-14 sm:py-20 bg-surface-50"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block px-4 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold uppercase tracking-widest mb-3 border border-primary-100">
            Transparency &amp; Trust
          </span>
          <h2 id="legal-registration-heading" className="text-2xl sm:text-3xl font-heading font-bold text-primary-900 leading-tight">
            Legal, Registration &amp; Quality
          </h2>
          <p className="mt-3 text-sm text-gray-500 leading-relaxed">
            AICIT holds documented government registrations and active quality certifications.
            All listed registrations are independently verifiable.
          </p>
        </div>

        {/* Org identity strip */}
        <div className="bg-gradient-to-r from-primary-900 to-primary-800 rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center gap-4 mb-10">
          <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center text-2xl flex-shrink-0" aria-hidden="true">🏫</div>
          <div>
            <p className="text-blue-200 text-[10px] font-bold uppercase tracking-widest">{ORGANIZATION.type}</p>
            <h3 className="text-white font-heading font-bold text-base leading-snug mt-0.5">{ORGANIZATION.name}</h3>
            <p className="text-blue-300 text-xs mt-0.5">
              {ORGANIZATION.shortName} &nbsp;·&nbsp; {ORGANIZATION.city}, {ORGANIZATION.state} &nbsp;·&nbsp; Est. {ORGANIZATION.established}
            </p>
          </div>
        </div>

        {/* Government Registrations */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-lg" aria-hidden="true">🏛️</span>
            <h3 className="text-base font-heading font-bold text-primary-900">Government Registrations</h3>
            <span className="flex-1 h-px bg-gray-200" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {GOVERNMENT_REGISTRATIONS.map(reg => (
              <GovtCard key={reg.id} reg={reg} />
            ))}
          </div>
        </div>

        {/* Quality Certifications */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-lg" aria-hidden="true">📜</span>
            <h3 className="text-base font-heading font-bold text-primary-900">Quality Certifications</h3>
            <span className="flex-1 h-px bg-gray-200" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CERTIFICATIONS.map(cert => (
              <CertCard key={cert.id} cert={cert} />
            ))}
          </div>
        </div>

        {/* Legal disclaimer */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-3">
          <span className="text-amber-500 text-base flex-shrink-0 mt-0.5" aria-hidden="true">⚠️</span>
          <p className="text-xs text-amber-800 leading-relaxed">
            <strong>Legal Disclaimer:</strong>{' '}
            Government registrations are verifiable on their respective official portals.
            Quality certifications are held on file; registration does not imply endorsement or approval by any government body.
            For official verification, contact AICIT directly.
          </p>
        </div>

      </div>
    </section>
  );
}
