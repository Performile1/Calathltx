import { useEffect, useRef, useState } from 'react';
import { uploadCmsImage } from '../services/mediaUpload';
export function CmsImageUpload({
  onUploaded,
  label = 'Upload image',
  onBusy,
  upload = uploadCmsImage,
}: {
  onUploaded: (url: string) => void;
  label?: string;
  onBusy?: (busy: boolean) => void;
  upload?: (file: File, signal?: AbortSignal) => Promise<string>;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const active = useRef<AbortController | null>(null);
  const callbacks = useRef({ onUploaded, onBusy });
  callbacks.current = { onUploaded, onBusy };
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
      callbacks.current.onBusy?.(false);
    },
    []
  );
  function cancel() {
    const controller = active.current;
    active.current = null;
    controller?.abort();
    setBusy(false);
    callbacks.current.onBusy?.(false);
    setNotice(
      'Upload cancelled. No image was applied. A file that already finished may remain in Storage.'
    );
  }
  return (
    <div className="space-y-2 text-sm">
      <label className="block">
        {label} (JPEG/PNG/WebP, max 5 MiB)
        <input
          className="experience-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (!file) return;
            const controller = new AbortController();
            active.current = controller;
            setBusy(true);
            callbacks.current.onBusy?.(true);
            setNotice('');
            try {
              const url = await upload(file, controller.signal);
              if (active.current !== controller || controller.signal.aborted)
                return;
              callbacks.current.onUploaded(url);
              setNotice(
                'Image uploaded. Save the article/exercise/settings to publish this selection. Uploaded files are public; do not upload private photos.'
              );
            } catch (error) {
              if (active.current === controller)
                setNotice(
                  error instanceof Error
                    ? error.message
                    : 'Upload failed. Check Firebase Storage activation and admin access.'
                );
            } finally {
              if (active.current === controller) {
                active.current = null;
                setBusy(false);
                callbacks.current.onBusy?.(false);
              }
            }
          }}
        />
      </label>
      {busy && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="status">Uploading…</p>
          <button
            type="button"
            className="experience-button secondary"
            onClick={cancel}
          >
            Cancel upload
          </button>
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
