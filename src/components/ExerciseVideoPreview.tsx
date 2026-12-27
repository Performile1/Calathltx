import { useState } from 'react';
import { isMediaUrl, youtubeVideoId } from '../utils/exerciseMedia';

export function ExerciseVideoPreview({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const [playing, setPlaying] = useState(false);
  if (!url || !isMediaUrl(url)) return null;
  const youtubeId = youtubeVideoId(url);
  const direct = /\.(mp4|webm|ogg)$/i.test(new URL(url).pathname);
  return (
    <div className="space-y-2">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm underline"
      >
        {title} ↗
      </a>
      {(youtubeId || direct) &&
        (playing ? (
          youtubeId ? (
            <iframe
              className="aspect-video w-full rounded-xl"
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
              title={title}
              allow="fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <video
              className="aspect-video w-full rounded-xl bg-black"
              src={url}
              controls
              preload="metadata"
              aria-label={title}
            />
          )
        ) : (
          <button
            type="button"
            className="experience-button secondary block"
            onClick={() => setPlaying(true)}
          >
            {title} ▶
          </button>
        ))}
    </div>
  );
}
