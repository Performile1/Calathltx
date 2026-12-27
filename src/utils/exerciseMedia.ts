import { validateEditorial, type ExerciseEditorial } from './catalogPolicy';
import { validateCrop, FULL_IMAGE, type ImageCrop } from './imageCrop';
import { MOTION_CONFIGS } from '../data/exerciseMotion';

export interface ExerciseMedia extends ExerciseEditorial {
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
  const result = { ...EMPTY_EXERCISE_MEDIA };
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
