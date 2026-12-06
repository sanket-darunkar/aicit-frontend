/**
 * AICIT Institute API service
 * All calls go through the JWT-authenticated instituteApi client.
 */
import { instituteApi, BASE_URL } from './api.js';

// ── Auth ──────────────────────────────────────────────────────
export const instituteLogin = (email, password) =>
  instituteApi.post('/api/auth/institute/login', { email, password });

// ── Students ──────────────────────────────────────────────────
export const listStudents = ({ page = 0, size = 20, search = '', status = '' } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  return instituteApi.get(`/api/institute/students?${params}`);
};

export const getStudent = (id) =>
  instituteApi.get(`/api/institute/students/${id}`);

export const createStudent = (data, photoFile = null) => {
  const form = new FormData();
  form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  if (photoFile) form.append('photo', photoFile);
  return instituteApi.post('/api/institute/students', form, {
    headers: { 'Content-Type': undefined },
  });
};

export const updateStudent = (id, data, photoFile = null) => {
  const form = new FormData();
  form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  if (photoFile) form.append('photo', photoFile);
  return instituteApi.put(`/api/institute/students/${id}`, form, {
    headers: { 'Content-Type': undefined },
  });
};

export const deleteStudent = (id) =>
  instituteApi.delete(`/api/institute/students/${id}`);

/** Full-size student photo (Blob, stored format). 404 when the student has none. */
export const fetchStudentPhoto = (id) =>
  instituteApi.get(`/api/institute/students/${id}/photo`, { responseType: 'blob' });

// ── Certificates ──────────────────────────────────────────────
export const listCertificates = ({ page = 0, size = 20, status = '' } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (status) params.set('status', status);
  return instituteApi.get(`/api/institute/certificates?${params}`);
};

export const requestCertificate = (data) =>
  instituteApi.post('/api/institute/certificates/request', data);

/** @deprecated Backend endpoint removed. Kept for CertificatePreview component compatibility. */
export const downloadCertificatePdf = (id) =>
  instituteApi.get(`/api/institute/certificates/${id}/download`, { responseType: 'blob' });

// ── Batch Certificate Flow (NEW) ──────────────────────────────
// Pricing is server-authoritative (₹250/cert). Never trust client amount.

/** Create a SINGLE-certificate batch. data = { studentId, courseId, marks?, grade? } */
export const createSingleBatch = (data) =>
  instituteApi.post('/api/institute/batches/single', data);

/** Validate a bulk CSV (does NOT create anything). Returns CsvValidationResponse. */
export const validateBulkCsv = (file) => {
  const form = new FormData();
  form.append('file', file);
  return instituteApi.post('/api/institute/batches/bulk/validate', form, {
    headers: { 'Content-Type': undefined },
  });
};

/** Create a BULK batch from a CSV file. Returns BatchResponse. */
export const createBulkBatch = (file) => {
  const form = new FormData();
  form.append('file', file);
  return instituteApi.post('/api/institute/batches/bulk', form, {
    headers: { 'Content-Type': undefined },
  });
};

/** Download the bulk CSV template (text/csv). Returns a Blob. */
export const downloadBatchTemplate = () =>
  instituteApi.get('/api/institute/batches/template', { responseType: 'blob' });

// ── Bulk Certificate Entry (table UI, JSON rows) ───────────────
// rows = [{ studentId: '26-001', course: 'Typing', marks: '90', grade: 'A' }]

/** Validate bulk-entry rows without creating anything. Returns CsvValidationResponse. */
export const validateBulkRows = (rows) =>
  instituteApi.post('/api/institute/batches/bulk/rows/validate', { rows });

/** Create a batch from table rows. Returns { createdCount, skippedRows, batch }. */
export const createBulkRows = (rows) =>
  instituteApi.post('/api/institute/batches/bulk/rows', { rows });

/** Submit the UPI UTR/reference number and the paid amount for a batch after payment. */
export const submitBatchUtr = (batchId, { utrNumber, amountPaid }) =>
  instituteApi.post(`/api/institute/batches/${batchId}/utr`, { utrNumber, amountPaid });

/** List batches (paged). Items in list have NULL certificates. */
export const listBatches = ({ page = 0, size = 20, paymentStatus = '' } = {}) => {
  const params = new URLSearchParams({ page, size });
  if (paymentStatus) params.set('paymentStatus', paymentStatus);
  return instituteApi.get(`/api/institute/batches?${params}`);
};

/** Get a single batch WITH its certificates. */
export const getBatch = (id) =>
  instituteApi.get(`/api/institute/batches/${id}`);

// ── Offers & Rewards (institute) ──────────────────────────────
/** Active offers with server-computed eligibility, progress and claim status. */
export const listOffers = () =>
  instituteApi.get('/api/institute/offers');
/**
 * Claim an unlocked reward. For tiered offers pass { tierLabel }; an
 * optional { note } reaches the review team. Server re-validates eligibility.
 */
export const claimOffer = (offerId, { tierLabel, note } = {}) =>
  instituteApi.post(`/api/institute/offers/${offerId}/claim`, { tierLabel, note });
/** Own institute's reward claims (institute-scoped). */
export const listMyOfferClaims = () =>
  instituteApi.get('/api/institute/offers/claims');
/** Public banner image URL for an offer (marketing content, no auth). */
export const offerBannerUrl = (offerId) =>
  `${BASE_URL}/api/public/offers/${offerId}/banner`;
