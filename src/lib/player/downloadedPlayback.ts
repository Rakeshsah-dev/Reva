/** Download outputs are local filesystem paths or Android document URIs. */
export const isSavedDownloadPath = (path: unknown): path is string =>
  typeof path === 'string' &&
  (/^\/(?!\/)/.test(path) ||
    /^file:\/\/\//i.test(path) ||
    /^content:\/\/[^/]+\//i.test(path));

export type DownloadPlaybackReadiness = 'ready' | 'not-ready' | 'missing' | 'inaccessible';

export const checkDownloadPlayback = async (
  status: string,
  path: string,
  fileExists: (path: string) => Promise<boolean>,
): Promise<DownloadPlaybackReadiness> => {
  if (status !== 'completed' || !isSavedDownloadPath(path)) return 'not-ready';
  try {
    return await fileExists(path) ? 'ready' : 'missing';
  } catch {
    return 'inaccessible';
  }
};
