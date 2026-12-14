import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const rules = require(join(root, 'parts-rules.js'));

test('「なし」は末尾に1つだけ付き、標準色インデックスをずらさない', () => {
  const colors = [{ name: 'ブラック', hex: '#000' }, { name: 'ホワイト', hex: '#fff' }];
  const withNone = rules.withNoneOption(colors);
  assert.equal(withNone[0].name, 'ブラック');
  assert.equal(withNone.at(-1).name, 'なし');
  assert.equal(withNone.filter((c) => rules.isNoneColor(c)).length, 1);
  assert.equal(rules.withNoneOption(withNone).filter((c) => rules.isNoneColor(c)).length, 1);
});

test('商品ファミリーごとの並び順が定義どおり', () => {
  assert.deepEqual(rules.expectedPartKeys('zipper'), ['tape', 'slider', 'cord', 'thread', 'tpu']);
  assert.deepEqual(rules.expectedPartKeys('drawcord'), ['cord', 'thread', 'tpu']);
  assert.deepEqual(rules.expectedPartKeys('tray'), ['snap', 'thread']);
  assert.deepEqual(rules.expectedPartKeys('fieldLeg'), ['legColor']);
});

test('存在するパーツだけがファミリー順に並ぶ', () => {
  const messy = [
    { key: 'tpu' }, { key: 'thread' }, { key: 'cord' }, { key: 'slider' }, { key: 'tape' },
  ];
  assert.deepEqual(
    rules.sortPartsByFamily(messy, 'zipper').map((p) => p.key),
    ['tape', 'slider', 'cord', 'thread', 'tpu'],
  );
  assert.deepEqual(
    rules.sortPartsByFamily([{ key: 'tpu' }, { key: 'cord' }, { key: 'thread' }], 'drawcord').map((p) => p.key),
    ['cord', 'thread', 'tpu'],
  );
});

test('shape からファミリーを判定できる', () => {
  assert.equal(rules.productPartFamily({ shape: 'flat' }), 'zipper');
  assert.equal(rules.productPartFamily({ shape: 'box' }), 'zipper');
  assert.equal(rules.productPartFamily({ shape: 'drawstring' }), 'drawcord');
  assert.equal(rules.productPartFamily({ shape: 'can' }), 'drawcord');
  assert.equal(rules.productPartFamily({ shape: 'stackSack' }), 'drawcord');
  assert.equal(rules.productPartFamily({ shape: 'tray' }), 'tray');
  assert.equal(rules.productPartFamily({ fieldLeg: {} }), 'fieldLeg');
});

test('index.html の商品 parts がファミリー順で、cord/tpu に「なし」がある', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.match(html, /parts-rules\.js/);
  assert.match(html, /withNoneOption/);
  assert.match(html, /orderedPartsForProduct|sortPartsByFamily|drawcordParts|zipperParts/);

  // パラコード定義に「なし」を載せる（withNoneOption 経由）
  assert.match(html, /key:\s*'cord'[\s\S]*?withNoneOption/);

  // STACK35 も巾着／缶と同じ drawcord 順（cord → thread → tpu）を使う
  assert.match(html, /function stackSackProduct[\s\S]*?parts:\s*drawcordParts\(\)/);
  assert.match(html, /function canProduct[\s\S]*?parts:\s*drawcordParts\(\)/);
  assert.match(html, /function cookerProduct[\s\S]*?parts:\s*drawcordParts\(\)/);
});
