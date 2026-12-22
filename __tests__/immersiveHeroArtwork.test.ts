import {cinemaHeroHeight, getImmersiveHeroArtwork} from '../src/lib/immersiveHeroArtwork';
import {encodeHomeCache, readHomeCache} from '../src/lib/hooks/homeCache';

describe('immersive artwork and warm catalogue', () => {
  it('chooses backdrop, then image, then poster with no aspect-ratio gate', () => {
    expect(getImmersiveHeroArtwork({background:'wide', poster:'portrait'}, 'listing')).toBe('wide');
    expect(getImmersiveHeroArtwork({poster:'portrait'}, 'listing')).toBe('portrait');
    expect(getImmersiveHeroArtwork(undefined, 'listing')).toBe('listing');
  });
  it('recovers from a broken backdrop without leaving the hero', () => {
    const meta = {background:'wide', image:'portrait', poster:'portrait'};
    expect(getImmersiveHeroArtwork(meta, 'listing', ['wide'])).toBe('portrait');
    expect(getImmersiveHeroArtwork(meta, 'listing', ['wide','portrait'])).toBe('listing');
    expect(getImmersiveHeroArtwork(meta, 'listing', ['wide','portrait','listing'])).toBe('');
  });
  it('keeps a consistent hero height regardless of artwork orientation', () => {
    expect(cinemaHeroHeight(true, 900)).toBe(576);
    expect(cinemaHeroHeight(true, 1800)).toBe(620);
    expect(cinemaHeroHeight(false, 900)).toBe(410);
  });
  const rows = [{title:'First',filter:'first',Posts:[{title:'Movie',link:'film',image:'poster'}]}];
  it('loads old cache formats and fresh complete snapshots without blocking', () => {
    const now = Date.now();
    expect(readHomeCache(JSON.stringify(rows))).toEqual({rows,savedAt:0});
    expect(readHomeCache(encodeHomeCache(rows, now))).toEqual({rows,savedAt:now});
  });
  it('refreshes partial snapshots and rejects invalid cache data', () => {
    const partial = [...rows,{title:'Pending',filter:'pending',Posts:[],isLoading:true}];
    expect(readHomeCache(encodeHomeCache(partial,Date.now()))).toEqual({rows:partial,savedAt:0});
    expect(readHomeCache('not json')).toBeUndefined();
    expect(readHomeCache('{"rows": [null]}')).toBeUndefined();
  });
});
