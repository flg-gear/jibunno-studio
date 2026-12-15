/* 商品パーツの表示順・「なし」選択肢の共通ルール。
   ブラウザではグローバルへ、Node のテストでは module.exports へ公開する。 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PART_NONE = { name: 'なし', hex: '#f7f5f0', none: true };

  /* 商品ファミリーごとの選択肢の並び（存在するパーツだけをこの順で出す） */
  const PART_ORDER = {
    zipper: ['tape', 'slider', 'cord', 'thread', 'tpu', 'sideTab'],
    box: ['tape', 'slider', 'cord', 'thread', 'tpu', 'sideTab'],
    drawcord: ['cord', 'thread', 'tpu'],
    tray: ['snap', 'thread'],
    fieldLeg: ['legColor'],
  };

  function isNoneColor(c) {
    return !!(c && (c.none === true || c.name === 'なし'));
  }

  /* 色一覧の末尾に「なし」を1つだけ付ける（先頭＝標準色の規約を崩さない） */
  function withNoneOption(colors) {
    const base = (colors || []).filter((c) => !isNoneColor(c));
    return base.concat([{ name: PART_NONE.name, hex: PART_NONE.hex, none: true }]);
  }

  /* パラコード「なし」は、スライダー引き手用途のフラット／ボックスのみ。
     巾着／缶／クッカー／STACK35 など口収束用のパラコードには付けない。 */
  function allowsCordNone(p) {
    return !!(p && (p.shape === 'box' || p.shape === 'flat'));
  }

  function productPartFamily(p) {
    if (!p) return 'zipper';
    if (p.fieldLeg) return 'fieldLeg';
    if (p.shape === 'tray') return 'tray';
    if (p.shape === 'box') return 'box';
    if (p.shape === 'flat') return 'zipper';
    if (p.shape === 'drawstring' || p.shape === 'can' || p.shape === 'stackSack') return 'drawcord';
    return 'zipper';
  }

  function sortPartsByFamily(parts, family) {
    const order = PART_ORDER[family] || [];
    const rank = (key) => {
      const i = order.indexOf(key);
      return i < 0 ? 1000 + String(key).charCodeAt(0) : i;
    };
    return (parts || []).slice().sort((a, b) => rank(a.key) - rank(b.key));
  }

  function orderedPartsForProduct(p, parts) {
    return sortPartsByFamily(parts, productPartFamily(p));
  }

  /* テスト・検証用：ファミリーごとの期待キー列 */
  function expectedPartKeys(family) {
    return (PART_ORDER[family] || []).slice();
  }

  return {
    PART_NONE,
    PART_ORDER,
    isNoneColor,
    withNoneOption,
    allowsCordNone,
    productPartFamily,
    sortPartsByFamily,
    orderedPartsForProduct,
    expectedPartKeys,
  };
});
