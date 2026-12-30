import { useRef, useState } from 'react';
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
  const importAttempt = useRef(0);
  const [reading, setReading] = useState(false),
    [fileName, setFileName] = useState('');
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
        {sv ? 'Registrera gympass' : 'Log gym workouts'}
      </h3>
      <p className="text-sm">
        {sv
          ? 'Lägg till ett pass manuellt eller importera flera från Excel. Passen visas i historik, kalender och träningsstatistik.'
          : 'Log one workout manually or import several from Excel. Your entries appear in history, calendar and workout statistics.'}
      </p>
      <div className="grid gap-4 xl:grid-cols-2 items-start">
        <details className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 open:col-span-full">
          <summary className="font-semibold cursor-pointer min-h-[48px] py-2 text-[var(--accent-primary)]">
            {sv ? 'Registrera pass manuellt' : 'Log workout manually'}
            <span className="mt-1 block text-xs font-normal text-[var(--text-secondary)]">
              {sv
                ? 'Datum, övningar, set, reps och belastning. Ingen fil behövs.'
                : 'Date, exercises, sets, reps and load. No file needed.'}
            </span>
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
                className="min-w-0 border border-[var(--border-subtle)] rounded-lg p-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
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
                    maxLength={140}
                    placeholder={sv ? 'T.ex. bänkpress' : 'e.g. Bench press'}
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
                          ? sv
                            ? 'Belastning (kg)'
                            : 'Load (kg)'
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
                            j === i
                              ? { ...v, [key]: Number(e.target.value) }
                              : v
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
                  onClick={() =>
                    setRows((old) => old.filter((_, j) => j !== i))
                  }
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
        <details className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 open:col-span-full">
          <summary className="font-semibold cursor-pointer min-h-[48px] py-2 text-[var(--accent-primary)]">
            {sv ? 'Importera från Excel / CSV' : 'Import from Excel / CSV'}
            <span className="mt-1 block text-xs font-normal text-[var(--text-secondary)]">
              {sv
                ? 'Använd mallen, välj fil och granska innan du lägger till passen.'
                : 'Use the template, choose a file and review before adding workouts.'}
            </span>
          </summary>
          <ol className="my-4 list-decimal space-y-3 pl-5 text-sm">
            <li>
              <a
                className="underline font-semibold"
                download
                href="/templates/workouts.csv"
              >
                {sv ? 'Ladda ner tom mall' : 'Download blank template'}
              </a>{' '}
              ·{' '}
              <a
                className="underline"
                download
                href="/templates/workouts-guide.txt"
              >
                {sv ? 'Kolumnguide' : 'Column guide'}
              </a>
            </li>
            <li>
              {sv
                ? 'Fyll i Excel och spara som CSV UTF-8. XLSX/XLS stöds inte.'
                : 'Fill in Excel, then save as UTF-8 CSV. XLSX/XLS are not supported.'}
            </li>
            <li>
              {sv
                ? 'Välj fil och kontrollera förhandsgranskningen. Befintliga dubbletter hoppas över.'
                : 'Choose a file and check the preview. Existing duplicates are skipped.'}
            </li>
          </ol>
          <label className="block font-semibold cursor-pointer rounded-lg focus-within:outline focus-within:outline-2 focus-within:outline-[var(--accent-primary)]">
            {sv
              ? 'Importera UTF-8 CSV (max 1 MB)'
              : 'Import UTF-8 CSV (max 1 MB)'}
            <span className="experience-button secondary mt-2 inline-flex">
              {sv ? 'Välj CSV-fil' : 'Choose CSV file'}
            </span>
            <input
              className="sr-only peer"
              type="file"
              accept=".csv,text/csv"
              onChange={async (e) => {
                const turn = ++importAttempt.current;
                const file = e.target.files?.[0];
                e.target.value = '';
                setPreview([]);
                setError('');
                setNotice('');
                setFileName(file?.name || '');
                setReading(false);
                if (!file) return;
                if (file.size > 1000000) {
                  setError('Maximum 1 MB');
                  return;
                }
                setReading(true);
                try {
                  const parsed = parseGymCsv(await file.text());
                  if (turn !== importAttempt.current) return;
                  setPreview(parsed);
                  if (!parsed.length)
                    setError(
                      sv
                        ? 'Filen innehåller inga pass. Fyll i mallen och försök igen.'
                        : 'No workouts in this file. Fill in the template and try again.'
                    );
                } catch (e) {
                  if (turn === importAttempt.current)
                    setError(e instanceof Error ? e.message : 'CSV failed');
                } finally {
                  if (turn === importAttempt.current) setReading(false);
                }
              }}
            />
          </label>
          {fileName && <p className="mt-2 break-all text-sm">{fileName}</p>}
          {reading && (
            <p role="status">{sv ? 'Läser fil…' : 'Reading file…'}</p>
          )}
          {preview.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-bold">
                {sv ? 'Granska före import' : 'Review before import'}
              </h4>
              <p>
                {preview.length} {sv ? 'pass' : 'workouts'} ·{' '}
                {duplicates.length}{' '}
                {sv ? 'dubbletter hoppas över' : 'duplicates skipped'}
              </p>
              <ul className="max-h-72 overflow-y-auto text-sm">
                {preview.map((w) => (
                  <li className="border-b py-2" key={w.id}>
                    {w.date} · {w.title} · {w.durationMin} min ·{' '}
                    {w.exercises
                      .map((e) => `${e.name}: ${e.repsOrSec}`)
                      .join('; ')}{' '}
                    {duplicates.includes(w.id)
                      ? sv
                        ? '— hoppas över'
                        : '— skipped'
                      : ''}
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
                {sv
                  ? `Lägg till ${preview.length - duplicates.length} pass`
                  : `Add ${preview.length - duplicates.length} workouts`}
              </button>
              <button className="underline ml-3" onClick={() => setPreview([])}>
                {sv ? 'Avbryt' : 'Cancel'}
              </button>
            </div>
          )}
        </details>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
        <p className="text-xs text-[var(--text-secondary)]">
          {sv
            ? 'Självrapporterade pass ger inte partnerpoäng. Ingen automatisk gymkedjesynk.'
            : 'Self-reported logs earn no partner reward points. No automatic gym-provider sync.'}
        </p>
        <button
          type="button"
          className="experience-button secondary"
          disabled={!workouts.some((w) => w.source === 'gym')}
          onClick={() =>
            downloadGymCsv(exportGymCsv(workouts), 'calathltx-gym-workouts.csv')
          }
        >
          {sv ? 'Exportera gympass' : 'Export gym workouts'} (
          {workouts.filter((w) => w.source === 'gym').length})
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
