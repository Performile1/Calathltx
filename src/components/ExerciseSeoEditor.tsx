import { useState } from 'react';
import { DICTIONARIES, useI18n } from '../i18n';
import { getExerciseMetaById } from '../data/exerciseCatalog';
import { resolveExerciseSeo } from '../utils/exerciseSeo';
import type { ExerciseMedia } from '../utils/exerciseMedia';
import type { Locale } from '../types/calcomp';
export function ExerciseSeoEditor({
  exerciseId,
  draft,
  onChange,
}: {
  exerciseId: string;
  draft: ExerciseMedia;
  onChange: (draft: ExerciseMedia) => void;
}) {
  const { locale } = useI18n();
  const [language, setLanguage] = useState<Locale>(locale);
  const dictionary = DICTIONARIES[language];
  const exercise = getExerciseMetaById(exerciseId)!;
  const value = resolveExerciseSeo(
    dictionary.library.exercises[exerciseId],
    dictionary.library.categories[exercise.category],
    draft.seo?.[language]
  );
  return (
    <fieldset className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-3">
      <legend className="font-semibold">Exercise SEO & descriptive text</legend>
      <p className="text-xs">
        Every exercise has language-specific defaults from its existing
        instructions. Edit any of the four languages and save the exercise to
        publish overrides. These fields appear as text/tags in the expanded
        exercise and update browser metadata. Search/social-crawler previews are
        not guaranteed in this client-rendered app.
      </p>
      <label className="block text-sm">
        SEO language
        <select
          className="experience-input"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Locale)}
        >
          {['en', 'sv', 'fr', 'de'].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      {(['title', 'description', 'tags', 'text'] as const).map((field) => (
        <label key={field} className="block text-sm">
          {
            {
              title: 'SEO title',
              description: 'Meta description',
              tags: 'SEO tags (comma-separated)',
              text: 'Exercise descriptive text',
            }[field]
          }
          <textarea
            className="experience-input"
            rows={field === 'text' ? 4 : 2}
            maxLength={field === 'text' ? 4000 : field === 'title' ? 300 : 500}
            value={value[field]}
            onChange={(e) =>
              onChange({
                ...draft,
                seo: {
                  ...draft.seo,
                  [language]: { ...value, [field]: e.target.value },
                },
              })
            }
          />
        </label>
      ))}
      <button
        type="button"
        className="experience-button secondary"
        onClick={() => {
          const seo = { ...draft.seo };
          delete seo[language];
          onChange({ ...draft, seo });
        }}
      >
        Restore this language’s defaults
      </button>
      <p className="text-xs">
        Image alt text and start/end captions are edited in “Image text
        language” above. Crop away lettering baked into a poster; changing
        language cannot rewrite JPEG pixels.
      </p>
    </fieldset>
  );
}
