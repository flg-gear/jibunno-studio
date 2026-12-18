import {meshGrid,makeExport} from './ridge-export.mjs';
import * as T from 'three';
export function mountRidge(host,{n,heights,tracks}){
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{display:block;color:#133e38;font:14px/1.65 system-ui;text-align:left}
 canvas{display:block;width:100%;aspect-ratio:1.25;touch-action:none;border-radius:15px}
 nav{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:10px 0}
 button{font:inherit;color:inherit;background:transparent;border:1px solid #aac1b9;border-radius:10px;padding:8px 0}
 button[aria-pressed=true]{color:white;background:#123e38;border-color:#123e38}
 output{display:block;font-weight:bold;font-size:15px}small{display:block;margin-top:8px;color:#50665d}
 </style><canvas aria-label="山の模型をドラッグで回転"></canvas><small>ドラッグで回転　／　サイズを選択</small><nav aria-label="一辺の長さ（mm）" style="grid-template-columns:repeat(3,1fr)"></nav><small>起伏の強さ</small><nav aria-label="起伏の強さ"></nav><output aria-live="polite"></output> <button type="button" id="ridgePrepare" style="width:100%;font-weight:bold;padding:12px">この地形で入稿へ</button>
 <small id="ridgeHint" aria-live="polite"></small><small>各サイズのAを基準に起伏を調整。画面では模型を同じ幅で表示します。</small><small><a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">地理院タイル（標高タイル）を加工</a></small>
 <section><p><strong>RIDGE 96　起伏 C　オリーブ</strong><br>軌跡も地形と同じオリーブ色で盛り上げます。ほかのサイズと起伏は見本です。</p>
 <p>元のGPX・FIT、緯度経度、日時は添付しません。形状から場所を推測できるため、範囲を確認してください。</p>
</section>
 <details><summary>製作用データを端末に保存</summary>
 <small>STLに地形と歩いた軌跡を立体で記録します。元のGPX・FIT、緯度経度、日時は添付しませんが、形状から場所を推測できます。共有する前に範囲を確認してください。</small>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px"><button type="button" data-file="stl">STLを保存</button><button type="button" data-file="json">仕様JSONを保存</button></div>
 <small role="status">保存操作で送信・注文は行われません。</small></details>`;
 const canvas=root.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setSize(1200,960,false);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-82,82,65.6,-65.6,.1,500);
 scene.background=new T.Color(0xe6ebe4);
 const light=new T.DirectionalLight(0xfff4dc,2.5);
 light.position.set(-90,-20,75); scene.add(light,new T.AmbientLight(0xeefaff,1.1));
 const map=document.createElement('canvas');map.width=map.height=n;
 const ctx=map.getContext('2d');ctx.lineWidth=3.75;ctx.lineJoin=ctx.lineCap='round';
 for(const seg of tracks){ctx.beginPath();for(const [x,y] of seg)ctx.lineTo(x+.5,y+.5);ctx.stroke()}
 const mask=ctx.getImageData(0,0,n,n).data;
 const lo=Math.min(...heights),range=Math.max(...heights)-lo;
 const geom=new T.BufferGeometry(),{pts,indices}=meshGrid(n),colors=[];
 const land=new T.Color(0x686e45),trail=new T.Color(0x686e45);
 for(let a=0;a<pts.length/3;a++)colors.push(...(a<n*n?land.clone().lerp(trail,mask[a*4+3]/255):land).toArray());
 const pos=new T.Float32BufferAttribute(pts,3);
 geom.setAttribute('position',pos);geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(indices);
 const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true});
 scene.add(new T.Mesh(geom,mat));
 let yaw=.68,pitch=.57;
 function draw(){
  const r=200*Math.cos(pitch);camera.up.set(0,0,1);
  camera.position.set(r*Math.sin(yaw),-r*Math.cos(yaw),15+200*Math.sin(pitch));
  camera.lookAt(0,0,15);renderer.render(scene,camera);
 }
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
 canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  yaw-=e.movementX*.012;pitch=Math.max(.12,Math.min(1.5,pitch+e.movementY*.01));draw();
 };
 const prepare=root.querySelector('#ridgePrepare'),hint=root.querySelector('#ridgeHint');
 const eligibleTrack=tracks.some(seg=>seg.length>1&&seg.some(([x,y])=>x!==seg[0][0]||y!==seg[0][1]))&&mask.some((v,i)=>i%4===3&&v>0);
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
   prepare.textContent=open?'この地形で入稿へ':'入稿受付は準備中です';
   prepare.disabled=!open||!eligibleTrack||width!==96||i!==2;
   prepare.style.background=prepare.disabled?'#e3e7e5':'#123e38';
   prepare.style.color=prepare.disabled?'#59635f':'white';
   hint.textContent=!open?'現在は立体プレビューのみご利用いただけます。':!eligibleTrack?'軌跡のある範囲を選んでください。':prepare.disabled?'この設定は見本です。入稿には96 mm・Cを選んでください。':'次に内容を確認します。ここでは送信・注文されません。';
   status.textContent='保存操作で送信・注文は行われません。';
   for(const b of nav.children)b.setAttribute('aria-pressed',String(btn===b));
   let max=0;
   heights.forEach((h,a)=>{
    const z=2+(range>0?14*factor*width/96*(h-lo)/range:0)+1.1*mask[a*4+3]/255;
    pos.setZ(a,z*96/width);max=Math.max(max,z);
   });
   pos.needsUpdate=true;geom.computeBoundingSphere();draw();
   const mm=Math.round(max*10)/10;
   root.querySelector('output').textContent='模型の高さ　約'+mm.toFixed(1)+' mm';
  };
 });
 prepare.onclick=()=>{
  if(width!==96||selected!==nav.children[2]||!eligibleTrack||!host.isConnected||prepare.disabled)return;
  try{
   const {data,info}=makeExport(pos.array,indices,width,2);
   const stl=new Blob([data],{type:'model/stl'});
   const meta={...info,color:'オリーブ',material:'PLA+',routeIncluded:true};
   host.closest('dialog')?.close();
   window.dispatchEvent(new CustomEvent('ridge-ready',{detail:{stl,meta}}));
  }catch{hint.textContent='形状を作成できませんでした。印刷範囲を確認してください。'}
 };
 const status=root.querySelector('[role=status]');
 for(const button of root.querySelectorAll('[data-file]'))button.onclick=()=>{
  try{
   const {name,data,info}=makeExport(pos.array,indices,width,Array.from(nav.children).indexOf(selected));
   const ext=button.dataset.file;
   const file=ext==='stl'?new Blob([data],{type:'model/stl'}):new Blob([JSON.stringify(info,null,2)],{type:'application/json'});
   const link=document.createElement('a');
   link.href=URL.createObjectURL(file);link.download=name+'.'+ext;
   root.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
   status.textContent=link.download+' の保存を要求しました。もう一方も同じ設定で保存してください。注文は行われません。';
  }catch{status.textContent='データを作成できませんでした。範囲と標高を確認してください。'}
 };
 host._dispose=()=>{geom.dispose();mat.dispose();renderer.dispose();renderer.forceContextLoss();root.replaceChildren()};
 selected=nav.children[2];sizes.children[0].click();
}
