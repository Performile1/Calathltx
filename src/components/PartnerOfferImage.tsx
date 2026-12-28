import { useState } from 'react';
import { isMediaUrl } from '../utils/exerciseMedia';
export function PartnerOfferImage({ url, alt }: { url?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!url || !isMediaUrl(url) || failed) return null;
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      width={640}
      height={400}
      className="aspect-[8/5] w-full rounded-xl bg-[var(--bg-subtle)] object-contain"
      onError={() => setFailed(true)}
    />
  );
}
