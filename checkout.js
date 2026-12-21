// The preview has no endpoint, no external links and no persistent receipt.
(() => {
  const live = !!ENDPOINT;
  function button(label) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.style.cssText = 'display:block;width:100%;min-height:48px;margin:10px 0;background:#143e34;color:white;border:0;border-radius:10px;font:700 15px system-ui;padding:10px';
    return node;
  }
  function text(value) {
    const p=document.createElement('p');
    p.textContent=value;
    return p;
  }
  window.mountCheckout=(host,dialog,order,validateAck,onLock=()=>{})=>{
    const {payload,orderUrl,price}=order;
    if(!/^\d+$/.test(payload.productId)||orderUrl!=='https://shop.flg-gear.jp/items/'+payload.productId||
       !/^JB-\d{4}-[A-Z2-9]{4}$/.test(payload.receipt))throw Error('入稿先を確認できません。');
    const panel=document.createElement('div');
    panel.style.cssText='background:#e3eee8;color:#143e34;padding:12px;border-radius:10px;margin:12px 0;line-height:1.65;overflow-wrap:anywhere';
    const send=button(live?'製作用データを送信する':'入稿を体験する（送信なし）');
    const status=text('');
    status.setAttribute('role','status');
    const ridge=payload.productId==='169956002';
    if(ridge){
      const agree=document.createElement('input'),label=document.createElement('label');
      agree.type='checkbox';agree.style.cssText='width:24px;height:24px;flex:none;margin-right:6px';
      label.append(agree,'地形と刻印を確認しました。地形から場所が推測できることを了承します。');
      send.disabled=true;
      agree.onchange=()=>send.disabled=!agree.checked;
      panel.append(label);
    }
    panel.append(text(live?'入稿後、BASEで購入して注文が確定します。':'試作版です。送信・注文・決済はありません。'),send,status);
    host.replaceChildren(panel);
    panel.scrollIntoView({block:'nearest'});
    send.onclick=async()=>{
      if(send.disabled||!panel.isConnected||!dialog.open)return;
      const scope=host.getRootNode()===document?dialog:host.getRootNode();
      const controls=[...scope.querySelectorAll('input,select,button,textarea')].filter(el=>!el.disabled);
      const cancel=e=>e.preventDefault();
      controls.forEach(el=>el.disabled=true);onLock(true);
      dialog.addEventListener('cancel',cancel);
      let done=false;
      try {
        let reply;
        if(live){
          status.textContent='送信しています。画面を閉じずにお待ちください。';
          const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),signal:AbortSignal.timeout(120000)});
          if(!response.ok)throw Error();
          reply=await response.json();
        } else {
          reply={ok:true,receipt:payload.receipt,ridgeEngraving:payload.ridgeEngraving};
        }
        if(reply?.ok!==true||reply.receipt!==payload.receipt)throw Error();
        if(validateAck&&validateAck(reply).url!==orderUrl)throw Error();
        done=true;
        if(live){
          const proof=scope.querySelector('.proofStatus');
          if(proof)proof.textContent='入稿が完了しました。';
        }
        const code=live?reply.receipt:'DEMO-0001';
        const receipt=text(code);
        receipt.style.cssText='font:bold 22px monospace;text-align:center;user-select:all;-webkit-user-select:all';
        const copy=button('番号をコピー');
        copy.onclick=async()=>{
          try{await navigator.clipboard.writeText(code);copy.textContent='コピーしました'}
          catch{copy.textContent='上の番号を長押ししてコピーしてください'}
        };
        panel.replaceChildren(text(live?'入稿完了・受付番号':'受付番号の見本（購入には使えません）'),receipt,copy,
          text('BASEの商品ページで「デザイン受付番号」に貼り付けてください。'));
        if(live){
          const link=document.createElement('a');
          link.href=orderUrl;link.textContent='BASEの商品ページへ進む →';
          link.style.cssText='display:block;background:#143e34;color:white;border-radius:8px;text-align:center;padding:12px';
          panel.append(link);
          if(!ridge){
            state.receipt=code;
            clearTimeout(saveTimer);
            try{
              const prev=await dbGet(state.draftId);
              await saveDraft({receipts:[...(prev?.receipts||[]),{receipt:code,sentAt:Date.now(),productId:payload.productId}]});
            }catch{}
          }
        }else{
          const next=button('BASEでの入力を試す →');
          panel.append(next);
          next.onclick=()=>{
            const field=document.createElement('input'),label=document.createElement('label');
            field.type='text';field.placeholder='DEMO-0001';field.autocomplete='off';
            field.style.cssText='box-sizing:border-box;width:100%;min-width:0;height:44px;padding:10px;font-size:16px';
            label.style.display='block';label.append('デザイン受付番号',field);
            const result=text(''),check=button('番号を確認する');
            result.setAttribute('role','status');
            check.onclick=()=>result.textContent=field.value.trim()===code?'番号が一致しました。本番ではここからBASEで購入手続きに進みます。今回は注文されません。':'上の見本の番号を入力してください。';
            next.replaceWith(text('BASE入力例（試作版）'),text(payload.productName+' ／ '+price.toLocaleString('ja-JP')+'円（税込・基本料金）'),label,check,result);
            field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check.click()}};
            check.scrollIntoView({block:'nearest'});
          };
        }
      }catch{
        status.textContent='入稿結果を確認できません。再送や購入はせず、照合用の番号 '+payload.receipt+' を控えて店舗にお問い合わせください。';
      }finally{
        dialog.removeEventListener('cancel',cancel);onLock(false);
        controls.forEach(el=>{if(el!==send&&(!done||!live||el.matches('.back,[aria-label="閉じる"],form > button.primary')))el.disabled=false});
        panel.scrollIntoView({block:'nearest'});
      }
    };
  };
})();
