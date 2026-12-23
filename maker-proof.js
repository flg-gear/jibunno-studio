// 製作者（本人）宛メールだけに付ける確認画像。完成イラスト＋実際に書き出した底面・側面を1枚にまとめる。
// お客様宛メールの画像（payload.preview）は変えない。側面と底面が別パーツの商品だけが対象。
(() => {
  'use strict';
  // 底面の取り付け向き。外側から見た底面の画面上端を「側面の正面中央」に固定し、柄を時計回りに回す角度で表す。
  // 2026-12-23 本人確定：A＝柄の上が正面中央（パラコード出口の反対側）、柄の下が背面中央（出口側）。
  const BOTTOM_TURN = 'A';
  const TURNS = { A: 0, B: 90, C: 180, D: 270 };
  const target = (p) => !!p && !!p.sheets && p.sides?.length === 2 && p.sides[0].key === 'side' && p.sides[1].key === 'bottom';
  const loadImage = (src) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(Error('画像を読めませんでした')); im.src = src;
  });
  // 向きの説明。型紙・入稿シートで確かめられない事は「未確認」と書き、決めつけない。
  function notes(p, blank, turn) {
    const n = [(p.canPatterns ? (state.canPattern === 'flat' ? '型紙：旧型（側面の上下が直線の台形）。' : '型紙：弓状（側面の上下が弧）。柄は弧に沿って補正済みです。') : '') + '表裏：底面・側面とも外側から見た向き。入稿データは左右反転していません。'];
    n.push('正面と背面：パラコードの出口側が背面、その反対側が正面です。出口は背面の側面の縫い合わせ部分にあり、底に穴はありません。');
    if (blank) n.push('底面：無地（画像・ロゴ・文字なし）');
    n.push(turn === null
      ? '底面の向き：未選択（本人の選択待ち）。底面は入稿データのままの向きで表示しています。側面との合わせ位置ではありません。'
      : `底面の向き：${turn}${turn === 'A' ? '。柄の上を正面の中央（パラコード出口の反対側）、柄の下を背面の中央（出口側）に合わせます' : `（上＝正面、下＝背面、柄を時計回りに${TURNS[turn]}度）`}。`);
    if (turn !== null) n.push('縫い付け：底面の青▲を側面の青▲に、底面の赤■を側面の赤■（左右の端の縫い合わせ）に合わせます。');
    n.push('縫い始めの位置：型紙・入稿データに記載なし（未確認）。合わせ印も入っていません。');
    return n;
  }
  // 書き出した入稿シートから、その面だけを編集画面と同じ向きで取り出す（exportSheet の placeTransform の逆）
  function cropSide(img, sh, side, k) {
    const pl = sh.place.find((x) => x.key === side.key), mm = EXPORT_DPI / 25.4;
    const rot = (pl.rot || 0) % 360, turned = rot === 90 || rot === 270;
    const cv = document.createElement('canvas'); cv.width = Math.round(side.w * k); cv.height = Math.round(side.h * k);
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
    c.setTransform(k, 0, 0, k, 0, 0);
    c.beginPath(); shapePath(c, cutShape(side)); c.clip();
    c.translate(side.w / 2, side.h / 2); c.rotate(-rot * Math.PI / 180);
    c.translate(-(pl.x + (turned ? side.h : side.w) / 2), -(pl.y + (turned ? side.w : side.h) / 2));
    c.drawImage(img, 0, 0, img.naturalWidth / mm, img.naturalHeight / mm);
    return cv;
  }
  // 時計回りに回す（0・180は同じ大きさ、90・270は縦横が入れ替わる）
  function turned(src, deg) {
    if (!deg) return src;
    const cv = document.createElement('canvas'), q = deg % 180;
    cv.width = q ? src.height : src.width; cv.height = q ? src.width : src.height;
    const c = cv.getContext('2d'); c.translate(cv.width / 2, cv.height / 2); c.rotate(deg * Math.PI / 180);
    c.drawImage(src, -src.width / 2, -src.height / 2);
    return cv;
  }
  // パラコードの出口と紐（背面の側面）。x,y は出口の位置、z は大きさ
  function drawExit(c, x, y, z, ring) {
    c.save(); c.translate(x, y); c.scale(z, z); c.lineCap = 'round'; c.setLineDash([]);
    const line = (w, color) => { c.lineWidth = w; c.strokeStyle = color; c.beginPath();
      [-1, 1].forEach((d) => { c.moveTo(d * 3, 0); c.bezierCurveTo(d * 8, 9, d * 6, 17, d * 3, 23); c.lineTo(d * 2.5, 42); }); c.moveTo(0, 58); c.lineTo(0, 66); c.stroke(); };
    line(6, '#fff'); line(2.6, '#222');
    c.fillStyle = '#222'; c.fillRect(-9, 22, 18, 9); c.fillRect(-5, 41, 10, 18); c.beginPath(); c.arc(0, 67, 3.4, 0, Math.PI * 2); c.fill();
    if (ring) { c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#b3261e'; c.stroke(); }
    c.restore();
  }
  function wrap(c, text, width) {
    const out = []; let line = '';
    for (const ch of text) { if (line && c.measureText(line + ch).width > width) { out.push(line); line = ''; } line += ch; }
    if (line) out.push(line);
    return out;
  }
  async function build(p, files, receipt, productName, turn = BOTTOM_TURN) {
    if (!target(p)) return null;
    if (turn !== null && !(turn in TURNS)) throw Error('底面の向きの設定を確認してください');
    // STACK35の底は横長なので、90度・270度では側面と縫い合わせられない
    if (p.staffSack && turn !== null && TURNS[turn] % 180) throw Error('横長の底面には90度・270度を使えません');
    const [side, bottom] = p.sides;
    const sheetOf = (key) => p.sheets.findIndex((sh) => sh.place.some((pl) => pl.key === key));
    const iS = sheetOf('side'), iB = sheetOf('bottom');
    const imgS = await loadImage(files[iS].data), imgB = iB === iS ? imgS : await loadImage(files[iB].data);
    const blank = !(state.layers.bottom?.img || state.logos.bottom?.img || textsOf('bottom').some((t) => String(t.text).trim()));
    const lines = notes(p, blank, turn), marks = turn !== null, cordOn = !isPartNone('cord'), deg = marks ? TURNS[turn] : 0;

    const W = 1600, M = 40, font = '"Hiragino Sans","Noto Sans JP",sans-serif';
    const kB = Math.min(680 / bottom.w, 600 / bottom.h), kS = Math.min((W - 2 * M) / side.w, 460 / side.h);
    const cb = turned(cropSide(imgB, p.sheets[iB], bottom, kB), deg), cs = cropSide(imgS, p.sheets[iS], side, kS);
    const pk = Math.min(760 / preview.width, 700 / preview.height), pw = preview.width * pk, ph = preview.height * pk;
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    c.font = `24px ${font}`;
    const text = lines.flatMap((l) => wrap(c, '・' + l, W - 2 * M));
    const yTop = 130, rowH = Math.max(ph, cb.height + 150), ySide = yTop + 40 + rowH + 40;
    const yText = ySide + 80 + cs.height + (marks ? 90 : 50);
    cv.width = W; cv.height = Math.round(yText + text.length * 36 + 30);
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, cv.height);
    const say = (t, x, y, size = 24, weight = 400, align = 'left', color = '#222') => {
      c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.fillStyle = color; c.fillText(t, x, y);
    };
    say('製作用の確認画像（本人用）', M, 54, 34, 700); say(receipt, W - M, 54, 30, 700, 'right');
    say(productName.slice(0, 70), M, 94, 22, 400);
    say('完成イラスト', M, yTop + 20, 24, 700); c.drawImage(preview, M + (760 - pw) / 2, yTop + 40, pw, ph);
    const bx = W - M - 700 + (700 - cb.width) / 2, by = yTop + 80, mid = bx + cb.width / 2;
    say('実際の底面（入稿データから切り出し・外側から見た向き）', W - M - 700, yTop + 20, 24, 700);
    if (marks && cordOn) drawExit(c, mid, by + cb.height - 4, 1, false);   // 底面の裏（側面）から出るので、底面より先に描く
    c.drawImage(cb, bx, by);
    const outline = (s, k, x, y, shape, color, dash, a = 0) => {
      c.save(); c.translate(x + s.w * k / 2, y + s.h * k / 2); c.rotate(a * Math.PI / 180); c.scale(k, k); c.translate(-s.w / 2, -s.h / 2); c.beginPath(); shapePath(c, shape); c.strokeStyle = color; c.lineWidth = 2 / k; c.setLineDash(dash.map((v) => v / k)); c.stroke(); c.restore();
    };
    const vis = p.staffSack ? null : shapeOf(bottom);   // STACK35は縫い代の内側の形が未確認なので裁断線だけ
    outline(bottom, kB, bx, by, cutShape(bottom), '#000', [], deg);
    if (vis) outline(bottom, kB, bx, by, vis, '#e0245e', [10, 7], deg);
    if (marks) {
      say('▲ 正面の中央', mid, by - 14, 24, 700, 'center', '#0b57d0');
      say('■ 背面の中央（パラコードの出口側）', mid, by + cb.height + (cordOn ? 100 : 28), 24, 700, 'center', '#b3261e');
    } else say('底面の向き：未選択（本人の選択待ち）', mid, by + cb.height + 32, 24, 700, 'center', '#b3261e');
    const sx = (W - cs.width) / 2, sy = ySide + 54;
    say('実際の側面（入稿データから切り出し・外側から見た向き）', M, ySide, 24, 700);
    c.drawImage(cs, sx, sy); outline(side, kS, sx, sy, cutShape(side), '#000', []);
    say('正面の中央', W / 2, sy - 8, 24, 700, 'center', '#0b57d0');
    say((marks ? '■ ' : '') + '背面・縫い合わせ', M, sy + cs.height + 30, 24, 700, 'left', '#b3261e');
    say('背面・縫い合わせ' + (marks ? ' ■' : ''), W - M, sy + cs.height + 30, 24, 700, 'right', '#b3261e');
    if (marks) {   // 合わせる縁を色でそろえる：青＝正面の中央、赤＝背面の中央
      const poly = side.cut.poly, S = side.sector, line = (pts, color) => {
        c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, col] of [[16, '#fff'], [10, color]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.restore();
      };
      // 側面の下の縁（底と縫う辺）を u（0＝左端、1＝右端）で表す
      const edge = (u) => { if (S) { const q = S.rhoB - CAN.seam, h = S.half + Math.asin(CAN.seam / q), a = -h + 2 * h * u; return [sx + (S.cx + q * Math.sin(a)) * kS, sy + (S.cy - q * Math.cos(a)) * kS]; }
        const L = poly[3], Rr = poly[2]; return [sx + (L[0] + (Rr[0] - L[0]) * u) * kS, sy + L[1] * kS]; };
      const span = (a, b) => Array.from({ length: 13 }, (_, i) => edge(a + (b - a) * i / 12));
      line(span(0.44, 0.56), '#0b57d0'); line(span(0, 0.06), '#b3261e'); line(span(0.94, 1), '#b3261e');
      const circle = bottom.cut.circle, rim = (dir) => {
        if (!circle) return [[mid - 70, dir < 0 ? by : by + cb.height], [mid + 70, dir < 0 ? by : by + cb.height]];
        const rr = circle[2] * kB, cy = by + cb.height / 2; return Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 0.75; return [mid + rr * Math.sin(a), cy + dir * rr * Math.cos(a)]; });
      };
      line(rim(-1), '#0b57d0'); line(rim(1), '#b3261e');
      say('▲ 正面の中央（底面の青に合わせる）', W / 2, sy + cs.height + 34, 24, 700, 'center', '#0b57d0');
    }
    if (cordOn) {   // 側面の左右の端どうしを縫い合わせた所の、上の折り返し部分が出口
      const S = side.sector, fy = CAN.fold + 5;
      const at = S ? [-1, 1].map((d) => { const a = d * S.half, q = S.rhoT - 5; return [S.cx + q * Math.sin(a), S.cy - q * Math.cos(a)]; })
        : p.staffSack ? [[CAN.seam, fy], [side.w - CAN.seam, fy]] : (() => { const g = canSeams(side); return [[g.xl(fy), fy], [g.xr(fy), fy]]; })();
      at.forEach(([ex, ey]) => drawExit(c, sx + ex * kS, sy + ey * kS, 1.6, true));
      say('赤丸＝パラコードの出口（左右の端を縫い合わせた1か所）', W / 2, sy + cs.height + (marks ? 68 : 30), 22, 700, 'center', '#b3261e');
    }
    text.forEach((l, i) => say(l, M, yText + i * 36 + 20));
    return { name: receipt + '_製作用確認.jpg', data: cv.toDataURL('image/jpeg', 0.88), notes: lines };
  }
  window.MakerProof = Object.freeze({ target, build, cropSide, BOTTOM_TURN });
})();
