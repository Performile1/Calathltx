import { useCommunity } from '../context/CommunityContext';
import { ExerciseVideoExport } from './ExerciseVideoExport';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Pause, Play } from 'lucide-react';
import { getExerciseVisual } from '../data/exercises';
import { useI18n } from '../i18n';
import { ExerciseMotionDemo } from './ExerciseMotionDemo';

interface ExerciseVisualProps {
  exerciseId: string;
  alt: string;
  compact?: boolean;
  showPlayer?: boolean;
  /** Default view when showPlayer is true (defaults to 'animation') */
  defaultMode?: 'image' | 'animation';
  /** Auto-play the biomechanical animation when mounted in player mode */
  autoPlay?: boolean;
  /** Optional click handler for compact thumbnails (e.g. expand card to watch demo) */
  onThumbnailClick?: () => void;
}

const UI_COPY: Record<
  string,
  {
    phases: [string, string, string];
    animationTab: string;
    imageTab: string;
    playLabel: string;
    pauseLabel: string;
    slowLabel: string;
    normalLabel: string;
    watchBadge: string;
  }
> = {
  en: {
    phases: ['Lower', 'Hold', 'Drive'],
    animationTab: 'Motion',
    imageTab: 'Illustration',
    playLabel: 'Play',
    pauseLabel: 'Pause',
    slowLabel: '0.5×',
    normalLabel: '1×',
    watchBadge: 'Demo',
  },
  sv: {
    phases: ['Sänk', 'Håll', 'Press'],
    animationTab: 'Rörelse',
    imageTab: 'Illustration',
    playLabel: 'Spela',
    pauseLabel: 'Pausa',
    slowLabel: '0.5×',
    normalLabel: '1×',
    watchBadge: 'Film',
  },
  fr: {
    phases: ['Desc.', 'Tenir', 'Pousser'],
    animationTab: 'Mouvement',
    imageTab: 'Illustration',
    playLabel: 'Lire',
    pauseLabel: 'Pause',
    slowLabel: '0.5×',
    normalLabel: '1×',
    watchBadge: 'Démo',
  },
  de: {
    phases: ['Senken', 'Halten', 'Drücken'],
    animationTab: 'Bewegung',
    imageTab: 'Illustration',
    playLabel: 'Start',
    pauseLabel: 'Pause',
    slowLabel: '0.5×',
    normalLabel: '1×',
    watchBadge: 'Demo',
  },
};

export function ExerciseVisual({
  exerciseId,
  alt,
  compact = false,
  showPlayer = false,
  defaultMode = 'animation',
  autoPlay = true,
  onThumbnailClick,
}: ExerciseVisualProps) {
  const { locale } = useI18n();
  const visual = getExerciseVisual(exerciseId);
  const { settings } = useCommunity();
  const { t } = useI18n();
  const guidance = t.library.exercises[exerciseId];
  const reviewed = settings.videos.find((v) => v.exerciseId === exerciseId);
  const frame = useRef<HTMLDivElement>(null);
  const restorePlaying = useRef(false);
  const copy = UI_COPY[locale] ?? UI_COPY.en;
  const phaseLabels =
    exerciseId === 'thoracic_rotation'
      ? {
          en: ['Rotate', 'Hold', 'Return'],
          sv: ['Rotera', 'Håll', 'Återgå'],
          fr: ['Tourner', 'Tenir', 'Revenir'],
          de: ['Drehen', 'Halten', 'Zurück'],
        }[locale]
      : visual.tempoLabel === 'ISO'
        ? {
            en: ['Set', 'Hold', 'Release'],
            sv: ['Ställ in', 'Håll', 'Släpp'],
            fr: ['Placer', 'Tenir', 'Relâcher'],
            de: ['Position', 'Halten', 'Lösen'],
          }[locale]
        : copy.phases;

  const [mode, setMode] = useState<'image' | 'animation'>(defaultMode);
  const [playing, setPlaying] = useState(
    () =>
      autoPlay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [slowMo, setSlowMo] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setMode(defaultMode);
    setPlaying(
      autoPlay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    setPhaseIdx(0);
  }, [exerciseId, defaultMode, autoPlay]);

  const handlePhaseChange = useCallback((phase: 0 | 1 | 2) => {
    setPhaseIdx(phase);
  }, []);

  if (compact) {
    const inner = (
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#F3EFE7]">
        <img
          src={visual.imageUrl}
          alt={alt}
          className="h-full w-full object-contain"
        />
        {onThumbnailClick && (
          <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded-md bg-[#1E293B]/85 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
            <span>{copy.watchBadge}</span>
          </span>
        )}
      </div>
    );

    if (onThumbnailClick) {
      return (
        <button
          type="button"
          onClick={onThumbnailClick}
          aria-label={`${copy.playLabel}: ${alt}`}
          className="shrink-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer transition-transform hover:scale-[1.03]"
        >
          {inner}
        </button>
      );
    }

    return inner;
  }

  const totalCadence =
    visual.cadenceSec[0] + visual.cadenceSec[1] + visual.cadenceSec[2];

  return (
    <div className="space-y-2.5">
      {showPlayer && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
            <button
              type="button"
              onClick={() => setMode('animation')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'animation'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.animationTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('image')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'image'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.imageTab}</span>
            </button>
          </div>

          {mode === 'animation' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSlowMo((s) => !s)}
                className={`inline-flex h-7 items-center rounded-md border px-2 font-mono-num text-[11px] font-semibold transition-colors cursor-pointer ${
                  slowMo
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {slowMo ? copy.slowLabel : copy.normalLabel}
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-[#1E293B] px-2.5 text-[11px] font-semibold text-white hover:bg-[#334155] cursor-pointer"
              >
                {playing ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>{copy.pauseLabel}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>{copy.playLabel}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      <div
        ref={frame}
        className="relative aspect-[16/11] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#F6F1E7]"
      >
        {mode === 'animation' && showPlayer ? (
          <>
            <ExerciseMotionDemo
              exerciseId={exerciseId}
              playing={playing}
              slowMo={slowMo}
              onPhaseChange={handlePhaseChange}
              onTogglePlay={() => setPlaying((p) => !p)}
            />
            {!playing && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1E293B]/10">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#1E293B]/85 text-white shadow-md">
                  <Play
                    className="ml-0.5 h-5 w-5 fill-current"
                    aria-hidden="true"
                  />
                </span>
              </div>
            )}
          </>
        ) : (
          <img
            src={visual.imageUrl}
            alt={alt}
            className="h-full w-full object-contain p-2"
          />
        )}
      </div>

      {showPlayer && (
        <div className="grid grid-cols-3 gap-1.5">
          {([0, 1, 2] as const).map((idx) => {
            const active = mode === 'animation' && playing && phaseIdx === idx;
            const pct = Math.round(
              (visual.cadenceSec[idx] / totalCadence) * 100
            );
            return (
              <div
                key={idx}
                className={`rounded-md border px-2 py-1 text-center text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                }`}
              >
                <span>{phaseLabels[idx]}</span>
                <span className="ml-1 font-mono-num">
                  {visual.cadenceSec[idx]}s
                </span>
                <span className="sr-only">({pct}%)</span>
              </div>
            );
          })}
        </div>
      )}
      {showPlayer && (
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <p>
            <strong>Schematic preview — not professionally reviewed.</strong>{' '}
            Stable support joints should stay still; movement belongs at the
            working joints. Stop if there is pain.
          </p>
          {guidance && (
            <details>
              <summary className="cursor-pointer font-semibold">
                Setup, breathing & common mistakes
              </summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                {guidance.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <p className="mt-2">
                Breathe continuously; avoid straining or holding your breath.
                Use a comfortable range.{' '}
                {exerciseId === 'pushup_pike'
                  ? 'Keep hips lifted, hands and feet planted, and move ribcage and hips together. Avoid collapsing the neck or flaring the elbows. This shows a controlled partial range.'
                  : exerciseId === 'thoracic_rotation'
                    ? 'Keep the pelvis stable. Let the ribcage, crossed arms and gaze turn together; do not force the neck or swing an arm in place of trunk rotation.'
                    : 'Avoid rushing, bouncing, or moving through pain.'}
              </p>
              <p className="mt-2">Easier: {guidance.easier}</p>
              <p>Harder: {guidance.harder}</p>
            </details>
          )}
          {reviewed && (
            <p>
              <a
                className="underline"
                href={`https://www.youtube.com/watch?v=${reviewed.youtubeId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch the coach-reviewed video on YouTube
              </a>{' '}
              · {reviewed.reviewer} · {reviewed.reviewedAt}
            </p>
          )}
          {mode === 'animation' && (
            <ExerciseVideoExport
              container={frame}
              exerciseName={alt}
              onRecording={(recording) => {
                if (recording) {
                  restorePlaying.current = playing;
                  setPlaying(true);
                } else setPlaying(restorePlaying.current);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
