import { useRef, useState } from 'react';
import {
  FULL_IMAGE,
  selectionCrop,
  positionSlice,
  positionSliceLabel,
  type ImageCrop,
} from '../utils/imageCrop';
import { isMediaUrl } from '../utils/exerciseMedia';

export function ImageCropEditor({
  src,
  crop = FULL_IMAGE,
  onChange,
  label,
  swedish,
  positionCount = 2,
}: {
  src: string;
  crop?: ImageCrop;
  onChange: (crop: ImageCrop) => void;
  label: string;
  swedish: boolean;
  positionCount?: number;
}) {
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const help = swedish
    ? 'Dra en ruta över den del av bilden som ska visas. Finjustera med procentfälten.'
    : 'Drag a rectangle over the part to show. Fine-tune using the percentage fields.';
  if (!src || !isMediaUrl(src, true)) return null;
  return (
    <fieldset className="space-y-2 rounded-xl border border-[var(--border-subtle)] p-3">
      <legend className="text-sm font-semibold">{label}</legend>
      <p className="text-xs">{help}</p>
      {!failed && (
        <div
          className="relative touch-none select-none"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = e.currentTarget.getBoundingClientRect();
            anchor.current = {
              x: ((e.clientX - r.left) / r.width) * 100,
              y: ((e.clientY - r.top) / r.height) * 100,
            };
          }}
          onPointerMove={(e) => {
            if (!anchor.current) return;
            const r = e.currentTarget.getBoundingClientRect();
            onChange(
              selectionCrop(anchor.current, {
                x: ((e.clientX - r.left) / r.width) * 100,
                y: ((e.clientY - r.top) / r.height) * 100,
              })
            );
          }}
          onPointerUp={(e) => {
            anchor.current = null;
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          onPointerCancel={() => {
            anchor.current = null;
          }}
        >
          <img
            src={src}
            alt={label}
            draggable={false}
            onError={() => setFailed(true)}
            className="block h-auto w-full rounded-lg"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute border-2 border-orange-600 bg-orange-400/15"
            style={{
              left: `${crop.x}%`,
              top: `${crop.y}%`,
              width: `${crop.width}%`,
              height: `${crop.height}%`,
            }}
          />
        </div>
      )}
      {failed && (
        <p role="alert">
          {swedish
            ? 'Bilden kunde inte laddas. Kontrollera länken.'
            : 'Could not load image. Check the URL.'}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(['x', 'y', 'width', 'height'] as const).map((field, i) => (
          <label className="text-xs" key={field}>
            {swedish
              ? ['Vänster (%)', 'Överkant (%)', 'Bredd (%)', 'Höjd (%)'][i]
              : ['Left (%)', 'Top (%)', 'Width (%)', 'Height (%)'][i]}
            <input
              type="number"
              className="experience-input"
              min={field === 'x' || field === 'y' ? 0 : 1}
              max={100}
              step={0.1}
              value={Math.round(crop[field] * 10) / 10}
              onChange={(e) => {
                const value = e.currentTarget.valueAsNumber;
                if (!Number.isFinite(value)) return;
                const c = {
                  ...crop,
                  [field]: Math.max(
                    field === 'x' || field === 'y' ? 0 : 1,
                    Math.min(100, value)
                  ),
                };
                c.x = Math.min(c.x, 99);
                c.y = Math.min(c.y, 99);
                c.width = Math.min(c.width, 100 - c.x);
                c.height = Math.min(c.height, 100 - c.y);
                onChange(c);
              }}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          [swedish ? 'Hela bilden' : 'Full image', FULL_IMAGE],
          ...Array.from({ length: positionCount }, (_, index) => [
            positionSliceLabel(positionCount, index, swedish),
            positionSlice(positionCount, index),
          ]),
        ].map(([text, value]) => (
          <button
            type="button"
            key={String(text)}
            className="experience-button secondary"
            onClick={() => onChange(value as ImageCrop)}
          >
            {String(text)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
