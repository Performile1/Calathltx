import { useState } from 'react';
import type { ExerciseMedia } from '../utils/exerciseMedia';
import { isMediaUrl } from '../utils/exerciseMedia';
import { positionSlice, positionSliceLabel } from '../utils/imageCrop';
import { splitExerciseImage } from '../utils/splitExerciseImage';
export function ExerciseImageSplitter({
  draft,
  onChange,
  swedish,
  locked = false,
}: {
  draft: ExerciseMedia;
  onChange: (next: ExerciseMedia) => void;
  swedish: boolean;
  locked?: boolean;
}) {
  const [count, setCount] = useState((draft.positions?.length ?? 0) + 2);
  const [customSource, setCustomSource] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const source = customSource ?? (draft.startImageUrl || draft.endImageUrl);
  return (
    <fieldset
      disabled={locked}
      className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-4 min-w-0"
      aria-label={
        swedish
          ? 'Dela bild efter antal positioner'
          : 'Split image by position count'
      }
    >
      <legend className="font-bold">
        {swedish
          ? 'Dela en bild i flera positioner'
          : 'Split one image into positions'}
      </legend>
      <p className="text-sm">
        {swedish
          ? 'Ange totalt antal positioner, inklusive Start och Slut. Bilden delas i lika breda delar från vänster till höger. 3 ger vänster, mitten och höger; 5 ger fem delar.'
          : 'Choose the total number of positions, including Start and End. The image is split into equal-width slices from left to right. 3 gives left, center and right; 5 gives five slices.'}
      </p>
      <label className="block text-sm">
        {swedish ? 'Antal positioner totalt' : 'Total number of positions'}
        <select
          className="experience-input"
          value={count}
          onChange={(e) => {
            setCount(Number(e.target.value));
            setNotice('');
          }}
        >
          {Array.from({ length: 9 }, (_, i) => (
            <option key={i + 2} value={i + 2}>
              {i + 2}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        {swedish ? 'Gemensam källbild (URL)' : 'Shared source image URL'}
        <input
          className="experience-input"
          type="text"
          inputMode="url"
          maxLength={2000}
          value={source}
          onChange={(e) => {
            setCustomSource(e.target.value);
            setNotice('');
          }}
        />
      </label>
      <p className="text-xs">
        {swedish
          ? 'Ladda upp eller välj bilden som Startbild i galleriet ovan, eller ange bildlänken här. Originalbilden ändras inte.'
          : 'Upload or choose the Start image from the gallery above, or enter its URL here. The original file is not changed.'}
      </p>
      <ol
        className="flex w-full overflow-hidden rounded border border-[var(--border-subtle)]"
        aria-label={
          swedish ? 'Förhandsvisning av bilddelar' : 'Image slice preview'
        }
      >
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            className="min-w-0 flex-1 border-r border-[var(--border-subtle)] p-1 text-center text-xs"
          >
            <span>{index + 1}</span>
            <span className="sr-only">
              {positionSliceLabel(count, index, swedish)} ·{' '}
              {Math.round(positionSlice(count, index).width * 10) / 10}%
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="experience-button"
        disabled={!source || !isMediaUrl(source, true)}
        onClick={() => {
          if (
            !window.confirm(
              swedish
                ? `Dela bilden i ${count} positioner? Alla positionsbilder och beskärningar i utkastet ersätts. Extra mellanpositioner tas bort om antalet minskas. Spara behövs för publicering.`
                : `Split the image into ${count} positions? This replaces all draft position images and crops. Extra intermediate positions are removed if the count decreases. Save is required to publish.`
            )
          )
            return;
          onChange(splitExerciseImage(draft, source, count));
          setNotice(
            swedish
              ? `${count} positioner skapade i utkastet. Finjustera varje beskärning nedan och spara för att publicera.`
              : `${count} positions prepared in the draft. Fine-tune each crop below and save to publish.`
          );
        }}
      >
        {swedish
          ? 'Dela bilden till alla positioner'
          : 'Split image across all positions'}
      </button>
      <p role="status" className="text-sm">
        {notice}
      </p>
      <p className="text-xs">
        {swedish
          ? 'För bilder med rubriker, marginaler eller ojämna avstånd: finjustera med dragrutan eller procentfälten efter delning. Ångra osparade ändringar återställer sparad version.'
          : 'For posters with headings, margins or uneven spacing, fine-tune with the drag rectangle or percentage fields after splitting. Discard unsaved changes restores the saved version.'}
      </p>
    </fieldset>
  );
}
