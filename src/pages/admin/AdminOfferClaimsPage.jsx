import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PageHeader, DataTable, Pagination, StatusBadge, Modal, Toolbar, FilterPills,
  ErrorBanner, LoadingState,
} from '../../components/ui/index.js';
import {
  listOfferClaims, approveOfferClaim, rejectOfferClaim, fulfilOfferClaim,
} from '../../services/adminService.js';

const FILTERS = [
  { value: '',          label: 'All' },
  { value: 'PENDING',   label: 'Pending' },
  { value: 'APPROVED',  label: 'Approved' },
  { value: 'FULFILLED', label: 'Fulfilled' },
  { value: 'REJECTED',  label: 'Rejected' },
];

function ActionModal({ claim, action, open, onClose, onDone }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { if (open) { setNote(''); setError(null); } }, [open]);
  if (!claim || !open) return null;
  const isReject = action === 'REJECT';
  const isFulfil = action === 'FULFIL';
  const run = async () => {
    setBusy(true); setError(null);
    try {
      if (action === 'APPROVE')      await approveOfferClaim(claim.id, note);
      else if (isReject)              await rejectOfferClaim(claim.id, note);
      else if (isFulfil)              await fulfilOfferClaim(claim.id, note);
      onDone();
    } catch (err) {
      setError(err.response?.data?.message ?? err.message);
    } finally {
      setBusy(false);
    }
  };
  const titles = {
    APPROVE: 'Approve claim', REJECT: 'Reject claim', FULFIL: 'Mark reward fulfilled',
  };
  return (
    <Modal open={open} onClose={onClose} title={titles[action]}
      subtitle={`${claim.offerTitle} · ${claim.instituteName}`}
      footer={
        <>
          <button onClick={onClose} className="btn-ghost text-sm" disabled={busy}>Cancel</button>
          <button onClick={run}
            className={`text-sm inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2
              font-semibold transition-colors ${isReject
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'btn-primary'}`} disabled={busy}>
            {busy ? 'Working…' : titles[action]}
          </button>
        </>
      }>
      {error && <ErrorBanner message={error} />}
      <dl className="text-sm space-y-1.5 mb-4">
        <div className="flex gap-2"><dt className="text-gray-500 w-32 flex-shrink-0">Institute</dt>
          <dd className="font-semibold text-gray-900">{claim.instituteName} ({claim.instituteCode})</dd></div>
        <div className="flex gap-2"><dt className="text-gray-500 w-32 flex-shrink-0">Offer</dt>
          <dd className="font-mono text-xs text-gray-700 self-center">{claim.offerCode}</dd></div>
        {claim.tierLabel && (
          <div className="flex gap-2"><dt className="text-gray-500 w-32 flex-shrink-0">Tier</dt>
            <dd className="font-semibold text-gray-900">{claim.tierLabel}</dd></div>
        )}
        {claim.batchCode && (
          <div className="flex gap-2"><dt className="text-gray-500 w-32 flex-shrink-0">Qualifying batch</dt>
            <dd className="font-mono text-xs text-gray-700 self-center">{claim.batchCode}</dd></div>
        )}
        <div className="flex gap-2"><dt className="text-gray-500 w-32 flex-shrink-0">Window</dt>
            <dd className="text-gray-700">{claim.periodKey}</dd></div>
        {claim.instituteNote && (
          <div className="flex gap-2"><dt className="text-gray-500 w-32 flex-shrink-0">Institute note</dt>
            <dd className="text-gray-700">{claim.instituteNote}</dd></div>
        )}
        <div className="flex gap-2"><dt className="text-gray-500 w-32 flex-shrink-0">Claimed</dt>
            <dd className="text-gray-700">
              {new Date(claim.createdAt).toLocaleString('en-IN')}</dd></div>
      </dl>
      <label className="block">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
          {isReject ? 'Rejection reason (required)' : isFulfil ? 'Fulfilment note (what was delivered)' : 'Review note'}
        </span>
        <textarea className="input mt-1.5 resize-none" rows={3} maxLength={1000}
          value={note} onChange={(e) => setNote(e.target.value)}
          placeholder={isFulfil ? 'e.g. Website delivered on …' : 'Optional note for the institute'} />
      </label>
      {isFulfil && (
        <p className="text-xs text-gray-400 mt-2">
          Marking fulfilled tells the institute their reward has been delivered and closes the claim.
        </p>
      )}
    </Modal>
  );
}

export default function AdminOfferClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [pagination, setPagination] = useState({ totalElements: 0, totalPages: 0 });
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [action, setAction] = useState(null);  // { claim, action }
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await listOfferClaims({ status, page, size: 20 });
      setClaims(res.data?.content ?? []);
      setPagination({
        totalElements: res.data?.totalElements ?? 0,
        totalPages: res.data?.totalPages ?? 0,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, page]);
  useEffect(() => { load(); }, [load]);
  const columns = [
    {
      key: 'institute', header: 'Institute', primary: true,
      render: (c) => (
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate">{c.instituteName}</p>
          <p className="font-mono text-[11px] text-gray-400">{c.instituteCode}</p>
        </div>
      ),
    },
    {
      key: 'offer', header: 'Offer', hideOnMobile: true,
      render: (c) => (
        <div className="min-w-0">
          <p className="text-sm text-gray-900 truncate">{c.offerTitle}</p>
          <p className="text-xs text-gray-400">
            {c.tierLabel ? `${c.tierLabel} · ` : ''}{c.batchCode ?? c.periodKey}
          </p>
        </div>
      ),
    },
    {
      key: 'claimed', header: 'Claimed', hideOnMobile: true,
      render: (c) => (
        <span className="text-xs text-gray-500">
          {new Date(c.createdAt).toLocaleDateString('en-IN')}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions', header: 'Actions', align: 'right',
      render: (c) => (
        <div className="flex gap-2.5 justify-end items-center">
          {c.status === 'PENDING' && (
            <>
              <button onClick={() => setAction({ claim: c, action: 'APPROVE' })}
                className="text-xs text-green-600 hover:underline font-bold">Approve</button>
              <button onClick={() => setAction({ claim: c, action: 'REJECT' })}
                className="text-xs text-red-600 hover:underline font-medium">Reject</button>
            </>
          )}
          {c.status === 'APPROVED' && (
            <button onClick={() => setAction({ claim: c, action: 'FULFIL' })}
              className="text-xs text-primary-600 hover:underline font-bold">Mark fulfilled</button>
          )}
          {(c.status === 'FULFILLED' || c.status === 'REJECTED') && (
            <span className="text-xs text-gray-400">
              {c.fulfilledAt ? new Date(c.fulfilledAt).toLocaleDateString('en-IN')
                : c.reviewedAt ? new Date(c.reviewedAt).toLocaleDateString('en-IN') : '—'}
            </span>
          )}
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Reward Claims" icon="🎖"
        subtitle="Approve institute reward claims and track fulfilment"
        actions={<Link to="/admin/offers" className="btn-ghost text-sm">← Manage offers</Link>} />
      <Toolbar>
        <FilterPills options={FILTERS} value={status}
          onChange={(v) => { setStatus(v); setPage(0); }} />
      </Toolbar>
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingState rows={5} />
      ) : (
        <DataTable columns={columns} rows={claims} rowKey={(c) => c.id}
          empty={{
            icon: '🎖',
            title: status ? `No ${status.toLowerCase()} claims` : 'No claims yet',
            message: 'Claims appear here as soon as institutes unlock and claim a reward.',
          }} />
      )}
      <Pagination page={page} totalPages={pagination.totalPages} pageSize={20}
        totalElements={pagination.totalElements} onChange={setPage} />
      <ActionModal
        claim={action?.claim}
        action={action?.action}
        open={!!action}
        onClose={() => setAction(null)}
        onDone={() => { setAction(null); load(); }}
      />
    </div>
  );
}
