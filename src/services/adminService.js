/**
 * AICIT Admin API service
 * All calls go through the JWT-authenticated adminApi client.
 */
import { adminApi, BASE_URL } from './api.js';

// ── Auth ──────────────────────────────────────────────────────
export const adminLogin = (email, password) =>
  adminApi.post('/api/auth/admin/login', { email, password });

// ── Dashboard ─────────────────────────────────────────────────
export const getAdminStats = () =>
  adminApi.get('/api/admin/dashboard/stats');

// ── Institutes ────────────────────────────────────────────────
export const listInstitutes = ({ page = 0, size = 15, status = '', search = '' } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  return adminApi.get(`/api/admin/institutes?${params}`);
};

export const getInstitute = (id) =>
  adminApi.get(`/api/admin/institutes/${id}`);

export const approveInstitute = (id) =>
  adminApi.post(`/api/admin/institutes/${id}/approve`);

export const rejectInstitute = (id, reason = '') =>
  adminApi.post(`/api/admin/institutes/${id}/reject`, { reason });

export const suspendInstitute = (id, reason = '') =>
  adminApi.post(`/api/admin/institutes/${id}/suspend`, { reason });

export const activateInstitute = (id) =>
  adminApi.post(`/api/admin/institutes/${id}/activate`);

export const deactivateInstitute = (id) =>
  adminApi.post(`/api/admin/institutes/${id}/deactivate`);

export const resetInstitutePassword = (id) =>
  adminApi.post(`/api/admin/institutes/${id}/reset-password`, {});

export const deleteInstitute = (id) =>
  adminApi.delete(`/api/admin/institutes/${id}`);

// ── Students (platform-wide) ──────────────────────────────────
export const listAllStudents = ({ page = 0, size = 20, search = '', instituteId = '' } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (search)      params.set('search', search);
  if (instituteId) params.set('instituteId', instituteId);
  return adminApi.get(`/api/admin/students?${params}`);
};

export const getAdminStudent = (id) =>
  adminApi.get(`/api/admin/students/${id}`);

// ── Certificates ──────────────────────────────────────────────
export const listAdminCertificates = ({ page = 0, size = 20, status = '', search = '' } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  return adminApi.get(`/api/admin/certificates?${params}`);
};

export const getAdminCertificate = (id) =>
  adminApi.get(`/api/admin/certificates/${id}`);

export const approveCertificate = (id, data = {}) =>
  adminApi.post(`/api/admin/certificates/${id}/approve`, data);

export const rejectCertificate = (id, reason = '') =>
  adminApi.post(`/api/admin/certificates/${id}/reject`, { reason });

export const revokeCertificate = (id, reason = '') =>
  adminApi.post(`/api/admin/certificates/${id}/revoke`, { reason });

// ── Certificate Batches (payment verification + processing) ──
export const listAdminBatches = ({ page = 0, size = 20, paymentStatus = '' } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (paymentStatus) params.set('paymentStatus', paymentStatus);
  return adminApi.get(`/api/admin/batches?${params}`);
};

export const getAdminBatch = (id) =>
  adminApi.get(`/api/admin/batches/${id}`);

export const verifyBatchPayment = (id, reason = '') =>
  adminApi.post(`/api/admin/batches/${id}/verify-payment`, { reason });

export const rejectBatchPayment = (id, reason = '') =>
  adminApi.post(`/api/admin/batches/${id}/reject-payment`, { reason });

export const processBatch = (id) =>
  adminApi.post(`/api/admin/batches/${id}/process`, {});

export const downloadAdminBatchZip = (id) =>
  adminApi.get(`/api/admin/batches/${id}/download`, { responseType: 'blob' });

// ── Offline Certificate Preparation Kit & student photos ──────

/** Download the offline preparation kit (Student_Details.xlsx + Student_Photos/) as a ZIP. */
export const downloadBatchPreparationKit = (id) =>
  adminApi.get(`/api/admin/batches/${id}/preparation-kit`, { responseType: 'blob' });

/** One call: base64 JPEG thumbnails for every certificate in the batch that has a photo. */
export const fetchBatchPhotoThumbnails = (id) =>
  adminApi.get(`/api/admin/batches/${id}/photo-thumbnails`);

/** Full-size student photo linked to a certificate (Blob, stored format). */
export const fetchCertificateStudentPhoto = (id) =>
  adminApi.get(`/api/admin/certificates/${id}/student-photo`, { responseType: 'blob' });

/** 128px JPEG thumbnail of the student linked to a certificate (Blob). */
export const fetchCertificateStudentPhotoThumbnail = (id) =>
  adminApi.get(`/api/admin/certificates/${id}/student-photo/thumbnail`, { responseType: 'blob' });

/** Full-size student photo by student id (Blob). */
export const fetchAdminStudentPhoto = (studentId) =>
  adminApi.get(`/api/admin/students/${studentId}/photo`, { responseType: 'blob' });

/** 128px JPEG student photo thumbnail by student id (Blob). */
export const fetchAdminStudentPhotoThumbnail = (studentId) =>
  adminApi.get(`/api/admin/students/${studentId}/photo/thumbnail`, { responseType: 'blob' });

// ── Certificate PDF download (blob via authed client) ─────────
export const downloadAdminCertificatePdf = (id) =>
  adminApi.get(`/api/admin/certificates/${id}/download`, { responseType: 'blob' });

/** Fetch the admin certificate preview image (PNG rendered from the same PDF). Returns a Blob. */
export const fetchAdminCertificatePreviewImage = (id) =>
  adminApi.get(`/api/admin/certificates/${id}/preview`, { responseType: 'blob' });

export const regenerateCertificatePdf = (id) =>
  adminApi.post(`/api/admin/certificates/${id}/regenerate`);

// ── Courses ───────────────────────────────────────────────────
export const listCourses = () =>
  adminApi.get('/api/admin/courses');

/** Paginated/searchable course lookup (admin). params: { search, category, active, sort, direction, page, size } */
export const searchCourses = ({ search = '', category = '', active = null, sort = 'name',
                                direction = 'asc', page = 0, size = 20 } = {}) => {
  const p = new URLSearchParams({ sort, direction, page, size });
  if (search)   p.set('search', search);
  if (category) p.set('category', category);
  if (active !== null && active !== '') p.set('active', active);
  return adminApi.get(`/api/admin/courses/search?${p}`);
};

export const getCourseStats = () =>
  adminApi.get('/api/admin/courses/stats');

export const createCourse = (data) =>
  adminApi.post('/api/admin/courses', data);

export const updateCourse = (id, data) =>
  adminApi.put(`/api/admin/courses/${id}`, data);

export const toggleCourseStatus = (id, active) =>
  adminApi.patch(`/api/admin/courses/${id}/status?active=${active}`);

// ── Audit Logs ────────────────────────────────────────────────
export const listAuditLogs = ({ page = 0, size = 50 } = {}) =>
  adminApi.get(`/api/admin/audit-logs?page=${page}&size=${size}`);

export const listAuditLogsByEntity = (entityType, entityId, { page = 0, size = 50 } = {}) =>
  adminApi.get(`/api/admin/audit-logs/entity/${entityType}/${entityId}?page=${page}&size=${size}`);

// ── Offers & Rewards (admin) ─────────────────────────────────
/** List all offers (all statuses) with claim counts. params: { page, size } */
export const listOffers = ({ page = 0, size = 20 } = {}) =>
  adminApi.get(`/api/admin/offers?page=${page}&size=${size}`);
/** Full detail for one offer. */
export const getOffer = (id) =>
  adminApi.get(`/api/admin/offers/${id}`);
/** Create a reward offer. Eligibility rules (metric, threshold, price, schedule) are data. */
export const createOffer = (data) =>
  adminApi.post('/api/admin/offers', data);
/** Edit an offer (rules, schedule, reward, tiers). */
export const updateOffer = (id, data) =>
  adminApi.put(`/api/admin/offers/${id}`, data);
/** Activate / pause / archive an offer. status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED' */
export const setOfferStatus = (id, status) =>
  adminApi.patch(`/api/admin/offers/${id}/status?status=${encodeURIComponent(status)}`);
/** Upload an offer banner image (multipart, max 2 MB). */
export const uploadOfferBanner = (id, file) => {
  const form = new FormData();
  form.append('banner', file);
  return adminApi.post(`/api/admin/offers/${id}/banner`, form, {
    headers: { 'Content-Type': undefined },
  });
};
/** Remove an offer banner. */
export const deleteOfferBanner = (id) =>
  adminApi.delete(`/api/admin/offers/${id}/banner`);
/** List reward claims. status: '' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'FULFILLED' */
export const listOfferClaims = ({ status = '', page = 0, size = 20 } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (status) params.set('status', status);
  return adminApi.get(`/api/admin/offers/claims?${params}`);
};
export const approveOfferClaim = (id, note = '') =>
  adminApi.post(`/api/admin/offers/claims/${id}/approve`, { note });
export const rejectOfferClaim = (id, note) =>
  adminApi.post(`/api/admin/offers/claims/${id}/reject`, { note });
export const fulfilOfferClaim = (id, note = '') =>
  adminApi.post(`/api/admin/offers/claims/${id}/fulfil`, { note });

/** Public banner image URL for an offer (marketing content, no auth). */
export const offerBannerUrl = (offerId) =>
  `${BASE_URL}/api/public/offers/${offerId}/banner`;
