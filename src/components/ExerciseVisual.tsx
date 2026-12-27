import { useExerciseMedia } from '../context/ExerciseMediaContext';
import { ExerciseVideoPreview } from './ExerciseVideoPreview';
import { useCommunity } from '../context/CommunityContext';
import { useI18n } from '../i18n';
import { ExerciseIllustration } from './ExerciseIllustration';

interface ExerciseVisualProps {
  exerciseId: string;
  alt: string;
  compact?: boolean;
  showPlayer?: boolean;
  onThumbnailClick?: () => void;
}

export function ExerciseVisual({
  exerciseId,
  alt,
  compact = false,
  showPlayer = false,
  onThumbnailClick,
}: ExerciseVisualProps) {
  const { locale, t } = useI18n();
  const guidance = t.library.exercises[exerciseId];
  const { settings } = useCommunity();
  const { records } = useExerciseMedia();
  const media = records[exerciseId];
  const reviewed = settings.videos.find(
    (video) => video.exerciseId === exerciseId
  );
  const illustration = (
    <ExerciseIllustration
      exerciseId={exerciseId}
      alt={alt}
      locale={locale}
      compact={compact}
      media={media}
    />
  );

  if (compact) {
    const label = {
      sv: 'Visa teknik',
      en: 'View technique',
      fr: 'Voir la technique',
      de: 'Technik ansehen',
    }[locale];
    return onThumbnailClick ? (
      <button
        type="button"
        onClick={onThumbnailClick}
        aria-label={`${label}: ${alt}`}
        className="w-28 shrink-0 cursor-pointer rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      >
        <span className="block" aria-hidden="true">
          {illustration}
        </span>
      </button>
    ) : (
      <div className="w-28 shrink-0">{illustration}</div>
    );
  }

  return (
    <div className="space-y-2.5">
      {illustration}
      {showPlayer && guidance && (
        <details className="text-xs text-[var(--text-secondary)]">
          <summary className="cursor-pointer font-semibold">
            {t.library.stepsHeading}
          </summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {guidance.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
          <p className="mt-2">
            {t.library.easierHeading}: {guidance.easier}
          </p>
          <p>
            {t.library.harderHeading}: {guidance.harder}
          </p>
        </details>
      )}
      {showPlayer && media?.videoUrl && (
        <ExerciseVideoPreview
          key={media.videoUrl}
          url={media.videoUrl}
          title={
            {
              sv: 'Se övningsvideo',
              en: 'Watch exercise video',
              fr: 'Voir la vidéo',
              de: 'Übungsvideo ansehen',
            }[locale]
          }
        />
      )}
      {showPlayer && !media && reviewed && (
        <a
          className="block text-xs text-[var(--text-secondary)] underline"
          href={`https://www.youtube.com/watch?v=${reviewed.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {
            {
              sv: 'Se tränargranskad video',
              en: 'Watch the coach-reviewed video',
              fr: 'Voir la vidéo validée par un coach',
              de: 'Trainergeprüftes Video ansehen',
            }[locale]
          }
          {' · '}
          {reviewed.reviewer} · {reviewed.reviewedAt}
        </a>
      )}
    </div>
  );
}
