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

  const cut = main.indexOf('function stackSackBottomOutline');
  assert.ok(cut > 0);
  const prelude = main.slice(0, cut);
  const helpersStart = prelude.indexOf('const CORD_COLORS');
  const helpersEnd = prelude.indexOf('const CAN =');
  const helperSrc = prelude.slice(helpersStart, helpersEnd);

  const sandbox = {
    withNoneOption: rules.withNoneOption,
    orderedPartsForProduct: rules.orderedPartsForProduct,
    isNoneColor: rules.isNoneColor,
    allowsCordNone: rules.allowsCordNone,
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(helperSrc + '\n;this.__api = { STD_PARTS, CORD_COLORS, THREAD, zipperParts, boxParts, drawcordParts, trayParts, tpuPart, cordPart };', sandbox);
  return sandbox.__api;
}

function hasCordNone(parts) {
  const cord = Array.from(parts).find((p) => String(p.key) === 'cord');
  assert.ok(cord, 'cord part missing');
  return Array.from(cord.colors).some((c) => rules.isNoneColor(c));
}

test('zipper / box / drawcord / tray のパーツキー順とパラコードなしの有無', () => {
  const api = loadStudioPartsApi();
  const keys = (parts) => Array.from(parts, (p) => String(p.key));
  assert.deepEqual(keys(api.zipperParts()), ['tape', 'slider', 'cord', 'thread', 'tpu']);
  assert.deepEqual(keys(api.boxParts()), ['tape', 'slider', 'cord', 'thread', 'tpu']);
  assert.deepEqual(keys(api.drawcordParts()), ['cord', 'thread', 'tpu']);
  assert.deepEqual(keys(api.trayParts()), ['snap', 'thread']);

  assert.equal(hasCordNone(api.boxParts()), true);
  assert.equal(hasCordNone(api.zipperParts()), false);
  assert.equal(hasCordNone(api.drawcordParts()), false);

  const cordBase = Array.from(api.CORD_COLORS);
  assert.equal(String(cordBase[0].name), 'ブラック');
  assert.equal(cordBase.some((c) => rules.isNoneColor(c)), false);

  const tpu = api.tpuPart();
  assert.equal(Array.from(tpu.colors).length, 0);
  const loaded = rules.withNoneOption([{ name: 'グレー', hex: '#888' }]);
  assert.equal(loaded[0].name, 'グレー');
  assert.ok(rules.isNoneColor(loaded.at(-1)));
});

test('価格にパーツ色は影響しない（なしでも追加料金なし）ことの規約コメント', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.match(html, /function stackPrice/);
  assert.doesNotMatch(html, /stackPrice[\s\S]{0,200}colors\.(cord|tpu)/);
});
