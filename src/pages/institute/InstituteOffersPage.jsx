import React, { useState, useEffect, useCallback } from 'react';
import {
  PageHeader, Modal, StatusBadge, ErrorBanner, LoadingState, EmptyState,
} from '../../components/ui/index.js';
import {
  listOffers, claimOffer, listMyOfferClaims, offerBannerUrl,
} from '../../services/instituteService.js';

// ── Small pieces ──────────────────────────────────────────────
/** Live countdown to the launch date; re-renders every minute. */
function LaunchCountdown({ startsOn }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const launch = new Date(`${startsOn}T00:00:00`);
  const ms = launch.getTime() - now;
  if (ms <= 0) {
    return <span className="text-xs font-bold text-trust-600">Launching today</span>;
  }
  const days = Math.ceil(ms / 86_400_000);
  const label = days === 1 ? '1 day' : `${days} days`;
  return (
    <span className="text-xs font-bold text-gold-700">
      Launches in {label}
    </span>
  );
}

function ProgressBar({ progress, threshold, muted = false }) {
  const pct = Math.min(100, Math.round(((progress ?? 0) / (threshold || 1)) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs font-semibold text-gray-500">
          Progress · {progress ?? 0} / {threshold}
        </span>
        <span className={`text-xs font-bold ${pct >= 100 ? 'text-trust-600' : 'text-gray-400'}`}>
          {pct}%
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-surface-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            muted
              ? 'bg-gradient-to-r from-gold-400 to-gold-500'
              : pct >= 100
                ? 'bg-gradient-to-r from-emerald-500 to-trust-500'
                : 'bg-gradient-to-r from-primary-500 to-primary-600'
          }`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={progress ?? 0}
          aria-valuemin={0}
          aria-valuemax={threshold}
        />
      </div>
    </div>
  );
}

function ClaimTimeline({ claim }) {
  const steps = [
    { key: 'PENDING',     label: 'Claimed',       at: claim.createdAt },
    { key: 'APPROVED',    label: 'Approved',      at: claim.reviewedAt },
    { key: 'FULFILLED',   label: 'Reward delivered', at: claim.fulfilledAt },
  ];
  const order = { PENDING: 0, APPROVED: 1, REJECTED: 1, FULFILLED: 2 };
  const current = order[claim.status] ?? 0;
  const rejected = claim.status === 'REJECTED';
  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:gap-0 sm:items-center">
      {steps.map((s, i) => {
        const done = !rejected && i <= current;
        return (
          <React.Fragment key={s.key}>
            <div className="flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px]
                font-bold flex-shrink-0 ${done ? 'bg-trust-500 text-white' : 'bg-surface-100 text-gray-400'}`}>
                {done ? '✓' : i + 1}
              </span>
              <span className={`text-xs font-semibold ${done ? 'text-gray-800' : 'text-gray-400'}`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`hidden sm:block flex-1 h-0.5 mx-2 ${i < current && !rejected ? 'bg-trust-400' : 'bg-surface-100'}`} />
            )}
          </React.Fragment>
        );
      })}
      {rejected && (
        <div className="sm:ml-4">
          <StatusBadge status="REJECTED" />
        </div>
      )}
    </div>
  );
}

const REWARD_ICON = {
  FREE_WEBSITE: '🌐', MEMENTO: '🏆', RECOGNITION: '🎖', CUSTOM: '🎁',
};
const METRIC_LABEL = {
  BATCH_SIZE: 'Single batch volume',
  MONTHLY_CERTIFICATES: 'Calendar-month volume',
  ANNUAL_CERTIFICATES: 'Calendar-year volume',
  REFERRALS: 'Referrals',
  CUSTOM: 'Special program',
};

function OfferCard({ view, onClaim }) {
  const { offer, eligible, upcoming, progress, claim, eligibilityRule, qualifyingBatchCode } = view;
  const claimed = !!claim;
  const launchLabel = offer.startsOn
    ? new Date(offer.startsOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;
  return (
    <article className={`bg-white rounded-2xl shadow-card ring-1 overflow-hidden flex flex-col
                        transition-shadow hover:shadow-lift
                        ${upcoming ? 'ring-gold-300/70' : 'ring-surface-200/60'}`}>
      {offer.hasBanner && (
        <img src={offerBannerUrl(offer.id)} alt={offer.title}
          loading="lazy" className="w-full h-36 sm:h-44 object-cover" />
      )}
      <div className="p-5 flex flex-col gap-4 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-2xl leading-none" aria-hidden>{REWARD_ICON[offer.rewardType] ?? '🎁'}</span>
              <h3 className="text-base font-heading font-bold text-primary-900">{offer.title}</h3>
            </div>
            {offer.tagline && <p className="text-sm text-gray-500 mt-1">{offer.tagline}</p>}
          </div>
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap
            ${upcoming ? 'bg-gold-50 text-gold-700 ring-1 ring-gold-300'
              : eligible ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
              : 'bg-surface-100 text-gray-500'}`}>
            {upcoming ? '◷ Coming Soon' : eligible ? '● Unlocked' : 'In progress'}
          </span>
        </div>
        {upcoming && offer.startsOn && (
          <div className="rounded-xl bg-gradient-to-br from-gold-50 to-primary-50 p-3
                          flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-xs font-bold text-gold-800 uppercase tracking-wide">Launch date</p>
              <p className="text-sm font-bold text-primary-900 mt-0.5">{launchLabel}</p>
            </div>
            <LaunchCountdown startsOn={offer.startsOn} />
          </div>
        )}
        {offer.rewardTitle && (
          <div className="rounded-xl bg-gradient-to-br from-primary-50 to-gold-50 p-3">
            <p className="text-xs font-bold text-primary-800 uppercase tracking-wide">Reward</p>
            <p className="text-sm font-semibold text-primary-900 mt-0.5">{offer.rewardTitle}</p>
            {offer.rewardDescription && (
              <p className="text-xs text-gray-600 mt-1">{offer.rewardDescription}</p>
            )}
          </div>
        )}
        {Array.isArray(offer.tiers) && offer.tiers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {offer.tiers.map((t) => (
              <div key={t.label} className="rounded-xl border border-surface-200 p-3">
                <p className="text-xs font-bold text-primary-700">{t.label}</p>
                {t.value && <p className="text-sm font-bold text-gray-900 mt-0.5">{t.value}</p>}
                {t.description && <p className="text-xs text-gray-500 mt-1">{t.description}</p>}
              </div>
            ))}
          </div>
        )}
        {offer.description && (
          <p className="text-sm text-gray-600 leading-relaxed">{offer.description}</p>
        )}
        <div className="rounded-xl bg-surface-50 p-3">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
            Eligibility · {METRIC_LABEL[offer.metric] ?? offer.metric}
          </p>
          <p className="text-sm text-gray-700 mt-1">{eligibilityRule}</p>
          {qualifyingBatchCode && (
            <p className="text-xs text-gray-500 mt-1.5 font-mono">
              Qualifying batch: {qualifyingBatchCode}
            </p>
          )}
        </div>
        {offer.metric === 'BATCH_SIZE' ? (
          !eligible && !claimed && (
            <div className={`rounded-xl border p-3 ${upcoming
              ? 'border-gold-200 bg-gold-50/50' : 'border-surface-200 bg-surface-50'}`}>
              <p className="text-xs font-bold text-primary-800 uppercase tracking-wide">
                Single-order eligibility
              </p>
              <p className="text-sm font-semibold text-gray-800 mt-1">
                Place a single order of {offer.threshold} certificates to unlock your
                {offer.rewardType === 'FREE_WEBSITE'
                  ? ' FREE institute website'
                  : ` ${offer.rewardTitle ?? 'reward'}`}.
              </p>
              {progress != null && progress > 0 && (
                <p className="text-xs text-gray-600 mt-1">
                  Largest single order so far: <strong>{progress}</strong> certificate
                  {progress === 1 ? '' : 's'} (in one batch).
                </p>
              )}
              <p className="text-[11px] text-gray-400 mt-1.5">
                Certificates are not combined across multiple applications or batches.
                The order must be paid in full at the offer rate.
              </p>
            </div>
          )
        ) : (
          progress != null && !eligible && !claimed && (
            <ProgressBar progress={progress} threshold={offer.threshold} muted={upcoming} />
          )
        )}
        {upcoming && (
          <div className="rounded-xl border border-gold-200 bg-gold-50/50 px-3 py-2.5
                          text-xs font-semibold text-gold-800 text-center" role="note">
            Claims open automatically on {launchLabel} — reach the target to unlock instantly.
          </div>
        )}
        {eligible && !claimed && (
          <button
            onClick={() => onClaim(offer)}
            className="btn-primary w-full text-sm">
            Claim this reward
          </button>
        )}
        {claimed && (
          <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-xs font-bold text-primary-800 uppercase tracking-wide">
                Your claim{claim.tierLabel ? ` · ${claim.tierLabel}` : ''}
              </p>
              <StatusBadge status={claim.status} />
            </div>
            <ClaimTimeline claim={claim} />
            {claim.reviewNote && (
              <p className="text-xs text-gray-600">AICIT note: {claim.reviewNote}</p>
            )}
          </div>
        )}
        {offer.termsAndConditions && (
          <details className="text-xs text-gray-500">
            <summary className="cursor-pointer font-semibold text-gray-600
                                 hover:text-primary-700">Terms &amp; conditions</summary>
            <p className="mt-1.5 leading-relaxed whitespace-pre-line">{offer.termsAndConditions}</p>
          </details>
        )}
      </div>
    </article>
  );
}

// ── Claim modal (tier selection + note) ───────────────────────
function ClaimModal({ offer, open, onClose, onDone }) {
  const [tier, setTier] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (open) { setTier(offer?.tiers?.[0]?.label ?? ''); setNote(''); setError(null); }
  }, [open, offer]);
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const payload = {};
      if (offer?.tiers?.length) payload.tierLabel = tier;
      if (note.trim()) payload.note = note.trim();
      await claimOffer(offer.id, payload);
      onDone();
    } catch (err) {
      setError(err.response?.data?.message ?? err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Claim reward"
      subtitle={offer?.title}
      footer={
        <>
          <button onClick={onClose} className="btn-ghost text-sm" disabled={busy}>Cancel</button>
          <button onClick={submit} className="btn-primary text-sm" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit claim'}
          </button>
        </>
      }>
      {error && <ErrorBanner message={error} />}
      {offer?.tiers?.length > 0 && (
        <fieldset className="mb-4">
          <legend className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
            Choose your reward tier
          </legend>
          <div className="space-y-2">
            {offer.tiers.map((t) => (
              <label key={t.label}
                className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors
                  ${tier === t.label ? 'border-primary-400 bg-primary-50/60' : 'border-surface-200 hover:bg-surface-50'}`}>
                <input type="radio" name="tier" value={t.label}
                  checked={tier === t.label} onChange={() => setTier(t.label)}
                  className="mt-1 accent-primary-600" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-gray-900">
                    {t.label}{t.value ? ` — ${t.value}` : ''}
                  </span>
                  {t.description && (
                    <span className="block text-xs text-gray-500 mt-0.5">{t.description}</span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="block">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Note (optional)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000}
          placeholder="Anything the AICIT team should know…"
          className="input mt-1.5 resize-none" />
      </label>
      <p className="text-xs text-gray-400 mt-3">
        Eligibility is re-verified on the server when you submit. Claims are reviewed by AICIT
        before the reward is delivered.
      </p>
    </Modal>
  );
}

// ── Page ──────────────────────────────────────────────────────
export default function InstituteOffersPage() {
  const [views, setViews] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [claiming, setClaiming] = useState(null); // offer being claimed
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [offersRes, claimsRes] = await Promise.all([listOffers(), listMyOfferClaims()]);
      setViews(offersRes.data ?? []);
      setClaims(claimsRes.data ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const unlocked = views.filter((v) => v.eligible || v.claim).length;
  const upcoming = views.filter((v) => v.upcoming).length;
  const running = views.length - upcoming;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Offers & Rewards" icon="🎁"
        subtitle={
          loading ? 'Loading your offers…'
            : `${running} running · ${upcoming} coming soon · ${unlocked} unlocked`
        }
      />
      {error && <ErrorBanner message={error} onRetry={load} />}
      {loading ? (
        <LoadingState label="Computing your eligibility…" />
      ) : views.length === 0 ? (
        <EmptyState icon="🎁" title="No live offers"
          message="There are no reward programs running right now. Check back soon." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {views.map((v) => (
            <OfferCard key={v.offer.id} view={v} onClaim={setClaiming} />
          ))}
        </div>
      )}
      {claims.length > 0 && (
        <section className="bg-white rounded-2xl shadow-card ring-1 ring-surface-200/60 overflow-hidden">
          <header className="px-5 py-4 border-b border-surface-100">
            <h2 className="text-sm font-heading font-bold text-primary-900">
              Reward claim history
            </h2>
          </header>
          <div className="divide-y divide-surface-100">
            {claims.map((c) => (
              <div key={c.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">{c.offerTitle}</p>
                  <p className="text-xs text-gray-500">
                    Claimed {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    {c.tierLabel ? ` · ${c.tierLabel}` : ''}
                    {c.batchCode ? ` · ${c.batchCode}` : ''}
                    {c.periodKey && !c.batchCode ? ` · ${c.periodKey}` : ''}
                  </p>
                  {c.fulfilmentNote && (
                    <p className="text-xs text-gray-500 mt-0.5">Fulfilment: {c.fulfilmentNote}</p>
                  )}
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        </section>
      )}
      <ClaimModal
        offer={claiming}
        open={!!claiming}
        onClose={() => setClaiming(null)}
        onDone={() => { setClaiming(null); load(); }}
      />
    </div>
  );
}
