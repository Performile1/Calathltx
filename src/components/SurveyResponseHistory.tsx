import { useState } from 'react';
import { communityAction } from '../services/community';
import { useI18n } from '../i18n';
import type {
  SurveyAnswers,
  SurveyQuestion,
  SurveyReceipt,
} from '../utils/signupSurvey';
export interface SurveyResponse extends SurveyReceipt {
  uid: string;
  answers: SurveyAnswers;
  questions: SurveyQuestion[];
}
export interface ResponsePage {
  responses: SurveyResponse[];
  nextCursor: { submittedAt: number; uid: string } | null;
}
const loadPage = (cursor: ResponsePage['nextCursor']) =>
  communityAction<ResponsePage>('listSignupSurveyResponses', { cursor });
export function SurveyResponseDetails({
  response,
  swedish = false,
}: {
  response: SurveyResponse;
  swedish?: boolean;
}) {
  const lang = swedish ? 'sv' : 'en';
  return (
    <details className="experience-card">
      <summary className="break-all">
        {response.uid} ·{' '}
        {new Date(response.submittedAt).toLocaleDateString(
          swedish ? 'sv-SE' : 'en-GB'
        )}
      </summary>
      <p className="text-sm">
        {swedish ? 'Kampanj' : 'Campaign'}: {response.campaignId} ·{' '}
        {swedish ? 'Version' : 'Revision'}: {response.revision}
      </p>
      <p className="text-sm">
        {response.rewardGranted
          ? swedish
            ? 'Belöning tilldelad'
            : 'Reward granted'
          : swedish
            ? 'Svaren sparade utan ny belöning'
            : 'Answers saved without a new reward'}
      </p>
      <dl className="space-y-3 mt-3">
        {response.questions.map((q) => {
          const raw = response.answers[q.id];
          const answer = Array.isArray(raw)
            ? raw
                .map(
                  (id) => q.options.find((o) => o.id === id)?.label[lang] || id
                )
                .join(', ')
            : raw;
          return (
            <div key={q.id}>
              <dt className="font-semibold">{q.label[lang]}</dt>
              <dd className="whitespace-pre-wrap break-words">
                {answer ||
                  (swedish
                    ? 'Ej besvarad / ej tillämplig'
                    : 'Not answered / not applicable')}
              </dd>
            </div>
          );
        })}
      </dl>
      <details className="mt-3">
        <summary>
          {swedish ? 'Fullständig sparad post' : 'Full saved record'}
        </summary>
        <pre className="text-xs whitespace-pre-wrap break-all">
          {JSON.stringify(response, null, 2)}
        </pre>
      </details>
    </details>
  );
}
export function SurveyResponseHistory({
  load = loadPage,
}: {
  load?: (cursor: ResponsePage['nextCursor']) => Promise<ResponsePage>;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const [responses, setResponses] = useState<SurveyResponse[]>([]),
    [cursor, setCursor] = useState<ResponsePage['nextCursor']>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [loaded, setLoaded] = useState(false);
  async function fetchPage(more: boolean) {
    setBusy(true);
    setError('');
    try {
      const page = await load(more ? cursor : null);
      setResponses((old) =>
        more
          ? [
              ...old,
              ...page.responses.filter(
                (r) => !old.some((o) => o.uid === r.uid)
              ),
            ]
          : page.responses
      );
      setCursor(page.nextCursor);
      setLoaded(true);
    } catch {
      setError(
        sv
          ? 'Svaren kunde inte läsas. Befintliga svar är kvar; kontrollera ägaråtkomst och serverfunktionen.'
          : 'Unable to load responses. Existing answers are retained; check owner access and the server function.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3">
      <h3 className="font-bold">
        {sv ? 'Sparade enkätsvar' : 'Saved survey answers'}
      </h3>
      <p className="text-sm">
        {sv
          ? 'Alla fullständigt inskickade svar sparas med frågorna som gällde då, även utan ny belöning. Ingen automatisk radering vid 100 svar. Endast ägaren kan läsa alla svar; samla inte känsliga uppgifter och fastställ en lagringstid.'
          : 'All completed submissions are stored with their original questions, even without a new reward. No automatic deletion at 100 responses. Only the owner can read all answers; avoid sensitive data and establish a retention period.'}
      </p>
      <button
        type="button"
        disabled={busy}
        className="experience-button secondary"
        onClick={() => fetchPage(false)}
      >
        {sv ? 'Läs in / uppdatera svar' : 'Load / refresh answers'}
      </button>
      <p role="status">
        {busy
          ? sv
            ? 'Läser svar…'
            : 'Loading answers…'
          : loaded
            ? sv
              ? `${responses.length} svar inlästa`
              : `${responses.length} responses loaded`
            : ''}
      </p>
      {error && <p role="alert">{error}</p>}
      {responses.map((r) => (
        <SurveyResponseDetails key={r.uid} response={r} swedish={sv} />
      ))}
      {cursor && (
        <button
          type="button"
          disabled={busy}
          className="experience-button secondary"
          onClick={() => fetchPage(true)}
        >
          {sv ? 'Läs in nästa 100 svar' : 'Load next 100 answers'}
        </button>
      )}
    </section>
  );
}
