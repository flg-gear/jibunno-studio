// Fabric-only adapter for studio.html. No transport, persistence or order creation.
(() => {
  'use strict';
  const requireThat = (ok, message) => { if (!ok) throw new Error(message); };
  function resolve(product = state.product, depth = state.gusset) {
    const p = product;
    requireThat(p && !p.ridge && !p.fieldLeg && !p.previewOnly, '布製品の入稿対象ではありません。');
    const g = p.gusset;
    if (g) requireThat(Number.isInteger(depth) && depth >= g.min && depth <= g.max &&
      (depth - g.min) % (g.step || 1) === 0, 'マチの寸法を確認してください。');
    const standard = !!g && depth === g.def && !!p.standardProduct;
    const item = g ? p.standardProduct : p;
    if (g) requireThat(item && p.customId === item.id && p.customUrl === item.url &&
      p.url === item.url && p.customPrice === item.price && p.standardPrice === item.price,
      'マチの購入先・料金を確認できません。ページを再読み込みしてください。');
    requireThat(!item.previewOnly && (standard || !g?.prototype), 'このマチは試作中です。FLG標準に戻してください。');
    const orderUrl = item.url;
    const match = /^https:\/\/shop\.flg-gear\.jp\/items\/(\d+)$/.exec(orderUrl || '');
    const validTarget = g ? match?.[1] === item.id
                          : [item.id, ...(item.oldIds || [])].includes(match?.[1]);
    requireThat(match && validTarget, '注文先の商品を確認できません。');
    const price = p.staffSack && p === state.product ? stackPrice() :
      item.price;
    requireThat(Number.isSafeInteger(price) && price > 0, '商品価格を確認できません。');
    return {productId: match[1], orderUrl, price, standard};
  }
  function validate() {
    requireThat(!ridgeOnly, '立体模型は専用の確認画面をご利用ください。');
    const p = state.product, order = resolve(p);
    requireThat(['agreeRights','agreeTerms','agreeCancel'].every(id => $(id)?.checked),
      '入稿前の確認事項をすべて確認してください。');
    const email = $('email').value.trim(), memo = $('memo').value.trim();
    requireThat(!email || (email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)), 'メールアドレスを確認してください。');
    requireThat(memo.length <= 500, 'ご要望は500文字までです。');
    requireThat(!email.startsWith('=') && !memo.startsWith('='), 'メールまたはご要望の先頭の記号を確認してください。');
    const colors = {};
    for (const pt of p.parts) {
      const c = pt.colors[state.colors[pt.key]];
      requireThat(c && !c.unavailable, pt.label + 'の在庫を確認してください。');
      if ((pt.key === 'tpu' && !isNoneColor(c)) || c.tpuSide)
        requireThat(state.tpuStockVerified, 'TPUの在庫を確認できていません。');
      colors[pt.key === 'tpu' ? 'パラコードつまみ' : pt.label] = materialName(c);
    }
    requireThat(!p.cookerError, p.cookerError);
    for (const s of p.sides) {
      const filled = state.layers[s.key]?.img || state.logos[s.key]?.img ||
        textsOf(s.key).some(t => String(t.text).trim() && t.text !== 'テキスト');
      requireThat(filled || s.optional || (p.shape === 'flat' && s.key === 'back' && state.blankBack),
        s.label + 'のデザインを確認してください。');
    }
    runChecks();
    const nodes = [...$('checks').children];
    if (!$('imageQuality').hidden) nodes.push($('imageQuality'));
    const bad = nodes.find(e => e.classList.contains('bad'));
    requireThat(!bad, bad?.textContent);
    // 100dpi未満の面があるときは、いまの画像・大きさに対する了承が必要（直した後の古い了承は使えない）
    const low = lowDpi(), ack = $('agreeDpi');
    const lowAccepted = !!low.key && !!ack?.checked && ack.dataset.key === low.key;
    requireThat(!low.key || lowAccepted, low.labels.join('・') + 'の画像が粗いため、仕上がりの了承にチェックを入れてください。');
    const checkLines = nodes.map(e=>e.dataset.report || e.textContent);
    if (lowAccepted) checkLines.push('粗い画像の仕上がりを入稿者が了承：' + low.labels.join('・'));
    return {order, email, memo, colors, checks:checkLines, lowAccepted};
  }
  async function prepare() {
    const product = state.product;
    validate();
    await ensureFonts();
    requireThat(state.product === product, '商品が変わりました。再度確認してください。');
    const {order,email,memo,colors,checks,lowAccepted} = validate();
    renderPreview();
    const p = product, receipt = makeReceipt();
    const files = p.sheets ? p.sheets.map(sh => ({side:sh.label,name:receipt+'_'+sh.name+'.jpg',data:exportSheet(sh)})) :
      p.sheet ? [{side:p.sheet.label || '表裏シート',name:receipt+'_'+p.sheet.w+'x'+p.sheet.h+'mm'+(state.gusset?'_マチ'+state.gusset+'mm':'')+'.jpg',data:exportSheet()}] :
      p.sides.map(s => ({side:s.label,name:receipt+'_'+s.key+'.jpg',data:exportSide(s)}));
    const materials = p.staffSack ? {side:'DCF 1.43oz',bottom:state.bottomMaterial==='hybrid'?'DCFハイブリッド':'DCF 1.43oz',price:order.price} : undefined;
    const detail = p.gusset ? (order.standard?'FLG標準':'マチ変更')+'・マチ'+state.gusset+'mm' :
      p.cooker ? cookerSummary() : p.staffSack ? '側面高さ'+state.stackHeight+'mm・側面'+materials.side+'・底面'+materials.bottom : '';
    // 受付側のasymSpec_は標準と可変の名称を厳密に照合する。寸法は両者ともcolorSummaryにも含む。
    const productName = p.asym
      ? p.name
      : p.name+(detail?'（'+detail+'）':'');
    const payload = {
      receipt, productId:order.productId, productName,
      gussetMm:p.gusset ? state.gusset : undefined,
      color:colorSummary(), colors, materials, cooker:p.cooker ? {...state.cooker,...p.cookerDims} : undefined,
      memo,email,texts:p.sides.flatMap(s=>textsOf(s.key).filter(t=>String(t.text).trim()).map(t=>
        s.label+'：'+String(t.text).replace(/\n/g,' ')+'（'+fontOf(t).name+'・'+t.size+'mm）')),
      imageDpi:p.sides.filter(s=>state.layers[s.key]?.img).map(s=>({side:s.label,dpi:imageDpi(p,s,state.layers[s.key])})),
      lowDpiAccepted:lowAccepted,
      dpi:EXPORT_DPI,checks,files,preview:{name:receipt+'_preview.jpg',data:preview.toDataURL('image/jpeg',.85)}
    };
    // 本人宛メール用。作れなくても入稿は止めない（null を送り、メールに「作成できず」と出す）。
    if (window.MakerProof?.target(p)) {
      try { payload.makerProof = await MakerProof.build(p, files, receipt, productName); }
      catch { payload.makerProof = null; }
      requireThat(state.product === product, '商品が変わりました。再度確認してください。');
    }
    requireThat(/^JB-\d{4}-[A-Z2-9]{4}$/.test(receipt) && payload.dpi===300, '受付形式を確認してください。');
    const all = files.concat(payload.preview);
    requireThat(files.length >= 1 && files.length <= 4 && new Set(all.map(f=>f.name)).size===all.length &&
      all.every(f=>f.data.startsWith('data:image/jpeg;base64,/9j/')), '印刷画像を作成できませんでした。');
    requireThat(new Blob([JSON.stringify(payload)]).size <= 40*1024*1024, '入稿データが40MBを超えています。');
    return {...order,payload};
  }
  window.FabricRelease = Object.freeze({resolve,validate,prepare});
})();
