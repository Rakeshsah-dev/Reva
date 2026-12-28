import {describe, expect, it} from '@jest/globals';
import {manifestEntries, isManifestProvider, readCapabilities, requiredModules, supportsPlayback} from '../src/lib/providers/compatibility';

describe('Vega 6 provider contract', () => {
  const provider = {value: 'example', version: '1.0', display_name: 'Sample'};
  it('reads both manifest formats and ignores source metadata', () => {
    const entries = [{name: 'Example sources', type: 'source'}, provider];
    expect(manifestEntries(entries)).toEqual([provider]);
    expect(manifestEntries({name: 'Sources', providers: entries})).toEqual([provider]);
    expect(() => manifestEntries({providers: 'bad'})).toThrow('Invalid manifest format');
  });
  it('rejects invalid provider identifiers and metadata entries', () => {
    expect([null, {}, {value: '..', version: '1'}, {value: 'a/b', version: '1'}, provider].filter(isManifestProvider)).toEqual([provider]);
  });
  it('preserves all required legacy files', () => {
    expect(requiredModules()).toEqual(['posts', 'meta', 'stream', 'catalog']);
    expect(requiredModules(readCapabilities(['unknown']))).toEqual(requiredModules());
    expect(supportsPlayback({})).toBe(true);
  });
  it('accepts explicit capability sets without weakening legacy validation', () => {
    expect(readCapabilities([' CATALOG ', 'catalog', 'stream', 'unknown'])).toEqual(['catalog', 'stream']);
    expect(requiredModules(['catalog'])).toEqual(['catalog']);
    expect(requiredModules(['stream', 'search'])).toEqual(['posts', 'meta', 'stream']);
    expect(supportsPlayback({capabilities: ['catalog']})).toBe(false);
    expect(supportsPlayback({capabilities: ['catalog', 'stream']})).toBe(true);
  });
});
