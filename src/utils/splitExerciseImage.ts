import { isMediaUrl, type ExerciseMedia } from './exerciseMedia';
import { positionSlice } from './imageCrop';
export function splitExerciseImage(
  draft: ExerciseMedia,
  source: string,
  count: number,
  makeId: () => string = () => crypto.randomUUID()
): ExerciseMedia {
  const url = source.trim();
  if (!url || !isMediaUrl(url, true))
    throw new Error('Choose an HTTPS image URL or local image path');
  // Validate before deriving array lengths or touching the draft.
  const startCrop = positionSlice(count, 0);
  return {
    ...draft,
    startImageUrl: url,
    startCrop,
    endImageUrl: url,
    endCrop: positionSlice(count, count - 1),
    positions: Array.from({ length: count - 2 }, (_, i) => ({
      ...(draft.positions?.[i] ?? { id: makeId() }),
      imageUrl: url,
      crop: positionSlice(count, i + 1),
    })),
  };
}
