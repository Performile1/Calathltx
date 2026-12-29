import { getTodayIso } from '../services/gamificationStore';
import { ShareAchievement } from './ShareAchievement';
import { useCommunity } from '../context/CommunityContext';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  MicOff,
  Pause,
  PauseCircle,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useI18n } from '../i18n';
import {
  Locale,
  ProgressionPhase,
  ScheduledDay,
  WorkoutExerciseEntry,
  WorkoutLog,
  WorkoutMode,
} from '../types/calcomp';
import {
  cancelSpeech,
  playCountdownBeep,
  playRestCue,
  playWorkStartCue,
  playWorkoutCompleteCue,
  speakText,
} from '../utils/audio';
import { ExerciseVisual } from './ExerciseVisual';

const VOICE_UI_COPY: Record<
  Locale,
  {
    pauseBetweenLabel: string;
    voiceOn: string;
    voiceOff: string;
    pausedForNext: string;
    nextSpeech: (name: string) => string;
    restSpeech: (name: string) => string;
    startSpeech: (name: string) => string;
    doneSpeech: string;
    pressStartCue: string;
  }
> = {
  en: {
    pauseBetweenLabel: 'Pause between',
    voiceOn: 'Voice on',
    voiceOff: 'Voice off',
    pausedForNext: 'Paused — ready for next exercise',
    nextSpeech: (name) => `Next exercise: ${name}`,
    restSpeech: (name) => `Rest. Next exercise: ${name}`,
    startSpeech: (name) => `Starting: ${name}`,
    doneSpeech: 'Workout complete. Great job.',
    pressStartCue: 'Press Resume when you are ready to begin.',
  },
  sv: {
    pauseBetweenLabel: 'Pausa mellan',
    voiceOn: 'Röst på',
    voiceOff: 'Röst av',
    pausedForNext: 'Pausad — redo för nästa övning',
    nextSpeech: (name) => `Nästa övning: ${name}`,
    restSpeech: (name) => `Vila. Nästa övning: ${name}`,
    startSpeech: (name) => `Startar: ${name}`,
    doneSpeech: 'Passet är klart. Bra jobbat.',
    pressStartCue: 'Tryck på Fortsätt när du är redo.',
  },
  fr: {
    pauseBetweenLabel: 'Pause entre',
    voiceOn: 'Voix activée',
    voiceOff: 'Voix coupée',
    pausedForNext: 'En pause — prêt pour l’exercice suivant',
    nextSpeech: (name) => `Prochain exercice : ${name}`,
    restSpeech: (name) => `Repos. Prochain exercice : ${name}`,
    startSpeech: (name) => `Début : ${name}`,
    doneSpeech: 'Séance terminée. Bravo.',
    pressStartCue: 'Appuyez sur Reprendre quand vous êtes prêt.',
  },
  de: {
    pauseBetweenLabel: 'Pause dazwischen',
    voiceOn: 'Stimme an',
    voiceOff: 'Stimme aus',
    pausedForNext: 'Pausiert — bereit für die nächste Übung',
    nextSpeech: (name) => `Nächste Übung: ${name}`,
    restSpeech: (name) => `Pause. Nächste Übung: ${name}`,
    startSpeech: (name) => `Start: ${name}`,
    doneSpeech: 'Training abgeschlossen. Gut gemacht.',
    pressStartCue: 'Drücke Fortsetzen, wenn du bereit bist.',
  },
};

interface TimerSegment {
  id: string;
  exerciseId: string;
  phase: 'warmup' | 'work' | 'rest' | 'cooldown';
  label: string;
  exerciseName: string;
  cue: string;
  repsOrSec: string;
  durationSec: number;
  roundLabel?: string;
}

interface WorkoutTimerProps {
  startRequest?: number;
  activeDay: ScheduledDay;
  progressionPhase: ProgressionPhase;
  bodyWeightKg: number;
  onLogWorkout: (log: Omit<WorkoutLog, 'id'>) => void;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function WorkoutTimerRunner({
  startRequest = 0,
  activeDay,
  progressionPhase,
  bodyWeightKg,
  onLogWorkout,
}: WorkoutTimerProps) {
  const { locale, t, formatNumber } = useI18n();
  const voiceCopy = VOICE_UI_COPY[locale];
  const [mode, setMode] = useState<WorkoutMode>(activeDay.mode);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [pauseBetweenExercises, setPauseBetweenExercises] = useState(true);
  const [pausedBetween, setPausedBetween] = useState(false);
  const community = useCommunity();
  const [isRunning, setIsRunning] = useState(false);
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [elapsedInSegment, setElapsedInSegment] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loggedJustNow, setLoggedJustNow] = useState(false);
  const [rpe, setRpe] = useState(7);
  const [workoutNote, setWorkoutNote] = useState('');

  const lastCueRef = useRef<string>('');

  const circleWorkSec = progressionPhase === 'week_1_2' ? 40 : 45;
  const circleRestSec = progressionPhase === 'week_1_2' ? 20 : 15;
  const dayCopy = t.builder.days[activeDay.dayKey];

  useEffect(() => {
    cancelSpeech();
    setMode(activeDay.mode);
    setIsRunning(false);
    setPausedBetween(false);
    setSegmentIndex(0);
    setElapsedInSegment(0);
    setFinished(false);
    setLoggedJustNow(false);
  }, [activeDay.dayIndex, activeDay.mode, progressionPhase]);

  const segments = useMemo<TimerSegment[]>(() => {
    const list: TimerSegment[] = [];
    const exInfo = (id: string) =>
      t.library.exercises[id] ?? { name: id, cue: '' };

    // 1. Warm-up: 90s (2 × 45s)
    const warmupList =
      activeDay.warmup.length > 0
        ? activeDay.warmup
        : activeDay.main.slice(0, 1);
    const w1 = warmupList[0];
    const w2 = warmupList[1] ?? warmupList[0];
    list.push(
      {
        id: 'wu-1',
        exerciseId: w1.exerciseId,
        phase: 'warmup',
        label: t.timer.phaseWarmup,
        exerciseName: exInfo(w1.exerciseId).name,
        cue: exInfo(w1.exerciseId).cue,
        repsOrSec: '45 s',
        durationSec: 45,
        roundLabel: t.timer.partLabel.replace('{p}', '1'),
      },
      {
        id: 'wu-2',
        exerciseId: w2.exerciseId,
        phase: 'warmup',
        label: t.timer.phaseWarmup,
        exerciseName: exInfo(w2.exerciseId).name,
        cue: exInfo(w2.exerciseId).cue,
        repsOrSec: '45 s',
        durationSec: 45,
        roundLabel: t.timer.partLabel.replace('{p}', '2'),
      }
    );

    // 2. Main block: 12 min (720s)
    const mainPool = activeDay.main.length > 0 ? activeDay.main : warmupList;
    const totalSlots = 12;
    const totalRounds = Math.ceil(totalSlots / mainPool.length);

    for (let i = 0; i < totalSlots; i++) {
      const ex = mainPool[i % mainPool.length];
      const nextEx = mainPool[(i + 1) % mainPool.length];
      const roundNum = Math.floor(i / mainPool.length) + 1;
      const info = exInfo(ex.exerciseId);
      const nextInfo = exInfo(nextEx.exerciseId);

      if (mode === 'circle') {
        list.push(
          {
            id: `main-work-${i}`,
            exerciseId: ex.exerciseId,
            phase: 'work',
            label: `${t.timer.phaseWork} · ${t.timer.circleFormatLabel
              .replace('{work}', String(circleWorkSec))
              .replace('{rest}', String(circleRestSec))}`,
            exerciseName: info.name,
            cue: info.cue,
            repsOrSec: ex.repsOrSec,
            durationSec: circleWorkSec,
            roundLabel: t.timer.roundLabel
              .replace('{r}', String(roundNum))
              .replace('{total}', String(totalRounds)),
          },
          {
            id: `main-rest-${i}`,
            exerciseId: nextEx.exerciseId,
            phase: 'rest',
            label: t.timer.phaseRest,
            exerciseName: `${t.timer.nextPrefix} ${nextInfo.name}`,
            cue: t.timer.restCue,
            repsOrSec: `${circleRestSec} s`,
            durationSec: circleRestSec,
            roundLabel: t.timer.roundLabel
              .replace('{r}', String(roundNum))
              .replace('{total}', String(totalRounds)),
          }
        );
      } else {
        list.push({
          id: `emom-${i}`,
          exerciseId: ex.exerciseId,
          phase: 'work',
          label: t.timer.phaseWorkEmom.replace('{n}', String(i + 1)),
          exerciseName: info.name,
          cue: `${t.timer.emomCuePrefix} ${ex.repsOrSec} ${t.timer.emomCueSuffix}`,
          repsOrSec: ex.repsOrSec,
          durationSec: 60,
          roundLabel: t.timer.minuteLabel.replace('{m}', String(i + 1)),
        });
      }
    }

    // 3. Cool-down: 90s (2 × 45s)
    const coolList =
      activeDay.cooldown.length > 0 ? activeDay.cooldown : warmupList;
    const c1 = coolList[0];
    const c2 = coolList[1] ?? coolList[0];
    list.push(
      {
        id: 'cd-1',
        exerciseId: c1.exerciseId,
        phase: 'cooldown',
        label: t.timer.phaseCooldown,
        exerciseName: exInfo(c1.exerciseId).name,
        cue: exInfo(c1.exerciseId).cue,
        repsOrSec: '45 s',
        durationSec: 45,
        roundLabel: t.timer.partLabel.replace('{p}', '1'),
      },
      {
        id: 'cd-2',
        exerciseId: c2.exerciseId,
        phase: 'cooldown',
        label: t.timer.phaseCooldown,
        exerciseName: exInfo(c2.exerciseId).name,
        cue: exInfo(c2.exerciseId).cue,
        repsOrSec: '45 s',
        durationSec: 45,
        roundLabel: t.timer.partLabel.replace('{p}', '2'),
      }
    );

    return list;
  }, [activeDay, mode, circleWorkSec, circleRestSec, t]);

  const totalDurationSec = useMemo(
    () => segments.reduce((sum, s) => sum + s.durationSec, 0),
    [segments]
  );

  const elapsedTotalSec = useMemo(() => {
    if (finished) return totalDurationSec;
    const before = segments
      .slice(0, segmentIndex)
      .reduce((sum, s) => sum + s.durationSec, 0);
    return before + elapsedInSegment;
  }, [segments, segmentIndex, elapsedInSegment, finished, totalDurationSec]);

  const currentSegment = segments[segmentIndex] ?? segments[0];
  const nextSegment = segments[segmentIndex + 1];
  const remainingInSegment = Math.max(
    0,
    currentSegment.durationSec - elapsedInSegment
  );
  const remainingTotal = Math.max(0, totalDurationSec - elapsedTotalSec);

  function cleanExerciseName(seg: TimerSegment): string {
    if (seg.phase === 'rest') {
      return seg.exerciseName.replace(t.timer.nextPrefix, '').trim();
    }
    return seg.exerciseName;
  }

  useEffect(() => {
    if (!isRunning || finished) return;

    const timer = window.setInterval(() => {
      const nextElapsed = elapsedInSegment + 1;
      const left = currentSegment.durationSec - nextElapsed;

      if (soundEnabled && left > 0 && left <= 3) {
        const key = `cd-${segmentIndex}-${left}`;
        if (lastCueRef.current !== key) {
          lastCueRef.current = key;
          playCountdownBeep();
        }
      }

      if (nextElapsed >= currentSegment.durationSec) {
        const nextIdx = segmentIndex + 1;
        if (nextIdx >= segments.length) {
          setIsRunning(false);
          setPausedBetween(false);
          setFinished(true);
          setElapsedInSegment(currentSegment.durationSec);
          if (soundEnabled) playWorkoutCompleteCue();
          if (voiceEnabled) speakText(voiceCopy.doneSpeech, locale);
          return;
        }

        const upcoming = segments[nextIdx];
        setSegmentIndex(nextIdx);
        setElapsedInSegment(0);

        if (upcoming.phase === 'rest') {
          setPausedBetween(false);
          if (soundEnabled) playRestCue();
          if (voiceEnabled) {
            speakText(
              voiceCopy.restSpeech(cleanExerciseName(upcoming)),
              locale
            );
          }
          return;
        }

        if (pauseBetweenExercises) {
          setIsRunning(false);
          setPausedBetween(true);
        } else {
          setPausedBetween(false);
        }
        if (soundEnabled) {
          if (upcoming.phase === 'cooldown') {
            playRestCue();
          } else {
            playWorkStartCue();
          }
        }
        if (voiceEnabled) {
          speakText(voiceCopy.nextSpeech(upcoming.exerciseName), locale);
        }
        return;
      }

      setElapsedInSegment(nextElapsed);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    isRunning,
    finished,
    elapsedInSegment,
    segmentIndex,
    currentSegment,
    segments,
    soundEnabled,
    voiceEnabled,
    pauseBetweenExercises,
    locale,
    voiceCopy,
  ]);

  useEffect(() => {
    if (startRequest > 0 && !activeDay.isRestDay) {
      handleReset();
      setIsRunning(true);
      if (community.uid && community.ready) void community.run('startSession');
      if (soundEnabled) playWorkStartCue();
      if (voiceEnabled && segments[0])
        speakText(voiceCopy.startSpeech(segments[0].exerciseName), locale);
    }
    // A new request is a deliberate Today-button action; normal timer state changes
    // must not restart a paused workout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startRequest]);

  function handleStartPause() {
    if (!isRunning && community.uid && community.ready)
      void community.run('startSession');
    if (finished) {
      handleReset();
      setIsRunning(true);
      if (soundEnabled) playWorkStartCue();
      if (voiceEnabled && segments[0]) {
        speakText(voiceCopy.startSpeech(segments[0].exerciseName), locale);
      }
      return;
    }
    if (!isRunning) {
      setPausedBetween(false);
      if (soundEnabled && elapsedInSegment === 0) playWorkStartCue();
      if (voiceEnabled && segmentIndex === 0 && elapsedInSegment === 0) {
        speakText(voiceCopy.startSpeech(currentSegment.exerciseName), locale);
      }
    }
    setIsRunning((prev) => !prev);
  }

  function handleSkip() {
    if (finished) return;
    const nextIdx = segmentIndex + 1;
    if (nextIdx >= segments.length) {
      setIsRunning(false);
      setPausedBetween(false);
      setFinished(true);
      if (soundEnabled) playWorkoutCompleteCue();
      if (voiceEnabled) speakText(voiceCopy.doneSpeech, locale);
      return;
    }
    const upcoming = segments[nextIdx];
    setSegmentIndex(nextIdx);
    setElapsedInSegment(0);

    if (upcoming.phase === 'rest') {
      setPausedBetween(false);
      if (soundEnabled) playRestCue();
      if (voiceEnabled) {
        speakText(voiceCopy.restSpeech(cleanExerciseName(upcoming)), locale);
      }
    } else {
      if (pauseBetweenExercises) {
        setIsRunning(false);
        setPausedBetween(true);
      }
      if (soundEnabled) playWorkStartCue();
      if (voiceEnabled) {
        speakText(voiceCopy.nextSpeech(upcoming.exerciseName), locale);
      }
    }
  }

  function handleReset() {
    cancelSpeech();
    setIsRunning(false);
    setPausedBetween(false);
    setSegmentIndex(0);
    setElapsedInSegment(0);
    setFinished(false);
    setLoggedJustNow(false);
    lastCueRef.current = '';
  }

  function handleModeSwitch(nextMode: WorkoutMode) {
    if (nextMode === mode) return;
    cancelSpeech();
    setMode(nextMode);
    setIsRunning(false);
    setPausedBetween(false);
    setSegmentIndex(0);
    setElapsedInSegment(0);
    setFinished(false);
    setLoggedJustNow(false);
  }

  function handleMarkComplete() {
    if (community.uid && community.ready) void community.run('finishSession');
    const entries: WorkoutExerciseEntry[] = activeDay.main.map((ex) => ({
      id: ex.exerciseId,
      name: t.library.exercises[ex.exerciseId]?.name ?? ex.exerciseId,
      repsOrSec: ex.repsOrSec,
      rpe,
    }));

    onLogWorkout({
      date: getTodayIso(),
      title: `${dayCopy.dayName}: ${dayCopy.title}`,
      mode,
      durationMin: 15,
      bodyWeightKg,
      exercises: entries,
      completed: true,
      notes: workoutNote.trim() || undefined,
    });
    setFinished(true);
    setIsRunning(false);
    setLoggedJustNow(true);
    setWorkoutNote('');
    if (soundEnabled) playWorkoutCompleteCue();
  }

  const ringRadius = 96;
  const ringCirc = 2 * Math.PI * ringRadius;
  const segProgress = finished
    ? 1
    : currentSegment.durationSec > 0
      ? elapsedInSegment / currentSegment.durationSec
      : 0;
  const strokeDashoffset = ringCirc * (1 - segProgress);

  const ringStrokeColor =
    finished || currentSegment.phase === 'cooldown'
      ? 'var(--accent-success)'
      : currentSegment.phase === 'rest'
        ? 'var(--accent-warning-raw)'
        : 'var(--accent-primary)';

  const totalPct = Math.round((elapsedTotalSec / totalDurationSec) * 100);

  return (
    <section
      id="timer"
      className="scroll-mt-48 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 py-14 sm:py-18"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.timer.heading}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
              {t.timer.activeSession}{' '}
              <strong className="font-semibold text-[var(--text-primary)]">
                {dayCopy.dayName} – {dayCopy.title}
              </strong>
              {activeDay.adaptationsCount > 0 && (
                <span>
                  {' '}
                  · {activeDay.adaptationsCount} {t.timer.swapsActive}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                onClick={() => handleModeSwitch('circle')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'circle'
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.timer.circleFormatLabel
                  .replace('{work}', String(circleWorkSec))
                  .replace('{rest}', String(circleRestSec))}
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('emom')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'emom'
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                EMOM
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPauseBetweenExercises((prev) => !prev)}
              aria-pressed={pauseBetweenExercises}
              className={`inline-flex h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium cursor-pointer transition-colors ${
                pauseBetweenExercises
                  ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <PauseCircle
                className={`h-4 w-4 ${
                  pauseBetweenExercises
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
                aria-hidden="true"
              />
              <span>{voiceCopy.pauseBetweenLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setVoiceEnabled((prev) => {
                  if (prev) cancelSpeech();
                  return !prev;
                });
              }}
              aria-pressed={voiceEnabled}
              className="inline-flex h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {voiceEnabled ? (
                <>
                  <Mic
                    className="h-4 w-4 text-[var(--accent-success)]"
                    aria-hidden="true"
                  />
                  <span>{voiceCopy.voiceOn}</span>
                </>
              ) : (
                <>
                  <MicOff
                    className="h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <span>{voiceCopy.voiceOff}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? t.timer.soundOff : t.timer.soundOn}
              className="inline-flex h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {soundEnabled ? (
                <>
                  <Volume2
                    className="h-4 w-4 text-[var(--accent-success)]"
                    aria-hidden="true"
                  />
                  <span>{t.timer.soundOn}</span>
                </>
              ) : (
                <>
                  <VolumeX
                    className="h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <span>{t.timer.soundOff}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-7">
            <div className="flex w-full items-center justify-between text-xs text-[var(--text-muted)]">
              <span>
                {finished ? t.timer.completedTag : currentSegment.label}
                {!finished && currentSegment.roundLabel
                  ? ` · ${currentSegment.roundLabel}`
                  : ''}
              </span>
              <span className="font-mono-num">
                {t.timer.remainingTotal} {formatClock(remainingTotal)}
              </span>
            </div>

            <div className="relative my-6 flex h-[228px] w-[228px] items-center justify-center">
              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 220 220"
                aria-hidden="true"
              >
                <circle
                  cx="110"
                  cy="110"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="12"
                />
                <circle
                  cx="110"
                  cy="110"
                  r={ringRadius}
                  fill="none"
                  stroke={ringStrokeColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-300 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <span className="font-mono-num text-5xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {finished ? '00:00' : formatClock(remainingInSegment)}
                </span>
                <span className="mt-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  {finished
                    ? t.timer.doneTitle
                    : currentSegment.phase === 'rest'
                      ? t.timer.phaseRest
                      : currentSegment.phase === 'warmup'
                        ? t.timer.phaseWarmup
                        : currentSegment.phase === 'cooldown'
                          ? t.timer.phaseCooldown
                          : t.timer.phaseWork}
                </span>
              </div>
            </div>

            <div className="w-full text-center">
              {!finished && (
                <div className="mx-auto mb-4 w-full max-w-[300px]">
                  <ExerciseVisual
                    exerciseId={currentSegment.exerciseId}
                    alt={currentSegment.exerciseName}
                    showPlayer
                  />
                </div>
              )}
              {pausedBetween && !finished && (
                <p className="mb-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                  {voiceCopy.pausedForNext}
                </p>
              )}
              <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                {finished ? t.timer.doneHeading : currentSegment.exerciseName}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
                {finished
                  ? t.timer.doneCue
                  : pausedBetween
                    ? voiceCopy.pressStartCue
                    : currentSegment.cue}
              </p>
              {!finished && (
                <p className="mt-2 font-mono-num text-xs text-[var(--text-muted)]">
                  {t.timer.guidelineLabel} {currentSegment.repsOrSec}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleStartPause}
                className="inline-flex min-h-[48px] min-w-[148px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>{t.timer.pause}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {finished
                        ? t.timer.runAgain
                        : elapsedTotalSec > 0
                          ? t.timer.resume
                          : t.timer.start}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSkip}
                disabled={finished}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                <span>{t.timer.next}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label={t.timer.reset}
                className="inline-flex h-[48px] w-[48px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 w-full">
              <div className="mb-1.5 flex justify-between text-xs text-[var(--text-muted)] tabular-nums">
                <span>
                  {t.timer.progressLabel} ({totalPct}%)
                </span>
                <span>
                  {formatClock(elapsedTotalSec)} /{' '}
                  {formatClock(totalDurationSec)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                  style={{ width: `${totalPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {t.timer.queueHeading}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {t.timer.queueMeta
                  .replace(
                    '{current}',
                    String(Math.min(segmentIndex + 1, segments.length))
                  )
                  .replace('{total}', String(segments.length))}
              </p>

              <div className="mt-4 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {nextSegment ? (
                  segments
                    .slice(segmentIndex + 1, segmentIndex + 5)
                    .map((seg) => (
                      <div
                        key={seg.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {seg.exerciseName}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {seg.label}
                          </p>
                        </div>
                        <span className="font-mono-num text-xs text-[var(--text-secondary)] shrink-0">
                          {formatClock(seg.durationSec)}
                        </span>
                      </div>
                    ))
                ) : (
                  <p className="py-4 text-sm text-[var(--text-secondary)]">
                    {t.timer.queueDone}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                {t.timer.markCompleteHeading}
              </h4>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {t.timer.markCompleteDesc
                  .replace('{count}', String(activeDay.main.length))
                  .replace('{weight}', `${formatNumber(bodyWeightKg, 1)} kg`)}
              </p>

              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <label htmlFor="timer-rpe">{t.timer.rpeLabel}</label>
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {rpe} / 10
                  </span>
                </div>
                <input
                  id="timer-rpe"
                  type="range"
                  min={1}
                  max={10}
                  value={rpe}
                  onChange={(e) => setRpe(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[var(--accent-primary)]"
                />
              </div>

              <input
                type="text"
                value={workoutNote}
                onChange={(e) => setWorkoutNote(e.target.value)}
                placeholder={t.timer.notePlaceholder}
                className="mt-3 h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />

              <button
                type="button"
                onClick={handleMarkComplete}
                className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-success)] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.timer.markCompleteBtn}</span>
              </button>

              {loggedJustNow && (
                <p className="mt-2.5 text-center text-xs font-medium text-[var(--accent-success)]">
                  {t.timer.savedMsg}
                </p>
              )}
              {loggedJustNow && (
                <ShareAchievement
                  text="I logged a 15-minute calathltx workout. Join me!"
                  label="Share my workout"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


export function WorkoutTimer(props: WorkoutTimerProps) {
  if (!props.activeDay.main.length) {
    return <section id="timer" className="experience-card mx-auto my-8 max-w-6xl" role="status">No suitable active exercises are available for this day. Review the catalog and injury settings with a qualified professional. Do not substitute a movement marked avoid.</section>;
  }
  const ids = [...props.activeDay.warmup, ...props.activeDay.main, ...props.activeDay.cooldown].map((e) => e.exerciseId).join(',');
  return <WorkoutTimerRunner key={`${props.activeDay.dayIndex}:${ids}`} {...props} />;
}
