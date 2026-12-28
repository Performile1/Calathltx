import { useState } from 'react';
import type { Locale } from '../types/calcomp';
import {
  MAX_EXERCISE_POSITIONS,
  type ExercisePosition,
} from '../utils/exerciseMedia';
import { FULL_IMAGE } from '../utils/imageCrop';
import { CmsImageUpload } from './CmsImageUpload';
import { ImageCropEditor } from './ImageCropEditor';

const COPY = {
  en: {
    title: 'Intermediate positions',
    help: 'Shown in order: Start → Position 1 → Position 2 → … → End. Add only the steps this exercise needs. For burpees, you could show squat, plank, push-up and return to squat before the final jump. Check technique with a qualified coach before publishing.',
    add: 'Add position',
    remove: 'Remove position',
    up: 'Move earlier',
    down: 'Move later',
    image: 'Position image URL',
    upload: 'Upload position image',
    source: 'Use start image source',
    language: 'Position text language',
    caption: 'Position caption',
    alt: 'Accessible image description',
    crop: 'Crop position image',
    limit:
      'Up to eight intermediate positions; each requires an image. Captions can be translated. Save the exercise to publish.',
    position: 'Position',
  },
  sv: {
    title: 'Mellanpositioner',
    help: 'Visas i ordning: Start → Position 1 → Position 2 → … → Slut. Lägg till de steg övningen behöver. För burpees kan du visa knäböj, planka, armhävning och tillbaka till knäböj före sluthoppet. Låt en kvalificerad tränare granska tekniken före publicering.',
    add: 'Lägg till position',
    remove: 'Ta bort position',
    up: 'Flytta tidigare',
    down: 'Flytta senare',
    image: 'Bild-URL för position',
    upload: 'Ladda upp positionsbild',
    source: 'Använd startbildens källa',
    language: 'Språk för positionstext',
    caption: 'Positionens bildtext',
    alt: 'Tillgänglig bildbeskrivning',
    crop: 'Beskär positionsbild',
    limit:
      'Högst åtta mellanpositioner; varje position kräver en bild. Bildtexter kan översättas. Spara övningen för att publicera.',
    position: 'Position',
  },
  fr: {
    title: 'Positions intermédiaires',
    help: 'Ordre : Début → Position 1 → Position 2 → … → Fin. Ajoutez les étapes utiles. Pour les burpees : squat, planche, pompe et retour au squat avant le saut final. Faites vérifier la technique par un coach qualifié avant publication.',
    add: 'Ajouter une position',
    remove: 'Supprimer la position',
    up: 'Déplacer avant',
    down: 'Déplacer après',
    image: 'URL de l’image',
    upload: 'Importer une image de position',
    source: 'Utiliser l’image de départ',
    language: 'Langue du texte',
    caption: 'Légende de la position',
    alt: 'Description accessible',
    crop: 'Recadrer la position',
    limit:
      'Huit positions intermédiaires maximum, chacune avec une image. Légendes traduisibles. Enregistrez l’exercice pour publier.',
    position: 'Position',
  },
  de: {
    title: 'Zwischenpositionen',
    help: 'Reihenfolge: Start → Position 1 → Position 2 → … → Ende. Ergänze nur notwendige Schritte. Bei Burpees etwa Kniebeuge, Planke, Liegestütz und zurück zur Kniebeuge vor dem Sprung. Technik vor Veröffentlichung qualifiziert prüfen lassen.',
    add: 'Position hinzufügen',
    remove: 'Position entfernen',
    up: 'Nach vorne',
    down: 'Nach hinten',
    image: 'Bild-URL der Position',
    upload: 'Positionsbild hochladen',
    source: 'Startbild als Quelle verwenden',
    language: 'Sprache des Positionstextes',
    caption: 'Bildunterschrift',
    alt: 'Barrierefreie Bildbeschreibung',
    crop: 'Positionsbild zuschneiden',
    limit:
      'Maximal acht Zwischenpositionen, jeweils mit Bild. Bildtexte sind übersetzbar. Übung speichern, um zu veröffentlichen.',
    position: 'Position',
  },
};

export function ExercisePositionsEditor({
  positions = [],
  startImageUrl,
  locale,
  onChange,
  onBusy,
  locked = false,
}: {
  positions?: ExercisePosition[];
  startImageUrl: string;
  locale: Locale;
  onChange: (positions: ExercisePosition[]) => void;
  onBusy: (busy: boolean) => void;
  locked?: boolean;
}) {
  const copy = COPY[locale];
  const [language, setLanguage] = useState<Locale>(locale);
  const [activeUpload, setActiveUpload] = useState<string | null>(null);
  function update(id: string, change: Partial<ExercisePosition>) {
    onChange(positions.map((p) => (p.id === id ? { ...p, ...change } : p)));
  }
  function move(index: number, offset: number) {
    const next = [...positions];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return (
    <section className="space-y-3 min-w-0" aria-label={copy.title}>
      <h4 className="font-semibold">{copy.title}</h4>
      <p className="text-sm">{copy.help}</p>
      <label className="block text-sm">
        {copy.language}
        <select
          className="experience-input"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Locale)}
        >
          {(['en', 'sv', 'fr', 'de'] as const).map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      {positions.map((position, index) => {
        const text = position.captions?.[language] ?? { label: '', alt: '' };
        const disabled = locked || activeUpload !== null;
        return (
          <div
            key={position.id}
            data-position-id={position.id}
            className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-3 min-w-0"
          >
            <h5 className="font-semibold">
              {copy.position} {index + 1}
            </h5>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="experience-button secondary"
                disabled={disabled || index === 0}
                aria-label={`${copy.up}: ${copy.position} ${index + 1}`}
                onClick={() => move(index, -1)}
              >
                {copy.up}
              </button>
              <button
                type="button"
                className="experience-button secondary"
                disabled={disabled || index === positions.length - 1}
                aria-label={`${copy.down}: ${copy.position} ${index + 1}`}
                onClick={() => move(index, 1)}
              >
                {copy.down}
              </button>
              <button
                type="button"
                className="experience-button secondary"
                disabled={disabled}
                aria-label={`${copy.remove} ${index + 1}`}
                onClick={() =>
                  onChange(positions.filter((p) => p.id !== position.id))
                }
              >
                {copy.remove}
              </button>
            </div>
            <fieldset disabled={disabled} className="space-y-3 min-w-0">
              <label className="block text-sm">
                {copy.image}
                <input
                  className="experience-input"
                  inputMode="url"
                  maxLength={2000}
                  value={position.imageUrl}
                  onChange={(e) =>
                    update(position.id, {
                      imageUrl: e.target.value,
                      crop: FULL_IMAGE,
                    })
                  }
                />
              </label>
              <button
                type="button"
                className="experience-button secondary"
                disabled={!startImageUrl}
                onClick={() =>
                  update(position.id, {
                    imageUrl: startImageUrl,
                    crop: FULL_IMAGE,
                  })
                }
              >
                {copy.source}
              </button>
              {(['label', 'alt'] as const).map((key) => (
                <label className="block text-sm" key={key}>
                  {key === 'label' ? copy.caption : copy.alt}
                  <input
                    className="experience-input"
                    maxLength={300}
                    value={text[key]}
                    onChange={(e) =>
                      update(position.id, {
                        captions: {
                          ...position.captions,
                          [language]: { ...text, [key]: e.target.value },
                        },
                      })
                    }
                  />
                </label>
              ))}
              <ImageCropEditor
                key={position.imageUrl}
                src={position.imageUrl}
                positionCount={positions.length + 2}
                crop={position.crop}
                label={`${copy.crop} ${index + 1}`}
                swedish={locale === 'sv'}
                onChange={(crop) => update(position.id, { crop })}
              />
            </fieldset>
            {/* Keep the active upload outside its disabled fieldset so Cancel works. */}
            <fieldset
              disabled={
                locked ||
                (activeUpload !== null && activeUpload !== position.id)
              }
            >
              <CmsImageUpload
                label={`${copy.upload} ${index + 1}`}
                onBusy={(busy) => {
                  setActiveUpload(busy ? position.id : null);
                  onBusy(busy);
                }}
                onUploaded={(url) =>
                  update(position.id, { imageUrl: url, crop: FULL_IMAGE })
                }
              />
            </fieldset>
          </div>
        );
      })}
      <button
        type="button"
        className="experience-button secondary"
        disabled={
          locked ||
          activeUpload !== null ||
          positions.length >= MAX_EXERCISE_POSITIONS
        }
        onClick={() =>
          onChange([
            ...positions,
            {
              id: crypto.randomUUID(),
              imageUrl: startImageUrl,
              crop: FULL_IMAGE,
            },
          ])
        }
      >
        {copy.add}
      </button>
      <p className="text-xs">{copy.limit}</p>
    </section>
  );
}
