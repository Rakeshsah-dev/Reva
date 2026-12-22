import type {HomePageData} from '../getHomepagedata';

export const HOME_FRESH_MS = 3 * 60 * 1000;
type HomeCache = {rows: HomePageData[]; savedAt: number};

export function readHomeCache(raw: string | undefined): HomeCache | undefined {
  if (!raw) return undefined;
  try {
    const value = JSON.parse(raw);
    const rows = Array.isArray(value) ? value : value?.rows;
    if (!Array.isArray(rows) || !rows.every(row => row && Array.isArray(row.Posts))) return undefined;
    const timestamp = !Array.isArray(value) && typeof value.savedAt === 'number' &&
      Number.isFinite(value.savedAt) && value.savedAt > 0 && value.savedAt <= Date.now() &&
      rows.every(row => !row.isLoading && !row.error) ? value.savedAt : 0;
    return {rows, savedAt: timestamp};
  } catch {
    return undefined;
  }
}

export const encodeHomeCache = (rows: HomePageData[], savedAt: number) =>
  JSON.stringify({rows, savedAt});
