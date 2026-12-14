import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const rules = require(join(root, 'parts-rules.js'));

function loadStudioPartsApi() {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const main = scripts.find((s) => s.includes('const STD_PARTS') && s.includes('const PRODUCTS'));
  assert.ok(main, 'inline studio script not found');

  // PRODUCTS 初期化に必要な最小限だけを切り出す（DOM／state に依存する後半は捨てる）
  const cut = main.indexOf('function stackSackBottomOutline');
  assert.ok(cut > 0);
  const prelude = main.slice(0, cut);
  // canProduct / cookerProduct / stackSackProduct まで含めるため、PRODUCTS 配列の閉じまで探すのは難しい。
  // 代わりにヘルパー定義だけを評価する。
  const helpersStart = prelude.indexOf('const STD_PARTS');
  const helpersEnd = prelude.indexOf('const CAN =');
  const helperSrc = prelude.slice(helpersStart, helpersEnd);

  const sandbox = {
    withNoneOption: rules.withNoneOption,
    orderedPartsForProduct: rules.orderedPartsForProduct,
    isNoneColor: rules.isNoneColor,
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(helperSrc + '\n;this.__api = { STD_PARTS, THREAD, zipperParts, drawcordParts, trayParts, tpuPart };', sandbox);
  return sandbox.__api;
}

test('zipper / drawcord / tray のパーツキー順と「なし」位置', () => {
  const api = loadStudioPartsApi();
  const keys = (parts) => Array.from(parts, (p) => String(p.key));
  assert.deepEqual(keys(api.zipperParts()), ['tape', 'slider', 'cord', 'thread', 'tpu']);
  assert.deepEqual(keys(api.drawcordParts()), ['cord', 'thread', 'tpu']);
  assert.deepEqual(keys(api.trayParts()), ['snap', 'thread']);

  const cord = api.STD_PARTS.find((p) => p.key === 'cord');
  assert.equal(String(cord.colors[0].name), 'ブラック');
  assert.ok(rules.isNoneColor(cord.colors.at(-1)));
  assert.equal(Array.from(cord.colors).filter((c) => rules.isNoneColor(c)).length, 1);

  const tpu = api.tpuPart();
  // 初期は空。在庫読込後に withNoneOption される想定
  assert.equal(Array.from(tpu.colors).length, 0);
  const loaded = rules.withNoneOption([{ name: 'グレー', hex: '#888' }]);
  assert.equal(loaded[0].name, 'グレー');
  assert.ok(rules.isNoneColor(loaded.at(-1)));
});

test('価格にパーツ色は影響しない（なしでも追加料金なし）ことの規約コメント', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  // 色選択は state.colors のインデックスのみ。価格関数は素材／サイズ系のみ。
  assert.match(html, /function stackPrice/);
  assert.doesNotMatch(html, /stackPrice[\s\S]{0,200}colors\.(cord|tpu)/);
});
