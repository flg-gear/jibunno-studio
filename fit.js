(()=>{
const el=document.querySelector('.fitDemo'), $=s=>el.querySelector(s), photo=$('.fitPhoto'),btn=$('.playFit');
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
svg.setAttribute('viewBox','0 0 420 368');svg.setAttribute('aria-hidden','true');
svg.innerHTML=`<defs>
<linearGradient id="steel"><stop stop-color="#616564"/><stop offset=".09" stop-color="#909593"/><stop offset=".26" stop-color="#d4d6d1"/><stop offset=".48" stop-color="#a8aaa6"/><stop offset=".73" stop-color="#7a817e"/><stop offset=".93" stop-color="#545a57"/><stop offset="1" stop-color="#858884"/></linearGradient>
<linearGradient id="lid" x2=".3" y2="1"><stop stop-color="#868b88"/><stop offset=".7" stop-color="#d3d4ce"/><stop offset="1" stop-color="#999e98"/></linearGradient>
<linearGradient id="cloth"><stop stop-color="#8d958b"/><stop offset=".2" stop-color="#e2dfd2"/><stop offset=".5" stop-color="#d1d2c5"/><stop offset=".84" stop-color="#adb4a9"/><stop offset="1" stop-color="#727e76"/></linearGradient>
<radialGradient id="shade"><stop stop-color="#323324" stop-opacity=".32"/><stop offset="1" stop-color="#323324" stop-opacity="0"/></radialGradient>
<pattern id="weave" width="6" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-23)"><path d="M0 0V8M0 0H6" stroke="#fff" stroke-opacity=".36" fill="none"/></pattern>
<path id="face" d="M108 150 A96 30 0 0 0 300 150L298 285C296 325 112 325 110 285Z"/>
<clipPath id="faceClip"><use href="#face"/></clipPath>
</defs>
<g id="scene">
<ellipse cx="204" cy="297" rx="135" ry="30" fill="url(#shade)"/>
<g id="back"><path id="collarBack" fill="url(#cloth)" stroke="#8a9487"/><ellipse id="inside" cx="204" cy="113" rx="97" ry="31" fill="#646f66" stroke="#bfc1b3" stroke-width="5"/></g>
<g id="pot"><path d="M116 151v126c0 42 176 42 176 0V151" fill="url(#steel)" stroke="#626862" stroke-width="1.5"/>
<path d="M118 271c0 41 172 41 172 0M117 164c0 40 174 40 174 0" fill="none" stroke="#414743" opacity=".55"/>
<g transform="translate(217 0) rotate(-3 0 227)">
<rect x="-17" y="197" width="34" height="63" rx="6" fill="url(#steel)" stroke="#565c59"/>
<path d="M-8 215V207Q-8 202 -15 202Q-53 203 -88 184Q-98 178 -98 191V224Q-98 234 -87 238Q-55 253 -16 253Q-8 253 -8 245V238 M8 215V206Q8 201 15 200Q45 197 65 182Q73 176 73 188V221Q73 230 65 235Q44 249 15 251Q8 251 8 243V238" id="wire" stroke-linejoin="round" fill="none" stroke="#383f3c" stroke-width="6.5"/>
<use href="#wire" transform="translate(0 2)" opacity=".18"/>
<path d="M-8 215V207Q-8 202 -15 202Q-53 203 -88 184Q-98 178 -98 191V224Q-98 234 -87 238Q-55 253 -16 253Q-8 253 -8 245V238 M8 215V206Q8 201 15 200Q45 197 65 182Q73 176 73 188V221Q73 230 65 235Q44 249 15 251Q8 251 8 243V238" fill="none" stroke="#cbd0c9" stroke-width="3" transform="translate(0 -0.7)"/>
<rect x="-12" y="210" width="24" height="34" rx="4" fill="url(#steel)" stroke="#484d48"/>
<path d="M-3 211V243M3 211V243" stroke="#5f625c" stroke-width="1.5"/>
<circle cy="203" r="2.4" fill="#494e4a"/><circle cy="253" r="2.4" fill="#494e4a"/></g>
<ellipse cx="204" cy="153" rx="90" ry="30" fill="#626964" stroke="#565e58" stroke-width="3"/>
<ellipse cx="204" cy="149" rx="90" ry="30" fill="url(#lid)" stroke="#e1e3dc" stroke-width="3"/>
<ellipse cx="204" cy="149" rx="76" ry="22" fill="none" stroke="#797e78"/>
<path d="M188 150l6-10h30l-6 10z" fill="none" stroke="#5b615c" stroke-width="5" stroke-linejoin="round"/>
<path d="M188 149l6-10h30l-6 10" fill="none" stroke="#f1f0e9" stroke-width="2"/></g>
<g id="front"><use href="#face" fill="url(#cloth)"/>
<g clip-path="url(#faceClip)">
<path d="M98 245L144 212L171 229L213 197L246 229L279 209L318 243V330H98" fill="#829087"/>
<path d="M181 222L213 197L237 222L218 213L211 218L205 210Z" fill="#eeeee6"/>
<path d="M96 226L161 254L203 240L239 260L287 230L319 247V335H96" fill="#536f69"/>
<path d="M96 268L146 249L199 274L243 253L315 269V328H96" fill="#1d4845"/>
<path d="M107 287Q201 330 305 286" fill="none" stroke="#efe8da" stroke-dasharray="3 3"/>
<use href="#face" fill="url(#weave)"/></g>
<path id="collarFront" fill="url(#cloth)"/><path id="folds" stroke="#646d61" stroke-width="2" fill="none"/><path id="foldLight" stroke="#f8f5e8" stroke-width="2" fill="none"/>
<path id="cordSeam" stroke="#767e71" stroke-width="1.3" stroke-dasharray="3 3" fill="none"/>
<path id="rim" stroke="#b9bcb0" stroke-width="7" fill="none"/>
<g id="toggle"><path d="M0 0Q33 -1 40 33T62 65M0 2Q30 1 37 34T59 67" fill="none" stroke="#16494a" stroke-width="3.5" stroke-linecap="round"/>
<rect x="9" y="-8" width="16" height="23" rx="6" transform="rotate(-46 17 4)" fill="#262e2b"/></g></g>
<g id="allow" opacity="0"><path d="M103 113H94V150H103" fill="none" stroke="#b74721" stroke-width="2"/><text x="61" y="128" text-anchor="middle" fill="#9e3d1b" font-size="14" font-weight="bold">上の余裕</text><text x="61" y="153" text-anchor="middle" fill="#9e3d1b" font-size="14" font-weight="bold">30 mm</text></g>
<g id="dim" stroke="#ba461e" stroke-width="2.2" fill="none"><path d="M115 107V89M293 107V89M115 98H293M304 150H322M304 285H322M313 150V285"/>
<g fill="#9d3719" stroke="none" font-size="17" text-anchor="middle" font-weight="700"><text x="204" y="84">直径 240 mm</text><text x="349" y="213">高さ</text><text x="349" y="235">150 mm</text></g></g>
</g>`;
el.prepend(svg);
const pot=$('#pot'),scene=$('#scene'),front=$('#front'),back=$('#back'),dim=$('#dim'),tag=$('.fitStep'),bars=[...el.querySelectorAll('.meter i')];
const labels=['直径と高さを測る','寸法に合わせてケースをつくる','クッカーを入れる','口を絞る分のゆとり','仕上がりイメージ'];
$('.meter').append(document.createElement('i'));
bars.push($('.meter').lastElementChild);
let last=-1,time=0,frame=0,prev=0,visible=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(t){
 const ease=(a,b)=>{const v=Math.min(1,Math.max(0,(t-a)/(b-a)));return v*v*(3-2*v)};
 const lift=ease(2,3.3),drop=ease(4.35,6.25),reveal=ease(2.95,4.15),zoom=1-.38*(lift-drop);
 scene.setAttribute('transform',`translate(204 302) scale(${zoom*1.19} ${zoom*.94}) translate(-204 -302)`);
 pot.setAttribute('transform',`translate(0 ${-202*(lift-drop)})`);
 dim.style.opacity=1-ease(1.8,2.15);
 for(const g of [front,back]){g.style.opacity=reveal;g.setAttribute('transform',`translate(204 300) scale(${1.22-.22*reveal} ${.6+.4*reveal}) translate(-204 -300)`)}
 const close=ease(7.65,9.15),rx=98-40*close,ry=31-13*close,y=113+26*close;
 const arc=(dy=0)=>'M'+(204-rx)+' '+(y+dy)+' a'+rx+' '+ry+' 0 0 0 '+(2*rx)+' 0';
 $('#inside').setAttribute('rx',rx);$('#inside').setAttribute('ry',ry);$('#inside').setAttribute('cy',y);
 $('#collarBack').setAttribute('d','M108 150A96 30 0 0 1 300 150L'+(204+rx)+' '+y+'a'+rx+' '+ry+' 0 0 0 '+(-2*rx)+' 0Z');
 $('#collarFront').setAttribute('d',arc()+' Q300 '+(y+2)+' 300 150 A96 30 0 0 1 108 150 Q108 '+(y+2)+' '+(204-rx)+' '+y+'Z');
 $('#rim').setAttribute('d',arc());$('#cordSeam').setAttribute('d',arc(6));
 let folds='',hi='';
 for(let j=1;j<29;j++){const a=Math.PI*j/29,x=Math.cos(a),z=Math.sin(a),line='M'+(204+rx*x)+' '+(y+ry*z)+'L'+(204+96*x)+' '+(150+29*z);if(j%2)folds+=line;else hi+=line}
 for(const [id,d] of [['#folds',folds],['#foldLight',hi]]){$(id).setAttribute('d',d);$(id).style.opacity=.09+.53*close}
 $('#toggle').setAttribute('transform','translate('+(202+rx)+' '+(y+5)+')');
 $('#allow').style.opacity=ease(6,6.45)-ease(7.35,7.65);
 photo.style.opacity=ease(9.5,10.25);
 const i=t<2?0:t<4.35?1:t<6.1?2:t<9.5?3:4;
 if(i!==last){last=i;tag.innerHTML='<b>0'+(i+1)+'</b>'+labels[i];bars.forEach((b,k)=>b.classList.toggle('lit',k<=i))}
}
function tick(now){frame=0;if(!visible||paused)return;
 if(prev)time+=Math.min(100,now-prev)/1000;prev=now;draw(time);
 if(time>=10.35){paused=true;sync()}else frame=requestAnimationFrame(tick)
}
function sync(){cancelAnimationFrame(frame);prev=0;
 const end=time>=10.35;btn.textContent=end?'↻':paused?'▶':'Ⅱ';btn.setAttribute('aria-label',end?'もう一度見る':paused?'再生':'一時停止');
 if(visible&&!paused)frame=requestAnimationFrame(tick)
}
btn.onclick=()=>{if(time>=10.35)time=0;paused=!paused;sync()};
if(paused)time=10.4;draw(time);sync();
new IntersectionObserver(entries=>{visible=entries[0].intersectionRatio>=.45;sync()},{threshold:[0,.45]}).observe(el);
})();
