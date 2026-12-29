import { useEffect, useState } from 'react';
import {
  DEFAULT_SURVEY,
  type SignupSurvey,
  type SurveyQuestion,
} from '../utils/signupSurvey';
import { watchSignupSurvey } from '../services/signupSurvey';
import { communityAction } from '../services/community';
import { validateSurvey } from '../../functions/signupSurvey.js';
import { useI18n } from '../i18n';
export function AdminSignupSurvey({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { locale } = useI18n();
  const sv = locale === 'sv';
  const [draft, setDraft] = useState<SignupSurvey>(
    () => structuredClone(DEFAULT_SURVEY) as SignupSurvey
  );
  const [saved, setSaved] = useState<SignupSurvey | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    onDirtyChange(dirty || busy);
    return () => onDirtyChange(false);
  }, [dirty, busy, onDirtyChange]);
  const [responses, setResponses] = useState<Record<string, unknown>[]>([]);
  useEffect(
    () =>
      watchSignupSurvey(
        (config) => {
          setSaved(config);
        },
        () =>
          setNotice(
            sv
              ? 'Konfigurationen kunde inte läsas.'
              : 'Unable to load configuration.'
          )
      ),
    []
  );
  useEffect(() => {
    if (saved && !dirty) setDraft(saved);
  }, [saved, dirty]);
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  function update(patch: Partial<SignupSurvey>) {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    setNotice('');
  }
  function question(index: number, patch: Partial<SurveyQuestion>) {
    update({
      questions: draft.questions.map((q, i) =>
        i === index ? { ...q, ...patch } : q
      ),
    });
  }
  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-bold">
        {sv
          ? 'Registreringsenkät och hemsidekampanj'
          : 'Signup survey & homepage campaign'}
      </h2>
      <p>
        {sv
          ? 'Frågor, språk, datum, belöning och CTA/popup styrs här. Endast verifierad Google-ägare kan spara.'
          : 'Manage questions, languages, dates, reward and CTA/popup here. Only the verified Google owner can save.'}
      </p>
      <form
        className="experience-card space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const clean = validateSurvey(draft);
            const result = await communityAction<{ config: SignupSurvey }>(
              'saveSignupSurvey',
              clean
            );
            setSaved(result.config);
            setDraft(result.config);
            setDirty(false);
            setNotice(
              sv
                ? 'Enkätkonfiguration sparad på servern.'
                : 'Survey configuration saved on the server.'
            );
          } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Save failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy} className="space-y-4">
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
            />
            {sv ? 'Aktivera enkät' : 'Enable survey'}
          </label>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={draft.gateReward}
              onChange={(e) => update({ gateReward: e.target.checked })}
            />
            {sv
              ? 'Kräv enkät för nya kampanjbidrag och aktivera enkätbelöning'
              : 'Require survey for new campaign grants and enable survey reward'}
          </label>
          <p className="text-xs">
            {sv
              ? 'När båda är på blockeras den gamla direktknappen för nya bidrag. Tidigare bidrag återkallas inte. Avstängd enkät återställer befintlig kampanjhantering.'
              : 'When both are enabled, old direct grant claims are blocked for new grants. Earlier grants are not revoked. Disabling the survey restores existing campaign behavior.'}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              {sv ? 'Kampanj-ID' : 'Campaign ID'}
              <input
                className="experience-input"
                value={draft.id}
                maxLength={80}
                onChange={(e) => update({ id: e.target.value })}
              />
            </label>
            <label>
              {sv ? 'Placering' : 'Placement'}
              <select
                className="experience-input"
                value={draft.placement}
                onChange={(e) =>
                  update({
                    placement: e.target.value as SignupSurvey['placement'],
                  })
                }
              >
                <option value="cta">CTA</option>
                <option value="popup">Popup + CTA fallback</option>
                <option value="both">CTA + popup</option>
              </select>
            </label>
            <label>
              {sv ? 'Startdatum' : 'Start date'}
              <input
                className="experience-input"
                type="date"
                required
                value={draft.startsAt}
                onChange={(e) => update({ startsAt: e.target.value })}
              />
            </label>
            <label>
              {sv ? 'Slutdatum' : 'Expiry date'}
              <input
                className="experience-input"
                type="date"
                required
                value={draft.endsAt}
                onChange={(e) => update({ endsAt: e.target.value })}
              />
            </label>
            <label>
              {sv ? 'Antal fria månader (1–3)' : 'Free months (1–3)'}
              <input
                className="experience-input"
                type="number"
                min={1}
                max={3}
                value={draft.months}
                onChange={(e) => update({ months: Number(e.target.value) })}
              />
            </label>
            <label>
              {sv ? 'Tilldelning' : 'Grant mode'}
              <select
                className="experience-input"
                value={draft.rewardMode}
                onChange={(e) =>
                  update({
                    rewardMode: e.target.value as SignupSurvey['rewardMode'],
                  })
                }
              >
                <option value="immediate">
                  {sv ? 'Alla efter enkäten' : 'All after survey'}
                </option>
                <option value="week-checkin">
                  {sv
                    ? '1 nu, resterande efter 7 dagars incheckning'
                    : '1 now, remainder after 7-day check-in'}
                </option>
              </select>
            </label>
          </div>
          {(['title', 'intro', 'button', 'terms'] as const).map((field) => (
            <div className="grid gap-3 sm:grid-cols-2" key={field}>
              {(['en', 'sv'] as const).map((lang) => (
                <label key={lang}>
                  {field} · {lang}
                  <textarea
                    className="experience-input"
                    rows={field === 'terms' ? 4 : 2}
                    required
                    maxLength={
                      field === 'title'
                        ? 180
                        : field === 'button'
                          ? 100
                          : field === 'intro'
                            ? 1000
                            : 2500
                    }
                    value={draft[field][lang]}
                    onChange={(e) =>
                      update({
                        [field]: { ...draft[field], [lang]: e.target.value },
                      })
                    }
                  />
                </label>
              ))}
            </div>
          ))}
          <h3 className="font-bold">
            {sv ? 'Frågor (1–8)' : 'Questions (1–8)'}
          </h3>
          {draft.questions.map((q, index) => (
            <fieldset key={q.id} className="space-y-3 rounded-lg border p-3">
              <legend>
                {index + 1}. {q.id}
              </legend>
              <div className="flex flex-wrap gap-3">
                <select
                  aria-label={`Question ${index + 1} type`}
                  className="experience-input"
                  value={q.type}
                  onChange={(e) =>
                    question(index, {
                      type: e.target.value as SurveyQuestion['type'],
                      options:
                        e.target.value === 'text'
                          ? []
                          : q.options.length
                            ? q.options
                            : [
                                { id: 'yes', label: { en: 'Yes', sv: 'Ja' } },
                                { id: 'no', label: { en: 'No', sv: 'Nej' } },
                              ],
                    })
                  }
                >
                  <option value="single">Single choice</option>
                  <option value="multi">Multiple choice</option>
                  <option value="text">Text</option>
                </select>
                <label className="flex gap-2">
                  <input
                    type="checkbox"
                    checked={q.required}
                    onChange={(e) =>
                      question(index, { required: e.target.checked })
                    }
                  />
                  Required
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {(['en', 'sv'] as const).map((lang) => (
                  <label key={lang}>
                    Question · {lang}
                    <input
                      className="experience-input"
                      maxLength={300}
                      value={q.label[lang]}
                      onChange={(e) =>
                        question(index, {
                          label: { ...q.label, [lang]: e.target.value },
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              {q.type === 'text' ? (
                <label>
                  Minimum characters (0–300)
                  <input
                    className="experience-input"
                    type="number"
                    min={0}
                    max={300}
                    value={q.minChars}
                    onChange={(e) =>
                      question(index, { minChars: Number(e.target.value) })
                    }
                  />
                </label>
              ) : (
                <div className="space-y-2">
                  {q.options.map((o, i) => (
                    <div
                      className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                      key={o.id}
                    >
                      {(['en', 'sv'] as const).map((lang) => (
                        <input
                          key={lang}
                          aria-label={`${q.id} option ${i + 1} ${lang}`}
                          className="experience-input"
                          maxLength={150}
                          value={o.label[lang]}
                          onChange={(e) =>
                            question(index, {
                              options: q.options.map((v, j) =>
                                i === j
                                  ? {
                                      ...v,
                                      label: {
                                        ...v.label,
                                        [lang]: e.target.value,
                                      },
                                    }
                                  : v
                              ),
                            })
                          }
                        />
                      ))}
                      <button
                        type="button"
                        className="experience-button secondary"
                        onClick={() =>
                          question(index, {
                            options: q.options.filter((_, j) => i !== j),
                          })
                        }
                      >
                        Remove option
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="experience-button secondary"
                    disabled={q.options.length >= 10}
                    onClick={() =>
                      question(index, {
                        options: [
                          ...q.options,
                          {
                            id: `o-${crypto.randomUUID()}`,
                            label: { en: 'New option', sv: 'Nytt alternativ' },
                          },
                        ],
                      })
                    }
                  >
                    Add option
                  </button>
                </div>
              )}
              <label className="block">
                Show only if earlier question option selected
                <select
                  className="experience-input"
                  value={
                    q.condition
                      ? `${q.condition.questionId}:${q.condition.optionId}`
                      : ''
                  }
                  onChange={(e) => {
                    if (!e.target.value) {
                      const questions = draft.questions.map((v, i) => {
                        if (i !== index) return v;
                        const { condition, ...rest } = v;
                        return rest;
                      });
                      update({ questions });
                      return;
                    }
                    const [questionId, optionId] = e.target.value.split(':');
                    question(index, { condition: { questionId, optionId } });
                  }}
                >
                  <option value="">Always</option>
                  {draft.questions
                    .slice(0, index)
                    .filter((v) => v.type !== 'text')
                    .flatMap((v) =>
                      v.options.map((o) => (
                        <option
                          key={`${v.id}:${o.id}`}
                          value={`${v.id}:${o.id}`}
                        >
                          {v.id} → {o.label[sv ? 'sv' : 'en']}
                        </option>
                      ))
                    )}
                </select>
              </label>
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="experience-button secondary"
                  disabled={index === 0}
                  onClick={() => {
                    const questions = [...draft.questions];
                    [questions[index - 1], questions[index]] = [
                      questions[index],
                      questions[index - 1],
                    ];
                    update({ questions });
                  }}
                >
                  Move earlier
                </button>
                <button
                  type="button"
                  className="experience-button secondary"
                  disabled={draft.questions.length <= 1}
                  onClick={() =>
                    update({
                      questions: draft.questions.filter((_, i) => i !== index),
                    })
                  }
                >
                  Remove question
                </button>
              </div>
            </fieldset>
          ))}
          <button
            type="button"
            className="experience-button secondary"
            disabled={draft.questions.length >= 8}
            onClick={() =>
              update({
                questions: [
                  ...draft.questions,
                  {
                    id: `q-${crypto.randomUUID()}`,
                    type: 'text',
                    required: false,
                    label: { en: 'New question', sv: 'Ny fråga' },
                    options: [],
                    minChars: 0,
                  },
                ],
              })
            }
          >
            Add question
          </button>
          <p className="text-xs">
            {sv
              ? 'Servern validerar villkor mot tidigare alternativ. Flytt/borttagning kan kräva att beroende villkor ändras. En teckengräns kan inte bevisa ärlighet eller identifiera all nonsens. En belöning per konto; ingen enhets-, IP- eller hushållskontroll.'
              : 'Server validates conditions against earlier options. Moving/removing may require updating dependent conditions. Character checks cannot prove honesty or detect all gibberish. One reward per account; no device, IP or household enforcement.'}
          </p>
          <button className="experience-button" type="submit">
            {sv ? 'Spara enkät och kampanj' : 'Save survey & campaign'}
          </button>
          <button
            type="button"
            className="experience-button secondary ml-2"
            onClick={() => {
              setDraft(
                saved || (structuredClone(DEFAULT_SURVEY) as SignupSurvey)
              );
              setDirty(false);
            }}
          >
            Reload saved
          </button>
        </fieldset>
      </form>
      <p role="status" className="break-words">
        {notice}
      </p>
      <p>
        {sv
          ? 'Konfiguration och belöningar kräver uppdaterade Firestore-regler och community-funktion. Ingen betalprenumeration, kupong eller leverantörsdebitering ändras automatiskt.'
          : 'Configuration and grants require updated Firestore rules and community function. No paid subscription, coupon or provider billing changes automatically.'}
      </p>
      <button
        type="button"
        className="experience-button secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const result = await communityAction<{
              responses: Record<string, unknown>[];
            }>('listSignupSurveyResponses');
            setResponses(result.responses);
          } catch {
            setNotice(
              'Unable to load responses. Check owner access and function deployment.'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Load latest 100 responses
      </button>
      <p className="text-xs">
        {sv
          ? 'Svar kan innehålla personuppgifter. Endast ägaren får läsa; håll dem inte längre än nödvändigt. Ingen export skickas till tredje part.'
          : 'Responses may contain personal information. Owner-only access; retain only as long as needed. No export is sent to third parties.'}
      </p>
      {responses.map((r, i) => (
        <details className="experience-card" key={i}>
          <summary>
            {String(r.uid)} ·{' '}
            {new Date(Number(r.submittedAt)).toLocaleDateString()}
          </summary>
          <pre className="text-xs whitespace-pre-wrap break-all">
            {JSON.stringify(r, null, 2)}
          </pre>
        </details>
      ))}
    </section>
  );
}
