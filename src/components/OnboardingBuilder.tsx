import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Play,
  RefreshCw,
} from 'lucide-react';
import { FUNNEL_COPY } from '../data/funnelI18n';
import { useI18n } from '../i18n';
import {
  ALL_INJURIES,
  InjuryArea,
  ProgressionPhase,
  ScheduledDay,
  TrainingLevel,
  UserProfile,
  WorkoutMode,
} from '../types/calcomp';
import {
  computeBmiValue,
  countScheduleAdaptations,
} from '../utils/scheduleGenerator';
import { OnboardingFunnel } from './OnboardingFunnel';

interface OnboardingBuilderProps {
  profile: UserProfile;
  schedule: ScheduledDay[];
  onSaveProfile: (next: UserProfile) => void;
  onStartDay: (day: ScheduledDay) => void;
}

const LEVEL_OPTIONS: TrainingLevel[] = ['beginner', 'intermediate', 'advanced'];
const PROGRESSION_PHASES: ProgressionPhase[] = [
  'week_1_2',
  'week_3_4',
  'week_5_plus',
];

export function OnboardingBuilder({
  profile: savedProfile,
  schedule,
  onSaveProfile,
  onStartDay,
}: OnboardingBuilderProps) {
  const { locale, t, formatNumber } = useI18n();
  const f = FUNNEL_COPY[locale];

  const [view, setView] = useState<'funnel' | 'schedule' | 'edit'>(() =>
    savedProfile.onboardingCompletedAt ? 'schedule' : 'funnel'
  );
  const [draft, setDraft] = useState<UserProfile>(() =>
    structuredClone(savedProfile)
  );
  const profile = view === 'edit' ? draft : savedProfile;
  const sv = locale === 'sv';
  function editProfile() {
    setSavedNotice(false);
    setDraft(structuredClone(savedProfile));
    setView('edit');
  }
  function finishSetup() {
    onSaveProfile({
      ...savedProfile,
      onboardingCompletedAt:
        savedProfile.onboardingCompletedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setView('schedule');
  }
  useEffect(() => {
    if (savedProfile.onboardingCompletedAt)
      setView((v) => (v === 'funnel' ? 'schedule' : v));
  }, [savedProfile.onboardingCompletedAt]);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);
  const [weightDraft, setWeightDraft] = useState(String(profile.weightKg));
  const [heightDraft, setHeightDraft] = useState(String(profile.heightCm));
  const [ageDraft, setAgeDraft] = useState(String(profile.age));

  useEffect(() => {
    setWeightDraft(String(profile.weightKg));
  }, [profile.weightKg]);

  useEffect(() => {
    setHeightDraft(String(profile.heightCm));
  }, [profile.heightCm]);

  useEffect(() => {
    setAgeDraft(String(profile.age));
  }, [profile.age]);

  useEffect(() => {
    if (
      view !== 'edit' ||
      JSON.stringify(draft) === JSON.stringify(savedProfile)
    )
      return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [view, draft, savedProfile]);

  const bmi = computeBmiValue(profile.weightKg, profile.heightCm);
  const bmiLabel =
    bmi <= 0
      ? '–'
      : bmi < 18.5
        ? t.builder.bmiUnder
        : bmi < 25
          ? t.builder.bmiNormal
          : bmi < 30
            ? t.builder.bmiOver
            : t.builder.bmiHigh;

  const totalAdaptations = countScheduleAdaptations(schedule);
  const activeDay = schedule[selectedDayIdx] ?? schedule[0];
  const activeDayCopy = t.builder.days[activeDay.dayKey];

  function updateField<K extends keyof UserProfile>(
    key: K,
    value: UserProfile[K]
  ) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  function commitNumberField(
    key: 'weightKg' | 'heightCm' | 'age',
    draft: string,
    setDraft: (s: string) => void,
    min: number,
    max: number,
    stepSize = 1
  ) {
    const parsed = Number(draft.replace(',', '.'));
    if (!Number.isFinite(parsed) || draft.trim() === '') {
      setDraft(String(profile[key]));
      return;
    }
    const rounded =
      stepSize === 0.5 ? Math.round(parsed * 2) / 2 : Math.round(parsed);
    const clamped = Math.max(min, Math.min(max, rounded));
    updateField(key, clamped);
    setDraft(String(clamped));
  }

  function toggleInjury(area: InjuryArea) {
    const exists = profile.injuries.includes(area);
    const next = exists
      ? profile.injuries.filter((i) => i !== area)
      : [...profile.injuries, area];
    updateField('injuries', next);
  }

  return (
    <section
      id="schema"
      className="scroll-mt-20 border-b border-[var(--border-subtle)] py-14 sm:py-18"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {savedProfile.onboardingCompletedAt
                ? sv
                  ? 'Min sparade träningsplan'
                  : 'My saved workout plan'
                : t.builder.heading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {savedProfile.onboardingCompletedAt
                ? sv
                  ? 'Din plan utgår från dina sparade uppgifter. Rätta vikt, mål eller begränsningar när du behöver.'
                  : 'Your plan uses your saved profile. Update weight, goals or limitations whenever needed.'
                : t.builder.subheading}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-success)]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {sv
                  ? 'Ändringar klara för kontots sparning—kontrollera sparstatus.'
                  : 'Changes queued for account saving—check the save status.'}
              </span>
            )}
            {savedProfile.onboardingCompletedAt && view !== 'edit' && (
              <button
                type="button"
                className="experience-button secondary"
                onClick={editProfile}
              >
                {sv ? 'Redigera profil och plan' : 'Edit profile & plan'}
              </button>
            )}
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  if (
                    view === 'edit' &&
                    !window.confirm(
                      sv
                        ? 'Kasta osparade profiländringar?'
                        : 'Discard unsaved profile changes?'
                    )
                  )
                    return;
                  setView('funnel');
                }}
                className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  view === 'funnel'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.tabFunnel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    view === 'edit' &&
                    !window.confirm(
                      sv
                        ? 'Kasta osparade profiländringar?'
                        : 'Discard unsaved profile changes?'
                    )
                  )
                    return;
                  setView('schedule');
                }}
                className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  view === 'schedule'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.tabSchedule}
              </button>
            </div>
          </div>
        </div>

        {/* Non-medical advice notice */}
        <div className="mb-8 flex items-start gap-3 rounded-xl border border-[var(--accent-warning-raw)]/40 bg-[var(--accent-warning-soft)] p-4 text-sm text-[var(--text-primary)]">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-warning)]"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            <strong className="font-semibold">
              {t.builder.disclaimerTitle}
            </strong>{' '}
            {t.builder.disclaimerBody}
          </p>
        </div>

        {view === 'funnel' ? (
          <OnboardingFunnel
            profile={profile}
            todayDay={schedule[(new Date().getDay() + 6) % 7] || schedule[0]}
            onSaveProfile={onSaveProfile}
            onLaunchTimer={(day) => {
              finishSetup();
              onStartDay(day);
            }}
            onOpenScheduleTab={finishSetup}
          />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Explicit profile draft: saved history is not edited by these controls. */}
            {view === 'edit' ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {t.builder.profileTitle}
                </h3>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      {t.builder.weightLabel}
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={weightDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setWeightDraft(raw);
                        const parsed = Number(raw.replace(',', '.'));
                        if (
                          Number.isFinite(parsed) &&
                          parsed >= 35 &&
                          parsed <= 250
                        ) {
                          updateField('weightKg', Math.round(parsed * 2) / 2);
                        }
                      }}
                      onBlur={() =>
                        commitNumberField(
                          'weightKg',
                          weightDraft,
                          setWeightDraft,
                          35,
                          250,
                          0.5
                        )
                      }
                      className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm font-medium tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      {t.builder.heightLabel}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={heightDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setHeightDraft(raw);
                        const parsed = Number(raw.replace(',', '.'));
                        if (
                          Number.isFinite(parsed) &&
                          parsed >= 120 &&
                          parsed <= 230
                        ) {
                          updateField('heightCm', Math.round(parsed));
                        }
                      }}
                      onBlur={() =>
                        commitNumberField(
                          'heightCm',
                          heightDraft,
                          setHeightDraft,
                          120,
                          230,
                          1
                        )
                      }
                      className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm font-medium tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      {t.builder.ageLabel}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={ageDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setAgeDraft(raw);
                        const parsed = Number(raw);
                        if (
                          Number.isFinite(parsed) &&
                          parsed >= 14 &&
                          parsed <= 95
                        ) {
                          updateField('age', Math.round(parsed));
                        }
                      }}
                      onBlur={() =>
                        commitNumberField(
                          'age',
                          ageDraft,
                          setAgeDraft,
                          14,
                          95,
                          1
                        )
                      }
                      className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm font-medium tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </label>
                </div>

                <p className="mt-2.5 text-xs text-[var(--text-muted)] tabular-nums">
                  {t.builder.bmiLabel}: {bmi ? formatNumber(bmi, 1) : '–'} (
                  {bmiLabel})
                </p>

                <label className="block mt-4">
                  {f.goalTitle}
                  <select
                    className="experience-input"
                    value={profile.goal}
                    onChange={(e) =>
                      updateField('goal', e.target.value as UserProfile['goal'])
                    }
                  >
                    {(
                      ['strength', 'endurance', 'mobility', 'recomp'] as const
                    ).map((goal) => (
                      <option key={goal} value={goal}>
                        {f.goals[goal].title}
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset className="mt-4 grid gap-3 sm:grid-cols-3">
                  <legend>{f.baseTitle}</legend>
                  {(['pushups', 'squats', 'plankSec'] as const).map((key) => (
                    <label key={key}>
                      {key === 'pushups'
                        ? f.pushupsLabel
                        : key === 'squats'
                          ? f.squatsLabel
                          : f.plankLabel}
                      <input
                        className="experience-input"
                        type="number"
                        min={0}
                        max={key === 'plankSec' ? 7200 : 1000}
                        value={profile.baseline[key]}
                        onChange={(e) => {
                          const value = Number(e.target.value);
                          if (
                            Number.isInteger(value) &&
                            value >= 0 &&
                            value <= (key === 'plankSec' ? 7200 : 1000)
                          )
                            setDraft((d) => ({
                              ...d,
                              baseline: { ...d.baseline, [key]: value },
                            }));
                        }}
                      />
                    </label>
                  ))}
                </fieldset>
                {/* Level */}
                <div className="mt-5">
                  <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.builder.levelLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[var(--bg-subtle)] p-1">
                    {LEVEL_OPTIONS.map((level) => {
                      const active = profile.level === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => updateField('level', level)}
                          className={`min-h-[40px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {t.builder.levels[level]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Progression Phase */}
                <div className="mt-5">
                  <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.builder.progressionLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[var(--bg-subtle)] p-1">
                    {PROGRESSION_PHASES.map((phase) => {
                      const active = profile.progressionPhase === phase;
                      return (
                        <button
                          key={phase}
                          type="button"
                          onClick={() => updateField('progressionPhase', phase)}
                          className={`min-h-[38px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {t.builder.progressionItems[phase].label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    {t.builder.progressionNoteLabel}:{' '}
                    {t.builder.progressionItems[profile.progressionPhase].desc}
                  </p>
                </div>

                {/* Timer format */}
                <div className="mt-5">
                  <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.builder.modeLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[var(--bg-subtle)] p-1">
                    {(
                      [
                        { id: 'circle', label: t.builder.circleLabel },
                        { id: 'emom', label: t.builder.emomLabel },
                      ] as { id: WorkoutMode; label: string }[]
                    ).map((mode) => {
                      const active = profile.preferredMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => updateField('preferredMode', mode.id)}
                          className={`min-h-[40px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Injuries */}
                <div className="mt-5">
                  <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.builder.injuriesLabel}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_INJURIES.map((area) => {
                      const selected = profile.injuries.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleInjury(area)}
                          className={`min-h-[40px] rounded-lg border px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            selected
                              ? 'border-[var(--accent-warning-raw)] bg-[var(--accent-warning-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {selected
                            ? `✓ ${t.builder.injuries[area]}`
                            : t.builder.injuries[area]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="mt-5 block">
                  <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.builder.notesLabel}
                  </span>
                  <textarea
                    rows={2}
                    value={profile.injuryNotes}
                    onChange={(e) => updateField('injuryNotes', e.target.value)}
                    placeholder={t.builder.notesPlaceholder}
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </label>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      {totalAdaptations} {t.builder.swapsCount}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => updateField('injuries', [])}
                    className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    {t.builder.clearInjuries}
                  </button>
                </div>
                <div className="flex flex-wrap gap-3 mt-5">
                  <button
                    type="button"
                    className="experience-button"
                    onClick={() => {
                      onSaveProfile({
                        ...draft,
                        updatedAt: new Date().toISOString(),
                      });
                      setView('schedule');
                      setSavedNotice(true);
                    }}
                  >
                    {sv
                      ? 'Spara profil och uppdatera plan'
                      : 'Save profile & update plan'}
                  </button>
                  <button
                    type="button"
                    className="experience-button secondary"
                    onClick={() => {
                      setDraft(structuredClone(savedProfile));
                      setView('schedule');
                    }}
                  >
                    {sv ? 'Avbryt' : 'Cancel'}
                  </button>
                </div>
                <p className="text-xs mt-3">
                  {sv
                    ? 'Rättelser ändrar framtida planering, inte historisk vikt eller träningsloggar.'
                    : 'Corrections update future planning, not historical weight entries or workout logs.'}
                </p>
              </div>
            ) : (
              <div className="experience-card lg:col-span-5 space-y-3">
                <h3 className="font-bold">
                  {sv ? 'Dina sparade uppgifter' : 'Your saved profile'}
                </h3>
                <p>
                  {profile.age} {sv ? 'år' : 'years'} · {profile.weightKg} kg ·{' '}
                  {profile.heightCm} cm
                </p>
                <p>
                  {t.builder.levels[profile.level]} ·{' '}
                  {profile.preferredMode === 'emom'
                    ? 'EMOM'
                    : t.builder.circleLabel}
                </p>
                <p>{f.goals[profile.goal].title}</p>
                <p>
                  {profile.injuries.length
                    ? profile.injuries
                        .map((i) => t.builder.injuries[i])
                        .join(', ')
                    : t.builder.noLimitations}
                </p>
                <button
                  type="button"
                  className="experience-button secondary"
                  onClick={editProfile}
                >
                  {sv ? 'Redigera profil och plan' : 'Edit profile & plan'}
                </button>
                {!savedProfile.onboardingCompletedAt && (
                  <button
                    type="button"
                    className="experience-button"
                    onClick={finishSetup}
                  >
                    {sv
                      ? 'Använd och spara denna plan'
                      : 'Use and save this plan'}
                  </button>
                )}
              </div>
            )}

            {/* Right: Weekly 5+2 schedule */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {t.builder.scheduleTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.builder.levels[profile.level]} ·{' '}
                    {t.builder.progressionItems[profile.progressionPhase].label}{' '}
                    ·{' '}
                    {profile.injuries.length > 0
                      ? `${t.builder.adaptedFor} ${profile.injuries
                          .map((i) => t.builder.injuries[i].toLowerCase())
                          .join(', ')}`
                      : t.builder.noLimitations}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartDay(activeDay)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t.builder.startDay} {activeDayCopy.dayName}
                  </span>
                </button>
              </div>

              <div
                role="tablist"
                aria-label={t.builder.daysTabLabel}
                className="mt-5 grid grid-cols-4 gap-1.5 sm:grid-cols-7"
              >
                {schedule.map((day) => {
                  const isActive = day.dayIndex === activeDay.dayIndex;
                  const dc = t.builder.days[day.dayKey];
                  return (
                    <button
                      key={day.dayKey}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => setSelectedDayIdx(day.dayIndex)}
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="whitespace-nowrap">
                        {dc.dayName.slice(0, 3)}
                      </span>
                      <span className="mt-0.5 text-[11px] font-normal text-[var(--text-muted)] tabular-nums">
                        {day.isRestDay
                          ? t.builder.restLabel
                          : day.adaptationsCount > 0
                            ? `${day.adaptationsCount} ${t.builder.swapsShort}`
                            : '15m'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h4 className="font-display text-xl font-bold text-[var(--text-primary)]">
                      {activeDayCopy.dayName}: {activeDayCopy.title}
                    </h4>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {activeDayCopy.focus}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-medium text-[var(--text-muted)]">
                    15:00 ·{' '}
                    {activeDay.mode === 'emom'
                      ? 'EMOM'
                      : profile.progressionPhase === 'week_1_2'
                        ? `${t.builder.circleShort} 40/20`
                        : `${t.builder.circleShort} 45/15`}
                  </span>
                </div>

                {(
                  [
                    { label: t.builder.warmupBlock, items: activeDay.warmup },
                    {
                      label: `${t.builder.mainBlock} (${
                        activeDay.mode === 'emom'
                          ? 'EMOM'
                          : profile.progressionPhase === 'week_1_2'
                            ? `${t.builder.circleShort} 40/20`
                            : `${t.builder.circleShort} 45/15`
                      })`,
                      items: activeDay.main,
                    },
                    {
                      label: t.builder.cooldownBlock,
                      items: activeDay.cooldown,
                    },
                  ] as const
                ).map((block) => (
                  <div key={block.label} className="mt-5">
                    <h5 className="text-xs font-semibold text-[var(--text-muted)]">
                      {block.label}
                    </h5>
                    <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                      {block.items.map((ex, idx) => {
                        const exCopy = t.library.exercises[ex.exerciseId];
                        const replacedName = ex.replacedFrom
                          ? (t.library.exercises[ex.replacedFrom.id]?.name ??
                            ex.replacedFrom.id)
                          : '';
                        const injuryText = ex.replacedFrom
                          ? ex.replacedFrom.injuryKeys
                              .map((k) => t.builder.injuries[k].toLowerCase())
                              .join(', ')
                          : '';

                        return (
                          <li
                            key={`${block.label}-${ex.exerciseId}-${idx}`}
                            className="flex flex-col justify-between gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-4"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {exCopy?.name ?? ex.exerciseId}
                                </span>
                                <span className="text-xs text-[var(--text-muted)]">
                                  {t.library.categories[ex.category]}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {exCopy?.cue}
                              </p>
                              {ex.replacedFrom && (
                                <p className="mt-1 inline-flex flex-wrap items-center gap-1 text-xs font-medium text-[var(--accent-warning)]">
                                  <ArrowRight
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {ex.replacedFrom.reasonType === 'beginner'
                                      ? t.builder.replacedByBeginner.replace(
                                          '{name}',
                                          replacedName
                                        )
                                      : t.builder.replacedByInjury
                                          .replace('{name}', replacedName)
                                          .replace('{injuries}', injuryText)}
                                  </span>
                                </p>
                              )}
                            </div>
                            <span className="font-mono-num text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0">
                              {ex.repsOrSec}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
