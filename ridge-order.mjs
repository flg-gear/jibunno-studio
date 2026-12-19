import {ridgeGeometry,makeExport} from './ridge-export.mjs?v=96route1';
import {colors,colorPicker,validColor,currentColor} from './ridge-colors.mjs?v=96route1';
colorPicker(document.getElementById('ridgeColors'));
colorPicker(document.getElementById('ridgePreviewColors'));
function showSelectedColor(){document.getElementById('ridgeSelectedColor').textContent=currentColor;}
window.addEventListener('ridge-color',showSelectedColor);
showSelectedColor();
export function reviewDirect(grid){
 const {pts,indices,eligibleTrack,shape}=ridgeGeometry(grid);
 if(!eligibleTrack)throw Error('軌跡のある範囲を選んでください。');
 const vertices=Float32Array.from(pts);
 shape(vertices,96,2);
 reviewRidge(vertices,indices,grid.routeIncluded,null,grid.engravingOptions,grid.summitOptions);
}
export function reviewRidge(vertices,indices,routeIncluded,closeModel,engravingOptions,summitOptions){
 if(!window.RIDGE_ORDER_ENABLED||busy||dialog.open)return;
 const {data,info}=makeExport(vertices,indices,96,2,routeIncluded);
 if(!(info.height>2))throw Error("選んだ範囲は平坦で模型に起伏がありません。範囲を変更してください。");
 const stl=new Blob([data],{type:'model/stl'});
 const meta={...info,color:currentColor,material:'PLA+'};
 closeModel?.();
 window.dispatchEvent(new CustomEvent('ridge-ready',{detail:{stl,meta,engravingOptions,summitOptions}}));
}
const local=['127.0.0.1','localhost'].includes(location.hostname);
const dialog=document.createElement('dialog');document.body.append(dialog);
const root=dialog.appendChild(document.createElement('div')).attachShadow({mode:'open'});
dialog.style.cssText='width:min(490px,94vw);padding:0;border:0;border-radius:18px;max-height:90dvh;background:#fbfaf5;margin:auto';
const q=s=>root.querySelector(s);
let job,rev=0,busy=false,receipt='',confirmed=false;
const item='169956002';
function makeTextMask(text){
 const canvas=document.createElement('canvas');
 canvas.width=120;canvas.height=24;
 const ctx=canvas.getContext('2d');
 ctx.font='500 21px "Hiragino Sans","Yu Gothic","Meiryo",sans-serif';
 ctx.textAlign='center';
 const m=ctx.measureText(text);
 ctx.translate(60,12);
 ctx.scale(Math.min(1,117/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)),Math.min(1,21/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)));
 ctx.fillText(text,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
 const pixels=ctx.getImageData(0,0,120,24).data;
 const alpha=i=>pixels[4*i+3];
 const bits=new Uint8Array(2880);
 for(let y=1;y<23;y++)for(let x=1;x<119;x++){
  const i=y*120+x;
  bits[i]=alpha(i)>=112?1:0;
 }
 // Never leave two engraved cells touching only at a corner.
 let changed;
 do{
  changed=false;
  for(let y=1;y<22;y++)for(let x=1;x<118;x++){
   const i=y*120+x;
   if(bits[i]===bits[i+121]&&bits[i+1]===bits[i+120]&&bits[i]!==bits[i+1]){
    const a=bits[i]?i+1:i,b=bits[i]?i+120:i+121;
    bits[alpha(a)>=alpha(b)?a:b]=1;
    changed=true;
   }
  }
 }while(changed);
 return bits.includes(1)?bits.join(''):'';
}
function paint(){
 const engraving=job.meta.ridgeEngraving;
 const options=job.engravingOptions||{};
root.innerHTML=`<style>*{box-sizing:border-box}section{padding:clamp(20px,5vw,34px);font:15px/1.75 system-ui;color:#183931}small{font-weight:bold;color:#926036;letter-spacing:.08em}h2{font-size:23px;margin:10px 0}p{margin:12px 0}hr{border:0;border-top:1px solid #d7dfd5}button,a{font:inherit;font-weight:bold;display:block;padding:12px;background:#143e34;color:white;border:0;border-radius:9px;width:100%;cursor:pointer;text-align:center;text-decoration:none;margin-top:12px}button:disabled{opacity:.45;cursor:default}.back{background:transparent;color:#183931}label{display:flex;align-items:start;gap:10px;margin:16px 0}input{width:20px;height:20px;accent-color:#143e34;flex:none}output{display:block;background:#e4eadd;text-align:center;font:bold 19px monospace;padding:18px;overflow-wrap:anywhere}b{display:block;font-size:19px}[role=status]{color:#964017}#recordBox label{display:grid;align-items:center;grid-template-columns:5em minmax(0,1fr);margin:8px 0}
#recordBox input,#engraveSummit{min-width:0;width:100%;height:44px;font:16px system-ui;padding:8px;border:1px solid #76887e;border-radius:6px}
#recordBox input[aria-invalid=true]{border-color:#964017}
#resetRecord{background:transparent;color:#143e34;border:1px solid #76887e;padding:8px;font-size:14px}
</style>
<section><small>TRAIL GRAPH　/　${local?'動作確認用':'RIDGE 96'}</small>
<h2>${confirmed?'受付番号をBASEに入力':'立体模型の入稿内容'}</h2>
<b>RIDGE 96　${job.meta.color}</b>96 × 96 × 約${job.meta.height.toFixed(1)} mm　／　起伏 C<br>軌跡の盛り上げ　${job.meta.routeIncluded?'あり':'なし（地形のみ）'}<br>2,490円（税込・送料込み）<hr>
${!confirmed?`<strong>底面刻印（任意）</strong>
<label><input type="checkbox" id="engrave">登山記録を刻印する</label>
<div id="recordBox" hidden>
<p style="font-size:13px">日付は記録の開始日（日本時間）です。登頂日に変更できます。記録上の最高地点は山頂と異なる場合があります。刻印しない項目は空欄にしてください。</p>
<label>日付<input id="engraveDate" type="text" placeholder="YYYY-MM-DD" autocomplete="off" aria-describedby="recordError"></label>
<label>距離（km）<input id="engraveKm" type="text" inputmode="decimal" placeholder="20.8" autocomplete="off" aria-describedby="recordError"></label>
<div id="summitBox" hidden>
<p id="summitHelp" style="font-size:13px">近くを通った山を記録順に表示します。登頂を保証するものではありません。山を選ぶと標高を公称値に、日付を通過日（日本時間）に変更します。通過日が不明なら日付は変わりません。</p>
<select id="engraveSummit" aria-label="標高と日付の候補" aria-describedby="summitHelp"></select>
<p style="font-size:12px;margin:4px 0 12px">出典　国土地理院「日本の主な山岳」</p>
</div>
<label>標高（m）<input id="engraveHigh" type="text" placeholder="3005" autocomplete="off" aria-describedby="recordError"></label>
<p id="recordError" role="alert" style="color:#964017;font-size:14px"></p>
<button type="button" id="resetRecord">元の登山記録に戻す</button></div>
<label><input type="checkbox" id="addText">好きな文字を刻印する</label>
<div id="textBox" hidden><input id="engraveText" aria-label="底面の文字" aria-describedby="textHelp textError" type="text" autocomplete="off" placeholder="例　槍ヶ岳" style="width:100%;height:46px;padding:8px;font:16px system-ui;border:1px solid #76887e;border-radius:6px">
<p id="textHelp" style="font-size:13px">日本語・英数字・空白・一部の記号（・ ! ? &amp; + - など）で6文字まで。細かい文字はつぶれるため、下の仕上がりをご確認ください。</p>
<p id="textError" role="alert" style="color:#964017"></p></div>`:'<p>底面刻印　'+(engraving?'あり':'なし')+'</p>'}
<div aria-live="polite" id="bottom" hidden><small>底面イメージ</small><canvas width="600" height="600" aria-hidden="true" style="width:min(100%,244px);display:block;margin:8px auto"></canvas><pre style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></pre></div>
${confirmed?`<p>入稿が完了しました。注文はまだ確定していません。</p><output></output><button id="copy">受付番号をコピー</button><p>BASEの商品ページで「デザイン受付番号」に貼り付けてから、購入手続きに進んでください。</p>${local?'<button id="mock">BASEの入力を試す</button>':'<a href="https://shop.flg-gear.jp/items/169956002" target="_blank" rel="noopener">BASEで購入手続きへ ↗</a>'}`:`<p>${job.meta.routeIncluded?'選んだ地形と軌跡を同じ色で造形します。':'選んだ範囲の地形だけを造形します。'}刻印を選んだ場合は、上に表示した刻印内容も送ります。元の記録ファイル、時刻、緯度経度は送りません。形から場所を推測できる場合があります。</p><label><input id="consent" type="checkbox">範囲・軌跡・底面刻印を確認し、製作用データの送信に同意します。</label><button id="send" disabled>${local?'テスト入稿して番号を受け取る':'入稿して受付番号を受け取る'}</button>`}
<p role="status"></p>${local?'<small>この端末でのテストです。店舗への送信・購入はありません。</small>':''}<button class="back">閉じる</button></section>`;
q('.back').onclick=()=>dialog.close();
function preview(values){
 q('#bottom').hidden=!values;
 const lines=values?[values.date,values.km&&values.km+' KM',values.high&&values.high+' M'].filter(Boolean):[];
 q('pre').textContent=[values?.text,...lines].filter(Boolean).join('\n');
 if(!values)return;
 const glyph={
    '0':[31,17,17,17,17,17,31], '1':[4,28,4,4,4,4,31],
    '2':[31,1,1,31,16,16,31], '3':[31,1,1,15,1,1,31],
    '4':[17,17,17,31,1,1,1], '5':[31,16,16,31,1,1,31],
    '6':[31,16,16,31,17,17,31], '7':[31,1,1,3,2,6,4],
    '8':[31,17,17,31,17,17,31], '9':[31,17,17,31,1,1,31],
    'K':[17,19,22,28,22,19,17], 'M':[17,27,31,21,17,17,17],
    '-':[0,0,0,31,0,0,0], '.':[0,0,0,0,0,0,4], ' ':[0,0,0,0,0,0,0]
  };
 const ctx=q('canvas').getContext('2d');
 ctx.fillStyle=colors[job.meta.color];ctx.fillRect(0,0,600,600);
 const textY=[0,-5,-10.2,-15.4][lines.length];
 if(values.mask){
  const x0=75,y0=300+(textY-7.2)*6.25;
  for(const [shift,fill] of [[1,'#ffffff66'],[0,'#000000ab']]){
   ctx.fillStyle=fill;
   for(let i=0;i<2880;i++)if(values.mask[i]==='1'){
    const x=i%120,y=Math.floor(i/120);
    const left=Math.round(x0+x*3.75),top=Math.round(y0+y*3.75);
    ctx.fillRect(left,top+shift,Math.round(x0+(x+1)*3.75)-left,Math.round(y0+(y+1)*3.75)-top);
   }
  }
 }
 lines.forEach((line,i)=>{
   const x0=(600-(6*line.length-1)*5)/2,y0=282.5+(values.mask?(textY+14.4)*6.25+65*i:65*(i-(lines.length-1)/2));
   for(const [shift,fill] of [[1,'#ffffff66'],[0,'#000000ab']]){
     ctx.fillStyle=fill;
     for(let j=0;j<line.length;j++)for(let y=0;y<7;y++)for(let x=0;x<5;x++)
       if(glyph[line[j]][y]&(16>>x))ctx.fillRect(x0+5*(6*j+x),y0+5*y+shift,5,5);
   }
 });
}
preview(engraving);
if(!confirmed){
 const toggle=q('#engrave'),add=q('#addText'),field=q('#engraveText'),consent=q('#consent');
 const inputs={date:q('#engraveDate'),km:q('#engraveKm'),high:q('#engraveHigh')};
 const summit=q('#engraveSummit');
 function applySummit(){
  if(summit.value==='record'){
   inputs.high.value=options.high??'';
   inputs.date.value=options.date??'';
  }else if(summit.value!=='manual'){
   const peak=job.summitOptions[Number(summit.value)];
   inputs.high.value=String(peak.alt);
   if(peak.date)inputs.date.value=peak.date;
  }
 }
 function restoreRecord(){
  const peaks=job.summitOptions||[];
  q('#summitBox').hidden=!peaks.length;
  summit.replaceChildren(new Option(options.high?'記録の最高値（'+options.high+' m）と開始日':'記録の初期値（標高なし）','record'));
  peaks.forEach((peak,i)=>summit.add(new Option((i+1)+'　'+peak.name+'　'+peak.alt+' m　'+(peak.date||'通過日不明'),String(i))));
  summit.add(new Option('手入力','manual'));
  for(const [key,input] of Object.entries(inputs))input.value=options[key]??'';
 }
 function update(){
  const values={},errors=[];
  q('#recordBox').hidden=!toggle.checked;
  for(const [key,input] of Object.entries(inputs)){
   const raw=toggle.checked?input.value.normalize('NFKC').trim():'';
   let message='';
   if(raw&&key==='date'){
    const date=raw.replaceAll('/','-');
    const time=Date.parse(date+'T00:00:00Z');
    if(!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)
     message='日付は実在する年月日で入力してください（例 2026-09-19）。';
    else values.date=date;
   }else if(raw&&key==='km'){
    if(!/^\d{1,4}(?:\.\d)?$/.test(raw))message='距離は0〜9999.9 kmで、小数第1位まで入力できます。';
    else values.km=Number(raw).toFixed(1);
   }else if(raw&&key==='high'){
    if(!/^-?\d{1,4}$/.test(raw))message='標高は−9999〜9999 mの整数で入力してください。';
    else values.high=String(Number(raw));
   }
   input.setAttribute('aria-invalid',String(!!message));
   if(message)errors.push(message);
  }
  if(toggle.checked&&!Object.keys(values).length&&!errors.length&&!add.checked)
   errors.push('1項目以上入力するか、「登山記録を刻印する」を解除してください。');
  q('#recordError').textContent=errors.join(' ');
  let error='';
  q('#textBox').hidden=!add.checked;
  if(add.checked){
   const text=field.value.normalize('NFC').trim();
   if(!text)error='刻印したい文字を入力してください。';
   else if(!/^[ぁ-ゖァ-ヺー々〆〇一-鿿a-zA-Z0-9Ａ-Ｚａ-ｚ０-９ 　・.!?&+_()／！？＆＋（）\/-]{1,6}$/u.test(text))error='使える文字で6文字以内にしてください。';
   else{
    const mask=makeTextMask(text);
    if(mask)Object.assign(values,{text,mask});
    else error='文字を描けませんでした。別の文字をお試しください。';
   }
  }
  if(Object.keys(values).length&&!error&&!errors.length)job.meta.ridgeEngraving=values;
  else delete job.meta.ridgeEngraving;
  q('#textError').textContent=error;
  field.setAttribute('aria-invalid',String(!!error));
  receipt='';consent.checked=false;consent.disabled=!!error||!!errors.length;q('#send').disabled=true;
  q('[role=status]').textContent='';
  preview(job.meta.ridgeEngraving);
 }
 restoreRecord();
 toggle.onchange=update;
 summit.onchange=()=>{applySummit();update()};
 for(const input of Object.values(inputs))input.oninput=()=>{
  if(input!==inputs.km)summit.value='manual';
  update();
 };
 q('#resetRecord').onclick=()=>{restoreRecord();update()};
 add.onchange=()=>{update();if(add.checked)field.focus()};
 field.oninput=update;
 consent.onchange=()=>q('#send').disabled=!consent.checked||consent.disabled;
 q('#send').onclick=send;return
}
q('output').textContent=receipt;
q('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(receipt);q('#copy').textContent='コピーしました'}catch{q('[role=status]').textContent='番号を長押ししてコピーしてください。'}};
if(local)q('#mock').onclick=()=>{
q('#mock').outerHTML='<hr><b>BASE 注文欄の見本</b><small>実際の購入画面とは異なります</small><p>デザイン受付番号</p><input maxlength="20" aria-label="デザイン受付番号" style="width:100%;height:46px;font-size:16px"><button id="match">番号を照合する</button>';
q('#match').onclick=()=>q('[role=status]').textContent=q('input').value.trim()===receipt?'一致しました。RIDGE 96・'+job.meta.color+'のテスト入稿です。':'入稿した番号と一致しません。';q('input').focus()};
}
async function send(){
 if(busy||q('#consent').disabled||!q('#consent').checked)return;
 const version=rev;busy=true;q('#send').disabled=true;q('.back').disabled=true;root.querySelectorAll('input,select,#resetRecord').forEach(el=>el.disabled=true);q('[role=status]').textContent='造形データを確認しています…';
 try{
 let result;
 if(local){let f=new FormData();f.append('stl',job.stl,'ridge.stl');f.append('meta',JSON.stringify(job.meta));const r=await fetch('/api/ridge',{method:'POST',body:f});result=await r.json();if(!r.ok||result.item!==item||!/^RG-[A-Z0-9]{12}$/.test(result.id))throw Error(result.error||'受付に失敗しました。')}
 else{if(location.origin!=='https://flg-gear.github.io' || !window.RIDGE_ORDER_ENABLED)throw Error('現在は受付準備中です。');const {sendProduction}=await import('./ridge-gas.mjs?v=96engrave1');receipt ||= makeReceipt();result=await sendProduction(job,receipt,ENDPOINT);if(result.id!==receipt)throw Error('受付番号を確認できませんでした。')}
 if(version!==rev)return;receipt=result.id;confirmed=true;paint();dialog.scrollTop=0;
 }catch(e){if(version===rev){q('[role=status]').textContent='入稿できませんでした。'+e.message;q('.back').disabled=false;q('#send').disabled=false;root.querySelectorAll('input,select,#resetRecord').forEach(el=>el.disabled=false)}}
 finally{busy=false}
}
dialog.oncancel=e=>{if(busy)e.preventDefault()};
window.addEventListener('ridge-reset',()=>{rev++;job=null;receipt='';confirmed=false;dialog.close()});
window.addEventListener('ridge-ready',e=>{const m=e.detail.meta;if(busy||m.model!=='RIDGE-96-C'||!validColor(m.color)||typeof m.routeIncluded!=='boolean'||m.width!==96||m.depth!==96||!(m.height>2&&m.height<=31.101))return;if(job?.meta.ridgeEngraving){receipt='';confirmed=false}job=e.detail;paint();dialog.showModal();dialog.scrollTop=0});
