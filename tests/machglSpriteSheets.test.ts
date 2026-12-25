import { absoluteUrl, sheetImageName, spriteFileUrl, toSpriteSheets } from '../src/machgl/spriteSheets';

describe('MachGL 版のスプライトシート', () => {
  it('URL だけの sprite は default のシートとして扱う', () => {
    expect(toSpriteSheets('https://example.com/a/sprite', 'https://example.com/')).toEqual([{ id: 'default', url: 'https://example.com/a/sprite' }]);
  });

  it('配列の sprite は id を保ち、相対 URL をスタイルの場所から解決する', () => {
    expect(toSpriteSheets([{ id: 'x', url: '../s/icons' }], 'https://example.com/styles/style.json')).toEqual([{ id: 'x', url: 'https://example.com/s/icons' }]);
  });

  it('sprite が無い・形が違うときは空にする', () => {
    expect(toSpriteSheets(undefined, 'https://example.com/')).toEqual([]);
    expect(toSpriteSheets([{ id: 'x' }], 'https://example.com/')).toEqual([]);
  });

  it('相対 URL を解決しても { } のテンプレートを残す', () => {
    expect(absoluteUrl('fonts/{fontstack}/{range}.pbf', 'https://example.com/')).toBe('https://example.com/fonts/{fontstack}/{range}.pbf');
  });

  it('クエリの前に倍率と拡張子を付ける', () => {
    expect(spriteFileUrl('https://example.com/sprite?sheet=a', '@2x', '.png')).toBe('https://example.com/sprite@2x.png?sheet=a');
    expect(spriteFileUrl('https://example.com/sprite', '', '.json')).toBe('https://example.com/sprite.json');
  });

  it('default 以外のシートはシート名を付けて登録する', () => {
    expect(sheetImageName('default', 'cafe')).toBe('cafe');
    expect(sheetImageName('chizubouken-lab', 'cafe')).toBe('chizubouken-lab:cafe');
  });
});
