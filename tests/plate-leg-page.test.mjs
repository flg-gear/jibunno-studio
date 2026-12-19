import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('プレートレッグ商品ページとBASE用テキストが存在する', () => {
  const page = readFileSync(join(root, 'products/plate-leg.html'), 'utf8');
  const base = readFileSync(join(root, 'products/plate-leg-base.txt'), 'utf8');
  assert.match(page, /プレートレッグ\s*<br>[\s\S]*?ジブンノシリーズ|プレートレッグ \/ ジブンノシリーズ/);
  assert.match(page, /FR-CFP 120/);
  assert.match(page, /FR-CFP 240/);
  assert.match(page, /Ti Plank B5/);
  assert.match(page, /TAKE A HIKE/);
  assert.match(page, /\?item=FIELDLEG_CUSTOM/);
  assert.match(page, /¥2,900/);
  assert.match(page, /plate-leg-main\.png/);
  assert.match(page, /3Dプリント強化樹脂/);
  assert.match(page, /shop\.flg-gear\.jp\/items\/169376196/);
  assert.match(page, /【注意事項】/);
  assert.match(page, /撮影用小物や使用例の小物は付属しません/);
  assert.doesNotMatch(page, /簡易梱包/);
  assert.match(base, /3Dプリント強化樹脂/);
  assert.match(base, /【注意事項】/);
  assert.match(base, /撮影用小物や使用例の小物は付属しません/);
  assert.doesNotMatch(base, /簡易梱包/);
  assert.match(base, /デザイン受付番号/);
  assert.match(base, /FIELDLEG_CUSTOM/);
});

test('デザインスタジオの商品名がプレートレッグに統一されている', () => {
  const html = readFileSync(join(root, 'studio-catalog.js'), 'utf8');
  assert.match(html, /id:'FIELDLEG_CUSTOM'[\s\S]*?name:'プレートレッグ'/);
  assert.match(html, /正式名称：プレートレッグ \/ ジブンノシリーズ/);
  assert.doesNotMatch(html, /name:'ジブンノ カスタムプレート用レッグ'/);
  assert.doesNotMatch(html, /正式名称：ジブンノシリーズ プレートレッグ/);
  assert.match(html, /products\/plate-leg\.html/);
  assert.match(html, /plate-leg-main\.png/);
  assert.match(html, /id:'FIELDLEG_CUSTOM'[\s\S]*?url:'https:\/\/shop\.flg-gear\.jp\/items\/169376196'/);
});
