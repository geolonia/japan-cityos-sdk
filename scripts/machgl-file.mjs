/**
 * MachGL 版のビルドに使うファイル（name は machgl.json のキー）の場所を返す。
 * 環境変数 MACHGL_FILE（machgl.js の場所）があれば、同じディレクトリの <name>.js を使う。machgl だけは MACHGL_FILE そのもの。
 * なければ machgl.json の URL から取得して integrity（sha384）を確かめる。
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export async function machglFile(name) {
  const local = process.env.MACHGL_FILE;
  if (local) { return name === 'machgl' ? path.resolve(local) : path.resolve(path.dirname(local), `${name}.js`); }
  const { url, integrity } = JSON.parse(fs.readFileSync('machgl.json', 'utf8'))[name];
  const res = await fetch(url);
  if (!res.ok) { throw new Error(`MachGL の取得に失敗しました: HTTP ${res.status} ${url}`); }
  const body = Buffer.from(await res.arrayBuffer());
  const actual = `sha384-${createHash('sha384').update(body).digest('base64')}`;
  if (actual !== integrity) { throw new Error(`MachGL の integrity が一致しません: ${url}\n  machgl.json: ${integrity}\n  取得した値: ${actual}`); }
  const file = path.resolve(`node_modules/.cache/machgl/${name}.mjs`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
  return file;
}
