import {BoundedCache} from '../src/lib/performance/boundedCache';
import {deduplicatePosts} from '../src/lib/providers/deduplicatePosts';
import {searchWithRecentResults, clearRecentSearchResults} from '../src/lib/search/searchResultCache';
import type {Post} from '../src/lib/providers/types';
const post = (link: string, provider?: string): Post => ({title:link,image:'',link,provider});
const source = {value:'local',version:'1',source:{author:'sample',url:'https://example.invalid'}};
afterEach(() => {clearRecentSearchResults(); jest.restoreAllMocks();});
it('preserves first occurrence and missing links without key collisions', () => {
  const items = [post('b|c','a'),post('c','a|b'),post('b|c','a'),post(''),post(''),post('x',''),post('x')];
  expect(deduplicatePosts(items)).toEqual([items[0],items[1],items[3],items[4],items[5]]);
});
it('matches the original encoding for out-of-contract values', () => {
  const items = [post('a','x'),{...post('z'),link:42}, {...post('z'),link:42}, post('42') ] as unknown as Post[];
  expect(deduplicatePosts(items)).toEqual([items[0],items[1],items[3]]);
});
it('evicts the least recently accessed cache entry', () => {
  const cache = new BoundedCache<string,number>(2);
  cache.set('a',1);cache.set('b',2);expect(cache.get('a')).toBe(1);cache.set('c',3);
  expect(cache.get('b')).toBeUndefined();expect(cache.get('a')).toBe(1);
});
it('reuses only recent, exact successful search results for the same source/version', async () => {
  const signal = new AbortController().signal;
  const search = jest.fn(async()=>[post('x')]);
  await searchWithRecentResults(source,'query',signal,search);
  await searchWithRecentResults(source,'query',signal,search);
  expect(search).toHaveBeenCalledTimes(1);
  await searchWithRecentResults({...source,version:'2'},'query',signal,search);
  await searchWithRecentResults({...source,source:{author:'b',url:'https://example.org'}},'query',signal,search);
  await searchWithRecentResults(source,'Query',signal,search);
  expect(search).toHaveBeenCalledTimes(4);
});
it('never caches cancelled, empty, settings-sensitive or failed requests', async () => {
  const signal = new AbortController().signal;
  const empty = jest.fn(async()=>[] as Post[]);
  await searchWithRecentResults(source,'q',signal,empty);
  await searchWithRecentResults(source,'q',signal,empty);
  expect(empty).toHaveBeenCalledTimes(2);
  const sensitive = jest.fn(async()=>[post('x')]);
  await searchWithRecentResults({...source,hasSettings:true},'q',signal,sensitive);
  await searchWithRecentResults({...source,hasSettings:true},'q',signal,sensitive);
  expect(sensitive).toHaveBeenCalledTimes(2);
  const controller = new AbortController();
  const aborted = jest.fn(async()=>{controller.abort();return [post('x')];});
  await searchWithRecentResults(source,'q',controller.signal,aborted);
  await searchWithRecentResults(source,'q',signal,sensitive);
  expect(sensitive).toHaveBeenCalledTimes(3);
});
it('expires and clears the bounded in-memory search cache',async()=>{
  const signal=new AbortController().signal;
  let now=1000000;
  jest.spyOn(Date,'now').mockImplementation(()=>now);
  const search=jest.fn(async()=>[post('x')]);
  await searchWithRecentResults(source,'q',signal,search);
  now+=91000;
  await searchWithRecentResults(source,'q',signal,search);
  clearRecentSearchResults();
  await searchWithRecentResults(source,'q',signal,search);
  expect(search).toHaveBeenCalledTimes(3);
});

it('skips unavailable provider operations while preserving legacy providers', () => {
  const {supportsBrowsing,supportsSearch} = require('../src/lib/providers/compatibility');
  expect(supportsBrowsing({})).toBe(true);
  expect(supportsSearch({})).toBe(true);
  expect(supportsBrowsing({capabilities:['stream','search']})).toBe(false);
  expect(supportsSearch({capabilities:['stream','search']})).toBe(true);
  expect(supportsSearch({capabilities:['stream','catalog']})).toBe(false);
  expect(supportsBrowsing({capabilities:['catalog']})).toBe(false);
});

it('honours provider-level cache opt-out even for earlier cached search results', async () => {
  const {syncCachePolicy} = require('../src/lib/providers/cachePolicy');
  const signal = new AbortController().signal;
  const search = jest.fn(async () => [post('cache-policy')]);
  syncCachePolicy([]);
  try {
    await searchWithRecentResults(source, 'q', signal, search);
    await searchWithRecentResults(source, 'q', signal, search);
    expect(search).toHaveBeenCalledTimes(1);
    syncCachePolicy([{value: source.value, disableCache: true}]);
    await searchWithRecentResults(source, 'q', signal, search);
    await searchWithRecentResults(source, 'q', signal, search);
    expect(search).toHaveBeenCalledTimes(3);
    syncCachePolicy([]);
    await searchWithRecentResults({...source, disableCache: true}, 'q', signal, search);
    expect(search).toHaveBeenCalledTimes(4);
  } finally {
    syncCachePolicy([]);
  }
});
