// Match these labels to the order receiver and BASE variants.
export const colors=Object.freeze({'オリーブ':'#686e45','グレー':'#868886','ブラック':'#292b2c'});
export const validColor=name=>typeof name==='string'&&Object.hasOwn(colors,name);
export let currentColor=Object.keys(colors)[0];
export function colorPicker(group,onChange){
  const buttons=new Map();
  function sync(){
    for(const [name,b] of buttons){
      const active=name===currentColor;
      b.setAttribute('aria-pressed',String(active));
      b.style.border=active?'2px solid #123e38':'1px solid #aac1b9';
      b.style.color='#123e38';
      b.style.background='white';
    }
  }
  for(const [name,hex] of Object.entries(colors)){
    const b=document.createElement('button'),dot=document.createElement('span');
    b.type='button';b.style.cssText='flex:1 0 72px;min-height:44px;font-size:13px;padding:6px 2px;border-radius:9px';
    dot.style.cssText='display:inline-block;width:13px;height:13px;border-radius:50%;margin-right:4px;vertical-align:-1px;background:'+hex;
    const sample=document.createElement('img');
    sample.alt='';sample.src='assets/thumbs/ridge96.jpg';
    sample.style.filter=name==='グレー'?'grayscale(1) brightness(1.23)':name==='ブラック'?'grayscale(1) contrast(1.55) brightness(.82)':'none';
    b.append(sample,dot,name);buttons.set(name,b);group.append(b);
    b.onclick=()=>{
      if(name===currentColor)return;
      currentColor=name;
      window.dispatchEvent(new CustomEvent('ridge-reset'));
      window.dispatchEvent(new CustomEvent('ridge-color'));
      onChange?.(hex);
    };
  }
  sync();
  window.addEventListener('ridge-color',sync);
  return ()=>window.removeEventListener('ridge-color',sync);
}
