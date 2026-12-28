import { useEffect, useRef, useState } from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import {
  loadGalleryPage,
  uploadGalleryImage,
  type GalleryCursor,
} from '../services/imageGallery';
import {
  uploadGalleryBatch,
  MAX_GALLERY_BATCH,
  type GalleryImage,
} from '../utils/imageGallery';
import { validateImageFile } from '../services/mediaUpload';
export function CmsImageGallery({
  targets,
  target,
  onTarget,
  onSelect,
  onBusy,
  locked = false,
}: {
  targets: { id: string; label: string }[];
  target: string;
  onTarget: (target: string) => void;
  onSelect: (url: string) => void;
  onBusy: (busy: boolean) => void;
  locked?: boolean;
}) {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [cursor, setCursor] = useState<GalleryCursor>();
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [identity, setIdentity] = useState('');
  const active = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const callbacks = useRef({ onBusy });
  callbacks.current = { onBusy };
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) =>
        setIdentity(u?.emailVerified ? u.uid : '')
      ),
    []
  );
  useEffect(() => {
    generation.current++;
    active.current?.abort();
    active.current = null;
    setBusy(false);
    callbacks.current.onBusy(false);
    setImages([]);
    setCursor(undefined);
    setHasMore(false);
    setLoading(false);
    setNotice('');
    setErrors([]);
  }, [identity]);
  useEffect(
    () => () => {
      generation.current++;
      active.current?.abort();
      active.current = null;
      callbacks.current.onBusy(false);
    },
    []
  );
  async function refresh(more = false) {
    if (loading) return;
    const attempt = generation.current;
    setLoading(true);
    setErrors([]);
    try {
      const page = await loadGalleryPage(more ? cursor : undefined);
      if (attempt !== generation.current) return;
      setImages((old) =>
        more
          ? [
              ...old,
              ...page.images.filter(
                (item) => !old.some((p) => p.id === item.id)
              ),
            ]
          : page.images
      );
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setNotice(
        'Gallery loaded. Selecting an image changes only the exercise draft. Save the exercise to publish.'
      );
    } catch (error) {
      if (attempt === generation.current)
        setErrors([
          error instanceof Error
            ? error.message
            : 'Unable to load gallery. Check Firestore rules.',
        ]);
    } finally {
      if (attempt === generation.current) setLoading(false);
    }
  }
  function cancel() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    callbacks.current.onBusy(false);
    setNotice(
      'Batch cancelled. Completed gallery uploads are kept; a file or pending registration may still finish. Refresh before retrying.'
    );
  }
  const effectiveTarget = targets.some((t) => t.id === target)
    ? target
    : 'both';
  const filtered = images.filter((image) =>
    image.name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <section
      className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-3 min-w-0"
      aria-label="Reusable image gallery"
    >
      <h4 className="font-semibold">Reusable image gallery</h4>
      <p className="text-sm">
        Upload up to 10 JPEG/PNG/WebP images at once (5 MiB each), then reuse
        them across exercises and positions. Gallery uploads are saved
        immediately as public assets; selecting one changes only your exercise
        draft. Do not upload private photos.
      </p>
      <label className="block text-sm">
        Upload multiple gallery images
        <input
          className="experience-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={locked || busy || loading || !identity}
          onChange={async (e) => {
            const files = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = '';
            if (!files.length) return;
            setErrors([]);
            if (files.length > MAX_GALLERY_BATCH) {
              setErrors([
                'Choose at most 10 images per batch. Nothing was uploaded.',
              ]);
              return;
            }
            try {
              files.forEach(validateImageFile);
            } catch (error) {
              setErrors([
                error instanceof Error
                  ? error.message
                  : 'Invalid file. Nothing was uploaded.',
              ]);
              return;
            }
            const controller = new AbortController();
            active.current = controller;
            setBusy(true);
            onBusy(true);
            setNotice(`Uploading ${files.length} images…`);
            const result = await uploadGalleryBatch(
              files,
              async (file, signal) => {
                const image = await uploadGalleryImage(file, signal);
                if (active.current === controller && !signal.aborted)
                  setImages((old) => [
                    image,
                    ...old.filter((p) => p.id !== image.id),
                  ]);
              },
              controller.signal,
              (index, error) => {
                if (active.current !== controller) return;
                setNotice(`Processed ${index + 1} / ${files.length}`);
                if (error)
                  setErrors((old) => [
                    ...old,
                    `${files[index].name}: ${error}`,
                  ]);
              }
            );
            if (active.current === controller) {
              active.current = null;
              setBusy(false);
              onBusy(false);
              setNotice(
                `${result.saved} image(s) saved to gallery; ${result.failed} failed. Select an image below, then save the exercise separately.`
              );
            }
          }}
        />
      </label>
      {!identity && (
        <p className="text-xs">
          Real verified Firebase admin sign-in is required for shared
          uploads/gallery reads. Local owner preview can inspect the controls
          only.
        </p>
      )}
      {busy && (
        <button
          type="button"
          className="experience-button secondary"
          onClick={cancel}
        >
          Cancel gallery uploads
        </button>
      )}
      <fieldset disabled={locked || busy} className="space-y-3 min-w-0">
        <button
          type="button"
          className="experience-button secondary"
          disabled={loading}
          onClick={() => void refresh()}
        >
          Refresh shared image gallery
        </button>
        <label className="block text-sm">
          Apply selected image to
          <select
            className="experience-input"
            value={effectiveTarget}
            onChange={(e) => onTarget(e.target.value)}
          >
            {targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Search loaded gallery images
          <input
            className="experience-input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filtered.map((image) => (
            <button
              key={image.id}
              type="button"
              className="min-w-0 rounded-xl border border-[var(--border-subtle)] p-2 text-left"
              onClick={() => {
                onSelect(image.url);
                setNotice(
                  `Selected ${image.name}. Crop if needed; save the exercise to publish.`
                );
              }}
            >
              <img
                src={image.url}
                alt=""
                loading="lazy"
                className="h-24 w-full object-contain"
              />
              <span className="block break-all text-xs">{image.name}</span>
              <span className="text-xs underline">Use image</span>
            </button>
          ))}
        </div>
        {!filtered.length && (
          <p className="text-xs">
            No images loaded or matching this search. Refresh to load existing
            uploads registered in this gallery.
          </p>
        )}
        {hasMore && (
          <button
            type="button"
            className="experience-button secondary"
            disabled={loading}
            onClick={() => void refresh(true)}
          >
            Load more images
          </button>
        )}
      </fieldset>
      {loading && <p role="status">Loading gallery…</p>}
      <p role="status" className="text-xs">
        {notice}
      </p>
      {errors.map((error, index) => (
        <p key={index} role="alert" className="text-xs break-words">
          {error}
        </p>
      ))}
      <p className="text-xs">
        Shared gallery metadata requires updated Firestore rules; uploads need
        existing Storage rules. Earlier single-image uploads are not
        automatically indexed. Nothing is deleted or removed from other
        exercises when reusing an image.
      </p>
    </section>
  );
}
