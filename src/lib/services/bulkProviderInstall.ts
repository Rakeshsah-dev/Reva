import type {ProviderExtension, ProviderSource} from '../storage/extensionStorage';

const normalized = (url: string) => url.trim().replace(/\/+$/, '');
export const sameBulkSource = (a: ProviderSource | undefined, b: ProviderSource | undefined) =>
  !!a && !!b && a.author === b.author && normalized(a.url) === normalized(b.url) &&
  a.manifestUrl === b.manifestUrl;

export function bulkInstallCandidates(
  available: ProviderExtension[],
  installed: ProviderExtension[],
  source: ProviderSource | undefined,
  hideAdult: boolean,
) {
  if (!source) return [];
  const installedKeys = new Set(installed.filter(p => p.source?.author === source.author).map(p => p.value));
  const seen = new Set<string>();
  return available.filter(p => {
    if (!p?.value || p.disabled || (hideAdult && p.adult) || p.source?.author !== source.author ||
        typeof p.source.url !== 'string' || normalized(p.source.url) !== normalized(source.url) || installedKeys.has(p.value) || seen.has(p.value)) return false;
    seen.add(p.value);
    return true;
  });
}

export type BulkInstallResult = {installed: string[]; failed: string[]; skipped: string[]; pending: string[]};
export async function runBulkInstall(
  selected: ProviderExtension[],
  lookup: (value: string) => ProviderExtension | undefined,
  install: (provider: ProviderExtension) => Promise<void>,
  shouldContinue: () => boolean,
  progress: (result: BulkInstallResult, current?: string) => void,
): Promise<BulkInstallResult> {
  const result: BulkInstallResult = {installed: [], failed: [], skipped: [], pending: [...new Set(selected.map(p => p.value))]};
  const emit = (current?: string) => progress({
    installed: [...result.installed], failed: [...result.failed], skipped: [...result.skipped], pending: [...result.pending],
  }, current);
  while (result.pending.length && shouldContinue()) {
    const value = result.pending[0];
    emit(value);
    let provider: ProviderExtension | undefined;
    try { provider = lookup(value); } catch { result.failed.push(value); result.pending.shift(); emit(); continue; }
    const original = selected.find(p => p.value === value);
    // Do not silently install a changed version, path, or source.
    if (!provider || !original || original.version !== provider.version ||
        original.path !== provider.path || original.source.author !== provider.source.author ||
        normalized(original.source.url) !== normalized(provider.source.url)) result.skipped.push(value);
    else {
      try { await install(provider); result.installed.push(value); }
      catch { result.failed.push(value); }
    }
    result.pending.shift();
    emit();
  }
  return result;
}
