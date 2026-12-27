import { useCommunity } from '../context/CommunityContext';
import { useI18n } from '../i18n';
import type { Sponsor } from '../types/community';
import {
  sponsorsForPlacement,
  type SponsorPlacement,
} from '../utils/sponsorPlacement';
export function SponsorBanner({
  sponsor,
  swedish,
}: {
  sponsor: Sponsor;
  swedish: boolean;
}) {
  return (
    <aside className="experience-card">
      <p className="text-xs uppercase tracking-widest">
        {swedish ? 'Betalt sponsorsamarbete' : 'Paid sponsorship'} ·{' '}
        {sponsor.name}
      </p>
      <p className="my-2">{sponsor.message}</p>
      <a
        className="font-bold underline"
        href={sponsor.url}
        target="_blank"
        rel="sponsored noopener noreferrer"
      >
        {swedish ? 'Besök sponsorn' : 'Visit sponsor'}
      </a>
    </aside>
  );
}
export function SponsorBanners({ placement }: { placement: SponsorPlacement }) {
  const { settings } = useCommunity();
  const { locale } = useI18n();
  const sponsors = sponsorsForPlacement(settings.sponsors, placement);
  if (!sponsors.length) return null;
  return (
    <div className="mx-auto grid max-w-6xl gap-3 px-4 py-5 sm:px-6 lg:px-8">
      {sponsors.map((s) => (
        <SponsorBanner key={s.id} sponsor={s} swedish={locale === 'sv'} />
      ))}
    </div>
  );
}
