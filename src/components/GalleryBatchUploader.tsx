import { useEffect, useId, useRef, useState } from 'react';
import { uploadGalleryImage } from '../services/imageGallery';
import { validateImageFile } from '../services/mediaUpload';
import { MAX_GALLERY_BATCH, type GalleryImage } from '../utils/imageGallery';
import { imageUploadFeedback } from '../utils/uploadFeedback';

type UploadState = 'ready' | 'uploading' | 'saved' | 'failed' | 'cancelled';
interface QueuedImage {
  id: string;
  file: File;
  preview: string;
  status: UploadState;
  error?: string;
}
export function GalleryBatchUploader({
  signedIn,
  locked = false,
  onSaved,
  onBusy,
  upload = uploadGalleryImage,
}: {
  signedIn: boolean;
  locked?: boolean;
  onSaved: (image: GalleryImage) => void;
  onBusy: (busy: boolean) => void;
  upload?: (file: File, signal: AbortSignal) => Promise<GalleryImage>;
}) {
  const inputId = useId();
  const [queue, setQueue] = useState<QueuedImage[]>([]);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState('');
  const [accessError, setAccessError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const previews = useRef(new Set<string>());
  const callbacks = useRef({ onSaved, onBusy });
  callbacks.current = { onSaved, onBusy };
  const input = useRef<HTMLInputElement>(null);
  const pending = queue.some((item) => item.status !== 'saved');
  useEffect(() => {
    callbacks.current.onBusy(pending || running);
    return () => callbacks.current.onBusy(false);
  }, [pending, running]);
  useEffect(
    () => () => {
      controller.current?.abort();
      controller.current = null;
      for (const url of previews.current) URL.revokeObjectURL(url);
      previews.current.clear();
    },
    []
  );
  function add(files: File[]) {
    if (running || locked || !files.length) return;
    const available = MAX_GALLERY_BATCH - queue.length;
    if (files.length > available) {
      setNotice(
        `Choose at most ${available} more image(s), or clear this batch first. Nothing new was queued.`
      );
      return;
    }
    const errors: string[] = [];
    const next: QueuedImage[] = [];
    for (const file of files) {
      try {
        validateImageFile(file);
      } catch (error) {
        errors.push(
          `${file.name}: ${error instanceof Error ? error.message : 'Invalid image'}`
        );
        continue;
      }
      if (
        queue.some(
          (q) =>
            q.file.name === file.name &&
            q.file.size === file.size &&
            q.file.lastModified === file.lastModified
        ) ||
        next.some(
          (q) =>
            q.file.name === file.name &&
            q.file.size === file.size &&
            q.file.lastModified === file.lastModified
        )
      ) {
        errors.push(`${file.name}: already queued`);
        continue;
      }
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      next.push({ id: crypto.randomUUID(), file, preview, status: 'ready' });
    }
    setQueue((old) => [...old, ...next]);
    setNotice(
      [
        `${next.length} image(s) added. Review the queue, then choose Upload queued images.`,
        ...errors,
      ].join(' ')
    );
  }
  function remove(id: string) {
    const item = queue.find((q) => q.id === id);
    if (item) {
      URL.revokeObjectURL(item.preview);
      previews.current.delete(item.preview);
    }
    setQueue((old) => old.filter((q) => q.id !== id));
  }
  function clear() {
    for (const url of previews.current) URL.revokeObjectURL(url);
    previews.current.clear();
    setQueue([]);
    setAccessError('');
    setNotice('Queue cleared. Saved gallery images have not been deleted.');
  }
  function cancel() {
    controller.current?.abort();
    controller.current = null;
    setRunning(false);
    setQueue((old) =>
      old.map((q) =>
        q.status === 'uploading'
          ? {
              ...q,
              status: 'cancelled',
              error:
                'Cancelled. Refresh before retrying: a file or registration already underway may still finish.',
            }
          : q
      )
    );
    setNotice(
      'Upload stopped. Completed images remain in the gallery; unstarted files remain queued.'
    );
  }
  async function run(ids: string[]) {
    if (running || locked || !signedIn) return;
    const active = new AbortController();
    controller.current = active;
    setRunning(true);
    setAccessError('');
    let saved = 0,
      failed = 0,
      paused = false;
    for (const item of queue.filter(
      (q) => ids.includes(q.id) && q.status !== 'saved'
    )) {
      if (active.signal.aborted || controller.current !== active) break;
      setQueue((old) =>
        old.map((q) =>
          q.id === item.id ? { ...q, status: 'uploading', error: undefined } : q
        )
      );
      try {
        const image = await upload(item.file, active.signal);
        if (active.signal.aborted || controller.current !== active) break;
        saved++;
        callbacks.current.onSaved(image);
        setQueue((old) =>
          old.map((q) =>
            q.id === item.id ? { ...q, status: 'saved', error: undefined } : q
          )
        );
      } catch (error) {
        if (active.signal.aborted || controller.current !== active) break;
        failed++;
        const feedback = imageUploadFeedback(error);
        setQueue((old) =>
          old.map((q) =>
            q.id === item.id
              ? { ...q, status: 'failed', error: feedback.message }
              : q
          )
        );
        if (feedback.blocked) {
          paused = true;
          setAccessError(feedback.message);
          break;
        }
      }
    }
    if (controller.current === active) {
      controller.current = null;
      setRunning(false);
      setNotice(
        `${saved} image(s) saved; ${failed} failed in this attempt.${paused ? ' Remaining uploads paused until access is fixed.' : saved ? ' Select a saved image from the gallery below. Save the exercise separately to publish.' : ' No images saved. Review the file errors before retrying.'}`
      );
    }
  }
  const ready = queue.filter((q) => q.status === 'ready');
  const failed = queue.filter(
    (q) => q.status === 'failed' || q.status === 'cancelled'
  );
  const saved = queue.filter((q) => q.status === 'saved').length;
  return (
    <section
      className="space-y-3 rounded-xl border-2 border-dashed border-[var(--accent-primary)] bg-[var(--bg-subtle)] p-4 min-w-0"
      aria-label="Upload multiple images"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        add(Array.from(e.dataTransfer.files));
      }}
    >
      <h5 className="text-lg font-bold">1. Choose images</h5>
      <p id={`${inputId}-help`} className="text-sm">
        Drag images here, or use Choose images. Select several files together.
        JPEG, PNG or WebP; up to 10 per batch, 5 MiB each. Public exercise
        artwork only—not private photos.
      </p>
      <button
        type="button"
        className="experience-button min-h-12"
        disabled={locked || running}
        onClick={() => input.current?.click()}
      >
        Choose images
      </button>
      <label className="block text-sm" htmlFor={inputId}>
        Upload multiple gallery images
      </label>
      <input
        ref={input}
        id={inputId}
        className="experience-input w-full min-w-0"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        aria-describedby={`${inputId}-help`}
        disabled={locked || running}
        onChange={(e) => {
          add(Array.from(e.currentTarget.files ?? []));
          e.currentTarget.value = '';
        }}
      />
      {!signedIn && (
        <p className="text-sm">
          You can prepare a queue here, but uploading requires a real verified
          Google administrator. Local owner preview cannot upload.
        </p>
      )}
      {queue.length > 0 && (
        <>
          <h5 className="font-bold">
            2. Review and upload · {queue.length} selected
          </h5>
          <p className="text-sm" aria-live="polite">
            {saved} of {queue.length} saved to gallery
          </p>
          <progress
            className="w-full"
            aria-label="Images saved to gallery"
            value={saved}
            max={queue.length}
          />
          <ul className="space-y-2" aria-label="Image upload queue">
            {queue.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.preview}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded object-contain"
                  />
                  <div className="min-w-0">
                    <p className="break-all font-semibold text-sm">
                      {item.file.name}
                    </p>
                    <p className="text-xs">
                      {(item.file.size / 1024 / 1024).toFixed(2)} MiB ·{' '}
                      {item.status === 'saved'
                        ? 'Saved to gallery'
                        : item.status === 'uploading'
                          ? 'Uploading…'
                          : item.status === 'ready'
                            ? 'Ready to upload'
                            : item.status === 'cancelled'
                              ? 'Cancelled'
                              : 'Upload failed'}
                    </p>
                  </div>
                </div>
                {item.error && (
                  <p className="text-xs break-words">{item.error}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {(item.status === 'failed' ||
                    item.status === 'cancelled') && (
                    <button
                      type="button"
                      className="experience-button secondary"
                      disabled={locked || running || !signedIn}
                      onClick={() => void run([item.id])}
                      aria-label={`Retry ${item.file.name}`}
                    >
                      Retry image
                    </button>
                  )}
                  <button
                    type="button"
                    className="experience-button secondary"
                    disabled={locked || running}
                    aria-label={`Remove ${item.file.name} from queue`}
                    onClick={() => remove(item.id)}
                  >
                    Remove from queue
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="experience-button min-h-12"
              disabled={locked || running || !signedIn || !ready.length}
              onClick={() => void run(ready.map((q) => q.id))}
            >
              Upload queued images ({ready.length})
            </button>
            {failed.length > 0 && (
              <button
                type="button"
                className="experience-button secondary min-h-12"
                disabled={locked || running || !signedIn}
                onClick={() => void run(failed.map((q) => q.id))}
              >
                Retry failed images ({failed.length})
              </button>
            )}
            {running ? (
              <button
                type="button"
                className="experience-button secondary min-h-12"
                onClick={cancel}
              >
                Stop uploads
              </button>
            ) : (
              <button
                type="button"
                className="experience-button secondary min-h-12"
                disabled={locked}
                onClick={clear}
              >
                Clear queue
              </button>
            )}
          </div>
        </>
      )}
      <p role="status" aria-live="polite" className="text-sm">
        {notice}
      </p>
      {accessError && (
        <aside
          role="alert"
          className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
        >
          <h6 className="font-bold">Upload access needs owner attention</h6>
          <p className="text-sm">{accessError}</p>
          <p className="text-sm">
            Publishing Firestore rules alone does not activate image uploads.
            Review the repository’s Storage rules before deploying them to
            project calathltx:
          </p>
          <pre className="overflow-x-auto text-xs p-2">
            firebase deploy --project calathltx --only storage
          </pre>
          <a
            className="underline text-sm"
            href="https://github.com/Performile1/Calathltx/blob/main/docs/firebase-calathltx-setup.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            Owner upload activation instructions
          </a>
        </aside>
      )}
      <p className="text-xs">
        Refresh the gallery before retrying uncertain failures or cancellations
        to avoid duplicate uploads. Clearing this queue does not delete saved
        files. Selected files stay in this tab only.
      </p>
    </section>
  );
}
