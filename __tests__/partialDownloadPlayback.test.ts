import {beforeEach, describe, expect, it, jest} from '@jest/globals';
const mockFiles = new Map<string, string>();
const mockFinalize = jest.fn(async (..._args: unknown[]) => ({duration: 4}));
jest.mock('react-native', () => ({Platform:{OS:'android'}, NativeModules:{HttpDownloadModule:{
  finalizeHls: (...args: unknown[]) => mockFinalize(...args),
  preparePartialMp4: jest.fn(async () => ({duration: 5})),
}}}));
jest.mock('axios', () => ({__esModule:true, default:{get:jest.fn(() => {throw new Error('Network forbidden');})}}));
jest.mock('@dr.pogodin/react-native-fs', () => ({
  CachesDirectoryPath:'/cache',
  readFile: async (path:string) => {const data=mockFiles.get(path); if (data===undefined) throw new Error('Missing'); return data;},
  writeFile: async (path:string,data:string) => {mockFiles.set(path,data);},
  copyFile: async (from:string,to:string) => {const data=mockFiles.get(from); if (data===undefined) throw new Error('Missing'); mockFiles.set(to,data);},
  stat: async (path:string) => ({size:mockFiles.get(path)?.length || 0}),
}));
jest.mock('../src/lib/downloadDestination', () => ({getDownloadStagingDirectory: () => '/cache/downloads/test'}));
import {preparePartialHls} from '../src/lib/hlsDownloader2';
import {canWatchSavedPart, partialPlayerParams} from '../src/lib/partialDownloadPlayback';
import type {DownloadItem} from '../src/lib/zustand/downloadsStore';
const segment = (index:number, initSegmentUrl?:string) => ({index, duration:4, url:'https://example.test/'+index, initSegmentUrl, discontinuity:false});
const data = (segments: ReturnType<typeof segment>[]) => ({segments,totalDuration:segments.length*4,isLive:false});
const checkpoint = (video: ReturnType<typeof data>, audio?: ReturnType<typeof data>) =>
  mockFiles.set('/segments/resume.json', JSON.stringify({version:1,identity:JSON.stringify({video,audio})}));
beforeEach(() => {mockFiles.clear();mockFinalize.mockClear();});
describe('partial offline snapshot', () => {
  it('remuxes only completed continuous prefix, ignoring later segments and .part files',async () => {
    checkpoint(data([segment(0),segment(1),segment(2)]));
    mockFiles.set('/segments/video_0.ts','complete');
    mockFiles.set('/segments/video_1.ts.part','not committed');
    mockFiles.set('/segments/video_2.ts','complete');
    await expect(preparePartialHls('/segments','/preview')).resolves.toEqual({path:'/preview/preview.mp4',duration:4});
    const playlist=mockFiles.get('/preview/video.m3u8')!;
    expect(playlist).toContain('video_0.ts');
    expect(playlist).not.toContain('video_1.ts');
    expect(playlist).not.toContain('video_2.ts');
    expect(playlist).not.toContain('https://');
    expect(playlist).toContain('#EXT-X-ENDLIST');
  });
  it('requires initialization and matching saved audio',async () => {
    checkpoint(data([segment(0,'init')]),data([segment(0)]));
    mockFiles.set('/segments/video_0.ts','complete');
    mockFiles.set('/segments/audio_0.ts','complete');
    await expect(preparePartialHls('/segments','/preview')).rejects.toThrow('first complete');
    mockFiles.set('/segments/video_init_0.mp4','init');
    await expect(preparePartialHls('/segments','/preview')).resolves.toBeDefined();
    expect(mockFiles.get('/preview/video.m3u8')).toContain('URI="video_init_0.mp4"');
    expect(mockFinalize).toHaveBeenCalledWith('/preview/video.m3u8','/preview/audio.m3u8','/preview/preview.mp4');
  });
  it('routes exclusively to local snapshot and suppresses other types and ongoing transfers', () => {
    const item={id:'test',title:'Demo',type:'movie',sourceType:'http',status:'paused',downloadedBytes:100,videoType:'mp4',finalDocumentUri:'content://local/doc',url:'https://example.test/movie.mp4'} as DownloadItem;
    expect(canWatchSavedPart(item)).toBeTruthy();
    expect(canWatchSavedPart({...item,status:'downloading'})).toBeFalsy();
    expect(canWatchSavedPart({...item,sourceType:'torrent'})).toBeFalsy();
    expect(canWatchSavedPart({...item,downloadedBytes:0})).toBeFalsy();
    const params = partialPlayerParams(item,'/cache/reva-partial/123-abc/preview.mp4');
    expect(params.offlineOnly).toBe(true);
    expect(params.partialPreview).toBe(true);
    expect(params.episodeList[0].link).toEqual(params.directUrl);
    expect(JSON.stringify(params)).not.toContain('https://');
  });
});
