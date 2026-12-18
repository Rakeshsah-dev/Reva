import type {HomePageData} from '../getHomepagedata';
import type {Post, SkipInterval} from '../providers/types';

export type ReelPost = Pick<Post, 'title' | 'link' | 'image'> & {
  provider: string;
  seed: number;
};

function shuffle<T>(values: T[], random: () => number) {
  for (let i = values.length - 1; i > 0; --i) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

// Mix the visible provider's Home rows. Prefer rows containing a saved or
// in-progress title, while letting new titles appear before familiar ones.
export function buildReelFeed(
  rows: Pick<HomePageData, 'Posts'>[],
  provider: string,
  familiar: ReadonlySet<string>,
  random = Math.random,
): ReelPost[] {
  const groups = shuffle(
    rows.map(row =>
      shuffle(
        (row.Posts || []).filter(
          post =>
            post &&
            typeof post.link === 'string' &&
            post.link.trim() &&
            typeof post.title === 'string' &&
            post.title.trim() &&
            (!post.provider || post.provider === provider),
        ),
        random,
      ),
    ),
    random,
  )
    .map(posts => ({
      posts,
      liked: posts.some(post => familiar.has(post.link)),
    }))
    .sort((a, b) => Number(b.liked) - Number(a.liked));

  const seen = new Set<string>();
  const fresh: ReelPost[] = [];
  const known: ReelPost[] = [];
  const count = Math.max(0, ...groups.map(group => group.posts.length));
  for (let i = 0; i < count && fresh.length < 80; i++) {
    for (const group of groups) {
      const post = group.posts[i];
      if (!post || seen.has(post.link)) continue;
      seen.add(post.link);
      const {link, title, image} = post;
      (familiar.has(link) ? known : fresh).push({
        link,
        title,
        image,
        provider,
        seed: random(),
      });
    }
  }
  return [...fresh, ...known].slice(0, 80);
}

export interface Scene {
  start: number;
  end: number;
}

// Seconds throughout. Sample early in the title and exclude marked intros,
// recaps and credits. A timestamp is not a guarantee against spoilers.
export function chooseScene(
  duration: number,
  seed: number,
  skips: SkipInterval[] = [],
): Scene | null {
  if (!Number.isFinite(duration) || duration < 60) return null;
  const length = duration >= 120 ? 30 : 15;
  const first = Math.max(8, Math.min(300, Math.floor(duration * 0.08)));
  const last = Math.min(
    1500,
    Math.floor(duration * 0.27),
    Math.floor(duration - length - 5),
  );
  const excluded = skips.filter(
    skip =>
      skip &&
      Number.isFinite(skip.from) &&
      Number.isFinite(skip.to) &&
      skip.to > skip.from,
  );
  const range = last - first + 1;
  for (let i = 0; i < range; i++) {
    const start = first + ((Math.floor(seed * range) + i) % range);
    const end = start + length;
    if (!excluded.some(skip => start < skip.to && end > skip.from)) {
      return {start, end};
    }
  }
  return null;
}
