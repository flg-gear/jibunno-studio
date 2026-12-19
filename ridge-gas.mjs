import {validColor} from './ridge-colors.mjs?v=96route1';
// RGB24 is a digital height field. No GPX, customer filename, or location metadata.
import {meshGrid} from './ridge-export.mjs?v=96route1';
const N=241, COUNT=118080, SCALE=100000;
export async function ridgePayload({stl,meta},receipt){
  if(!validColor(meta?.color)||!/^JB-\d{4}-[A-Z2-9]{4}$/.test(receipt)||meta?.model!=='RIDGE-96-C'||typeof meta.routeIncluded!=='boolean'||meta.routeReliefMax!==(meta.routeIncluded?1.1:0)||
    meta.width!==96||meta.depth!==96||meta.reliefFactor!==2||meta.unit!=='mm'||meta.triangles!==COUNT||
    stl.size!==84+50*COUNT)throw Error('RIDGE 96・起伏Cの入稿情報を確認してください。');
  const bytes=new DataView(await stl.arrayBuffer());
  const {pts,indices}=meshGrid(N),heights=new Uint32Array(N*N);
  const reject=()=>{throw Error('製作データの形状が不正です。もう一度作成してください。')};
  if(bytes.getUint32(80,true)!==COUNT)reject();
  let max=0;
  for(let j=0;j<indices.length;j++){
    const a=indices[j],off=96+50*Math.floor(j/3)+12*(j%3);
    if(bytes.getFloat32(off,true)!==Math.fround(pts[a*3])||bytes.getFloat32(off+4,true)!==Math.fround(pts[a*3+1]))reject();
    const z=Math.round(bytes.getFloat32(off+8,true)*SCALE);
    if(a>=heights.length){if(z!==0)reject();continue}
    if(!Number.isFinite(z)||z<200000||z>(meta.routeIncluded?3110000:3000000)||(heights[a]&&heights[a]!==z))reject();
    heights[a]=z; max=Math.max(max,z);
  }
  if(!Number.isFinite(meta.height)||Math.abs(meta.height-max/SCALE)>.00002||max<=200000)reject();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=N;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(N,N);
  heights.forEach((z,i)=>img.data.set([z>>>16,(z>>>8)&255,z&255,255],i*4));
  ctx.putImageData(img,0,0);
  const engraving=meta.ridgeEngraving;
  return {...(engraving?{ridgeEngraving:engraving}:{}),receipt,productId:'169956002',productName:'TRAIL GRAPH RIDGE 96 C',color:meta.color,routeIncluded:meta.routeIncluded,
    memo:'PLA+、高さPNGは加工せず原本を復元用に使用。',
    checks:['RIDGE-v1 RGB24 241×241 0.00001mm','96×96×'+max/SCALE+' mm',meta.routeIncluded?'軌跡あり':'軌跡なし'],
    files:[{name:receipt+(engraving?'_RIDGE96C_engraved_v1.png':'_RIDGE96C_v1.png'),data:canvas.toDataURL('image/png')}]};
}
export async function sendProduction(input,receipt,endpoint){
  const payload=await ridgePayload(input,receipt);
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint))throw Error('送信先が未設定です。');
  const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
  if(!res.ok)throw Error('入稿結果を確認できませんでした。');
  const json=await res.json();
  if(json.ok!==true||json.receipt!==receipt)throw Error(json.error||'受付番号が一致しません。');
  const requested=payload.ridgeEngraving,received=json.ridgeEngraving;
  if(requested&&(!received||Object.keys(requested).length!==Object.keys(received).length||
    Object.entries(requested).some(([key,value])=>received[key]!==value)))
    throw Error('底面刻印の受付内容が一致しません。購入手続きに進まず、店舗へお問い合わせください。');
  return {id:receipt};
}
