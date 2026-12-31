import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const studio=source('studio.html');
const extract=name=>studio.split('function '+name+'(')[1].split('\n}')[0];
function setup(){
 const jpg='data:image/jpeg;base64,/9j/AA==';
 const state={product:null,colors:{},layers:{},logos:{}};
 const ctx=vm.createContext({window:{},state,structuredClone,Blob,ridgeOnly:false,EXPORT_DPI:300,
  $:id=>({checked:true,value:'',hidden:true,children:[]}),textsOf:()=>[],zipperSpec:()=>null,
  runChecks(){},lowDpi:()=>({key:'',labels:[]}),ensureFonts(){},renderPreview(){},makeReceipt:()=>'JB-1234-ABCD',
  exportSheet:()=>jpg,preview:{toDataURL:()=>jpg},imageDpi:()=>300});
 const rows=vm.runInContext([source('asym-pouch.js'),source('studio-catalog.js'),source('fabric-release.js'),
   ...['colorSummary','gussetSummary'].map(name=>'function '+name+'('+extract(name)+'\n}'),'StudioCatalog.create()'].join('\n'),ctx);
 return {state,rows,api:ctx.window.FabricRelease};
}
for(const [id,old,price,min,def,max] of [
 ['168876366','168896224',4900,50,73,90],['169572411','170446177',5900,90,108,130],
 ['170104007','170104016',4900,40,50,60],['170104015','170104019',5900,60,70,80]]){
 test('同一料金・旧リンク・全マチの入稿 '+id,async()=>{
  const {rows,state,api}=setup();
  const find=k=>rows.filter(p=>p.id===k||p.oldIds?.includes(k));
  assert.equal(find(id).length,1);assert.equal(find(old).length,1);
  const p=state.product=find(id)[0];assert.equal(find(old)[0],p);
  assert.equal(p.gusset.def,def);assert.equal(p.price,price);
  assert.ok(p.priceLabel.includes((price+1000).toLocaleString('ja-JP')));
  for(const s of p.sides)state.layers[s.key]={img:{}};
  for(let mm=min;mm<=max;mm++){
   state.gusset=mm;
   const order=await api.prepare(),a=order.payload;
   assert.equal(order.productId,id);assert.equal(a.productId,id);assert.equal(order.price,price);
   assert.equal(order.standard,mm===def);assert.equal(order.orderUrl,'https://shop.flg-gear.jp/items/'+id);
   assert.equal(a.gussetMm,mm);assert.ok(a.color.includes('マチ：'+mm+'mm'));
   assert.ok(a.files[0].name.endsWith('_マチ'+mm+'mm.jpg'));
   if(p.asym)assert.equal(a.productName,p.standardProduct.name);else assert.ok(a.productName.includes('マチ'+mm+'mm'));
  }
  for(const mm of [min-1,max+1,def+.5])assert.throws(()=>api.resolve(p,mm));
  assert.throws(()=>api.resolve({...p,customUrl:'https://shop.flg-gear.jp/items/'+old},def));
 });
}
test('マチのないフラットポーチの注文先・価格を維持',()=>{
 const {rows,api}=setup();const p=rows.find(p=>p.id==='170931136');
 assert.equal(api.resolve(p).price,3900);assert.equal(api.resolve(p).orderUrl,p.url);
});
