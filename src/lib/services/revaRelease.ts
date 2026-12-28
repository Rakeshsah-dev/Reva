/** Stable APK releases only. Never trust a repository URL or a file name from a provider. */
export const REVA_RELEASE_API =
  'https://api.github.com/repos/Rakeshsah-dev/Reva/releases/latest';
const REVA_DOWNLOAD_BASE =
  'https://github.com/Rakeshsah-dev/Reva/releases/download/';
const MAX_APK_BYTES = 256 * 1024 * 1024;
const VERSION = /^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$/;
const DIGEST = /^sha256:([a-f0-9]{64})$/;
export type RevaRelease = {
  version: string;
  asset: {url: string; bytes: number; digest: string; variant: 'arm64' | 'universal'};
};
type Decision =
  | {kind: 'current'}
  | {kind: 'unavailable'}
  | {kind: 'available'; release: RevaRelease};

const object = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : undefined;

function compareVersion(left: string, right: string): number | undefined {
  if (!VERSION.test(left) || !VERSION.test(right)) return undefined;
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

export function selectRevaRelease(
  input: unknown,
  installedVersion: string,
  abis: readonly string[],
): Decision {
  const release = object(input);
  if (!release || release.draft !== false || release.prerelease !== false ||
      typeof release.tag_name !== 'string' ||
      !release.tag_name.startsWith('v')) return {kind: 'unavailable'};
  const version = release.tag_name.slice(1);
  const newer = compareVersion(version, installedVersion);
  if (newer === undefined) return {kind: 'unavailable'};
  if (newer <= 0) return {kind: 'current'};
  if (!Array.isArray(release.assets) || !abis.some(abi => abi === 'arm64-v8a' || abi === 'armeabi-v7a')) {
    return {kind: 'unavailable'};
  }
  const variants = abis.includes('arm64-v8a') ? ['arm64', 'universal'] as const : ['universal'] as const;
  for (const variant of variants) {
    const name = `Reva-Copper-Cinema-${version}-${variant}.apk`;
    const url = `${REVA_DOWNLOAD_BASE}v${version}/${name}`;
    const matches = release.assets.map(object).filter(asset => asset?.name === name);
    if (matches.length !== 1) continue;
    const asset = matches[0];
    if (!asset || asset.state !== 'uploaded' || asset.browser_download_url !== url ||
        typeof asset.size !== 'number' || !Number.isSafeInteger(asset.size) ||
        asset.size <= 0 || asset.size > MAX_APK_BYTES ||
        typeof asset.digest !== 'string') continue;
    const digest = DIGEST.exec(asset.digest)?.[1];
    if (!digest) continue;
    return {kind: 'available', release: {version, asset: {url, bytes: asset.size, digest, variant}}};
  }
  return {kind: 'unavailable'};
}
