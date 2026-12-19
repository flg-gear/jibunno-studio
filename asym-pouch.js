/* 側面ファスナー。型紙上の長さと、縫製後の公称サイズは別に管理する。 */
const AsymPouch = (() => {
  // BASE掲載IDと税込価格が揃った型のみ受注可。旧試作IDでもスタジオを開ける。
  const catalog = {
    ASYM4:  { id:'170104007', price:4900, legacy:'145634821' },
    ASYM4V: { id:'170104016', price:5900 },
    ASYM3:  { id:'170104015', price:5900, legacy:'145634822' },
    ASYM3V: { id:'170104019', price:6900 },
  };
  const sizes = [
    { size: 'A4', w: 216, h: 279, L: 150, H: 90, D: 50, zip: 15, lip: 6 },
    { size: 'A3', w: 279, h: 432, L: 190, H: 140, D: 70, zip: 14, lip: 12 },
  ];
  function geometry(s, D) {
    const { w, h, zip, lip } = s;
    const L = s.L + s.D - D, H = s.H + s.D - D;
    const x0 = (w - L) / 2, x1 = w - x0;
    const top = [h - 5 - lip - D, h - 5 - lip];
    const back = [top[0] - ((h - 10 + zip) / 2 - D), top[0]];
    const bottom = [back[0] - D, back[0]];
    const front = [5, bottom[0]], upper = [top[1], h - 5];
    const marks = [...bottom, ...top].flatMap((a, i) => i % 2 ? [a] : [a, a + D / 2]);
    const box = { x0, x1, xe: [x0-D/2, x1+D/2], front, upper, bottom, back, top, zip, zipY: lip + zip/2, dims: { L, H, D, B:D } };
    const faces = [
      { y:front, label:'正面（ファスナーの下）' }, { y:bottom, label:'底面' },
      { y:back, label:'背面（上下逆向き）' }, { y:top, label:'上面' },
      { y:upper, label:'正面（ファスナーの上）' },
    ];
    return { size:s.size, L, H, D, box, faces, folds:{ h:marks, v:[x0,x1] }, marks };
  }
  function note(g, variable) {
    return '側面ファスナー ／ 約 長さ' + g.L/10 + 'cm × 高さ' + g.H/10 + 'cm × マチ' + g.D/10 +
      'cm。' + (variable ? 'マチは5mm刻みで選べます。マチを広げると長さと高さが小さくなります。' : '');
  }
  function products() {
    return sizes.flatMap(s => [false,true].map(variable => {
      const { size,w,h,D } = s, g = geometry(s,D), [l,r] = g.box.xe;
      const code='ASYM'+size[1]+(variable?'V':''), {id,price}=catalog[code];
      const available=/^[1-9]\d+$/.test(id)&&Number.isInteger(price)&&price>0;
      return {
        id:available?id:code,oldIds:[code,catalog[code].legacy].filter(Boolean), shape:'box', asym:true, pattern:s,
        previewOnly:!available,price,priceLabel:available?'':'準備中',url:available?'https://shop.flg-gear.jp/items/'+id:'', thumb:'assets/thumbs/asym.jpg?v=mountain1',
        name:size+' アシンメ・スリムポーチ'+(variable?'（マチ可変）':''),
        note:note(g,variable), parts:boxParts(), zipper:'edges', safe:3,
        sides:[{ key:'sheet', label:'全面', w,h }], finish:{ x:l, y:5, w:r-l, h:h-10, r:0 },
        sheet:{ w,h, label:'全面シート', cut:{poly:[[0,0],[w,0],[w,h],[0,h]]},
          place:[{ key:'sheet', x:0,y:0,rot:0 }], marks:{ ys:g.marks,len:6,inset:0 } },
        folds:g.folds, box:g.box, faces:g.faces, stitches:[[[l,7],[r,7]],[[l,h-7],[r,h-7]]],
        ...(variable ? { gusset:{ min:D-10,max:D+10,step:5,def:D,zip:s.zip } } : {}),
      };
    }));
  }

  // 表側はシート末尾の細い帯＋ファスナー＋シート先頭。背面は上下逆。
  function textures(src, b, k, tape, noZip) {
    const { L,H,D } = b.dims;
    function panel(x, width, outWidth) {
      const canvas = mkCanvas(outWidth*k,H*k), c = canvas.getContext('2d');
      c.scale(k,k);
      function strip([a,z], y, height) {
        c.drawImage(src,x*k,a*k,width*k,(z-a)*k,0,y,outWidth,height);
      }
      const lip = b.zipY-b.zip/2;
      strip(b.upper,0,lip);
      strip(b.front,lip+b.zip,H-lip-b.zip);
      if (!noZip) drawAquaguardTape2D(c,0,lip,outWidth,b.zip,tape);
      else { c.fillStyle=tape; c.fillRect(0,lip,outWidth,b.zip); }
      return canvas;
    }
    function cut(x,width,[a,z],height,reverse=false) {
      const cv = mkCanvas(width*k,height*k), c = cv.getContext('2d');
      if(reverse) { c.translate(cv.width,cv.height); c.rotate(Math.PI); }
      c.drawImage(src,x*k,a*k,width*k,(z-a)*k,0,0,cv.width,cv.height);
      return cv;
    }
    function end(right) {
      const x = right ? b.x1 : b.xe[0], cv = mkCanvas(D*k,H*k), c = cv.getContext('2d');
      const half = cv.width/2;
      c.drawImage(panel(x,D/2,D/2),right?0:half,0,half,cv.height);
      c.drawImage(cut(x,D/2,b.back,H,true),right?half:0,0,half,cv.height);
      return cv;
    }
    return { front:panel(b.x0,L,L), back:cut(b.x0,L,b.back,H,true),
      top:cut(b.x0,L,b.top,D), bottom:cut(b.x0,L,b.bottom,D), endL:end(false), endR:end(true) };
  }
  return { products,geometry,note,textures };
})();
