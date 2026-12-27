import { useState } from 'react';
import { useI18n } from '../i18n';
import { StoryCopy } from '../i18n/types';

function StoryCard({ story }: { story: StoryCopy }) {
  const { t } = useI18n();
  const [imgError, setImgError] = useState(false);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      {story.imageUrl && !imgError && (
        <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
          <img
            src={story.imageUrl}
            alt={story.imageAlt ?? story.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className="text-xs text-[var(--text-muted)]">
          <span>{story.timeframe}</span>
          <span aria-hidden="true"> · </span>
          <span>{story.metricLabel}</span>
          <span aria-hidden="true"> · </span>
          <span>{story.injuriesAdapted}</span>
        </div>

        <h3 className="mt-2 font-display text-lg font-bold text-[var(--text-primary)]">
          {story.name}, {story.age}
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">{story.role}</p>

        <p className="mt-3 text-sm font-semibold text-[var(--accent-success)]">
          {story.result}
        </p>

        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          &ldquo;{story.quote}&rdquo;
        </p>

        <p className="mt-auto pt-4 text-xs text-[var(--text-muted)]">
          {t.stories.goalLabel}: {story.goal}
        </p>
      </div>
    </article>
  );
}

export function SuccessStories() {
  const { t } = useI18n();
  const photoStories = t.stories.items.filter((s) => Boolean(s.imageUrl));
  const featuredNoteStory = t.stories.items.find((s) => !s.imageUrl);

  return (
    <section
      id="resultat"
      className="border-b border-[var(--border-subtle)] py-14 sm:py-18"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.stories.heading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {t.stories.subheading}
            </p>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{t.stories.meta}</p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {photoStories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>

        {featuredNoteStory && (
          <article className="mt-6 flex flex-col justify-between gap-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:flex-row md:items-center md:p-8">
            <div className="max-w-2xl">
              <div className="text-xs text-[var(--text-muted)]">
                <span>{featuredNoteStory.timeframe}</span>
                <span aria-hidden="true"> · </span>
                <span>{featuredNoteStory.metricLabel}</span>
                <span aria-hidden="true"> · </span>
                <span>{featuredNoteStory.injuriesAdapted}</span>
              </div>
              <p className="mt-3 text-base leading-relaxed text-[var(--text-primary)] sm:text-lg">
                &ldquo;{featuredNoteStory.quote}&rdquo;
              </p>
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
                <strong className="font-semibold text-[var(--text-primary)]">
                  {featuredNoteStory.name}, {featuredNoteStory.age}
                </strong>{' '}
                — {featuredNoteStory.role}
              </p>
            </div>
            <div className="shrink-0 md:text-right">
              <p className="text-xs text-[var(--text-muted)]">
                {t.stories.resultLabel}
              </p>
              <p className="mt-1 font-display text-lg font-bold text-[var(--accent-success)]">
                {featuredNoteStory.result}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {t.stories.goalLabel}: {featuredNoteStory.goal}
              </p>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
