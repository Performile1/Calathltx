import type { Locale } from '../types/calcomp';
import { validateEditorial, type ExerciseEditorial } from './catalogPolicy';
import { validateCrop, FULL_IMAGE, type ImageCrop } from './imageCrop';
import { MOTION_CONFIGS } from '../data/exerciseMotion';

export const MAX_EXERCISE_POSITIONS = 8;
export interface ExercisePosition {
  id: string;
  imageUrl: string;
  crop?: ImageCrop;
  captions?: Partial<Record<Locale, { label: string; alt: string }>>;
}
export interface ExerciseMedia extends ExerciseEditorial {
  /** Ordered intermediate positions, between the legacy Start and End panels. */
  positions?: ExercisePosition[];
  startImageUrl: string;
  endImageUrl: string;
  videoUrl: string;
  startCrop?: ImageCrop;
  endCrop?: ImageCrop;
}
export interface SavedExerciseMedia extends ExerciseMedia {
  revision: number;
}
export const EMPTY_EXERCISE_MEDIA: ExerciseMedia = {
  startImageUrl: '',
  endImageUrl: '',
  videoUrl: '',
};
export const EXERCISE_MEDIA_IDS = Object.keys(MOTION_CONFIGS);

export function isMediaUrl(value: string, image = false): boolean {
  if (!value) return true;
  if (value.length > 2000 || /[\s\\\u0000-\u001f\u007f]/.test(value))
    return false;
  if (image && /^\/(?!\/)[a-zA-Z0-9_/-]+\.(png|jpg|jpeg|webp|svg)$/.test(value))
    return true;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !!url.hostname &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
export function validateExerciseMedia(
  id: string,
  input: ExerciseMedia
): ExerciseMedia {
  if (!EXERCISE_MEDIA_IDS.includes(id)) throw new Error('Unknown exercise');
  const result: ExerciseMedia = { ...EMPTY_EXERCISE_MEDIA };
  for (const field of Object.keys(result) as (
    'startImageUrl' | 'endImageUrl' | 'videoUrl'
  )[]) {
    if (typeof input[field] !== 'string')
      throw new Error('Invalid media field');
    result[field] = input[field].trim();
    if (!isMediaUrl(result[field], field !== 'videoUrl'))
      throw new Error('Use an HTTPS media URL or a local image path');
  }
  for (const field of ['startCrop', 'endCrop'] as const) {
    if (input[field] !== undefined) result[field] = validateCrop(input[field]);
  }
  if (input.positions !== undefined) {
    if (
      !Array.isArray(input.positions) ||
      input.positions.length > MAX_EXERCISE_POSITIONS
    )
      throw new Error('Use at most eight intermediate positions');
    const ids = new Set<string>();
    result.positions = input.positions.map((position) => {
      if (
        !position ||
        typeof position !== 'object' ||
        typeof position.id !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(position.id) ||
        ids.has(position.id)
      )
        throw new Error('Invalid or duplicate position ID');
      ids.add(position.id);
      if (
        typeof position.imageUrl !== 'string' ||
        !position.imageUrl.trim() ||
        !isMediaUrl(position.imageUrl.trim(), true)
      )
        throw new Error(
          'Each intermediate position needs an HTTPS image URL or a local image path'
        );
      const next: ExercisePosition = {
        id: position.id,
        imageUrl: position.imageUrl.trim(),
      };
      if (position.crop !== undefined) next.crop = validateCrop(position.crop);
      if (position.captions !== undefined) {
        if (
          !position.captions ||
          typeof position.captions !== 'object' ||
          Array.isArray(position.captions)
        )
          throw new Error('Invalid position captions');
        next.captions = {};
        for (const [locale, text] of Object.entries(position.captions)) {
          if (
            !['en', 'sv', 'fr', 'de'].includes(locale) ||
            !text ||
            typeof text.label !== 'string' ||
            typeof text.alt !== 'string' ||
            text.label.length > 300 ||
            text.alt.length > 300
          )
            throw new Error(
              'Position captions must use a supported language and at most 300 characters'
            );
          next.captions[locale as Locale] = {
            label: text.label,
            alt: text.alt,
          };
        }
      }
      return next;
    });
  }
  return { ...result, ...validateEditorial(input) };
}
export function readExerciseMedia(
  id: string,
  data: Record<string, unknown>
): SavedExerciseMedia | null {
  try {
    if (!Number.isInteger(data.revision) || Number(data.revision) < 1)
      return null;
    return {
      ...validateExerciseMedia(id, data as unknown as ExerciseMedia),
      revision: Number(data.revision),
    };
  } catch {
    return null;
  }
}
export function sameExerciseMedia(a: ExerciseMedia, b: ExerciseMedia): boolean {
  return (
    a.startImageUrl === b.startImageUrl &&
    a.endImageUrl === b.endImageUrl &&
    a.videoUrl === b.videoUrl &&
    JSON.stringify(a.positions ?? []) === JSON.stringify(b.positions ?? []) &&
    JSON.stringify(a.seo ?? {}) === JSON.stringify(b.seo ?? {}) &&
    (a.archived ?? false) === (b.archived ?? false) &&
    JSON.stringify(a.injurySuitability ?? {}) ===
      JSON.stringify(b.injurySuitability ?? {}) &&
    JSON.stringify(a.captions ?? {}) === JSON.stringify(b.captions ?? {}) &&
    JSON.stringify(a.startCrop ?? FULL_IMAGE) ===
      JSON.stringify(b.startCrop ?? FULL_IMAGE) &&
    JSON.stringify(a.endCrop ?? FULL_IMAGE) ===
      JSON.stringify(b.endCrop ?? FULL_IMAGE)
  );
}
export function youtubeVideoId(value: string): string | null {
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    const id =
      host === 'youtu.be'
        ? u.pathname.slice(1)
        : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)
          ? u.pathname === '/watch'
            ? u.searchParams.get('v')
            : u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)$/)?.[1]
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
