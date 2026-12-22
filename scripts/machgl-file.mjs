/**
 * MachGL 版のビルドに使う machgl.js の場所を返す。
 * 環境変数 MACHGL_FILE があればそのファイル、なければ machgl.json の URL から取得して integrity（sha384）を確かめる。
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export async function machglFile() {
  if (process.env.MACHGL_FILE) { return path.resolve(process.env.MACHGL_FILE); }
  const { url, integrity } = JSON.parse(fs.readFileSync('machgl.json', 'utf8'));
  const res = await fetch(url);
  if (!res.ok) { throw new Error(`MachGL の取得に失敗しました: HTTP ${res.status} ${url}`); }
  const body = Buffer.from(await res.arrayBuffer());
  const actual = `sha384-${createHash('sha384').update(body).digest('base64')}`;
  if (actual !== integrity) { throw new Error(`MachGL の integrity が一致しません: ${url}\n  machgl.json: ${integrity}\n  取得した値: ${actual}`); }
  const file = path.resolve('node_modules/.cache/machgl/machgl.mjs');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
  return file;
}
