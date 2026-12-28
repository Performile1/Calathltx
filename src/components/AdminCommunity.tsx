import { SponsorAffiliateFields } from './SponsorAffiliateFields';
import { PartnerOfferImageEditor } from './PartnerOfferImageEditor';
import { FirebaseActivationHelp } from './FirebaseActivationHelp';
import { SponsorBanner } from './SponsorBanners';
import {
  SPONSOR_PLACEMENTS,
  SPONSOR_PLACEMENT_LABELS,
  type SponsorPlacement,
} from '../utils/sponsorPlacement';
import { LIFESTYLE_POSTS } from '../data/lifestylePosts';
import { publishPost } from '../services/blog';
import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useCommunity } from '../context/CommunityContext';
import { EXERCISES } from '../data/exercises';
import { useI18n } from '../i18n';
import { CommunitySettings } from '../types/community';

interface QueueItem {
  id: string;
  uid: string;
  requestId: string;
  title: string;
  cost: number;
  partner: string;
}
export function AdminCommunity() {
  const { settings, ready, run, busy, error } = useCommunity();
  const { t, locale } = useI18n();
  const [draft, setDraft] = useState<CommunitySettings>(settings);
  const [notice, setNotice] = useState('');
  const [uploadingOffers, setUploadingOffers] = useState<
    Record<string, boolean>
  >({});
  const offerUploading = Object.values(uploadingOffers).some(Boolean);
  const [metrics, setMetrics] = useState<Record<string, number> | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [billingQueue, setBillingQueue] = useState<
    { uid: string; months: number; requestedAt: string }[]
  >([]);
  const [billingConfirmation, setBillingConfirmation] = useState<
    Record<string, { reference: string; freeUntil: string }>
  >({});
  const [fulfillment, setFulfillment] = useState<Record<string, string>>({});
  useEffect(() => setDraft(settings), [settings]);
  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, 'fulfillmentQueue'),
          where('status', '==', 'requested')
        ),
        (snap) =>
          setQueue(
            snap.docs.map((d) => ({ ...d.data(), id: d.id }) as QueueItem)
          ),
        () =>
          setNotice(
            'Shared admin services need deployment or an authorized administrator.'
          )
      ),
    []
  );
  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, 'billingAdjustments'),
          where('status', '==', 'needs-provider-review')
        ),
        (snap) =>
          setBillingQueue(
            snap.docs.map(
              (d) =>
                d.data() as { uid: string; months: number; requestedAt: string }
            )
          ),
        () => {}
      ),
    []
  );
  function update<K extends keyof CommunitySettings>(
    key: K,
    value: CommunitySettings[K]
  ) {
    setDraft((d) => ({ ...d, [key]: value }));
    setNotice('Unsaved changes');
  }
  return (
    <div className="space-y-5 text-[var(--text-primary)]">
      <FirebaseActivationHelp />
      <section className="experience-card space-y-3">
        <h2 className="text-xl font-bold">Live business overview</h2>
        <p>These counters use shared records, never seeded demo members.</p>
        <button
          className="experience-button secondary"
          disabled={busy || offerUploading}
          onClick={async () => {
            const result = await run<Record<string, number>>('metrics');
            if (result) setMetrics(result);
          }}
        >
          Refresh live metrics
        </button>
        {metrics && (
          <dl className="grid gap-3 sm:grid-cols-4">
            {Object.entries(metrics).map(([k, v]) => (
              <div key={k}>
                <dt>
                  {
                    (
                      {
                        accounts: 'Reward accounts',
                        pendingRewards: 'Pending redemptions',
                        billingReviews: 'Billing extensions to review',
                        activeChallenges: 'Active challenges',
                      } as Record<string, string>
                    )[k]
                  }
                </dt>
                <dd className="text-2xl font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="text-sm">
          Paid members, trial conversion, cancellation rates, revenue and
          partner fulfillment costs require verified payment-provider events and
          cost records. They are not estimated from demo data.
        </p>
      </section>
      <section className="experience-card space-y-3">
        <h2 className="text-xl font-bold">
          Apply the saved offer to existing members
        </h2>
        <p>
          Grants the current saved campaign once to each shared member record.
          Repeat runs skip existing grants. Changing the free-month setting only
          affects members without a grant.
        </p>
        <button
          className="experience-button"
          disabled={busy || !ready}
          onClick={async () => {
            if (
              !window.confirm(
                `Grant the SAVED ${settings.campaign.months}-month campaign to all existing shared members? This does not alter payment-provider billing.`
              )
            )
              return;
            let cursor: string | null = null,
              total = 0;
            do {
              const result:
                { granted: number; cursor: string | null } | undefined =
                await run('grantAllMembers', { cursor });
              if (!result) return;
              total += result.granted;
              cursor = result.cursor;
              setNotice(
                `${total} new grants recorded${cursor ? ' — continuing…' : '.'}`
              );
            } while (cursor);
          }}
        >
          Grant saved campaign to all existing members
        </button>
      </section>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (offerUploading) return;
          const result = await run<{
            ok: boolean;
            sponsorPlacements?: boolean;
            offerImages?: boolean;
            sponsorAffiliates?: boolean;
          }>('saveSettings', draft);
          if (result?.ok)
            setNotice(
              draft.sponsors.some((s) => s.affiliateUrl) &&
                !result.sponsorAffiliates
                ? 'Server did not confirm affiliate link support. Other settings may have saved, but affiliate links are NOT confirmed. Deploy the updated community function and reload.'
                : draft.offers.some(
                      (offer) =>
                        offer.imageUrl !== undefined ||
                        offer.imageAlt !== undefined
                    ) && !result.offerImages
                  ? 'Server did not confirm partner image support. Other settings may have saved, but offer images are NOT confirmed. Deploy the updated community Cloud Function, reload and verify before retrying.'
                  : draft.sponsors.some((s) => s.placement) &&
                      !result.sponsorPlacements
                    ? 'Server did not confirm sponsor placement support. Other settings may have saved, but positions are NOT confirmed. Deploy the updated community Cloud Function and reload before retrying.'
                    : 'Shared settings saved, including sponsor positions. Existing membership grants and redemption terms remain unchanged.'
            );
        }}
      >
        <section className="experience-card space-y-3">
          <h2 className="text-xl font-bold">Launch campaign</h2>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={draft.campaign.enabled}
              onChange={(e) =>
                update('campaign', {
                  ...draft.campaign,
                  enabled: e.target.checked,
                })
              }
            />
            Offer enabled
          </label>
          <label className="block">
            Free months (new grants only)
            <input
              className="experience-input"
              type="number"
              min={1}
              max={12}
              required
              value={draft.campaign.months}
              onChange={(e) =>
                update('campaign', {
                  ...draft.campaign,
                  months: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="block">
            Claim deadline (UTC)
            <input
              className="experience-input"
              type="date"
              required
              value={draft.campaign.endsAt}
              onChange={(e) =>
                update('campaign', {
                  ...draft.campaign,
                  endsAt: e.target.value,
                })
              }
            />
          </label>
          <p>
            Initially 3 months, available to new and existing members. One
            immutable grant per member. Paid subscription extensions are queued
            for provider review; saving here does not change recurring charges.
          </p>
          <p className="text-sm">
            {ready
              ? 'Connected to shared settings.'
              : 'Not yet initialized. The first successful save publishes these settings to all members.'}
          </p>
        </section>
        <section className="experience-card space-y-4">
          <h2 className="text-xl font-bold">Paid sponsor banners</h2>
          <p>
            Only enabled placements within their dates are shown. All are
            labelled paid sponsorship. Choose a position for each sponsor;
            existing banners remain in the community section. Publishing
            positions requires the updated community Cloud Function.
          </p>
          {draft.sponsors.map((s, index) => (
            <fieldset
              key={s.id}
              className="space-y-2 border-t border-[var(--border-subtle)] pt-3"
            >
              <legend>Sponsor {index + 1}</legend>
              <SponsorAffiliateFields
                sponsor={s}
                onChange={(affiliateUrl) =>
                  update(
                    'sponsors',
                    draft.sponsors.map((x) =>
                      x.id === s.id ? { ...x, affiliateUrl } : x
                    )
                  )
                }
              />
              <label className="block">
                {locale === 'sv'
                  ? 'Placering på webbplatsen'
                  : 'Position on the website'}
                <select
                  className="experience-input"
                  value={s.placement ?? 'community'}
                  onChange={(e) =>
                    update(
                      'sponsors',
                      draft.sponsors.map((x) =>
                        x.id === s.id
                          ? {
                              ...x,
                              placement: e.target.value as SponsorPlacement,
                            }
                          : x
                      )
                    )
                  }
                >
                  {SPONSOR_PLACEMENTS.map((placement) => (
                    <option key={placement} value={placement}>
                      {
                        SPONSOR_PLACEMENT_LABELS[locale === 'sv' ? 'sv' : 'en'][
                          placement
                        ]
                      }
                    </option>
                  ))}
                </select>
              </label>
              {(['name', 'message', 'url', 'startsAt', 'endsAt'] as const).map(
                (key) => (
                  <label key={key} className="block">
                    {
                      {
                        name: 'Sponsor name',
                        message: 'Banner text',
                        url: 'Normal destination (HTTPS; optional with affiliate link)',
                        startsAt: 'Start date',
                        endsAt: 'End date',
                      }[key]
                    }
                    <input
                      className="experience-input"
                      required={key !== 'url' || !s.affiliateUrl}
                      maxLength={
                        key === 'message' ? 300 : key === 'url' ? 2000 : 100
                      }
                      type={
                        key.endsWith('At')
                          ? 'date'
                          : key === 'url'
                            ? 'url'
                            : 'text'
                      }
                      value={s[key]}
                      onChange={(e) =>
                        update(
                          'sponsors',
                          draft.sponsors.map((x) =>
                            x.id === s.id ? { ...x, [key]: e.target.value } : x
                          )
                        )
                      }
                    />
                  </label>
                )
              )}
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={s.enabled}
                  onChange={(e) =>
                    update(
                      'sponsors',
                      draft.sponsors.map((x) =>
                        x.id === s.id ? { ...x, enabled: e.target.checked } : x
                      )
                    )
                  }
                />
                Enabled
              </label>
              <button
                type="button"
                className="experience-button secondary"
                onClick={() =>
                  update(
                    'sponsors',
                    draft.sponsors.filter((x) => x.id !== s.id)
                  )
                }
              >
                Remove sponsor
              </button>
              <p className="text-xs">
                {locale === 'sv'
                  ? 'Utkastförhandsvisning – visas först när sparad, aktiverad och inom datumintervallet. Placeringarna gäller webbplatsen, inte app-läget.'
                  : 'Draft preview – shown only after saving, enabling and within the date range. Positions apply to the website, not app mode.'}
              </p>
              <SponsorBanner sponsor={s} swedish={locale === 'sv'} />
            </fieldset>
          ))}
          <button
            type="button"
            className="experience-button secondary"
            onClick={() =>
              update('sponsors', [
                ...draft.sponsors,
                {
                  id: crypto.randomUUID(),
                  name: '',
                  message: '',
                  url: '',
                  startsAt: new Date().toISOString().slice(0, 10),
                  endsAt: '',
                  enabled: false,
                  placement: 'community',
                },
              ])
            }
          >
            Add sponsor
          </button>
        </section>
        <section className="experience-card space-y-4">
          <h2 className="text-xl font-bold">Partner shop offers</h2>
          <p>
            Agree fulfillment with a real partner before enabling an offer.
            Every redemption preserves the terms and point cost at purchase.
          </p>
          {draft.offers.map((o, index) => (
            <fieldset
              key={o.id}
              className="space-y-2 border-t border-[var(--border-subtle)] pt-3"
            >
              <legend>Offer {index + 1}</legend>
              <PartnerOfferImageEditor
                offer={o}
                onBusy={(active) =>
                  setUploadingOffers((previous) => ({
                    ...previous,
                    [o.id]: active,
                  }))
                }
                onChange={(patch) =>
                  update(
                    'offers',
                    draft.offers.map((offer) =>
                      offer.id === o.id ? { ...offer, ...patch } : offer
                    )
                  )
                }
              />
              {(
                ['partner', 'title', 'cost', 'terms', 'expiresAt'] as const
              ).map((key) => (
                <label key={key} className="block">
                  {
                    {
                      partner: 'Partner',
                      title: 'Reward title',
                      cost: 'Point cost',
                      terms: 'Terms, restrictions and fulfillment time',
                      expiresAt: 'Expiry date',
                    }[key]
                  }
                  <input
                    className="experience-input"
                    required
                    min={key === 'cost' ? 1 : undefined}
                    max={key === 'cost' ? 100000 : undefined}
                    maxLength={key === 'terms' ? 2000 : 200}
                    type={
                      key === 'cost'
                        ? 'number'
                        : key === 'expiresAt'
                          ? 'date'
                          : 'text'
                    }
                    value={o[key]}
                    onChange={(e) =>
                      update(
                        'offers',
                        draft.offers.map((x) =>
                          x.id === o.id
                            ? {
                                ...x,
                                [key]:
                                  key === 'cost'
                                    ? Number(e.target.value)
                                    : e.target.value,
                              }
                            : x
                        )
                      )
                    }
                  />
                </label>
              ))}
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={o.enabled}
                  onChange={(e) =>
                    update(
                      'offers',
                      draft.offers.map((x) =>
                        x.id === o.id ? { ...x, enabled: e.target.checked } : x
                      )
                    )
                  }
                />
                Enabled
              </label>
              <button
                type="button"
                className="experience-button secondary"
                onClick={() =>
                  update(
                    'offers',
                    draft.offers.filter((x) => x.id !== o.id)
                  )
                }
              >
                Remove offer
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="experience-button secondary"
            onClick={() =>
              update('offers', [
                ...draft.offers,
                {
                  id: crypto.randomUUID(),
                  partner: '',
                  title: '',
                  cost: 100,
                  terms: '',
                  expiresAt: '',
                  enabled: false,
                  imageUrl: '',
                  imageAlt: '',
                },
              ])
            }
          >
            Add partner offer
          </button>
        </section>
        <section className="experience-card space-y-4">
          <h2 className="text-xl font-bold">
            Coach-reviewed YouTube demonstrations
          </h2>
          <p>
            Do not publish a video as reviewed until a qualified coach has
            checked its movement, breathing cues, camera views and easier
            alternatives. The animated schematics are not medical instruction.
          </p>
          <p className="text-sm">
            Manage images and videos in the Exercises tab. These legacy video
            links only apply to exercises without a saved exercise-media record.
          </p>
          {draft.videos.map((v, i) => (
            <fieldset
              key={i}
              className="space-y-2 border-t border-[var(--border-subtle)] pt-3"
            >
              <legend>Reviewed video {i + 1}</legend>
              <label>
                Exercise
                <select
                  className="experience-input"
                  value={v.exerciseId}
                  onChange={(e) =>
                    update(
                      'videos',
                      draft.videos.map((x, j) =>
                        j === i ? { ...x, exerciseId: e.target.value } : x
                      )
                    )
                  }
                >
                  {EXERCISES.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {t.library.exercises[ex.id]?.name || ex.id}
                    </option>
                  ))}
                </select>
              </label>
              {(['youtubeId', 'reviewer', 'reviewedAt'] as const).map((key) => (
                <label key={key} className="block">
                  {
                    {
                      youtubeId: 'YouTube video ID (11 characters)',
                      reviewer: 'Coach name and credentials',
                      reviewedAt: 'Review date',
                    }[key]
                  }
                  <input
                    className="experience-input"
                    type={key === 'reviewedAt' ? 'date' : 'text'}
                    required
                    maxLength={key === 'youtubeId' ? 11 : 120}
                    value={v[key]}
                    onChange={(e) =>
                      update(
                        'videos',
                        draft.videos.map((x, j) =>
                          j === i ? { ...x, [key]: e.target.value } : x
                        )
                      )
                    }
                  />
                </label>
              ))}
              <button
                type="button"
                className="experience-button secondary"
                onClick={() =>
                  update(
                    'videos',
                    draft.videos.filter((_, j) => i !== j)
                  )
                }
              >
                Remove video
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="experience-button secondary"
            onClick={() =>
              update('videos', [
                ...draft.videos,
                {
                  exerciseId: EXERCISES[0].id,
                  youtubeId: '',
                  reviewer: '',
                  reviewedAt: '',
                },
              ])
            }
          >
            Add reviewed video
          </button>
        </section>
        {offerUploading && (
          <p role="status">
            Partner image upload pending. Cancel it or wait before saving shared
            settings.
          </p>
        )}
        <button className="experience-button" disabled={busy || offerUploading}>
          Save shared campaign, sponsors, offers & videos
        </button>
      </form>
      <section className="experience-card space-y-3">
        <h2 className="text-xl font-bold">Lifestyle article starters</h2>
        <p>
          Publish the three English articles on nutrition, sleep and recovery to
          the shared blog. They clearly disclose editorial authorship and review
          status. Existing copies with these starter IDs will be replaced.
        </p>
        <button
          className="experience-button secondary"
          disabled={busy || offerUploading}
          onClick={async () => {
            if (
              !window.confirm(
                'Publish the three starter articles to all visitors? This replaces earlier versions of these starters.'
              )
            )
              return;
            try {
              for (const post of LIFESTYLE_POSTS) await publishPost(post);
              setNotice('Lifestyle starters published to the shared blog.');
            } catch {
              setNotice(
                'Publishing failed. Deploy the blog rules and verify administrator access.'
              );
            }
          }}
        >
          Publish lifestyle starters
        </button>
      </section>
      <section className="experience-card space-y-4">
        <h2 className="text-xl font-bold">Billing extension review</h2>
        <p>
          Make the extension in your payment provider first. This confirmation
          records your external work; it never changes or cancels a charge
          itself.
        </p>
        {billingQueue.length === 0 && <p>No billing reviews loaded.</p>}
        {billingQueue.map((q) => (
          <div
            key={q.uid}
            className="space-y-2 border-t border-[var(--border-subtle)] pt-3"
          >
            <p>
              Member ID: <code>{q.uid}</code> · {q.months} free months ·
              requested {q.requestedAt.slice(0, 10)}
            </p>
            <label>
              Provider confirmation / support reference
              <input
                className="experience-input"
                value={billingConfirmation[q.uid]?.reference || ''}
                onChange={(e) =>
                  setBillingConfirmation((d) => ({
                    ...d,
                    [q.uid]: { ...d[q.uid], reference: e.target.value },
                  }))
                }
              />
            </label>
            <label>
              Confirmed free-access end date (after extending paid time)
              <input
                className="experience-input"
                type="date"
                value={billingConfirmation[q.uid]?.freeUntil || ''}
                onChange={(e) =>
                  setBillingConfirmation((d) => ({
                    ...d,
                    [q.uid]: { ...d[q.uid], freeUntil: e.target.value },
                  }))
                }
              />
            </label>
            <button
              className="experience-button secondary"
              disabled={
                busy ||
                !billingConfirmation[q.uid]?.reference ||
                !billingConfirmation[q.uid]?.freeUntil
              }
              onClick={async () => {
                if (
                  !window.confirm(
                    'Confirm that you have already applied or otherwise resolved this extension with the payment provider?'
                  )
                )
                  return;
                if (
                  await run('confirmBillingExtension', {
                    uid: q.uid,
                    ...billingConfirmation[q.uid],
                  })
                )
                  setNotice('External billing confirmation recorded.');
              }}
            >
              Record completed provider extension
            </button>
          </div>
        ))}
      </section>
      <section className="experience-card space-y-4">
        <h2 className="text-xl font-bold">Reward fulfillment queue</h2>
        {queue.length === 0 && <p>No pending requests loaded.</p>}
        {queue.map((q) => (
          <div
            key={q.id}
            className="space-y-2 border-t border-[var(--border-subtle)] pt-3"
          >
            <p>
              {q.title} · {q.partner} · {q.cost} points
            </p>
            <label>
              Delivery instructions / voucher (visible only to this member)
              <input
                className="experience-input"
                maxLength={1000}
                value={fulfillment[q.id] || ''}
                onChange={(e) =>
                  setFulfillment((f) => ({ ...f, [q.id]: e.target.value }))
                }
              />
            </label>
            <button
              className="experience-button"
              disabled={busy || !fulfillment[q.id]?.trim()}
              onClick={async () => {
                if (
                  await run('fulfill', {
                    uid: q.uid,
                    requestId: q.requestId,
                    fulfillment: fulfillment[q.id],
                  })
                )
                  setNotice('Reward delivery recorded for the member.');
              }}
            >
              Mark fulfilled
            </button>
          </div>
        ))}
      </section>
      {error && <p role="alert">{error}</p>}
      <p role="status">{notice}</p>
    </div>
  );
}
