/** スプライトシートの 1 アイコン分の情報（スプライト JSON の値） */
type SpriteIcon = {
  x: number;
  y: number;
  width: number;
  height: number;
  pixelRatio?: number;
  sdf?: boolean;
  stretchX?: [number, number][];
  stretchY?: [number, number][];
  content?: [number, number, number, number];
};

export type SpriteSheet = { id: string; url: string };

export type SheetImage = { name: string; image: ImageData; options: { [key: string]: any } };

/** スタイルの sprite（URL の文字列、または id と url の配列）を配列にそろえる。base は相対 URL の基準。 */
export function toSpriteSheets(sprite: unknown, base: string): SpriteSheet[] {
  if (!sprite) { return []; }
  const list = typeof sprite === 'string' ? [{ id: 'default', url: sprite }] : Array.isArray(sprite) ? sprite : [sprite];
  return list
    .filter((s: any) => s && typeof s.id === 'string' && typeof s.url === 'string')
    .map((s: any) => ({ id: s.id, url: absoluteUrl(s.url, base) }));
}

/** 相対 URL を絶対 URL にする。{ } を含む URL の { } はそのまま残す。 */
export function absoluteUrl(url: string, base: string): string {
  try {
    return new URL(url, base).href.replace(/%7B/gi, '{').replace(/%7D/gi, '}');
  } catch {
    return url;
  }
}

/** スプライトの URL に @2x と拡張子を付ける。クエリはそのまま残す。 */
export function spriteFileUrl(url: string, ratio: '' | '@2x', ext: '.json' | '.png'): string {
  const at = url.indexOf('?');
  return at === -1 ? `${url}${ratio}${ext}` : `${url.slice(0, at)}${ratio}${ext}${url.slice(at)}`;
}

/** 地図に登録する画像の名前。default のシートは接頭辞を付けない。 */
export function sheetImageName(id: string, icon: string): string {
  return id === 'default' ? icon : `${id}:${icon}`;
}

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) { throw new Error(`Failed to load sprite: HTTP ${res.status} ${url}`); }
  return res;
}

/** スプライトシートを読み込み、アイコンごとの画像に切り分ける。 */
export async function loadSheetImages(sheet: SpriteSheet): Promise<SheetImage[]> {
  const ratio = window.devicePixelRatio > 1 ? '@2x' : '';
  const [icons, bitmap] = await Promise.all([
    fetchOk(spriteFileUrl(sheet.url, ratio, '.json')).then(r => r.json() as Promise<Record<string, SpriteIcon>>),
    fetchOk(spriteFileUrl(sheet.url, ratio, '.png')).then(r => r.blob()).then(b => createImageBitmap(b)),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return Object.entries(icons)
    .filter(([, icon]) => icon.width > 0 && icon.height > 0)
    .map(([name, icon]) => {
      const { x, y, width, height, pixelRatio = 1, sdf, stretchX, stretchY, content } = icon;
      return {
        name: sheetImageName(sheet.id, name),
        image: ctx.getImageData(x, y, width, height),
        options: { pixelRatio, sdf: !!sdf, ...(stretchX && { stretchX }), ...(stretchY && { stretchY }), ...(content && { content }) },
      };
    });
}
