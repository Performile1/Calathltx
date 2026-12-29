// Local Storage emulator only; never run against the configured live bucket.
import { before, after, beforeEach, test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import { ref, uploadBytes, deleteObject, getBytes } from 'firebase/storage';
if (!process.env.FIREBASE_STORAGE_EMULATOR_HOST)
  throw new Error('Start the Storage emulator before running this suite');
let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-calathltx-cms-storage',
    storage: {
      rules: readFileSync(new URL('../storage.rules', import.meta.url), 'utf8'),
    },
  });
});
after(async () => env?.cleanup());
beforeEach(async () => env.clearStorage());
const bytes = new Uint8Array([137, 80, 78, 71]);
const admin = () =>
  env
    .authenticatedContext('editor', {
      email_verified: true,
      email: 'wigrund81@gmail.com',
      firebase: { sign_in_provider: 'google.com' },
    })
    .storage();
test('only the verified Google owner can create images under their own UID', async () => {
  for (const ctx of [
    env.unauthenticatedContext(),
    env.authenticatedContext('editor', { email_verified: true }),
    env.authenticatedContext('editor', { email_verified: false, admin: true }),
    env.authenticatedContext('editor', {
      email_verified: true,
      admin: true,
      email: 'other@example.invalid',
      firebase: { sign_in_provider: 'google.com' },
    }),
    env.authenticatedContext('editor', {
      email_verified: true,
      email: 'wigrund81@gmail.com',
      firebase: { sign_in_provider: 'password' },
    }),
  ])
    await assertFails(
      uploadBytes(ref(ctx.storage(), 'cms-images/editor/test.png'), bytes, {
        contentType: 'image/png',
      })
    );
  await assertSucceeds(
    uploadBytes(ref(admin(), 'cms-images/editor/test.png'), bytes, {
      contentType: 'image/png',
    })
  );
  await assertFails(
    uploadBytes(ref(admin(), 'cms-images/other/test.png'), bytes, {
      contentType: 'image/png',
    })
  );
});
test('upload allowlist and size are enforced; overwrite/delete are denied and public assets can be read', async () => {
  for (const [name, type, data] of [
    ['test.svg', 'image/svg+xml', bytes],
    ['test.png', 'text/html', bytes],
    ['test.png', 'image/png', new Uint8Array(5 * 1024 * 1024 + 1)],
  ])
    await assertFails(
      uploadBytes(ref(admin(), `cms-images/editor/${name}`), data, {
        contentType: type,
      })
    );
  const image = ref(admin(), 'cms-images/editor/ok.png');
  await assertSucceeds(uploadBytes(image, bytes, { contentType: 'image/png' }));
  await assertFails(uploadBytes(image, bytes, { contentType: 'image/png' }));
  await assertFails(deleteObject(image));
  await assertSucceeds(
    getBytes(
      ref(env.unauthenticatedContext().storage(), 'cms-images/editor/ok.png')
    )
  );
  await assertFails(
    uploadBytes(ref(admin(), 'private-photos/other.png'), bytes, {
      contentType: 'image/png',
    })
  );
});

test('private progress images require the verified owner UID or exact verified Google admin, not public tokens',async()=>{
 const path='private-progress/alice/photo.jpg';
 const own=env.authenticatedContext('alice',{email_verified:true}).storage(),other=env.authenticatedContext('bob',{email_verified:true}).storage();
 await assertSucceeds(uploadBytes(ref(own,path),bytes,{contentType:'image/jpeg'}));
 await assertSucceeds(getBytes(ref(own,path)));await assertSucceeds(getBytes(ref(admin(),path)));
 await assertFails(getBytes(ref(other,path)));await assertFails(getBytes(ref(env.unauthenticatedContext().storage(),path)));
 await assertFails(uploadBytes(ref(other,'private-progress/alice/another.jpg'),bytes,{contentType:'image/jpeg'}));
 await assertFails(uploadBytes(ref(env.authenticatedContext('alice',{email_verified:false}).storage(),'private-progress/alice/unverified.jpg'),bytes,{contentType:'image/jpeg'}));
});
