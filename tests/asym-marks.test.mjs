import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
const html = read('index.html');
const start = html.indexOf('function foldMarkLines(');
const marks = vm.runInNewContext(html.slice(start,html.indexOf('function exportSheet(',start))+'\nfoldMarkLines');
const lines = (p,side) => Array.from(marks(p,side), segment => [...segment]);

// 画像・プリント管理 01_仕様書「T34 印刷画像の端マーク」。原点はシート左上、単位mm。
const api=vm.runInNewContext(read('asym-pouch.js')+'\n'+read('studio-catalog.js')+
  '\n({geometry:AsymPouch.geometry,products:()=>StudioCatalog.create().filter(p=>p.asym)})');
test('アシンメの旧ID・マチ・販売先の整合性',()=>{
  const items=api.products();
  assert.equal(items.length,4);
  assert.equal(new Set(items.map(p=>p.id)).size,4);
  for(const [i,p] of items.entries()){
    const d=i<2?50:70;
    assert.equal(p.id,['170104007','170104016','170104015','170104019'][i]);
    assert.equal(p.previewOnly,false);
    assert.equal(p.price,[4900,5900,5900,6900][i]);
    assert.ok(p.oldIds.includes(['ASYM4','ASYM4V','ASYM3','ASYM3V'][i]));
    if(i%2)assert.deepEqual([p.gusset.min,p.gusset.max,p.gusset.step,p.gusset.def],[d-10,d+10,1,d]);
    else assert.ok(p.oldIds.includes(i===0?'145634821':'145634822'));
    if(!p.previewOnly){
      assert.ok(p.price>0);
      assert.match(p.id,/^[1-9]\d+$/);
      assert.equal(p.url,'https://shop.flg-gear.jp/items/'+p.id);
    }
  }
});
  for (const p of api.products()) {
    test(p.id+' 横折り位置すべてに左右6mmの印',()=>{
      assert.equal(p.previewOnly,!p.url);
      const side = p.sides[0];
      const depths = p.gusset ? Array.from({length:21},(_,i)=>p.gusset.min+i) : [p.pattern.D];
      for (const depth of depths) {
        const product = p.gusset ? {...p,...api.geometry(p.pattern,depth)} : p;
        // A4はT34、A3は標準マチの試縫いを確認済み。可変はシート上端から測る2つの固定位置を基準にする。
        const anchors=p.pattern.size==='A4'?[126,268]:[197,415];
        const ys = anchors.flatMap(y=>[y-depth,y-depth/2,y]);
        assert.deepEqual([...product.folds.h],ys);
        assert.equal(ys.length,6);
        assert.deepEqual(lines(product,side),ys.flatMap(y=>[[0.5,y,6.5,y],[side.w-6.5,y,side.w-0.5,y]]));
      }
    });
  }

test('通常ボックスでは正背面の内側に0.5mmずらし中央の折り印は維持',()=>{
  const p={shape:'box',folds:{h:[32,67.5,103,176,211.5,247]},box:{xe:[7,209],front:[32,103],back:[176,247]}};
  assert.deepEqual(lines(p,{w:216}),[32.5,67.5,102.5,176.5,211.5,246.5].flatMap(y=>[[0.5,y,6.5,y],[209.5,y,215.5,y]]));
});

test('アシンメ編集ガイドと入稿JPEGで同じ左右印を使う',()=>{
  const start=html.indexOf('function drawFoldGuides(');
  const calls=[];
  const draw=vm.runInNewContext(html.slice(start,html.indexOf('function drawTrayGuides(',start))+'\ndrawFoldGuides',{
    foldMarkLines:marks,strokeFoldMarks:(_,segs)=>calls.push(Array.from(segs,s=>[...s])),
  });
  const ctx=new Proxy({measureText:()=>({width:0})},{get:(c,key)=>c[key]||(()=>{})});
  for(const p of api.products()){
    const side=p.sides[0];
    for(let d=p.gusset?.min??p.pattern.D;d<=(p.gusset?.max??p.pattern.D);d++){
      const product={...p,...api.geometry(p.pattern,d)};
      draw(ctx,side,product);
      assert.deepEqual(calls.shift(),lines(product,side));
      assert.equal(calls.length,0);
    }
  }
});
