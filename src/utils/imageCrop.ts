export interface ImageCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}
export const FULL_IMAGE: ImageCrop = { x: 0, y: 0, width: 100, height: 100 };
export function validateCrop(value: unknown): ImageCrop {
  if (!value || typeof value !== 'object')
    throw new Error('Invalid image crop');
  const v = value as ImageCrop;
  if (
    ![v.x, v.y, v.width, v.height].every(Number.isFinite) ||
    v.x < 0 ||
    v.y < 0 ||
    v.width < 1 ||
    v.height < 1 ||
    v.x + v.width > 100.001 ||
    v.y + v.height > 100.001
  )
    throw new Error('Crop must stay inside the image (1–100%)');
  return { x: v.x, y: v.y, width: v.width, height: v.height };
}
export function cropViewBox(
  crop: ImageCrop,
  width: number,
  height: number
): string {
  const c = validateCrop(crop);
  return [
    (c.x * width) / 100,
    (c.y * height) / 100,
    (c.width * width) / 100,
    (c.height * height) / 100,
  ].join(' ');
}
export function selectionCrop(
  a: { x: number; y: number },
  b: { x: number; y: number }
): ImageCrop {
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  const x = Math.min(clamp(a.x), clamp(b.x)),
    y = Math.min(clamp(a.y), clamp(b.y));
  return {
    x: Math.min(99, x),
    y: Math.min(99, y),
    width: Math.min(
      100 - Math.min(99, x),
      Math.max(1, Math.abs(clamp(b.x) - clamp(a.x)))
    ),
    height: Math.min(
      100 - Math.min(99, y),
      Math.max(1, Math.abs(clamp(b.y) - clamp(a.y)))
    ),
  };
}
