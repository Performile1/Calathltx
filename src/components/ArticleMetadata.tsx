import { useMemo } from 'react';
import type { BlogPost } from '../types/calcomp';
import { articleMetadata } from '../utils/articleSeo';
import { PageMetadata } from './PageMetadata';
export function ArticleMetadata({ post }: { post: BlogPost | null }) {
  const data = useMemo(
    () => (post ? articleMetadata(post, window.location.origin) : null),
    [post]
  );
  return <PageMetadata data={data} />;
}
