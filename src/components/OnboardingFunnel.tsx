import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Play, RotateCcw } from 'lucide-react';
import { FUNNEL_COPY } from '../data/funnelI18n';
import { useI18n } from '../i18n';
import {
  ALL_INJURIES,
  FunnelGoal,
  InjuryArea,
  ScheduledDay,
  UserProfile,
  WorkoutMode,
} from '../types/calcomp';
import {
  computeBmiValue,
  computeReadinessScore,
} from '../utils/scheduleGenerator';

interface OnboardingFunnelProps {
  profile: UserProfile;
  todayDay: ScheduledDay;
  onSaveProfile: (next: UserProfile) => void;
  onLaunchTimer: (day: ScheduledDay) => void;
  onOpenScheduleTab: () => void;
}

const TOTAL_STEPS = 8;
const GOALS: FunnelGoal[] = ['endurance', 'strength', 'recomp', 'mobility'];

export function OnboardingFunnel({
  profile,
  todayDay,
  onSaveProfile,
  onLaunchTimer,
  onOpenScheduleTab,
}: OnboardingFunnelProps) {
  const { locale, t, formatNumber } = useI18n();
  const f = FUNNEL_COPY[locale];

  const [step, setStep] = useState(0);
  const [checkedCount, setCheckedCount] = useState(0);
  const [ageDraft, setAgeDraft] = useState(String(profile.age));
  const [heightDraft, setHeightDraft] = useState(String(profile.heightCm));
  const [weightDraft, setWeightDraft] = useState(String(profile.weightKg));

  useEffect(() => {
    setAgeDraft(String(profile.age));
  }, [profile.age]);

  useEffect(() => {
    setHeightDraft(String(profile.heightCm));
  }, [profile.heightCm]);

  useEffect(() => {
    setWeightDraft(String(profile.weightKg));
  }, [profile.weightKg]);

  function clampNumber(
    raw: string,
    min: number,
    max: number,
    fallback: number
  ) {
    const parsed = Number(raw.replace(',', '.'));
    if (!Number.isFinite(parsed) || raw.trim() === '') return fallback;
    return Math.max(min, Math.min(max, parsed));
  }

  function handleAgeInput(raw: string) {
    setAgeDraft(raw);
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 14 && parsed <= 95) {
      update('age', Math.round(parsed));
    }
  }

  function commitAge() {
    const clamped = Math.round(clampNumber(ageDraft, 14, 95, profile.age));
    update('age', clamped);
    setAgeDraft(String(clamped));
  }

  function handleHeightInput(raw: string) {
    setHeightDraft(raw);
    const parsed = Number(raw.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed >= 120 && parsed <= 230) {
      update('heightCm', Math.round(parsed));
    }
  }

  function commitHeight() {
    const clamped = Math.round(
      clampNumber(heightDraft, 120, 230, profile.heightCm)
    );
    update('heightCm', clamped);
    setHeightDraft(String(clamped));
  }

  function handleWeightInput(raw: string) {
    setWeightDraft(raw);
    const parsed = Number(raw.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed >= 35 && parsed <= 250) {
      update('weightKg', Math.round(parsed * 2) / 2);
    }
  }

  function commitWeight() {
    const clamped =
      Math.round(clampNumber(weightDraft, 35, 250, profile.weightKg) * 2) / 2;
    update('weightKg', clamped);
    setWeightDraft(String(clamped));
  }

  // Staged readiness animation on Step 7 (index 6)
  useEffect(() => {
    if (step !== 6) {
      setCheckedCount(0);
      return;
    }
    const timers: number[] = [];
    f.readyChecks.forEach((_, idx) => {
      timers.push(
        window.setTimeout(
          () => {
            setCheckedCount(idx + 1);
          },
          260 * (idx + 1)
        )
      );
    });
    timers.push(
      window.setTimeout(() => {
        setStep(7);
      }, 1500)
    );
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [step, f.readyChecks.length]);

  const bmi = computeBmiValue(profile.weightKg, profile.heightCm);
  const loadIndex = Math.round(
    (profile.weightKg / Math.max(120, profile.heightCm)) * 100
  );
  const readiness = computeReadinessScore(profile);
  const pct = Math.round(((step + 1) / TOTAL_STEPS) * 100);

  const ageBracket =
    profile.age < 30
      ? f.ageBrackets.young
      : profile.age < 45
        ? f.ageBrackets.prime
        : f.ageBrackets.masters;

  function update<K extends keyof UserProfile>(key: K, val: UserProfile[K]) {
    onSaveProfile({ ...profile, [key]: val });
  }

  function toggleInjury(area: InjuryArea) {
    const exists = profile.injuries.includes(area);
    update(
      'injuries',
      exists
        ? profile.injuries.filter((i) => i !== area)
        : [...profile.injuries, area]
    );
  }

  function commitActiveStep() {
    if (step === 0) commitAge();
    if (step === 1) {
      const heightCm = Math.round(
        clampNumber(heightDraft, 120, 230, profile.heightCm)
      );
      const weightKg =
        Math.round(clampNumber(weightDraft, 35, 250, profile.weightKg) * 2) / 2;
      onSaveProfile({ ...profile, heightCm, weightKg });
      setHeightDraft(String(heightCm));
      setWeightDraft(String(weightKg));
    }
  }
  function handleNext() {
    commitActiveStep();
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    }
  }

  function handleBack() {
    commitActiveStep();
    if (step > 0) {
      setStep((s) => (s === 7 ? 5 : s - 1));
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleBack();
    } else if (e.key === 'Enter' && step < 6) {
      e.preventDefault();
      handleNext();
    }
  }

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="mx-auto max-w-4xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm focus:outline-none sm:p-8"
    >
      {/* Tactile 8-segment progress bar */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-mono-num text-[var(--text-muted)]">
          <span>{f.stepOf(step + 1, TOTAL_STEPS)}</span>
          <span>{pct}%</span>
        </div>
        <div className="grid grid-cols-8 gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              onClick={() => {
                if (i !== 6) setStep(i);
              }}
              className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                i <= step
                  ? 'bg-[var(--accent-primary)]'
                  : 'bg-[var(--bg-subtle)]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="min-h-[260px]">
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-[var(--accent-primary)]">
                {f.ageKicker}
              </p>
              <h3 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {f.ageTitle}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {f.ageSub}
              </p>
            </div>

            <div className="flex flex-col items-center gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 sm:p-8">
              <div className="flex items-baseline gap-2.5">
                <input
                  aria-label={f.ageTitle}
                  type="number"
                  inputMode="numeric"
                  min={14}
                  max={95}
                  value={ageDraft}
                  onChange={(e) => handleAgeInput(e.target.value)}
                  onBlur={commitAge}
                  className="w-24 border-b-2 border-[var(--accent-primary)] bg-transparent text-center font-mono-num text-5xl font-bold text-[var(--text-primary)] focus:outline-none sm:w-28 sm:text-6xl"
                />
                <span className="text-base font-medium text-[var(--text-muted)]">
                  {f.ageUnit}
                </span>
              </div>

              <input
                type="range"
                min={14}
                max={95}
                value={profile.age}
                onChange={(e) => update('age', Number(e.target.value))}
                className="w-full max-w-md cursor-pointer accent-[var(--accent-primary)]"
              />

              <p className="text-xs font-semibold text-[var(--accent-success)]">
                {ageBracket}
              </p>
            </div>

            <p className="text-xs text-[var(--text-muted)]">{f.ageHint}</p>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {f.hwTitle}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {f.hwSub}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 space-y-4">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  {f.heightLabel}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="-1 cm"
                    onClick={() =>
                      update('heightCm', Math.max(120, profile.heightCm - 1))
                    }
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={f.heightLabel}
                    value={heightDraft}
                    onChange={(e) => handleHeightInput(e.target.value)}
                    onBlur={commitHeight}
                    className="h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-center font-mono-num text-2xl font-bold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="+1 cm"
                    onClick={() =>
                      update('heightCm', Math.min(230, profile.heightCm + 1))
                    }
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <input
                  type="range"
                  aria-label={f.heightLabel}
                  min={120}
                  max={230}
                  step={1}
                  value={profile.heightCm}
                  onChange={(e) => update('heightCm', Number(e.target.value))}
                  className="w-full cursor-pointer accent-[var(--accent-primary)]"
                />
                <div className="flex justify-between font-mono-num text-[11px] text-[var(--text-muted)]">
                  <span>120 cm</span>
                  <span>230 cm</span>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 space-y-4">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  {f.weightLabel}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="-0.5 kg"
                    onClick={() =>
                      update(
                        'weightKg',
                        Math.max(
                          35,
                          Math.round((profile.weightKg - 0.5) * 2) / 2
                        )
                      )
                    }
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={f.weightLabel}
                    value={weightDraft}
                    onChange={(e) => handleWeightInput(e.target.value)}
                    onBlur={commitWeight}
                    className="h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-center font-mono-num text-2xl font-bold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="+0.5 kg"
                    onClick={() =>
                      update(
                        'weightKg',
                        Math.min(
                          250,
                          Math.round((profile.weightKg + 0.5) * 2) / 2
                        )
                      )
                    }
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <input
                  type="range"
                  aria-label={f.weightLabel}
                  min={35}
                  max={200}
                  step={0.5}
                  value={Math.min(200, profile.weightKg)}
                  onChange={(e) => update('weightKg', Number(e.target.value))}
                  className="w-full cursor-pointer accent-[var(--accent-primary)]"
                />
                <div className="flex justify-between font-mono-num text-[11px] text-[var(--text-muted)]">
                  <span>35 kg</span>
                  <span>200 kg</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              <div className="p-4 sm:p-5">
                <p className="text-xs text-[var(--text-muted)]">{f.bmiLabel}</p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-[var(--accent-primary)]">
                  {formatNumber(bmi, 1)}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="text-xs text-[var(--text-muted)]">
                  {f.loadIndexLabel}
                </p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-[var(--accent-success)]">
                  {formatNumber(loadIndex, 0)} pts
                </p>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {f.goalTitle}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {f.goalSub}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {GOALS.map((goalId) => {
                const active = profile.goal === goalId;
                const copy = f.goals[goalId];
                return (
                  <button
                    key={goalId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update('goal', goalId)}
                    className={`rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[var(--text-primary)]">
                        {copy.title}
                      </span>
                      {active && (
                        <Check
                          className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                      {copy.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {f.injTitle}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {f.injSub}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                aria-pressed={profile.injuries.length === 0}
                onClick={() => update('injuries', [])}
                className={`min-h-[42px] rounded-lg border px-4 text-sm font-semibold transition-colors cursor-pointer ${
                  profile.injuries.length === 0
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {f.injNone}
              </button>

              {ALL_INJURIES.map((area) => {
                const active = profile.injuries.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleInjury(area)}
                    className={`min-h-[42px] rounded-lg border px-4 text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent-warning-raw)] bg-[var(--accent-warning-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {active
                      ? `✓ ${t.builder.injuries[area]}`
                      : t.builder.injuries[area]}
                  </button>
                );
              })}
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {f.injNotesLabel}
              </span>
              <textarea
                rows={2}
                value={profile.injuryNotes}
                onChange={(e) => update('injuryNotes', e.target.value)}
                placeholder={f.injNotesPlaceholder}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {f.baseTitle}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {f.baseSub}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                  {f.pushupsLabel}
                </span>
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={profile.baseline.pushups}
                  onChange={(e) =>
                    update('baseline', {
                      ...profile.baseline,
                      pushups: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-2xl font-bold text-[var(--text-primary)]"
                />
              </label>

              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                  {f.squatsLabel}
                </span>
                <input
                  type="number"
                  min={0}
                  max={250}
                  value={profile.baseline.squats}
                  onChange={(e) =>
                    update('baseline', {
                      ...profile.baseline,
                      squats: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-2xl font-bold text-[var(--text-primary)]"
                />
              </label>

              <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                  {f.plankLabel}
                </span>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={profile.baseline.plankSec}
                  onChange={(e) =>
                    update('baseline', {
                      ...profile.baseline,
                      plankSec: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-2xl font-bold text-[var(--text-primary)]"
                />
              </label>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {f.modeTitle}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {f.modeSub}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                {
                  id: 'circle' as WorkoutMode,
                  title: f.circleTitle,
                  desc: f.circleDesc,
                },
                {
                  id: 'emom' as WorkoutMode,
                  title: f.emomTitle,
                  desc: f.emomDesc,
                },
              ].map((m) => {
                const active = profile.preferredMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update('preferredMode', m.id)}
                    className={`rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg font-bold text-[var(--text-primary)]">
                        {m.title}
                      </span>
                      {active && (
                        <Check
                          className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                      {m.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="flex flex-col items-center justify-center space-y-6 py-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--accent-primary)] font-mono-num text-sm font-bold text-white">
              CC
            </div>
            <div>
              <h3 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                {f.readyTitle}
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {f.readySub}
              </p>
            </div>
            <ul className="w-full max-w-md space-y-2.5 text-left">
              {f.readyChecks.map((line, idx) => {
                const done = idx < checkedCount;
                return (
                  <li
                    key={line}
                    className={`flex items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm transition-opacity duration-300 ${
                      done ? 'opacity-100' : 'opacity-35'
                    }`}
                  >
                    <Check
                      className="h-4 w-4 shrink-0 text-[var(--accent-success)]"
                      aria-hidden="true"
                    />
                    <span className="font-medium text-[var(--text-primary)]">
                      {line}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  {f.planTitle}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {f.planSub}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-center">
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {f.readinessScore}
                  </p>
                  <p className="font-mono-num text-xl font-bold text-[var(--accent-success)]">
                    {readiness}/100
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-center">
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {f.bmiShort}
                  </p>
                  <p className="font-mono-num text-xl font-bold text-[var(--accent-primary)]">
                    {formatNumber(bmi, 1)}
                  </p>
                </div>
              </div>
            </div>

            {/* Today's auto-swapped workout preview */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {todayDay.main.map((ex, i) => {
                const exCopy = t.library.exercises[ex.exerciseId];
                return (
                  <div
                    key={`${ex.exerciseId}-${i}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                  >
                    <div className="min-w-0">
                      <p className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        0{i + 1} · {profile.preferredMode.toUpperCase()}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                        {exCopy?.name ?? ex.exerciseId}
                      </p>
                    </div>
                    {ex.replacedFrom && (
                      <span className="shrink-0 text-xs font-semibold text-[var(--accent-warning)]">
                        {f.autoSwapTag}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 4-week milestone projection */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
              <p className="mb-3 text-xs font-semibold text-[var(--text-muted)]">
                {f.milestonesTitle}
              </p>
              <div className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
                {f.milestones.map((m) => (
                  <div
                    key={m}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-medium text-[var(--text-primary)]"
                  >
                    {m}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onLaunchTimer(todayDay)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] cursor-pointer"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{f.launchTimer}</span>
              </button>

              <button
                type="button"
                onClick={onOpenScheduleTab}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <span>
                  {locale === 'sv'
                    ? 'Spara plan och visa veckoschema'
                    : locale === 'de'
                      ? 'Plan speichern und Wochenplan öffnen'
                      : locale === 'fr'
                        ? 'Enregistrer le programme et ouvrir la semaine'
                        : 'Save plan & view weekly schedule'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setStep(0)}
                className="inline-flex min-h-[46px] items-center gap-1.5 px-3 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{f.restartFunnel}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer (hidden during calculating animation) */}
      {step !== 6 && (
        <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
          <button
            type="button"
            disabled={step === 0}
            onClick={handleBack}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{f.back}</span>
          </button>

          <span className="hidden font-mono-num text-[11px] text-[var(--text-muted)] sm:inline">
            {f.kbdHint}
          </span>

          {step < 7 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              <span>{step === 5 ? f.calculate : f.continue}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenScheduleTab}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[var(--accent-success)] px-5 text-sm font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              <span>
                {locale === 'sv'
                  ? 'Spara plan och visa veckoschema'
                  : locale === 'de'
                    ? 'Plan speichern und Wochenplan öffnen'
                    : locale === 'fr'
                      ? 'Enregistrer le programme et ouvrir la semaine'
                      : 'Save plan & view weekly schedule'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
