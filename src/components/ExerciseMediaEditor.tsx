import { ExerciseImageSplitter } from './ExerciseImageSplitter';
import { applyGalleryImage } from '../utils/imageGallery';
import { CmsImageGallery } from './CmsImageGallery';
import { ExercisePositionsEditor } from './ExercisePositionsEditor';
import { ExerciseSeoEditor } from './ExerciseSeoEditor';
import { CmsImageUpload } from './CmsImageUpload';
import { ExerciseEditorialEditor } from './ExerciseEditorialEditor';
import { ImageCropEditor } from './ImageCropEditor';
import { FULL_IMAGE, type ImageCrop } from '../utils/imageCrop';
import { useEffect, useRef, useState } from 'react';
import { MOTION_CONFIGS } from '../data/exerciseMotion';
import {
  EMPTY_EXERCISE_MEDIA,
  sameExerciseMedia,
  validateExerciseMedia,
} from '../utils/exerciseMedia';
import type { ExerciseMedia, SavedExerciseMedia } from '../utils/exerciseMedia';
import { ExerciseIllustration } from './ExerciseIllustration';
import { ExerciseVideoPreview } from './ExerciseVideoPreview';
import type { Locale } from '../types/calcomp';

const COPY = {
  sv: {
    title: 'Övningar – bilder & video',
    intro:
      'Alla 30 övningar finns här från början. Varje övning har startbild, valfria mellanpositioner, slutbild och videolänk. Spara publicerar ändringen för alla besökare.',
    search: 'Sök övning eller ID',
    all: 'Alla kategorier',
    saved: 'Sparad i delat CMS',
    builtin: 'Inbyggd standard',
    initialize: 'Skapa saknade övningsposter',
    initialized: 'nya poster skapade. Befintliga korrigeringar behölls.',
    signin:
      'Logga in med ett verifierat Firebase-administratörskonto för att spara. Lokala demokonton ger inte skrivåtkomst.',
    loading: 'Läser delade övningsposter…',
    unavailable:
      'Delad lagring är inte tillgänglig. Kontrollera anslutningen och publicera Firestore-reglerna enligt docs/exercise-cms.md. Inga ändringar har sparats.',
    start: 'Bild-URL – startposition',
    end: 'Bild-URL – slutposition',
    video: 'Videolänk (HTTPS, YouTube eller videofil)',
    help: 'Ange en direkt HTTPS-länk till en bild eller en lokal bildsökväg. Tomt bildfält använder den befintliga illustrationen. Tom videolänk tar bort videon för denna övning efter att du sparat. Dra en beskärningsruta för varje position när båda finns i samma bild. Du kan också ladda upp en bild ovan.',
    hold: 'Statisk övning: använd samma hållposition i båda rutorna.',
    copy: 'Använd startbild även som slutbild',
    save: 'Spara & publicera övning',
    saving: 'Sparar…',
    done: 'Övningen är sparad i delat CMS.',
    reset: 'Ångra osparade ändringar',
    standard: 'Använd standardbilder',
    reload: 'Läs in sparad version',
    conflict: 'En nyare version finns. Läs in sparad version innan du sparar.',
    dirty: 'Osparade ändringar',
    discard: 'Du har osparade ändringar. Vill du lämna dem?',
    preview: 'Förhandsvisning av osparat utkast',
    watch: 'Förhandsvisa video',
    empty: 'Ingen videolänk angiven.',
    note: 'Kontrollera att bilderna visar rätt övning och position. En sparad länk innebär inte att tekniken är tränargranskad.',
    references: 'Uppladdade bildförlagor',
    referenceHelp:
      'Dina uppladdade planscher. Välj en förlaga i redigeraren och beskär start och slut separat.',
    imageError:
      'En bild kunde inte laddas. Standardbilden visas i stället; kontrollera bildlänken före publicering.',
    noResults: 'Inga övningar matchar sökningen.',
    count: 'övningar',
  },
  en: {
    title: 'Exercises – images & video',
    intro:
      'All 30 exercises are available from the start. Each has a start image, optional intermediate positions, an end image and a video link. Saving publishes the change to all visitors.',
    search: 'Search exercise or ID',
    all: 'All categories',
    saved: 'Saved in shared CMS',
    builtin: 'Built-in default',
    initialize: 'Create missing exercise records',
    initialized: 'new records created. Existing corrections were preserved.',
    signin:
      'Sign in with a verified Firebase administrator account to save. Local demo accounts cannot write shared media.',
    loading: 'Loading shared exercise records…',
    unavailable:
      'Shared storage is unavailable. Check connectivity and deploy the Firestore rules described in docs/exercise-cms.md. No changes have been saved.',
    start: 'Image URL – start position',
    end: 'Image URL – end position',
    video: 'Video link (HTTPS, YouTube or video file)',
    help: 'Enter a direct HTTPS image URL or local image path. Empty image fields use the existing illustration. An empty video link removes this exercise’s video after saving. Drag a crop rectangle for each position when both share a source image. You can also upload an image above.',
    hold: 'Static exercise: use the same hold position in both panels.',
    copy: 'Use start image as end image',
    save: 'Save & publish exercise',
    saving: 'Saving…',
    done: 'Exercise saved to shared CMS.',
    reset: 'Discard unsaved changes',
    standard: 'Use default images',
    reload: 'Reload saved version',
    conflict: 'A newer version exists. Reload the saved version before saving.',
    dirty: 'Unsaved changes',
    discard: 'You have unsaved changes. Leave them?',
    preview: 'Unsaved draft preview',
    watch: 'Preview video',
    empty: 'No video link provided.',
    note: 'Check that each image shows the correct exercise and position. Saving a link does not imply coach review.',
    references: 'Uploaded image references',
    referenceHelp:
      'Your uploaded posters. Select a source in the editor and crop the start and end separately.',
    imageError:
      'An image could not load. Start/end fall back to defaults; unavailable intermediate positions are marked. Check the image URL before publishing.',
    noResults: 'No exercises match your search.',
    count: 'exercises',
  },
};
export const exerciseCmsCopy = (locale: Locale) =>
  COPY[locale === 'sv' ? 'sv' : 'en'];

export function ExerciseMediaEditor({
  exerciseId,
  name,
  locale,
  saved,
  initialVideoUrl = '',
  canSave,
  onSave,
  onDirtyChange,
}: {
  exerciseId: string;
  name: string;
  locale: Locale;
  saved?: SavedExerciseMedia;
  initialVideoUrl?: string;
  canSave: boolean;
  onSave: (
    draft: ExerciseMedia,
    revision: number
  ) => Promise<SavedExerciseMedia>;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const copy = exerciseCmsCopy(locale);
  const [baseline, setBaseline] = useState<ExerciseMedia>(
    saved ?? { ...EMPTY_EXERCISE_MEDIA, videoUrl: initialVideoUrl }
  );
  const [draft, setDraft] = useState<ExerciseMedia>(baseline);
  const [revision, setRevision] = useState(saved?.revision ?? 0);
  const [busy, setBusy] = useState(false);
  const [endpointUploading, setUploading] = useState(false);
  const [positionUploading, setPositionUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [galleryTarget, setGalleryTarget] = useState('both');
  const uploading = endpointUploading || positionUploading || galleryUploading;
  const [uploadSession, setUploadSession] = useState(0);
  const saveAttempt = useRef(0);
  const [uploadTarget, setUploadTarget] = useState<'both' | 'start' | 'end'>(
    'both'
  );
  const [saveUncertain, setSaveUncertain] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const dirty = !sameExerciseMedia(draft, baseline) || uploading;
  const conflict = (saved?.revision ?? 0) !== revision;
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);
  function update(
    field: 'startImageUrl' | 'endImageUrl' | 'videoUrl',
    value: string
  ) {
    setDraft((d) => ({
      ...d,
      [field]: value,
      ...(field === 'startImageUrl'
        ? { startCrop: FULL_IMAGE }
        : field === 'endImageUrl'
          ? { endCrop: FULL_IMAGE }
          : {}),
    }));
    setNotice('');
    setError('');
  }
  function updateCrop(field: 'startCrop' | 'endCrop', value: ImageCrop) {
    setDraft((d) => ({ ...d, [field]: value }));
    setNotice('');
    setError('');
  }
  function discard() {
    if (busy) setSaveUncertain(true);
    saveAttempt.current++;
    setBusy(false);
    setUploadSession((n) => n + 1);
    setUploading(false);
    setPositionUploading(false);
    setGalleryUploading(false);
    setDraft(baseline);
    setError('');
    setNotice('');
    setFailedImages([]);
  }
  function reload() {
    if (dirty && !window.confirm(copy.discard)) return;
    const next = saved ?? {
      ...EMPTY_EXERCISE_MEDIA,
      videoUrl: initialVideoUrl,
    };
    saveAttempt.current++;
    setBusy(false);
    setUploadSession((n) => n + 1);
    setUploading(false);
    setPositionUploading(false);
    setGalleryUploading(false);
    setDraft(next);
    setBaseline(next);
    setRevision(saved?.revision ?? 0);
    setSaveUncertain(false);
    setError('');
    setNotice('');
  }
  return (
    <form
      className="experience-card space-y-4 min-w-0"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!canSave || busy || uploading || conflict || saveUncertain) return;
        setError('');
        setNotice('');
        setBusy(true);
        const attempt = ++saveAttempt.current;
        try {
          const clean = validateExerciseMedia(exerciseId, draft);
          const result = await onSave(clean, revision);
          if (attempt !== saveAttempt.current) return;
          setDraft(result);
          setBaseline(result);
          setRevision(result.revision);
          setNotice(copy.done);
        } catch (e) {
          if (attempt === saveAttempt.current)
            setError(e instanceof Error ? e.message : copy.unavailable);
        } finally {
          if (attempt === saveAttempt.current) setBusy(false);
        }
      }}
    >
      <h3 className="text-xl font-bold">{name}</h3>
      <p className="break-all font-mono text-xs">
        {exerciseId} · {saved ? copy.saved : copy.builtin}
      </p>
      {conflict && <p role="alert">{copy.conflict}</p>}
      <fieldset disabled={busy} className="space-y-4 min-w-0">
        <label className="block text-sm">
          Upload image to
          <select
            className="experience-input"
            disabled={uploading}
            value={uploadTarget}
            onChange={(e) =>
              setUploadTarget(e.target.value as 'both' | 'start' | 'end')
            }
          >
            <option value="both">Start & end — shared source to crop</option>
            <option value="start">Start image only</option>
            <option value="end">End image only</option>
          </select>
        </label>
        <fieldset disabled={positionUploading || galleryUploading}>
          <CmsImageUpload
            key={uploadSession}
            onBusy={setUploading}
            label="Upload exercise image"
            onUploaded={(url) => {
              setDraft((d) => ({
                ...d,
                ...(uploadTarget !== 'end'
                  ? { startImageUrl: url, startCrop: FULL_IMAGE }
                  : {}),
                ...(uploadTarget !== 'start'
                  ? { endImageUrl: url, endCrop: FULL_IMAGE }
                  : {}),
              }));
              setNotice('');
            }}
          />
        </fieldset>
        <CmsImageGallery
          key={`gallery:${uploadSession}`}
          locked={endpointUploading || positionUploading}
          onBusy={setGalleryUploading}
          target={galleryTarget}
          onTarget={setGalleryTarget}
          targets={[
            { id: 'both', label: 'Start & end — crop separately' },
            { id: 'start', label: 'Start image' },
            { id: 'end', label: 'End image' },
            ...(draft.positions ?? []).map((p, index) => ({
              id: `position:${p.id}`,
              label: `Position ${index + 1}`,
            })),
          ]}
          onSelect={(url) => {
            setDraft((d) => applyGalleryImage(d, galleryTarget, url));
            setNotice('');
            setError('');
          }}
        />
        <ExerciseEditorialEditor
          draft={draft}
          onChange={(next) => {
            setDraft(next);
            setNotice('');
          }}
        />
        <ExerciseSeoEditor
          exerciseId={exerciseId}
          draft={draft}
          onChange={(next) => {
            setDraft(next);
            setNotice('');
          }}
        />
        <p className="text-sm">{copy.help}</p>
        <label className="block text-sm">
          {locale === 'sv'
            ? 'Välj en uppladdad bildförlaga för båda positionerna'
            : 'Choose an uploaded poster for both positions'}
          <select
            className="experience-input"
            value=""
            onChange={(e) => {
              const source = e.target.value;
              if (!source) return;
              setDraft((d) => ({
                ...d,
                startImageUrl: source,
                endImageUrl: source,
                startCrop: FULL_IMAGE,
                endCrop: FULL_IMAGE,
              }));
              setNotice('');
            }}
          >
            <option value="">
              {locale === 'sv' ? 'Välj bild…' : 'Choose image…'}
            </option>
            {[
              'side-plank',
              'burpees',
              'glute-bridge',
              'reverse-lunge',
              'push-core',
              'lower-body',
              'core-mobility',
              'pull-stability',
              'full-body',
            ].map((id) => (
              <option key={id} value={`/exercise-posters/${id}.jpg`}>
                {id}
              </option>
            ))}
          </select>
        </label>
        {(['startImageUrl', 'endImageUrl', 'videoUrl'] as const).map(
          (field, index) => (
            <label className="block text-sm" key={field}>
              {[copy.start, copy.end, copy.video][index]}
              <input
                className="experience-input w-full"
                type="text"
                inputMode="url"
                maxLength={2000}
                value={draft[field]}
                onChange={(e) => update(field, e.target.value)}
                placeholder={
                  field === 'videoUrl'
                    ? 'https://www.youtube.com/watch?v=…'
                    : 'https://…/image.png'
                }
              />
            </label>
          )
        )}
        <button
          type="button"
          className="experience-button secondary"
          disabled={!draft.startImageUrl}
          onClick={() => {
            setDraft((d) => ({
              ...d,
              endImageUrl: d.startImageUrl,
              endCrop: FULL_IMAGE,
            }));
            setNotice('');
          }}
        >
          {locale === 'sv'
            ? 'Samma källbild för start och slut – beskär separat'
            : 'Use the same source for start and end – crop separately'}
        </button>
        <ExerciseImageSplitter
          key={`splitter:${uploadSession}`}
          draft={draft}
          swedish={locale === 'sv'}
          locked={uploading}
          onChange={(next) => {
            setDraft(next);
            setNotice('');
            setError('');
          }}
        />
        {(['start', 'end'] as const).map((endpoint) => {
          const url =
            endpoint === 'start' ? draft.startImageUrl : draft.endImageUrl;
          return (
            <ImageCropEditor
              key={`${endpoint}:${url}`}
              src={url}
              positionCount={(draft.positions?.length ?? 0) + 2}
              crop={endpoint === 'start' ? draft.startCrop : draft.endCrop}
              onChange={(crop) =>
                updateCrop(endpoint === 'start' ? 'startCrop' : 'endCrop', crop)
              }
              label={
                locale === 'sv'
                  ? `Beskär ${endpoint === 'start' ? 'startbild' : 'slutbild'}`
                  : `Crop ${endpoint} image`
              }
              swedish={locale === 'sv'}
            />
          );
        })}
        <ExercisePositionsEditor
          key={`positions:${uploadSession}`}
          positions={draft.positions}
          startImageUrl={draft.startImageUrl}
          locale={locale}
          locked={endpointUploading || galleryUploading}
          onBusy={setPositionUploading}
          onChange={(positions) => {
            setDraft((d) => ({ ...d, positions }));
            setNotice('');
            setError('');
          }}
        />
        {MOTION_CONFIGS[exerciseId]?.isometric && (
          <p className="text-sm">{copy.hold}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="experience-button secondary"
            onClick={() => {
              setDraft((d) => ({
                ...d,
                endImageUrl: d.startImageUrl,
                endCrop: d.startCrop ?? FULL_IMAGE,
              }));
              setNotice('');
            }}
          >
            {copy.copy}
          </button>
          <button
            type="button"
            className="experience-button secondary"
            onClick={() => {
              setDraft((d) => ({
                ...d,
                positions: [],
                startImageUrl: '',
                endImageUrl: '',
                startCrop: FULL_IMAGE,
                endCrop: FULL_IMAGE,
              }));
              setNotice('');
            }}
          >
            {copy.standard}
          </button>
        </div>
        <h4 className="font-semibold">{copy.preview}</h4>
        <ExerciseIllustration
          exerciseId={exerciseId}
          alt={name}
          locale={locale}
          media={draft}
          onImageError={(url) => setFailedImages((urls) => [...urls, url])}
        />
        {[
          draft.startImageUrl,
          draft.endImageUrl,
          ...(draft.positions ?? []).map((p) => p.imageUrl),
        ].some((url) => url && failedImages.includes(url)) && (
          <p role="alert">{copy.imageError}</p>
        )}
        {draft.videoUrl ? (
          <ExerciseVideoPreview
            key={draft.videoUrl}
            url={draft.videoUrl}
            title={copy.watch}
          />
        ) : (
          <p className="text-sm">{copy.empty}</p>
        )}
        <p className="text-sm">{copy.note}</p>
        {dirty && <p role="status">{copy.dirty}</p>}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button
          className="experience-button"
          disabled={!canSave || busy || uploading || conflict || saveUncertain}
          type="submit"
        >
          {busy ? copy.saving : copy.save}
        </button>
        <button
          className="experience-button secondary"
          type="button"
          onClick={discard}
        >
          {copy.reset}
        </button>
        <button
          className="experience-button secondary"
          type="button"
          onClick={reload}
        >
          {copy.reload}
        </button>
      </div>
      {saveUncertain && (
        <p role="alert">
          A previous save may still complete. Reconnect and reload the saved
          version before saving again.
        </p>
      )}
      {busy && (
        <p className="text-xs">
          A shared save is pending. Discard only resets this editor; it cannot
          undo a write already sent. Reload the saved version before saving
          again.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </form>
  );
}
