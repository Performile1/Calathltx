import { useEffect, useRef, useState } from 'react';
import { auth, onAuthStateChanged, signInWithGoogle } from '../firebase';
import { communityAction } from '../services/community';
import {
  watchSignupSurvey,
  watchSurveyReceipt,
} from '../services/signupSurvey';
import {
  activeSurvey,
  visibleSurveyQuestions,
  validateSurveyAnswers,
  surveyValidationMessage,
  type SignupSurvey as Config,
  type SurveyAnswers,
  type SurveyQuestion,
  type SurveyReceipt,
} from '../utils/signupSurvey';
import { useI18n } from '../i18n';

export function SurveyForm({
  config,
  swedish = false,
  signedIn,
  onSignIn,
  onSubmit,
}: {
  config: Config;
  swedish?: boolean;
  signedIn: boolean;
  onSignIn: () => Promise<void>;
  onSubmit: (answers: SurveyAnswers) => Promise<SurveyReceipt>;
}) {
  const sv = swedish,
    lang = sv ? 'sv' : 'en';
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<SurveyReceipt | null>(null);
  const visible: SurveyQuestion[] = visibleSurveyQuestions(config, answers);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!signedIn || busy) return;
        setError('');
        try {
          const clean = validateSurveyAnswers(config, answers);
          if (!consent)
            throw new Error(
              sv
                ? 'Bekräfta att svaren sparas.'
                : 'Confirm that answers may be stored.'
            );
          setBusy(true);
          setReceipt(await onSubmit(clean));
        } catch (error) {
          setError(surveyValidationMessage(error, sv));
        } finally {
          setBusy(false);
        }
      }}
    >
      {receipt ? (
        <p role="status">
          {receipt.rewardGranted
            ? sv
              ? `${receipt.initialMonths} månad(er) tilldelade. ${receipt.remainingMonths} återstår efter incheckning.`
              : `${receipt.initialMonths} month(s) granted. ${receipt.remainingMonths} remain after check-in.`
            : sv
              ? 'Svaren är sparade. Ingen ny belöning tilldelades; tidigare belöningar upprepas inte.'
              : 'Answers saved. No new reward granted; previous grants are not repeated.'}
        </p>
      ) : (
        <>
          <fieldset disabled={busy} className="space-y-4">
            {visible.map((q) => (
              <fieldset key={q.id} className="space-y-2 border rounded-lg p-3">
                <legend className="font-semibold">
                  {q.label[lang]} {q.required ? '*' : ''}
                </legend>
                {q.type === 'text' ? (
                  <textarea
                    aria-label={q.label[lang]}
                    className="experience-input"
                    maxLength={1000}
                    value={
                      typeof answers[q.id] === 'string'
                        ? String(answers[q.id])
                        : ''
                    }
                    onChange={(e) =>
                      setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                    }
                  />
                ) : (
                  q.options.map((o) => (
                    <label className="flex gap-2 items-start" key={o.id}>
                      <input
                        type={q.type === 'single' ? 'radio' : 'checkbox'}
                        name={q.id}
                        value={o.id}
                        checked={
                          Array.isArray(answers[q.id]) &&
                          (answers[q.id] as string[]).includes(o.id)
                        }
                        onChange={(e) =>
                          setAnswers((a) => ({
                            ...a,
                            [q.id]:
                              q.type === 'single'
                                ? [o.id]
                                : e.target.checked
                                  ? [
                                      ...(Array.isArray(a[q.id])
                                        ? a[q.id]
                                        : []),
                                      o.id,
                                    ]
                                  : (Array.isArray(a[q.id])
                                      ? (a[q.id] as string[])
                                      : []
                                    ).filter((v) => v !== o.id),
                          }))
                        }
                      />
                      {o.label[lang]}
                    </label>
                  ))
                )}
                {q.type === 'text' && q.minChars > 0 && (
                  <p className="text-xs">
                    {sv ? 'Minst' : 'At least'} {q.minChars}{' '}
                    {sv
                      ? 'tecken. Skriv en konkret orsak.'
                      : 'characters. Share a specific reason.'}
                  </p>
                )}
              </fieldset>
            ))}
          </fieldset>
          <p className="text-sm whitespace-pre-wrap">{config.terms[lang]}</p>
          <p className="text-xs">
            {config.gateReward
              ? sv
                ? `Aktiv belöning: ${config.months} månad(er), ${config.rewardMode === 'week-checkin' ? '1 nu och resterande efter en självrapporterad incheckning tidigast efter 7 dagar' : 'direkt efter fullständiga svar'}.`
                : `Active reward: ${config.months} month(s), ${config.rewardMode === 'week-checkin' ? '1 now; remainder after a self-reported check-in at least 7 days later' : 'after complete answers'}.`
              : sv
                ? 'Enkäten samlar endast svar; ingen belöning är aktiverad.'
                : 'Survey collects feedback only; no reward is enabled.'}{' '}
            {sv
              ? 'En per konto. Ingen enhets-, IP- eller hushållskontroll. Inget kort, automatisk förnyelse eller ändring av betald prenumeration.'
              : 'One per account. No device, IP or household verification. No card, automatic renewal or paid-subscription billing change.'}
          </p>
          <label className="flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              disabled={busy}
            />
            {sv
              ? 'Jag godkänner att mina svar sparas med mitt konto för återkoppling och belöningsbedömning. Skriv inga känsliga personuppgifter.'
              : 'I agree my answers are stored with my account for feedback and reward eligibility. Do not include sensitive personal information.'}
          </label>
          {!signedIn ? (
            <button
              type="button"
              className="experience-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onSignIn();
                } catch {
                  setError(
                    sv
                      ? 'Google-inloggningen kunde inte slutföras.'
                      : 'Google sign-in could not complete.'
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {sv
                ? 'Logga in med Google för att skicka'
                : 'Sign in with Google to submit'}
            </button>
          ) : (
            <button
              className="experience-button"
              type="submit"
              disabled={busy || !consent}
            >
              {busy
                ? sv
                  ? 'Skickar…'
                  : 'Submitting…'
                : sv
                  ? 'Skicka svar'
                  : 'Submit answers'}
            </button>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="break-words">
          {error}
        </p>
      )}
    </form>
  );
}
export function SignupSurveyCampaign({
  homepage = false,
}: {
  homepage?: boolean;
}) {
  const { locale } = useI18n();
  const sv = locale === 'sv',
    lang = sv ? 'sv' : 'en';
  const [config, setConfig] = useState<Config | null>(null);
  const [uid, setUid] = useState<string | null>(null);
  const previousUid = useRef<string | null>(null);
  const [receipt, setReceipt] = useState<SurveyReceipt | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => watchSignupSurvey(setConfig, () => setConfig(null)), []);
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        const next = user?.emailVerified ? user.uid : null;
        if (previousUid.current && previousUid.current !== next) setOpen(false);
        previousUid.current = next;
        setUid(next);
        setReceipt(null);
      }),
    []
  );
  useEffect(() => {
    if (!uid) return;
    return watchSurveyReceipt(uid, setReceipt, () =>
      setError(
        sv
          ? 'Enkätstatus kunde inte läsas. Kontrollera anslutning eller kontakta ägaren.'
          : 'Could not load survey status. Check connection or contact the owner.'
      )
    );
  }, [uid, sv]);
  const active =
    config && activeSurvey(config, new Date().toISOString().slice(0, 10));
  useEffect(() => {
    if (
      !homepage ||
      !active ||
      !config ||
      config.placement === 'cta' ||
      receipt
    )
      return;
    const key = `survey-popup:${config.id}:${config.revision}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, 'shown');
    } catch {
      /* Once per mount without storage. */
    }
    const timer = setTimeout(() => setOpen(true), 5000);
    return () => clearTimeout(timer);
  }, [homepage, active, config, receipt]);
  useEffect(() => {
    if (!active) setOpen(false);
  }, [active]);
  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
    } else dialog.current?.close();
  }, [open]);
  if (!config) return null;
  if (receipt && !homepage)
    return (
      <section className="experience-card mx-auto max-w-6xl my-5 space-y-3">
        <h2 className="text-xl font-bold">
          {sv ? 'Din registreringsenkät' : 'Your signup survey'}
        </h2>
        <p>{sv ? 'Svaren har registrerats.' : 'Your answers are recorded.'}</p>
        {receipt.remainingMonths > 0 && (
          <>
            <p>
              {sv
                ? `Incheckning för ${receipt.remainingMonths} återstående månad(er) är tillgänglig efter ${new Date(receipt.submittedAt + 7 * 86400000).toLocaleDateString('sv-SE')}. Vila och återhämtning räknas—du måste inte träna sjuk.`
                : `Check in for ${receipt.remainingMonths} remaining month(s) after ${new Date(receipt.submittedAt + 7 * 86400000).toLocaleDateString('en-GB')}. Rest/recovery counts; do not train while unwell.`}
            </p>
            <button
              type="button"
              className="experience-button"
              disabled={busy || Date.now() < receipt.submittedAt + 7 * 86400000}
              onClick={async () => {
                if (
                  !window.confirm(
                    sv
                      ? 'Bekräfta din första veckas självrapporterade incheckning? Ingen träningsprestation verifieras.'
                      : 'Confirm your self-reported first-week check-in? No workout performance is verified.'
                  )
                )
                  return;
                setBusy(true);
                try {
                  setReceipt(
                    await communityAction('checkInSignupSurvey', {
                      confirm: true,
                    })
                  );
                } catch {
                  setError(
                    sv
                      ? 'Incheckningen kunde inte slutföras.'
                      : 'Check-in could not complete.'
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {sv ? 'Checka in efter första veckan' : 'First-week check-in'}
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    );
  if (!active || receipt) return null;
  return (
    <section
      className="experience-card mx-auto max-w-6xl my-5 space-y-3"
      id="signup-survey"
      aria-label={sv ? 'Registreringsenkät' : 'Signup survey campaign'}
    >
      <h2 className="text-2xl font-bold">{config.title[lang]}</h2>
      <p>{config.intro[lang]}</p>
      {config.gateReward && (
        <p className="text-sm">
          {sv
            ? `Fullständiga svar och verifierad e-post kan ge upp till ${config.months} månader utan kostnad. Se villkoren i enkäten.`
            : `Complete answers and verified email can qualify for up to ${config.months} free months. See the survey terms.`}
        </p>
      )}
      <button
        ref={trigger}
        className="experience-button"
        type="button"
        onClick={() => setOpen(true)}
      >
        {config.button[lang]}
      </button>
      <dialog
        ref={dialog}
        onCancel={() => setOpen(false)}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        className="rounded-xl p-5 w-[min(95vw,640px)] max-h-[90vh] overflow-y-auto bg-[var(--bg-surface)] text-[var(--text-primary)] backdrop:bg-black/60"
      >
        <div className="flex justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold">{config.title[lang]}</h2>
          <button
            className="experience-button secondary"
            type="button"
            onClick={() => setOpen(false)}
          >
            {sv ? 'Stäng' : 'Close'}
          </button>
        </div>
        <SurveyForm
          key={`${config.id}:${config.revision}`}
          config={config}
          swedish={sv}
          signedIn={Boolean(uid)}
          onSignIn={async () => {
            await signInWithGoogle();
          }}
          onSubmit={async (answers) => {
            const result = await communityAction<SurveyReceipt>(
              'submitSignupSurvey',
              {
                campaignId: config.id,
                revision: config.revision,
                answers,
                consent: true,
              }
            );
            return result;
          }}
        />
      </dialog>
    </section>
  );
}
