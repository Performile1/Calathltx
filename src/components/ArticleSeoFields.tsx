import { ARTICLE_SEO_FIELDS } from '../utils/articleSeo';
import type { BlogPost } from '../types/calcomp';
export function ArticleSeoFields({
  value,
  onChange,
}: {
  value: Partial<BlogPost>;
  onChange: (
    key: (typeof ARTICLE_SEO_FIELDS)[number] | 'slug' | 'imageUrl',
    value: string
  ) => void;
}) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-4">
      <legend className="font-semibold">SEO, images & tags</legend>
      <p className="text-xs">
        Metadata is applied in the article reader in this client-rendered app.
        Search indexing and social link previews are not guaranteed without
        server-rendered article pages. Tags organize content; they are not a
        ranking promise.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['slug', 'imageUrl', ...ARTICLE_SEO_FIELDS] as const).map((field) => (
          <label key={field} className="block text-sm">
            {
              {
                slug: 'URL slug',
                imageUrl: 'Cover image URL',
                seoTitle: 'SEO title (recommended ≤60 characters)',
                seoDescription:
                  'Meta description (recommended ≤160 characters)',
                canonicalUrl: 'Canonical URL (HTTPS, optional)',
                socialImageUrl: 'Social share image URL (HTTPS, optional)',
                imageAlt: 'Image alt text',
                imageCaption: 'Image caption',
                tags: 'Tags (comma-separated)',
              }[field]
            }
            <input
              className="experience-input"
              maxLength={
                field.endsWith('Url') ? 2000 : field === 'tags' ? 500 : 300
              }
              value={value[field] ?? ''}
              onChange={(e) => onChange(field, e.target.value)}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
