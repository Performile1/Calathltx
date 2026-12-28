import type { Sponsor } from '../types/community';
export function SponsorAffiliateFields({
  sponsor,
  onChange,
}: {
  sponsor: Sponsor;
  onChange: (url: string) => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] p-3">
      <label className="block text-sm">
        Affiliate link (HTTPS, optional)
        <input
          className="experience-input"
          type="url"
          maxLength={2000}
          value={sponsor.affiliateUrl ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://partner.example/product?ref=your-id"
        />
      </label>
      <p className="text-xs">
        If set, Visit sponsor opens this affiliate URL instead of Destination.
        Query/tracking parameters are preserved. An affiliate commission
        disclosure is shown automatically, alongside Paid sponsorship. Leave
        empty to use the normal destination. Save shared settings to publish.
      </p>
      <p className="text-xs">
        Use only a partner-approved link. Do not include credentials or private
        member details. This does not create an affiliate account, shorten links
        or track commissions.
      </p>
    </div>
  );
}
