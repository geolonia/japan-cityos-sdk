# Japan Maps SDK

日本向け地図表示 SDK。MapLibre GL JS ベースの `@geolonia/maps-core` を拡張し、GeoJSON / CSV データの表示、OSM POI、ハザードマップ、国土数値情報、3D 地形などの機能を提供する。

**デモ:** [https://geolonia.github.io/japan-cityos-sdk/](https://geolonia.github.io/japan-cityos-sdk/)

**CDN:**
```
https://geolonia.github.io/japan-cityos-sdk/index.js
```

## クイックスタート

```html
<div id="map" style="width: 100%; height: 400px;"></div>
<script src="https://geolonia.github.io/japan-cityos-sdk/index.js?api-key=YOUR-API-KEY"></script>
<script>
const map = new geolonia.japan.Map({
  lngLat: [139.6917, 35.6895],
  zoom: 12,
});
</script>
```

### CSV データの読み込み

```javascript
map.loadCSV(url, 'layer-name', { 'marker-color': '#eba037' });
```

### GeoJSON データの読み込み

```javascript
map.loadGeojson(geojson, 'layer-name', {
  'marker-symbol': 'chizubouken-lab:cafe',
});
```

## MachGL で描画する版

`src/index.ts` はそのままで、地図の土台だけを [MachGL](https://geolonia.github.io/machgl/) に差し替えた版をビルドできる。使い方（`geolonia.japan.Map` など）は同じ。

```bash
npm run build:machgl                                  # machgl.json に書いた版の MachGL を取得してビルド
MACHGL_FILE=/path/to/machgl.js npm run build:machgl   # 手元の MachGL でビルド
```

出力は `dist-machgl/api.js`（git 管理外）。`docs/` と CDN には公開されない。

`MACHGL_FILE` を使うときは、同じディレクトリに `bld.js` も置く。

今の版との違い:

- `bld` ソースと `bld` レイヤー（PLATEAU の 3D 建物）を使える
- WebGL2 が使えないブラウザでは動かない
- 文字とアイコンは、あとから重ねた面や線よりも常に手前に出る
- `color-relief` レイヤーは、MachGL v0.1.1 では使えない（次の版から使える予定）
- `getFreeCameraOptions` など、MapLibre GL JS だけにあるメソッドは使えない

## ディレクトリ構成

```
japan-cityos-sdk/
│
├── src/                        ソースコード
│   ├── index.ts               エントリポイント（GeoloniaMap クラス定義）
│   ├── constants.ts           デフォルト色・サイズなどの定数
│   ├── types.ts               型定義（OsmLayerNameType）
│   ├── setFillStyle.ts        ポリゴンスタイル設定
│   ├── toQueryBox.ts          座標→ピクセルクエリ変換
│   └── utils/                 ユーティリティモジュール群
│       ├── mapUtils.ts            コア操作（CSV変換, レイヤー管理, APIキー解析）
│       ├── geojsonUtils.ts        GeoJSON パース・ジオメトリ型検出
│       ├── geometryUtils.ts       地理座標計算（距離, 方位角, 最近点）
│       ├── sourceUtils.ts         GeoJSON ソース追加・更新
│       ├── layerUtils.ts          レイヤー追加・更新
│       ├── layerConfig.ts         レイヤー構成テンプレート
│       ├── createLayer.ts         レイヤーファクトリ関数
│       ├── circleStyleUtils.ts    サークルスタイル操作
│       ├── lineStyleUtils.ts      ラインスタイル操作
│       ├── baseMapStyleUtils.ts   背景地図スタイル URL 定義
│       ├── spriteUtils.ts         スプライトシート（アイコン）管理
│       ├── osmPoiUtils.ts         OSM POI レイヤー管理
│       ├── osmStyles.ts           OSM レイヤーのスタイル定義
│       ├── hazardmapUtils.ts      ハザードマップ（12種類）
│       ├── nationalLandNumericalInformationUtils.ts
│       │                          国土数値情報データ（8種類）
│       ├── tottoriDataUtils.ts    鳥取県スマートシティデータ
│       ├── terrainUtils.ts        3D 地形・DEM 表示
│       ├── japaneseAdminsUtils.ts 行政区域境界 GeoJSON 取得
│       ├── resolveLatLng.ts       住所→座標変換
│       └── fetchJson.ts           HTTP JSON フェッチ
│
├── tests/                      テストスイート（41ファイル, 230テスト）
│   ├── __mocks__/             モックユーティリティ
│   └── *.test.ts              各ユーティリティのテスト
│
├── public/
│   └── index.html             デモページ（HTML テンプレート）
│
├── docs/                       ビルド出力（GitHub Pages 公開ディレクトリ）
│   ├── index.js               UMD バンドル
│   ├── index.js.map           ソースマップ
│   └── index.html             デモページ（public/ からコピー）
│
├── documentation/              プロジェクトドキュメント
│   ├── getting-started.md     導入ガイド・基本的な使い方
│   ├── api-reference.md       GeoloniaMap クラスの全 API リファレンス
│   ├── data-sources.md        利用可能なデータソース一覧と使い方
│   ├── architecture.md        アーキテクチャ・ビルド・ディレクトリ構造
│   └── utilities.md           ユーティリティ関数の詳細リファレンス
│
├── rollup.config.mjs          Rollup ビルド設定
├── tsconfig.json              TypeScript 設定
├── jest.config.js             Jest テスト設定
└── package.json               パッケージ情報・npm スクリプト
```

## 行政区画境界データの表示

日本の市区町村の境界データ（[Geolonia japanese-admins](https://github.com/geolonia/japanese-admins)）を地図上に表示できます。

### 基本的な使い方

```javascript
const { fetchAdminBoundary, addAdminBoundarySource, addAdminBoundaryLayer } = window.geolonia.japan;

// 市区町村コード（5桁）で境界データを取得
const geojson = await fetchAdminBoundary('13101'); // 東京都千代田区

if (geojson) {
  // ソースを追加
  addAdminBoundarySource(map, '13101', geojson);

  // レイヤーを追加（デフォルトスタイル）
  addAdminBoundaryLayer(map, '13101');
}
```

### スタイルのカスタマイズ

境界の色、透明度、線の太さをカスタマイズできます。

```javascript
// カスタムスタイルで表示
addAdminBoundaryLayer(map, '13101', {
  fillColor: '#ff0000',      // 塗りつぶしの色
  fillOpacity: 0.3,          // 塗りつぶしの透明度（0〜1）
  lineColor: '#ff0000',      // 境界線の色
  lineWidth: 3,              // 境界線の太さ
  lineOpacity: 1             // 境界線の透明度（0〜1）
});
```

### レイヤーの削除

```javascript
const { removeAdminBoundaryLayer } = window.geolonia.japan;

// レイヤーを削除
removeAdminBoundaryLayer(map, '13101');
```

### 市区町村コードについて

市区町村コードは5桁の数字で指定します。

- 例: `01101` - 北海道札幌市中央区
- 例: `13101` - 東京都千代田区
- 例: `27127` - 大阪府大阪市北区
- 例: `40131` - 福岡県福岡市中央区

市区町村コードは[総務省の全国地方公共団体コード](https://www.soumu.go.jp/denshijiti/code.html)に準拠しています。

### デモページ

動作例は `public/admin-boundary-demo.html` にあります。`npm run build` のあと `npm start` を実行し、`/admin-boundary-demo.html` を開いてください。

## npm スクリプト

| コマンド | 説明 |
|---------|------|
| `npm run build` | `docs/` にバンドルをビルド |
| `npm test` | Jest テストを実行 |
| `npm start` | `docs/` をローカルサーバーで配信 |

## 主な機能

| 機能 | 説明 | 詳細 |
|------|------|------|
| 地図表示 | MapLibre GL ベースの地図描画 | [getting-started.md](documentation/getting-started.md) |
| CSV / GeoJSON | データ読み込みとスタイル指定 | [api-reference.md](documentation/api-reference.md) |
| OSM POI | 16 種類の OpenStreetMap 地物表示 | [data-sources.md](documentation/data-sources.md) |
| ハザードマップ | 洪水・津波等 12 種類の防災データ | [data-sources.md](documentation/data-sources.md) |
| 国土数値情報 | 学区・医療機関等 8 種類の公共データ | [data-sources.md](documentation/data-sources.md) |
| 3D 地形 | DEM + 陰影起伏による立体表示 | [api-reference.md](documentation/api-reference.md) |
| スタイル変更 | サークル・ライン・ポリゴンの動的スタイリング | [api-reference.md](documentation/api-reference.md) |
| 座標計算 | 距離・方位角・最近点のジオメトリ計算 | [utilities.md](documentation/utilities.md) |
| 住所検索 | 都道府県・市区町村名から中心座標を取得 | [api-reference.md](documentation/api-reference.md) |

## ドキュメント

- **[導入ガイド](documentation/getting-started.md)** — CDN 利用方法、地図の作成、データ読み込みの基本
- **[API リファレンス](documentation/api-reference.md)** — GeoloniaMap クラスの全メソッド・プロパティ
- **[データソース](documentation/data-sources.md)** — OSM POI、ハザードマップ、国土数値情報等の一覧と使い方
- **[アーキテクチャ](documentation/architecture.md)** — 技術スタック、ビルドプロセス、クラス設計
- **[ユーティリティ](documentation/utilities.md)** — 座標計算、GeoJSON パース等の関数リファレンス

## ライセンス

MIT
