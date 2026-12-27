import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EXERCISES } from '../src/data/exerciseCatalog.ts';
import { DICTIONARIES, I18nContext } from '../src/i18n/index.ts';
import {
  defaultExerciseSeo,
  resolveExerciseSeo,
  validateExerciseSeo,
} from '../src/utils/exerciseSeo.ts';
import {
  validateExerciseMedia,
  readExerciseMedia,
  sameExerciseMedia,
  EMPTY_EXERCISE_MEDIA,
} from '../src/utils/exerciseMedia.ts';
import { ExerciseSeoEditor } from '../src/components/ExerciseSeoEditor.tsx';
import { ExerciseMediaEditor } from '../src/components/ExerciseMediaEditor.tsx';
import { ArticleSeoFields } from '../src/components/ArticleSeoFields.tsx';
import { CmsImageUpload } from '../src/components/CmsImageUpload.tsx';

test('all 30 exercises have nonempty editable SEO defaults in EN/SV/FR/DE', () => {
  for (const locale of ['en', 'sv', 'fr', 'de'] as const) {
    const t = DICTIONARIES[locale];
    for (const exercise of EXERCISES) {
      const copy = t.library.exercises[exercise.id];
      const seo = defaultExerciseSeo(
        copy,
        t.library.categories[exercise.category]
      );
      assert.ok(seo.title.includes(copy.name));
      assert.ok(seo.description);
      assert.ok(seo.tags);
      assert.ok(seo.text);
      assert.deepEqual(validateExerciseSeo({ [locale]: seo }), {
        [locale]: seo,
      });
      assert.deepEqual(
        resolveExerciseSeo(copy, t.library.categories[exercise.category], {
          title: '',
          description: '',
          tags: '',
          text: '',
        }),
        seo
      );
      const html = renderToStaticMarkup(
        createElement(I18nContext.Provider, {
          value: {
            locale,
            t,
            setLocale: () => {},
            formatDate: (d) => d,
            formatNumber: (n) => String(n),
          },
          children: createElement(ExerciseSeoEditor, {
            exerciseId: exercise.id,
            draft: EMPTY_EXERCISE_MEDIA,
            onChange: () => {},
          }),
        })
      );
      assert.match(html, /SEO title/);
      assert.match(html, /Meta description/);
      assert.match(html, /SEO tags/);
      assert.match(html, /Exercise descriptive text/);
    }
  }
});
test('localized exercise SEO persists with media and unsafe schemas/lengths are rejected', () => {
  const seo = {
    en: {
      title: 'Push-up form',
      description: 'A controlled movement',
      tags: 'push-up, bodyweight',
      text: 'Use the existing reviewed guidance.',
    },
  };
  const draft = { ...EMPTY_EXERCISE_MEDIA, seo };
  assert.deepEqual(validateExerciseMedia('pushup_standard', draft), draft);
  assert.deepEqual(
    readExerciseMedia('pushup_standard', { ...draft, revision: 1 }),
    { ...draft, revision: 1 }
  );
  assert.equal(sameExerciseMedia(draft, EMPTY_EXERCISE_MEDIA), false);
  for (const invalid of [
    null,
    [],
    { es: seo.en },
    { en: { ...seo.en, title: 'x'.repeat(301) } },
    { en: { ...seo.en, text: 'x'.repeat(4001) } },
    { en: { ...seo.en, tags: 1 } },
  ])
    assert.throws(() => validateExerciseSeo(invalid));
});
test('exercise, article and blog editors expose uploads, without claiming that uploads already succeeded', () => {
  const exercise = renderToStaticMarkup(
    createElement(ExerciseMediaEditor, {
      exerciseId: 'pushup_standard',
      name: 'Push-ups',
      locale: 'en',
      canSave: false,
      onSave: async () => {
        throw new Error('Must not save');
      },
      onDirtyChange: () => {},
    })
  );
  assert.match(exercise, /type="file"/);
  assert.match(exercise, /Upload exercise image/);
  assert.match(exercise, /Start image only/);
  assert.match(exercise, /End image only/);
  assert.doesNotMatch(exercise, /This form does not upload files/);
  const cover = renderToStaticMarkup(
    createElement(CmsImageUpload, {
      onUploaded: () => {},
      label: 'Upload article cover',
    })
  );
  assert.match(cover, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.doesNotMatch(cover, /Image uploaded/);
  const article = renderToStaticMarkup(
    createElement(ArticleSeoFields, { value: {}, onChange: () => {} })
  );
  assert.match(article, /Image alt text/);
  assert.match(article, /SEO title/);
});
