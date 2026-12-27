import type { BlogPost } from '../types/calcomp';
import { isMediaUrl } from './exerciseMedia';
export const ARTICLE_SEO_FIELDS = [
  'seoTitle',
  'seoDescription',
  'canonicalUrl',
  'socialImageUrl',
  'imageAlt',
  'imageCaption',
  'tags',
] as const;
export function validateArticleSeo(post: Partial<BlogPost>) {
  for (const field of ARTICLE_SEO_FIELDS) {
    const value = post[field];
    if (value === undefined) continue;
    if (
      typeof value !== 'string' ||
      value.length >
        (field.endsWith('Url') ? 2000 : field === 'tags' ? 500 : 300)
    )
      throw new Error(`Invalid ${field}`);
    if (
      (field === 'canonicalUrl' || field === 'socialImageUrl') &&
      value &&
      !isMediaUrl(value)
    )
      throw new Error(`${field} must be an HTTPS URL`);
  }
  if (post.slug !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug))
    throw new Error('Slug must use lowercase letters, numbers and hyphens');
}
export const articleTags = (tags = '') =>
  [
    ...new Set(
      tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  ].slice(0, 20);
export function articleMetadata(post: BlogPost, origin: string) {
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    canonical:
      post.canonicalUrl ||
      `${origin}/?article=${encodeURIComponent(post.slug)}`,
    image:
      post.socialImageUrl ||
      (post.imageUrl ? new URL(post.imageUrl, origin).href : ''),
    alt: post.imageAlt || post.title,
    tags: articleTags(post.tags),
  };
}
