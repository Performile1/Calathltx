import { useEffect } from 'react';
import type { BlogPost } from '../types/calcomp';
import { articleMetadata } from '../utils/articleSeo';
export function ArticleMetadata({ post }: { post: BlogPost | null }) {
  useEffect(() => {
    if (!post) return;
    const meta = articleMetadata(post, window.location.origin);
    const oldTitle = document.title;
    document.title = meta.title;
    const restore: (() => void)[] = [];
    for (const [key, value] of Object.entries({
      description: meta.description,
      keywords: meta.tags.join(', '),
      'og:title': meta.title,
      'og:description': meta.description,
      'og:image': meta.image,
      'og:image:alt': meta.alt,
      'og:url': meta.canonical,
    })) {
      const attr = key.startsWith('og:') ? 'property' : 'name';
      let el = document.head.querySelector<HTMLMetaElement>(
        `meta[${attr}="${key}"]`
      );
      const created = !el;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.append(el);
      }
      const old = el.getAttribute('content');
      el.setAttribute('content', value);
      restore.push(() => {
        if (created) el!.remove();
        else if (old !== null) el!.setAttribute('content', old);
        else el!.removeAttribute('content');
      });
    }
    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel=canonical]'
    );
    const created = !canonical;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    const oldHref = canonical.getAttribute('href');
    canonical.href = meta.canonical;
    return () => {
      document.title = oldTitle;
      restore.forEach((fn) => fn());
      if (created) canonical!.remove();
      else if (oldHref !== null) canonical!.setAttribute('href', oldHref);
      else canonical!.removeAttribute('href');
    };
  }, [post]);
  return null;
}
