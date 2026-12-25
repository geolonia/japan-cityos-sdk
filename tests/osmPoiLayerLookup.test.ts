jest.mock('maplibre-gl', () => ({ __esModule: true, default: {} }));
jest.mock('@geolonia/maps-core', () => ({
  __esModule: true,
  GeoloniaMap: class {},
  keyring: { setApiKey: jest.fn(), setStage: jest.fn() },
}));
jest.mock('@geolonia/maps-core/css', () => ({}), { virtual: true });
jest.mock('@geolonia/normalize-japanese-addresses', () => ({ normalize: jest.fn() }));

import { GeoloniaMap } from '../src/index';
import { getOSMLayerConfig } from '../src/utils/osmStyles';
import { toOsmLayerNameType } from '../src/utils/osmPoiUtils';

const LAYER = 'レストラン';

describe('OSM POI レイヤーの有無の判定（ES モジュールとして読み込んだ状態）', () => {
  let map: any;
  let ids: Set<string>;

  beforeEach(() => {
    ids = new Set(getOSMLayerConfig(toOsmLayerNameType(LAYER)!, '').map((layer) => layer.id));
    map = Object.create(GeoloniaMap.prototype);
    map.getLayer = (id: string) => (ids.has(id) ? { id } : undefined);
    map.removeLayer = (id: string) => { ids.delete(id); };
  });

  it('hasLayer は、存在するレイヤーIDの配列を返す', () => {
    expect(map.hasLayer(LAYER)).toEqual([...ids]);
    expect(map.hasLayer(LAYER).length).toBeGreaterThan(0);
  });

  it('hasLayer は、存在しないときに空配列を返す', () => {
    ids.clear();
    expect(map.hasLayer(LAYER)).toEqual([]);
    expect(map.hasLayer('admin-boundary-13101')).toEqual([]);
  });

  it('removeOsmPoi は、表示中のレイヤーを消したときだけ true を返す', () => {
    expect(map.removeOsmPoi(LAYER)).toBe(true);
    expect(map.removeOsmPoi(LAYER)).toBe(false);
  });
});
