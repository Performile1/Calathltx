import { useEffect, useState, useRef } from 'react';
import { auth } from '../firebase';
import { useI18n } from '../i18n';
export function CoachChat({
  consent,
  dirty,
  onNavigate,
  compact = false,
}: {
  consent: boolean;
  dirty: boolean;
  onNavigate?: (id: string) => void;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const [question, setQuestion] = useState(''),
    [answer, setAnswer] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!consent) {
      abort.current?.abort();
      setAnswer('');
    }
  }, [consent]);
  return (
    <section id="training-assistant" className="space-y-3 scroll-mt-48">
      {!compact && (
        <h2 className="text-2xl font-bold">
          Min träningsassistent / My training assistant
        </h2>
      )}
      <p>
        Hjälp med små steg mot ditt mål, progression och återhämtning. AI-svar
        kan vara fel. Ingen diagnos, automatisk loggning, betalning eller
        bakgrundspåminnelse. / Read-only AI guidance, not medical advice.
      </p>
      <details open={!compact}>
        <summary className="font-semibold underline">
          {locale === 'sv'
            ? 'Integritet och AI-behandling'
            : 'Privacy & AI processing'}
        </summary>
        <p className="mt-2">
          Efter samtycke skickas din fråga, mål, antal sparade träningsdagar och
          en återhämtningssignal via Vercel AI Gateway till modellleverantören.
          Vikt, mått, bilder, skadenoteringar och vänmeddelanden skickas inte
          automatiskt. Skriv inte känsliga detaljer i chatten. Historiken sparas
          inte i appen; leverantörens behandling regleras separat.
        </p>
      </details>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !consent || dirty) return;
          setBusy(true);
          setError('');
          setAnswer('');
          const controller = new AbortController();
          abort.current = controller;
          try {
            const token = await auth.currentUser?.getIdToken();
            if (!token) throw Error('Sign in again.');
            const r = await fetch('/api/coach', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ question, locale }),
              signal: controller.signal,
            });
            const data = await r.json();
            if (!r.ok) throw Error(data.error || 'Assistant unavailable');
            setAnswer(data.text);
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Assistant unavailable');
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block">
          Din fråga / Your question
          <textarea
            className="experience-input"
            required
            maxLength={2000}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Vad är ett rimligt nästa steg mot mitt veckomål?"
          />
        </label>
        <button
          className="experience-button"
          disabled={busy || !consent || dirty}
        >
          {busy ? 'Tänker… / Thinking…' : 'Fråga assistenten / Ask assistant'}
        </button>
      </form>
      {(!consent || dirty) && (
        <p>
          Spara samtycke och aktuella ändringar först. / Save consent and
          current goals first.
        </p>
      )}
      {answer && (
        <div role="status" className="whitespace-pre-wrap border rounded p-4">
          {answer}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-4">
        <a
          className="underline"
          href="#timer"
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault();
              onNavigate('timer');
            }
          }}
        >
          Öppna timer / Open timer
        </a>
        <a
          className="underline"
          href="#gym-workouts"
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault();
              onNavigate('gym-workouts');
            }
          }}
        >
          Logga pass / Log workout
        </a>
        <a
          className="underline"
          href="#meal-planner"
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault();
              onNavigate('meal-planner');
            }
          }}
        >
          Planera måltid / Plan meal
        </a>
      </div>
    </section>
  );
}
