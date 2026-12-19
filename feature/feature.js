const catalog=document.querySelector('#catalog');
const lineup=StudioCatalog.create();
document.querySelector('[data-group="all"] b').textContent=lineup.length;
for(const p of lineup){
  const {group}=StudioCatalog.describe(p);
  const card=document.createElement('article');card.dataset.cat=group;
  const product=document.createElement('a'),image=document.createElement('img'),figure=document.createElement('figure'),title=document.createElement('h3');
  product.className='product';product.href=p.url;image.src='../'+p.thumb;image.alt='';image.loading='lazy';
  title.textContent=p.name+' ↗';figure.append(image);product.append(figure,title);card.append(product);
  const link=document.createElement('a'),row=document.createElement('div'),detail=document.createElement('a');
  link.className='size';link.href='../?item='+encodeURIComponent(p.id)+'#studio';
  const price='¥'+p.price.toLocaleString('ja-JP');
  link.setAttribute('aria-label',p.name+' '+price+' をスタジオで作る');
  link.innerHTML='<strong>作る</strong><span>'+price+'</span>→';
  row.className='variant';detail.className='detail';detail.href=p.url;
  detail.textContent='詳細';detail.setAttribute('aria-label',p.name+' の商品詳細');
  row.append(link,detail);card.append(row);catalog.append(card);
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
