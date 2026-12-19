import {colors,currentColor,colorPicker} from './ridge-colors.mjs?v=96route1';
import {ridgeGeometry,makeExport} from './ridge-export.mjs?v=96route1';
import * as T from 'three';
import {reviewRidge} from './ridge-order.mjs?v=96engrave1';
export function mountRidge(host,grid){
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{display:block;color:#133e38;font:14px/1.65 system-ui;text-align:left}
 canvas{display:block;width:100%;aspect-ratio:1.25;touch-action:none;border-radius:15px}
 nav{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:10px 0}
 button{font:inherit;color:inherit;background:transparent;border:1px solid #aac1b9;border-radius:10px;padding:8px 0}
 button[aria-pressed=true]{color:white;background:#123e38;border-color:#123e38}
 output{display:block;font-weight:bold;font-size:15px}small{display:block;margin-top:8px;color:#50665d}
 [hidden]{display:none!important}
 </style><div style="position:sticky;top:0;background:#f5f9f6;padding:4px 0 8px;z-index:1"><button type="button" id="ridgePrepare" style="width:100%;font-size:16px;font-weight:bold;padding:12px">入稿へ進む</button><small id="flatNotice" role="status" style="color:#963812" hidden>この範囲は平坦で模型に起伏がありません。模型を閉じて範囲を変更してください。</small></div><canvas aria-label="山の模型をドラッグで回転"></canvas>
 <small>軌跡の盛り上げ</small>
 <div id="modelRoute" role="group" aria-label="軌跡の盛り上げ" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0">
 <button type="button" style="min-height:44px">あり（地形＋軌跡）</button><button type="button" style="min-height:44px">なし（地形のみ）</button>
 </div><small>フィラメントの色</small><div id="modelColors" role="group" aria-label="フィラメントの色" style="display:flex;flex-wrap:wrap;gap:5px"></div><small>ドラッグで回転　／　サイズを選択</small><nav aria-label="一辺の長さ（mm）" style="grid-template-columns:repeat(3,1fr)"></nav><small>起伏の強さ</small><nav aria-label="起伏の強さ"></nav><output aria-live="polite"></output>
 <small id="ridgeHint" aria-live="polite"></small><small>各サイズのAを基準に起伏を調整。画面では模型を同じ幅で表示します。</small>
 <section><p><strong>RIDGE 96　起伏 C</strong><br>「あり」では軌跡を地形と同じ色で盛り上げます。ほかのサイズと起伏は見本です。</p>
 <p>元のGPX・FIT、緯度経度、時刻は添付しません。底面刻印を選ぶと、入稿時に刻印内容も送ります。形状から場所を推測できるため、範囲を確認してください。</p>
</section>
 <details><summary>製作用データを端末に保存</summary>
 <small>選択した設定の模型をSTLに保存します。元のGPX・FIT、緯度経度、日時は添付しませんが、形状から場所を推測できます。共有する前に範囲を確認してください。</small>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px"><button type="button" data-file="stl">STLを保存</button><button type="button" data-file="json">仕様JSONを保存</button></div>
 <small role="status">保存操作で送信・注文は行われません。</small></details>`;
 const canvas=root.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setSize(1200,960,false);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-82,82,65.6,-65.6,.1,500);
 scene.background=new T.Color(0xe6ebe4);
 const light=new T.DirectionalLight(0xfff4dc,2.5);
 light.position.set(-90,-20,75); scene.add(light,new T.AmbientLight(0xeefaff,1.1));
 const geom=new T.BufferGeometry();
 let {pts,indices,eligibleTrack,shape}=ridgeGeometry(grid);
 const routeButtons=[...root.querySelectorAll('#modelRoute button')];
 function syncRoute(){
   routeButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(grid.routeIncluded===(i===0))));
 }
 syncRoute();
 routeButtons.forEach((b,i)=>b.onclick=()=>{
   if(grid.routeIncluded===(i===0))return;
   grid.routeIncluded=i===0;
   grid.onRoute(grid.routeIncluded);
   ({eligibleTrack,shape}=ridgeGeometry(grid));
   syncRoute();selected.click();
 });
 const pos=new T.Float32BufferAttribute(pts,3);
 geom.setAttribute('position',pos);geom.setIndex(indices);
 const mat=new T.MeshStandardMaterial({color:colors[currentColor],flatShading:true});
 scene.add(new T.Mesh(geom,mat));
 let yaw=.68,pitch=.57;
 function draw(){
  const r=200*Math.cos(pitch);camera.up.set(0,0,1);
  camera.position.set(r*Math.sin(yaw),-r*Math.cos(yaw),15+200*Math.sin(pitch));
  camera.lookAt(0,0,15);renderer.render(scene,camera);
 }
 const unbind=colorPicker(root.querySelector('#modelColors'),hex=>{mat.color.set(hex);draw();});
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
 canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  yaw-=e.movementX*.012;pitch=Math.max(.12,Math.min(1.5,pitch+e.movementY*.01));draw();
 };
 const prepare=root.querySelector('#ridgePrepare'),hint=root.querySelector('#ridgeHint');
 const [sizes,nav]=root.querySelectorAll('nav');
 let width=96,selected;
 for(const size of [96,144,192]){
  const b=document.createElement('button');b.type='button';b.textContent=size+' mm';sizes.append(b);
  b.onclick=()=>{
   width=size;
   for(const item of sizes.children)item.setAttribute('aria-pressed',String(item===b));
   selected.click();
  }
 }
 [1,1.6,2,2.4].forEach((factor,i)=>{
  const btn=document.createElement('button');btn.type='button';
  btn.innerHTML='<b>'+'ABCD'[i]+'</b><br>×'+factor.toFixed(1);nav.append(btn);
  btn.onclick=()=>{
   window.dispatchEvent(new CustomEvent('ridge-reset'));
   selected=btn;
   const open=window.RIDGE_ORDER_ENABLED===true;
   prepare.textContent=open?'入稿へ進む':'入稿受付は準備中です';
   const max=shape(pos.array,width,factor);
   root.querySelector('#flatNotice').hidden=max>2;
   prepare.disabled=max<=2||!open||!eligibleTrack||width!==96||i!==2;
   prepare.style.background=prepare.disabled?'#e3e7e5':'#123e38';
   prepare.style.color=prepare.disabled?'#59635f':'white';
   hint.textContent=!open?'現在は立体プレビューのみご利用いただけます。':!eligibleTrack?'軌跡のある範囲を選んでください。':max<=2?'標高差のある範囲を選んでください。':prepare.disabled?'この設定は見本です。入稿には96 mm・Cを選んでください。':'次に内容を確認します。ここでは送信・注文されません。';
   status.textContent='保存操作で送信・注文は行われません。';
   for(const b of nav.children)b.setAttribute('aria-pressed',String(btn===b));
   pos.needsUpdate=true;geom.computeBoundingSphere();draw();
   const mm=Math.round(max*10)/10;
   root.querySelector('output').textContent='模型の高さ　約'+mm.toFixed(1)+' mm';
  };
 });
 prepare.onclick=()=>{
  if(width!==96||selected!==nav.children[2]||!eligibleTrack||!host.isConnected||prepare.disabled)return;
  try{
   reviewRidge(pos.array,indices,grid.routeIncluded,()=>host.closest('dialog')?.close(),grid.engravingOptions,grid.summitOptions);
  }catch{hint.textContent='形状を作成できませんでした。印刷範囲を確認してください。'}
 };
 const status=root.querySelector('details [role=status]');
 for(const button of root.querySelectorAll('[data-file]'))button.onclick=()=>{
  try{
   const {name,data,info}=makeExport(pos.array,indices,width,Array.from(nav.children).indexOf(selected),grid.routeIncluded);
   const ext=button.dataset.file;
   const file=ext==='stl'?new Blob([data],{type:'model/stl'}):new Blob([JSON.stringify({...info,color:currentColor},null,2)],{type:'application/json'});
   const link=document.createElement('a');
   link.href=URL.createObjectURL(file);link.download=name+(grid.routeIncluded?'-route':'-terrain')+'.'+ext;
   root.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
   status.textContent=link.download+' の保存を要求しました。もう一方も同じ設定で保存してください。注文は行われません。';
  }catch{status.textContent='データを作成できませんでした。範囲と標高を確認してください。'}
 };
 host._dispose=()=>{unbind();geom.dispose();mat.dispose();renderer.dispose();renderer.forceContextLoss();root.replaceChildren()};
 selected=nav.children[2];sizes.children[0].click();
}
