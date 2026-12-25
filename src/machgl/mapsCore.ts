/// <reference path="./machgl.d.ts" />
/**
 * `@geolonia/maps-core` の代わりに使う、MachGL の地図。
 * MachGL 版のビルドで `@geolonia/maps-core` の import がこのファイルに差し替わる。
 */
import { Map as MachglMap } from 'machgl';
import { absoluteUrl, loadSheetImages, SpriteSheet, toSpriteSheets } from './spriteSheets';

/** addSprite で足したシート。images は登録した画像の名前。 */
type AddedSheet = SpriteSheet & { images: string[] };

class Keyring {
  apiKey = '';
  stage = 'v1';
  setApiKey(key: string) { this.apiKey = key; }
  setStage(stage: string) { this.stage = stage; }
}

export const keyring = new Keyring();

export class GeoloniaMap extends (MachglMap as { new (options: any): any }) {
  constructor(options: any) {
    const holder: { map?: GeoloniaMap } = {};
    const { style, transformStyle } = options;
    super({
      ...options,
      apiKey: options.apiKey || keyring.apiKey,
      // maps-core は attributionControl の値に関わらず、開いた状態の出典を出す。
      attributionControl: options.attributionControl || { compact: false },
      transformStyle: (previous: any, next: any) => {
        const applied = transformStyle ? transformStyle(previous, next) : next;
        holder.map?.adoptStyle(applied, style, []);
        return applied;
      },
    });
    holder.map = this;
    this.addedSheets = [];
    this.styleSheets = [];
    this.getContainer().classList.add('maplibregl-map');
  }

  /** 適用するスタイルの sprite と glyphs を控える。dropped はこのスタイルと入れ替わりに消えるシート。 */
  private adoptStyle(applied: any, source: unknown, dropped: AddedSheet[]) {
    const base = typeof source === 'string' ? absoluteUrl(source, location.href) : location.href;
    this.styleSheets = toSpriteSheets(applied?.sprite, base);
    this.styleGlyphs = applied?.glyphs;
    this.addedSheets = this.addedSheets.filter((s: AddedSheet) => !dropped.includes(s));
  }

  /** MachGL の getStyle() に無い sprite と glyphs を足す。 */
  getStyle() {
    const style = super.getStyle();
    const sheets = this.getSprite();
    if (sheets.length) { style.sprite = sheets; }
    if (this.styleGlyphs) { style.glyphs = this.styleGlyphs; }
    return style;
  }

  setStyle(style: any, options: any = {}) {
    if (style === null) {
      this.styleSheets = [];
      this.addedSheets = [];
      this.styleGlyphs = undefined;
      return super.setStyle(null, options);
    }
    const dropped = [...this.addedSheets];
    return super.setStyle(style, {
      ...options,
      transformStyle: (previous: any, next: any) => {
        const applied = options.transformStyle ? options.transformStyle(previous, next) : next;
        this.adoptStyle(applied, style, dropped);
        return applied;
      },
    });
  }

  /** 地図にあるスプライトシートの一覧 */
  getSprite(): SpriteSheet[] {
    return [...(this.styleSheets ?? []), ...(this.addedSheets ?? [])].map(({ id, url }: SpriteSheet) => ({ id, url }));
  }

  /** スタイルを読み直さずにスプライトシートを足す。アイコンは「id:アイコン名」で使う。 */
  addSprite(id: string, url: string) {
    if (this.getSprite().some(s => s.id === id)) {
      this.fire('error', { error: new Error(`Sprite "${id}" already exists.`) });
      return this;
    }
    const sheet: AddedSheet = { id, url: absoluteUrl(url, location.href), images: [] };
    this.addedSheets.push(sheet);
    loadSheetImages(sheet).then(images => {
      if (!this.addedSheets.includes(sheet)) { return; }
      images.forEach(({ name, image, options }) => {
        if (this.hasImage(name)) { return; }
        this.addImage(name, image, options);
        sheet.images.push(name);
      });
    }).catch(error => {
      if (!this.addedSheets.includes(sheet)) { return; }
      this.addedSheets = this.addedSheets.filter((s: AddedSheet) => s !== sheet);
      this.fire('error', { error });
    });
    return this;
  }

  removeSprite(id: string) {
    this.addedSheets.filter((s: AddedSheet) => s.id === id)
      .forEach((s: AddedSheet) => s.images.forEach(name => this.removeImage(name)));
    this.addedSheets = this.addedSheets.filter((s: AddedSheet) => s.id !== id);
    this.styleSheets = this.styleSheets.filter((s: SpriteSheet) => s.id !== id);
    return this;
  }

  /** シートが id で登録されていなければ足す。 */
  ensureSpriteSheet(id: string, url: string) {
    if (!this.getSprite().some(s => s.id === id)) { this.addSprite(id, url); }
  }

  /** callback を渡すと、Promise の代わりに callback で結果を返す。 */
  loadImage(url: string, callback?: (error?: Error | null, image?: any) => void) {
    const promise = super.loadImage(url);
    if (!callback) { return promise; }
    promise.then((res: any) => callback(null, res.data), (error: Error) => callback(error));
  }
}
