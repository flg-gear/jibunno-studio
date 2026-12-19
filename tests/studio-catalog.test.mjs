import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';

const file=path=>new URL('../'+path,import.meta.url);
const source=['asym-pouch.js','studio-catalog.js'].map(f=>readFileSync(file(f),'utf8')).join('\n');
const catalog=vm.runInNewContext(source+'\nStudioCatalog');
const rows=Array.from(catalog.create());
test('商品キーと旧IDに重複がなく、写真とBASE商品が揃う',()=>{
  const seen=new Set();
  for(const row of rows){
    for(const id of [row.id,...row.oldIds||[]]){
      assert.ok(!seen.has(id),id);seen.add(id);
    }
    assert.match(row.url,/^https:\/\/shop\.flg-gear\.jp\/items\/\d+$/);
    assert.ok(existsSync(file(row.thumb.split('?')[0])),row.thumb);
    assert.ok(row.price>0);
  }
});
test('商品定義を逆順にしても種別・サイズ・固定と可変の順は変わらない',()=>{
  assert.deepEqual([...rows].reverse().sort(catalog.compare),rows);
  assert.deepEqual(rows.filter(p=>p.asym).map(p=>[p.pattern.size,!!p.gusset]),[['A4',false],['A4',true],['A3',false],['A3',true]]);
});
test('ボックスとアシンメは1柄、ケースと巾着は2柄、模型と脚は図案対象外',()=>{
  for(const row of rows){
    const expected={box:'single',tray:'single',flat:'pair',drawstring:'pair',can:'pair',stackSack:'pair',ridge:'ridge',fieldLeg:'fieldLeg'};
    assert.equal(catalog.describe(row).mode,expected[row.shape]);
  }
  assert.equal(catalog.describe({name:'未対応',shape:'new'}).mode,'other');
});
test('TRAIL GRAPHには図案対応品と立体模型を掲載し、Tiは固定型紙のままクッカーに分類',()=>{
 const trail=Array.from(catalog.trailItems());
 assert.deepEqual(trail.map(p=>p.id),rows.filter(p=>!p.fieldLeg).map(p=>p.id));
 assert.ok(trail.some(p=>p.ridge));
 for(const id of ['168905184','168905201']){
  const item=trail.find(p=>p.id===id);
  assert.equal(catalog.describe(item).title,'クッカーケース');
  assert.equal(item.shape,'can');
  assert.ok(!item.cooker);
 }
});
