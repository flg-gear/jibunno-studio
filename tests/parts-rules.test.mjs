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
  assert.deepEqual(rules.expectedPartKeys('box'), ['tape', 'slider', 'cord', 'thread', 'tpu']);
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
  assert.equal(rules.productPartFamily({ shape: 'box' }), 'box');
  assert.equal(rules.productPartFamily({ shape: 'drawstring' }), 'drawcord');
  assert.equal(rules.productPartFamily({ shape: 'can' }), 'drawcord');
  assert.equal(rules.productPartFamily({ shape: 'stackSack' }), 'drawcord');
  assert.equal(rules.productPartFamily({ shape: 'tray' }), 'tray');
  assert.equal(rules.productPartFamily({ fieldLeg: {} }), 'fieldLeg');
});

test('パラコード「なし」はボックスポーチのみ許可', () => {
  assert.equal(rules.allowsCordNone({ shape: 'box' }), true);
  assert.equal(rules.allowsCordNone({ shape: 'flat' }), false);
  assert.equal(rules.allowsCordNone({ shape: 'drawstring' }), false);
  assert.equal(rules.allowsCordNone({ shape: 'can' }), false);
  assert.equal(rules.allowsCordNone({ shape: 'stackSack' }), false);
  assert.equal(rules.allowsCordNone({ shape: 'tray' }), false);
  assert.equal(rules.allowsCordNone(null), false);
});

test('index.html がボックスのみパラコードなし、絞り系は drawcordParts', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.match(html, /parts-rules\.js/);
  assert.match(html, /allowsCordNone/);
  assert.match(html, /boxParts\(\)/);
  assert.match(html, /function stackSackProduct[\s\S]*?parts:\s*drawcordParts\(\)/);
  assert.match(html, /function canProduct[\s\S]*?parts:\s*drawcordParts\(\)/);
  assert.match(html, /function cookerProduct[\s\S]*?parts:\s*drawcordParts\(\)/);
  // フラットは zipperParts（パラコードなし無し）、ボックス2種は boxParts
  assert.match(html, /shape:\s*'flat'[\s\S]*?parts:\s*zipperParts\(\)/);
  const boxPartsCount = (html.match(/parts:\s*boxParts\(\)/g) || []).length;
  assert.equal(boxPartsCount, 2);
});
