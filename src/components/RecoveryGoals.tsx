import { useState } from 'react';
import type { Wellness } from '../types/wellness';
import { recoveryFocus } from '../../functions/wellnessDomain';
const today = () => new Date().toLocaleDateString('sv-SE');
export function RecoveryEditor({
  state,
  onChange,
}: {
  state: Wellness;
  onChange: (s: Wellness) => void;
}) {
  const [day, setDay] = useState(today()),
    [kind, setKind] = useState('rest'),
    [note, setNote] = useState('');
  return (
    <section id="recovery-days" className="space-y-3 scroll-mt-48">
      <h2 className="text-2xl font-bold">
        Återhämtning och mål / Recovery & goals
      </h2>
      <p>
        Vila och sjukdagar är inte misslyckanden. De ger inga träningspoäng och
        skriver inte över pass eller vikt. / Rest is part of progress.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          Realistiskt mål, dagar/vecka / Days per week
          <input
            className="experience-input"
            type="number"
            min={1}
            max={7}
            value={state.goal.daysPerWeek}
            onChange={(e) =>
              onChange({
                ...state,
                goal: { ...state.goal, daysPerWeek: Number(e.target.value) },
              })
            }
          />
        </label>
        <label>
          Fokus
          <select
            className="experience-input"
            value={state.goal.focus}
            onChange={(e) =>
              onChange({
                ...state,
                goal: { ...state.goal, focus: e.target.value },
              })
            }
          >
            {['consistency', 'strength', 'mobility', 'endurance'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={state.goal.encouragement}
          onChange={(e) =>
            onChange({
              ...state,
              goal: { ...state.goal, encouragement: e.target.checked },
            })
          }
        />
        Visa varsam uppmuntran / Gentle encouragement
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>
          Datum
          <input
            className="experience-input"
            type="date"
            max={today()}
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <label>
          Typ
          <select
            className="experience-input"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="rest">Vila / Rest</option>
            <option value="sick">Sjuk / Sick</option>
            <option value="light">Lugn rörelse / Light mobility</option>
          </select>
        </label>
        <label>
          Anteckning / Note
          <input
            className="experience-input"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      </div>
      <button
        type="button"
        className="experience-button secondary"
        onClick={() =>
          onChange({
            ...state,
            recovery: [
              ...state.recovery.filter((r) => r.date !== day),
              { id: crypto.randomUUID(), date: day, kind, note },
            ],
          })
        }
      >
        Lägg i utkast / Add to draft
      </button>
      <ul>
        {state.recovery
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((r) => (
            <li className="flex flex-wrap gap-3" key={r.id}>
              {r.date} · {r.kind} · {r.note}
              <button
                type="button"
                className="underline"
                onClick={() =>
                  onChange({
                    ...state,
                    recovery: state.recovery.filter((x) => x.id !== r.id),
                  })
                }
              >
                Ta bort / Remove
              </button>
            </li>
          ))}
      </ul>
      <p>{recoveryFocus(state, today())}</p>
    </section>
  );
}
