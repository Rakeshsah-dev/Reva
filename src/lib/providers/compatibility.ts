/** Compatibility with Vega 6 provider manifest and module contracts. */
export type ProviderCapability = 'catalog' | 'stream' | 'search';
export const moduleNames = ['posts', 'meta', 'stream', 'catalog', 'episodes', 'settings'] as const;

export function readCapabilities(input: unknown): ProviderCapability[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const values: ProviderCapability[] = [];
  for (const capability of input) {
    const name = typeof capability === 'string' ? capability.trim().toLowerCase() : '';
    if ((name === 'catalog' || name === 'stream' || name === 'search') && !values.includes(name)) {
      values.push(name);
    }
  }
  return values.length ? values : undefined;
}

export function requiredModules(capabilities?: readonly ProviderCapability[]) {
  if (!capabilities?.length) return moduleNames.slice(0, 4);
  const required = moduleNames.filter(name => {
    if (name === 'catalog') return capabilities.includes('catalog');
    if (name === 'posts' || name === 'meta' || name === 'stream') return capabilities.includes('stream');
    return false;
  });
  return required.length ? required : moduleNames.slice(0, 4);
}

export function sourceMetadata(entry: unknown): boolean {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const {type, value} = entry as Record<string, unknown>;
  return typeof type === 'string' && type.trim().toLowerCase() === 'source' &&
    !(typeof value === 'string' && value.trim());
}

export function manifestEntries(payload: unknown): unknown[] {
  const entries = Array.isArray(payload) ? payload :
    payload && typeof payload === 'object' ? (payload as Record<string, unknown>).providers : undefined;
  if (!Array.isArray(entries)) throw new Error('Invalid manifest format');
  return entries.filter(entry => !sourceMetadata(entry));
}

export function isManifestProvider(input: unknown): input is Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const {value, version} = input as Record<string, unknown>;
  return typeof value === 'string' && /^[A-Za-z0-9_.-]+$/.test(value) &&
    value !== '.' && value !== '..' && typeof version === 'string' && version.trim().length > 0;
}

export function supportsPlayback(provider?: {capabilities?: readonly ProviderCapability[]}): boolean {
  return !provider?.capabilities?.length || provider.capabilities.includes('stream');
}

export function supportsBrowsing(provider?: {capabilities?: readonly ProviderCapability[]}): boolean {
  return supportsPlayback(provider) &&
    (!provider?.capabilities?.length || provider.capabilities.includes('catalog'));
}
export function supportsSearch(provider?: {capabilities?: readonly ProviderCapability[]}): boolean {
  return supportsPlayback(provider) &&
    (!provider?.capabilities?.length || provider.capabilities.includes('search'));
}
