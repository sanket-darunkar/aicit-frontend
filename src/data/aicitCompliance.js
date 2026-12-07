/**
 * AICIT Compliance & Registration Data
 * ─────────────────────────────────────
 * SOURCE OF TRUTH: Official documents held on file (October 2024).
 *
 * PUBLIC DISPLAY RULES
 *   • No registration/certificate numbers, PAN, bank, or personal details.
 *   • No issuing-body addresses, issue dates, expiry dates, or surveillance dates.
 *   • No implied government approval beyond what the registration actually confers.
 *   • Status must reflect the current, documented state.
 */

// ── Organization Identity ───────────────────────────────────────
export const ORGANIZATION = {
  name:        'All India Council for Information Technology',
  shortName:   'AICIT',
  type:        'Computer Education',
  city:        'Nagpur',
  state:       'Maharashtra',
  country:     'India',
  established: '2018',
};

// ── Status constants ────────────────────────────────────────────
export const CERT_STATUS = {
  ACTIVE:               'ACTIVE',
  EXPIRED:              'EXPIRED',
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  PLANNED:              'PLANNED',
  REGISTERED:           'REGISTERED',
};

// ── Government Registrations ────────────────────────────────────
export const GOVERNMENT_REGISTRATIONS = [
  {
    id:          'udyam',
    title:       'Udyam Registration',
    description: 'Registered as a Micro Enterprise under the Ministry of Micro, Small & Medium Enterprises, Government of India.',
    status:      CERT_STATUS.REGISTERED,
    icon:        '🏛️',
    verificationUrl: 'https://udyamregistration.gov.in',
    portal:      'udyamregistration.gov.in',
  },
  {
    id:          'society',
    title:       'Society Registration',
    description: 'Registered under the Societies Registration Act, 1860 — Government of Maharashtra, Nagpur Region.',
    status:      CERT_STATUS.REGISTERED,
    icon:        '📋',
  },
  {
    id:          'mca',
    title:       'Ministry of Corporate Affairs',
    description: 'Registered with the Government of India, Ministry of Corporate Affairs. Details available for official verification on request.',
    status:      CERT_STATUS.REGISTERED,
    icon:        '🇮🇳',
    highlight:   true,
  },
];

// ── Quality Certifications ──────────────────────────────────────
export const CERTIFICATIONS = [
  {
    id:          'iso_9001',
    name:        'ISO 9001:2015',
    fullName:    'Quality Management System',
    description: 'Certified for Quality Management in Computer Education Services.',
    status:      CERT_STATUS.ACTIVE,
    icon:        '📄',
  },
  {
    id:          'iso_21001',
    name:        'ISO 21001:2018',
    fullName:    'Educational Organizations Management System',
    description: 'Certified management system standard for educational organizations (EOMS).',
    status:      CERT_STATUS.ACTIVE,
    icon:        '🎓',
  },
  {
    id:          'iso_27001',
    name:        'ISO/IEC 27001',
    fullName:    'Information Security Management System',
    description: 'Certified for information security practices and data protection management.',
    status:      CERT_STATUS.ACTIVE,
    icon:        '🔒',
  },
  {
    id:          'legal_compliance',
    name:        'Legal Registration & Compliance',
    fullName:    'Business Registration & Quality Standards',
    description: 'Registered under applicable statutory frameworks and committed to maintaining professional training and certification standards.',
    icon:        '🏅',
    hideBadge:   true,
  },
];
