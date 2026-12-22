import {bulkInstallCandidates, runBulkInstall, sameBulkSource} from '../src/lib/services/bulkProviderInstall';
import type {ProviderExtension} from '../src/lib/storage/extensionStorage';

const source = {author: 'test-source', url: 'https://example.test/providers'};
const fixture = (value: string, overrides: Partial<ProviderExtension> = {}): ProviderExtension => ({
  value, display_name: value, version: '1.0', source, disabled: false, installed: false,
  type: 'global', icon: '', ...overrides,
});

describe('bulkProviderInstall', () => {
  it('selects only visible, current-source, enabled, unique and uninstalled providers', () => {
    const valid = fixture('one');
    expect(bulkInstallCandidates([valid, valid, fixture('disabled', {disabled: true}), fixture('adult', {adult: true}),
      fixture('installed'), fixture('other', {source: {...source, author: 'unrelated'}}),
      fixture('wrong-url', {source: {...source, url: 'https://other.test'}})], [fixture('installed')], source, true)).toEqual([valid]);
  });
  it('runs sequentially, reports a failure, and continues with later selections', async () => {
    const list = ['one', 'two', 'three'].map(v => fixture(v));
    const install = jest.fn(async p => { if (p.value === 'two') throw Error('fixture failure'); });
    const progress = jest.fn();
    const report = await runBulkInstall(list, v => list.find(p => p.value === v), install, () => true, progress);
    expect(install.mock.calls.map(c => c[0].value)).toEqual(['one', 'two', 'three']);
    expect(report).toEqual({installed: ['one', 'three'], failed: ['two'], skipped: [], pending: []});
    expect(progress).toHaveBeenLastCalledWith(report, undefined);
  });
  it('does not install changed versions or already installed/removed providers', async () => {
    const a = fixture('a'), b = fixture('b');
    const install = jest.fn(async () => undefined);
    expect(await runBulkInstall([a,b], v => v === 'b' ? {...b, version: '2'} : undefined, install, () => true, jest.fn())).toEqual({installed: [], failed: [], skipped: ['a','b'], pending: []});
    expect(install).not.toHaveBeenCalled();
  });
  it('stops after the current install when the source changes or the user requests stop', async () => {
    const list = ['one','two'].map(v => fixture(v));
    let active = true;
    const install = jest.fn(async () => {active = false;});
    const result = await runBulkInstall(list, v => list.find(p => p.value === v), install, () => active, jest.fn());
    expect(result.installed).toEqual(['one']); expect(result.pending).toEqual(['two']);
    expect(sameBulkSource(source, {...source, url: 'https://wrong.test'})).toBe(false);
    expect(sameBulkSource(source, {...source, manifestUrl: 'https://other.test/manifest.json'})).toBe(false);
    expect(sameBulkSource(source, {...source, url: source.url + '/'})).toBe(true);
  });
});
