import { useState } from 'react';
import { ALL_INJURIES, type Locale } from '../types/calcomp';
import { useI18n } from '../i18n';
import type { ExerciseMedia } from '../utils/exerciseMedia';
import type { InjurySuitability } from '../utils/catalogPolicy';

export function ExerciseEditorialEditor({
  draft,
  onChange,
}: {
  draft: ExerciseMedia;
  onChange: (next: ExerciseMedia) => void;
}) {
  const { t, locale } = useI18n();
  const [language, setLanguage] = useState<Locale>(locale);
  const text = draft.captions?.[language] ?? { start: '', end: '', alt: '' };
  return (
    <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] p-3">
      <h4 className="font-semibold">
        Catalog, injury tags & translated image text
      </h4>
      <button
        type="button"
        className="experience-button secondary"
        onClick={() => {
          if (
            !draft.archived &&
            !window.confirm(
              'Remove this exercise from the active library and future schedules? Historical logs stay intact. Save to publish; you can restore it later.'
            )
          )
            return;
          onChange({ ...draft, archived: !draft.archived });
        }}
      >
        {draft.archived
          ? 'Restore exercise to catalog'
          : 'Remove exercise from active catalog'}
      </button>
      <p role="status">
        {draft.archived
          ? 'Removed in this draft. Save to publish removal.'
          : 'Active exercise'}
      </p>
      <p className="text-xs">
        Injury tags are editorial guidance, not medical clearance. “Avoid” and
        “Not reviewed” exclude this exercise from schedules for the selected
        injury. “OK” never overrides an existing built-in contraindication. Have
        a qualified clinician/coach review your choices.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {ALL_INJURIES.map((injury) => (
          <label key={injury} className="text-sm">
            {t.builder.injuries[injury]}
            <select
              className="experience-input"
              value={draft.injurySuitability?.[injury] ?? 'default'}
              onChange={(e) => {
                const tags = { ...draft.injurySuitability };
                if (e.target.value === 'default') delete tags[injury];
                else tags[injury] = e.target.value as InjurySuitability;
                onChange({ ...draft, injurySuitability: tags });
              }}
            >
              <option value="default">Use built-in guidance</option>
              <option value="ok">OK — editorial note only</option>
              <option value="avoid">Not OK / avoid</option>
              <option value="unreviewed">
                Not reviewed — exclude for this injury
              </option>
            </select>
          </label>
        ))}
      </div>
      <label className="block text-sm">
        Image text language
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
      {(['start', 'end', 'alt'] as const).map((field) => (
        <label key={field} className="block text-sm">
          {
            {
              start: 'Start image caption',
              end: 'End image caption',
              alt: 'Accessible image description',
            }[field]
          }
          <input
            className="experience-input"
            maxLength={300}
            value={text[field]}
            onChange={(e) =>
              onChange({
                ...draft,
                captions: {
                  ...draft.captions,
                  [language]: { ...text, [field]: e.target.value },
                },
              })
            }
          />
        </label>
      ))}
      <p className="text-xs">
        Leave blank for translated defaults. These captions change with the
        visitor’s language. Text baked into a JPEG cannot be translated: crop it
        away and use these captions, or upload a different source image.
      </p>
    </div>
  );
}
