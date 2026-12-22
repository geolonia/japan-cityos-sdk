jest.mock('machgl', () => {
  class FakeMap {
    options: any; images = new Set<string>(); fired: any[] = []; swaps: any[] = [];
    container = document.createElement('div');
    constructor(options: any) { this.options = options; }
    getContainer() { return this.container; }
    getStyle() { return { version: 8, sources: {}, layers: [] as any[] }; }
    setStyle(style: any, options: any) { this.swaps.push({ style, options }); return this; }
    hasImage(n: string) { return this.images.has(n); }
    addImage(n: string) { this.images.add(n); }
    removeImage(n: string) { this.images.delete(n); }
    fire(type: string, data: any) { this.fired.push([type, data]); return this; }
    loadImage() { return Promise.resolve({ data: 'image' }); }
  }
  return { Map: FakeMap };
}, { virtual: true });
jest.mock('../src/machgl/spriteSheets', () => ({
  ...jest.requireActual('../src/machgl/spriteSheets'),
  loadSheetImages: jest.fn(async (s: any) => [{ name: `${s.id}:cafe`, image: {}, options: {} }]),
}));

import { GeoloniaMap, keyring } from '../src/machgl/mapsCore';
import { loadSheetImages } from '../src/machgl/spriteSheets';
import { addOsmSprite } from '../src/utils/osmPoiUtils';

const flush = () => new Promise(r => setTimeout(r, 0));
const SPRITE = 'https://example.com/base';

/** 最初のスタイルを読み終えた地図 */
function loadedMap(options: any = {}) {
  const map: any = new GeoloniaMap({ container: 'map', style: 'https://example.com/style.json', ...options });
  map.options.transformStyle(undefined, { version: 8, sprite: SPRITE, glyphs: 'https://example.com/{range}', sources: {}, layers: [] });
  return map;
}

describe('MachGL 版の GeoloniaMap', () => {
  it('API キーを渡し、attributionControl が false でも出典を開いた状態で出す', () => {
    keyring.setApiKey('KEY');
    const map: any = new GeoloniaMap({ container: 'map', attributionControl: false });
    expect(map.options.apiKey).toBe('KEY');
    expect(map.options.attributionControl).toEqual({ compact: false });
  });

  it('getStyle() に背景スタイルの sprite と glyphs を含める', () => {
    const style = loadedMap().getStyle();
    expect(style.sprite).toEqual([{ id: 'default', url: SPRITE }]);
    expect(style.glyphs).toBe('https://example.com/{range}');
  });

  it('addSprite は背景スタイルを読み直さずにアイコンを足す', async () => {
    const map = loadedMap();
    map.addSprite('lab', 'https://example.com/lab');
    await flush();
    expect(map.hasImage('lab:cafe')).toBe(true);
    expect(map.swaps).toHaveLength(0);
    expect(map.getSprite().map((s: any) => s.id)).toEqual(['default', 'lab']);
  });

  it('同じ id のシートを足すと error を出し、二重には登録しない', () => {
    const map = loadedMap();
    map.addSprite('default', 'https://example.com/other');
    expect(map.fired[0][0]).toBe('error');
    expect(map.getSprite()).toHaveLength(1);
  });

  it('読み込みに失敗したシートは一覧から外れ、もう一度足せる', async () => {
    (loadSheetImages as jest.Mock).mockRejectedValueOnce(new Error('404'));
    const map = loadedMap();
    map.addSprite('lab', 'https://example.com/lab');
    await flush();
    expect(map.fired[0][0]).toBe('error');
    map.addSprite('lab', 'https://example.com/lab');
    await flush();
    expect(map.hasImage('lab:cafe')).toBe(true);
  });

  it('背景を切り替えると前に足したシートは一覧から消え、切り替え中に足したシートは残る', () => {
    const map = loadedMap();
    map.addSprite('old', 'https://example.com/old');
    map.setStyle('https://example.com/next/style.json');
    map.addSprite('during', 'https://example.com/during');
    map.swaps[0].options.transformStyle({}, { sprite: 'icons', sources: {}, layers: [] });
    expect(map.getSprite()).toEqual([{ id: 'default', url: 'https://example.com/next/icons' }, { id: 'during', url: 'https://example.com/during' }]);
  });

  it('読み込み中に消えたシートのアイコンは登録しない', async () => {
    const map = loadedMap();
    map.addSprite('lab', 'https://example.com/lab');
    map.removeSprite('lab');
    await flush();
    expect(map.hasImage('lab:cafe')).toBe(false);
  });

  it('removeSprite は足したアイコンも消す', async () => {
    const map = loadedMap();
    map.addSprite('lab', 'https://example.com/lab');
    await flush();
    map.removeSprite('lab');
    expect(map.hasImage('lab:cafe')).toBe(false);
  });

  it('addOsmSprite は setStyle を呼ばずにシートを足す', () => {
    const map = loadedMap();
    addOsmSprite(map, { lab: 'https://example.com/lab' }, {});
    addOsmSprite(map, { lab: 'https://example.com/lab' }, {});
    expect(map.swaps).toHaveLength(0);
    expect(map.getSprite().filter((s: any) => s.id === 'lab')).toHaveLength(1);
  });

  it('loadImage は callback を渡すと callback で返す', async () => {
    const cb = jest.fn();
    loadedMap().loadImage('https://example.com/a.png', cb);
    await flush();
    expect(cb).toHaveBeenCalledWith(null, 'image');
  });
});
