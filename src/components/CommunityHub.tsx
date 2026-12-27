import { useEffect, useState } from 'react';
import { useCommunity } from '../context/CommunityContext';
import { useI18n } from '../i18n';
import { ShareAchievement } from './ShareAchievement';

export function CommunityHub({ onSignIn }: { onSignIn: () => void }) {
  const {
    settings,
    ready,
    uid,
    account,
    redemptions,
    challenges,
    error,
    busy,
    run,
  } = useCommunity();
  const { formatDate } = useI18n();
  const [title, setTitle] = useState('15-minute friends challenge');
  const [target, setTarget] = useState(5);
  const [days, setDays] = useState(7);
  const [invite, setInvite] = useState(
    () => new URLSearchParams(window.location.search).get('challenge') || ''
  );
  const [notice, setNotice] = useState('');
  const [createdId, setCreatedId] = useState('');
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const today = new Date(clock).toISOString().slice(0, 10);
  const eligible =
    settings.campaign.enabled && settings.campaign.endsAt >= today;
  const inviteUrl = (id: string) =>
    `${window.location.origin}/?mode=site&challenge=${encodeURIComponent(id)}#community`;
  return (
    <section
      id="community"
      className="scroll-mt-20 border-b border-[var(--border-subtle)] px-4 py-10 text-[var(--text-primary)]"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <header>
          <h2 className="font-display text-2xl font-bold">
            Train, connect & earn
          </h2>
          <p>Real shared rewards are separate from this device’s workout XP.</p>
        </header>
        {!ready && (
          <p role="status" className="experience-card">
            Shared services need activation by the site owner. You can browse
            the launch offer; grants, challenges and shopping are not active
            yet.
          </p>
        )}
        {error && (
          <p role="alert" className="experience-card">
            {error}
          </p>
        )}
        {!uid && (
          <button
            type="button"
            className="experience-button"
            onClick={onSignIn}
          >
            Sign in with Google for shared features
          </button>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          <article className="experience-card space-y-3">
            <h3 className="text-xl font-bold">
              {account?.grant
                ? 'Your launch membership'
                : eligible
                  ? `${settings.campaign.months} free months to begin`
                  : 'Membership campaign'}
            </h3>
            {account?.grant ? (
              <p>
                {account.grant.months} months granted. Free access until{' '}
                {formatDate(account.grant.freeUntil)}. Your existing grant stays
                unchanged if the offer changes.
              </p>
            ) : (
              <>
                <p>
                  {eligible
                    ? `Available through ${formatDate(settings.campaign.endsAt)}. One grant per member, including existing members.`
                    : 'No launch campaign is currently open.'}
                </p>
                <button
                  type="button"
                  className="experience-button"
                  disabled={!ready || !uid || busy || !eligible}
                  onClick={async () => {
                    const result = await run('claimCampaign');
                    if (result)
                      setNotice(
                        'Free access recorded. Existing paid subscriptions require a separately confirmed billing adjustment.'
                      );
                  }}
                >
                  Claim launch offer
                </button>
              </>
            )}
            <p className="text-xs text-[var(--text-muted)]">
              No card or automatic charge for this grant. Continuing afterward
              requires an explicit checkout showing the price and first billing
              date. If you already pay, your payment-provider billing date is
              unchanged until the owner confirms an extension.
            </p>
          </article>
          <article className="experience-card space-y-3">
            <h3 className="text-xl font-bold">Partner rewards wallet</h3>
            <p className="text-2xl font-bold">
              {account?.balance ?? 0} spendable points
            </p>
            <p>
              {account?.lifetimePoints ?? 0} lifetime reward points. Spending
              never reduces your workout XP or level.
            </p>
            <p className="text-sm">
              Earn 25 points for a server-timed 15-minute session, once per UTC
              day. Time is recorded by the server; exercise form and physical
              performance are not independently verified.
            </p>
            <p className="text-xs">
              Offers are fulfilled by the site owner/partner. Review terms
              before redeeming. Points do not expire in this version.
            </p>
          </article>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {settings.offers
            .filter((o) => o.enabled && o.expiresAt >= today)
            .map((o) => (
              <article key={o.id} className="experience-card space-y-3">
                <p className="text-xs">Partner reward · {o.partner}</p>
                <h3 className="font-bold">{o.title}</h3>
                <p>
                  {o.cost} points · expires {formatDate(o.expiresAt)}
                </p>
                <p className="whitespace-pre-wrap text-sm">{o.terms}</p>
                <button
                  type="button"
                  className="experience-button"
                  disabled={
                    !ready || !uid || busy || (account?.balance || 0) < o.cost
                  }
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Spend ${o.cost} points on ${o.title}? ${o.terms}`
                      )
                    )
                      return;
                    const result = await run('redeem', {
                      offerId: o.id,
                      requestId: crypto.randomUUID(),
                    });
                    if (result)
                      setNotice(
                        'Redemption requested. Track fulfillment below.'
                      );
                  }}
                >
                  Redeem
                </button>
              </article>
            ))}
        </div>
        {!settings.offers.some((o) => o.enabled && o.expiresAt >= today) && (
          <p>
            No partner offers yet. No points can be spent until a real offer and
            its terms are published.
          </p>
        )}
        {redemptions.length > 0 && (
          <div className="experience-card space-y-2">
            <h3 className="font-bold">Redemption history</h3>
            {redemptions.map((r) => (
              <div
                key={r.id}
                className="border-t border-[var(--border-subtle)] pt-2"
              >
                <p>
                  {r.title} · {r.cost} points · {r.status} ·{' '}
                  {formatDate(r.createdAt)}
                </p>
                <p className="text-sm">{r.terms}</p>
                {r.fulfillment && <p>{r.fulfillment}</p>}
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          <form
            className="experience-card space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const result = await run<{ id: string }>('createChallenge', {
                title,
                target,
                days,
              });
              if (result) {
                setInvite(result.id);
                setCreatedId(result.id);
                setNotice('Challenge created. Share its invitation link.');
              }
            }}
          >
            <h3 className="text-xl font-bold">
              Create a real friend challenge
            </h3>
            <label className="block">
              Title
              <input
                className="experience-input"
                maxLength={100}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="block">
              Session goal
              <input
                className="experience-input"
                type="number"
                min={1}
                max={7}
                required
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </label>
            <label className="block">
              Duration in days
              <input
                className="experience-input"
                type="number"
                min={1}
                max={30}
                required
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              />
            </label>
            <p className="text-xs">
              Starts immediately. One point per server-timed session, up to one
              per UTC day. Only sessions started after creation count; ties are
              draws. Invite holders may join (up to 20). Scores use anonymous
              participant numbers, not names.
            </p>
            <button
              className="experience-button"
              disabled={!ready || !uid || busy}
            >
              Create challenge
            </button>
          </form>
          <div className="experience-card space-y-3">
            <h3 className="text-xl font-bold">Join an invitation</h3>
            <label className="block">
              Challenge ID
              <input
                className="experience-input"
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="experience-button"
              disabled={!ready || !uid || busy || !invite}
              onClick={async () => {
                if (await run('joinChallenge', { id: invite }))
                  setNotice(
                    'Joined. Your friends cannot see your name or health information.'
                  );
              }}
            >
              Join challenge
            </button>
            {createdId && (
              <ShareAchievement
                text="I created a calathltx challenge. Compete against me!"
                url={inviteUrl(createdId)}
                label="Share invitation"
              />
            )}
          </div>
        </div>
        {challenges.map((c) => {
          const ended = clock >= c.endsAt,
            score = c.scores[uid || ''] || 0;
          const won =
            ended &&
            c.members.length > 1 &&
            score >= c.target &&
            c.members.every((id) => id === uid || score > (c.scores[id] || 0));
          return (
            <article className="experience-card space-y-3" key={c.id}>
              <h3 className="text-xl font-bold">{c.title}</h3>
              <p>
                {formatDate(new Date(c.startsAt).toISOString())} –{' '}
                {formatDate(new Date(c.endsAt).toISOString())} · Goal:{' '}
                {c.target} · {ended ? 'Ended' : 'Open'}
              </p>
              <ul>
                {c.members.map((id, i) => (
                  <li key={id}>
                    {id === uid ? 'You' : `Participant ${i + 1}`}:{' '}
                    {c.scores[id] || 0} sessions
                  </li>
                ))}
              </ul>
              <p>
                {won
                  ? 'You won!'
                  : ended
                    ? 'Final scores — a win requires a unique highest score and the goal.'
                    : 'Final results are available after the challenge ends.'}
              </p>
              <ShareAchievement
                text={
                  won
                    ? 'I won my calathltx challenge against my friends!'
                    : `Join my calathltx challenge: ${c.target} × 15-minute sessions. Compete against me!`
                }
                url={inviteUrl(c.id)}
                label={won ? 'Share win' : 'Share challenge'}
              />
            </article>
          );
        })}
        {settings.sponsors
          .filter((s) => s.enabled && s.startsAt <= today && s.endsAt >= today)
          .map((s) => (
            <aside key={s.id} className="experience-card">
              <p className="text-xs uppercase tracking-widest">
                Paid sponsorship · {s.name}
              </p>
              <p className="my-2">{s.message}</p>
              <a
                className="font-bold underline"
                href={s.url}
                target="_blank"
                rel="sponsored noopener noreferrer"
              >
                Visit sponsor
              </a>
            </aside>
          ))}
        <p role="status">{notice}</p>
      </div>
    </section>
  );
}
