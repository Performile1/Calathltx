export function text(value, max = 200) {
  if (typeof value !== 'string' || !value.trim() || value.length > max)
    throw new Error('Invalid text');
  return value.trim();
}
export function integer(value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max)
    throw new Error('Invalid number');
  return value;
}
export function date(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw new Error('Invalid date');
  return value;
}
export function httpsUrl(value) {
  const u = new URL(text(value, 2000));
  if (u.protocol !== 'https:' || u.username || u.password)
    throw new Error('Use an HTTPS URL without credentials');
  return u.href;
}
export function addMonths(iso, months) {
  const d = new Date(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)
  ).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString();
}
function optionalImageAlt(value) {
  if (typeof value !== 'string' || value.length > 300)
    throw new Error('Image alt text must be at most 300 characters');
  return value.trim();
}
export function validateSettings(input) {
  const c = input.campaign;
  const array = (a) => {
    if (!Array.isArray(a) || a.length > 50)
      throw new Error('At most 50 entries');
    return a;
  };
  const unique = (a, key) => {
    if (new Set(a.map((x) => x[key])).size !== a.length)
      throw new Error('Duplicate ID');
    return a;
  };
  const settings = {
    campaign: {
      id: text(c.id, 80),
      enabled: c.enabled === true,
      months: integer(c.months, 1, 12),
      endsAt: date(c.endsAt),
    },
    sponsors: unique(
      array(input.sponsors).map((s) => {
        const startsAt = date(s.startsAt),
          endsAt = date(s.endsAt);
        if (endsAt < startsAt) throw new Error('Sponsor end precedes start');
        if (
          s.placement !== undefined &&
          ![
            'community',
            'after-hero',
            'before-exercises',
            'before-membership',
          ].includes(s.placement)
        )
          throw new Error('Invalid sponsor placement');
        return {
          id: text(s.id, 80),
          name: text(s.name, 100),
          message: text(s.message, 300),
          url: httpsUrl(s.url || s.affiliateUrl),
          ...(s.affiliateUrl === undefined
            ? {}
            : {
                affiliateUrl:
                  s.affiliateUrl === '' ? '' : httpsUrl(s.affiliateUrl),
              }),
          ...(s.placement === undefined ? {} : { placement: s.placement }),
          startsAt,
          endsAt,
          enabled: s.enabled === true,
        };
      }),
      'id'
    ),
    offers: unique(
      array(input.offers).map((o) => ({
        id: text(o.id, 80),
        ...(o.imageUrl === undefined
          ? {}
          : { imageUrl: o.imageUrl === '' ? '' : httpsUrl(o.imageUrl) }),
        ...(o.imageAlt === undefined
          ? {}
          : { imageAlt: optionalImageAlt(o.imageAlt) }),
        partner: text(o.partner, 100),
        title: text(o.title),
        cost: integer(o.cost, 1, 100000),
        terms: text(o.terms, 2000),
        expiresAt: date(o.expiresAt),
        enabled: o.enabled === true,
      })),
      'id'
    ),
    videos: unique(
      array(input.videos).map((v) => {
        if (!/^[a-zA-Z0-9_-]{11}$/.test(v.youtubeId))
          throw new Error('Invalid YouTube video ID');
        return {
          exerciseId: text(v.exerciseId, 80),
          youtubeId: v.youtubeId,
          reviewer: text(v.reviewer, 120),
          reviewedAt: date(v.reviewedAt),
        };
      }),
      'exerciseId'
    ),
  };
  return settings;
}
export function canClaim(campaign, today, previous) {
  return campaign.enabled && campaign.endsAt >= today && !previous;
}
export function winner(challenge, uid, now) {
  if (now < challenge.endsAt || !challenge.members.includes(uid)) return false;
  const score = challenge.scores[uid] || 0;
  return (
    challenge.members.length > 1 &&
    score >= challenge.target &&
    challenge.members.every(
      (id) => id === uid || score > (challenge.scores[id] || 0)
    )
  );
}
