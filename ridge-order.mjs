import {ridgeGeometry,makeExport} from './ridge-export.mjs?v=96route1';
import {colorPicker,validColor,currentColor} from './ridge-colors.mjs?v=96route1';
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
 reviewRidge(vertices,indices,grid.routeIncluded);
}
export function reviewRidge(vertices,indices,routeIncluded,closeModel){
 if(!window.RIDGE_ORDER_ENABLED||busy||dialog.open)return;
 const {data,info}=makeExport(vertices,indices,96,2,routeIncluded);
 if(!(info.height>2))throw Error("選んだ範囲は平坦で模型に起伏がありません。範囲を変更してください。");
 const stl=new Blob([data],{type:'model/stl'});
 const meta={...info,color:currentColor,material:'PLA+'};
 closeModel?.();
 window.dispatchEvent(new CustomEvent('ridge-ready',{detail:{stl,meta}}));
}
const local=['127.0.0.1','localhost'].includes(location.hostname);
const dialog=document.createElement('dialog');document.body.append(dialog);
const root=dialog.appendChild(document.createElement('div')).attachShadow({mode:'open'});
dialog.style.cssText='width:min(490px,94vw);padding:0;border:0;border-radius:18px;max-height:90dvh;background:#fbfaf5;margin:auto';
const q=s=>root.querySelector(s);
let job,rev=0,busy=false,receipt='',confirmed=false;
const item='169956002';
function paint(){
root.innerHTML=`<style>*{box-sizing:border-box}section{padding:clamp(20px,5vw,34px);font:15px/1.75 system-ui;color:#183931}small{font-weight:bold;color:#926036;letter-spacing:.08em}h2{font-size:23px;margin:10px 0}p{margin:12px 0}hr{border:0;border-top:1px solid #d7dfd5}button,a{font:inherit;font-weight:bold;display:block;padding:12px;background:#143e34;color:white;border:0;border-radius:9px;width:100%;cursor:pointer;text-align:center;text-decoration:none;margin-top:12px}button:disabled{opacity:.45;cursor:default}.back{background:transparent;color:#183931}label{display:flex;align-items:start;gap:10px;margin:16px 0}input{width:20px;height:20px;accent-color:#143e34;flex:none}output{display:block;background:#e4eadd;text-align:center;font:bold 19px monospace;padding:18px;overflow-wrap:anywhere}b{display:block;font-size:19px}[role=status]{color:#964017}</style>
<section><small>TRAIL GRAPH　/　${local?'動作確認用':'RIDGE 96'}</small>
<h2>${confirmed?'受付番号をBASEに入力':'立体模型の入稿内容'}</h2>
<b>RIDGE 96　${job.meta.color}</b>96 × 96 × 約${job.meta.height.toFixed(1)} mm　／　起伏 C<br>軌跡の盛り上げ　${job.meta.routeIncluded?'あり':'なし（地形のみ）'}<br>2,490円（税込・送料込み）<hr>
${confirmed?`<p>入稿が完了しました。注文はまだ確定していません。</p><output></output><button id="copy">受付番号をコピー</button><p>BASEの商品ページで「デザイン受付番号」に貼り付けてから、購入手続きに進んでください。</p>${local?'<button id="mock">BASEの入力を試す</button>':'<a href="https://shop.flg-gear.jp/items/169956002" target="_blank" rel="noopener">BASEで購入手続きへ ↗</a>'}`:`<p>${job.meta.routeIncluded?'選んだ地形と軌跡を同じ色で造形します。':'選んだ範囲の地形だけを造形します。'}元の登山記録ファイルや日時、緯度経度は送りません。形から場所を推測できる場合があります。</p><label><input type="checkbox">範囲と軌跡の有無を確認し、製作用データの送信に同意します。</label><button id="send" disabled>${local?'テスト入稿して番号を受け取る':'入稿して受付番号を受け取る'}</button>`}
<p role="status"></p>${local?'<small>この端末でのテストです。店舗への送信・購入はありません。</small>':''}<button class="back">閉じる</button></section>`;
q('.back').onclick=()=>dialog.close();
if(!confirmed){q('input').onchange=e=>q('#send').disabled=!e.target.checked;q('#send').onclick=send;return}
q('output').textContent=receipt;
q('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(receipt);q('#copy').textContent='コピーしました'}catch{q('[role=status]').textContent='番号を長押ししてコピーしてください。'}};
if(local)q('#mock').onclick=()=>{
q('#mock').outerHTML='<hr><b>BASE 注文欄の見本</b><small>実際の購入画面とは異なります</small><p>デザイン受付番号</p><input maxlength="20" aria-label="デザイン受付番号" style="width:100%;height:46px;font-size:16px"><button id="match">番号を照合する</button>';
q('#match').onclick=()=>q('[role=status]').textContent=q('input').value.trim()===receipt?'一致しました。RIDGE 96・'+job.meta.color+'のテスト入稿です。':'入稿した番号と一致しません。';q('input').focus()};
}
async function send(){
 if(busy||!q('input').checked)return;
 const version=rev;busy=true;q('#send').disabled=true;q('.back').disabled=true;q('input').disabled=true;q('[role=status]').textContent='造形データを確認しています…';
 try{
 let result;
 if(local){let f=new FormData();f.append('stl',job.stl,'ridge.stl');f.append('meta',JSON.stringify(job.meta));const r=await fetch('/api/ridge',{method:'POST',body:f});result=await r.json();if(!r.ok||result.item!==item||!/^RG-[A-Z0-9]{12}$/.test(result.id))throw Error(result.error||'受付に失敗しました。')}
 else{if(location.origin!=='https://flg-gear.github.io' || !window.RIDGE_ORDER_ENABLED)throw Error('現在は受付準備中です。');const {sendProduction}=await import('./ridge-gas.mjs?v=96route1');receipt ||= makeReceipt();result=await sendProduction(job,receipt,ENDPOINT);if(result.id!==receipt)throw Error('受付番号を確認できませんでした。')}
 if(version!==rev)return;receipt=result.id;confirmed=true;paint();dialog.scrollTop=0;
 }catch(e){if(version===rev){q('[role=status]').textContent='入稿できませんでした。'+e.message;q('.back').disabled=false;q('#send').disabled=false;q('input').disabled=false}}
 finally{busy=false}
}
dialog.oncancel=e=>{if(busy)e.preventDefault()};
window.addEventListener('ridge-reset',()=>{rev++;job=null;receipt='';confirmed=false;dialog.close()});
window.addEventListener('ridge-ready',e=>{const m=e.detail.meta;if(busy||m.model!=='RIDGE-96-C'||!validColor(m.color)||typeof m.routeIncluded!=='boolean'||m.width!==96||m.depth!==96||!(m.height>2&&m.height<=31.101))return;job=e.detail;paint();dialog.showModal();dialog.scrollTop=0});
