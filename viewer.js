/* ジブンノ・シリーズ デザインスタジオ：写真風イメージと3D表示
   index.html の本体スクリプト（state・drawSide など）の後に読み込む */
(function () {
  'use strict';
  const PHOTO_PX_PER_MM = 6;
  const ASSET_VER = '4';   // 素材を作り直したら上げる（キャッシュ対策）
  const THREE_URL = './assets/three/build/three.module.js';
  const ROOM_ENV_URL = './assets/three/examples/jsm/environments/RoomEnvironment.js';

  let mode = 'illust';
  let photoSide = 0;
  let timer = null;
  let nightMode = false;

  /* ---------- 表示切り替え（イラスト／3D。写真風はUIから撤去） ---------- */
  function setMode(m) {
    if (m === 'photo') m = 'illust';
    if(m!=='3d')stopSpot();
    mode = m;
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === m));
    $('preview').classList.toggle('hidden', m !== 'illust');
    $('threeWrap').classList.toggle('hidden', m !== '3d');
    $('threeNote').classList.toggle('hidden', m !== '3d');
    if (m === '3d') start3D();
    else stop3D();
  }
  document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => setMode(b.dataset.view); });

  /* 商品が変わったら：3Dを作り直す（レッグは3D固定） */
  window.onProductChange = function () {
    stopSpot();
    if (state.product.fieldLeg) {
      if (mode !== '3d') setMode('3d'); else update3DTextures();
      return;
    }
    if (mode === 'photo') setMode('illust');
    assetsPromise = null; photoSide = 0;
    if (mode === '3d') update3DTextures();
  };

  /* デザインが変わったら、表示中のビューだけ更新（間引きあり） */
  let spotPending=false,spotMotion=null,spotTimer;
  const screen=$('threeWrap'),badge=document.createElement('span');
  badge.style.cssText='position:absolute;bottom:6px;left:50%;transform:translateX(-50%);padding:4px 10px;border-radius:16px;background:#123a34ee;color:white;font-size:12px;white-space:nowrap;pointer-events:none';
  badge.hidden=true;screen.append(badge);
  function stopSpot(){spotMotion?.cancel();spotPending=false;badge.hidden=true;clearTimeout(spotTimer)}
  screen.addEventListener('pointerdown',stopSpot,true);
  window.flagPartChange=key=>{
    stopSpot();
    if(mode==='3d'&&three)spotPending=key;
  };
  const sample=document.createElement('canvas');sample.width=240;sample.height=160;
  const pen=sample.getContext('2d',{willReadFrequently:true});
  function snapshot(){
    const {renderer,camera,scene}=three;
    renderer.render(scene,camera);
    pen.clearRect(0,0,240,160);pen.drawImage(renderer.domElement,0,0,240,160);
    return pen.getImageData(0,0,240,160).data;
  }
  // 引き手やコードが隠れない側から、変更前後を同じ角度で見る。
  function partView(key){
    const p=state.product, end=p.zipperMode==='right'?1:p.zipperMode==='left'?-1:0;
    const view={...three.home,auto:false};
    if(p.shape==='flat')view.dist=Math.max(view.dist,p.finish.h*2.65,p.finish.w*1.95);
    const pull=['slider','cord','tpu','zipChoice'].includes(key);
    if(p.zipper && pull){
      const wrap=p.shape==='box'&&!p.asym;
      view.yaw=end ? end*(wrap?1.05:.32) : -.32;
      view.pitch=wrap&&!end ? .65 : .22;
    }else if(p.shape==='can'){
      view.yaw=Math.PI-.24;view.pitch=.18;
    }else if(p.shape==='stackSack'){
      view.yaw=-.18;view.pitch=.16;
    }else if(key==='sideTab'){
      view.yaw=p.shape==='box'?-.78:-.36;view.pitch=.41;
    }else if(key==='tape'&&p.shape==='box'&&!p.asym){
      view.pitch=.72;
    }
    return view;
  }
  function partPoint(key){
    const m=three.drawstringMats, sack=three.stackMats;
    const mat=({slider:three.sliderMat,cord:m?.cordMat||sack?.cord||three.cordMat,
      tpu:m?.tpuMat||sack?.tip||three.tpuMat,sideTab:three.sideTabMat,snap:three.snapMat})[key];
    if(!mat)return null;
    three.pouch.updateMatrixWorld(true);
    const bounds=new T.Box3();
    three.pouch.traverse(o=>{
      if(!o.isMesh||o.material!==mat)return;
      const b=new T.Box3().setFromObject(o), c=b.getCenter(new T.Vector3());
      if(key==='sideTab'&&c.x>0||key==='snap'&&(c.x>0||c.z<0))return;
      bounds.union(b);
    });
    return bounds.isEmpty()?null:bounds.getCenter(new T.Vector3());
  }
  function refreshParts(){
    if(!spotPending||mode!=='3d'){update3DTextures();return}
    const key=spotPending, zipper=key==='zipChoice';
    spotPending=false;
    const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const view=partView(key);
    Object.assign(three,view);positionCamera();
    const previous=partPoint(key);
    let before;
    if(!reduce&&(key==='thread'||key==='tape'))try{before=snapshot()}catch{}
    update3DTextures();
    Object.assign(three,view);positionCamera();
    const part=state.product.parts.find(pt=>pt.key===key);
    badge.textContent=zipper?'ファスナーの仕様　'+zipLabels[state.product.zipperMode]
      : (part?.label||'')+'　'+(materialName(part?.colors[state.colors[key]])||'確認中');
    badge.hidden=false;spotTimer=setTimeout(()=>badge.hidden=true,1900);
    if(reduce||key==='legColor')return;
    const target=partPoint(zipper?'slider':key)||previous;
    if(target){
      if(zipper)target.y-=8;
      target.project(three.camera);
      if(Math.abs(target.x)<=1&&Math.abs(target.y)<=1)zoomSpot((1+target.x)/2,(1-target.y)/2);
      return;
    }
    if(!before)return;
    let after;try{after=snapshot()}catch{return}
    const bins=new Uint32Array(150);
    for(let i=0;i<before.length;i+=4){
      const diff=Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2]);
      if(diff>10)bins[Math.floor(i/15360)*15+Math.floor((i/4%240)/16)]+=diff;
    }
    const peak=Math.max(...bins);if(peak<60)return;
    const k=bins.indexOf(peak),x=(k%15+.5)/15,y=(Math.floor(k/15)+.5)/10;
    zoomSpot(x,y);
  }
  function zoomSpot(x,y){
    const at=v=>Math.max(-55,Math.min(55,(.5-v)*210));
    const zoom='translate('+at(x)+'%,'+at(y)+'%) scale(2.1)';
    spotMotion=three.renderer.domElement.animate([{transform:'none'},{transform:zoom,offset:.21},{transform:zoom,offset:.75},{transform:'none'}],{duration:1650,easing:'ease-in-out'});
  }
  window.onDesignChange = function () {
    // Keep an already-created 3D scene current even while another preview tab is active.
    if (!three) return;
    clearTimeout(timer);
    timer = setTimeout(() => { if (three) refreshParts(); }, 120);
  };

  /* 面の「見える範囲」（仕上がり線の内側）を画像にする */
  function finishCanvas(key, pxPerMM, f = state.product.finish) {
    const cv = document.createElement('canvas');
    cv.width = Math.round(f.w * pxPerMM); cv.height = Math.round(f.h * pxPerMM);
    const c = cv.getContext('2d');
    c.fillStyle = '#e9e6dc'; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(pxPerMM, 0, 0, pxPerMM, -f.x * pxPerMM, -f.y * pxPerMM);
    drawSide(c, key); drawStitches(c, key);
    return cv;
  }
  const partMeta = (k) => {
    const p = state.product?.parts?.find((x) => x.key === k);
    const c = p?.colors?.[state.colors[k]];
    const none = !!(c && (c.none === true || c.name === 'なし' || (typeof isNoneColor === 'function' && isNoneColor(c))));
    return { hex: none ? '#34312d' : (c?.hex || '#34312d'), glow: !none && !!(c?.name && String(c.name).includes('蓄光')), name: c?.name || '', none };
  };
  const partColor = (k) => partMeta(k).hex;
  const isPartNone3d = (k) => partMeta(k).none;
  function applyPartMat(mat, key, extras = {}) {
    if (!mat || !mat.color) return;
    const info = partMeta(key);
    mat.color.set(info.hex);
    if (nightMode && info.glow) {
      mat.emissive.set(info.hex);
      mat.emissiveIntensity = /ブルー|青/.test(info.name) ? 1.65 : 1.45;
      mat.envMapIntensity = 0.12;
    } else {
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
      mat.envMapIntensity = nightMode ? 0.07 : 1;
    }
    if (extras.metalness != null) mat.metalness = extras.metalness;
    if (extras.roughness != null) mat.roughness = extras.roughness;
    mat.needsUpdate = true;
  }
  function dimFabricMats(mats) {
    [].concat(mats || []).filter(Boolean).forEach((m) => {
      if (m.envMapIntensity == null) return;
      if ((m.emissiveIntensity || 0) > 0.01) return;
      m.envMapIntensity = nightMode ? 0.05 : 1;
      m.needsUpdate = true;
    });
  }
  function hasGlowSelection() {
    return !!(state.product?.parts || []).some((pt) => partMeta(pt.key).glow);
  }
  function syncNightNote() {
    if (mode !== '3d') return;
    $('threeNote').textContent = nightMode
      ? (hasGlowSelection()
        ? '夜間イメージ：蓄光素材が光って見えます。ドラッグで回転、ホイール・2本指で拡大できます。'
        : '夜間イメージです。レッグ／パラコードつまみ／側面つまみ／パラコードで蓄光色を選ぶと光って見えます。')
      : 'ドラッグで回転、ホイール・2本指で拡大できます。';
  }
  function applyDayNight() {
    if (!three?.hemi) return;
    const host = $('threeWrap');
    host.classList.toggle('night', nightMode);
    document.querySelectorAll('[data-3d-light]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-3d-light') === (nightMode ? 'night' : 'day'));
    });
    three.hemi.intensity = nightMode ? 0.05 : 0.35;
    three.hemi.color.set(nightMode ? 0x121826 : 0xffffff);
    three.hemi.groundColor.set(nightMode ? 0x030305 : 0xb8b4aa);
    three.sun.intensity = nightMode ? 0.06 : 2.0;
    three.sun.color.set(nightMode ? 0x243048 : 0xffffff);
    if (three.fill) three.fill.intensity = nightMode ? 0.16 : 0;
    three.renderer.toneMappingExposure = nightMode ? 0.58 : 0.95;
    three.ground.material.opacity = nightMode ? 0.5 : 0.18;
    three.scene.environment = nightMode ? null : three.dayEnv;
    update3DTextures();
    syncNightNote();
  }
  document.querySelectorAll('[data-3d-light]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      nightMode = b.getAttribute('data-3d-light') === 'night';
      if (three) applyDayNight();
      else if (mode === '3d') start3D();
    };
  });

  /* ================================================================
     写真風：実物写真（印刷を消した素のポーチ）にデザインを貼る
     ================================================================ */
  const assets = {};
  let assetsPromise = null;
  function loadAssets() {
    const base = state.product.photo.base;
    if (assetsPromise) return assetsPromise;
    const img = (name) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = base + name + '?v=' + ASSET_VER; });
    assetsPromise = Promise.all([
      fetch(base + 'meta.json?v=' + ASSET_VER).then((r) => r.json()),
      img('photo.jpg'), img('shade.jpg'), img('sheen.jpg'), img('tape.png'), img('cord.png'), img('slider.png'),
    ]).then(([meta, photo, shade, sheen, tape, cord, slider]) => Object.assign(assets, { meta, photo, shade, sheen, tape, cord, slider }));
    return assetsPromise;
  }

  /* 長方形の画像を四角形（quad）に、格子で分割して貼る */
  function warpToQuad(ctx, src, q, nx = 24, ny = 16) {
    const P = (u, v) => [
      (1 - u) * (1 - v) * q[0][0] + u * (1 - v) * q[1][0] + u * v * q[2][0] + (1 - u) * v * q[3][0],
      (1 - u) * (1 - v) * q[0][1] + u * (1 - v) * q[1][1] + u * v * q[2][1] + (1 - u) * v * q[3][1],
    ];
    const W = src.width, H = src.height;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / ny, v1 = (j + 1) / ny;
      const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
      tri(ctx, src, [u0 * W, v0 * H], [u1 * W, v0 * H], [u1 * W, v1 * H], a, b, c);
      tri(ctx, src, [u0 * W, v0 * H], [u1 * W, v1 * H], [u0 * W, v1 * H], a, c, d);
    }
  }
  function tri(ctx, img, s0, s1, s2, d0, d1, d2) {
    // 隙間が出ないよう、描く三角形を少しだけ外へ広げる
    const cx = (d0[0] + d1[0] + d2[0]) / 3, cy = (d0[1] + d1[1] + d2[1]) / 3;
    const grow = (p) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * 0.6, p[1] + dy / l * 0.6]; };
    const e0 = grow(d0), e1 = grow(d1), e2 = grow(d2);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.clip();
    const den = s0[0] * (s1[1] - s2[1]) + s1[0] * (s2[1] - s0[1]) + s2[0] * (s0[1] - s1[1]);
    const a = (d0[0] * (s1[1] - s2[1]) + d1[0] * (s2[1] - s0[1]) + d2[0] * (s0[1] - s1[1])) / den;
    const b = (d0[1] * (s1[1] - s2[1]) + d1[1] * (s2[1] - s0[1]) + d2[1] * (s0[1] - s1[1])) / den;
    const c = (d0[0] * (s2[0] - s1[0]) + d1[0] * (s0[0] - s2[0]) + d2[0] * (s1[0] - s0[0])) / den;
    const d = (d0[1] * (s2[0] - s1[0]) + d1[1] * (s0[0] - s2[0]) + d2[1] * (s1[0] - s0[0])) / den;
    const e = (d0[0] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[0] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[0] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
    const f = (d0[1] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[1] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[1] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }
  // 色替え：素材は明るさの平均が200になるよう作ってある → 平均の場所がちょうど選んだ色になる
  // （掛け算だけだと白や淡い色が灰色にくすむため、明るい部分は白へ寄せる）
  function recolor(img, hex) {
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0);
    const d = c.getImageData(0, 0, cv.width, cv.height), a = d.data;
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    for (let i = 0; i < a.length; i += 4) {
      const g = 1 + (a[i] / 200 - 1) * 0.6;   // 元写真の濃淡を少し弱めて色をそろえる
      for (let k = 0; k < 3; k++) {
        const v = rgb[k];
        a[i + k] = g <= 1 ? v * g : v + (255 - v) * Math.min(1, (g - 1) * 2.2);
      }
    }
    c.putImageData(d, 0, 0);
    return cv;
  }

  async function renderPhoto() {
    try { await renderPhotoInner(); } catch (err) {
      console.error(err);
      $('photoNote').textContent = '写真風イメージを表示できませんでした。ページを再読み込みしてください。';
    }
  }
  const recolorCache = new Map();
  function recolorCached(k, hex) {
    const key = state.product.id + k + hex;
    if (!recolorCache.has(key)) recolorCache.set(key, recolor(assets[k], hex));
    return recolorCache.get(key);
  }
  async function renderPhotoInner() {
    if (!state.product.photo) { $('photoNote').textContent = 'この商品の写真風イメージは準備中です'; return; }
    $('photoNote').textContent = '読み込み中…';
    await loadAssets();
    await ensureFonts();
    const m = assets.meta, cv = $('photoCanvas'), c = cv.getContext('2d');
    cv.width = m.w; cv.height = m.h;
    const side = state.product.sides[photoSide];
    const mirror = photoSide === 1;               // 裏面は写真を左右反転して使う
    const q = !m.quad ? null : mirror ? [[m.w - m.quad[1][0], m.quad[1][1]], [m.w - m.quad[0][0], m.quad[0][1]], [m.w - m.quad[3][0], m.quad[3][1]], [m.w - m.quad[2][0], m.quad[2][1]]] : m.quad;
    const base = (draw) => { c.save(); if (mirror) { c.translate(m.w, 0); c.scale(-1, 1); } draw(); c.restore(); };
    const quadPath = () => { c.beginPath(); c.moveTo(q[0][0], q[0][1]); q.slice(1).forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); };

    c.globalCompositeOperation = 'source-over';
    base(() => c.drawImage(assets.photo, 0, 0));
    if (m.faces) { drawBoxPhoto(c, m, mirror); finishPhoto(c, m, base, mirror); return; }
    // デザイン → 生地の陰影を掛ける → ツヤを足す
    c.save(); quadPath(); c.clip();
    warpToQuad(c, finishCanvas(side.key, PHOTO_PX_PER_MM), q);
    finishPhoto(c, m, base, mirror);
  }
  function finishPhoto(c, m, base, mirror) {
    c.save();
    c.globalCompositeOperation = 'multiply'; base(() => c.drawImage(assets.shade, 0, 0));
    c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.55; base(() => c.drawImage(assets.sheen, 0, 0));
    c.restore();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // パーツの色替え（「なし」のパラコードは合成しない）
    [['tape', 'tape'], ['cord', 'cord'], ['slider', 'slider']].forEach(([k, part]) => {
      const r = m[k]; if (!r) return;
      if (part === 'cord' && isPartNone3d('cord')) return;
      base(() => c.drawImage(recolorCached(k, partColor(part)), r.x, r.y));
    });
    document.querySelectorAll('[data-photo-side]').forEach((b) => b.classList.toggle('active', +b.dataset.photoSide === photoSide));
    $('photoNote').textContent = '実物写真をもとにした合成イメージです。' + (m.faces
      ? 'ファスナーの位置や端の折り込みは実物と少し異なることがあります。' + (mirror ? '側面B側は写真を左右反転して表示しています。' : '')
      : (mirror ? '裏面は写真を左右反転して表示しています。' : ''));
  }
  /* ボックスポーチ：上面（ファスナーの奥と手前）・側面・端の面を、写真のそれぞれの面に貼る */
  function drawBoxPhoto(c, m, sideB) {
    const k = 6, BF = boxFaces(k, { noZip: true }), b = state.product.box;
    const rot = (src) => { const o = document.createElement('canvas'); o.width = src.width; o.height = src.height; const x = o.getContext('2d'); x.translate(o.width, o.height); x.rotate(Math.PI); x.drawImage(src, 0, 0); return o; };
    const slice = (src, y, h) => { const o = document.createElement('canvas'); o.width = src.width; o.height = Math.max(1, Math.round(h)); o.getContext('2d').drawImage(src, 0, y, src.width, h, 0, 0, o.width, o.height); return o; };
    const top = sideB ? rot(BF.top) : BF.top;
    const nFar = (sideB ? b.topN[1] - b.topN[0] : b.topF[1] - b.topF[0]) * k, zip = b.zip * k;
    const far = slice(top, 0, nFar), near = slice(top, nFar + zip, top.height - nFar - zip);
    const X = (p) => (sideB ? [m.w - p[0], p[1]] : p);
    const Q = (q) => (sideB ? [X(q[1]), X(q[0]), X(q[3]), X(q[2])] : q);
    const Ln = (l) => (sideB ? [X(l[1]), X(l[0])] : l);
    const T = m.faces.top, f0 = Ln(T.far), t0 = Ln(T.tapeTop), t1 = Ln(T.tapeBot), n0 = Ln(T.near);
    [
      [far, [f0[0], f0[1], t0[1], t0[0]]],
      [near, [t1[0], t1[1], n0[1], n0[0]]],
      [sideB ? BF.back : BF.front, Q(m.faces.front)],
      // 写真の左の端は、反転しても「左の端（endL）」のまま（側面B側から見ると右に来るため）
      [BF.endL, Q(m.faces.end)],
      ...(m.faces.end2 ? [[BF.endR, Q(m.faces.end2)]] : []),
    ].forEach(([src, q]) => {
      c.save(); c.beginPath(); c.moveTo(q[0][0], q[0][1]); q.slice(1).forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.clip();
      warpToQuad(c, src, q, 10, 8); c.restore();   // ほぼ平らな面なので粗い格子で十分（スマホでの速さ優先）
    });
  }

  /* ================================================================
     3D：ふくらみのあるポーチを作り、ドラッグで回す
     ================================================================ */
  let T = null, three = null, raf = 0;
  async function start3D() {
    $('threeNote').textContent = '3Dを読み込んでいます…';
    try {
      if (!T) T = await import(THREE_URL);
      if (!three) build3D(await import(ROOM_ENV_URL));
      await ensureFonts();
      update3DTextures();
      applyDayNight();
      resize3D();
      if(compactParts.matches)three.auto=false;
      if (!raf) loop();
    } catch (err) {
      console.error(err);
      if(compactParts.matches&&!state.product.fieldLeg)setMode('illust');
      $('threeNote').textContent = '3Dを表示できませんでした（通信環境やブラウザの対応をご確認ください）';
    }
  }
  function stop3D() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function build3D(roomMod) {
    const host = $('threeWrap');
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    host.prepend(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab;border-radius:8px';

    const scene = new T.Scene();
    const pmrem = new T.PMREMGenerator(renderer);
    const dayEnv = pmrem.fromScene(new roomMod.RoomEnvironment(), 0.04).texture;
    scene.environment = dayEnv;
    const camera = new T.PerspectiveCamera(32, 1, 1, 3000);

    const hemi = new T.HemisphereLight(0xffffff, 0xb8b4aa, 0.35); scene.add(hemi);
    const sun = new T.DirectionalLight(0xffffff, 2.0); sun.position.set(-220, 240, 160);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180, near: 10, far: 800 });
    scene.add(sun);
    const fill = new T.DirectionalLight(0x7f9cc8, 0); fill.position.set(140, 90, -120); scene.add(fill);
    const ground = new T.Mesh(new T.PlaneGeometry(1200, 1200), new T.ShadowMaterial({ opacity: 0.18 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    scene.add(ground);
    three = { renderer, scene, camera, ground, sun, hemi, fill, dayEnv, pouch: null, shape: null, yaw: -0.5, pitch: 0.18, dist: 420, auto: true, last: performance.now() };
    buildPouch();
    applyDayNight();

    // 操作：ドラッグで回転、ホイール・ピンチで拡大（レッグは寄りすぎ／引きすぎを避ける別レンジ）
    const distRange = () => {
      if (state.product?.fieldLeg) {
        const L = state.fieldLegLength || 55;
        return { min: Math.max(35, L * 0.45), max: Math.max(420, L * 4.2) };
      }
      return { min: 220, max: 800 };
    };
    const clampDist = (d) => { const { min, max } = distRange(); return Math.max(min, Math.min(max, d)); };

  // Keep Safari's native scroll and pinch outside the interactive surface.
  for (const type of ['touchmove','gesturestart','gesturechange']) {
    host.addEventListener(type, event => {
      if ((true) && event.cancelable) event.preventDefault();
    }, {passive:false, capture:true});
  }
    const el = renderer.domElement, pts = new Map(); let pinch = null;
    el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch (_) {} pts.set(e.pointerId, [e.clientX, e.clientY]); three.auto = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), dist: three.dist }; } });
    el.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = pts.get(e.pointerId); const now = [e.clientX, e.clientY]; pts.set(e.pointerId, now);
      if (pts.size === 1) { three.yaw -= (now[0] - p[0]) * 0.01; three.pitch = Math.max(-0.9, Math.min(1.2, three.pitch + (now[1] - p[1]) * 0.008)); }
      else if (pinch) { const [a, b] = [...pts.values()]; three.dist = clampDist(pinch.dist * Math.max(1,pinch.d) / Math.max(1,Math.hypot(a[0] - b[0], a[1] - b[1]))); }
    });
    const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('wheel', (e) => { e.preventDefault(); three.auto = false; three.dist = clampDist(three.dist * Math.exp(e.deltaY * 0.001)); }, { passive: false });
    $('threeReset').onclick = () => Object.assign(three, three.fieldLegHome || three.home, { auto: true });
    window.addEventListener('resize', resize3D);
  }

  /* 商品の形に合わせて本体を作る（商品を切り替えたら作り直す） */
  function buildPouch() {
    if (three.pouch) {
      three.scene.remove(three.pouch);
      three.pouch.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
    }
    three.shape = state.product.shape; three.dimKey = dimKey();
    const shadowSpan = Math.max(180, Math.max(state.product.finish.w, state.product.finish.h) * 0.6);
    Object.assign(three.sun.shadow.camera, { left: -shadowSpan, right: shadowSpan, top: shadowSpan, bottom: -shadowSpan });
    three.sun.shadow.camera.updateProjectionMatrix();
    const pouch = new T.Group(); three.scene.add(pouch); three.pouch = pouch;
    const bump = new T.CanvasTexture(noiseCanvas()); bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.repeat.set(3, 2);
    const fabric = () => {
      const tex = new T.CanvasTexture(document.createElement('canvas'));
      tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      return new T.MeshPhysicalMaterial({
        map: tex, color: 0xf3eee2, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35,
        bumpMap: bump, bumpScale: 0.35, sheen: 0.3, sheenColor: 0xffffff, side: T.FrontSide,
      });
    };
    const traySize = Math.max(state.product.sides[0].w, state.product.sides[0].h);
    const canSize = three.shape === 'can' ? Math.max(state.product.sides[1].w, state.product.sides[0].h) : 0;
    const sackH = state.stackHeight || 190;
    three.home = three.shape === 'drawstring'
      ? { yaw: -0.58, pitch: 0.2, dist: (() => {
          const s = state.product.sides[0];
          const H = Math.max(40, s.w - 15);
          return Math.max(410, H * 2.15);
        })() }
      : three.shape === 'stackSack' ? { yaw: -0.48, pitch: 0.18, dist: Math.max(500, sackH * 3) }
      : three.shape === 'can' ? { yaw: 0.35, pitch: 0.42, dist: canSize * 3.1 }
      : three.shape === 'fieldLeg' ? { yaw: 0.48, pitch: 0.48, dist: 135 }
      : state.product.asym ? { yaw: -0.49, pitch: 0.30, dist: Math.max(boxDims().L * 2.0, boxDims().H * 3.05) }
      : three.shape === 'box' ? { yaw: -0.6, pitch: 0.32, dist: state.product.sides[0].h > 300 ? 400 : 300 }
      : three.shape === 'tray' ? { yaw: -0.35, pitch: 0.62, dist: traySize * 1.36 } : { yaw: -0.5, pitch: 0.18, dist: 420 };
    Object.assign(three, three.home);
    three.boxMats = null; three.trayMat = null; three.canMats = null;
    three.stackMats = null; three.drawstringMats = null; three.fieldLegMat = null;
    if (three.shape === 'stackSack') buildStackSack(pouch, fabric);
    else if (three.shape === 'can') buildCan(pouch, fabric);
    else if (three.shape === 'box') buildBox(pouch, fabric);
    else if (three.shape === 'tray') buildTray(pouch, fabric);
    else if (three.shape === 'drawstring') buildDrawstring(pouch, fabric);
    else if (three.shape === 'fieldLeg') buildFieldLeg(pouch);
    else buildFlat(pouch, fabric);
  }

  /* FIELD RECORDの形状プレビュー。磁石穴など内部構造は外観に表示しない。 */
  function buildFieldLeg(pouch) {
    const L=state.fieldLegLength||55,color=partColor('legColor'),mat=new T.MeshStandardMaterial({color,roughness:.56,metalness:.03});
    const minY=11.5,maxY=39.75,delta=L-55,warp=y=>y<=minY?y:y>=maxY?y+delta:minY+(y-minY)*(1+delta/(maxY-minY));
    const toSceneY=y=>warp(y)-L/2,shape=new T.Shape();
    // 元STL（z=5面）外周。長さ調整は受付側のSTL変形と同じ区間に適用する。
    // 先端は短いフラット＋面取り（尖らせない）。穴は先端寄りの小径貫通穴。
    const profile=[[3.75,3.41],[3.75,46],[7.84,46],[8.25,46.41],[8.25,48.34],[6.84,49.75],[.25,49.75],[.25,50.25],[6.84,50.25],[8.25,51.66],[8.25,53.59],[7.84,54],[-1.34,54],[-3.75,51.59],[-3.75,3.41],[-1.34,1],[1.34,1]];
    profile.forEach(([x,y],i)=>{const yy=toSceneY(y);if(!i)shape.moveTo(x,yy);else shape.lineTo(x,yy);});shape.closePath();
    // パラコード穴：先端幅〜7.5mmに対し実物は約1/3〜1/4。Ø7は誤判定だったため Ø3.5（r=1.75）へ戻す。
    const rHole=1.75, holeYLocal=5.6;
    const cordHole=new T.Path();cordHole.absellipse(0,toSceneY(holeYLocal),rHole,rHole,0,Math.PI*2,false,0);shape.holes.push(cordHole);
    const geom=new T.ExtrudeGeometry(shape,{depth:5,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.45,bevelThickness:.45,curveSegments:24});
    geom.translate(0,0,-2.5);geom.computeVertexNormals();
    const body=new T.Mesh(geom,mat);body.castShadow=true;body.receiveShadow=true;pouch.add(body);
    // スタッキング用の円錐ボス（穴の片側だけ）。実物は穴まわりの低い円錐台リング。
    const holeY=toSceneY(holeYLocal), faceZ=-2.55, bossH=1.85, rBase=2.55, rTip=1.95;
    const bossProfile=[
      new T.Vector2(rHole+0.05,0),
      new T.Vector2(rBase,0),
      new T.Vector2(rBase-0.08,bossH*0.4),
      new T.Vector2(rTip,bossH),
      new T.Vector2(rHole+0.05,bossH),
    ];
    const eyeBoss=new T.Mesh(new T.LatheGeometry(bossProfile,48),mat);
    eyeBoss.rotation.x=-Math.PI/2; // +Y → −Z（カメラ側の面から外へ）
    eyeBoss.position.set(0,holeY,faceZ);
    eyeBoss.castShadow=true;eyeBoss.receiveShadow=true;pouch.add(eyeBoss);
    three.ground.position.y=-L/2-.08;
    three.fieldLegMat=mat;
    three.fieldLegHome={...three.home,dist:Math.max(120,L*2.5),pitch:.48,yaw:.48};
    three.home=three.fieldLegHome;
    Object.assign(three,three.fieldLegHome);
  }

  /* A4巾着：長方形の筒。279mm辺の片端を折り、反対端を縫い合わせる。 */
  /* クッカーケースM基準の共通パーツ（IMG_8072／8073）：円筒＋ボタンのコードロック、窓付き細長いTPU枠 */
  function makeCordLock3D(lockMat) {
    const lock = new T.Group();
    const barrel = new T.Mesh(new T.CylinderGeometry(3, 3, 10, 24), lockMat);
    barrel.rotation.z = Math.PI / 2; barrel.position.x = 1.5; barrel.castShadow = true; lock.add(barrel);
    const button = new T.Mesh(new T.CylinderGeometry(3.9, 3.9, 1.6, 24), lockMat);
    button.rotation.z = Math.PI / 2; button.position.x = -4.3; button.castShadow = true; lock.add(button);
    return lock;
  }
  /* STACK35実物（IMG_8076）：低背のコードロック本体＋10mm幅ウェビングの引き手（丸ボタンではない） */
  function makeStackCordLock3D(lockMat, webbingMat) {
    const lock = new T.Group();
    // 本体は横長の低背タコ型。正面（+Z）から見て幅が出るように配置する
    const barrel = new T.Mesh(new T.CylinderGeometry(2.4, 2.7, 9.0, 18), lockMat);
    barrel.rotation.z = Math.PI / 2; barrel.castShadow = true; lock.add(barrel);
    const noseL = new T.Mesh(new T.SphereGeometry(2.4, 12, 10), lockMat);
    noseL.scale.set(0.75, 1, 1); noseL.position.x = -4.4; noseL.castShadow = true; lock.add(noseL);
    const noseR = new T.Mesh(new T.SphereGeometry(2.55, 12, 10), lockMat);
    noseR.scale.set(0.75, 1, 1); noseR.position.x = 4.4; noseR.castShadow = true; lock.add(noseR);
    // ウェビング：正面から見て10mm幅のテープが上へ立つ（薄さは奥行き）
    const tab = new T.Mesh(new T.BoxGeometry(10, 14, 1.5), webbingMat);
    tab.position.set(0, 8.5, 0.2); tab.castShadow = true; lock.add(tab);
    const fold = new T.Mesh(new T.BoxGeometry(10, 3.4, 2.0), webbingMat);
    fold.position.set(0, 16.0, 0.2); fold.castShadow = true; lock.add(fold);
    return lock;
  }
  function makeTpuFrame3D(tpuMat, tl = 22, tw = 6.5) {
    const rr = (s, x, y, w, h, r) => {
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    };
    const sh = new T.Shape(); rr(sh, -tw / 2, -tl, tw, tl, 2.6);
    const hole = new T.Path(); rr(hole, -1.9, -tl + 3.5, 3.8, tl - 7, 1.6); sh.holes.push(hole);
    return new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 2 }), tpuMat);
  }
  /* 側面の楕円TPUつまみ（縫い目から外へ飛び出す半楕円。色は側面つまみで独立選択） */
  function makeSideTabTpu3D(mat) {
    const sh = new T.Shape(), {rx,ry} = flatTabProfile;
    sh.moveTo(0, -ry);
    for (let i = 0; i <= 20; i++) {
      const a = -Math.PI / 2 + Math.PI * (i / 20);
      sh.lineTo(Math.max(0.05, Math.cos(a) * rx), Math.sin(a) * ry);
    }
    sh.lineTo(0, ry); sh.lineTo(0, -ry);
    const g = new T.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.28, bevelSegments: 2 });
    g.translate(0, 0, -1.05); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = true; return m;
  }
  /* ボックス用：側面から外へ出る横向き半円（直径＝奥行きZ、膨らみ＝外向きX） */
  function makeBoxSideTabTpu3D(mat) {
    const sh = new T.Shape(), rx = 5.2, rz = 5.5;
    sh.moveTo(0, -rz);
    for (let i = 0; i <= 24; i++) {
      const a = -Math.PI / 2 + Math.PI * (i / 24);
      sh.lineTo(Math.max(0.05, Math.cos(a) * rx), Math.sin(a) * rz);
    }
    sh.lineTo(0, rz); sh.lineTo(0, -rz);
    const g = new T.ExtrudeGeometry(sh, {
      depth: 2.0, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.28, bevelSegments: 2,
    });
    g.translate(0, 0, -1.0);
    // 縦の半円 → 直径をZ（横）へ。縫い目に接する辺は x=0 のまま
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = true; return m;
  }
  function sideTabVis3d() {
    const p = state.product?.parts?.find((x) => x.key === 'sideTab');
    const c = p?.colors?.[state.colors.sideTab || 0];
    if (!c || c.nylon) return { kind: 'nylon', hex: '#141414' };
    return { kind: 'tpu', hex: c.hex || '#d8d4cc' };
  }
  /* 止水体型スライダー（押し出し）。ローカル：X=長さ、Y=高さ、押し出し=+Z */
  function makeZipSlider3D(mat) {
    const sh = new T.Shape();
    sh.moveTo(-3.6, -2.1);
    sh.lineTo(2.8, -1.85);
    sh.quadraticCurveTo(4.4, 0, 2.8, 1.85);
    sh.lineTo(-3.6, 2.1);
    sh.quadraticCurveTo(-4.6, 0, -3.6, -2.1);
    const g = new T.ExtrudeGeometry(sh, { depth: 5.2, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.3, bevelSegments: 2 });
    g.translate(0, 0, -2.6);
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = true; return m;
  }
  /* 金属プルタブ（ティアドロップ）。ヒンジ原点、穴 y=-5.2。薄さは Z */
  const METAL_PULL_EYE_Y = -5.2;
  function makeMetalPullTab3D(mat) {
    const sh = new T.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(-2.8, -1.4, -3.0, -4.4, 0, -7.0);
    sh.bezierCurveTo(3.0, -4.4, 2.8, -1.4, 0, 0);
    const hole = new T.Path(); hole.absarc(0, METAL_PULL_EYE_Y, 1.2, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new T.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 1 });
    g.translate(0, 0, -0.6);
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = true; return m;
  }
  /* flat/box 共通：止水体型スライダー＋金属タブ＋（任意）連続パラコード＋TPU
     root に faceRot（boxは上面へ Rx-90）を載せ、スライダー鼻向きだけ noseFlip。
     flat：コードは下方向＋手前Z（生地PUFFの外）。TPUは縦向き・窓正面、コードが窓を通る。
     box：hangAxis 'y'（faceRot後の手前）。TPU「なし」でもループ＋結び目は残す。 */
  function addAquaguardPull3D(pouch, opts) {
    const {
      sliderMat, cordMat, tpuMat, x0, bodyY, bodyZ,
      cordOn, tpuOn, hangSide = 1, hangLen = 16, tl = 14, tw = 5.2,
    } = opts;
    const hangAxis = opts.hangAxis === 'y' ? 'y' : 'z';
    const side = hangSide >= 0 ? 1 : -1;

    const root = new T.Group();
    root.userData.zipPull=true;
    root.position.set(x0, bodyY, bodyZ);
    if (opts.faceRot) root.rotation.set(opts.faceRot.x || 0, opts.faceRot.y || 0, opts.faceRot.z || 0);
    pouch.add(root);

    const sl = makeZipSlider3D(sliderMat);
    sl.rotation.y = opts.noseFlip ? Math.PI : 0;
    root.add(sl);

    // 金属タブ
    const tab = makeMetalPullTab3D(sliderMat);
    if (hangAxis === 'z') {
      // flat：やや手前に出し、下へ垂らす基準にする
      // フラットのスライダー前面と引き手の支点を同じ金属でつなぐ。
      const bridge = new T.Mesh(new T.CylinderGeometry(0.88, 0.88, 3.45, 16), sliderMat);
      bridge.rotation.x = Math.PI / 2;
      bridge.position.set(0, -0.55, 4.1);
      bridge.castShadow = true;
      root.add(bridge);
      tab.position.set(0, -0.55, 5.2);
      tab.rotation.x = -0.72;
    } else {
      tab.position.set(0, -1.8, 0.35);
    }
    root.add(tab);

    if (!cordOn) return;

    tab.updateMatrix();
    const eye = new T.Vector3(0, METAL_PULL_EYE_Y, 0).applyMatrix4(tab.matrix);
    // 端面のスライダーはそのまま、引き手の穴を支点にコードだけを下へ向ける。
    const hanging = opts.endFace ? new T.Group() : root;
    if (opts.endFace) {
      root.add(hanging);
      hanging.rotation.z = opts.endFace * Math.PI / 2;
      hanging.position.copy(eye).sub(eye.clone().applyQuaternion(hanging.quaternion));
    }
    const R = 1.25;
    const hx = 0.85;
    // flatは生地膨らみの手前を保ちつつ下へ。boxは local -Y へ。
    const zFront = hangAxis === 'z' ? Math.max(eye.z + 1.5, 12.5) : eye.z + 1.2;
    const out = hangAxis === 'z'
      ? new T.Vector3(0, -1, 0).normalize()
      : new T.Vector3(0, -1, 0.12).normalize();

    const join = new T.Mesh(new T.SphereGeometry(R * 1.35, 12, 10), cordMat);
    join.position.copy(eye); join.castShadow = true; hanging.add(join);

    if (tpuOn) {
      // TPU上端：金属穴から hangLen 下。flatは zFront で生地の手前・窓は正面（+Z）
      const tipX = eye.x + side * (hangAxis === 'z' ? 1.0 : 1.5);
      const tipY = hangAxis === 'z' ? eye.y - hangLen : eye.y + out.y * hangLen;
      const tipZ = hangAxis === 'z' ? zFront : eye.z + out.z * hangLen;
      // makeTpuFrame3D：原点＝枠上端、長さは -Y、押し出し +Z（窓が正面）
      const tipMesh = makeTpuFrame3D(tpuMat, tl, tw);
      if (hangAxis === 'y') {
        tipMesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), out);
      }
      tipMesh.position.set(tipX, tipY, tipZ - (hangAxis === 'z' ? 1.15 : 0.2));
      tipMesh.castShadow = true; hanging.add(tipMesh);

      // 窓内を通る左右のコード（枠の穴：x±1.9, y=-tl+3.5 … -3.5）
      const winTopY = tipY - 3.6;
      const winBotY = tipY - (tl - 3.4);
      const cordZ = tipZ;
      const knotY = tipY - tl - 3.1;
      const midY = (eye.y + winTopY) * 0.5;
      const pts = [
        new T.Vector3(eye.x - hx, eye.y, eye.z),
        new T.Vector3(eye.x - hx * 0.95, midY, (eye.z + cordZ) * 0.5),
        new T.Vector3(tipX - 0.7, winTopY, cordZ),
        new T.Vector3(tipX - 0.65, winBotY, cordZ),
        new T.Vector3(tipX, knotY, cordZ),
        new T.Vector3(tipX + 0.65, winBotY, cordZ),
        new T.Vector3(tipX + 0.7, winTopY, cordZ),
        new T.Vector3(eye.x + hx * 0.95, midY, (eye.z + cordZ) * 0.5),
        new T.Vector3(eye.x + hx, eye.y, eye.z),
      ];
      const cord = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, R, 10, false), cordMat);
      cord.castShadow = true; hanging.add(cord);
      const knot = new T.Mesh(new T.SphereGeometry(2.15, 14, 10), cordMat);
      knot.scale.set(1.08, 0.92, 0.92);
      knot.position.set(tipX, knotY, cordZ); knot.castShadow = true; hanging.add(knot);
    } else {
      const botY = hangAxis === 'z' ? eye.y - hangLen * 0.95 : eye.y + out.y * hangLen * 0.95;
      const botZ = hangAxis === 'z' ? zFront : eye.z + out.z * hangLen * 0.95;
      const knotY = botY - 2.4;
      const midY = (eye.y + botY) * 0.5;
      const pts = [
        new T.Vector3(eye.x - hx, eye.y, eye.z),
        new T.Vector3(eye.x - hx * 1.05, midY, (eye.z + botZ) * 0.55),
        new T.Vector3(eye.x - 0.35, botY, botZ),
        new T.Vector3(eye.x, knotY, botZ),
        new T.Vector3(eye.x + 0.35, botY, botZ),
        new T.Vector3(eye.x + hx * 1.05, midY, (eye.z + botZ) * 0.55),
        new T.Vector3(eye.x + hx, eye.y, eye.z),
      ];
      const cord = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 96, R, 10, false), cordMat);
      cord.castShadow = true; hanging.add(cord);
      const knot = new T.Mesh(new T.SphereGeometry(2.1, 14, 10), cordMat);
      knot.scale.set(1.05, 0.95, 0.95);
      knot.position.set(eye.x, knotY, botZ); knot.castShadow = true; hanging.add(knot);
    }
  }
  function drawstringHalfMm() {
    return Math.max(1, state.product.sides[0].h / 2);
  }
  function drawstringPanelCanvas(key, half, px = 5) {
    const s = state.product.sides[0], halfMm = drawstringHalfMm(), src = document.createElement('canvas');
    src.width = Math.round(s.w * px); src.height = Math.round(s.h * px);
    const sc = src.getContext('2d'); sc.fillStyle = '#f3eee2'; sc.fillRect(0, 0, src.width, src.height); sc.setTransform(px, 0, 0, px, 0, 0); drawSide(sc, key);
    const out = document.createElement('canvas'); out.width = Math.round(halfMm * px); out.height = Math.round(s.w * px);
    const c = out.getContext('2d'); c.translate(out.width, 0); c.rotate(Math.PI / 2);
    c.drawImage(src, 0, half * halfMm * px, src.width, halfMm * px, 0, 0, src.width, halfMm * px);
    // 2枚目は中央で折り返した裏面。上下を保ったまま左右だけ返し、折り目で柄を続ける。
    if (half) {
      const folded = document.createElement('canvas'); folded.width = out.width; folded.height = out.height;
      const fc = folded.getContext('2d'); fc.translate(folded.width, 0); fc.scale(-1, 1); fc.drawImage(out, 0, 0);
      return folded;
    }
    return out;
  }
  function drawstringCuffCanvas(key, half, px = 5) {
    const panel = drawstringPanelCanvas(key, half, px), cuff = document.createElement('canvas');
    cuff.width = panel.width; cuff.height = Math.round(15 * px);
    cuff.getContext('2d').drawImage(panel, 0, 0, panel.width, cuff.height, 0, 0, cuff.width, cuff.height);
    return cuff;
  }
  function buildDrawstring(pouch, fabric) {
    // 添付の実物サンプルに合わせ、3Dでも袋の奥行きを作らず完全な平面にする。
    // 仕上がり寸法は生地サイズから算出（A4:216×279 → 約132×196、A3:279×432 → 約209×264）。
    const s0 = state.product.sides[0], fold = 15, seam = 7;
    const W = Math.max(40, s0.h / 2 - seam), H = Math.max(40, s0.w - fold), D = 0;
    three.ground.position.y = -H / 2 - 1;
    // 生地本体は前後の印刷面を同一平面上に置き、立体的な胴・マチを作らない。
    const front = fabric(), back = fabric(); front.side = back.side = T.DoubleSide;
    front.map.image = drawstringPanelCanvas(state.product.sides[0].key, 0); front.map.needsUpdate = true;
    back.map.image = drawstringPanelCanvas(state.product.sides[0].key, 1); back.map.needsUpdate = true;
    const panelGeo = (zSign) => {
      const pos = [], uv = [], idx = [], nx = 28, ny = 36;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const u = i / nx, v = j / ny, x = (u - .5) * W, y = (v - .5) * H;
        pos.push(x, y, zSign * .02); uv.push(u, v);
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        if (zSign > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const frontMesh = new T.Mesh(panelGeo(1), front), backMesh = new T.Mesh(panelGeo(-1), back);
    frontMesh.castShadow = backMesh.castShadow = true; frontMesh.receiveShadow = backMesh.receiveShadow = true;
    pouch.add(frontMesh, backMesh);

    const threadMat = new T.LineDashedMaterial({ color: partColor('thread'), dashSize: 1.15, gapSize: .8 });
    // 279mm辺の縁同士を閉じる縦方向の縫い目。前後の面から見える側面の角に沿わせる。
    [1, -1].forEach((side) => {
      const sideSeam = new T.Line(new T.BufferGeometry().setFromPoints([
        new T.Vector3(-W / 2, -H / 2 + 2, side * .09), new T.Vector3(-W / 2, H / 2 - 17, side * .09),
      ]), threadMat);
      sideSeam.computeLineDistances(); pouch.add(sideSeam);
    });
    // 反対側の長辺端は折り返し。縫い目と区別できる控えめな折り線を表示する。
    const foldMat = new T.LineBasicMaterial({ color: 0x81796d, transparent: true, opacity: .62 });
    [1, -1].forEach((side) => pouch.add(new T.Line(new T.BufferGeometry().setFromPoints([
      new T.Vector3(W / 2, -H / 2 + 2, side * .09), new T.Vector3(W / 2, H / 2 - 17, side * .09),
    ]), foldMat)));
    const stitchLine = (y, z, width = W - 10) => {
      const pts = [new T.Vector3(-width / 2, y, z), new T.Vector3(width / 2, y, z)];
      const geo = new T.BufferGeometry().setFromPoints(pts);
      const line = new T.Line(geo, threadMat); line.computeLineDistances(); pouch.add(line); return line;
    };
    const cuffFront = fabric(), cuffBack = fabric(); cuffFront.side = cuffBack.side = T.DoubleSide;
    cuffFront.map.image = drawstringCuffCanvas(state.product.sides[0].key, 0); cuffFront.map.needsUpdate = true;
    cuffBack.map.image = drawstringCuffCanvas(state.product.sides[0].key, 1); cuffBack.map.needsUpdate = true;
    // 15mmの折返しを前後面に平面表示し、ポーチ本体に厚みを加えない。
    const cuffY = H / 2 - 7.5;
    const frontCuff = new T.Mesh(new T.PlaneGeometry(W - 2, 15), cuffFront);
    const backCuff = new T.Mesh(new T.PlaneGeometry(W - 2, 15), cuffBack);
    frontCuff.position.set(0, cuffY, .05); backCuff.position.set(0, cuffY, -.05);
    pouch.add(frontCuff, backCuff);
    stitchLine(H / 2 - 10, .07); stitchLine(H / 2 - 10, -.07);
    const cordOn = !isPartNone3d('cord'), tpuOn = cordOn && !isPartNone3d('tpu');
    const cordMat = new T.MeshStandardMaterial({ color: partColor('cord'), roughness: .7 });
    const tpuMat = new T.MeshStandardMaterial({ color: partColor('tpu'), roughness: .48 });
    const lockMat = new T.MeshStandardMaterial({ color: 0x141414, roughness: .45 });
    if (cordOn) {
      // クッカーケースMと同じ：出口→コードロック（円筒＋ボタン）→TPU枠→結び目
      const exitX = -W / 2 + 2, frontZ = D / 2 + 2, lx = -W / 2 - 10, ly = H / 2 - 14, lz = frontZ + 3.5;
      const loopPath = new T.CatmullRomCurve3([
        new T.Vector3(exitX, H / 2 - 10, frontZ), new T.Vector3(-W / 2 - 5, H / 2 - 8, frontZ + 2),
        new T.Vector3(-W / 2 - 12, H / 2 - 12, frontZ + 3), new T.Vector3(lx + 2, ly + 2, lz),
      ]);
      pouch.add(new T.Mesh(new T.TubeGeometry(loopPath, 32, 1.05, 8, false), cordMat));
      const lock = makeCordLock3D(lockMat);
      lock.position.set(lx, ly, lz); lock.rotation.z = -.48; pouch.add(lock);
      const tTop = H / 2 - 24, tl = 22, tw = 6.5, joinedX = lx + 1;
      if (tpuOn) {
        [-1, 1].forEach((d) => {
          const path = new T.CatmullRomCurve3([
            new T.Vector3(lx + d * 1.4, ly + 3, lz), new T.Vector3(joinedX + d * 1.1, ly - 4, lz + .2),
            new T.Vector3(joinedX + d * .9, tTop, lz), new T.Vector3(joinedX + d * .9, tTop - tl, lz),
            new T.Vector3(joinedX + d * .5, tTop - tl - 3, lz),
          ]);
          pouch.add(new T.Mesh(new T.TubeGeometry(path, 48, .95, 8, false), cordMat));
        });
        const tip = makeTpuFrame3D(tpuMat, tl, tw);
        tip.position.set(joinedX, tTop, lz - 1.2); tip.castShadow = true; pouch.add(tip);
        const knot = new T.Mesh(new T.SphereGeometry(2.3, 16, 12), cordMat);
        knot.scale.set(1.1, .9, .9); knot.position.set(joinedX, tTop - tl - 3.5, lz); knot.castShadow = true; pouch.add(knot);
        [-1, 1].forEach((d) => {
          pouch.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(
            new T.Vector3(joinedX + d * .6, tTop - tl - 4.5, lz), new T.Vector3(joinedX + d * 2, tTop - tl - 8, lz - .5)
          ), 4, .9, 8, false), cordMat));
        });
      } else {
        const loop = new T.CatmullRomCurve3([
          new T.Vector3(lx - 1.4, ly + 2, lz), new T.Vector3(lx - 2, ly - 6, lz),
          new T.Vector3(lx + 2, ly - 6, lz), new T.Vector3(lx + 1.4, ly + 2, lz),
        ]);
        pouch.add(new T.Mesh(new T.TubeGeometry(loop, 32, .95, 8, false), cordMat));
      }
    }
    Object.assign(three, { drawstringMats: { front, back, cuffFront, cuffBack, cordMat, tpuMat, threadMat }, front: null, back: null });
  }

  /* STACK35：添付底面輪郭をフットプリントにした自立スタッフサック */
  function buildStackSack(pouch, fabric) {
    const p=state.product, b=p.sides[1], H=state.stackHeight||190;
    const outline=b.cut.poly, cx=b.w/2, cz=b.h/2;
    let pts=outline.map(([x,z])=>[x-cx,z-cz]);
    // Put the vertical wrap seam at the center of the long side carrying the hardware.
    // That keeps the seam on the plastic-parts side instead of at a corner.
    const edgeIndex=pts.reduce((best,pt,i)=>{
      const next=pts[(i+1)%pts.length], score=(pt[1]+next[1])/2;
      return pt[0]*next[0]<=0 && score>best.score?{i,score}:best;
    },{i:0,score:-Infinity}).i;
    const edgeA=pts[edgeIndex], edgeB=pts[(edgeIndex+1)%pts.length];
    const t=Math.max(0,Math.min(1,(0-edgeA[0])/(edgeB[0]-edgeA[0])));
    const seam=[0,edgeA[1]+(edgeB[1]-edgeA[1])*t];
    pts=[seam,...pts.slice(edgeIndex+1),...pts.slice(0,edgeIndex+1)];
    const nx=pts.length, ny=24, pos=[], uv=[], idx=[];
    const arc=[0];
    for(let i=0;i<nx;i++) arc.push(arc[i]+Math.hypot(pts[(i+1)%nx][0]-pts[i][0],pts[(i+1)%nx][1]-pts[i][1]));
    const perimeter=arc[nx];
    for(let j=0;j<=ny;j++) {
      const v=j/ny, y=-H/2+v*H;
      const fold=H/2-15, taper=y>fold ? 1-0.01*((y-fold)/15) : 1;
      for(let i=0;i<=nx;i++) {
        const q=pts[i%nx]; pos.push(q[0]*taper,y,q[1]*taper);
        uv.push(arc[i]/perimeter,v);
      }
    }
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
      const a=j*(nx+1)+i, bb=a+1, c=a+nx+1, d=c+1;
      idx.push(a,c,bb,bb,c,d);
    }
    const sideGeo=new T.BufferGeometry();
    sideGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    sideGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    sideGeo.setIndex(idx); sideGeo.computeVertexNormals();
    const sideMat=fabric(); sideMat.side=T.DoubleSide;
    const sideMesh=new T.Mesh(sideGeo,sideMat); sideMesh.castShadow=true; sideMesh.receiveShadow=true; pouch.add(sideMesh);
    // 短辺同士をつなぐ位置を、プラパーツ側の長辺中央に縦の縫い目として示す。
    const seamPos=[], seamIdx=[];
    const seamPoint=pts[0], seamLen=Math.hypot(seamPoint[0],seamPoint[1])||1;
    const sx=seamPoint[0]+seamPoint[0]/seamLen*3, sz=seamPoint[1]+seamPoint[1]/seamLen*3;
    for(let y=-H/2+7;y<H/2-16;y+=4) { const k=seamPos.length/3; seamPos.push(sx,y,sz,sx,y+1.7,sz); seamIdx.push(k,k+1); }
    const seamGeo=new T.BufferGeometry(); seamGeo.setAttribute('position',new T.Float32BufferAttribute(seamPos,3)); seamGeo.setIndex(seamIdx);
    const seamMat=new T.LineBasicMaterial({color:partColor('thread')});
    pouch.add(new T.LineSegments(seamGeo,seamMat));

    // 上端15mmは内側へ折り返す。コードは折り返しの内側を通すため、周囲には見せない。
    const cuffPos=[], cuffIdx=[], cuffRows=4;
    for(let j=0;j<=cuffRows;j++) {
      const t=j/cuffRows, scale=0.99-0.01*t, y=H/2-15*t;
      for(let i=0;i<=nx;i++) { const q=pts[i%nx]; cuffPos.push(q[0]*scale,y,q[1]*scale); }
    }
    for(let j=0;j<cuffRows;j++) for(let i=0;i<nx;i++) {
      const a=j*(nx+1)+i, bb=a+1, c=a+nx+1, d=c+1;
      cuffIdx.push(a,c,bb,bb,c,d);
    }
    const cuffGeo=new T.BufferGeometry();
    cuffGeo.setAttribute('position',new T.Float32BufferAttribute(cuffPos,3));
    cuffGeo.setIndex(cuffIdx); cuffGeo.computeVertexNormals();
    const cuffMat=new T.MeshStandardMaterial({color:0xd9d5ca,roughness:0.72,side:T.DoubleSide});
    pouch.add(new T.Mesh(cuffGeo,cuffMat));

    // 上端折返しから10mm下、コード通し用の縫製箇所を側面外周に表示する。
    const channelY=H/2-10, channelScale=1-0.01*(5/15);
    const channelSegments=(offset)=>{
      const positions=[];
      for(let i=0;i<nx;i++){
        const a=pts[i],b=pts[(i+1)%nx],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
        for(let d=0;d<len;d+=4.6){
          const e=Math.min(d+1.9,len),p0=[a[0]+dx*d/len,a[1]+dz*d/len],p1=[a[0]+dx*e/len,a[1]+dz*e/len];
          for(const q of [p0,p1]){const r=Math.hypot(q[0],q[1])||1;positions.push(q[0]*channelScale+q[0]/r*offset,channelY,q[1]*channelScale+q[1]/r*offset);}
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));return geo;
    };
    const channelBackMat=new T.LineBasicMaterial({color:0xf7f4eb});
    const channelBack=new T.LineSegments(channelSegments(1.2),channelBackMat);channelBack.renderOrder=4;pouch.add(channelBack);
    const channelMat=new T.LineBasicMaterial({color:partColor('thread')});
    const channel=new T.LineSegments(channelSegments(1.7),channelMat);channel.renderOrder=5;pouch.add(channel);

    // 底面は外側から見た元画像の左右向きを保つため、裏面視点に合わせてX方向のUVを反転する。
    const bottomPos=[0,-H/2,0], bottomUv=[0.5,0.5], bottomIdx=[];
    for(const [x,z] of pts) { bottomPos.push(x,-H/2,z); bottomUv.push(0.5-x/b.w,0.5-z/b.h); }
    for(let i=0;i<pts.length;i++) bottomIdx.push(0,i+1,(i+1)%pts.length+1);
    const bottomGeo=new T.BufferGeometry();
    bottomGeo.setAttribute('position',new T.Float32BufferAttribute(bottomPos,3));
    bottomGeo.setAttribute('uv',new T.Float32BufferAttribute(bottomUv,2));
    bottomGeo.setIndex(bottomIdx); bottomGeo.computeVertexNormals();
    const bottomMat=fabric(); bottomMat.side=T.DoubleSide;
    const bottomMesh=new T.Mesh(bottomGeo,bottomMat); bottomMesh.receiveShadow=true; pouch.add(bottomMesh);

    // コードの出口は長辺側の中央だけ（パラコード「なし」なら金具も描かない）
    const edgeZ=seamPoint[1], frontZ=edgeZ+3.2, exitY=H/2-4;
    const cordOn=!isPartNone3d('cord'), tpuOn=cordOn&&!isPartNone3d('tpu');
    const cordMat=new T.MeshStandardMaterial({color:0x211f1d,roughness:0.68});
    const tipMat=new T.MeshStandardMaterial({color:partColor('tpu'),roughness:0.48});
    if (cordOn) {
      const cordPath=new T.CatmullRomCurve3([
        new T.Vector3(0,H/2-12,edgeZ-2),
        new T.Vector3(0,H/2-9,frontZ),
        new T.Vector3(0,H/2-4,frontZ+2),
        new T.Vector3(0,H/2-4,frontZ+5),
      ]);
      const cord=new T.Mesh(new T.TubeGeometry(cordPath,24,1.05,8,false),cordMat);
      cord.castShadow=true; pouch.add(cord);
      const tapeMat=new T.MeshStandardMaterial({color:0x34312d,roughness:0.88});
      const tape=new T.Mesh(new T.BoxGeometry(10,15,1.2),tapeMat);
      tape.position.set(0,H/2-11,frontZ+2.2); tape.castShadow=true; pouch.add(tape);
      const lockMat=new T.MeshStandardMaterial({color:0x141414,roughness:0.45});
      const webbingMat=new T.MeshStandardMaterial({color:0x2a2825,roughness:0.92});
      // IMG_8076：低背ロック＋ウェビング引き手（クッカーMの円筒＋ボタンではない）。正面(+Z)向きのまま載せる
      const lockX=0, lockY=exitY, lockZ=frontZ+4.2;
      const lock=makeStackCordLock3D(lockMat, webbingMat); lock.position.set(lockX,lockY,lockZ); pouch.add(lock);
      const tTop=H/2-18, tl=22, tw=6.5, tipX=0, tipZ=frontZ+6;
      if (tpuOn) {
        [-1,1].forEach((d)=>{
          const path=new T.CatmullRomCurve3([
            new T.Vector3(d*1.2,H/2-4,frontZ+6.5), new T.Vector3(d*1.0,lockY-4,lockZ+1.5),
            new T.Vector3(tipX+d*.9,tTop,tipZ), new T.Vector3(tipX+d*.9,tTop-tl,tipZ),
            new T.Vector3(tipX+d*.5,tTop-tl-3,tipZ),
          ]);
          const cd=new T.Mesh(new T.TubeGeometry(path,48,1.0,8,false),cordMat); cd.renderOrder=3; cd.castShadow=true; pouch.add(cd);
        });
        const tip=makeTpuFrame3D(tipMat,tl,tw); tip.position.set(tipX,tTop,tipZ-1.2); tip.castShadow=true; pouch.add(tip);
        const knot=new T.Mesh(new T.SphereGeometry(2.3,16,12),cordMat); knot.scale.set(1.1,.9,.9); knot.position.set(tipX,tTop-tl-3.5,tipZ); knot.castShadow=true; pouch.add(knot);
        [-1,1].forEach((d)=>{
          pouch.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(
            new T.Vector3(tipX+d*.6,tTop-tl-4.5,tipZ), new T.Vector3(tipX+d*2,tTop-tl-8,tipZ-.5)
          ),4,.9,8,false),cordMat));
        });
      } else {
        const loop=new T.CatmullRomCurve3([
          new T.Vector3(-1.4,H/2-4,frontZ+6.5), new T.Vector3(-2,lockY-6,lockZ+1),
          new T.Vector3(2,lockY-6,lockZ+1), new T.Vector3(1.4,H/2-4,frontZ+6.5),
        ]);
        pouch.add(new T.Mesh(new T.TubeGeometry(loop,32,1.0,8,false),cordMat));
      }
      cordMat.color.set(partColor('cord'));
    }
    three.ground.position.y=-H/2-0.6;
    Object.assign(three,{stackMats:{side:sideMat,bottom:bottomMat,cord:cordMat,tip:tipMat,seam:seamMat,channel:channelMat},canMats:null,boxMats:null,trayMat:null});
  }

  /* ボックスポーチ：直方体を少しふくらませ、6面それぞれにシートから切り出した画像を貼る */
  // アシンメは左短辺中央から正面を横切り、右短辺中央まで。生地と同じ分割点を通る。
  function sideZipRibbon(L, D, y, width, lift, shapePoint) {
    const verts = [], idx = [], rows = Math.ceil(width / 2);
    const step = (x, z, nx, nz) => {
      const start = verts.length / 3;
      for (let j = 0; j <= rows; j++) {
        const v = shapePoint(new T.Vector3(x, y + width * (j / rows - 0.5), z));
        verts.push(v.x + nx * lift, v.y, v.z + nz * lift);
        if (start && j) {
          const a = start + j, b = a - rows - 1;
          idx.push(b - 1, a - 1, a, b - 1, a, b);
        }
      }
    };
    for (let i = 0; i < 16; i++) step(-L/2, i*D/32, -1, 0);
    for (let i = 0; i <= 64; i++) step(L*(i/64-0.5), D/2, i === 0 ? -1 : i === 64 ? 1 : 0, 1);
    for (let i = 15; i >= 0; i--) step(L/2, i*D/32, 1, 0);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // 正面は +Z。位置をモデル座標で一度だけ決め、背面はカメラの回転に任せる。
  function zipperPulls(width, center, spacing, inset) {
    const mode = state.product.zipperMode;
    if (mode === 'left' || mode === 'right') {
      const end = mode === 'left' ? -1 : 1;
      // ダブルの向かい合う鼻と同じ基準。シングルは閉じる端に鼻を向ける。
      return [{ x0: end * (width / 2 - inset), d: -end, end }];
    }
    return [-1, 1].map(d => ({ x0: center + d * spacing, d, end: 0 }));
  }

  function buildBox(pouch, fabric) {
    const { L, H, D } = boxDims(), PUFF = 3.5;
    three.ground.position.y = -H / 2 - PUFF - 0.5;
    const R = 9;   // 角の丸み（mm）。実物は生地なので角が立たない
    const geo = new T.BoxGeometry(L, H, D, 64, 32, 32);
    const pos = geo.attributes.position, v = new T.Vector3(), inner = new T.Vector3(), d = new T.Vector3();
    const half = new T.Vector3(L / 2 - R, H / 2 - R, D / 2 - R);
    // 生地と側面ファスナーを同じ丸み・膨らみで変形する。
    function shapePoint(v) {
      const n = [v.x / (L / 2), v.y / (H / 2), v.z / (D / 2)];
      // 角を丸める：内側の箱に一番近い点から、半径Rの位置へ
      inner.set(Math.max(-half.x, Math.min(half.x, v.x)), Math.max(-half.y, Math.min(half.y, v.y)), Math.max(-half.z, Math.min(half.z, v.z)));
      d.subVectors(v, inner); if (d.lengthSq() > 1e-9) v.copy(inner).addScaledVector(d.normalize(), R);
      const ax = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      const o = [0, 1, 2].filter((k) => k !== ax);
      const bulge = PUFF * (1 - n[o[0]] ** 2) * (1 - n[o[1]] ** 2) * (ax === 1 && v.y < 0 ? 0.25 : 1);
      if (ax === 0) v.x += Math.sign(v.x) * bulge; else if (ax === 1) v.y += Math.sign(v.y) * bulge; else v.z += Math.sign(v.z) * bulge;
      return v;
    }
    for (let i = 0; i < pos.count; i++) {
      shapePoint(v.fromBufferAttribute(pos, i));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const keys = ['endR', 'endL', 'top', 'bottom', 'front', 'back'];   // BoxGeometryの面の順（+X,-X,+Y,-Y,+Z,-Z）
    const mats = keys.map(fabric);
    const mesh = new T.Mesh(geo, mats); mesh.castShadow = true; mesh.receiveShadow = true; pouch.add(mesh);
    // スライダー・金属プルタブ・引き手・端のタブ
    const b = state.product.box, asym = state.product.asym;
    const zc = asym ? 0 : -D / 2 + (b.topF[1] - b.topF[0]) + b.zip / 2, yTop = H / 2 + PUFF;
    const sliderMat = new T.MeshStandardMaterial({ color: partColor('slider'), metalness: 0.55, roughness: 0.38 });
    const cordMat = new T.MeshStandardMaterial({ color: partColor('cord'), roughness: 0.7 });
    const tpuMat = new T.MeshStandardMaterial({ color: partColor('tpu'), roughness: 0.48 });
    const cordOn = !isPartNone3d('cord'), tpuOn = cordOn && !isPartNone3d('tpu');
    const zipY = asym ? H / 2 - b.zipY : 0;
    const sx = -L / 2 + L * 0.3;
    zipperPulls(L, sx, 4.2, R + 1).forEach(({x0, d, end}) => {
      // 通常のボックスは上面を越えて左右の端面までテープが続く。
      const atEnd = !asym && end;
      const endY = 6.5;
      const surface = asym ? shapePoint(new T.Vector3(x0, zipY, D / 2))
        : atEnd ? shapePoint(new T.Vector3(end * L / 2, endY, zc)) : null;
      if (atEnd) x0 = surface.x + end * 2.0;
      addAquaguardPull3D(pouch, {
        sliderMat, cordMat, tpuMat, x0,
        bodyY: surface ? surface.y : yTop + 1.2, bodyZ: asym ? surface.z + 2.0 : zc,
        faceRot: asym ? null : { x: -Math.PI / 2, y: end * Math.PI / 2, z: 0 },
        noseFlip: d > 0, endFace: atEnd,
        hangAxis: 'y',
        cordOn, tpuOn,
        hangSide: d, hangLen: 24,
        tl: 10, tw: 5.2,
      });
    });
    // ファスナー：端の面の中ほど → 丸い角 → 上面 → 丸い角 → 反対の端の中ほど、を1本の帯で
    const tapeMat = new T.MeshStandardMaterial({ color: partColor('tape'), roughness: 0.72, side: T.DoubleSide });
    const path = [];   // [x, y, 外向きの法線x, 法線y, ふくらみ]
    const ribbonPts = () => {
      const xs = L / 2 - R, ys = H / 2 - R, steps = 10, pz = (z) => 1 - (z / (D / 2)) ** 2;
      for (let k = 0; k <= 12; k++) { const y = 1.5 + (ys - 1.5) * k / 12, ny = y / (H / 2); path.push([-L / 2, y, -1, 0, 1 - ny * ny]); }
      for (let k = 1; k < steps; k++) { const a = Math.PI - (Math.PI / 2) * k / steps; path.push([-xs + R * Math.cos(a), ys + R * Math.sin(a), Math.cos(a), Math.sin(a), 0]); }
      for (let k = 0; k <= 40; k++) { const x = -xs + 2 * xs * k / 40, nx = x / (L / 2); path.push([x, H / 2, 0, 1, 1 - nx * nx]); }
      for (let k = 1; k < steps; k++) { const a = Math.PI / 2 - (Math.PI / 2) * k / steps; path.push([xs + R * Math.cos(a), ys + R * Math.sin(a), Math.cos(a), Math.sin(a), 0]); }
      for (let k = 12; k >= 0; k--) { const y = 1.5 + (ys - 1.5) * k / 12, ny = y / (H / 2); path.push([L / 2, y, 1, 0, 1 - ny * ny]); }
      return pz;
    };
    const pz = !asym && ribbonPts();
    const ribbon = (w, lift) => {
      if (asym) return sideZipRibbon(L, D, zipY, w, lift, shapePoint);
      const verts = [], idx = [];
      path.forEach(([x, y, nx, ny, f], k) => {
        [-w / 2, w / 2].forEach((dz) => {
          const z = zc + dz, o = PUFF * f * pz(z) + lift;
          verts.push(x + nx * o, y + ny * o, z);
        });
        if (k) { const q = 2 * k; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    pouch.add(new T.Mesh(ribbon(b.zip, 0.25), tapeMat));
    // 止水：歯の帯は出さず、細い切れ目のみ
    pouch.add(new T.Mesh(ribbon(0.55, 0.55), new T.MeshStandardMaterial({ color: 0x1a0a0a, roughness: 0.85, side: T.DoubleSide })));
    // 側面つまみ：端の面の中央、ファスナーの終わり（縁）から外へ（ナイロン／TPU）
    const sideVis = sideTabVis3d();
    const sideTabMat = new T.MeshStandardMaterial({
      color: sideVis.hex, roughness: sideVis.kind === 'tpu' ? 0.42 : 0.8,
      transparent: sideVis.kind === 'tpu', opacity: sideVis.kind === 'tpu' ? 0.9 : 1,
    });
    [-1, 1].forEach((s) => {
      if (asym) {
        const end = shapePoint(new T.Vector3(s * L / 2, zipY, 0));
        const nylon = sideVis.kind === 'nylon';
        const tab = nylon ? new T.Mesh(new T.BoxGeometry(20, 10, 1.8), sideTabMat) : makeBoxSideTabTpu3D(sideTabMat);
        tab.position.set(end.x + s * (nylon ? 9 : -0.4), end.y - (nylon ? 1.4 : 0), 0);
        if (!nylon) tab.rotation.x = Math.PI / 2;
        if (!nylon && s < 0) tab.rotation.y = Math.PI;
        tab.rotateZ(nylon ? -s * 0.15 : 0);
        tab.castShadow = true; pouch.add(tab);
      } else if (sideVis.kind === 'nylon') {
        // 横向き帯（Y薄・Z長・X突き出し）。傾きは控えめ
        const t = new T.Mesh(new T.BoxGeometry(11, 2.2, 10), sideTabMat);
        t.position.set(s * (L / 2 + PUFF + 4.5), -1.5, zc);
        t.rotation.z = s * -0.18;
        t.castShadow = true; pouch.add(t);
      } else {
        // 端面から外へ横向き半円
        const t = makeBoxSideTabTpu3D(sideTabMat);
        t.position.set(s * (L / 2 + PUFF + 0.25), -1.5, zc);
        if (s < 0) t.rotation.y = Math.PI;
        t.rotation.z = s * -0.18;
        pouch.add(t);
      }
    });
    Object.assign(three, { boxMats: mats, boxKeys: keys, sliderMat, cordMat, tpuMat, tapeMat, sideTabMat, front: null, back: null });
  }

  /* マルチトレー：シートの各部分（底・側面・四隅の耳）をそれぞれ立ち上げた位置に置く。テクスチャはシート全体1枚 */
  function buildTray(pouch, fabric) {
    const { R, W, H, bx, bz, HM } = trayRegions();
    three.ground.position.y = -0.6;
    const mat = fabric(); mat.side = T.DoubleSide; mat.transparent = false;
    const pos = [], uv = [], idx = [];
    R.forEach((r) => {
      const base = pos.length / 3;
      r.pts.forEach(([x, y]) => { const v = r.map(x, y); pos.push(v[0], v[1], v[2]); uv.push(x / W, 1 - y / H); });
      if (r.pts.length === 4) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 1, base + 2);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.position.y = 0; pouch.add(mesh);
    // プラホック（直径9mm。耳の付け根、2枚を挟んで表裏に）
    const snapMat = new T.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.45 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      [1, -1].forEach((side) => {
        const m = new T.Mesh(new T.CylinderGeometry(4.5, 4.5, 1.6, 24), snapMat);
        m.rotation.x = Math.PI / 2; m.position.set(sx * (bx + 1.5), HM - 10, sy * bz + side * 1.4); m.castShadow = true; pouch.add(m);
      });
    });
    pouch.position.y = 0;
    Object.assign(three, { trayMat: mat, snapMat, front: null, back: null });
  }

  /* 缶ケース：側面の見える範囲を円すい台に巻き、底に円を貼る。口の縁にパラコード、縫い合わせ側にコードロック */
  function buildCan(pouch, fabric) {
    const { s, map, H, rTop, rBot, cordV } = canDims(), f = s.finish;
    three.ground.position.y = -H / 2 - 0.6;
    const nx = 96, ny = 12, pos = [], uv = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny, r = rTop + (rBot - rTop) * v;
      const th = (u - 0.5) * Math.PI * 2;   // u＝0.5（側面の真ん中）が正面、両端の縫い合わせが奥
      const wob = 1 + 0.012 * Math.sin(th * 7 + j) * Math.sin(Math.PI * v);   // 生地のゆるいシワ
      pos.push(Math.sin(th) * r * wob, H / 2 - H * v, Math.cos(th) * r * wob);
      const [sx, sy] = map(u, v);
      uv.push((sx - f.x) / f.w, 1 - (sy - f.y) / f.h);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const sideMat = fabric();
    const side = new T.Mesh(geo, sideMat); side.castShadow = true; side.receiveShadow = true; pouch.add(side);
    // 内側（生地の裏）：少し内側に、無地で
    const innerMat = new T.MeshStandardMaterial({ color: 0xdcd7cb, roughness: 0.7, side: T.BackSide });
    const inner = new T.Mesh(geo.clone().scale(0.985, 1, 0.985), innerMat); pouch.add(inner);
    // 底
    const bGeo = new T.CircleGeometry(rBot, 64); bGeo.rotateX(Math.PI / 2);   // 下向き（外から見た向き）
    const bottomMat = fabric(); bottomMat.side = T.DoubleSide;
    const bottom = new T.Mesh(bGeo, bottomMat); bottom.position.y = -H / 2; bottom.receiveShadow = true; pouch.add(bottom);
    // パラコード：口の通し口（生地の中）を通るので外からは見えない。背中の縫い目の出口から出た輪とコードロックだけを描く
    const cordMat = new T.MeshStandardMaterial({ color: 0x1f1f1f, roughness: 0.7 });
    const yc = H / 2 - H * cordV / 2, rc = rTop + (rBot - rTop) * cordV / 2;
    const zb = -(rc + 0.3);
    const lockMat = new T.MeshStandardMaterial({ color: 0x141414, roughness: 0.45 });
    const cordOn = !isPartNone3d('cord'), tpuOn = cordOn && !isPartNone3d('tpu');
    let tpuMat = null;
    if (cordOn) {
      // コードロック：円筒の片端に丸いボタン（つば）。コードは円筒をつば寄りで横に貫通（ユーザーの動画 IMG_8073）
      const lock = makeCordLock3D(lockMat); lock.position.set(0, yc - 17, zb - 3.3); pouch.add(lock);
      if (tpuOn) {
        // コードロック → TPUつまみ（細長い枠。中の窓から2本のコードが見える）→ 結び目（ユーザーの動画 IMG_8072）
        tpuMat = new T.MeshStandardMaterial({ color: partColor('tpu'), roughness: 0.48 });
        const tTop = yc - 25, tl = 22, tw = 6.5, z = zb - 3.5;
        [-1, 1].forEach((d) => {
          const path = new T.CatmullRomCurve3([
            new T.Vector3(d * 1.4, yc, zb), new T.Vector3(d * 2.2, yc - 8, zb - 2.5), new T.Vector3(d * 0.9, yc - 17, zb - 3.3),
            new T.Vector3(d * 0.9, tTop, z), new T.Vector3(d * 0.9, tTop - tl, z), new T.Vector3(d * 0.5, tTop - tl - 3, z),
          ]);
          const cd = new T.Mesh(new T.TubeGeometry(path, 64, 0.9, 8, false), cordMat); cd.castShadow = true; pouch.add(cd);
        });
        const tab = makeTpuFrame3D(tpuMat, tl, tw);
        tab.position.set(0, tTop, z - 1.2); tab.castShadow = true; pouch.add(tab);
        const knot = new T.Mesh(new T.SphereGeometry(2.3, 16, 12), cordMat); knot.scale.set(1.1, 0.9, 0.9); knot.position.set(0, tTop - tl - 3.5, z); knot.castShadow = true; pouch.add(knot);
        [-1, 1].forEach((d) => {
          const tail = new T.Mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(d * 0.6, tTop - tl - 4.5, z), new T.Vector3(d * 2, tTop - tl - 8, z - 0.5)), 4, 0.9, 8, false), cordMat);
          pouch.add(tail);
        });
      } else {
        const loop = new T.CatmullRomCurve3([
          new T.Vector3(-1.4, yc, zb), new T.Vector3(-2.6, yc - 8, zb - 2.5), new T.Vector3(-1.2, yc - 15, zb - 3.2),
          new T.Vector3(0, yc - 27, zb - 3.5), new T.Vector3(1.2, yc - 15, zb - 3.2), new T.Vector3(2.6, yc - 8, zb - 2.5), new T.Vector3(1.4, yc, zb),
        ]);
        const cordOut = new T.Mesh(new T.TubeGeometry(loop, 64, 0.9, 8, false), cordMat); cordOut.castShadow = true; pouch.add(cordOut);
      }
    }
    Object.assign(three, { canMats: { side: sideMat, bottom: bottomMat }, cordMat, tpuMat, front: null, back: null });
  }

  function buildFlat(pouch, fabric) {
    const f = state.product.finish;
    three.ground.position.y = -f.h / 2 - 0.5;
    const W = f.w, Hh = f.h, PUFF = state.product.exactMm ? 4 : 17;   // A5フラットはマチなしの薄さ
    function face(sign) {
      const nx = 48, ny = 32, pos = [], uv = [], idx = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const u = i / nx, v = j / ny;
        const x = (u - 0.5) * W, y = (0.5 - v) * Hh;
        const z = sign * PUFF * Math.pow(Math.sin(Math.PI * u), 0.45) * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.98 + 0.02)), 0.5)
          + sign * 0.6 * Math.sin(u * 23 + v * 7) * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);   // ゆるいシワ
        pos.push(x * (1 - 0.025 * Math.sin(Math.PI * v) * (z * sign / PUFF)), y, z);
        uv.push(sign > 0 ? u : 1 - u, 1 - v);
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const mat = fabric(), tex = mat.map;
      const mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true;
      pouch.add(mesh);
      return { mesh, tex };
    }
    const front = face(1), back = face(-1);

    // 止水ファスナー・タブ・スライダー・金属プルタブ・パラコード
    const tapeMat = new T.MeshStandardMaterial({ color: partColor('tape'), roughness: 0.72 });
    const tape = new T.Mesh(new T.BoxGeometry(W - 2, 7, 5), tapeMat); tape.position.y = Hh / 2 + 2.5; tape.castShadow = true; pouch.add(tape);
    // 止水：歯は出さず細い切れ目のみ
    const slit = new T.Mesh(new T.BoxGeometry(W - 8, 0.55, 5.2), new T.MeshStandardMaterial({ color: 0x1a0a0a, roughness: 0.85 }));
    slit.position.y = Hh / 2 + 4.15; pouch.add(slit);
    const sideVis = sideTabVis3d();
    const sideTabMat = new T.MeshStandardMaterial({
      color: sideVis.hex, roughness: sideVis.kind === 'tpu' ? 0.42 : 0.8,
      transparent: sideVis.kind === 'tpu', opacity: sideVis.kind === 'tpu' ? 0.9 : 1,
    });
    // 側面つまみはファスナー下の側面縫い目（上端より少し下）
    const seamMaterial=new T.MeshBasicMaterial({color:partColor('thread')});
    for(const line of state.product.stitches||[]){
      const y=f.y-line[0][1];
      if(y<=0||y>5)continue;
      const dash=new T.BoxGeometry(2.1,.42,.12);
      const count=Math.floor((W-4)/3.1);
      const stitches=new T.InstancedMesh(dash,seamMaterial,count*2);
      for(let n=0;n<count;n++)for(let side=0;side<2;side++)
        stitches.setMatrixAt(n*2+side,new T.Matrix4().makeTranslation((n-(count-1)/2)*3.1,Hh/2+y,side?2.56:-2.56));
      pouch.add(stitches);
    }
    const sideTabY = Hh / 2 - flatTabProfile.center;
    [-1, 1].forEach((s) => {
      if (sideVis.kind === 'nylon') {
        const t = new T.Mesh(new T.BoxGeometry(10, 5, 1.6), sideTabMat);
        t.position.set(s * (W / 2 + 3), sideTabY, 0); t.castShadow = true; pouch.add(t);
      } else {
        const t = makeSideTabTpu3D(sideTabMat);
        t.position.set(s * (W / 2 + 0.15), sideTabY, 0);
        t.rotation.y = s > 0 ? 0 : Math.PI;
        pouch.add(t);
      }
    });
    const sliderMat = new T.MeshStandardMaterial({ color: partColor('slider'), metalness: 0.55, roughness: 0.38 });
    const cordMat = new T.MeshStandardMaterial({ color: partColor('cord'), roughness: 0.7 });
    const tpuMat = new T.MeshStandardMaterial({ color: partColor('tpu'), roughness: 0.48 });
    const cordOn = !isPartNone3d('cord'), tpuOn = cordOn && !isPartNone3d('tpu');
    const sx = -W / 2 + W * 0.27;
    zipperPulls(W, sx, 4, 7).forEach(({x0, d}) => {
      const topY = Hh / 2 + 4.3;
      addAquaguardPull3D(pouch, {
        sliderMat, cordMat, tpuMat, x0,
        bodyY: topY, bodyZ: 0,
        noseFlip: d > 0,
        hangAxis: 'z',
        cordOn, tpuOn,
        hangSide: d, hangLen: 15,
        tl: 14, tw: 5.2,
      });
    });

    Object.assign(three, { seamMaterial, front, back, tapeMat, sliderMat, cordMat, tpuMat, sideTabMat, boxMats: null });
  }
  function resize3D() {
    if (!three) return;
    const host = $('threeWrap'), w = host.clientWidth || 600, h = Math.round(Math.min(w * 0.75, matchMedia("(max-width:760px)").matches ? innerHeight*.34 : Infinity));
    host.style.height = h + 'px';
    three.renderer.setSize(w, h, false); three.camera.aspect = w / h; three.camera.updateProjectionMatrix();
  }
  /* 形が変わったら（商品の切り替え・マチの変更）3Dを作り直す */
  function dimKey() {
    return state.product.id + ':' + (state.canPattern || '') + ':' + JSON.stringify(state.product.box || state.product.tray || state.cooker || null)
      + (state.product.staffSack ? `:${state.stackHeight}:${state.bottomMaterial}` : state.product.fieldLeg ? `:${state.fieldLegLength}:${partColor('legColor')}` : '')
      + `:cordNone=${isPartNone3d('cord') ? 1 : 0}:tpuNone=${isPartNone3d('tpu') ? 1 : 0}`
      + `:sideTab=${sideTabVis3d().kind}:zipper=${state.product.zipperMode || 'double'}`;
  }
  function update3DTextures() {
    if (!three) return;
    if (three.shape !== state.product.shape || three.dimKey !== dimKey()) buildPouch();
    if (three.stackMats) {
      const p=state.product, side=p.sides[0], bottom=p.sides[1];
      const replaceMap=(material,key,finish)=>{
        const previous=material.map, texture=new T.CanvasTexture(finishCanvas(key,5,finish));
        texture.colorSpace=T.SRGBColorSpace; texture.anisotropy=8; material.map=texture; material.needsUpdate=true;
        if(previous) previous.dispose();
      };
      replaceMap(three.stackMats.side,side.key,side.finish||p.finish);
      replaceMap(three.stackMats.bottom,bottom.key,bottom.finish);
      three.stackMats.bottom.color.set(state.bottomMaterial==='hybrid'?0xf1eee7:0xf3eee2);
      applyPartMat(three.stackMats.cord, 'cord');
      applyPartMat(three.stackMats.tip, 'tpu', { roughness: 0.48 });
      three.stackMats.seam.color.set(partColor('thread'));
      three.stackMats.channel.color.set(partColor('thread'));
      dimFabricMats([three.stackMats.side, three.stackMats.bottom]);
      return;
    }
    if (three.fieldLegMat) { applyPartMat(three.fieldLegMat, 'legColor', { roughness: 0.56, metalness: 0.03 }); return; }
    if (three.drawstringMats) {
      const m = three.drawstringMats, key = state.product.sides[0].key;
      [m.front, m.back].forEach((mat, i) => { const old = mat.map; mat.map = new T.CanvasTexture(drawstringPanelCanvas(key, i)); mat.map.colorSpace = T.SRGBColorSpace; mat.map.anisotropy = 8; mat.needsUpdate = true; if (old) old.dispose(); });
      [m.cuffFront, m.cuffBack].forEach((mat, i) => { const old = mat.map; mat.map = new T.CanvasTexture(drawstringCuffCanvas(key, i)); mat.map.colorSpace = T.SRGBColorSpace; mat.map.anisotropy = 8; mat.needsUpdate = true; if (old) old.dispose(); });
      applyPartMat(m.cordMat, 'cord'); applyPartMat(m.tpuMat, 'tpu', { roughness: 0.48 }); m.threadMat.color.set(partColor('thread'));
      dimFabricMats([m.front, m.back, m.cuffFront, m.cuffBack]);
      return;
    }
    if (three.canMats) {
      const p = state.product, f = p.sides[0].finish, b = p.sides[1], bf = b.finish;
      three.canMats.side.map.image = finishCanvas(p.sides[0].key, 5, f); three.canMats.side.map.needsUpdate = true;
      three.canMats.bottom.map.image = finishCanvas(b.key, 5, bf); three.canMats.bottom.map.needsUpdate = true;
      applyPartMat(three.cordMat, 'cord');
      if (three.tpuMat) applyPartMat(three.tpuMat, 'tpu', { roughness: 0.48 });
      dimFabricMats([three.canMats.side, three.canMats.bottom]);
      return;
    }
    if (three.trayMat) {
      three.trayMat.map.image = sheetCanvas(5); three.trayMat.map.needsUpdate = true;
      three.snapMat.color.set(snapColor());
      dimFabricMats([three.trayMat]);
      return;
    }
    if (three.boxMats) {
      const F=boxFaces(5,{noZip:!!state.product.asym});
      three.boxKeys.forEach((k, i) => { const m = three.boxMats[i]; m.map.image = F[k]; m.map.needsUpdate = true; });
      const c = state.product.parts.find((x) => x.key === 'slider').colors[state.colors.slider || 0];
      applyPartMat(three.sliderMat, 'slider', { metalness: c && c.paint ? 0.15 : 1, roughness: c && c.paint ? 0.45 : 0.28 });
      applyPartMat(three.cordMat, 'cord');
      if (three.tpuMat) applyPartMat(three.tpuMat, 'tpu', { roughness: 0.48 });
      applyPartMat(three.tapeMat, 'tape', { roughness: 0.72 });
      if (three.sideTabMat) {
        const vis = sideTabVis3d();
        applyPartMat(three.sideTabMat, 'sideTab', { roughness: vis.kind === 'tpu' ? 0.42 : 0.8 });
        three.sideTabMat.transparent = vis.kind === 'tpu';
        three.sideTabMat.opacity = vis.kind === 'tpu' ? 0.9 : 1;
      }
      dimFabricMats(three.boxMats);
      return;
    }
    three.seamMaterial?.color.set(partColor('thread'));
    const set = (side, key) => { side.tex.image = finishCanvas(key, 5); side.tex.needsUpdate = true; };
    set(three.front, state.product.sides[0].key);
    set(three.back, state.product.sides[1] ? state.product.sides[1].key : state.product.sides[0].key);
    applyPartMat(three.tapeMat, 'tape', { roughness: 0.72 });
    { const pt = state.product.parts.find((x) => x.key === 'slider');
      const c = pt && pt.colors[state.colors.slider || 0];
      applyPartMat(three.sliderMat, 'slider', { metalness: c && c.paint ? 0.15 : 1, roughness: c && c.paint ? 0.45 : 0.28 }); }
    applyPartMat(three.cordMat, 'cord');
    if (three.tpuMat) applyPartMat(three.tpuMat, 'tpu', { roughness: 0.48 });
    if (three.sideTabMat) {
      const vis = sideTabVis3d();
      applyPartMat(three.sideTabMat, 'sideTab', { roughness: vis.kind === 'tpu' ? 0.42 : 0.8 });
      three.sideTabMat.transparent = vis.kind === 'tpu';
      three.sideTabMat.opacity = vis.kind === 'tpu' ? 0.9 : 1;
    }
    dimFabricMats([three.front?.mat, three.back?.mat].filter(Boolean));
    if (nightMode) syncNightNote();
  }
  function loop() {
    raf = requestAnimationFrame(loop);
    if (ridgeOnly || document.hidden) return;
    const now = performance.now(), dt = Math.min(0.05, (now - three.last) / 1000); three.last = now;
    if (three.auto) three.yaw += dt * 0.45;
    positionCamera();
    three.renderer.render(three.scene, three.camera);
  }
  function positionCamera(){
    const { camera, yaw, pitch, dist } = three;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist + 10, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }
  // 最初に選ばれている商品にも反映（?item= で開いたときなど）
  if (state.product) window.onProductChange();
  function preferModel(){
    if(!ridgeOnly&&compactParts.matches&&mode!=='3d'&&!$('viewTabs').classList.contains('hidden')&&$('viewTabs').querySelector('[data-view="3d"]').getClientRects().length)setMode('3d');
  }
  if(compactParts.matches){
    if(stepMode==='color')preferModel();
    const startView=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){startView.disconnect();preferModel()}});
    startView.observe($('finishView'));
    $('editJump').addEventListener('click',e=>{if(e.target.closest('[data-jump="parts"]'))preferModel()},true);
  }
})();
