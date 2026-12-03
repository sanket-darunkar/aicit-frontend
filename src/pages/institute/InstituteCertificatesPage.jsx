import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { listCertificates } from '../../services/instituteService.js';
import {
  PageHeader, Toolbar, FilterPills, DataTable,
  Pagination, StatusBadge, ErrorBanner,
} from '../../components/ui/index.js';

const STATUS_TABS = [
  { value: '',             label: 'All' },
  { value: 'REQUESTED',    label: 'Requested' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'ISSUED',       label: 'Issued' },
  { value: 'REJECTED',     label: 'Rejected' },
];

export default function InstituteCertificatesPage() {
  const [certs,      setCerts]      = useState([]);
  const [pagination, setPagination] = useState({ totalElements: 0, totalPages: 0 });
  const [statusFilter, setStatus]   = useState('');
  const [page,        setPage]      = useState(0);
  const [loading,     setLoading]   = useState(false);
  const [error,       setError]     = useState(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await listCertificates({ page, size: 20, status: statusFilter });
      setCerts(res.data?.content ?? []);
      setPagination({ totalElements: res.data?.totalElements ?? 0, totalPages: res.data?.totalPages ?? 0 });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const columns = [
    {
      key: 'certificateNumber', header: 'Cert Number', primary: true,
      render: (c) => (
        <div className="min-w-0">
          <span className="font-semibold text-gray-900 block truncate">{c.studentName}</span>
          <span className="font-mono text-[11px] text-gray-400">{c.certificateNumber || '—'}</span>
        </div>
      ),
    },
    { key: 'courseName', header: 'Course',
      render: (c) => <span className="text-gray-600 truncate block max-w-[180px]">{c.courseName}</span> },
    { key: 'issueDate', header: 'Issue Date', hideOnMobile: true,
      render: (c) => <span className="text-gray-600 text-xs">{c.issueDate || '—'}</span> },
    { key: 'amount', header: 'Fee', hideOnMobile: true,
      render: (c) => <span className="text-gray-700 text-xs font-medium">{c.amount ? `₹${Number(c.amount).toLocaleString('en-IN')}` : '—'}</span> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions', header: 'Actions', align: 'right',
      render: (c) => (
        c.status === 'ISSUED' ? (
          <div className="flex flex-col gap-1 items-end">
            <a href={`/verify/${c.certificateNumber}`} target="_blank" rel="noopener noreferrer"
              className="text-xs font-semibold text-trust-600 hover:underline">Verify Online</a>
            <span className="text-xs text-gray-500 italic">Physical certificate will be issued by AICIT</span>
          </div>
        ) : <span className="text-gray-300 text-xs">—</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Certificates" icon="📜"
        subtitle={`${pagination.totalElements} total`}
        actions={
          <button onClick={() => navigate('/institute/batches')} className="btn-primary text-sm">
            + Apply for Certificate
          </button>
        } />

      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 flex items-start gap-3">
        <span className="text-blue-500 mt-0.5 flex-shrink-0">ℹ️</span>
        <p className="text-sm text-blue-800">
          Your certificate application has been successfully recorded. The physical certificate will be issued by AICIT.
          Each certificate can be verified online using its certificate number.
        </p>
      </div>

      <Toolbar>
        <div className="flex-1 min-w-0">
          <FilterPills options={STATUS_TABS} value={statusFilter}
            onChange={(v) => { setStatus(v); setPage(0); }} />
        </div>
      </Toolbar>

      <ErrorBanner message={error} onRetry={load} />

      <DataTable
        columns={columns}
        rows={certs}
        rowKey={(c) => c.id}
        loading={loading}
        empty={{
          icon: '📜',
          title: 'No certificates found',
          message: 'Apply for your first certificate to get started.',
          action: { onClick: () => navigate('/institute/batches'), label: '+ Apply for Certificate' },
        }}
      />

      <Pagination page={page} totalPages={pagination.totalPages}
        pageSize={20} totalElements={pagination.totalElements}
        onChange={setPage} />
    </div>
  );
}
