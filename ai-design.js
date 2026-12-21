(()=>{
const root=document.getElementById('ai-design'),find=s=>root.querySelector(s);
const select=find('#aiPrompt'),words=find('#aiWords'),status=find('#aiNotice');
const prompts=[words.value,'朝霧の中に針葉樹の森が幾重にも重なる様子を、横長の水彩画で描いてください。手前は深い緑、奥は淡い青緑に。上下左右に余白をつけず、文字やロゴ、商品は入れないでください。','愛犬と歩いた山道を、横長の柔らかな色鉛筆画にしてください。中央に笑顔の柴犬、その後ろには白樺の木立と遠くの山。耳や顔が端にかからないようにして、文字やロゴ、商品は入れないでください。'];
words.oninput=()=>{prompts[select.selectedIndex]=words.value;status.textContent=''};
select.onchange=()=>{words.value=prompts[select.selectedIndex];words.scrollTop=0;status.textContent=''};
find('#aiCopy').onclick=async()=>{
 if(!words.value.trim()){status.textContent='コピーする文章を入力してください。';words.focus();return}
 try{await navigator.clipboard.writeText(words.value)}
 catch{
  words.focus({preventScroll:true});words.select();words.setSelectionRange(0,words.value.length);
  let ok=false;try{ok=document.execCommand('copy')}catch{}
  if(!ok){status.textContent='文章を選択しました。選択した部分を長押しして「コピー」を選んでください。';return}
 }
 status.textContent='次は、画像生成AIを開いてコピーした文例を貼り付けてください。';
};
const steps=[...root.querySelectorAll('.aiSteps button')],play=steps.pop(),motion=matchMedia('(prefers-reduced-motion: reduce)');
const captions=['画像生成AIに、好きな景色と色を伝えます。','気に入った柄ができたら、画像を保存します。','スタジオで商品を選び、柄の大きさや位置を合わせます。','FLGが生地にプリントし、裁断して縫い上げます。','思い描いた山の景色が、毎日使えるポーチになって届きます。'];
const ridges=[...find('#aiRidges').children],crop=find('#aiCrop'),stitch=find('#aiStitch'),len=stitch.getTotalLength();
let t=motion.matches?12:0,paused=motion.matches,visible=false,frame=0,prev=0,index=-1;
function paint(){
 const i=Math.min(4,Math.floor(t/2.4));
 if(i!==index){index=i;find('.aiCaption').textContent=captions[i];steps.forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})}
 const ease=(s,d)=>{const a=Math.min(1,Math.max(0,(t-s)/d));return a*a*(3-2*a)};
 find('.brief').style.opacity=1-ease(1.8,.6);
 ridges.forEach((p,j)=>p.setAttribute('transform','translate(0 '+(220*(1-ease(2+j*.18,.8)))+')'));
 const cut=ease(4.8,.85);
 for(const [k,v] of Object.entries({x:28*cut,y:32*cut,width:400-56*cut,height:250-32*cut-32*cut}))crop.setAttribute(k,v);
 find('#aiGuides').style.opacity=cut-ease(6.9,.4);
 find('#aiSew').style.opacity=ease(7.15,.35);
 const fraction=ease(7.35,2),pt=stitch.getPointAtLength(len*fraction);
 find('#aiTrail').setAttribute('stroke-dasharray',(len*fraction)+' '+(len+1));
 find('#aiNeedle').setAttribute('transform','translate('+pt.x+' '+pt.y+')');
 find('#aiNeedle').style.opacity=1-ease(9.2,.25);
 find('.aiFrame img').style.opacity=ease(9.55,.7);
}
function tick(now){
 if(prev)t+=Math.min(100,now-prev)/1000;prev=now;paint();
 if(t>=12){paused=true;sync()}else frame=requestAnimationFrame(tick)
}
function sync(){
 cancelAnimationFrame(frame);prev=0;
 play.textContent=t>=12?'↻':paused?'▶':'Ⅱ';
 play.setAttribute('aria-label',t>=12?'もう一度見る':paused?'再生':'一時停止');
 if(!paused&&visible)frame=requestAnimationFrame(tick)
}
steps.forEach((b,i)=>b.onclick=()=>{paused=true;t=2.4*i+1.95;paint();sync()});
play.onclick=()=>{if(t>=12)t=0;paused=!paused;sync()};
motion.addEventListener('change',()=>{if(motion.matches){paused=true;t=12;paint();sync()}});
paint();sync();
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.35}).observe(find('.aiFrame'));
})();
;(()=>{
 const box=document.querySelector('#aiFlow'),play=box.querySelector('header button'),tabs=[...box.querySelectorAll(':scope > div button')],scenes=box.querySelectorAll('[data-scene]'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const lines=['好きな文例を選び、「文例をコピー」を押します。','別のアプリやサイトで画像生成AIを開き、文例を貼り付けて画像を作ります。','気に入った画像をスマホやパソコンに保存します。','スタジオで商品を選び、「画像を選ぶ」から保存した画像を読み込みます。'];
 let i=0,run=!reduce.matches,visible=false,timer;
 function show(){
 clearTimeout(timer);
 box.classList.toggle('still',!run||reduce.matches);
 scenes.forEach((s,n)=>{s.classList.toggle('on',n===i);if(n===i)tabs[n].setAttribute('aria-current','step');else tabs[n].removeAttribute('aria-current')});
 box.querySelector('p').textContent=lines[i];
 play.textContent=run?'Ⅱ':i===3?'↻':'▶';play.setAttribute('aria-label',run?'一時停止':i===3?'もう一度見る':'再生');
 if(run&&visible)timer=setTimeout(()=>{if(i===3)run=false;else i++;show()},3500)
 }
 tabs.forEach((b,n)=>b.onclick=()=>{run=false;i=n;show()});
 play.onclick=()=>{if(!run&&i===3)i=0;run=!run;show()};
 reduce.addEventListener('change',()=>{run=false;show()});
 new IntersectionObserver(([e])=>{visible=e.intersectionRatio>=.5;show()},{threshold:.5}).observe(box);
 show()
})();
