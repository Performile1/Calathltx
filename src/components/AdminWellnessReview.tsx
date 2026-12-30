import { useState } from 'react';
import { communityAction } from '../services/community';
export function AdminWellnessReview({ uid }: { uid: string }) {
  const [data, setData] = useState<{ revision: number; state: unknown } | null>(
      null
    ),
    [draft, setDraft] = useState(''),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState('');
  return (
    <section className="space-y-3 mt-5">
      <h3 className="font-bold">
        Privata måltider, mål och återhämtning (loggad åtkomst)
      </h3>
      <button
        className="experience-button secondary"
        disabled={busy}
        onClick={async () => {
          if (
            data &&
            draft !== JSON.stringify(data.state, null, 2) &&
            !confirm('Lämna osparade ändringar?')
          )
            return;
          setBusy(true);
          try {
            const d = await communityAction<{
              revision: number;
              state: unknown;
            }>('readWellness', { uid });
            setData(d);
            setDraft(JSON.stringify(d.state, null, 2));
            setStatus('Privata uppgifter lästa och åtkomsten loggad.');
          } catch (e) {
            setStatus(e instanceof Error ? e.message : 'Load failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        Läs medlemsdata
      </button>
      {data && (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const d = await communityAction<{
                revision: number;
                state: unknown;
              }>('saveWellness', {
                uid,
                revision: data.revision,
                state: JSON.parse(draft),
              });
              setData(d);
              setDraft(JSON.stringify(d.state, null, 2));
              setStatus('Sparat och adminändringen loggad.');
            } catch (e) {
              setStatus(
                e instanceof Error ? e.message : 'Save failed; draft retained'
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>
            Behåll strukturen och ID:n. Du får inte ge eller återkalla
            AI-samtycke åt medlemmen.
          </p>
          <label className="block">
            Måltider, återhämtning och mål
            <textarea
              className="experience-input font-mono text-xs"
              rows={12}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={busy}
            />
          </label>
          <button className="experience-button" disabled={busy}>
            Spara loggad korrigering
          </button>
        </form>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
