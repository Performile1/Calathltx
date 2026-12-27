import { useState } from 'react';
import { uploadCmsImage } from '../services/mediaUpload';
export function CmsImageUpload({
  onUploaded,
  label = 'Upload image',
  onBusy,
}: {
  onUploaded: (url: string) => void;
  label?: string;
  onBusy?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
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
            setBusy(true);
            onBusy?.(true);
            setNotice('');
            try {
              const url = await uploadCmsImage(file);
              onUploaded(url);
              setNotice(
                'Image uploaded. Save the article/exercise to publish this selection. Uploaded files are public; do not upload private photos.'
              );
            } catch (e) {
              setNotice(
                e instanceof Error
                  ? e.message
                  : 'Upload failed. Check Firebase Storage activation and admin access.'
              );
            } finally {
              setBusy(false);
              onBusy?.(false);
            }
          }}
        />
      </label>
      {busy && <p role="status">Uploading…</p>}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
