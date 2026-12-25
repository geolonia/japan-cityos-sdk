/// <reference path="./machgl.d.ts" />
/**
 * `maplibre-gl` の代わりに使う、MachGL の公開クラスの一覧。
 * MachGL 版のビルドで `maplibre-gl` の import がこのファイルに差し替わる。
 * `window.geolonia.japan` に代入され、あとから Map などが上書きされるので、書き換えられるオブジェクトにする。
 * engine は、使う側が MapLibre 版と見分けるための印。
 */
import * as MachGL from 'machgl';
import 'machgl/bld';

const machgl: { [key: string]: any } = { ...MachGL, engine: 'machgl' };

export default machgl;
