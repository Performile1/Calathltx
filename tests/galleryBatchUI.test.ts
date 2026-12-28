import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement } from 'react';
import { GalleryBatchUploader } from '../src/components/GalleryBatchUploader.tsx';
import { imageUploadFeedback } from '../src/utils/uploadFeedback.ts';
import type { GalleryImage } from '../src/utils/imageGallery.ts';

async function harness(
  upload: (file: File, signal: AbortSignal) => Promise<GalleryImage>,
  signedIn = true
) {
  const window = new Window({ url: 'https://example.com' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLInputElement',
    'Event',
    'MouseEvent',
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'window'
          ? window
          : (window as unknown as Record<string, unknown>)[key],
    });
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  const originalCreate = URL.createObjectURL,
    originalRevoke = URL.revokeObjectURL;
  let count = 0;
  const revoked: string[] = [];
  URL.createObjectURL = () => `blob:queue-${++count}`;
  URL.revokeObjectURL = (url) => {
    revoked.push(url);
  };
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let dirty = false;
  const saved: GalleryImage[] = [];
  await act(async () => {
    root.render(
      createElement(GalleryBatchUploader, {
        signedIn,
        upload,
        onSaved: (image) => saved.push(image),
        onBusy: (busy) => {
          dirty = busy;
        },
      })
    );
  });
  const file = (name: string, type = 'image/png', size = 3) =>
    new window.File([new Uint8Array(size)], name, { type }) as unknown as File;
  const choose = async (files: File[]) =>
    act(async () => {
      const input = host.querySelector('input[type=file]')!;
      Object.defineProperty(input, 'files', {
        configurable: true,
        value: files,
      });
      input.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
  const button = (text: string) =>
    [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text
    )!;
  const click = async (text: string) => act(async () => button(text).click());
  const close = async () => {
    await act(async () => root.unmount());
    await window.happyDOM.close();
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  };
  return {
    window,
    host,
    root,
    file,
    choose,
    button,
    click,
    close,
    saved,
    revoked,
    getDirty: () => dirty,
  };
}

test('multi-image picker queues thumbnails before explicit upload, isolates bad files and never retries successful uploads', async () => {
  const calls: string[] = [];
  let fail = true;
  const h = await harness(async (file) => {
    calls.push(file.name);
    if (file.name === 'second.png' && fail)
      throw new Error('Network failed; refresh first');
    return {
      id: file.name,
      name: file.name,
      url: `https://example.com/${file.name}`,
    };
  });
  try {
    await h.choose([
      h.file('first.png'),
      h.file('second.png'),
      h.file('bad.svg', 'image/svg+xml'),
    ]);
    assert.equal(calls.length, 0);
    assert.equal(h.host.querySelectorAll('li').length, 2);
    assert.equal(h.getDirty(), true);
    assert.match(h.host.textContent!, /bad.svg/);
    assert.equal(h.host.querySelector('input')!.getAttribute('multiple'), '');
    await h.click('Upload queued images (2)');
    assert.deepEqual(calls, ['first.png', 'second.png']);
    assert.equal(h.saved.length, 1);
    assert.match(h.host.textContent!, /Upload failed/);
    assert.equal(h.getDirty(), true);
    fail = false;
    await h.click('Retry failed images (1)');
    assert.deepEqual(calls, ['first.png', 'second.png', 'second.png']);
    assert.equal(h.saved.length, 2);
    assert.equal(h.getDirty(), false);
    await h.click('Clear queue');
    assert.equal(h.host.querySelectorAll('li').length, 0);
    assert.equal(h.revoked.length, 2);
  } finally {
    await h.close();
  }
});

test('Storage denial pauses remaining files and offers actionable activation, not false selection success', async () => {
  const calls: string[] = [];
  let denied = true;
  const h = await harness(async (file) => {
    calls.push(file.name);
    if (denied)
      throw Object.assign(new Error('raw private object path'), {
        code: 'storage/unauthorized',
      });
    return {
      id: file.name,
      name: file.name,
      url: `https://example.com/${file.name}`,
    };
  });
  try {
    await h.choose([h.file('one.png'), h.file('two.png')]);
    await h.click('Upload queued images (2)');
    assert.deepEqual(calls, ['one.png']);
    assert.match(h.host.textContent!, /Remaining uploads paused/);
    assert.match(
      h.host.textContent!,
      /firebase deploy --project calathltx --only storage/
    );
    assert.doesNotMatch(
      h.host.textContent!,
      /raw private object path|Select a saved image/
    );
    denied = false;
    await h.click('Retry image');
    assert.equal(h.saved.length, 1);
    await h.click('Upload queued images (1)');
    assert.equal(h.saved.length, 2);
  } finally {
    await h.close();
  }
});

test('stop keeps unstarted files queued and ignores a late completed result; remove/clear releases object URLs', async () => {
  let finish!: (image: GalleryImage) => void;
  let signal: AbortSignal | undefined;
  const calls: string[] = [];
  const h = await harness(async (file, s) => {
    calls.push(file.name);
    signal = s;
    return new Promise<GalleryImage>((resolve) => {
      finish = resolve;
    });
  });
  try {
    await h.choose([h.file('one.png'), h.file('two.png')]);
    await h.click('Upload queued images (2)');
    await h.click('Stop uploads');
    assert.equal(signal?.aborted, true);
    await act(async () =>
      finish({
        id: 'late',
        name: 'one.png',
        url: 'https://example.com/one.png',
      })
    );
    assert.equal(h.saved.length, 0);
    assert.deepEqual(calls, ['one.png']);
    assert.match(h.host.textContent!, /Cancelled/);
    assert.match(h.host.textContent!, /Ready to upload/);
    await h.click('Clear queue');
    assert.equal(h.getDirty(), false);
    assert.equal(h.revoked.length, 2);
  } finally {
    await h.close();
  }
});

test('drop input enforces 10 image bound and allows keyboard-accessible preparation without real sign-in', async () => {
  const h = await harness(async () => {
    throw new Error('Must not upload');
  }, false);
  try {
    await h.choose(
      Array.from({ length: 11 }, (_, i) => h.file(`image${i}.png`))
    );
    assert.equal(h.host.querySelectorAll('li').length, 0);
    assert.match(h.host.textContent!, /at most 10/);
    await act(async () => {
      const event = new h.window.Event('drop', {
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, 'dataTransfer', {
        value: { files: [h.file('drop.png')] },
      });
      h.host.querySelector('section')!.dispatchEvent(event);
    });
    assert.equal(h.host.querySelectorAll('li').length, 1);
    assert.equal(h.button('Choose images').disabled, false);
    assert.equal(h.button('Upload queued images (1)').disabled, true);
    assert.match(h.host.textContent!, /Local owner preview cannot upload/);
    await h.click('Remove from queue');
    assert.equal(h.getDirty(), false);
  } finally {
    await h.close();
  }
});

test('upload permission feedback distinguishes auth, Storage denial and uncertain failures without reflecting denial internals', () => {
  assert.equal(
    imageUploadFeedback({ code: 'cms/upload-admin-required' }).blocked,
    true
  );
  assert.equal(
    imageUploadFeedback({ code: 'storage/unauthenticated' }).blocked,
    true
  );
  const denied = imageUploadFeedback(
    Object.assign(new Error('sensitive path'), { code: 'storage/unauthorized' })
  );
  assert.equal(denied.blocked, true);
  assert.doesNotMatch(denied.message, /sensitive path/);
  assert.equal(
    imageUploadFeedback(
      new Error('Gallery registration unconfirmed; refresh first')
    ).blocked,
    false
  );
});
