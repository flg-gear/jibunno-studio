// Local handoff only. The private STL stays in the GAS receiver's Drive.
(() => {
  'use strict';
  function check(ok,msg){if(!ok)throw new Error(msg)}
  function resolve(p=state.product){
    check(p?.fieldLeg && !p.previewOnly && p.id==='FIELDLEG_CUSTOM' &&
      p.url==='https://shop.flg-gear.jp/items/169376196' && p.price===2900,
      'プレートレッグの注文先と価格を確認できません。');
    return {productId:'169376196',orderUrl:p.url,price:p.price,standard:false};
  }
  function validate(){
    const p=state.product,order=resolve(p);
    check(!ridgeOnly && ['agreeRights','agreeTerms','agreeCancel'].every(id=>$(id)?.checked),
      '入稿前の確認事項をすべて確認してください。');
    const email=$('email').value.trim(),memo=$('memo').value.trim();
    check(!email || (email.length<=200 && !email.startsWith('=') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)),
      'メールアドレスを確認してください。');
    check(memo.length<=500 && !memo.startsWith('='),'ご要望は先頭に等号を使わず、500文字までで入力してください。');
    const lengthMm=state.fieldLegLength,magnets=state.fieldLegMagnets;
    check(Number.isInteger(lengthMm) && lengthMm>=35 && lengthMm<=150,'天板高は30〜145mmの整数で選んでください。');
    check(['included','none'].includes(magnets),'マグネットの有無を選んでください。');
    const part=p.parts.find(pt=>pt.key==='legColor'),color=part?.colors[state.colors.legColor];
    check(color?.name && !color.unavailable && !isNoneColor(color),'レッグカラーを選んでください。');
    return {order,email,memo,fieldLeg:{lengthMm,magnets,color:color.name,estimatedWeightG:fieldLegEstimatedWeight()}};
  }
  async function prepare(){
    const {order,email,memo,fieldLeg}=validate();
    const receipt=makeReceipt(),{lengthMm,color,magnets}=fieldLeg;
    renderFieldLegPreview();
    const data=preview.toDataURL('image/jpeg',.85);
    check(data.startsWith('data:image/jpeg;base64,/9j/') && /^JB-\d{4}-[A-Z2-9]{4}$/.test(receipt),
      '確認画像または受付形式を確認できません。');
    const payload={
      receipt,productId:order.productId,
      productName:'プレートレッグ（天板高'+(lengthMm-5)+'mm・脚全長'+lengthMm+'mm・内蔵マグネット'+(magnets==='included'?'あり':'なし')+'）',
      color:colorSummary(),colors:{レッグカラー:color},fieldLeg,email,memo,
      files:[],texts:[],checks:[],dpi:EXPORT_DPI,preview:{name:receipt+'_preview.jpg',data}
    };
    return {...order,payload};
  }
  window.PlateRelease=Object.freeze({resolve,validate,prepare});
})();
