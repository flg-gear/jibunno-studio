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
 </style><canvas aria-label="山の模型をドラッグで回転"></canvas><small>ドラッグで回転　／　サイズを選択</small><nav aria-label="一辺の長さ（mm）" style="grid-template-columns:repeat(3,1fr)"></nav><small>起伏の強さ</small><nav aria-label="起伏の強さ"></nav><output aria-live="polite"></output><small>各サイズのAを基準に起伏を調整。画面では模型を同じ幅で表示します。BASEは上下の保護材・外装込みで40 mm以内が条件です。発送方法は実測後に確定します。</small><small>国土地理院の標高タイルを加工</small>`;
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
 const geom=new T.BufferGeometry(),pts=[],indices=[],colors=[],edge=[];
 const land=new T.Color(0x456d60),trail=new T.Color(0xffab48);
 for(let a=0;a<n*n;a++){
  const i=a%n,j=Math.floor(a/n);
  pts.push(i*96/(n-1)-48,48-j*96/(n-1),0);
  colors.push(...land.clone().lerp(trail,mask[a*4+3]/255).toArray());
  if(i<n-1&&j<n-1)indices.push(a,a+n,a+1,a+1,a+n,a+n+1);
 }
 for(let i=0;i<n-1;i++)edge.push(i);
 for(let i=0;i<n-1;i++)edge.push(n-1+i*n);
 for(let i=0;i<n-1;i++)edge.push(n*n-1-i);
 for(let i=0;i<n-1;i++)edge.push(n*(n-1-i));
 edge.forEach((a,i)=>{
  const j=(i+1)%edge.length,b=edge[j],k=n*n;
  pts.push(pts[a*3],pts[a*3+1],0);colors.push(...land.toArray());
  indices.push(a,b,k+i,b,k+j,k+i);
 });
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
   selected=btn;
   for(const b of nav.children)b.setAttribute('aria-pressed',String(btn===b));
   let max=0;
   heights.forEach((h,a)=>{
    const z=2+(range>0?14*factor*width/96*(h-lo)/range:0)+1.1*mask[a*4+3]/255;
    pos.setZ(a,z*96/width);max=Math.max(max,z);
   });
   pos.needsUpdate=true;geom.computeBoundingSphere();draw();
   const mm=Math.ceil(max*10-1e-8)/10;
   root.querySelector('output').textContent='模型高さ '+mm.toFixed(1)+' mm　'+(mm>=40?'Yahoo!フリマ向け':'梱包に使える厚さ '+(40-mm).toFixed(1)+' mm');
  };
 });
 host._dispose=()=>{geom.dispose();mat.dispose();renderer.dispose();renderer.forceContextLoss();root.replaceChildren()};
 selected=nav.children[2];sizes.children[0].click();
}
