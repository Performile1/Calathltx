import { useEffect } from 'react';
export interface PageMeta {
  title: string;
  description: string;
  tags: string[];
  image: string;
  alt: string;
  canonical: string;
}
/** Browser metadata only; this does not replace server-rendered SEO routes. */
export function PageMetadata({ data }: { data: PageMeta | null }) {
  useEffect(() => {
    if (!data) return;
    const oldTitle = document.title;
    document.title = data.title;
    const restore: (() => void)[] = [];
    for (const [key, value] of Object.entries({
      description: data.description,
      keywords: data.tags.join(', '),
      'og:title': data.title,
      'og:description': data.description,
      'og:image': data.image,
      'og:image:alt': data.alt,
      'og:url': data.canonical,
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
    canonical.href = data.canonical;
    return () => {
      document.title = oldTitle;
      restore.forEach((fn) => fn());
      if (created) canonical!.remove();
      else if (oldHref !== null) canonical!.setAttribute('href', oldHref);
      else canonical!.removeAttribute('href');
    };
  }, [data]);
  return null;
}
