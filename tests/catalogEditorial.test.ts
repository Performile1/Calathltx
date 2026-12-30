import { DemoExperience } from '../src/components/DemoExperience.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EXERCISES } from '../src/data/exerciseCatalog.ts';
import { DEFAULT_PROFILE } from '../src/services/localStore.ts';
import {
  applyCatalogPolicy,
  validateEditorial,
} from '../src/utils/catalogPolicy.ts';
import { generateWeeklySchedule } from '../src/utils/scheduleGenerator.ts';
import {
  EMPTY_EXERCISE_MEDIA,
  validateExerciseMedia,
  sameExerciseMedia,
} from '../src/utils/exerciseMedia.ts';
import { ExerciseIllustration } from '../src/components/ExerciseIllustration.tsx';
import { WorkoutTimer } from '../src/components/WorkoutTimer.tsx';
import { parseDemoMode } from '../src/utils/demoMode.ts';
import { validateImageFile } from '../src/services/mediaUpload.ts';
import {
  articleMetadata,
  articleTags,
  validateArticleSeo,
} from '../src/utils/articleSeo.ts';
import type { BlogPost } from '../src/types/calcomp.ts';

test('removed exercises disappear from catalog and all future schedule phases, with reversible restoration', () => {
  const records = {
    pushup_standard: { archived: true },
    thoracic_rotation: { archived: true },
    cat_cow: { archived: true },
  };
  const catalog = applyCatalogPolicy(EXERCISES, records);
  assert.equal(catalog.length, 27);
  for (const day of generateWeeklySchedule(DEFAULT_PROFILE, catalog))
    for (const exercise of [...day.warmup, ...day.main, ...day.cooldown])
      assert.equal(
        records[exercise.exerciseId as keyof typeof records]?.archived,
        undefined
      );
  assert.equal(
    applyCatalogPolicy(EXERCISES, { pushup_standard: { archived: false } })
      .length,
    30
  );
});
test('avoid and unreviewed tags exclude movements; OK cannot remove built-in contraindications', () => {
  const catalog = applyCatalogPolicy(EXERCISES, {
    glute_bridge: { injurySuitability: { injury_knee: 'avoid' } },
    bird_dog: { injurySuitability: { injury_knee: 'unreviewed' } },
    pushup_standard: { injurySuitability: { injury_wrist: 'ok' } },
  });
  assert.ok(
    catalog
      .find((e) => e.id === 'pushup_standard')!
      .contraindications.includes('injury_wrist')
  );
  for (const day of generateWeeklySchedule(
    { ...DEFAULT_PROFILE, injuries: ['injury_knee', 'injury_wrist'] },
    catalog
  ))
    for (const exercise of [...day.warmup, ...day.main, ...day.cooldown]) {
      const meta = catalog.find((e) => e.id === exercise.exerciseId)!;
      assert.ok(
        !meta.contraindications.includes('injury_knee') &&
          !meta.contraindications.includes('injury_wrist')
      );
    }
});
test('no suitable active exercises produces a non-running recovery state, never an unsafe fallback', () => {
  const catalog = applyCatalogPolicy(
    EXERCISES,
    Object.fromEntries(EXERCISES.map((e) => [e.id, { archived: true }]))
  );
  const schedule = generateWeeklySchedule(DEFAULT_PROFILE, catalog);
  for (const day of schedule) {
    assert.equal(day.main.length, 0);
    assert.equal(day.isRestDay, true);
  }
  assert.match(
    renderToStaticMarkup(
      createElement(WorkoutTimer, {
        activeDay: schedule[0],
        progressionPhase: 'week_1_2',
        bodyWeightKg: 76,
        onLogWorkout: () => {},
      })
    ),
    /No suitable active exercises/
  );
});
test('editorial fields validate and translated captions follow visitor locale, not baked-in image text', () => {
  for (const input of [
    { archived: 'yes' },
    { injurySuitability: { injury_knee: 'sure' } },
    { injurySuitability: { unknown: 'ok' } },
    { captions: { es: { start: '', end: '', alt: '' } } },
    { captions: { sv: { start: 'x'.repeat(301), end: '', alt: '' } } },
  ])
    assert.throws(() => validateEditorial(input as never));
  const draft = {
    ...EMPTY_EXERCISE_MEDIA,
    archived: true,
    captions: {
      sv: { start: 'Lyftstart', end: 'Lyftslut', alt: 'Bildbeskrivning' },
    },
  };
  assert.deepEqual(validateExerciseMedia('glute_bridge', draft), draft);
  assert.equal(sameExerciseMedia(draft, { ...draft, archived: false }), false);
  const sv = renderToStaticMarkup(
    createElement(ExerciseIllustration, {
      exerciseId: 'glute_bridge',
      alt: 'Bridge',
      locale: 'sv',
      media: draft,
    })
  );
  assert.match(sv, /Lyftstart/);
  assert.match(sv, /Lyftslut/);
  assert.match(sv, /Bildbeskrivning/);
  const en = renderToStaticMarkup(
    createElement(ExerciseIllustration, {
      exerciseId: 'glute_bridge',
      alt: 'Bridge',
      locale: 'en',
      media: draft,
    })
  );
  assert.doesNotMatch(en, /Lyftstart/);
  assert.match(en, /Start position/);
});
test('guest/basic/pro demos are explicit view modes, not accounts or admin access', () => {
  for (const mode of ['guest', 'basic', 'pro'])
    assert.equal(parseDemoMode(`?demo=${mode}`), mode);
  assert.equal(parseDemoMode('?demo=admin'), null);
  assert.equal(parseDemoMode(''), null);

  assert.equal(EXERCISES.filter((e) => !e.isPro).length, 17);
});
test('image uploads validate file type and size before any network request', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp'])
    assert.doesNotThrow(() => validateImageFile({ type, size: 1000 }));
  for (const file of [
    { type: 'image/svg+xml', size: 500 },
    { type: 'image/png', size: 0 },
    { type: 'image/png', size: 6 * 1024 * 1024 },
  ])
    assert.throws(() => validateImageFile(file));
});
test('article SEO validates fields, derives fallbacks and normalizes tags without raw HTML', () => {
  const post = {
    title: 'Sleep',
    slug: 'sleep-routine',
    excerpt: 'Rest well',
    imageUrl: '/cover.jpg',
    tags: 'sleep, recovery, sleep',
  } as BlogPost;
  const meta = articleMetadata(post, 'https://example.com');
  assert.equal(meta.title, 'Sleep');
  assert.equal(meta.description, 'Rest well');
  assert.equal(meta.canonical, 'https://example.com/?article=sleep-routine');
  assert.equal(meta.image, 'https://example.com/cover.jpg');
  assert.deepEqual(articleTags(post.tags), ['sleep', 'recovery']);
  assert.doesNotThrow(() => validateArticleSeo(post));
  for (const invalid of [
    { seoTitle: 'x'.repeat(301) },
    { canonicalUrl: 'javascript:alert(1)' },
    { socialImageUrl: 'http://example.com/a.png' },
    { slug: 'Bad Slug' },
  ])
    assert.throws(() => validateArticleSeo(invalid));
});

test('demo views show four guest cards, 17 unlocked Basic cards and 30 unlocked Pro cards', () => {
  for (const mode of ['guest', 'basic', 'pro'] as const) {
    const html = renderToStaticMarkup(
      createElement(CommunityProvider, {
        readOnly: true,
        children: createElement(DemoExperience, { mode }),
      })
    );
    assert.equal(
      (html.match(/<article /g) ?? []).length,
      mode === 'guest' ? 4 : 30
    );
    // Technique buttons appear in addition to clickable thumbnails on unlocked cards.
    assert.equal(
      (html.match(/aria-expanded="false"/g) ?? []).length,
      mode === 'guest' ? 4 : mode === 'basic' ? 17 : 30
    );
    assert.match(html, /No Firebase writes/);
    assert.doesNotMatch(html, /Admin CMS|Upload image/);
  }
});

test('timer positions use a responsive wide stage, retaining labels and guidance', () => {
  const html = renderToStaticMarkup(
    createElement(
      CommunityProvider,
      null,
      createElement(WorkoutTimer, {
        activeDay: generateWeeklySchedule(DEFAULT_PROFILE, EXERCISES)[0],
        progressionPhase: 'week_1_2',
        bodyWeightKg: 76,
        onLogWorkout: () => {},
      })
    )
  );
  assert.match(html, /w-full max-w-\[560px\]/);
  assert.doesNotMatch(html, /max-w-\[300px\]/);
  assert.match(html, /p-4 sm:p-8 lg:col-span-7/);
  assert.match(html, /Start position/);
  assert.match(html, /End position/);
  assert.match(html, /Step-by-step form/);
  assert.match(html, /not coach-reviewed/);
});
