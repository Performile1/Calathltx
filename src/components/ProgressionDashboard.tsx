import {GymWorkouts} from './GymWorkouts';
import { ChangeEvent, useMemo, useState } from 'react';
import { Download, Lock, Plus, Trash2, Upload } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../i18n';
import {
  compressImageFile,
  exportDataAsJson,
  exportWorkoutsAsCsv,
} from '../services/localStore';
import {
  BodyMeasurement,
  PhotoCategory,
  ProgressPhoto,
  UserPlan,
  UserProfile,
  WorkoutLog,
} from '../types/calcomp';

interface ProgressionDashboardProps {
  demo?: boolean;
  onLogWorkout?:(entry:Omit<WorkoutLog,'id'>)=>void;
  plan: UserPlan;
  profile: UserProfile;
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  photos: ProgressPhoto[];
  onAddMeasurement: (entry: Omit<BodyMeasurement, 'id'>) => void;
  onAddPhoto: (photo: Omit<ProgressPhoto, 'id'>) => boolean;
  onDeletePhoto: (id: string) => void;
  onDeleteWorkout: (id: string) => void;
  onUpgradeClick: () => void;
}

const PHOTO_CATEGORIES: PhotoCategory[] = ['front', 'side', 'back', 'form'];

export function ProgressionDashboard({
  demo = false,
  onLogWorkout,
  plan,
  profile,
  workouts,
  measurements,
  photos,
  onAddMeasurement,
  onAddPhoto,
  onDeletePhoto,
  onDeleteWorkout,
  onUpgradeClick,
}: ProgressionDashboardProps) {
  const { t, formatDate, formatNumber } = useI18n();
  const isPro = plan === 'pro';

  const [newWeight, setNewWeight] = useState(String(profile.weightKg));
  const [newWaist, setNewWaist] = useState('');
  const [newChest, setNewChest] = useState('');
  const [measureMessage, setMeasureMessage] = useState('');

  const [photoCategory, setPhotoCategory] = useState<PhotoCategory>('front');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoFilter, setPhotoFilter] = useState<'all' | PhotoCategory>('all');
  const [photoError, setPhotoError] = useState('');
  const [uploading, setUploading] = useState(false);

  const sortedMeasurements = useMemo(
    () => [...measurements].sort((a, b) => a.date.localeCompare(b.date)),
    [measurements]
  );

  const weightChartData = useMemo(
    () =>
      sortedMeasurements.map((m) => ({
        date: m.date.slice(5),
        vikt: m.weightKg,
      })),
    [sortedMeasurements]
  );

  const weeklyWorkoutsData = useMemo(() => {
    const map = new Map<string, number>();
    workouts.forEach((w) => {
      const label = w.date.slice(0, 7);
      map.set(label, (map.get(label) ?? 0) + 1);
    });
    const list = Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, pass: count }));
    return list.length > 0 ? list : [{ month: '-', pass: 0 }];
  }, [workouts]);

  const personalRecords = useMemo(() => {
    const map = new Map<
      string,
      { value: number; raw: string; date: string }
    >();
    workouts.forEach((w) => {
      w.exercises.forEach((ex) => {
        const match = ex.repsOrSec.match(/(\d+)\s*(reps|sek|sec|s)/i);
        if (!match) return;
        const val = Number(match[1]);
        const localizedName = t.library.exercises[ex.id]?.name ?? ex.name;
        const existing = map.get(localizedName);
        if (!existing || val > existing.value) {
          map.set(localizedName, { value: val, raw: ex.repsOrSec, date: w.date });
        }
      });
    });
    return Array.from(map.entries())
      .map(([name, info]) => ({ name, ...info }))
      .slice(0, 6);
  }, [workouts, t]);

  const latestWeight =
    sortedMeasurements[sortedMeasurements.length - 1]?.weightKg ??
    profile.weightKg;
  const firstWeight = sortedMeasurements[0]?.weightKg ?? latestWeight;
  const weightDelta = Math.round((latestWeight - firstWeight) * 10) / 10;

  const visiblePhotos = useMemo(
    () =>
      photoFilter === 'all'
        ? photos
        : photos.filter((p) => p.category === photoFilter),
    [photos, photoFilter]
  );

  function handleSaveMeasurement(e: React.FormEvent) {
    e.preventDefault();
    const w = Number(newWeight);
    if (!Number.isFinite(w) || w < 30 || w > 250) {
      setMeasureMessage(t.progression.invalidWeight);
      return;
    }
    onAddMeasurement({
      date: new Date().toISOString().slice(0, 10),
      weightKg: w,
      waistCm: newWaist ? Number(newWaist) : undefined,
      chestCm: newChest ? Number(newChest) : undefined,
    });
    setNewWaist('');
    setNewChest('');
    setMeasureMessage(t.progression.savedMsg);
    window.setTimeout(() => setMeasureMessage(''), 2000);
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setUploading(true);
    try {
      if (!file.type.startsWith('image/')) {
        setPhotoError(t.progression.photoInvalidType);
        return;
      }
      const dataUrl = await compressImageFile(file);
      const date = new Date().toISOString().slice(0, 10);
      const ok = onAddPhoto({
        date,
        storagePath: `users/local/progressPhotos/${Date.now()}_${file.name}`,
        downloadUrl: dataUrl,
        caption:
          photoCaption.trim() ||
          `${t.progression.photoCategories[photoCategory]} · ${formatDate(date)}`,
        category: photoCategory,
        weightKg: latestWeight,
      });
      if (!ok) {
        setPhotoError(t.progression.photoStorageFull);
      } else {
        setPhotoCaption('');
      }
    } catch {
      setPhotoError(t.progression.photoReadError);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <section
      id="progression"
      className="scroll-mt-48 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 py-14 sm:py-18"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.progression.heading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
              {isPro ? t.progression.proSummary : t.progression.basicSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPro ? (
              <>
                <button
                  type="button"
                  onClick={() => exportWorkoutsAsCsv(workouts)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.progression.exportCsv}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportDataAsJson(profile, workouts, measurements)
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.progression.exportJson}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onUpgradeClick}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.progression.exportLocked}</span>
              </button>
            )}
          </div>
        </div>

        <div className="mb-8 grid grid-cols-2 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <p className="text-xs text-[var(--text-muted)]">
              {t.progression.kpiWorkouts}
            </p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {formatNumber(workouts.length, 0)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--text-muted)]">
              {t.progression.kpiMinutes}
            </p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {formatNumber(
                workouts.reduce((sum, w) => sum + w.durationMin, 0),
                0
              )}{' '}
              min
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--text-muted)]">
              {t.progression.kpiWeight}
            </p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {formatNumber(latestWeight, 1)} kg
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--text-muted)]">
              {t.progression.kpiDelta}
            </p>
            <p
              className={`mt-1 font-mono-num text-2xl font-semibold ${
                weightDelta <= 0
                  ? 'text-[var(--accent-success)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {weightDelta > 0 ? '+' : ''}
              {formatNumber(weightDelta, 1)} kg
            </p>
          </div>
        </div>

        {onLogWorkout&&<GymWorkouts workouts={workouts} weightKg={profile.weightKg} onLogWorkout={onLogWorkout}/>}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <form
              id="body-measurements"
              style={{scrollMarginTop:'12rem'}}
              onSubmit={handleSaveMeasurement}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
            >
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {isPro ? t.progression.logTitlePro : t.progression.logTitleBasic}
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.progression.weightLabel}
                  </span>
                  <input
                    type="number"
                    step={0.1}
                    min={30}
                    max={250}
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm tabular-nums text-[var(--text-primary)]"
                  />
                </label>

                {isPro && (
                  <>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {t.progression.waistLabel}
                      </span>
                      <input
                        type="number"
                        step={0.5}
                        placeholder="86"
                        value={newWaist}
                        onChange={(e) => setNewWaist(e.target.value)}
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm tabular-nums text-[var(--text-primary)]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {t.progression.chestLabel}
                      </span>
                      <input
                        type="number"
                        step={0.5}
                        placeholder="99"
                        value={newChest}
                        onChange={(e) => setNewChest(e.target.value)}
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm tabular-nums text-[var(--text-primary)]"
                      />
                    </label>
                  </>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{t.progression.saveBtn}</span>
                </button>
                {measureMessage && (
                  <span className="text-xs font-medium text-[var(--accent-success)]">
                    {measureMessage}
                  </span>
                )}
              </div>
            </form>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {t.progression.recentHeading}
              </h3>
              {workouts.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--text-secondary)]">
                  {t.progression.emptyWorkouts}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                  {workouts.slice(0, 6).map((w) => (
                    <li key={w.id} className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {w.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                            {formatDate(w.date)} ·{' '}
                            {w.source==='gym'?'Gym':w.mode === 'emom' ? 'EMOM' : t.builder.circleShort} ·{' '}
                            {w.durationMin} min
                            {w.bodyWeightKg
                              ? ` · ${formatNumber(w.bodyWeightKg, 1)} kg`
                              : ''}
                          </p>
                          {(isPro||w.source==='gym') && w.exercises.length > 0 && (
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">
                              {w.exercises
                                .map(
                                  (ex) =>
                                    `${
                                      t.library.exercises[ex.id]?.name ?? ex.name
                                    } (${ex.repsOrSec})`
                                )
                                .join(' · ')}
                            </p>
                          )}
                          {w.notes && (
                            <p className="mt-1 text-xs italic text-[var(--text-muted)]">
                              {w.notes}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`${t.progression.deleteWorkoutAria} ${w.title}`}
                          onClick={() => onDeleteWorkout(w.id)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {t.progression.chartsHeading}
                </h3>
                {!isPro && (
                  <button
                    type="button"
                    onClick={onUpgradeClick}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.progression.unlockPro}</span>
                  </button>
                )}
              </div>

              {isPro ? (
                <>
                  <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                        {t.progression.weightChartTitle}
                      </p>
                      <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={weightChartData}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="var(--border-subtle)"
                            />
                            <XAxis
                              dataKey="date"
                              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                              stroke="var(--border-subtle)"
                            />
                            <YAxis
                              domain={['dataMin - 1', 'dataMax + 1']}
                              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                              stroke="var(--border-subtle)"
                              width={34}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-primary)',
                                fontSize: 12,
                              }}
                              formatter={(value) => [
                                `${formatNumber(Number(value), 1)} kg`,
                                t.progression.tooltipWeight,
                              ]}
                            />
                            <Line
                              type="monotone"
                              dataKey="vikt"
                              stroke="var(--accent-primary)"
                              strokeWidth={2.5}
                              dot={{ r: 3.5, fill: 'var(--accent-primary)' }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                        {t.progression.workoutsChartTitle}
                      </p>
                      <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={weeklyWorkoutsData}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="var(--border-subtle)"
                            />
                            <XAxis
                              dataKey="month"
                              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                              stroke="var(--border-subtle)"
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                              stroke="var(--border-subtle)"
                              width={28}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-primary)',
                                fontSize: 12,
                              }}
                              formatter={(value) => [
                                formatNumber(Number(value), 0),
                                t.progression.tooltipWorkouts,
                              ]}
                            />
                            <Bar
                              dataKey="pass"
                              fill="var(--accent-success)"
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      {t.progression.prHeading}
                    </h4>
                    {personalRecords.length === 0 ? (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        {t.progression.prEmpty}
                      </p>
                    ) : (
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                              <th className="py-2 pr-3 font-medium">
                                {t.progression.prColExercise}
                              </th>
                              <th className="py-2 pr-3 font-medium">
                                {t.progression.prColBest}
                              </th>
                              <th className="py-2 text-right font-medium">
                                {t.progression.prColDate}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {personalRecords.map((pr) => (
                              <tr key={pr.name}>
                                <td className="py-2.5 pr-3 font-medium text-[var(--text-primary)]">
                                  {pr.name}
                                </td>
                                <td className="py-2.5 pr-3 font-mono-num text-[var(--accent-success)]">
                                  {pr.raw}
                                </td>
                                <td className="py-2.5 text-right font-mono-num text-xs text-[var(--text-muted)]">
                                  {formatDate(pr.date)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="mt-4 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 text-center">
                  <Lock
                    className="mx-auto h-6 w-6 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    {t.progression.lockedChartsTitle}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                    {t.progression.lockedChartsBody}
                  </p>
                  <button
                    type="button"
                    onClick={onUpgradeClick}
                    className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    {t.progression.upgradeToPro}
                  </button>
                </div>
              )}
            </div>

            <div id="progress-photos" style={{scrollMarginTop:'12rem'}} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {t.progression.photosHeading}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {demo
                      ? 'Demo photos are held in memory only on this page, never uploaded or saved. Use a non-private test image.'
                      : t.progression.photosSub}
                  </p>
                </div>
                {isPro && photos.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setPhotoFilter('all')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        photoFilter === 'all'
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {t.progression.allPhotos}
                    </button>
                    {PHOTO_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPhotoFilter(cat)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          photoFilter === cat
                            ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {t.progression.photoCategories[cat]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!isPro ? (
                <div className="mt-4 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 text-center">
                  <Lock
                    className="mx-auto h-6 w-6 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    {t.progression.lockedPhotosTitle}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                    {t.progression.lockedPhotosBody}
                  </p>
                  <button
                    type="button"
                    onClick={onUpgradeClick}
                    className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    {t.progression.enableProPhotos}
                  </button>
                </div>
              ) : (
                <div className="mt-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <select
                      aria-label={t.progression.photosHeading}
                      value={photoCategory}
                      onChange={(e) =>
                        setPhotoCategory(e.target.value as PhotoCategory)
                      }
                      className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] sm:col-span-3"
                    >
                      {PHOTO_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {t.progression.photoCategories[cat]}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={photoCaption}
                      onChange={(e) => setPhotoCaption(e.target.value)}
                      placeholder={t.progression.photoCaptionPlaceholder}
                      className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:col-span-6"
                    />

                    <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] whitespace-nowrap sm:col-span-3">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {uploading
                          ? t.progression.uploadingBtn
                          : t.progression.uploadBtn}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                        disabled={uploading}
                      />
                    </label>
                  </div>

                  {photoError && (
                    <p className="mt-2.5 text-xs font-medium text-[var(--accent-warning)]">
                      {photoError}
                    </p>
                  )}

                  {visiblePhotos.length === 0 ? (
                    <p className="mt-4 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center text-xs text-[var(--text-secondary)]">
                      {t.progression.photoEmpty}
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {visiblePhotos.map((photo) => (
                        <figure
                          key={photo.id}
                          className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                        >
                          <div className="aspect-[3/4] overflow-hidden bg-[var(--bg-subtle)]">
                            <img
                              src={photo.downloadUrl}
                              alt={photo.caption}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <figcaption className="flex items-start justify-between gap-2 p-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {photo.caption}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                                {formatDate(photo.date)} ·{' '}
                                {formatNumber(photo.weightKg, 1)} kg
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`${t.progression.deletePhotoAria} ${photo.caption}`}
                              onClick={() => onDeletePhoto(photo.id)}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
