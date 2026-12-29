import type {HomePageData} from '../getHomepagedata';
import type {Post} from '../providers/types';

export type CinemaRoomId = 'midnight-horror' | 'retro-bollywood' | 'beyond-earth';
export type RoomFilter = 'all' | 'movie' | 'series' | 'saved';

export type CinemaRoom = {
  id: CinemaRoomId;
  number: string;
  name: string;
  subtitle: string;
  description: string;
  accent: string;
  background: string;
  surface: string;
  icon: 'weather-night' | 'filmstrip' | 'orbit';
};

export const CINEMA_ROOMS: readonly CinemaRoom[] = [
  {
    id: 'midnight-horror', number: '01', name: 'Midnight Horror',
    subtitle: 'AFTER DARK',
    description: 'The lights go down. A room for horror films and series from your current catalogue.',
    accent: '#FF9D9B', background: '#10090F', surface: '#231019', icon: 'weather-night',
  },
  {
    id: 'retro-bollywood', number: '02', name: 'Retro Bollywood',
    subtitle: 'THE GOLDEN ERA',
    description: 'A golden-era room for Bollywood and Hindi cinema released before 2000, or explicitly listed as classics.',
    accent: '#FFD492', background: '#171008', surface: '#322015', icon: 'filmstrip',
  },
  {
    id: 'beyond-earth', number: '03', name: 'Beyond Earth',
    subtitle: 'INTO THE UNKNOWN',
    description: 'Slip into the cosmos with science-fiction films and series from your current catalogue.',
    accent: '#A8DAFF', background: '#07111E', surface: '#0D2437', icon: 'orbit',
  },
];

export const MAX_ROOM_MATCHES = 48;
export const MAX_SAVED_TITLES = 90;
const MAX_CATALOG_ROWS = 100;
const MAX_POSTS_PER_ROW = 250;
const MAX_STRING = 4096;
const MAX_TITLE = 300;

export type RoomTitle = {
  link: string;
  title: string;
  image: string;
  type?: 'movie' | 'series';
  year?: number;
  sourceShelf?: string;
};

export type SavedRoomTitle = RoomTitle & {
  roomId: CinemaRoomId;
  providerKey: string;
};

export function providerRoomKey(provider: {
  source?: {author?: string; url?: string}; value?: string;
}): string {
  if (!provider.value) return '';
  return JSON.stringify([provider.source?.author || '', provider.source?.url || '', provider.value]);
}

export function roomById(id: unknown): CinemaRoom | undefined {
  return CINEMA_ROOMS.find(room => room.id === id);
}

const normalized = (value: unknown) =>
  typeof value === 'string'
    ? value.toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ').trim()
    : '';

const genreFor = (post: Post, type: 'horror' | 'scifi'): boolean =>
  Array.isArray(post.genres) && post.genres.some(genre => {
    const word = normalized(genre);
    return type === 'horror'
      ? word === 'horror'
      : word === 'science fiction' || word === 'sci fi' || word === 'scifi';
  });

const prefix = '(?:(?:latest|new|best|top|popular|trending|recommended|classic|all) )*';
const suffix = '(?: (?:movies?|films?|series|shows?|collection|titles))?';
const horrorShelf = new RegExp('^' + prefix + 'horror' + suffix + '$');
const scifiShelf = new RegExp('^' + prefix + '(?:science fiction|sci fi|scifi)' + suffix + '$');
const bollywoodShelf = new RegExp('^' + prefix + '(?:bollywood|hindi)' + suffix + '$');
const retroShelf = /^(?:(?:retro|old|classic|classics|golden era) (?:bollywood|hindi)(?: (?:movies?|films?|cinema|classics|collection))?|(?:bollywood|hindi) (?:retro|old|classics|classic|golden era)(?: (?:movies?|films?|cinema|collection))?)$/;
const validYear = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1888 && value <= 2100;

function matchesRoom(roomId: CinemaRoomId, shelf: string, post: Post): boolean {
  const label = normalized(shelf);
  if (roomId === 'midnight-horror') return genreFor(post, 'horror') || horrorShelf.test(label);
  if (roomId === 'beyond-earth') return genreFor(post, 'scifi') || scifiShelf.test(label);
  // Never infer a film's country/language from its title, or classify current
  // films as retro simply because a provider has a general Bollywood shelf.
  const explicitClassic = retroShelf.test(label);
  if (validYear(post.year) && post.year >= 2000) return false;
  const isBollywood = explicitClassic || bollywoodShelf.test(label) ||
    [post.tag, ...(Array.isArray(post.genres) ? post.genres : [])].some(
      value => ['bollywood', 'hindi'].includes(normalized(value)),
    );
  return isBollywood && (explicitClassic || (validYear(post.year) && post.year < 2000));
}

function validText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

// Poster URIs are display-only; reject unsupported schemes and whitespace/control tricks.
function posterUri(value: unknown): string {
  return typeof value === 'string' && value.length <= MAX_STRING &&
    /^https?:\/\/[^\s]+$/i.test(value) ? value : '';
}

function toRoomTitle(post: Post, sourceShelf?: string): RoomTitle | undefined {
  if (!post || !validText(post.link, MAX_STRING) || !validText(post.title, MAX_TITLE)) return;
  return {
    link: post.link, title: post.title, image: posterUri(post.image),
    ...(post.type === 'movie' || post.type === 'series' ? {type: post.type} : {}),
    ...(validYear(post.year) ? {year: post.year} : {}),
    ...(validText(sourceShelf, MAX_TITLE) ? {sourceShelf} : {}),
  };
}

/** Use only real posts from the active provider's already-loaded Home catalogue. */
export function buildRoomMatches(
  roomId: CinemaRoomId,
  rows: readonly HomePageData[],
  providerValue: string,
): {titles: RoomTitle[]; limited: boolean} {
  const titles: RoomTitle[] = [];
  const seen = new Set<string>();
  if (!providerValue) return {titles, limited: false};
  let limited = rows.length > MAX_CATALOG_ROWS;
  for (const row of rows.slice(0, MAX_CATALOG_ROWS)) {
    if (!row || !Array.isArray(row.Posts)) continue;
    if (row.Posts.length > MAX_POSTS_PER_ROW) limited = true;
    for (const post of row.Posts.slice(0, MAX_POSTS_PER_ROW)) {
      if (!post || (post.provider && post.provider !== providerValue) ||
          !matchesRoom(roomId, row.title, post)) continue;
      const title = toRoomTitle(post, row.title);
      if (!title || seen.has(title.link)) continue;
      if (titles.length >= MAX_ROOM_MATCHES) return {titles, limited: true};
      seen.add(title.link);
      titles.push(title);
    }
  }
  return {titles, limited};
}

/** Same testable predicates for the room's visual filters. Unknown type stays in All. */
export function filterRoomTitles(titles: readonly RoomTitle[], filter: RoomFilter): RoomTitle[] {
  return titles.filter(title => filter === 'movie' || filter === 'series' ? title.type === filter : true);
}

export function parseSavedRoomTitles(raw: string | undefined): SavedRoomTitle[] {
  if (!raw || raw.length > 900_000) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const result: SavedRoomTitle[] = [];
    const seen = new Set<string>();
    for (const item of value.slice(0, MAX_SAVED_TITLES)) {
      if (!item || !roomById(item.roomId) || !validText(item.providerKey, MAX_STRING)) continue;
      const title = toRoomTitle(item, item.sourceShelf);
      if (!title) continue;
      const key = JSON.stringify([item.roomId, item.providerKey, title.link]);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({...title, roomId: item.roomId, providerKey: item.providerKey});
    }
    return result;
  } catch {
    return [];
  }
}

export function savedForRoom(
  saved: readonly SavedRoomTitle[],
  roomId: CinemaRoomId,
  providerKey: string,
): SavedRoomTitle[] {
  if (!providerKey) return [];
  return saved.filter(item => item.roomId === roomId && item.providerKey === providerKey);
}

export function toggleRoomTitle(
  saved: readonly SavedRoomTitle[],
  roomId: CinemaRoomId,
  providerKey: string,
  title: RoomTitle,
): SavedRoomTitle[] {
  if (!providerKey || !roomById(roomId) || !validText(providerKey, MAX_STRING)) return [...saved];
  const match = (item: SavedRoomTitle) => item.roomId === roomId &&
    item.providerKey === providerKey && item.link === title.link;
  if (saved.some(match)) return saved.filter(item => !match(item));
  const sanitized = toRoomTitle(title, title.sourceShelf);
  if (!sanitized) return [...saved];
  return [{...sanitized, roomId, providerKey}, ...saved].slice(0, MAX_SAVED_TITLES);
}
