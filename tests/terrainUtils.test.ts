import maplibregl from 'maplibre-gl';
import { addTerrainSource, addHillshadeLayer, TERRAIN_SOURCE_ID, HILLSHADE_LAYER_ID, TerrainRestorer } from '../src/utils/terrainUtils';

describe('terrainUtils', () => {
  let map: any;

  beforeEach(() => {
    map = {
      sources: {},
      layers: {},
      addSource: jest.fn((id, src) => { map.sources[id] = src; }),
      getSource: jest.fn((id) => map.sources[id]),
      addLayer: jest.fn((layer) => { map.layers[layer.id] = layer; }),
      getLayer: jest.fn((id) => map.layers[id]),
    };
  });

  it('addTerrainSource: DEMソースがなければ追加', () => {
    addTerrainSource(map, 'test-key');
    expect(map.addSource).toHaveBeenCalledWith(TERRAIN_SOURCE_ID, expect.objectContaining({ type: 'raster-dem' }));
    expect(map.sources[TERRAIN_SOURCE_ID].url).toContain('test-key');
  });

  it('addTerrainSource: 既存ソースがあれば追加しない', () => {
    map.sources[TERRAIN_SOURCE_ID] = { type: 'raster-dem' };
    addTerrainSource(map, 'test-key');
    expect(map.addSource).not.toHaveBeenCalled();
  });

  it('addHillshadeLayer: hillshadeレイヤーがなければ追加', () => {
    addHillshadeLayer(map);
    expect(map.addLayer).toHaveBeenCalledWith(expect.objectContaining({ id: HILLSHADE_LAYER_ID, type: 'hillshade' }));
  });

  it('addHillshadeLayer: 既存レイヤーがあれば追加しない', () => {
    map.layers[HILLSHADE_LAYER_ID] = { id: HILLSHADE_LAYER_ID };
    addHillshadeLayer(map);
    expect(map.addLayer).not.toHaveBeenCalled();
  });
});

describe('TerrainRestorer（背景地図の切り替えをまたぐ3D地形の復元）', () => {
  let map: any;
  let restorer: TerrainRestorer;
  let handlers: Array<() => void>;

  /** 新しいスタイルの適用。DEM ソースと陰影は引き継がれず消える。 */
  const applyStyle = async () => {
    restorer.scheduleRestore('test-key');
    map.sources = {};
    map.layers = {};
    map.terrain = null;
    await fireStyledata();
  };
  const fireStyledata = async () => {
    handlers.splice(0).forEach((handler) => handler());
    await Promise.resolve();
  };

  beforeEach(() => {
    handlers = [];
    map = {
      sources: { [TERRAIN_SOURCE_ID]: {} },
      layers: { [HILLSHADE_LAYER_ID]: {} },
      terrain: { source: TERRAIN_SOURCE_ID, exaggeration: 2 },
      addSource: (id: string, src: any) => { map.sources[id] = src; },
      getSource: (id: string) => map.sources[id],
      addLayer: (layer: any) => { map.layers[layer.id] = layer; },
      getLayer: (id: string) => map.layers[id],
      removeLayer: (id: string) => { delete map.layers[id]; },
      getTerrain: () => map.terrain,
      setTerrain: (terrain: any) => { map.terrain = terrain; },
      once: (_type: string, handler: () => void) => { handlers.push(handler); },
    };
    restorer = new TerrainRestorer(map);
  });

  it('切り替え後に、高さの倍率を保って地形と陰影を復元する', async () => {
    restorer.suspend();
    expect(map.terrain).toBeNull();
    await applyStyle();
    expect(map.terrain).toEqual({ source: TERRAIN_SOURCE_ID, exaggeration: 2 });
    expect(map.layers[HILLSHADE_LAYER_ID]).toBeDefined();
  });

  it('新しいスタイルが適用される前の styledata では復元しない', async () => {
    restorer.suspend();
    await fireStyledata();
    expect(map.terrain).toBeNull();
  });

  it('続けて2回切り替えても、最後のスタイルで地形と陰影を復元する', async () => {
    restorer.suspend();
    restorer.suspend();
    await applyStyle();
    await applyStyle();
    expect(map.terrain).toEqual({ source: TERRAIN_SOURCE_ID, exaggeration: 2 });
    expect(map.layers[HILLSHADE_LAYER_ID]).toBeDefined();
  });

  it('切り替え中に取り消したら復元しない', async () => {
    restorer.suspend();
    restorer.cancel();
    await applyStyle();
    expect(map.terrain).toBeNull();
    expect(map.layers[HILLSHADE_LAYER_ID]).toBeUndefined();
  });

  it('3D地形が無効なら、切り替えても有効にしない', async () => {
    map.terrain = null;
    restorer.suspend();
    await applyStyle();
    expect(map.terrain).toBeNull();
  });
});
