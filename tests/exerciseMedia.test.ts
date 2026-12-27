import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import {
  EXERCISE_MEDIA_IDS,
  EMPTY_EXERCISE_MEDIA,
  isMediaUrl,
  readExerciseMedia,
  validateExerciseMedia,
  youtubeVideoId,
} from '../src/utils/exerciseMedia.ts';
import { ExerciseIllustration } from '../src/components/ExerciseIllustration.tsx';
import { ExerciseMediaEditor } from '../src/components/ExerciseMediaEditor.tsx';

const image = 'https://example.com/start.png';
test('all catalog exercises have CMS identities and matching rules', () => {
  const catalog = readFileSync(
    new URL('../src/data/exerciseCatalog.ts', import.meta.url),
    'utf8'
  );
  const ids = [...catalog.matchAll(/^    id: '([^']+)'/gm)].map(
    (match) => match[1]
  );
  assert.equal(ids.length, 30);
  assert.deepEqual([...EXERCISE_MEDIA_IDS].sort(), ids.sort());
  const rules = readFileSync(
    new URL('../firestore.rules', import.meta.url),
    'utf8'
  );
  const ruleIds = rules
    .match(/function knownExercise\(id\) \{\s*return id in \[([^\]]+)\]/)![1]
    .match(/'[^']+'/g)!
    .map((s) => s.slice(1, -1));
  assert.deepEqual(ruleIds.sort(), ids.sort());
  for (const id of ids)
    assert.deepEqual(
      validateExerciseMedia(id, EMPTY_EXERCISE_MEDIA),
      EMPTY_EXERCISE_MEDIA
    );
});
test('media URLs reject unsafe protocols, credentials, invalid fields and unknown IDs', () => {
  for (const url of [
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    '//example.com/a.png',
    '/\\example.com/a.png',
    'http://example.com/a.png',
    'https://example.com/a b.png',
    'https://example.com/\nimage.png',
  ]) {
    assert.equal(isMediaUrl(url, true), false, url);
  }
  assert.equal(isMediaUrl(image, true), true);
  assert.equal(isMediaUrl('/exercise-reference/bird_dog.png', true), true);
  assert.equal(isMediaUrl('/exercise-reference/bird_dog.png', false), false);
  assert.throws(() => validateExerciseMedia('unknown', EMPTY_EXERCISE_MEDIA));
  assert.throws(() =>
    validateExerciseMedia('bird_dog', {
      ...EMPTY_EXERCISE_MEDIA,
      startImageUrl: 3 as unknown as string,
    })
  );
  assert.throws(() =>
    validateExerciseMedia('bird_dog', {
      ...EMPTY_EXERCISE_MEDIA,
      videoUrl: 'x'.repeat(2001),
    })
  );
  assert.equal(
    validateExerciseMedia('bird_dog', {
      ...EMPTY_EXERCISE_MEDIA,
      startImageUrl: ` ${image} `,
    }).startImageUrl,
    image
  );
  const withCredentials = new URL(image);
  withCredentials.username = 'test';
  assert.equal(isMediaUrl(withCredentials.href, true), false);
});
test('invalid saved documents cannot supply public images or videos', () => {
  assert.equal(
    readExerciseMedia('bird_dog', { ...EMPTY_EXERCISE_MEDIA, revision: 0 }),
    null
  );
  assert.equal(
    readExerciseMedia('bird_dog', { ...EMPTY_EXERCISE_MEDIA, revision: 1.5 }),
    null
  );
  assert.equal(
    readExerciseMedia('bird_dog', {
      ...EMPTY_EXERCISE_MEDIA,
      revision: 1,
      videoUrl: 'javascript:alert(1)',
    }),
    null
  );
  assert.deepEqual(
    readExerciseMedia('bird_dog', { ...EMPTY_EXERCISE_MEDIA, revision: 1 }),
    { ...EMPTY_EXERCISE_MEDIA, revision: 1 }
  );
});
test('custom endpoint images replace only their panel and blank fields preserve built-ins', () => {
  const html = renderToStaticMarkup(
    createElement(ExerciseIllustration, {
      exerciseId: 'pushup_incline',
      alt: 'Incline push-up',
      locale: 'sv',
      media: { ...EMPTY_EXERCISE_MEDIA, startImageUrl: image },
    })
  );
  assert.match(html, /src="https:\/\/example.com\/start.png"/);
  assert.equal((html.match(/viewBox="0 0 320 220"/g) ?? []).length, 1);
  assert.match(html, /Startposition/);
  assert.match(html, /Slutposition/);
  const unsafe = renderToStaticMarkup(
    createElement(ExerciseIllustration, {
      exerciseId: 'pushup_incline',
      alt: 'Incline push-up',
      locale: 'en',
      media: { ...EMPTY_EXERCISE_MEDIA, startImageUrl: 'javascript:alert(1)' },
    })
  );
  assert.doesNotMatch(unsafe, /javascript:/);
  assert.equal((unsafe.match(/viewBox="0 0 320 220"/g) ?? []).length, 2);
});
test('every exercise opens an editor with start/end/video fields and disabled guest writes', () => {
  for (const id of EXERCISE_MEDIA_IDS) {
    const html = renderToStaticMarkup(
      createElement(ExerciseMediaEditor, {
        exerciseId: id,
        name: id,
        locale: 'sv',
        canSave: false,
        onSave: async () => {
          throw new Error('Must not save');
        },
        onDirtyChange: () => {},
      })
    );
    assert.match(html, /Bild-URL – startposition/);
    assert.match(html, /Bild-URL – slutposition/);
    assert.match(html, /Videolänk/);
    assert.match(html, /disabled="" type="submit"/);
  }
});
test('YouTube previews only embed IDs from known YouTube hosts', () => {
  for (const url of [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ',
    'https://youtube.com/shorts/dQw4w9WgXcQ',
  ])
    assert.equal(youtubeVideoId(url), 'dQw4w9WgXcQ');
  assert.equal(
    youtubeVideoId('https://youtube.com.example.com/watch?v=dQw4w9WgXcQ'),
    null
  );
  assert.equal(youtubeVideoId('https://youtube.com/watch?v=bad'), null);
});
