/// <reference path="./machgl.d.ts" />
/**
 * `maplibre-gl` の代わりに使う、MachGL の公開クラスの一覧。
 * MachGL 版のビルドで `maplibre-gl` の import がこのファイルに差し替わる。
 * `window.geolonia.japan` に代入され、あとから Map などが上書きされるので、書き換えられるオブジェクトにする。
 */
import * as MachGL from 'machgl';

const machgl: { [key: string]: any } = { ...MachGL };

export default machgl;
