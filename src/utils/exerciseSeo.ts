import type { ExerciseCopy } from '../i18n/types';
import type { Locale } from '../types/calcomp';
export interface ExerciseSeo {
  title: string;
  description: string;
  tags: string;
  text: string;
}
export type LocalizedExerciseSeo = Partial<Record<Locale, ExerciseSeo>>;
export function defaultExerciseSeo(
  copy: ExerciseCopy,
  category: string
): ExerciseSeo {
  return {
    title: `${copy.name} | calathltx`,
    description: copy.cue.slice(0, 500),
    tags: [
      ...new Set(
        [
          copy.name,
          category,
          ...copy.targetMuscles.split(/[,·]/).map((s) => s.trim()),
        ].filter(Boolean)
      ),
    ]
      .join(', ')
      .slice(0, 500),
    text: `${copy.cue}\n\n${copy.steps.join(' ')}`.slice(0, 4000),
  };
}
export function resolveExerciseSeo(
  copy: ExerciseCopy,
  category: string,
  overrides?: ExerciseSeo
): ExerciseSeo {
  const fallback = defaultExerciseSeo(copy, category);
  return {
    title: overrides?.title.trim() || fallback.title,
    description: overrides?.description.trim() || fallback.description,
    tags: overrides?.tags.trim() || fallback.tags,
    text: overrides?.text.trim() || fallback.text,
  };
}
export function validateExerciseSeo(input: unknown): LocalizedExerciseSeo {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Invalid exercise SEO');
  const result: LocalizedExerciseSeo = {};
  for (const [locale, value] of Object.entries(input)) {
    if (
      !['en', 'sv', 'fr', 'de'].includes(locale) ||
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value)
    )
      throw new Error('Invalid exercise SEO language');
    const record = value as ExerciseSeo;
    for (const field of ['title', 'description', 'tags', 'text'] as const)
      if (
        typeof record[field] !== 'string' ||
        record[field].length >
          (field === 'text' ? 4000 : field === 'title' ? 300 : 500)
      )
        throw new Error(`Invalid exercise SEO ${field}`);
    result[locale as Locale] = {
      title: record.title,
      description: record.description,
      tags: record.tags,
      text: record.text,
    };
  }
  return result;
}
