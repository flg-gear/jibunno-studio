// 3画面とも同じ商品定義を使う。スタジオでだけ部品・型紙を初期化する。
const StudioCatalog=(()=>{
 const empty=()=>[],identity=item=>item;
 function create({zipperParts=empty,drawcordParts=empty,boxParts=empty,trayParts=empty,orderedPartsForProduct=empty,
   canProduct=o=>({...o,shape:'can',url:'https://shop.flg-gear.jp/items/'+o.id}),
   stackSackProduct=identity,cookerProduct=identity}={}){
function cooker(size) {
  const prices = { M: 5900, L: 8900 };
  const ids = { M: '169148879', L: '169149502' };
  const oldIds = { M: ['COOKER_M', 'COOKER'], L: ['COOKER_L'] };
  const id = ids[size];
  const p = {
    id,
    oldIds: oldIds[size],
    name: `クッカーケース ${size}（サイズオーダー）`,
    price: prices[size], url: 'https://shop.flg-gear.jp/items/' + id,
    noHybrid: true, priceLabel: `DCF 1.0oz・1.43oz ¥${prices[size].toLocaleString()}`,
    shape: 'can', cooker: true, cookerSize: size,
    thumb: size === 'L' ? 'assets/thumbs/cooker_l.jpg?v=202612131630' : 'assets/thumbs/cooker_m.jpg?v=202612131630',
    sides: [{ key: 'side', label: '側面' }, { key: 'bottom', label: '底面', optional: true }],
    sheets: [], safe: 3, note: '',
    parts: drawcordParts(),
  };
  return cookerProduct(p);
}
const products = [
  {
    id: '168876309',
    oldIds: ['145634809'],   /* 2026-12-11 BASEで新規登録し直す前のID（古いリンク・下書き用） */
    name: 'A4-FRAME フラットポーチ',
    price: 4900,                          /* 本体＝DCF 1.0oz・1.43oz（同価格）。DCFハイブリッドはBASEのオプション「素材」で＋1,000円（計5,900円） */
    priceLabel: 'DCF 1.0oz・1.43oz ¥4,900／DCFハイブリッド ¥5,900',
    url: 'https://shop.flg-gear.jp/items/168876309',
    shape: 'flat',
    note: '仕上がり 約 横20cm × 縦14cm／表・裏の2面にプリントします',
    sides: [
      { key: 'front', label: '表面', w: 216, h: 140 },
      { key: 'back',  label: '裏面', w: 216, h: 140 },
    ],
    /* 縫い代：ファスナー側（各面の上端）10mm、左右7mm。下端は折り目なので縫い代なし */
    finish: { x: 7, y: 10, w: 202, h: 130, r: 2 },
    /* 実際の入稿データ：A4縦1枚（216×280mm）。上半分に表面、下半分に裏面を180°回転して配置し、下端（中央）で折る */
    photo: { base: 'assets/flat_a4/' },   /* 写真風イメージの素材（IMG_1204から印刷を消して作成） */
    thumb: 'assets/thumbs/flat.jpg?v=202612131630',
    sheet: { w: 216, h: 280, cut:{poly:[[0,0],[216,0],[216,280],[0,280]]}, place: [ { key: 'front', x: 0, y: 0, rot: 0 }, { key: 'back', x: 0, y: 140, rot: 180 } ] },
    safe: 6,
    zipper: 'top',
    /* 縫い目（面の座標mm）：ファスナーを縫い付けた線。生地の端から7mm（2026-12-10 ユーザー確認） */
    stitches: [ [[7, 7], [209, 7]] ],
    parts: zipperParts(),
  },
  {
    id: '169470016',
    oldIds: ['A3FLAT', '145634814'],   /* 仮ID／旧BASEカスタムオーダー */
    name: 'A3-FRAME フラットポーチ',
    price: 5900,                          /* 本体＝DCF 1.0oz・1.43oz（同価格）。DCFハイブリッドはBASEのオプション「素材」で＋1,000円（計6,900円） */
    priceLabel: 'DCF 1.0oz・1.43oz ¥5,900／DCFハイブリッド ¥6,900',
    url: 'https://shop.flg-gear.jp/items/169470016',
    shape: 'flat',
    note: '仕上がり 約 横26cm × 縦21cm／表・裏の2面にプリントします。生地は279×432mm。作り方はA4-FRAME フラットポーチと同じです。',
    sides: [
      { key: 'front', label: '表面', w: 279, h: 216 },
      { key: 'back',  label: '裏面', w: 279, h: 216 },
    ],
    /* 縫い代：ファスナー側（各面の上端）10mm、左右7mm。下端は折り目なので縫い代なし（A4フラットと同じ） */
    finish: { x: 7, y: 10, w: 265, h: 206, r: 2 },
    /* 入稿：A3縦1枚（279×432mm）。上半分に表面、下半分に裏面を180°回転して配置し、下端（中央）で折る */
    thumb: 'assets/thumbs/flat_a3.jpg?v=202612151750',
    sheet: { w: 279, h: 432, cut:{poly:[[0,0],[279,0],[279,432],[0,432]]}, place: [ { key: 'front', x: 0, y: 0, rot: 0 }, { key: 'back', x: 0, y: 216, rot: 180 } ] },
    safe: 6,
    zipper: 'top',
    stitches: [ [[7, 7], [272, 7]] ],
    parts: zipperParts(),
  },
  {
    id: 'A4DRAWSTRING',
    oldIds: ['168980004'],   /* BASE商品ページからの初期選択 */
    name: 'A4-FRAME 巾着',
    price: 4900,
    priceLabel: 'DCF 1.0oz・1.43oz ¥4,900',
    noHybrid: true,
    url: 'https://shop.flg-gear.jp/items/168980004',
    shape: 'drawstring',
    thumb: 'assets/thumbs/drawstring.jpg?v=202612131630',
    note: '仕上がり目安 約 縦19cm × 横13cm／チャンファーのない長方形です。生地は216×279mm。上部を折り返してパラコードを通し、側面を縫い合わせます。',
    sides: [{ key: 'sheet', label: '全面', w: 216, h: 279 }],
    finish: { x: 15, y: 7, w: 194, h: 265, r: 0 },
    safe: 3,
    sheet: { w: 216, h: 279, label: '全面シート', cut:{poly:[[0,0],[216,0],[216,279],[0,279]]}, place:[{key:'sheet',x:0,y:0,rot:0}], marks:{ys:[139.5],len:6,inset:0} },
    folds: { h: [139.5], v: [] },
    stitches: [ [[25, 7], [25, 272]] ],
    parts: drawcordParts(),
  },
  {
    id: '169454507',
    oldIds: ['A3DRAWSTRING'],
    name: 'A3-FRAME 巾着',
    price: 5900,
    priceLabel: 'DCF 1.0oz・1.43oz ¥5,900',
    noHybrid: true,
    url: 'https://shop.flg-gear.jp/items/169454507',
    shape: 'drawstring',
    thumb: 'assets/thumbs/drawstring_a3.jpg?v=202612151445',
    note: '仕上がり目安 約 縦26cm × 横21cm／チャンファーのない長方形です。生地は279×432mm。作り方はA4-FRAME 巾着と同じで、上部を折り返してパラコードを通し、側面を縫い合わせます。',
    sides: [{ key: 'sheet', label: '全面', w: 279, h: 432 }],
    finish: { x: 15, y: 7, w: 257, h: 418, r: 0 },
    safe: 3,
    sheet: { w: 279, h: 432, label: '全面シート', cut:{poly:[[0,0],[279,0],[279,432],[0,432]]}, place:[{key:'sheet',x:0,y:0,rot:0}], marks:{ys:[216],len:6,inset:0} },
    folds: { h: [216], v: [] },
    stitches: [ [[25, 7], [25, 425]] ],
    parts: drawcordParts(),
  },
  {
    id: '168876366',
    oldIds: ['145634756'],   /* 2026-12-11 BASEで新規登録し直す前のID（古いリンク・下書き用） */
    name: 'A4-FRAME ボックスポーチ',
    price: 4900,                          /* 本体＝DCF 1.0oz・1.43oz（同価格）。DCFハイブリッドはBASEのオプション「素材」で＋1,000円（計5,900円） */
    priceLabel: 'DCF 1.0oz・1.43oz ¥4,900／DCFハイブリッド ¥5,900',
    url: 'https://shop.flg-gear.jp/items/168876366',
    photo: { base: 'assets/box_a4/' },   /* 写真風の素材（IMG_8628から印刷を消して作成：tools/make_box_photo_assets.py） */
    thumb: 'assets/thumbs/box.jpg?v=202612131630',
    shape: 'box',
    note: '仕上がり 約 長さ15cm × 幅7.5cm × マチ7cm／A4サイズ1枚の生地を箱型に縫い上げます（全面プリント）／点線が折り目です',
    sides: [ { key: 'sheet', label: '全面', w: 216, h: 279 } ],
    /* 生地＝デザイン＝216×279mm。上下の縁どうしをファスナーでつないで筒にする。縫い代は上下5mm・左右7mm */
    finish: { x: 7, y: 5, w: 202, h: 269, r: 0 },
    safe: 3,
    /* 入稿の折れ線マークは foldMarkLines()。横の折れ線だけ。端の面の内側には付けない */
    sheet: { w: 216, h: 279, label: '全面シート', cut:{poly:[[0,0],[216,0],[216,279],[0,279]]}, place: [ { key: 'sheet', x: 0, y: 0, rot: 0 } ], marks: { ys: [32, 67.5, 103, 176, 211.5, 247], len: 6, inset: 0 } },
    /* 折り目（型紙の線）と、各面の範囲（mm） */
    folds: { h: [32, 67.5, 103, 176, 211.5, 247], v: [42, 174] },
    box: { x0: 42, x1: 174, xe: [7, 209], topN: [5, 32], front: [32, 103], bottom: [103, 176], back: [176, 247], topF: [247, 274], zip: 19 },
    faces: [
      { y: [5, 32], label: '上面（ファスナー脇）' },
      { y: [32, 103], label: '側面A' },
      { y: [103, 176], label: '底面' },
      { y: [176, 247], label: '側面B（仕上がりでは上下逆向き）' },
      { y: [247, 274], label: '上面（ファスナー脇）' },
    ],
    zipper: 'edges',
    /* 表から見える縫い目：ファスナーの両脇（端の面の縫い目は内側に入る） */
    stitches: [ [[7, 7], [209, 7]], [[7, 272], [209, 272]] ],   /* 生地の端から7mm（2026-12-10 ユーザー確認） */
    parts: boxParts(),
  },
  {
    id: '169572411',
    oldIds: ['A3BOX', '145634776'],   /* 仮ID／旧BASEカスタムオーダー（非公開） */
    name: 'A3-FRAME ボックスポーチ',
    price: 5900,                          /* 本体＝DCF 1.0oz・1.43oz（同価格）。DCFハイブリッドはBASEのオプション「素材」で＋1,000円（計6,900円） */
    priceLabel: 'DCF 1.0oz・1.43oz ¥5,900／DCFハイブリッド ¥6,900',
    url: 'https://shop.flg-gear.jp/items/169572411',
    thumb: 'assets/thumbs/box_a3.jpg?v=mountain19',
    shape: 'box',
    note: '仕上がり 約 長さ16cm × 幅10.5cm × マチ11cm／A3サイズ1枚の生地を箱型に縫い上げます（全面プリント）。作り方はA4-FRAME ボックスポーチと同じです／点線が折り目です',
    sides: [ { key: 'sheet', label: '全面', w: 279, h: 432 } ],
    /* 横の折り目（52・107・162・270・325・380mm）は実物の型紙「A3ボックスポーチ.pdf」の線。
       縫い代（上下5mm・左右7mm）と縫い方はA4ボックスと同じ。端の折り込み＝側面の高さ110mmの半分（55mm） */
    finish: { x: 7, y: 5, w: 265, h: 422, r: 0 },
    safe: 3,
    sheet: { w: 279, h: 432, label: '全面シート', cut:{poly:[[0,0],[279,0],[279,432],[0,432]]}, place: [ { key: 'sheet', x: 0, y: 0, rot: 0 } ], marks: { ys: [52, 107, 162, 270, 325, 380], len: 6, inset: 0 } },
    folds: { h: [52, 107, 162, 270, 325, 380], v: [62, 217] },
    box: { x0: 62, x1: 217, xe: [7, 272], topN: [5, 52], front: [52, 162], bottom: [162, 270], back: [270, 380], topF: [380, 427], zip: 14 },
    faces: [
      { y: [5, 52], label: '上面（ファスナー脇）' },
      { y: [52, 162], label: '側面A' },
      { y: [162, 270], label: '底面' },
      { y: [270, 380], label: '側面B（仕上がりでは上下逆向き）' },
      { y: [380, 427], label: '上面（ファスナー脇）' },
    ],
    zipper: 'edges',
    stitches: [ [[7, 7], [272, 7]], [[7, 425], [272, 425]] ],   /* 生地の端から7mm（A4ボックスと同じ） */
    parts: boxParts(),
  },
  {
    id: '168896224',
    name: 'A4-FRAME マチが選べるボックスポーチ',
    price: 5900,                          /* 通常のボックスポーチ＋1,000円。DCFハイブリッドはオプション「素材」で＋1,000円（計6,900円） */
    priceLabel: 'DCF 1.0oz・1.43oz ¥5,900／DCFハイブリッド ¥6,900',
    url: 'https://shop.flg-gear.jp/items/168896224',
    shape: 'box',
    thumb: 'assets/thumbs/box_gusset.jpg?v=202612150754',
    /* マチ（上面・底面の幅）を5〜9cmで1mm刻みに選べる。生地は216×279mmのまま、
       高さ＝144mm−マチ、長さ＝202mm−高さ。型紙は boxGeometry() で作る */
    gusset: { min: 50, max: 90, def: 73, zip: 19 },
    note: '',
    sides: [ { key: 'sheet', label: '全面', w: 216, h: 279 } ],
    finish: { x: 7, y: 5, w: 202, h: 269, r: 0 },
    safe: 3,
    sheet: { w: 216, h: 279, label: '全面シート', cut:{poly:[[0,0],[216,0],[216,279],[0,279]]}, place: [ { key: 'sheet', x: 0, y: 0, rot: 0 } ], marks: { ys: [], len: 6, inset: 0 } },
    folds: { h: [], v: [] },
    box: null,
    faces: [],
    zipper: 'edges',
    stitches: [ [[7, 7], [209, 7]], [[7, 272], [209, 272]] ],
    parts: boxParts(),
  },
  {
    id: '168876400',
    oldIds: ['145639425'],   /* 2026-12-11 BASEで新規登録し直す前のID（古いリンク・下書き用） */
    name: 'A4-FRAME マルチトレー',
    price: 4900,                          /* 本体＝DCF 1.0oz・1.43oz（同価格）。DCFハイブリッドはBASEのオプション「素材」で＋1,000円（計5,900円） */
    priceLabel: 'DCF 1.0oz・1.43oz ¥4,900／DCFハイブリッド ¥5,900',
    url: 'https://shop.flg-gear.jp/items/168876400',
    shape: 'tray',
    thumb: 'assets/thumbs/tray_a4.jpg?v=202612131630',
    note: '平置き 約26.5×20.5cm／立ち上げ時 約19×13cm・高さ約4cm（四隅をプラホックで留めてトレーに）／点線が折り目です',
    sides: [ { key: 'sheet', label: '全面', w: 279, h: 216 } ],
    /* 生地＝デザイン＝279×216mm（横長）。縁は5mm折り返して縫う（ほつれ止め）。プリントが見える面＝トレーの内側 */
    finish: { x: 5, y: 5, w: 269, h: 206, r: 0 },
    safe: 3,
    /* 入稿データには、プラホックの穴位置（各角から15mm／41.75mm）を入れる */
    sheet: { w: 279, h: 216, label: '全面シート', cut:{poly:[[0,0],[279,0],[279,216],[0,216]]}, place: [ { key: 'sheet', x: 0, y: 0, rot: 0 } ],
      holes: [[41.75, 15], [15, 41.75], [237.25, 15], [264, 41.75], [15, 174.25], [41.75, 201], [264, 174.25], [237.25, 201]] },
    /* 立ち上げの折り目（底面と側面の境目）。四隅の正方形は対角線でつまんで「耳」になる */
    folds: { h: [41.75, 174.25], v: [41.75, 237.25] },
    tray: { T: 41.75, E: 5 },
    /* 縁の折り返し（5mm）を押さえる縫い目：仕上がりの縁から約2.5mm */
    stitches: [ [[7.5, 7.5], [271.5, 7.5], [271.5, 208.5], [7.5, 208.5], [7.5, 7.5]] ],
    parts: trayParts(),
  },
  {
    id: '168876444',
    oldIds: ['145639426'],   /* 2026-12-11 BASEで新規登録し直す前のID（古いリンク・下書き用） */
    name: 'A3-FRAME マルチトレー',
    price: 5900,
    priceLabel: 'DCF 1.0oz・1.43oz ¥5,900／DCFハイブリッド ¥6,900',
    url: 'https://shop.flg-gear.jp/items/168876444',
    shape: 'tray',
    thumb: 'assets/thumbs/tray_a3.jpg?v=202612131630',
    note: '入稿シートは縦長279×432mm／四隅をプラホックで留めるトレー／点線が折り目です',
    sides: [ { key: 'sheet', label: '全面', w: 279, h: 432 } ],
    /* 生地279×432mm。縁5mm折返しはA4版の仕様を踏襲 */
    finish: { x: 5, y: 5, w: 269, h: 422, r: 0 },
    safe: 3,
    sheet: { w: 279, h: 432, label: '全面シート', cut:{poly:[[0,0],[279,0],[279,432],[0,432]]}, place: [ { key: 'sheet', x: 0, y: 0, rot: 0 } ],
      holes: [[52, 15], [15, 52], [227, 15], [264, 52], [15, 380], [52, 417], [264, 380], [227, 417]] },
    /* 穴位置図を縦長に配置。折り目は耳の付け根と一致する52mmの位置 */
    folds: { h: [52, 380], v: [52, 227] },
    tray: { T: 52, E: 5 },
    stitches: [ [[7.5, 7.5], [271.5, 7.5], [271.5, 424.5], [7.5, 424.5], [7.5, 7.5]] ],
    parts: trayParts(),
  },
  /* ---------- 缶ケース・カップケース（2026-12-11） ----------
     作り方（4種共通）：側面の台形の生地を筒にして、両端を重ねて縫い代7mmで縫う。底の円と縫い代7mmで縫い合わせる。
     側面の上は15mmを内側へ折り返し、折り返した上端から10mmの所を縫ってパラコードを通す。
     寸法・位置はユーザーのカットライン画像（300dpi）から測った値。入稿データはサンプル画像と同じ用紙サイズ・同じ位置 */
  canProduct({
    id: '168905103', oldIds: ['CAN110'],   /* 2026-12-11 BASE登録前の仮ID */ name: 'OD110缶ケース', price: 4400, note: '仕上がり 約 直径9cm × 高さ7.7cm（OD110缶用）',
    thumb: 'assets/thumbs/can110.jpg?v=202612131630',
    bow: { bottomX: 321.954 },   /* 弓状の側面と4.5mm離し、右の余白6mm */
    side: { x: 6.86, y: 13.46, wt: 315.04, wb: 294.98, h: 99.02 },
    bottom: { x: 318.05, y: 11.03, d: 104.1 },
    sheets: [ { w: 432.05, h: 279.06, px: [5103, 3296], label: '側面・底面（A3横）', name: '432x279mm', place: ['side', 'bottom'] } ],
  }),
  canProduct({
    id: '168905136', oldIds: ['CAN250'],   /* 2026-12-11 BASE登録前の仮ID */ name: 'OD250缶ケース', price: 4900, note: '仕上がり 約 直径10.9cm × 高さ10.9cm（OD250缶用）',
    thumb: 'assets/thumbs/can250.jpg?v=202612131630',
    bow: {},
    side: { x: 4.91, y: 4.95, wt: 375.24, wb: 356.11, h: 129.97 },
    bottom: { x: 7.2, y: 8.21, d: 123.19 },
    sheets: [ { w: 432.05, h: 279.06, px: [5103, 3296], label: '側面（A3横）', name: '側面_432x279mm', place: ['side'] },
              { w: 279.06, h: 216.07, px: [3296, 2552], label: '底面（A4横）', name: '底面_279x216mm', place: ['bottom'] } ],
  }),
  canProduct({
    id: '168905184', oldIds: ['CUP400'],   /* 2026-12-11 BASE登録前の仮ID */ name: 'Ti400ケース', price: 5300, note: '仕上がり 約 直径12cm × 高さ12.6cm（エバニュー Ti 400FD Cup用）',
    thumb: 'assets/thumbs/ti400.jpg?v=202612141310',
    bow: {},
    side: { x: 9.95, y: 10.03, wt: 401.19, wb: 390.23, h: 148.04 },
    bottom: { x: 135.83, y: 9.14, d: 134.15 },
    sheets: [ { w: 558.04, h: 216.07, px: [6591, 2552], label: '側面（558×216mm）', name: '側面_558x216mm', place: ['side'] },
              { w: 279.06, h: 216.07, px: [3296, 2552], label: '底面（A4横）', name: '底面_279x216mm', place: ['bottom'] } ],
  }),
  canProduct({
    id: '168905201', oldIds: ['CUP570'],   /* 2026-12-11 BASE登録前の仮ID */ name: 'Ti570ケース', price: 5400, note: '仕上がり 約 直径13.6cm × 高さ13.1cm（エバニュー Ti 570FD Cup用）',
    thumb: 'assets/thumbs/ti570.jpg?v=202612141310',
    bow: {},
    side: { x: 9.91, y: 10.03, wt: 452.2, wb: 441.2, h: 154.1 },
    bottom: { x: 119.8, y: 9.06, d: 150.11 },
    sheets: [ { w: 558.04, h: 216.07, px: [6591, 2552], label: '側面（558×216mm）', name: '側面_558x216mm', place: ['side'] },
              { w: 279.06, h: 216.07, px: [3296, 2552], label: '底面（A4横）', name: '底面_279x216mm', place: ['bottom'] } ],
  }),
  cooker('M'),
  cooker('L'),
  stackSackProduct({id:'STACK35', oldIds:['168965301'], name:'クイックリリース自立スタッフサック（STACK35シリーズ）',
    price:11900, priceLabel:'側面DCF 1.43oz・底面DCF 1.43oz ¥11,900／底面DCFハイブリッド ¥13,400', url:'https://shop.flg-gear.jp/items/168965301',
    shape:'stackSack', staffSack:{min:100,max:251,def:190},
    thumb:'assets/thumbs/stack35.jpg?v=202612131645',
    note:'仕上がり 約26×15×高さ19cm／側面高さは100mm以上、1mm刻みで設定できます。底面の形は添付参考形状に沿います。',
  }),
  {
    id:'FIELDLEG_CUSTOM', oldIds:['169376196','153920736','145641278','145641256','145641268','145641264'],
    name:'プレートレッグ',
    price:2900, priceLabel:'¥2,900', url:'https://shop.flg-gear.jp/items/169376196',
    shape:'fieldLeg', fieldLeg:{min:35,max:150,def:55},
    thumb:'assets/thumbs/plate-leg-main.png?v=202612141640',
    note:'正式名称：プレートレッグ / ジブンノシリーズ。FIELD RECORD カーボンフィールドプレート120／240、TAKE A HIKE ULチタンプレート、エバニュー Ti Plank B5 に共通対応するカスタムレッグです。テーブル天板高を30〜145mm・1mm刻みで選択できます（レッグ全長は天板高＋5mm、最大150mm）。重量目安スライダーからも天板高を変えられます。高さが増すほど安定感が下がります。内蔵マグネット用の内部穴と両端の取付形状を保ち、選んだ色の脚1本分のSTLを入稿できます。商品案内：products/plate-leg.html',
    // sidesは編集UI非表示だが空にするとcurSide()が落ちて3Dも初期化されないため、任意のダミー1面を残す
    sides:[{key:'leg',label:'プレートレッグ',w:55,h:6,optional:true}],
    finish:{x:0,y:0,w:55,h:6,r:0},safe:0,
    parts:orderedPartsForProduct({fieldLeg:true},[{key:'legColor',label:'レッグカラー',colors:[
      {name:'蓄光グリーン',hex:'#d7ef92'},{name:'オレンジ',hex:'#f95125'},
      {name:'レッド',hex:'#d8262e'},{name:'ブラック',hex:'#242326'}]}]),
  },
];

  // T-081。初期寸法は固定版と同じ。編集で型紙を書き換えるため独立したコピーを使う。
  const fixedBox = products.find(p => p.id === '169572411');
  // 公開用BASE商品が確定したら、ここだけに可変版のIDを設定。既存のスタジオURLは維持。
  const a3OrderId = '170446177';
  const a3Ready = /^[1-9]\d+$/.test(a3OrderId) && !products.some(p => p.id === a3OrderId);
  const variableBox = structuredClone({ ...fixedBox, parts: [] });
  products.push({
    ...variableBox, id: 'A3GUSSET', customId: a3Ready ? a3OrderId : null, oldIds: a3Ready ? [a3OrderId] : [],
    url: a3Ready ? 'https://shop.flg-gear.jp/items/' + a3OrderId : '',
    name: 'A3-FRAME マチが選べるボックスポーチ',
    price: 6900, priceLabel: 'DCF 1.0oz・1.43oz ¥6,900／DCFハイブリッド ¥7,900',
    gusset: { min: 90, max: 130, step: 1, def: 108, zip: fixedBox.box.zip, prototype: !a3Ready },
    note: (a3Ready ? '' : '試作寸法。') + 'マチ（底の幅）は90〜130mmから1mm刻みで選べます。',
    parts: boxParts(),
  });

  // BASE掲載IDと税込価格が揃った型のみ受注可。旧試作IDでもスタジオを開ける。
  const catalog = {
    ASYM4:  { id:'170104007', price:4900, legacy:'145634821' },
    ASYM4V: { id:'170104016', price:5900 },
    ASYM3:  { id:'170104015', price:5900, legacy:'145634822' },
    ASYM3V: { id:'170104019', price:6900 },
  };
if(typeof AsymPouch!=='undefined')products.push(...AsymPouch.products(catalog,boxParts));
products.push({
  id:'170931136',oldIds:['A5FLAT'],exactMm:true,name:'A5-FRAME フラットポーチ',price:3900,
  priceLabel:'DCF 1.0oz・1.43oz ¥3,900／DCFハイブリッド ¥4,900',
  url:'https://shop.flg-gear.jp/items/170931136',shape:'flat',thumb:'assets/thumbs/flat_a5.jpg',
  note:'仕上がり 約 横12.5cm × 縦10.5cm（設計上の目安）／マチなし。表・裏の2面にプリントします。印刷が見える範囲は片面 約12.5 × 9.8cm。',
  sides:[{key:'front',label:'表面',w:139.5,h:108},{key:'back',label:'裏面',w:139.5,h:108}],
  finish:{x:7,y:10,w:125.5,h:98,r:2},safe:6,
  sheet:{w:139.5,h:216,cut:{poly:[[0,0],[139.5,0],[139.5,216],[0,216]]},
    place:[{key:'front',x:0,y:0,rot:0},{key:'back',x:0,y:108,rot:180}]},
  zipper:'top',stitches:[[[7,7],[132.5,7]]],parts:zipperParts()
});
products.push({id:'RIDGE96',oldIds:['169956002'],name:'立体模型 RIDGE 96',price:2490,thumb:'assets/thumbs/ridge96.jpg',
  url:'https://shop.flg-gear.jp/items/169956002',ridge:true,shape:'ridge'});
// 一覧では一商品にまとめ、通常版の型紙・注文先と旧リンクを保持する。
const standardIds=new Set();
for(const [standardId,customId] of [['168876366','168896224'],['169572411','A3GUSSET'],['170104007','170104016'],['170104015','170104019']]){
  const standard=products.find(p=>p.id===standardId),item=products.find(p=>p.id===customId);
  if(!standard||!item||item.previewOnly)continue;
  standardIds.add(standardId);
  const yen=n=>'¥'+n.toLocaleString('ja-JP');
  Object.assign(item,{
    standardProduct:standard,standardPrice:standard.price,customPrice:item.price,customUrl:item.url,
    oldIds:[...new Set([...(item.oldIds||[]),standard.id,...(standard.oldIds||[])])],
    name:standard.name,thumb:standard.thumb,price:standard.price,
    priceLabel:'FLG標準 '+yen(standard.price)+'／マチ変更 '+yen(item.price)+'（DCFハイブリッドは各＋1,000円）'
  });
}
for(const item of products){
  if(['168905184','168905201'].includes(item.id))item.dedicatedCup='エバニュー Ti '+(item.id==='168905184'?'400':'570')+'FD Cup専用';
}
return products.filter(p=>!p.previewOnly&&!standardIds.has(p.id)).sort(compare);
 }
 const families={
   flat:['フラットポーチ','bag','pair','表面と裏面に配置'],
   box:['ボックスポーチ','bag','single','底を避けて両側面に配置'],
   asym:['アシンメ・スリムポーチ','bag','single','側面ファスナーの下と背面に配置'],
   drawstring:['巾着','bag','pair','表面と裏面に配置'],
   stackSack:['スタッフサック','bag','pair','側面と底面に配置'],
   tray:['マルチトレー','camp','single','底面中央に配置'],
   can:['ガス缶ケース','kitchen','pair','側面と底面に配置'],
   cooker:['クッカーケース','kitchen','pair','寸法に合わせて側面と底面に配置'],
   ridge:['立体模型','camp','ridge','図案は引き継ぎません。スタジオでGPX・FITを選び直してください。'],
   fieldLeg:['プレートレッグ','camp','fieldLeg','図案の印刷には対応していません。脚の高さと色を選べます。'],
   other:['その他','camp','other','スタジオで仕様を確認してください。図案は引き継ぎません。']
 };
 function describe(p){
   const key=p.asym?'asym':(p.cooker||['168905184','168905201'].includes(p.id))?'cooker':Object.hasOwn(families,p.shape)?p.shape:'other';
   const [title,group,mode,note]=families[key];
   const size=p.pattern?.size||p.name.match(/^A[345]/)?.[0]||p.cookerSize;
   const order={A5:-1,A4:0,A3:1,M:0,L:1}[size]??2;
   return {title,group,mode,note:key==='cooker'&&!p.cooker?'側面と底面に配置':note,size,order,rank:Object.keys(families).indexOf(key)};
 }
 function compare(a,b){
   const x=describe(a),y=describe(b);
   return x.rank-y.rank||x.order-y.order||Number(!!a.gusset)-Number(!!b.gusset)||a.name.localeCompare(b.name,'ja',{numeric:true});
 }
 function trailItems(){return create().filter(p=>['single','pair','ridge'].includes(describe(p).mode))}
 return {create,describe,compare,trailItems};
})();
