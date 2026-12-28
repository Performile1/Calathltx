import type { BlogPost } from '../types/calcomp';
import { STARTER_ARTICLES } from '../data/starterArticles';
/** Built-in guides are explicitly independent of shared publishing. */
export function articleDisplay(posts: BlogPost[]) {
  const useStarters = !posts.some((p) => p.status === 'published');
  return { posts: useStarters ? STARTER_ARTICLES : posts, useStarters };
}
export async function importMissingStarters(
  createIfMissing: (post: BlogPost) => Promise<boolean>
) {
  let created = 0,
    preserved = 0;
  for (const post of STARTER_ARTICLES) {
    if (await createIfMissing(post)) created++;
    else preserved++;
  }
  return { created, preserved };
}
