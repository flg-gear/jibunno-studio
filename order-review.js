// Review, then explicitly confirm the prepared order.
(()=>{
 const dlg=copyOrder, form=dlg.querySelector('form'), fields=document.createElement('section');
 fields.style.cssText='margin:12px 0;padding:14px;background:#e9f2ed;border-radius:12px;font-size:14px;line-height:1.6';
 fields.innerHTML='<strong>入稿前の確認</strong><p style="margin:5px 0">この端末内で製作用データを作ります。送信はしません。</p>';
 const checks=['agreeRights','agreeTerms','agreeCancel'];
 checks.forEach((id,i)=>{
   const l=document.createElement('label');
   l.style.cssText='display:flex;align-items:flex-start;gap:8px;padding:9px 0';
   $(id).style.cssText='width:20px;height:20px;flex:none;accent-color:#143e34';
   l.append($(id),['写真・ロゴなどの使用許可を確認しました。','仕上がりの色や寸法には多少の差が出ることを確認しました。','製作できない場合は注文がキャンセルされることを確認しました。'][i]);
   fields.append(l);
 });
 // 100dpi未満の画像があるときだけ出す了承。開くたびに未チェックへ戻し、その時の画像に結び付ける
 const dpiBox=document.createElement('label'),dpiCheck=document.createElement('input'),dpiText=document.createElement('span');
 dpiBox.id='agreeDpiRow';dpiBox.hidden=true;dpiCheck.type='checkbox';dpiCheck.id='agreeDpi';
 dpiCheck.style.cssText='width:20px;height:20px;flex:none;accent-color:#143e34';dpiBox.append(dpiCheck,dpiText);fields.append(dpiBox);
 function syncDpi(){
   const low=state.product.fieldLeg?{key:'',labels:[]}:lowDpi();
   dpiCheck.checked=false;dpiCheck.dataset.key=low.key;dpiBox.hidden=!low.key;
   dpiBox.style.cssText=low.key?'display:flex;align-items:flex-start;gap:8px;padding:9px;margin-bottom:10px;background:#fdf3e1;border-radius:8px':'display:none';
   dpiText.textContent=low.key?low.labels.join('・')+'の画像が粗く、ぼやけて見える可能性があることを了承しました。':'';
 }
 const btn=document.createElement('button'),msg=document.createElement('p'),pic=document.createElement('img');
 btn.type='button';btn.id='checkFabric';btn.textContent='入稿データを確認する';btn.style.cssText='width:100%;background:#143e34;color:white;font-weight:700;min-height:48px;border-radius:10px';
 msg.setAttribute('role','status');msg.className='proofStatus';msg.style.overflowWrap='anywhere';
 pic.alt='注文内容の確認用プレビュー';pic.style.cssText='width:100%;max-height:220px;object-fit:contain';
 const checkout=document.createElement('div');
 fields.append(btn,msg,pic,checkout);form.querySelector('ol').before(fields);
 if(ENDPOINT){
   fields.querySelector('p').textContent='製作用データを確認した後、送信ボタンを押してください。';
   form.querySelector('p.small').textContent='入稿だけでは注文は確定しません。';
   form.querySelector('ol li div').hidden=true;
 }
 const api=()=>state.product.fieldLeg?window.PlateRelease:window.FabricRelease;
 let epoch=0;
 function reset(){checkout.replaceChildren();epoch++;msg.textContent='';pic.hidden=true;pic.removeAttribute('src');btn.disabled=false}
 dlg.onclose=reset;fields.onchange=e=>{if(checks.includes(e.target.id)||e.target===dpiCheck)reset()};
 $('itemOrderDemo').onclick=()=>{
   reset();checks.forEach(id=>{$(id).disabled=false;$(id).checked=false});syncDpi();
   const p=state.product, lines=dlg.querySelectorAll('li p'), list=dlg.querySelector('ol');
   list.hidden=false;fields.hidden=false;fields.querySelector('label').lastChild.textContent=p.fieldLeg?'天板高と脚の仕様を確認しました。':'写真・ロゴなどの使用許可を確認しました。';
   dlg.querySelector('h2').textContent='ご注文までの流れ';
   try{
     const order=api().resolve();
     lines[0].textContent=[p.name,p.gusset?(order.standard?'FLG標準':'マチ変更')+'・'+state.gusset+'mm':'',colorSummary(),order.price.toLocaleString('ja-JP')+'円（税込・基本料金）'].filter(Boolean).join('　');
     lines[2].textContent='受付番号をコピーし、BASEの商品ページで「デザイン受付番号」に貼り付けます。';
   }catch(e){
     fields.hidden=true;list.hidden=true;
     dlg.querySelector('h2').textContent=e.message;
   }
   dlg.showModal();dlg.scrollTop=0;
 };
 btn.onclick=async()=>{
   checkout.replaceChildren();const seq=++epoch;btn.disabled=true;msg.textContent='データを確認しています…';
   try{
     const order=await api().prepare(),{payload,price}=order;
     if(seq!==epoch)return;
     msg.textContent=payload.productName+' ／ '+price.toLocaleString('ja-JP')+'円　'+(state.product.fieldLeg?'立体データ':'印刷用データ'+payload.files.length+'枚')+'を確認しました。未送信です。';
     if(payload.preview?.data){pic.src=payload.preview.data;pic.hidden=false}
     window.mountCheckout(checkout,dlg,order);
   }catch(e){if(seq===epoch)msg.textContent=e.message}
   finally{if(seq===epoch)btn.disabled=false}
 };
})();
