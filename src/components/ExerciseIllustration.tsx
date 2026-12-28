import { CroppedImage } from './CroppedImage';
import type { ImageCrop } from '../utils/imageCrop';
import { useState } from 'react';
import { isMediaUrl, type ExerciseMedia } from '../utils/exerciseMedia';
import { ArrowRight, Pause, RotateCw } from 'lucide-react';
import type { Locale } from '../types/calcomp';
import {
  getIllustrationGuide,
  getReferencePoseImage,
} from '../utils/exerciseIllustration';
import { ExerciseMotionDemo } from './ExerciseMotionDemo';

const COPY: Record<
  Locale,
  {
    start: string;
    end: string;
    move: string;
    back: string;
    hold: string;
    rotate: string;
    spine: string;
    note: string;
  }
> = {
  sv: {
    start: 'Startposition',
    end: 'Slutposition',
    move: 'Följ pilen till slutpositionen',
    back: 'Återgå kontrollerat till start',
    hold: 'Håll samma position · andas lugnt',
    rotate: 'Rotera bröstkorgen · håll bäckenet stilla',
    spine: 'Växla mellan rundad och svankad rygg',
    note: 'Schematisk illustration, inte granskad av tränare. Rör dig inom ett bekvämt rörelseomfång och avbryt vid smärta.',
  },
  en: {
    start: 'Start position',
    end: 'End position',
    move: 'Follow the arrow to the end position',
    back: 'Return to the start with control',
    hold: 'Hold the same position · breathe steadily',
    rotate: 'Rotate the ribcage · keep the pelvis still',
    spine: 'Alternate between rounding and arching the back',
    note: 'Schematic illustration, not coach-reviewed. Use a comfortable range and stop if there is pain.',
  },
  fr: {
    start: 'Position de départ',
    end: 'Position finale',
    move: 'Suivez la flèche vers la position finale',
    back: 'Revenez au départ avec contrôle',
    hold: 'Maintenez la position · respirez calmement',
    rotate: 'Tournez le thorax · gardez le bassin stable',
    spine: 'Alternez dos rond et dos creux',
    note: 'Illustration schématique, non validée par un coach. Respectez une amplitude confortable et arrêtez en cas de douleur.',
  },
  de: {
    start: 'Startposition',
    end: 'Endposition',
    move: 'Dem Pfeil zur Endposition folgen',
    back: 'Kontrolliert zur Startposition zurückkehren',
    hold: 'Position halten · ruhig weiteratmen',
    rotate: 'Brustkorb drehen · Becken stabil halten',
    spine: 'Zwischen rundem Rücken und Hohlkreuz wechseln',
    note: 'Schematische Darstellung, nicht von Trainern geprüft. Nur im angenehmen Bereich bewegen und bei Schmerzen stoppen.',
  },
};

export function ExerciseIllustration({
  exerciseId,
  alt,
  locale,
  compact = false,
  media,
  onImageError,
}: {
  exerciseId: string;
  alt: string;
  locale: Locale;
  compact?: boolean;
  media?: ExerciseMedia;
  onImageError?: (url: string) => void;
}) {
  const copy = COPY[locale];
  const guide = getIllustrationGuide(exerciseId);
  const captions = media?.captions?.[locale];
  const shortLabels = {
    sv: ['Start', 'Slut'],
    en: ['Start', 'End'],
    fr: ['Début', 'Fin'],
    de: ['Start', 'Ende'],
  }[locale];
  if (media?.positions?.length) {
    const middle = media.positions;
    const panels = [
      {
        id: 'start',
        label: captions?.start || copy.start,
        alt: captions?.alt || alt,
        url: media.startImageUrl,
        crop: media.startCrop,
        endpoint: 0 as const,
      },
      ...middle.map((position, index) => ({
        id: `position:${position.id}`,
        label: position.captions?.[locale]?.label || `Position ${index + 1}`,
        alt: position.captions?.[locale]?.alt || alt,
        url: position.imageUrl,
        crop: position.crop,
        endpoint: undefined,
      })),
      {
        id: 'end',
        label: captions?.end || copy.end,
        alt: captions?.alt || alt,
        url: media.endImageUrl,
        crop: media.endCrop,
        endpoint: 1 as const,
      },
    ];
    const sequenceText = {
      en: 'Follow the positions in order, then return with control.',
      sv: 'Följ positionerna i ordning och återgå kontrollerat.',
      fr: 'Suivez les positions dans l’ordre, puis revenez avec contrôle.',
      de: 'Den Positionen der Reihe nach folgen und kontrolliert zurückkehren.',
    }[locale];
    return (
      <figure className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#F7F8F4] text-[#223044]">
        <ol
          aria-label={sequenceText}
          className={`grid grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'}`}
        >
          {panels.map((panel, index) => (
            <li
              key={`${panel.id}:${panel.url}`}
              className="min-w-0 border-b border-r border-[#D6DFDA]"
            >
              <div
                className={`flex items-start gap-1.5 px-2 pt-2 font-semibold break-words ${compact ? 'text-[9px]' : 'text-xs'}`}
              >
                <span className="shrink-0 rounded-full bg-[#223044] px-1.5 text-white">
                  {index + 1}
                </span>
                <span>{panel.label}</span>
              </div>
              <div
                role="img"
                aria-label={`${panel.alt} — ${panel.label}`}
                className="relative aspect-[320/220]"
              >
                {panel.endpoint !== undefined ? (
                  <ExercisePoseImage
                    exerciseId={exerciseId}
                    endpoint={panel.endpoint}
                    url={panel.url}
                    crop={panel.crop}
                    onImageError={onImageError}
                  />
                ) : (
                  <IntermediatePoseImage
                    url={panel.url}
                    crop={panel.crop}
                    locale={locale}
                    onImageError={onImageError}
                  />
                )}
              </div>
            </li>
          ))}
        </ol>
        {!compact && (
          <figcaption className="space-y-1 border-t border-[#D8D0C1] px-3 py-2 text-xs leading-relaxed">
            <p className="font-semibold">{sequenceText}</p>
            <p className="text-[10px] text-[#5C605F]">{copy.note}</p>
          </figcaption>
        )}
      </figure>
    );
  }
  return (
    <figure className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#F7F8F4] text-[#223044]">
      <div className="grid grid-cols-2 divide-x divide-[#D6DFDA]">
        {([0, 1] as const).map((endpoint) => (
          <div key={endpoint} className="min-w-0">
            <div
              className={`flex items-center font-semibold ${compact ? 'gap-0.5 px-1 pt-1 text-[9px]' : 'gap-1.5 px-2 pt-2 text-[11px] sm:text-xs'}`}
            >
              <span
                className={`flex shrink-0 items-center justify-center rounded-full bg-[#223044] text-white ${compact ? 'h-3 w-3 text-[8px]' : 'h-4 w-4 text-[9px]'}`}
              >
                {endpoint + 1}
              </span>
              <span>
                {compact
                  ? shortLabels[endpoint]
                  : endpoint === 0
                    ? captions?.start || copy.start
                    : captions?.end || copy.end}
              </span>
            </div>
            <div
              className="relative aspect-[320/220]"
              role="img"
              aria-label={`${captions?.alt || alt} — ${endpoint === 0 ? captions?.start || copy.start : captions?.end || copy.end}`}
            >
              <ExercisePoseImage
                key={`${exerciseId}:${endpoint}:${endpoint === 0 ? media?.startImageUrl : media?.endImageUrl}`}
                exerciseId={exerciseId}
                onImageError={onImageError}
                endpoint={endpoint}
                crop={endpoint === 0 ? media?.startCrop : media?.endCrop}
                url={endpoint === 0 ? media?.startImageUrl : media?.endImageUrl}
              />
              <span
                aria-hidden="true"
                className={`absolute right-1 top-1 flex items-center justify-center rounded-full border border-[#D96B43]/30 bg-[#FFF9EF] text-[#9C3F20] ${compact ? 'h-3 w-3' : 'h-7 w-7'}`}
              >
                {guide.kind === 'hold' ? (
                  <Pause className={compact ? 'h-2 w-2' : 'h-4 w-4'} />
                ) : guide.kind === 'rotate' ? (
                  <RotateCw
                    className={compact ? 'h-2 w-2' : 'h-5 w-5'}
                    style={{ transform: endpoint ? 'scaleX(-1)' : undefined }}
                  />
                ) : (
                  <ArrowRight
                    className={compact ? 'h-2 w-2' : 'h-5 w-5'}
                    style={{
                      transform: `rotate(${guide.angle + endpoint * 180}deg)`,
                    }}
                  />
                )}
              </span>
            </div>
          </div>
        ))}
      </div>
      {!compact && (
        <figcaption className="space-y-1 border-t border-[#D8D0C1] px-3 py-2 text-xs leading-relaxed">
          <p className="font-semibold">
            {guide.kind === 'hold'
              ? copy.hold
              : guide.kind === 'rotate'
                ? copy.rotate
                : guide.kind === 'spine'
                  ? copy.spine
                  : copy.move}
          </p>
          {guide.kind !== 'hold' && <p>{copy.back} (2 → 1).</p>}
          <p className="text-[10px] text-[#5C605F]">{copy.note}</p>
        </figcaption>
      )}
    </figure>
  );
}

// Broken or unsafe overrides fall back to the built-in image/pose, never a blank
// technique panel. A key on this component resets failures when the URL changes.
function ExercisePoseImage({
  exerciseId,
  endpoint,
  url,
  crop,
  onImageError,
}: {
  exerciseId: string;
  endpoint: 0 | 1;
  url?: string;
  crop?: ImageCrop;
  onImageError?: (url: string) => void;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const candidates = [
    url && isMediaUrl(url, true) ? url : '',
    getReferencePoseImage(exerciseId, endpoint),
  ];
  const src = candidates.find(
    (candidate) => candidate && !failed.includes(candidate)
  );
  return src ? (
    <CroppedImage
      key={src}
      src={src}
      crop={src === url ? crop : undefined}
      onError={() => {
        setFailed((previous) => [...previous, src]);
        onImageError?.(src);
      }}
    />
  ) : (
    <ExerciseMotionDemo
      exerciseId={exerciseId}
      playing={false}
      staticPose={endpoint}
    />
  );
}

// An unavailable intermediate image must not masquerade as a built-in endpoint.
function IntermediatePoseImage({
  url,
  crop,
  locale,
  onImageError,
}: {
  url: string;
  crop?: ImageCrop;
  locale: Locale;
  onImageError?: (url: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  if (!url || !isMediaUrl(url, true) || failed)
    return (
      <p
        className="flex h-full items-center justify-center p-3 text-center text-xs"
        role="status"
      >
        {
          {
            en: 'Position image unavailable',
            sv: 'Positionsbild saknas',
            fr: 'Image de position indisponible',
            de: 'Positionsbild nicht verfügbar',
          }[locale]
        }
      </p>
    );
  return (
    <CroppedImage
      src={url}
      crop={crop}
      onError={() => {
        setFailed(true);
        onImageError?.(url);
      }}
    />
  );
}
