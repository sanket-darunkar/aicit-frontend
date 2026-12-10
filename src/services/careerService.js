/**
 * AICIT Career Connect – API service
 * Public endpoints use publicApi (no auth).
 * Admin endpoints use adminApi.
 * Institute endpoints use instituteApi.
 */
import { publicApi, adminApi, instituteApi } from './api.js';

// ── Public – job search ───────────────────────────────────────

export const searchPublicJobs = ({
  search = '', jobType = '', categoryId = '', state = '', city = '',
  wfh = '', expLevel = '', qualification = '', skills = '',
  page = 0, size = 12,
} = {}) => {
  const p = new URLSearchParams({ page, size });
  if (search)        p.set('search', search);
  if (jobType)       p.set('jobType', jobType);
  if (categoryId)    p.set('categoryId', categoryId);
  if (state)         p.set('state', state);
  if (city)          p.set('city', city);
  if (wfh !== '')    p.set('wfh', wfh);
  if (expLevel)      p.set('expLevel', expLevel);
  if (qualification) p.set('qualification', qualification);
  if (skills)        p.set('skills', skills);
  return publicApi.get(`/api/public/careers/jobs?${p}`);
};

export const getPublicJobDetail = (id) =>
  publicApi.get(`/api/public/careers/jobs/${id}`);

export const getFeaturedJobs = () =>
  publicApi.get('/api/public/careers/jobs/featured');

export const getLatestJobs = (limit = 8) =>
  publicApi.get(`/api/public/careers/jobs/latest?limit=${limit}`);

export const getJobCategories = () =>
  publicApi.get('/api/public/careers/categories');

export const getCareerStats = () =>
  publicApi.get('/api/public/careers/stats');

// ── Public – application ──────────────────────────────────────

/**
 * Submit job application (multipart: application JSON part + optional resume file).
 */
export const submitJobApplication = (jobId, applicationData, resumeFile) => {
  const form = new FormData();
  form.append('application', new Blob([JSON.stringify(applicationData)], {
    type: 'application/json',
  }));
  if (resumeFile) {
    form.append('resume', resumeFile);
  }
  return publicApi.post(`/api/public/careers/jobs/${jobId}/apply`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const trackApplication = (referenceNumber) =>
  publicApi.get(`/api/public/careers/applications/${encodeURIComponent(referenceNumber)}`);

/** Institute dropdown for the application form. */
export const searchInstitutesForCareers = ({ search = '', page = 0, size = 30 } = {}) => {
  const p = new URLSearchParams({ page, size });
  if (search) p.set('search', search);
  return publicApi.get(`/api/public/institutes/search-for-careers?${p}`);
};

// ── Admin – dashboard ─────────────────────────────────────────

export const getCareerDashboard = () =>
  adminApi.get('/api/admin/careers/dashboard');

// ── Admin – job categories ────────────────────────────────────

export const adminListCategories = () =>
  adminApi.get('/api/admin/careers/categories');

export const adminCreateCategory = (data) =>
  adminApi.post('/api/admin/careers/categories', data);

export const adminUpdateCategory = (id, data) =>
  adminApi.put(`/api/admin/careers/categories/${id}`, data);

export const adminDeleteCategory = (id) =>
  adminApi.delete(`/api/admin/careers/categories/${id}`);

// ── Admin – jobs ──────────────────────────────────────────────

export const adminListJobs = ({ status = '', search = '', categoryId = '', page = 0, size = 20 } = {}) => {
  const p = new URLSearchParams({ page, size });
  if (status)     p.set('status', status);
  if (search)     p.set('search', search);
  if (categoryId) p.set('categoryId', categoryId);
  return adminApi.get(`/api/admin/careers/jobs?${p}`);
};

export const adminGetJob = (id) =>
  adminApi.get(`/api/admin/careers/jobs/${id}`);

export const adminCreateJob = (data) =>
  adminApi.post('/api/admin/careers/jobs', data);

export const adminUpdateJob = (id, data) =>
  adminApi.put(`/api/admin/careers/jobs/${id}`, data);

export const adminSetJobStatus = (id, status) =>
  adminApi.patch(`/api/admin/careers/jobs/${id}/status?status=${encodeURIComponent(status)}`);

export const adminDeleteJob = (id) =>
  adminApi.delete(`/api/admin/careers/jobs/${id}`);

// ── Admin – applications ──────────────────────────────────────

export const adminListApplications = ({
  jobId = '', status = '', instituteId = '', search = '', page = 0, size = 20,
} = {}) => {
  const p = new URLSearchParams({ page, size });
  if (jobId)       p.set('jobId', jobId);
  if (status)      p.set('status', status);
  if (instituteId) p.set('instituteId', instituteId);
  if (search)      p.set('search', search);
  return adminApi.get(`/api/admin/careers/applications?${p}`);
};

export const adminGetApplication = (id) =>
  adminApi.get(`/api/admin/careers/applications/${id}`);

export const adminUpdateApplicationStatus = (id, { status, note = '' }) =>
  adminApi.patch(`/api/admin/careers/applications/${id}/status`, { status, note });

export const adminBulkUpdateStatus = (applicationIds, status, note = '') =>
  adminApi.post('/api/admin/careers/applications/bulk-status', { applicationIds, status, note });

export const adminResumeDownloadUrl = (id) =>
  `/api/admin/careers/applications/${id}/resume`;

// ── Admin – analytics ─────────────────────────────────────────

export const adminInstituteWiseAnalytics = (jobId = '') => {
  const p = jobId ? `?jobId=${jobId}` : '';
  return adminApi.get(`/api/admin/careers/analytics/institute-wise${p}`);
};

// ── Institute – career connect ────────────────────────────────

export const instituteListJobs = ({ page = 0, size = 20 } = {}) =>
  instituteApi.get(`/api/institute/careers/jobs?page=${page}&size=${size}`);

export const instituteCareerSummary = () =>
  instituteApi.get('/api/institute/careers/summary');

export const instituteListApplications = ({ page = 0, size = 20 } = {}) =>
  instituteApi.get(`/api/institute/careers/applications?page=${page}&size=${size}`);
