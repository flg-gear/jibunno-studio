(() => {
  'use strict';
  const groups = [
    ['7959428', 'ONE OFF', '一点物'],
    ['7959427', 'LAST STOCK', '旧型・廃色'],
    ['7959429', 'OUTLET', '訳あり品']
  ];
  if (!/^\/categories\/7959426(?:\/\d+)?\/?$/.test(location.pathname)) return;

  async function read(url, json = false) {
    const response = await fetch(url, {cache:'no-store', mode:'same-origin', redirect:'error',
      signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw Error('BASE HTTP ' + response.status);
    return json ? response.json() : response.text();
  }

  async function inventory(id) {
    // Use the page count and JSON endpoint supplied by the shop's own items-grid.
    const template = document.createElement('template');
    template.innerHTML = await read('/categories/' + id);
    const grid = template.content.querySelector('main[data-route="category"] [data-parts="items-grid"]');
    if (grid?.querySelector('[class*="items-grid_empty_"]')) return [];
    const list = grid?.querySelector('#itemList');
    const pages = Number(list?.dataset.lastPage);
    const endpoint = new URL(list?.dataset.endpoint || '/', location.origin);
    if (!Number.isSafeInteger(pages) || pages < 1 || endpoint.origin !== location.origin ||
        endpoint.pathname !== '/load_items/categories/' + id + '/') throw Error('BASE grid structure');
    const items = [];
    for (let page = 1; page <= pages; page++) {
      const rows = await read(new URL(page + '?response_type=json', endpoint), true);
      if (!Array.isArray(rows) || !rows.length) throw Error('BASE page unavailable');
      for (const row of rows) {
        if (!row.on_sale || row.sales_period_now_on_sale === false ||
            ['waiting_for_sale','end_of_sale'].includes(row.sales_period_status) || !(Number(row.stock)>0)) continue;
        const url = new URL(row.url, location.origin);
        if (url.origin !== location.origin || !/^\/items\/\d+\/?$/.test(url.pathname) ||
            !row.title || !Number.isFinite(Number(row.price))) throw Error('BASE item structure');
        const photo = row.images?.[0];
        items.push({url:url.href, image:photo?.['640'] || photo?.origin, title:row.title,
          description:row.description, proper_price:row.proper_price, price:Number(row.price).toLocaleString('ja-JP') + '円',
          stock:row.display_stock ? Number(row.stock) : undefined});
      }
    }
    return items;
  }

  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = 'flg-ls-' + cls;
    if (text) node.textContent = text;
    return node;
  }

  function card(item,id) {
    const a = element('a','card');
    a.href = item.url;
    const stage = element('span','photo');
    if (item.image) {
      const img = element('img');
      img.alt = '';
      img.loading = 'lazy';
      img.src = item.image;
      stage.append(img);
    } else stage.textContent = '写真準備中';
    const lines = String(item.description || '').trim().split(/\r?\n/);
    const specs = lines.filter(line => /^[・●]?\s*(サイズ|寸法|重量|重さ)[：:]/.test(line))
      .map(line => line.replace(/^[・●]\s*/, '')).join('\n');
    const lead = lines.find(line => line && !/^[【・■●]/.test(line))?.match(/^[^。]{1,75}。/)?.[0];
    const price = String(item.price).replace(/^[¥￥]([\d,]+)$/, '$1円');
    const money = element('span','money',price);
    if (item.stock != null) money.append(element('span','stock','残り' + item.stock + (item.title.includes('4個セット')?'組':'点')));
    const name=item.title.replace(/【(?:LAST STOCK|ONE OFF・現品限り|OUTLET)】$/,'').trim() || item.title;
    const yen=s=>Number(String(s).replace(/[¥￥,円]/g,''));
    const now=yen(price), desc=item.description||'';
    const key=name.replace(/^4和音でうるさい山のホイッスル ([MS])サイズ ルミナス蓄光グリーン$/,'笛$1')
      .replace(/^UNFOLD A (CANISTER(?: BIG)?|SAUCER(?: DEEP(?: BIG)?)?) ブライトレッド$/,'$1')
      .replace(/^OD缶 スタビライザー ステルスマグネティック (ワイド|スリム) 4個セット ブライトレッド$/,'$1');
    const known=id==='7959427' && key!==name && now===({'笛M':690,'笛S':590,CANISTER:890,SAUCER:890,'SAUCER DEEP':990,'CANISTER BIG':1090,'SAUCER DEEP BIG':1190,ワイド:890,スリム:790})[key];
    const was=yen((yen(item.proper_price)>now?item.proper_price:0) || desc.match(/^(?:通常価格|元価格)[：:]\s*([\d,]+)円\s*$/m)?.[1] || (known?now+200:0));
    if(id!=='7959428' && was>now && now>0){
      const reason=desc.match(/^値引き理由[：:][ \t]*(.{1,40})$/m)?.[1] || (known&&was===now+200?(key.startsWith('笛')?'旧型':'廃色'):'');
      const sale=element('span','sale');
      sale.append(element('s',null,was.toLocaleString('ja-JP')+'円'),element('b','cut',(was-now).toLocaleString('ja-JP')+'円引き'));if(reason)sale.title=reason;
      money.append(sale);
    }
    if(known)a.dataset.kind=key.startsWith('笛')?'old':'red';
    a.append(stage,element('strong','name',known?(key.startsWith('笛')?'4和音ホイッスル '+key[1]:/ワイド|スリム/.test(key)?'OD缶スタビライザー '+key+(key==='ワイド'?' 8':' 5')+'mm（4個組）':'UNFOLD A '+key+'\n'+(key.includes('CAN')?'蓋':key.includes('DEEP')?'深型の受け皿':'受け皿')):name),money,element('span','spec',specs),element('span','lead',lead));
    return a;
  }

  async function start() {
    const main = document.querySelector('main.layout-main');
    const target = main?.querySelector('[data-parts="items-grid"]');
    if (!target || document.getElementById('flg-last-stock')) return;
    const results = await Promise.all(groups.map(([id]) => inventory(id)));
    const wrap = element('div');
    wrap.id = 'flg-last-stock';
    const hero=element('div','hero'), copy=element('div','copy'), nav=element('nav','nav');
    nav.setAttribute('aria-label','現品限りの商品を探す');
    copy.append(element('p','eyebrow','最後のひとつにも、出番を。'),element('h1',null,'LAST STOCK'));
    hero.append(copy);wrap.append(hero,nav);
    const seen = new Set();
    groups.forEach(([id,label,title],index) => {
      const grid = element('div','grid');
      for (const item of results[index]) {
        if (seen.has(item.url) || (item.stock != null && Number(item.stock) <= 0)) continue;
        seen.add(item.url);
        grid.append(card(item,id));
      }
      if (!grid.childElementCount) return;
      const section = element('section');
      section.dataset.category = id;
      section.id='flg-ls-'+id;
      const jump=element('a',null,title);
      jump.href='#'+section.id;
      jump.append(element('span','count',grid.childElementCount+'商品 ↓'));nav.append(jump);
      const head=element('div','chapter'),words=element('div');
      const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
      icon.setAttribute('viewBox','0 0 60 60');icon.setAttribute('aria-hidden','true');
      const path=document.createElementNS(icon.namespaceURI,'path');
      path.setAttribute('d',[
       'M6 19h44v30H6z M6 25h44 M15 25v8h4v-8 M34 18Q42 17 43 6Q44 17 54 18Q44 19 43 30Q42 19 34 18Z M10 45h3m4 0h3m4 0h3m4 0h3m4 0h3m4 0h2',
       'M7 16h46v9H7z M10 25v25h40V25 M23 31h14v6H23z M12 16l8-8h20l8 8 M15 45h30',
       'M6 28L28 6H51v23L29 51Z M39 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M18 27l15 15 M23 23l14 14'
      ][index]);icon.append(path);
      words.append(element('p','label',label),element('h2',null,['ひとつだけの道具。','最後の型と色。','訳ありの道具。'][index]));
      head.append(icon,words);section.append(head);
      const info=[];
      if(grid.querySelector('[data-kind=old]'))info.push('4和音ホイッスルは、HIBIKIの誕生を機に製作を終えました。');
      if(grid.querySelector('[data-kind=red]'))info.push('ブライトレッドは材料を使い切ったため、今ある分で終了です。');
      if(info.length)section.append(element('p','why',info.join('\n')));
      section.append(grid);
      wrap.append(section);
    });
    const note = element('p','note',seen.size ?
      '製作を終えた型や色。\n試作の過程で生まれた一点物。\n工房に残る、まだまだ使える道具たちです。\nすべて税込・送料込みです。' : '現在、販売中の現品はありません。');
    copy.append(note);
    if(!nav.children.length)nav.remove();
    const art=element('div','art');
    art.setAttribute('aria-hidden','true');
    art.innerHTML=`<svg viewBox="0 0 390 196" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#2C696E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <defs><filter id="ls-paper"><feTurbulence baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs>
    <g transform="rotate(-8 195 98)"><g class="ls-swing">
    <path fill="#FCFBF7" stroke="#1B302B" stroke-width="3" d="M29 30H261L313 78V125L261 172H29Z"/>
    <path filter="url(#ls-paper)" opacity=".23" d="M29 30H261L313 78V125L261 172H29Z"/>
    <path stroke-dasharray="4 6" d="M39 40H257L303 82V120L257 162H39Z"/>
    <path d="M245 44V158" stroke-dasharray="2 5"/>
    <circle cx="277" cy="101" r="12"/><circle cx="277" cy="101" r="6" fill="#f4f0e8"/>
    
    <circle cx="197" cy="76" r="14" fill="#A73B14" stroke="none"/>
    <path d="M53 111L80 88L89 91L101 78L120 95M163 99L178 89L199 106L213 94L232 110"/>
    <path stroke="#1B302B" stroke-width="3" d="M53 135L87 114L98 115L119 94L132 86L150 60L167 82L173 83L188 104L204 110L232 136"/>
    <path d="M117 96L135 91L140 97L150 74L156 88L163 84L180 109M85 133L115 111L125 110L137 98M100 136L129 119L140 105M119 136L142 118L147 100M137 136L151 115L154 101M155 135L161 112L158 98M179 133L167 115L165 102M191 128L178 119M53 143Q98 130 145 139T232 135M54 150Q99 138 144 147T232 143M54 65H85M67 72H99M105 72H112"/>
    </g><path d="M279 100C329 76 357 47 373 69S322 113 282 102M280 104C328 111 375 103 378 80Q379 69 369 65"/></g></svg>`;
    hero.append(art);
    target.replaceWith(wrap);
  }
  const run = () => start().catch(error => console.warn('LAST STOCK', error));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',run,{once:true});
  else run();
})();
