import { useState } from 'react';
import { useI18n } from '../i18n';
import {
  gymLog,
  parseGymCsv,
  gymDuplicates,
  exportGymCsv,
  downloadGymCsv,
  type GymRow,
} from '../utils/gymWorkouts';
import type { WorkoutLog } from '../types/calcomp';
const emptyRow = (): GymRow => ({
  exercise: '',
  sets: 3,
  reps: 10,
  loadKg: 0,
  rpe: 0,
});
export function GymWorkouts({
  workouts,
  weightKg,
  onLogWorkout,
}: {
  workouts: WorkoutLog[];
  weightKg: number;
  onLogWorkout: (entry: Omit<WorkoutLog, 'id'>) => void;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10)),
    [title, setTitle] = useState(''),
    [minutes, setMinutes] = useState(45),
    [weight, setWeight] = useState(weightKg),
    [notes, setNotes] = useState(''),
    [rows, setRows] = useState<GymRow[]>([emptyRow()]),
    [preview, setPreview] = useState<WorkoutLog[]>([]),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const duplicates = gymDuplicates(preview, workouts);
  // Import uses the same add callback as manual entries, retaining source IDs for deduplication.
  function apply(entries: WorkoutLog[]) {
    if (workouts.length + entries.length > 1000) {
      setError(
        sv
          ? 'Max 1000 sparade pass. Exportera och granska äldre pass innan import.'
          : 'Maximum 1000 saved workouts. Export and review older entries first.'
      );
      return false;
    }
    for (const log of entries) {
      const { id, ...entry } = log;
      onLogWorkout({ ...entry, importId: id } as Omit<WorkoutLog, 'id'>);
    }
    setNotice(
      sv
        ? `${entries.length} pass tillagda i kontots sparning. Kontrollera serverns sparstatus.`
        : `${entries.length} workouts queued for account saving. Check server save status.`
    );
    return true;
  }
  return (
    <section
      id="gym-workouts"
      className="experience-card scroll-mt-48 space-y-4"
    >
      <h3 className="text-xl font-bold">
        {sv ? 'Workouts – gympass och import' : 'Workouts – gym logs & import'}
      </h3>
      <p className="text-sm">
        {sv
          ? 'Registrera egna pass eller importera CSV från Excel. Självrapporterade pass ger inte partnerpoäng. Ingen direktsynk med gymkedjor.'
          : 'Add your workouts or import CSV from Excel. Self-reported logs earn no partner reward points. No direct gym-provider sync.'}
      </p>
      <div className="flex flex-wrap gap-3">
        <a
          className="experience-button secondary"
          download
          href="/templates/workouts.csv"
        >
          {sv ? 'Ladda ner tom mall' : 'Download blank template'}
        </a>
        <a className="underline" download href="/templates/workouts-guide.txt">
          {sv ? 'Kolumnguide' : 'Column guide'}
        </a>
        <button
          className="experience-button secondary"
          disabled={!workouts.some((w) => w.source === 'gym')}
          onClick={() =>
            downloadGymCsv(exportGymCsv(workouts), 'calathltx-gym-workouts.csv')
          }
        >
          {sv ? 'Exportera gympass' : 'Export gym workouts'}
        </button>
      </div>
      <details>
        <summary className="font-semibold cursor-pointer">
          {sv ? 'Registrera pass manuellt' : 'Log workout manually'}
        </summary>
        <form
          className="space-y-3 mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            setError('');
            try {
              const log = gymLog({
                sourceId: crypto.randomUUID(),
                date,
                title,
                minutes,
                bodyWeightKg: weight,
                notes,
                rows,
              });
              if (!apply([log])) return;
              setTitle('');
              setRows([emptyRow()]);
              setNotes('');
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Invalid workout');
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              {sv ? 'Datum' : 'Date'}
              <input
                className="experience-input"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label>
              {sv ? 'Passets namn' : 'Workout title'}
              <input
                className="experience-input"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label>
              {sv ? 'Minuter totalt' : 'Total minutes'}
              <input
                className="experience-input"
                type="number"
                min={1}
                max={180}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
              />
            </label>
            <label>
              {sv ? 'Kroppsvikt kg' : 'Body weight kg'}
              <input
                className="experience-input"
                type="number"
                min={20}
                max={500}
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
              />
            </label>
          </div>
          {rows.map((r, i) => (
            <fieldset
              className="border rounded p-3 grid gap-2 sm:grid-cols-3"
              key={i}
            >
              <legend>
                {sv ? 'Övning' : 'Exercise'} {i + 1}
              </legend>
              <label>
                {sv ? 'Övningsnamn' : 'Exercise name'}
                <input
                  className="experience-input"
                  required
                  value={r.exercise}
                  onChange={(e) =>
                    setRows((old) =>
                      old.map((v, j) =>
                        j === i ? { ...v, exercise: e.target.value } : v
                      )
                    )
                  }
                />
              </label>
              {(['sets', 'reps', 'loadKg', 'rpe'] as const).map((key) => (
                <label key={key}>
                  {key === 'sets'
                    ? 'Set'
                    : key === 'reps'
                      ? 'Reps'
                      : key === 'loadKg'
                        ? 'kg'
                        : 'RPE (0–10)'}
                  <input
                    className="experience-input"
                    type="number"
                    required
                    min={key === 'sets' || key === 'reps' ? 1 : 0}
                    max={key === 'rpe' ? 10 : key === 'sets' ? 100 : 1000}
                    step={key === 'loadKg' ? '0.1' : '1'}
                    value={r[key]}
                    onChange={(e) =>
                      setRows((old) =>
                        old.map((v, j) =>
                          j === i ? { ...v, [key]: Number(e.target.value) } : v
                        )
                      )
                    }
                  />
                </label>
              ))}
              <button
                type="button"
                className="underline"
                disabled={rows.length === 1}
                onClick={() => setRows((old) => old.filter((_, j) => j !== i))}
              >
                {sv ? 'Ta bort rad' : 'Remove row'}
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="experience-button secondary"
            disabled={rows.length >= 60}
            onClick={() => setRows((old) => [...old, emptyRow()])}
          >
            {sv ? 'Lägg till övning' : 'Add exercise'}
          </button>
          <label className="block">
            {sv ? 'Anteckningar' : 'Notes'}
            <textarea
              className="experience-input"
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <button className="experience-button">
            {sv ? 'Lägg till pass' : 'Add workout'}
          </button>
        </form>
      </details>
      <label className="block font-semibold">
        {sv ? 'Importera UTF-8 CSV (max 1 MB)' : 'Import UTF-8 CSV (max 1 MB)'}
        <input
          className="experience-input"
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            setPreview([]);
            setError('');
            if (!file) return;
            if (file.size > 1000000) {
              setError('Maximum 1 MB');
              return;
            }
            try {
              setPreview(parseGymCsv(await file.text()));
            } catch (e) {
              setError(e instanceof Error ? e.message : 'CSV failed');
            }
          }}
        />
      </label>
      {preview.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-bold">
            {sv ? 'Granska före import' : 'Review before import'}
          </h4>
          <p>
            {preview.length} {sv ? 'pass' : 'workouts'} · {duplicates.length}{' '}
            {sv ? 'dubbletter hoppas över' : 'duplicates skipped'}
          </p>
          <ul>
            {preview.map((w) => (
              <li className="border-b py-2" key={w.id}>
                {w.date} · {w.title} · {w.durationMin} min ·{' '}
                {w.exercises.map((e) => `${e.name}: ${e.repsOrSec}`).join('; ')}{' '}
                {duplicates.includes(w.id) ? '— skipped' : ''}
              </li>
            ))}
          </ul>
          <button
            className="experience-button"
            disabled={duplicates.length === preview.length}
            onClick={() => {
              if (apply(preview.filter((w) => !duplicates.includes(w.id))))
                setPreview([]);
            }}
          >
            {sv ? 'Bekräfta import' : 'Confirm import'}
          </button>
          <button className="underline ml-3" onClick={() => setPreview([])}>
            {sv ? 'Avbryt' : 'Cancel'}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
