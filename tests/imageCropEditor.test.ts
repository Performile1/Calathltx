import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { act, createElement, useState } from 'react';
import { ImageCropEditor } from '../src/components/ImageCropEditor.tsx';
import { CroppedImage } from '../src/components/CroppedImage.tsx';
import { FULL_IMAGE, type ImageCrop } from '../src/utils/imageCrop.ts';

test('crop presets and numeric controls update the displayed source viewport without stretching it', async () => {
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
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let latest: ImageCrop = FULL_IMAGE;
  function Demo() {
    const [crop, setCrop] = useState(FULL_IMAGE);
    latest = crop;
    return createElement(
      'div',
      null,
      createElement(ImageCropEditor, {
        src: '/source.jpg',
        crop,
        onChange: setCrop,
        label: 'Start',
        swedish: true,
      }),
      createElement(
        'div',
        { id: 'output' },
        createElement(CroppedImage, { src: '/source.jpg', crop })
      )
    );
  }
  const click = async (text: string) =>
    act(async () => {
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent === text)!
        .click();
    });
  try {
    await act(async () => {
      root.render(createElement(Demo));
    });
    await click('Vänster halva');
    assert.deepEqual(latest, { x: 0, y: 0, width: 50, height: 100 });
    await click('Höger halva');
    assert.deepEqual(latest, { x: 50, y: 0, width: 50, height: 100 });
    const image = host.querySelector('#output img')!;
    Object.defineProperties(image, {
      naturalWidth: { value: 1600 },
      naturalHeight: { value: 1000 },
    });
    await act(async () => {
      image.dispatchEvent(new window.Event('load'));
    });
    assert.equal(
      host.querySelector('#output svg')?.getAttribute('viewBox'),
      '800 0 800 1000'
    );
    assert.equal(
      host.querySelector('#output svg')?.getAttribute('preserveAspectRatio'),
      'xMidYMid meet'
    );
    await act(async () => {
      const width = host.querySelectorAll('input[type=number]')[2];
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!;
      setter.call(width, '30');
      width.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    assert.equal(latest.width, 30);
    assert.equal(
      host.querySelector('#output svg')?.getAttribute('viewBox'),
      '800 0 480 1000'
    );
    const clip = host.querySelector('#output clipPath rect');
    assert.equal(clip?.getAttribute('x'), '800');
    assert.equal(clip?.getAttribute('width'), '480');
    assert.ok(host.querySelector('#output image')?.getAttribute('clip-path'));
    await click('Hela bilden');
    assert.deepEqual(latest, FULL_IMAGE);
  } finally {
    await act(async () => {
      root.unmount();
    });
    await window.happyDOM.close();
  }
});
