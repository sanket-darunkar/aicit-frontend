import { useEffect, useState } from 'react';

/**
 * LazyPhotoThumb — shows a small passport-photo thumbnail with a shared
 * module-level object-URL cache, so re-renders and pagination never refetch
 * a photo the admin has already seen.
 *
 * Props:
 *   fetcher () => Promise<Blob>   — API call returning the thumbnail blob
 *   enabled boolean               — fetch only when true (e.g. cert.hasPhoto)
 *   alt string
 *   size 'sm' | 'md'              — row thumbnail vs. detail preview
 */

const urlCache = new Map();   // cacheKey -> objectURL

export function revokeNothing() { /* object URLs live for the session; images are ~5 KB */ }

export default function LazyPhotoThumb({ fetcher, cacheKey, enabled = true, alt = 'Student photo', size = 'sm' }) {
  const [url, setUrl] = useState(() => (enabled && cacheKey && urlCache.has(cacheKey))
    ? urlCache.get(cacheKey) : null);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!enabled || !fetcher || !cacheKey) return undefined;
    if (urlCache.has(cacheKey)) { setUrl(urlCache.get(cacheKey)); return undefined; }

    let cancelled = false;
    setUrl(null); setTried(false);
    fetcher()
      .then((blob) => {
        if (cancelled || !blob || blob.size === 0) return;
        const objectUrl = URL.createObjectURL(blob);
        urlCache.set(cacheKey, objectUrl);
        setUrl(objectUrl);
      })
      .catch(() => { if (!cancelled) setTried(true); });
    return () => { cancelled = true; };
  }, [cacheKey, enabled]);   // fetcher intentionally excluded — stable per usage

  if (!enabled) {
    return (
      <div className={`rounded border border-red-200 bg-red-50 flex flex-col items-center justify-center text-red-400
        ${size === 'sm' ? 'w-8 h-10' : 'w-16 h-20'}`} title="No photo on file">
        <span className="text-[9px] font-semibold leading-tight text-center">NO<br />PHOTO</span>
      </div>
    );
  }
  if (url) {
    return (
      <img src={url} alt={alt} loading="lazy" decoding="async"
        className={`object-cover rounded border border-gray-200 bg-white ${size === 'sm' ? 'w-8 h-10' : 'w-16 h-20'}`} />
    );
  }
  if (tried) {
    return (
      <div className={`rounded border border-amber-200 bg-amber-50 flex items-center justify-center
        ${size === 'sm' ? 'w-8 h-10' : 'w-16 h-20'}`} title="Photo unavailable">
        <span className="text-[9px] text-amber-500">⚠</span>
      </div>
    );
  }
  return (
    <div className={`rounded border border-gray-100 bg-gray-100 animate-pulse
      ${size === 'sm' ? 'w-8 h-10' : 'w-16 h-20'}`} />
  );
}
