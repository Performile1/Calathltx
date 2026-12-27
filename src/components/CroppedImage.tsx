import { useId, useState } from 'react';
import { cropViewBox, type ImageCrop } from '../utils/imageCrop';

// The browser clips the original image, without a canvas, CORS readback or
// re-encoding. SVG viewBox keeps the selected rectangle's real aspect ratio.
export function CroppedImage({
  src,
  crop,
  onError,
}: {
  src: string;
  crop?: ImageCrop;
  onError?: () => void;
}) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  );
  const clipId = useId().replace(/:/g, '');
  const rectangle =
    crop && size
      ? cropViewBox(crop, size.width, size.height).split(' ').map(Number)
      : null;
  return (
    <>
      <img
        src={src}
        alt=""
        width={320}
        height={220}
        loading="lazy"
        className={crop && size ? 'hidden' : 'h-full w-full object-contain'}
        onLoad={(e) =>
          setSize({
            width: e.currentTarget.naturalWidth,
            height: e.currentTarget.naturalHeight,
          })
        }
        onError={onError}
      />
      {crop && size && (
        <svg
          className="h-full w-full"
          viewBox={cropViewBox(crop, size.width, size.height)}
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <rect
                x={rectangle![0]}
                y={rectangle![1]}
                width={rectangle![2]}
                height={rectangle![3]}
              />
            </clipPath>
          </defs>
          <image
            href={src}
            width={size.width}
            height={size.height}
            clipPath={`url(#${clipId})`}
          />
        </svg>
      )}
    </>
  );
}
