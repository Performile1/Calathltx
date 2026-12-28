import { isMediaUrl, type ExerciseMedia } from './exerciseMedia';
import { FULL_IMAGE } from './imageCrop';
export interface GalleryImage {
  id: string;
  name: string;
  url: string;
}
export const MAX_GALLERY_BATCH = 10;
export function validateGalleryImage(input: { name: string; url: string }) {
  if (
    typeof input.name !== 'string' ||
    !input.name.trim() ||
    input.name.length > 180
  )
    throw new Error('Image name must be 1–180 characters');
  if (typeof input.url !== 'string' || !input.url || !isMediaUrl(input.url))
    throw new Error('Use a direct HTTPS image URL without credentials');
  return { name: input.name.trim(), url: input.url };
}
export interface BatchResult {
  saved: number;
  failed: number;
  cancelled: boolean;
}
// Sequential processing bounds memory/network use. A failed item never removes
// earlier acknowledged uploads, and no late completion starts another item.
export async function uploadGalleryBatch<T>(
  items: T[],
  process: (item: T, signal: AbortSignal) => Promise<void>,
  signal: AbortSignal,
  progress: (index: number, error?: string) => void
): Promise<BatchResult> {
  if (!items.length || items.length > MAX_GALLERY_BATCH)
    throw new Error('Choose 1–10 images per batch');
  let saved = 0,
    failed = 0;
  for (let index = 0; index < items.length; index++) {
    if (signal.aborted) break;
    try {
      await process(items[index], signal);
      saved++;
      if (!signal.aborted) progress(index);
    } catch (error) {
      if (!signal.aborted) {
        failed++;
        progress(
          index,
          error instanceof Error ? error.message : 'Upload failed'
        );
      }
    }
  }
  return { saved, failed, cancelled: signal.aborted };
}

export function applyGalleryImage(
  draft: ExerciseMedia,
  target: string,
  url: string
): ExerciseMedia {
  if (!isMediaUrl(url, true) || !url)
    throw new Error('Invalid image selection');
  if (
    target.startsWith('position:') &&
    draft.positions?.some((p) => `position:${p.id}` === target)
  ) {
    return {
      ...draft,
      positions: draft.positions.map((p) =>
        `position:${p.id}` === target
          ? { ...p, imageUrl: url, crop: FULL_IMAGE }
          : p
      ),
    };
  }
  const endpoint = ['start', 'end'].includes(target) ? target : 'both';
  return {
    ...draft,
    ...(endpoint !== 'end'
      ? { startImageUrl: url, startCrop: FULL_IMAGE }
      : {}),
    ...(endpoint !== 'start' ? { endImageUrl: url, endCrop: FULL_IMAGE } : {}),
  };
}
