import { useState } from 'react';
import { communityAction } from '../services/community';
import {
  NOTIFICATION_IDEAS,
  type NoticeCampaign,
} from '../utils/notifications';
import { getTodayIso } from '../services/gamificationStore';
interface Coupon {
  code: string;
  type: 'percent' | 'fixed';
  amount: number;
  plan: string;
  interval: string;
  startsAt: string;
  endsAt: string;
  providerCode: string;
  terms: string;
  enabled: boolean;
}
const freshNotice = (): NoticeCampaign => ({
  title: '',
  body: '',
  trigger: 'announcement',
  audienceUid: 'all',
  startsAt: getTodayIso(),
  endsAt: '',
  enabled: false,
  path: '',
  inactiveDays: 3,
  terms: '',
});
const freshCoupon = (): Coupon => ({
  code: '',
  type: 'percent',
  amount: 10,
  plan: 'pro',
  interval: 'all',
  startsAt: getTodayIso(),
  endsAt: '',
  providerCode: '',
  terms: '',
  enabled: false,
});
export function AdminMarketing() {
  const [notice, setNotice] = useState(freshNotice);
  const [coupon, setCoupon] = useState(freshCoupon);
  const [records, setRecords] = useState<{
    notices: NoticeCampaign[];
    coupons: Coupon[];
  }>({ notices: [], coupons: [] });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  async function perform(action: string, payload?: unknown) {
    setBusy(true);
    setFeedback('');
    try {
      const result = await communityAction<{
        ok?: boolean;
        delivery?: string;
        id?: string;
        verified?: boolean;
        administrator?: boolean;
        accountExists?: boolean;
        uid?: string;
        notices?: NoticeCampaign[];
        coupons?: Coupon[];
      }>(action, payload);
      if (action === 'authStatus') {
        setFeedback(
          `Firebase session confirmed by server: verified=${result.verified}, admin=${result.administrator}, account initialized=${result.accountExists}. Your UID: ${result.uid}. This does not test Storage uploads or provider payments.`
        );
      } else if (action === 'listMarketing')
        setRecords({
          notices: result.notices ?? [],
          coupons: result.coupons ?? [],
        });
      else {
        if (action === 'saveNotice' && result.id)
          setNotice((n) => ({ ...n, id: result.id }));
        setFeedback(
          `Saved to shared CMS (${result.delivery}). Refresh the list to verify. This does not send email/push, issue a gift or apply a billing discount.`
        );
      }
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : 'Unable to save. Check verified Firebase admin access and updated community deployment.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-bold">Notifications & coupons</h2>
      <p>
        Verified Firebase administrators only. Deploy the updated community
        function and rules first. No local-demo writes. In-app campaigns are
        evaluated when a signed-in member opens the app; there is no background
        email/push scheduler.
      </p>
      <button
        className="experience-button secondary"
        disabled={busy}
        onClick={() => void perform('listMarketing')}
      >
        Refresh shared campaigns & coupons
      </button>
      <button
        type="button"
        className="experience-button secondary"
        disabled={busy}
        onClick={() => void perform('authStatus')}
      >
        Check my Firebase session
      </button>
      <p role="status">{feedback}</p>
      <div className="grid gap-5 lg:grid-cols-2">
        <form
          className="experience-card space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void perform('saveNotice', notice);
          }}
        >
          <h3 className="text-xl font-bold">Notification CMS</h3>
          <fieldset disabled={busy} className="space-y-3">
            <label className="block">
              Message type
              <select
                className="experience-input"
                value={notice.trigger}
                onChange={(e) =>
                  setNotice((n) => ({ ...n, trigger: e.target.value }))
                }
              >
                {NOTIFICATION_IDEAS.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {(
              [
                'title',
                'body',
                'audienceUid',
                'startsAt',
                'endsAt',
                'path',
                'terms',
              ] as const
            ).map((key) => (
              <label key={key} className="block">
                {
                  {
                    title: 'Title',
                    body: 'Message',
                    audienceUid: 'Audience: all or exact Firebase member UID',
                    startsAt: 'Start date',
                    endsAt: 'Expiry date',
                    path: 'Internal destination path (optional)',
                    terms: 'Gift / offer terms (required for partner gifts)',
                  }[key]
                }
                <input
                  required={[
                    'title',
                    'body',
                    'audienceUid',
                    'startsAt',
                    'endsAt',
                  ].includes(key)}
                  className="experience-input"
                  type={key.endsWith('At') ? 'date' : 'text'}
                  maxLength={
                    key === 'body'
                      ? 600
                      : key === 'terms'
                        ? 1000
                        : key === 'title'
                          ? 120
                          : 300
                  }
                  value={notice[key]}
                  onChange={(e) =>
                    setNotice((n) => ({ ...n, [key]: e.target.value }))
                  }
                />
              </label>
            ))}
            <label className="block">
              Inactive days (1–30)
              <input
                className="experience-input"
                type="number"
                min={1}
                max={30}
                value={notice.inactiveDays}
                onChange={(e) =>
                  setNotice((n) => ({
                    ...n,
                    inactiveDays: Number(e.target.value),
                  }))
                }
              />
            </label>
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={notice.enabled}
                onChange={(e) =>
                  setNotice((n) => ({ ...n, enabled: e.target.checked }))
                }
              />
              Enabled / publish in-app
            </label>
            <aside className="rounded border p-3">
              <strong>Draft preview: {notice.title}</strong>
              <p>{notice.body}</p>
              <p className="text-xs">{notice.terms}</p>
            </aside>
            <p className="text-xs">
              “No workout”/inactivity use server-saved member history after the
              updated community backend is deployed. Challenge updates appear
              only for a real active joined challenge, not invented friend
              activity. A partner gift requires an exact UID and actual
              fulfillment terms; this message does not mint inventory, credit or
              vouchers. Offer-expiry/new-content/recovery are editorial
              campaigns, not event detection.
            </p>
            <button className="experience-button" type="submit">
              Save notification campaign
            </button>
            <button
              type="button"
              className="experience-button secondary ml-2"
              onClick={() => setNotice(freshNotice())}
            >
              New campaign
            </button>
          </fieldset>
        </form>
        <form
          className="experience-card space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void perform('saveCoupon', coupon);
          }}
        >
          <h3 className="text-xl font-bold">Discount codes & coupons</h3>
          <fieldset disabled={busy} className="space-y-3">
            {(
              ['code', 'providerCode', 'startsAt', 'endsAt', 'terms'] as const
            ).map((key) => (
              <label className="block" key={key}>
                {
                  {
                    code: 'App lookup code',
                    providerCode: 'Existing payment-provider coupon code',
                    startsAt: 'Start date',
                    endsAt: 'Expiry date',
                    terms: 'Eligibility, duration, usage limits and terms',
                  }[key]
                }
                <input
                  className="experience-input"
                  required={key !== 'providerCode'}
                  type={key.endsWith('At') ? 'date' : 'text'}
                  maxLength={
                    key === 'terms' ? 1000 : key === 'providerCode' ? 80 : 40
                  }
                  value={coupon[key]}
                  onChange={(e) =>
                    setCoupon((c) => ({ ...c, [key]: e.target.value }))
                  }
                />
              </label>
            ))}
            <label className="block">
              Discount type
              <select
                className="experience-input"
                value={coupon.type}
                onChange={(e) =>
                  setCoupon((c) => ({
                    ...c,
                    type: e.target.value as Coupon['type'],
                  }))
                }
              >
                <option value="percent">Percent</option>
                <option value="fixed">Fixed USD</option>
              </select>
            </label>
            <label className="block">
              Amount
              <input
                className="experience-input"
                required
                type="number"
                min={1}
                max={coupon.type === 'percent' ? 100 : 999}
                value={coupon.amount}
                onChange={(e) =>
                  setCoupon((c) => ({ ...c, amount: Number(e.target.value) }))
                }
              />
            </label>
            <label className="block">
              Plan
              <select
                className="experience-input"
                value={coupon.plan}
                onChange={(e) =>
                  setCoupon((c) => ({ ...c, plan: e.target.value }))
                }
              >
                {['basic', 'pro', 'all'].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="block">
              Billing interval
              <select
                className="experience-input"
                value={coupon.interval}
                onChange={(e) =>
                  setCoupon((c) => ({ ...c, interval: e.target.value }))
                }
              >
                {['monthly', 'yearly', 'all'].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={coupon.enabled}
                onChange={(e) =>
                  setCoupon((c) => ({ ...c, enabled: e.target.checked }))
                }
              />
              Enabled
            </label>
            <p className="text-xs">
              Create/configure the actual coupon in your payment provider first.
              This CMS stores and validates the catalog code; it cannot create
              provider discounts, enforce redemption limits or change recurring
              billing. Final eligibility and limits are enforced at provider
              checkout. There is no local “applied” success or plan grant.
            </p>
            <button type="submit" className="experience-button">
              Save coupon
            </button>
            <button
              type="button"
              className="experience-button secondary ml-2"
              onClick={() => setCoupon(freshCoupon())}
            >
              New coupon
            </button>
          </fieldset>
        </form>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="font-bold">
            Shared notification campaigns (latest 100)
          </h3>
          {records.notices.map((n) => (
            <button
              type="button"
              key={n.id}
              className="mb-2 block w-full rounded border p-3 text-left"
              disabled={busy}
              onClick={() => setNotice(n)}
            >
              {n.title} · {n.enabled ? 'enabled' : 'disabled'} · {n.trigger}
            </button>
          ))}
        </div>
        <div>
          <h3 className="font-bold">Shared coupons (latest 100)</h3>
          {records.coupons.map((c) => (
            <button
              type="button"
              key={c.code}
              className="mb-2 block w-full rounded border p-3 text-left"
              disabled={busy}
              onClick={() => setCoupon(c)}
            >
              {c.code} · {c.enabled ? 'enabled' : 'disabled'} · {c.type}{' '}
              {c.amount}
            </button>
          ))}
        </div>
      </div>
      <details className="experience-card">
        <summary>More notification ideas</summary>
        <ul className="list-disc pl-5">
          <li>
            Calendar milestone congratulations, with recovery-friendly wording.
          </li>
          <li>A new technique video or translated article.</li>
          <li>A genuine reward fulfillment update with its terms.</li>
          <li>
            A planned rest-day reminder, not pressure to train while sick.
          </li>
          <li>
            Trial/renewal reminders only after verified provider billing events
            are integrated.
          </li>
          <li>
            Preferences for topic, quiet hours and unsubscribe before adding
            email/push.
          </li>
        </ul>
      </details>
    </section>
  );
}
