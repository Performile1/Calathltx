import { FirebaseActivationHelp } from './FirebaseActivationHelp';
import { useEffect, useState } from 'react';
import { EXERCISES } from '../data/exercises';
import { useI18n } from '../i18n';
import { useCommunity } from '../context/CommunityContext';
import { useExerciseMedia } from '../context/ExerciseMediaContext';
import {
  initializeExerciseMedia,
  saveExerciseMedia,
} from '../services/exerciseMedia';

import { ExerciseMediaEditor, exerciseCmsCopy } from './ExerciseMediaEditor';

export function AdminExercises({
  canEdit,
  onDirtyChange,
}: {
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { locale, t } = useI18n();
  const copy = exerciseCmsCopy(locale);
  const { records, loading, error, retry } = useExerciseMedia();
  const { settings } = useCommunity();
  const [hasLoaded, setHasLoaded] = useState(!loading);
  useEffect(() => {
    if (!loading) setHasLoaded(true);
  }, [loading]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedId, setSelectedId] = useState(EXERCISES[0].id);
  const [dirty, setDirty] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [notice, setNotice] = useState('');
  // A stable setter prevents the editor effect from repeatedly resetting state.
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);
  const filtered = EXERCISES.filter(
    (e) =>
      (category === 'all' || e.category === category) &&
      `${t.library.exercises[e.id]?.name} ${e.id}`
        .toLowerCase()
        .includes(query.toLowerCase().trim())
  );
  const selected = EXERCISES.find((e) => e.id === selectedId)!;
  const legacy = settings.videos.find((v) => v.exerciseId === selected.id);
  const canSave = canEdit && !loading && !error;
  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-bold">{copy.title}</h2>
      <p>{copy.intro}</p>
      <button
        type="button"
        className="experience-button min-h-12"
        onClick={() => {
          const gallery = document.getElementById('exercise-image-gallery');
          gallery?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          gallery
            ?.querySelector<HTMLButtonElement>('button')
            ?.focus({ preventScroll: true });
        }}
      >
        Upload multiple images for the selected exercise
      </button>
      <p className="text-sm">
        Select an exercise below, then use its image gallery to upload and reuse
        pictures.
      </p>
      <FirebaseActivationHelp />
      <p>
        {Object.keys(records).length} / {EXERCISES.length}{' '}
        {copy.saved.toLowerCase()}
      </p>
      {!canEdit && (
        <p role="note" className="experience-card">
          {copy.signin}
        </p>
      )}
      {loading && <p role="status">{copy.loading}</p>}
      {error && (
        <p role="alert" className="experience-card">
          {copy.unavailable}
          <span className="block text-xs">
            {error === 'permission-denied'
              ? locale === 'sv'
                ? 'Firestore nekade läsåtkomst. Kontrollera att reglerna är publicerade till calathltx-projektets (default)-databas.'
                : 'Firestore denied read access. Check that the rules are deployed to the calathltx project’s (default) database.'
              : locale === 'sv'
                ? 'Kontrollera nätverksanslutningen och Firebase-konfigurationen.'
                : 'Check the network connection and Firebase configuration.'}
          </span>
          <a
            className="block underline"
            href="https://github.com/Performile1/Calathltx/blob/main/docs/firebase-calathltx-setup.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            {locale === 'sv'
              ? 'Aktiveringsinstruktioner för Firebase'
              : 'Firebase activation instructions'}
          </a>
          <span className="block text-xs">
            Retry keeps your current draft. It does not change Firebase
            permissions.
          </span>
          <button
            type="button"
            className="experience-button secondary"
            onClick={retry}
          >
            {locale === 'sv' ? 'Försök ansluta igen' : 'Retry connection'}
          </button>
        </p>
      )}
      <button
        type="button"
        className="experience-button"
        disabled={!canSave || initializing || dirty}
        onClick={async () => {
          setInitializing(true);
          setNotice('');
          try {
            const created = await initializeExerciseMedia(settings.videos);
            setNotice(`${created} ${copy.initialized}`);
          } catch (e) {
            setNotice(e instanceof Error ? e.message : copy.unavailable);
          } finally {
            setInitializing(false);
          }
        }}
      >
        {initializing ? copy.saving : copy.initialize}
      </button>
      {notice && <p role="status">{notice}</p>}
      <details className="experience-card">
        <summary className="cursor-pointer font-semibold">
          {copy.references}
        </summary>
        <p className="my-3 text-sm">{copy.referenceHelp}</p>
        <div className="grid gap-3 sm:grid-cols-2">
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
          ].map((poster, i) => (
            <a
              key={poster}
              href={`/exercise-posters/${poster}.jpg`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                loading="lazy"
                width={1568}
                height={882}
                src={`/exercise-posters/${poster}.jpg`}
                alt={`${copy.references} ${i + 1}`}
                className="w-full rounded-lg"
              />
            </a>
          ))}
        </div>
      </details>
      <div className="flex flex-wrap gap-3">
        <label>
          {copy.search}
          <input
            className="experience-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          {copy.all}
          <select
            className="experience-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">{copy.all}</option>
            {Object.entries(t.library.categories).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>
        {filtered.length} / {EXERCISES.length} {copy.count}
      </p>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div
          className="max-h-[32rem] space-y-2 overflow-y-auto"
          aria-label={copy.title}
        >
          {!filtered.length && <p>{copy.noResults}</p>}
          {filtered.map((exercise) => (
            <button
              type="button"
              key={exercise.id}
              aria-pressed={selectedId === exercise.id}
              className={`block w-full rounded-xl border p-3 text-left ${selectedId === exercise.id ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)]'}`}
              onClick={() => {
                if (
                  selectedId === exercise.id ||
                  (dirty && !window.confirm(copy.discard))
                )
                  return;
                setDirty(false);
                setSelectedId(exercise.id);
              }}
            >
              <span className="block font-semibold">
                {t.library.exercises[exercise.id]?.name ?? exercise.id}
              </span>
              <span className="block break-all text-xs">{exercise.id}</span>
              <span className="text-xs">
                {records[exercise.id]?.archived
                  ? 'Archived / removed'
                  : records[exercise.id]
                    ? copy.saved
                    : copy.builtin}
              </span>
            </button>
          ))}
        </div>
        {hasLoaded && (
          <ExerciseMediaEditor
            key={selected.id}
            exerciseId={selected.id}
            name={t.library.exercises[selected.id]?.name ?? selected.id}
            locale={locale}
            saved={records[selected.id]}
            initialVideoUrl={
              legacy
                ? `https://www.youtube.com/watch?v=${legacy.youtubeId}`
                : ''
            }
            canSave={Boolean(canSave)}
            onSave={(draft, revision) =>
              saveExerciseMedia(selected.id, draft, revision)
            }
            onDirtyChange={setDirty}
          />
        )}
      </div>
    </section>
  );
}
