const formatBadges=tags=>tags.map(t=>'<span class="'+(/^(A3|A4|A5|M|L)$/.test(t)?'formatSize':/サイズ調整|マチ|指定|立体/.test(t)?'accent':'')+'">'+t+'</span>').join('');
function productSpec(p){
 if(p.dedicatedCup)return p.dedicatedCup;
 const range=p.gusset||p.staffSack||p.fieldLeg;
 if(range){
  const label=p.gusset?'マチ':p.staffSack?'側面高':'天板高';
  // 脚の全長から天板上の突出部を引いた値がスタジオの天板高。
  const offset=p.fieldLeg?5:0;
  return `FLG標準 ${label}${range.def-offset}mm<br>調整範囲 ${range.min-offset}〜${range.max-offset}mm`;
 }
 if(p.cooker)return `初期値（直径×高さ）<br>${p.cookerSize==='L'?'160×120':'110×100'}mm<br>調整範囲は寸法により変動`;
 return p.ridge?'登山記録で立体化・底面刻印':StudioCatalog.describe(p).note;
}
const cardTags=p=>[StudioCatalog.describe(p).size,p.dedicatedCup?'エバニュー専用':'',p.gusset||p.cooker||p.staffSack||p.fieldLeg?'サイズ調整OK':p.ridge?'立体模型':''].filter(Boolean);
const searchFields=p=>[p.name,p.id,p.url,...(p.oldIds||[]),spec(p),display(p),...cardTags(p),
  p.ridge?'立体地形 山 模型 登山記録 登山データ TRAIL GRAPH GPX FIT 底面刻印':p.fieldLeg?'高さ 色 マグネット テーブル 脚':'写真 イラスト 文字 ロゴ 色 登山記録 登山データ TRAIL GRAPH GPX FIT',
  p.zipper?'ファスナー シングル ダブル 左閉じ 右閉じ':'',/^OD\d+缶/.test(p.name)?'OD缶 ガス缶':'',p.staffSack?'サック STACK35':'',p.dedicatedCup?p.dedicatedCup+' EVERNEW':'',p.gusset?'マチ可変 FLG標準':''];
function photoChoices(diverse=false,part=null){
 const dlg=$('#photoPicker'),q=$('#photoQuery'),group=$('#photoGroup');
 const items=all.filter(p=>compatible(p,'photo')&&(!part||part.shapes.includes(p.shape)));
 if(diverse){
  const first=['flat','drawstring','tray','can','box','stackSack'].map(shape=>items.find(p=>p.shape===shape)).filter(Boolean);
  items.splice(0,items.length,...first,...items.filter(p=>!first.includes(p)));
 }
 q.value='';
 group.innerHTML=groups.map((name,i)=>!i||items.some(p=>category(p)===i)?'<option value="'+i+'">'+name+'</option>':'').join('');
 function update(){
  const terms=q.value.normalize('NFKC').trim().split(/\s+/).map(norm).filter(Boolean);
  const list=items.filter(p=>(!+group.value||category(p)===+group.value)&&terms.every(t=>searchFields(p).some(f=>norm(String(f)).includes(t))));
  $('#photoCount').textContent=list.length+'商品'+(list.length===items.length?'':' ／ 全'+items.length+'商品');
  $('#photoList').innerHTML=list.map(p=>{
   const thumb=p.id==='168896224'?'assets/thumbs/box.jpg':p.thumb;
   const tags=cardTags(p);
   const info=spec(p);
   return `<a href="${part?target(p,'color')+'&part='+part.key:target(p,'photo')}" aria-label="${full(p)}　${info.replaceAll('<br>',' ')}　${amount(p)} 税込"><span class="galleryImage"><img src="${thumb}" alt=""><span class="badges">${formatBadges(tags)}</span></span><b>${display(p)}</b><small>${info}</small><span class="price">${amount(p)} 税込</span><span class="pickItem">この商品を選ぶ <span aria-hidden="true">→</span></span></a>`;
  }).join('')||'<p>該当する商品がありません。</p><button type="button">検索条件をクリア</button>';
  const clear=$('#photoList button');
  if(clear)clear.onclick=()=>{q.value='';group.value='0';update();q.focus()};
  dlg.scrollTop=0;
 }
 q.oninput=group.onchange=update;
 dlg.onclick=e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}};
 const origin=window.scrollY;
 dlg.onclose=()=>window.scrollTo({top:origin,behavior:'instant'});
 update();dlg.showModal();dlg.scrollTop=0;
}
