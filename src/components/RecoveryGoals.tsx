import { useMealCopy } from '../i18n/meals';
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
  const mt = useMealCopy();
  const [day, setDay] = useState(today()),
    [kind, setKind] = useState('rest'),
    [note, setNote] = useState('');
  return (
    <section id="recovery-days" className="space-y-3 scroll-mt-48">
      <h2 className="text-2xl font-bold">{mt('Recovery & goals')}</h2>
      <p>
        {mt(
          'Rest and sick days are not failures. They earn no workout points and do not overwrite workouts or weight.'
        )}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          {mt('Days per week')}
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
          {mt('Focus')}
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
              <option key={x} value={x}>
                {mt(x as 'consistency' | 'strength' | 'mobility' | 'endurance')}
              </option>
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
        {mt('Gentle encouragement')}
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>
          {mt('Date')}
          <input
            className="experience-input"
            type="date"
            max={today()}
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <label>
          {mt('Type')}
          <select
            className="experience-input"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="rest">{mt('Rest')}</option>
            <option value="sick">{mt('Sick')}</option>
            <option value="light">{mt('Light mobility')}</option>
          </select>
        </label>
        <label>
          {mt('Note')}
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
        {mt('Add to draft')}
      </button>
      <ul>
        {state.recovery
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((r) => (
            <li className="flex flex-wrap gap-3" key={r.id}>
              {r.date} ·{' '}
              {mt(
                (
                  {
                    rest: 'Rest',
                    sick: 'Sick',
                    light: 'Light mobility',
                  } as const
                )[r.kind as 'rest' | 'sick' | 'light']
              )}{' '}
              · {r.note}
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
                {mt('Remove')}
              </button>
            </li>
          ))}
      </ul>
      <p>
        {mt(
          recoveryFocus(state, today()) as import('../i18n/meals').MealTextKey
        )}
      </p>
    </section>
  );
}
