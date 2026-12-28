import { articleDisplay } from '../utils/starterArticles';
import { ArticleMetadata } from './ArticleMetadata';
import { articleTags } from '../utils/articleSeo';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Clock, X } from 'lucide-react';
import { ADMIN_COPY } from '../data/adminI18n';
import { useI18n } from '../i18n';
import { BlogCategory, BlogPost } from '../types/calcomp';

interface BlogSectionProps {
  posts: BlogPost[];
}

const CATEGORIES: BlogCategory[] = [
  'training',
  'technique',
  'injury',
  'story',
  'update',
  'nutrition',
  'sleep',
  'recovery',
];

export function BlogSection({ posts }: BlogSectionProps) {
  const { locale, formatDate } = useI18n();
  const copy = ADMIN_COPY[locale].blog;
  const [showEnglish, setShowEnglish] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | BlogCategory
  >('all');
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  const display = useMemo(() => articleDisplay(posts), [posts]);
  const visiblePosts = useMemo(() => {
    return display.posts.filter((post) => {
      if (post.status !== 'published') return false;
      if (
        post.locale !== 'all' &&
        post.locale !== locale &&
        !(showEnglish && post.locale === 'en')
      )
        return false;
      if (selectedCategory !== 'all' && post.category !== selectedCategory)
        return false;
      return true;
    });
  }, [display, locale, selectedCategory, showEnglish]);

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get('article');
    const post = visiblePosts.find((p) => p.slug === slug);
    if (post) setActivePost(post);
  }, [visiblePosts]);
  function openArticle(post: BlogPost | null) {
    setActivePost(post);
    const url = new URL(window.location.href);
    if (post) url.searchParams.set('article', post.slug);
    else url.searchParams.delete('article');
    window.history.replaceState({}, '', url);
  }
  return (
    <section
      id="blogg"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 py-14 sm:py-16"
    >
      <ArticleMetadata post={activePost} />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {copy.heading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {copy.subheading}
            </p>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {display.useStarters
              ? locale === 'sv'
                ? 'Startguider'
                : 'Starter guides'
              : copy.meta}
          </p>
        </div>

        {display.useStarters && (
          <p className="mb-4 text-sm" role="note">
            {locale === 'sv'
              ? 'Här visas inbyggda redaktionella startguider. Publicerade CMS-artiklar ersätter dessa när de är tillgängliga. Guiderna är inte professionellt granskade.'
              : 'Showing built-in editorial starter guides, not confirmed CMS publications. Published CMS articles replace these when available. These guides are not professionally reviewed.'}
          </p>
        )}
        {locale !== 'en' && (
          <label className="mb-4 flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={showEnglish}
              onChange={(e) => setShowEnglish(e.target.checked)}
            />
            Include English articles
          </label>
        )}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[36px] rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {copy.allCategories}
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[36px] rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {copy.categories[cat]}
            </button>
          ))}
        </div>

        {visiblePosts.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <BookOpen
              className="mx-auto h-6 w-6 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              {copy.emptyState}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visiblePosts.map((post) => (
              <article
                key={post.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--bg-subtle)]">
                  <img
                    src={post.imageUrl}
                    alt={post.imageAlt || post.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                    <span className="font-semibold text-[var(--accent-primary)]">
                      {copy.categories[post.category]}
                    </span>
                    <span className="font-mono-num">
                      {formatDate(post.date)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs">
                    {articleTags(post.tags)
                      .map((tag) => `#${tag}`)
                      .join(' · ')}
                  </p>
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[var(--text-primary)]">
                    {post.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {post.excerpt}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {post.readMinutes} {copy.readMinutes}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openArticle(post)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span>{copy.readMore}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {activePost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="blog-reader-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <article className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
            <div className="relative aspect-[16/8] w-full shrink-0 overflow-hidden bg-[var(--bg-subtle)]">
              <img
                src={activePost.imageUrl}
                alt={activePost.imageAlt || activePost.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => openArticle(null)}
                aria-label={copy.closeArticle}
                className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-surface)]/95 text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--accent-primary)]">
                  {copy.categories[activePost.category]}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activePost.author}</span>
                <span>
                  {activePost.authorCredentials ||
                    'Author credentials not supplied'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {formatDate(activePost.date)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {activePost.readMinutes} {copy.readMinutes}
                </span>
              </div>
              <p className="mt-3 text-xs">
                {activePost.reviewedBy
                  ? `Reviewed by ${activePost.reviewedBy}${activePost.reviewedAt ? ` · ${formatDate(activePost.reviewedAt)}` : ''}`
                  : 'Not professionally reviewed. General education, not medical advice.'}
              </p>
              {activePost.sourceUrl && (
                <p className="mt-2 text-sm">
                  <a
                    className="underline"
                    href={activePost.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Read the source
                  </a>
                </p>
              )}
              {activePost.relatedExerciseIds?.length ? (
                <p className="mt-2 text-sm">
                  <a
                    className="underline"
                    href="#ovningar"
                    onClick={() => openArticle(null)}
                  >
                    Related movement:{' '}
                    {activePost.relatedExerciseIds
                      .map((id) => id.replaceAll('_', ' '))
                      .join(', ')}
                  </a>
                </p>
              ) : null}
              {activePost.imageCaption && (
                <p className="text-xs">{activePost.imageCaption}</p>
              )}
              <p className="text-xs">
                {articleTags(activePost.tags)
                  .map((tag) => `#${tag}`)
                  .join(' · ')}
              </p>
              <h2
                id="blog-reader-title"
                className="mt-3 font-display text-2xl font-extrabold leading-tight text-[var(--text-primary)] sm:text-3xl"
              >
                {activePost.title}
              </h2>
              <p className="mt-3 text-base font-medium leading-relaxed text-[var(--text-secondary)]">
                {activePost.excerpt}
              </p>
              <div className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-6 text-sm leading-relaxed text-[var(--text-primary)] sm:text-base">
                {activePost.body
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
              </div>
              <div className="mt-8 flex justify-end border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => openArticle(null)}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  {copy.closeArticle}
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
