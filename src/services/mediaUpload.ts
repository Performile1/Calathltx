import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage';
import { auth, hasVerifiedAdminAccess } from '../firebase';
import { withDeadline } from '../utils/asyncRecovery';
export function validateImageFile(file: Pick<File, 'type' | 'size'>) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error(
      'Choose a JPEG, PNG or WebP image. SVG uploads are not accepted.'
    );
  if (file.size <= 0 || file.size > 5 * 1024 * 1024)
    throw new Error('Image must be between 1 byte and 5 MiB.');
}
export async function uploadCmsImage(
  file: File,
  signal?: AbortSignal
): Promise<string> {
  validateImageFile(file);
  const user = auth.currentUser;
  if (!user?.emailVerified)
    throw new Error(
      'Sign in with a verified Firebase administrator account before uploading.'
    );
  const allowed = await withDeadline(
    hasVerifiedAdminAccess(user),
    15000,
    'Upload authorization check timed out. Reconnect and retry.'
  );
  if (!allowed)
    throw Object.assign(
      new Error('Only the verified Google site owner can upload CMS images.'),
      { code: 'cms/upload-admin-required' }
    );
  if (signal?.aborted)
    throw new Error('Upload cancelled. No image was applied to the draft.');
  const extension = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }[file.type];
  const target = ref(
    getStorage(auth.app),
    `cms-images/${user.uid}/${crypto.randomUUID()}.${extension}`
  );
  const task = uploadBytesResumable(target, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=31536000,immutable',
  });
  const cancel = () => task.cancel();
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    await withDeadline(
      Promise.resolve(task),
      60_000,
      'Upload timed out. Check Firebase Storage rules/connectivity and retry.'
    );
    if (signal?.aborted)
      throw new Error('Upload cancelled. No image was applied to the draft.');
    return await withDeadline(
      getDownloadURL(target),
      15_000,
      'Image URL lookup timed out. The file may exist in Storage but was not applied to the draft.'
    );
  } catch (error) {
    task.cancel();
    throw error;
  } finally {
    signal?.removeEventListener('abort', cancel);
  }
}
