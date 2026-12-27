import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth } from '../firebase';
export function validateImageFile(file: Pick<File, 'type' | 'size'>) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error(
      'Choose a JPEG, PNG or WebP image. SVG uploads are not accepted.'
    );
  if (file.size <= 0 || file.size > 5 * 1024 * 1024)
    throw new Error('Image must be between 1 byte and 5 MiB.');
}
export async function uploadCmsImage(file: File): Promise<string> {
  validateImageFile(file);
  const user = auth.currentUser;
  if (!user?.emailVerified)
    throw new Error(
      'Sign in with a verified Firebase administrator account before uploading.'
    );
  const extension = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }[file.type];
  const target = ref(
    getStorage(auth.app),
    `cms-images/${user.uid}/${crypto.randomUUID()}.${extension}`
  );
  await uploadBytes(target, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=31536000,immutable',
  });
  return getDownloadURL(target);
}
