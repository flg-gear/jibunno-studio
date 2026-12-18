const lineup = [
  ['bag','フラットポーチ','flat',['A4',168876309,4900],['A3',169470016,5900]],
  ['bag','ボックスポーチ','box',['A4',168876366,4900],['A3',169572411,5900]],
  ['bag','巾着','drawstring',['A4',168980004,4900],['A3',169454507,5900]],
  ['camp','マルチトレー','tray_a4',['A4',168876400,4900],['A3',168876444,5900]],
  ['kitchen','OD缶ケース','can110',['110',168905103,4400],['250',168905136,4900]],
  ['kitchen','カップケース','ti400',['Ti400',168905184,5300],['Ti570',168905201,5400]],
  ['kitchen','クッカーケース','cooker_m',['M',169148879,5900],['L',169149502,8900]],
  ['bag','マチが選べるボックスポーチ','box_gusset',['A4',168896224,5900]],
  ['bag','自立スタッフサック','stack35',['STACK35',168965301,11900]],
  ['camp','プレートレッグ','fieldleg',['天板高指定',169376196,2900]]
];
const studio='https://flg-gear.github.io/jibunno-studio/?item=';
const catalog=document.querySelector('#catalog');
for(const [group,name,img,...sizes] of lineup){
  const card=document.createElement('article');
  card.dataset.cat=group;
  const shop='https://shop.flg-gear.jp/items/';
  const url=shop+sizes[0][1];
  card.innerHTML='<a class="product" href="'+url+'"><figure><img src="assets/'+img+'.jpg" alt="" loading="lazy"></figure><h3>'+name+' <span>↗</span></h3></a>';
  for(const [size,id,yen] of sizes){
    const link=document.createElement('a');
    link.className='size';
    link.href=studio+(id===169376196?'FIELDLEG_CUSTOM':id)+'#studio';
    link.setAttribute('aria-label',name+' '+size+' ¥'+yen.toLocaleString('ja-JP')+' をスタジオで作る');
    link.innerHTML='<strong>'+size+'</strong><span>¥'+yen.toLocaleString('ja-JP')+'</span>→';
    const row=document.createElement('div'),detail=document.createElement('a');
    row.className='variant';
    detail.className='detail';detail.href=shop+id;
    detail.textContent='詳細';detail.setAttribute('aria-label',name+' '+size+' の商品詳細');
    row.append(link,detail);card.append(row);
  }
  catalog.append(card);
}
const filters=document.querySelectorAll('[data-group]');
for(const button of filters)button.onclick=()=>{
  for(const other of filters)other.setAttribute('aria-pressed',String(button===other));
  for(const card of catalog.children)card.hidden=button.dataset.group!=='all'&&button.dataset.group!==card.dataset.cat;
};
const movie=document.querySelector('#demo'),motion=document.querySelector('#motion');
let frame;
function pause(){
  if(frame){frame.remove();frame=null;movie.hidden=false;motion.textContent='Ⅱ　動きを止める';return}
  if(!movie.naturalWidth)return;
  frame=document.createElement('canvas');
  frame.width=movie.naturalWidth;frame.height=movie.naturalHeight;
  frame.setAttribute('role','img');frame.setAttribute('aria-label',movie.alt);
  frame.getContext('2d').drawImage(movie,0,0);movie.before(frame);
  movie.hidden=true;motion.textContent='▷　再生する';
}
motion.onclick=pause;
if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(movie.complete)pause();else movie.addEventListener('load',pause,{once:true});
}
