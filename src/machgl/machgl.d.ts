/** ビルド時に scripts/machgl-file.mjs が決めるファイルへ解決される。 */
declare module 'machgl' {
  export const Map: any;
  const all: any;
  export default all;
}

/** 読み込むと、スタイルの bld ソースとレイヤー（3D の建物）を描けるようになる。 */
declare module 'machgl/bld' {}
