import { PageMetadata } from './PageMetadata';
import { resolveExerciseSeo } from '../utils/exerciseSeo';
import { articleTags } from '../utils/articleSeo';
import { getReferencePoseImage } from '../utils/exerciseIllustration';
import { useExerciseMedia } from '../context/ExerciseMediaContext';
import { applyCatalogPolicy } from '../utils/catalogPolicy';
import { useCommunity } from '../context/CommunityContext';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Lock,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  EXERCISES,
  PUBLIC_PREVIEW_EXERCISE_IDS,
  getExerciseMetaById,
} from '../data/exerciseCatalog';
import { useI18n } from '../i18n';
import {
  ALL_CATEGORIES,
  ExerciseCategory,
  InjuryArea,
  Locale,
  UserPlan,
} from '../types/calcomp';
import { ExerciseVisual } from './ExerciseVisual';

interface ExerciseLibraryProps {
  isLoggedIn: boolean;
  plan: UserPlan;
  userInjuries: InjuryArea[];
  onUpgradeClick: () => void;
  onOpenAuth: () => void;
}

const GATE_COPY: Record<
  Locale,
  {
    previewTitle: string;
    previewBody: (shown: number, total: number) => string;
    ctaSignIn: string;
    lockedTag: string;
  }
> = {
  en: {
    previewTitle: 'Previewing 4 of 30 exercises',
    previewBody: (shown, total) =>
      `Create a free account (no credit card required) to unlock the full exercise library, motion tempo guides, and injury swaps — ${shown} of ${total} shown right now.`,
    ctaSignIn: 'Sign in',
    lockedTag: 'Member library',
  },
  sv: {
    previewTitle: 'Visar 4 av 30 övningar som exempel',
    previewBody: (shown, total) =>
      `Skapa ett gratis konto (inget kreditkort krävs) för att låsa upp hela övningsbiblioteket, tempoguider och skadebyten — just nu visas ${shown} av ${total}.`,
    ctaSignIn: 'Logga in',
    lockedTag: 'Medlemsbibliotek',
  },
  fr: {
    previewTitle: 'Aperçu de 4 exercices sur 30',
    previewBody: (shown, total) =>
      `Créez un compte gratuit (sans carte bancaire) pour débloquer toute la bibliothèque — ${shown} sur ${total} affichés.`,
    ctaSignIn: 'Connexion',
    lockedTag: 'Réservé aux membres',
  },
  de: {
    previewTitle: 'Vorschau: 4 von 30 Übungen',
    previewBody: (shown, total) =>
      `Erstelle ein kostenloses Konto (ohne Kreditkarte), um alle 30 Übungen freizuschalten — aktuell ${shown} von ${total} sichtbar.`,
    ctaSignIn: 'Anmelden',
    lockedTag: 'Mitgliederbereich',
  },
};

export function ExerciseLibrary({
  isLoggedIn,
  plan,
  userInjuries,
  onUpgradeClick,
  onOpenAuth,
}: ExerciseLibraryProps) {
  const { records } = useExerciseMedia();
  const catalog = useMemo(
    () => applyCatalogPolicy(EXERCISES, records),
    [records]
  );
  const { locale, t } = useI18n();
  const { settings } = useCommunity();
  const gate = GATE_COPY[locale];
  const campaignLabel =
    !settings.campaign.enabled ||
    settings.campaign.endsAt < new Date().toISOString().slice(0, 10)
      ? {
          en: 'View membership',
          sv: 'Visa medlemskap',
          fr: 'Voir les abonnements',
          de: 'Mitgliedschaft ansehen',
        }[locale]
      : {
          en: `Explore the ${settings.campaign.months}-month launch offer`,
          sv: `Se lanseringserbjudandet: ${settings.campaign.months} månader`,
          fr: `Offre de lancement : ${settings.campaign.months} mois`,
          de: `Startangebot: ${settings.campaign.months} Monate`,
        }[locale];
  const [category, setCategory] = useState<'all' | ExerciseCategory>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const publicCount = catalog.filter((e) =>
    PUBLIC_PREVIEW_EXERCISE_IDS.includes(e.id)
  ).length;
  const previewTitle = gate.previewTitle
    .replace('4', String(publicCount))
    .replace('30', String(catalog.length));
  const basicCount = catalog.filter((e) => !e.isPro).length;

  const filtered = useMemo(() => {
    const basePool = isLoggedIn
      ? catalog
      : catalog.filter((ex) => PUBLIC_PREVIEW_EXERCISE_IDS.includes(ex.id));

    const q = query.trim().toLowerCase();
    return basePool.filter((ex) => {
      if (category !== 'all' && ex.category !== category) return false;
      if (!q) return true;
      const copy = t.library.exercises[ex.id];
      const catLabel = t.library.categories[ex.category];
      return (
        (copy?.name.toLowerCase().includes(q) ?? false) ||
        (copy?.targetMuscles.toLowerCase().includes(q) ?? false) ||
        (copy?.cue.toLowerCase().includes(q) ?? false) ||
        catLabel.toLowerCase().includes(q)
      );
    });
  }, [isLoggedIn, category, query, t, catalog]);

  // Deep links cannot unlock an archived, signed-out or Pro-locked exercise.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('exercise');
    const exercise = catalog.find((e) => e.id === id);
    if (
      exercise &&
      (isLoggedIn || PUBLIC_PREVIEW_EXERCISE_IDS.includes(exercise.id)) &&
      !(exercise.isPro && plan === 'basic')
    )
      setExpandedId(exercise.id);
  }, [catalog, isLoggedIn, plan]);
  const pageMetadata = useMemo(() => {
    const exercise = catalog.find((e) => e.id === expandedId);
    if (
      !exercise ||
      (!isLoggedIn && !PUBLIC_PREVIEW_EXERCISE_IDS.includes(exercise.id)) ||
      (exercise.isPro && plan === 'basic')
    )
      return null;
    const seo = resolveExerciseSeo(
      t.library.exercises[exercise.id],
      t.library.categories[exercise.category],
      records[exercise.id]?.seo?.[locale]
    );
    const image =
      records[exercise.id]?.startImageUrl ||
      getReferencePoseImage(exercise.id, 0) ||
      '';
    const url = new URL(window.location.href);
    url.searchParams.delete('article');
    url.searchParams.set('exercise', exercise.id);
    url.hash = 'ovningar';
    return {
      title: seo.title,
      description: seo.description,
      tags: articleTags(seo.tags),
      image: image ? new URL(image, window.location.origin).href : '',
      alt:
        records[exercise.id]?.captions?.[locale]?.alt ||
        t.library.exercises[exercise.id].name,
      canonical: url.href,
    };
  }, [catalog, expandedId, isLoggedIn, plan, records, locale, t]);
  return (
    <section
      id="ovningar"
      className="scroll-mt-48 border-b border-[var(--border-subtle)] py-14 sm:py-18"
    >
      <PageMetadata data={pageMetadata} />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.library.heading.replace('{count}', String(catalog.length))}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
              {!isLoggedIn
                ? previewTitle
                : plan === 'pro'
                  ? t.library.proSummary
                  : t.library.basicSummary.replace(
                      '{basicCount}',
                      String(basicCount)
                    )}
            </p>
          </div>
          {!isLoggedIn ? (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <span>{campaignLabel}</span>
            </button>
          ) : (
            plan === 'basic' && (
              <button
                type="button"
                onClick={onUpgradeClick}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-soft)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.library.unlockAll}
              </button>
            )
          )}
        </div>

        {isLoggedIn && (
          <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label={t.library.heading}
              className="flex flex-wrap gap-1.5 rounded-lg bg-[var(--bg-subtle)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={category === 'all'}
                onClick={() => setCategory('all')}
                className={`min-h-[38px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === 'all'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.library.allCategory}
              </button>
              {ALL_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat)}
                    className={`min-h-[38px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.library.categories[cat]}
                  </button>
                );
              })}
            </div>

            <label className="relative w-full lg:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.library.searchPlaceholder}
                className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </label>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              {t.library.emptyTitle}
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setQuery('');
              }}
              className="mt-3 text-sm font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {t.library.showAll}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((ex) => {
              const copy = t.library.exercises[ex.id];
              const seo = resolveExerciseSeo(
                copy,
                t.library.categories[ex.category],
                records[ex.id]?.seo?.[locale]
              );
              const isLocked = isLoggedIn && ex.isPro && plan === 'basic';
              const isExpanded = expandedId === ex.id;
              const conflicts = ex.contraindications.filter((c) =>
                userInjuries.includes(c)
              );
              const altMeta = ex.safeAlternativeId
                ? getExerciseMetaById(ex.safeAlternativeId)
                : undefined;
              const altCopy = altMeta
                ? t.library.exercises[altMeta.id]
                : undefined;

              return (
                <article
                  key={ex.id}
                  className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                  <div className="flex items-start gap-4">
                    <ExerciseVisual
                      exerciseId={ex.id}
                      alt={copy?.name ?? ex.id}
                      compact
                      onThumbnailClick={
                        isLocked
                          ? undefined
                          : () => setExpandedId(isExpanded ? null : ex.id)
                      }
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                        <span>{t.library.categories[ex.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.builder.levels[ex.level]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {ex.defaultRepsValue}
                        </span>
                        {ex.isPro && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--accent-primary)]">
                              {t.library.proTag}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-[var(--text-primary)]">
                        {copy?.name ?? ex.id}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {copy?.targetMuscles}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {isLocked ? (
                          <button
                            type="button"
                            onClick={onUpgradeClick}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.library.upgradeBtn}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedId(isExpanded ? null : ex.id)
                            }
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>
                              {isExpanded
                                ? t.library.hideBtn
                                : t.library.techniqueBtn}
                            </span>
                            {isExpanded ? (
                              <ChevronUp
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {userInjuries.length > 0 && (
                    <p className="mt-2 text-xs">
                      {userInjuries
                        .map((injury) => {
                          const tag =
                            records[ex.id]?.injurySuitability?.[injury];
                          return tag
                            ? `${t.builder.injuries[injury]}: ${tag === 'ok' ? 'editorial OK (not medical clearance)' : tag === 'avoid' ? 'avoid' : 'not reviewed'}`
                            : '';
                        })
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {copy?.cue}
                  </p>

                  {conflicts.length > 0 && (
                    <p className="mt-2.5 flex items-start gap-1.5 text-xs font-medium text-[var(--accent-warning)]">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {t.library.cautionPrefix}{' '}
                        {conflicts
                          .map((c) => t.builder.injuries[c].toLowerCase())
                          .join(', ')}
                        {altCopy
                          ? ` — ${t.library.saferAltPrefix} ${altCopy.name}`
                          : ''}
                        .
                      </span>
                    </p>
                  )}

                  {!isLocked && isExpanded && copy && (
                    <div className="mt-4 space-y-4 border-t border-[var(--border-subtle)] pt-4 text-sm">
                      <div className="space-y-2 text-sm">
                        {seo.text
                          .split(/\n\s*\n/)
                          .filter(Boolean)
                          .map((paragraph, i) => (
                            <p key={i}>{paragraph}</p>
                          ))}
                        <p className="text-xs text-[var(--text-secondary)]">
                          {articleTags(seo.tags)
                            .map((tag) => `#${tag}`)
                            .join(' · ')}
                        </p>
                      </div>
                      <ExerciseVisual
                        exerciseId={ex.id}
                        alt={copy.name}
                        showPlayer
                      />

                      <div>
                        <p className="text-xs font-semibold text-[var(--text-muted)]">
                          {t.library.stepsHeading}
                        </p>
                        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[var(--text-secondary)]">
                          {copy.steps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-muted)]">
                            {t.library.easierHeading}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {copy.easier}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-muted)]">
                            {t.library.harderHeading}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {plan === 'pro'
                              ? copy.harder
                              : t.library.proOnlyVariant}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {!isLoggedIn && (
          <div className="mt-8 rounded-2xl border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] p-6 text-center sm:p-8">
            <Lock
              className="mx-auto h-6 w-6 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <h3 className="mt-3 font-display text-xl font-bold text-[var(--text-primary)]">
              {previewTitle}
            </h3>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {gate.previewBody(publicCount, catalog.length)}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onUpgradeClick}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
              >
                {campaignLabel}
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                {gate.ctaSignIn}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
