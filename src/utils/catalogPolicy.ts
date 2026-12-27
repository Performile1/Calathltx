import { validateExerciseSeo, type LocalizedExerciseSeo } from './exerciseSeo';
import {
  ALL_INJURIES,
  type ExerciseMeta,
  type InjuryArea,
  type Locale,
} from '../types/calcomp';
export type InjurySuitability = 'ok' | 'avoid' | 'unreviewed';
export interface ExerciseEditorial {
  seo?: LocalizedExerciseSeo;
  archived?: boolean;
  injurySuitability?: Partial<Record<InjuryArea, InjurySuitability>>;
  captions?: Partial<
    Record<Locale, { start: string; end: string; alt: string }>
  >;
}
export function validateEditorial(input: ExerciseEditorial): ExerciseEditorial {
  const result: ExerciseEditorial = {};
  if (input.archived !== undefined) {
    if (typeof input.archived !== 'boolean')
      throw new Error('Invalid archive flag');
    result.archived = input.archived;
  }
  if (input.injurySuitability !== undefined) {
    if (
      !input.injurySuitability ||
      typeof input.injurySuitability !== 'object' ||
      Array.isArray(input.injurySuitability)
    )
      throw new Error('Invalid injury tags');
    result.injurySuitability = {};
    for (const [key, value] of Object.entries(input.injurySuitability)) {
      if (
        !ALL_INJURIES.includes(key as InjuryArea) ||
        !['ok', 'avoid', 'unreviewed'].includes(value!)
      )
        throw new Error('Invalid injury tag');
      result.injurySuitability[key as InjuryArea] = value;
    }
  }
  if (input.captions !== undefined) {
    if (
      !input.captions ||
      typeof input.captions !== 'object' ||
      Array.isArray(input.captions)
    )
      throw new Error('Invalid captions');
    result.captions = {};
    for (const [locale, text] of Object.entries(input.captions)) {
      if (!['en', 'sv', 'fr', 'de'].includes(locale) || !text)
        throw new Error('Invalid caption language');
      for (const value of [text.start, text.end, text.alt])
        if (typeof value !== 'string' || value.length > 300)
          throw new Error('Caption must be at most 300 characters');
      result.captions[locale as Locale] = {
        start: text.start,
        end: text.end,
        alt: text.alt,
      };
    }
  }
  if (input.seo !== undefined) result.seo = validateExerciseSeo(input.seo);
  return result;
}
// OK is an editorial note, not medical clearance: never remove a built-in
// contraindication. Unreviewed also remains excluded when that injury is selected.
export function applyCatalogPolicy(
  exercises: ExerciseMeta[],
  records: Record<string, ExerciseEditorial>
): ExerciseMeta[] {
  return exercises
    .filter((e) => !records[e.id]?.archived)
    .map((e) => ({
      ...e,
      contraindications: [
        ...new Set([
          ...e.contraindications,
          ...ALL_INJURIES.filter((injury) => {
            const tag = records[e.id]?.injurySuitability?.[injury];
            return tag === 'avoid' || tag === 'unreviewed';
          }),
        ]),
      ],
    }));
}
