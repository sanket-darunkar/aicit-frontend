import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PageHeader, DataTable, Pagination, StatusBadge, Modal, ErrorBanner,
  LoadingState,
} from '../../components/ui/index.js';
import {
  listOffers, createOffer, updateOffer, setOfferStatus,
  uploadOfferBanner, deleteOfferBanner, offerBannerUrl,
} from '../../services/adminService.js';

const METRICS = [
  { value: 'BATCH_SIZE',            label: 'Single batch volume (threshold = certs in one paid batch)' },
  { value: 'MONTHLY_CERTIFICATES', label: 'Calendar-month volume (threshold = eligible certs in a month)' },
  { value: 'ANNUAL_CERTIFICATES',  label: 'Calendar-year volume' },
  { value: 'REFERRALS',            label: 'Referrals (informational — no auto metric yet)' },
  { value: 'CUSTOM',               label: 'Custom program (informational)' },
];
const REWARD_TYPES = [
  { value: 'FREE_WEBSITE', label: 'Free website' },
  { value: 'MEMENTO',      label: 'Memento / award' },
  { value: 'RECOGNITION',  label: 'Recognition' },
  { value: 'CUSTOM',       label: 'Custom' },
];
const STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED'];

const emptyForm = () => ({
  code: '', title: '', tagline: '', description: '', termsAndConditions: '',
  metric: 'BATCH_SIZE', threshold: 100, discountUnitPrice: '', rewardType: 'CUSTOM',
  rewardTitle: '', rewardDescription: '', tiers: [],
  status: 'DRAFT', startsOn: '', endsOn: '',
});

function tiersToJson(tiers) {
  const clean = tiers
    .filter((t) => (t.label ?? '').trim())
    .map((t) => ({
      label: t.label.trim(),
      value: (t.value ?? '').trim(),
      description: (t.description ?? '').trim(),
    }));
  return clean.length ? JSON.stringify(clean) : null;
}
function formFromOffer(o) {
  return {
    code: o.code, title: o.title, tagline: o.tagline ?? '', description: o.description ?? '',
    termsAndConditions: o.termsAndConditions ?? '',
    metric: o.metric, threshold: o.threshold,
    discountUnitPrice: o.discountUnitPrice ?? '',
    rewardType: o.rewardType, rewardTitle: o.rewardTitle ?? '',
    rewardDescription: o.rewardDescription ?? '',
    tiers: (o.tiers ?? []).map((t) => ({ label: t.label ?? '', value: t.value ?? '', description: t.description ?? '' })),
    status: o.status, startsOn: o.startsOn ?? '', endsOn: o.endsOn ?? '',
  };
}

// ── Offer form modal ──────────────────────────────────────────
function OfferFormModal({ editing, open, onClose, onSaved }) {
  const isEdit = !!editing?.id;
  const [form, setForm] = useState(emptyForm);
  const [bannerFile, setBannerFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (open) {
      setForm(isEdit ? formFromOffer(editing) : emptyForm());
      setBannerFile(null); setError(null);
    }
  }, [open, editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setTier = (i, k) => (e) => setForm((f) => ({
    ...f, tiers: f.tiers.map((t, j) => (j === i ? { ...t, [k]: e.target.value } : t)),
  }));
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const body = {
        ...form,
        threshold: Number(form.threshold),
        discountUnitPrice: form.discountUnitPrice === '' ? null : Number(form.discountUnitPrice),
        startsOn: form.startsOn || null,
        endsOn: form.endsOn || null,
        tiersJson: tiersToJson(form.tiers),
      };
      const saved = isEdit ? await updateOffer(editing.id, body) : await createOffer(body);
      if (bannerFile) await uploadOfferBanner(saved.data.id, bannerFile);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message ?? err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} size="xl"
      title={isEdit ? `Edit offer — ${editing.code}` : 'Create reward offer'}
      subtitle="Eligibility rules, schedule, price and reward are pure data — institutes see it instantly once ACTIVE.">
      {error && <ErrorBanner message={error} />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Code (unique, UPPERCASE)</span>
          <input className="input mt-1" value={form.code} onChange={set('code')}
            placeholder="DIGITAL_GROWTH_2027" maxLength={60} />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Title</span>
          <input className="input mt-1" value={form.title} onChange={set('title')}
            placeholder="Digital Institute Growth Program" maxLength={200} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Tagline</span>
          <input className="input mt-1" value={form.tagline} onChange={set('tagline')}
            placeholder="Apply for 200 certificates at ₹100 each — get a free website" maxLength={300} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Description</span>
          <textarea className="input mt-1 resize-none" rows={4} value={form.description}
            onChange={set('description')} />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Eligibility metric</span>
          <select className="input mt-1" value={form.metric} onChange={set('metric')}>
            {METRICS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Threshold</span>
          <input type="number" min={1} className="input mt-1" value={form.threshold}
            onChange={set('threshold')} />
        </label>
        {form.metric === 'BATCH_SIZE' && (
          <label className="block">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
              Offer ₹ / certificate (blank = standard ₹250)
            </span>
            <input type="number" min={1} step="0.01" className="input mt-1"
              value={form.discountUnitPrice} onChange={set('discountUnitPrice')}
              placeholder="e.g. 100" />
          </label>
        )}
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Reward type</span>
          <select className="input mt-1" value={form.rewardType} onChange={set('rewardType')}>
            {REWARD_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Reward title</span>
          <input className="input mt-1" value={form.rewardTitle} onChange={set('rewardTitle')}
            placeholder="Free Institute Website" maxLength={200} />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Status</span>
          <select className="input mt-1" value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Reward description</span>
          <textarea className="input mt-1 resize-none" rows={2} value={form.rewardDescription}
            onChange={set('rewardDescription')} />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Starts on (inclusive)</span>
          <input type="date" className="input mt-1" value={form.startsOn} onChange={set('startsOn')} />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Ends on (optional)</span>
          <input type="date" className="input mt-1" value={form.endsOn} onChange={set('endsOn')} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Terms &amp; conditions</span>
          <textarea className="input mt-1 resize-none" rows={3} value={form.termsAndConditions}
            onChange={set('termsAndConditions')} />
        </label>
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
              Reward tiers (e.g. Standard ₹20,000 / Premium ₹22,500)
            </span>
            <button type="button" onClick={() => setForm((f) => ({
              ...f, tiers: [...f.tiers, { label: '', value: '', description: '' }],
            }))} className="text-xs text-primary-600 hover:underline font-bold">
              + Add tier
            </button>
          </div>
          <div className="space-y-2">
            {form.tiers.map((t, i) => (
              <div key={i} className="flex flex-col sm:flex-row gap-2 items-stretch">
                <input className="input sm:w-36" placeholder="Label (STANDARD)"
                  value={t.label} onChange={setTier(i, 'label')} maxLength={60} />
                <input className="input sm:w-32" placeholder="Value (₹20,000)"
                  value={t.value} onChange={setTier(i, 'value')} />
                <input className="input flex-1" placeholder="Description shown on the card"
                  value={t.description} onChange={setTier(i, 'description')} />
                <button type="button"
                  onClick={() => setForm((f) => ({ ...f, tiers: f.tiers.filter((_, j) => j !== i) }))}
                  className="btn-ghost text-xs text-red-600 border-red-200 whitespace-nowrap">
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
            Banner image (optional, max 2 MB)
          </span>
          <input type="file" accept="image/*" className="input mt-1 py-1.5"
            onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)} />
          {isEdit && !bannerFile && editing.hasBanner && (
            <span className="flex items-center gap-2 mt-2 text-xs text-gray-500">
              Current banner: <img src={offerBannerUrl(editing.id)} alt=""
                className="h-10 rounded-md object-cover" />
              <button type="button" className="text-red-600 hover:underline font-semibold"
                onClick={async () => { await deleteOfferBanner(editing.id); onSaved(); }}>
                Remove
              </button>
            </span>
          )}
        </label>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={onClose} className="btn-ghost text-sm" disabled={busy}>Cancel</button>
        <button onClick={submit} className="btn-primary text-sm" disabled={busy}>
          {busy ? 'Saving…' : (isEdit ? 'Save changes' : 'Create offer')}
        </button>
      </div>
    </Modal>
  );
}

// ── Page ──────────────────────────────────────────────────────
export default function AdminOffersPage() {
  const [offers, setOffers] = useState([]);
  const [pagination, setPagination] = useState({ totalElements: 0, totalPages: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await listOffers({ page, size: 20 });
      setOffers(res.data?.content ?? []);
      setPagination({
        totalElements: res.data?.totalElements ?? 0,
        totalPages: res.data?.totalPages ?? 0,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);
  useEffect(() => { load(); }, [load]);
  const toggleStatus = async (o, next) => {
    try { await setOfferStatus(o.id, next); load(); }
    catch (err) { setError(err.response?.data?.message ?? err.message); }
  };
  const columns = [
    {
      key: 'title', header: 'Offer', primary: true,
      render: (o) => (
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate" title={o.title}>{o.title}</p>
          <p className="font-mono text-[11px] text-gray-400">{o.code}</p>
        </div>
      ),
    },
    {
      key: 'metric', header: 'Eligibility rule', hideOnMobile: true,
      render: (o) => (
        <span className="text-xs text-gray-600">
          {o.metric === 'BATCH_SIZE'
            ? `${o.threshold}+ certs / batch${o.discountUnitPrice ? ` @ ₹${o.discountUnitPrice}` : ''}`
            : `${o.threshold} ${o.metric === 'MONTHLY_CERTIFICATES' ? 'certs / month'
              : o.metric === 'ANNUAL_CERTIFICATES' ? 'certs / year' : o.metric.toLowerCase()}`}
        </span>
      ),
    },
    {
      key: 'schedule', header: 'Schedule', hideOnMobile: true,
      render: (o) => (
        <span className="text-xs text-gray-600">
          {o.startsOn ? new Date(o.startsOn).toLocaleDateString('en-IN') : '—'}
          {o.endsOn ? ` → ${new Date(o.endsOn).toLocaleDateString('en-IN')}` : ' →'}
        </span>
      ),
    },
    {
      key: 'claims', header: 'Claims', hideOnMobile: true, align: 'center',
      render: (o) => (
        <span className="text-xs">
          <span className="font-bold text-gray-900">{o.claimCount ?? 0}</span>
          {(o.pendingClaims ?? 0) > 0 && (
            <span className="text-amber-600 font-bold"> ({o.pendingClaims} pending)</span>
          )}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'actions', header: 'Actions', align: 'right',
      render: (o) => (
        <div className="flex gap-2.5 justify-end items-center">
          <button onClick={() => { setEditing(o); setShowForm(true); }}
            className="text-xs text-primary-600 hover:underline font-medium">Edit</button>
          {o.status === 'ACTIVE' ? (
            <button onClick={() => toggleStatus(o, 'PAUSED')}
              className="text-xs text-orange-600 hover:underline font-medium">Pause</button>
          ) : (o.status === 'PAUSED' || o.status === 'DRAFT') ? (
            <button onClick={() => toggleStatus(o, 'ACTIVE')}
              className="text-xs text-green-600 hover:underline font-medium">Activate</button>
          ) : null}
          {o.status !== 'ARCHIVED' && (
            <button onClick={() => toggleStatus(o, 'ARCHIVED')}
              className="text-xs text-gray-400 hover:underline font-medium">Archive</button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Offers & Rewards" icon="🎁"
        subtitle={`${pagination.totalElements} offer${pagination.totalElements === 1 ? '' : 's'} · dynamic programs, no code changes`}
        actions={
          <div className="flex gap-2">
            <Link to="/admin/offer-claims" className="btn-ghost text-sm">Review claims</Link>
            <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary text-sm">
              + New Offer
            </button>
          </div>
        } />
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingState rows={5} />
      ) : (
        <DataTable columns={columns} rows={offers} rowKey={(o) => o.id}
          empty={{
            icon: '🎁', title: 'No offers yet',
            message: 'Create your first reward program — eligibility, schedule and rewards are all data-driven.',
          }} />
      )}
      <Pagination page={page} totalPages={pagination.totalPages} pageSize={20}
        totalElements={pagination.totalElements} onChange={setPage} />
      <OfferFormModal
        editing={editing}
        open={showForm}
        onClose={() => setShowForm(false)}
        onDone={() => { setShowForm(false); load(); }}
      />
    </div>
  );
}
