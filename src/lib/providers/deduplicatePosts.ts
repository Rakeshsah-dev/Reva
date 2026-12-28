import type {Post} from './types';

/** Retain first occurrence within each provider without allocating encoded keys. */
export function deduplicatePosts(posts: Post[]): Post[] {
  const seen = new Map<string, Set<string>>();
  let legacy = false;
  const unique = posts.filter(post => {
    if (!post.link) return true;
    const provider = post.provider || '';
    if (typeof provider !== 'string' || typeof post.link !== 'string') {
      legacy = true;
      return true;
    }
    let links = seen.get(provider);
    if (!links) {
      links = new Set<string>();
      seen.set(provider, links);
    }
    if (links.has(post.link)) return false;
    links.add(post.link);
    return true;
  });
  if (!legacy) return unique;
  // Preserve the original behavior for data outside the declared Post contract.
  const encoded = new Set<string>();
  return posts.filter(post => {
    if (!post.link) return true;
    const key = JSON.stringify([post.provider || '', post.link]);
    if (encoded.has(key)) return false;
    encoded.add(key);
    return true;
  });
}
