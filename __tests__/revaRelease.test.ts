import {selectRevaRelease} from '../src/lib/services/revaRelease';

const asset = (variant: 'arm64' | 'universal', extra: Record<string, unknown> = {}) => {
  const name = `Reva-Copper-Cinema-5.8.2-${variant}.apk`;
  return {
    name, state: 'uploaded', browser_download_url: `https://github.com/Rakeshsah-dev/Reva/releases/download/v5.8.2/${name}`,
    size: variant === 'arm64' ? 61_783_798 : 90_311_000,
    digest: 'sha256:' + (variant === 'arm64' ? 'eeb4e9dbc0311824a33fa0ca2138b705eebe50a8b475038b1efb150eaa0ffcf9' : '6f1cf992ee74f5950d3465be4c6fae3c9ab7710f5fe1eff53dec7ece6610f64a'),
    ...extra,
  };
};
const release = (assets: unknown[], extra: Record<string, unknown> = {}) => ({
  tag_name: 'v5.8.2', draft: false, prerelease: false, assets, ...extra,
});

describe('Reva official stable APK selection', () => {
  it('chooses ARM64 and falls back to universal on 32-bit ARM', () => {
    const r = release([asset('universal'), asset('arm64')]);
    expect(selectRevaRelease(r, '5.8.1', ['arm64-v8a', 'armeabi-v7a'])).toMatchObject({
      kind: 'available', release: {version: '5.8.2', asset: {variant: 'arm64', bytes:61_783_798}},
    });
    expect(selectRevaRelease(r, '5.8.1', ['armeabi-v7a'])).toMatchObject({
      kind: 'available', release: {asset: {variant: 'universal'}},
    });
    expect(selectRevaRelease(r, '5.8.1', ['x86_64'])).toEqual({kind:'unavailable'});
  });
  it('rejects equal or older versions and non-stable tags', () => {
    const r = release([asset('arm64')]);
    expect(selectRevaRelease(r, '5.8.2', ['arm64-v8a'])).toEqual({kind:'current'});
    expect(selectRevaRelease(r, '5.10.0', ['arm64-v8a'])).toEqual({kind:'current'});
    for (const tag_name of ['v5.8.2-rc1', 'nightly-20261228', 'v5.08.2', '5.8.2']) {
      expect(selectRevaRelease({...r, tag_name}, '5.8.1', ['arm64-v8a'])).toEqual({kind:'unavailable'});
    }
    expect(selectRevaRelease({...r, prerelease:true}, '5.8.1', ['arm64-v8a'])).toEqual({kind:'unavailable'});
    expect(selectRevaRelease({...r, draft:true}, '5.8.1', ['arm64-v8a'])).toEqual({kind:'unavailable'});
  });
  it('fails closed for foreign, HTTP or deceptive URLs and absent checksums', () => {
    for (const extra of [
      {browser_download_url:'https://evil.example/Reva-Copper-Cinema-5.8.2-arm64.apk'},
      {browser_download_url:'http://github.com/Rakeshsah-dev/Reva/releases/download/v5.8.2/Reva-Copper-Cinema-5.8.2-arm64.apk'},
      {browser_download_url:'https://github.com/Rakeshsah-dev/Reva/releases/download/v5.8.2/Reva-Copper-Cinema-5.8.2-arm64.apk?other=1'},
      {browser_download_url:'https://github.com/Rakeshsah-dev/Other/releases/download/v5.8.2/Reva-Copper-Cinema-5.8.2-arm64.apk'},
      {digest:null}, {digest:'sha256:xx'}, {size:5e9}, {size:-1}, {size:1.5}, {state:'new'},
    ]) {
      expect(selectRevaRelease(release([asset('arm64', extra)]), '5.8.1', ['arm64-v8a'])).toEqual({kind:'unavailable'});
    }
    expect(selectRevaRelease(release([asset('arm64'),asset('arm64')]), '5.8.1', ['arm64-v8a'])).toEqual({kind:'unavailable'});
  });
});
