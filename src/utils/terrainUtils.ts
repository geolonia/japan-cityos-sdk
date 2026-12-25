import maplibregl from 'maplibre-gl';

export const TERRAIN_SOURCE_ID = "dem";
export const HILLSHADE_LAYER_ID = "hillshading";

/**
 * DEMソースを追加する
 */
export function addTerrainSource(map: maplibregl.Map, apiKey: string) {
  if (!map.getSource(TERRAIN_SOURCE_ID)) {
    map.addSource(TERRAIN_SOURCE_ID, {
      type: "raster-dem",
      url: `https://tileserver.geolonia.com/gsi-dem/tiles.json?key=${apiKey}`
    });
  }
}

/**
 * hillshadeレイヤーを追加する
 */
export function addHillshadeLayer(map: maplibregl.Map) {
  if (!map.getLayer(HILLSHADE_LAYER_ID)) {
    map.addLayer({
      id: HILLSHADE_LAYER_ID,
      type: "hillshade",
      source: TERRAIN_SOURCE_ID,
      paint: {
        "hillshade-exaggeration": 0.5,
        "hillshade-shadow-color": "rgba(71, 59, 36, 0.1)"
      }
    });
  }
}

/**
 * 背景地図の切り替えをまたいで、3D地形と陰影を復元する。
 * 切り替え前の DEM タイルは引き継がず、新しいスタイルに DEM ソースを追加し直す。
 * 切り替えが完了する前に次の切り替えが始まっても、最後に適用されたスタイルで復元する。
 */
export class TerrainRestorer {
  private pending: { exaggeration: number } | null = null;

  constructor(private readonly map: maplibregl.Map) {}

  /** スタイル切り替えの直前に呼ぶ。地形の設定を控えて、地形を外す。 */
  suspend() {
    if (this.capture()) {
      this.map.setTerrain(null);
    }
  }

  /** 新しいスタイルが適用されるとき（transformStyle の中）に呼ぶ。適用後の復元を予約する。 */
  scheduleRestore(apiKey: string) {
    this.capture();
    if (!this.pending) { return; }
    // styledata はスタイルの適用途中でも発火するので、適用の処理が終わってから復元する
    this.map.once('styledata', () => queueMicrotask(() => this.restore(apiKey)));
  }

  /** 復元の予約を取り消す。 */
  cancel() {
    this.pending = null;
  }

  private capture(): boolean {
    const terrain = this.map.getTerrain();
    if (!terrain) { return false; }
    this.pending = { exaggeration: terrain.exaggeration ?? 1 };
    return true;
  }

  private restore(apiKey: string) {
    if (!this.pending) { return; }
    const { exaggeration } = this.pending;
    this.pending = null;
    addTerrainSource(this.map, apiKey);
    if (this.map.getLayer(HILLSHADE_LAYER_ID)) {
      this.map.removeLayer(HILLSHADE_LAYER_ID);
    }
    addHillshadeLayer(this.map);
    this.map.setTerrain({ source: TERRAIN_SOURCE_ID, exaggeration });
  }
}
