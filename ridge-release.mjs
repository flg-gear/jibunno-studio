// Offline preparation only. No network calls, receipt issuance or purchase.
import {validColor} from './ridge-colors.mjs';
// RGB24 is a digital height field. No GPX, customer filename, or location metadata.
import {meshGrid} from './ridge-export.mjs';
const N=241, COUNT=118080, SCALE=100000;
export async function ridgeProof({stl,meta}){
  if(meta?.material!=='PLA+'||meta.baseThickness!==2||!validColor(meta.color)||meta?.model!=='RIDGE-96-C'||typeof meta.routeIncluded!=='boolean'||meta.routeReliefMax!==(meta.routeIncluded?1.1:0)||
    meta.width!==96||meta.depth!==96||meta.reliefFactor!==2||meta.unit!=='mm'||meta.triangles!==COUNT||
    stl.size!==84+50*COUNT)throw Error('RIDGE 96・起伏Cの入稿情報を確認してください。');
  const engraving=meta.ridgeEngraving===undefined?undefined:ridgeOptions_({...meta.ridgeEngraving});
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

  const png=canvas.toDataURL('image/png');
  if(!png.startsWith('data:image/png;base64,')||png.length<40)reject();
  return {png,engraving,height:max/SCALE,color:meta.color,routeIncluded:meta.routeIncluded};
}
export async function ridgePayload(input,receipt){
  if(typeof receipt!=='string'||!/^JB-\d{4}-[A-Z2-9]{4}$/.test(receipt))throw Error('受付番号を確認してください。');
  const {png,engraving,height,color,routeIncluded}=await ridgeProof(input);
  return {...(engraving?{ridgeEngraving:engraving}:{}),receipt,productId:'169956002',productName:'TRAIL GRAPH RIDGE 96 C',color,routeIncluded,
    memo:'PLA+、高さPNGは加工せず原本を復元用に使用。',
    checks:['RIDGE-v1 RGB24 241×241 0.00001mm','96×96×'+height+' mm',routeIncluded?'軌跡あり':'軌跡なし'],
    files:[{name:receipt+(engraving?'_RIDGE96C_engraved_v1.png':'_RIDGE96C_v1.png'),data:png}]};
}
// No coordinates or original file names. Validate the printable text and the approved bitmap together.
function ridgeOptions_(v) {
  function invalid(){throw Error('底面刻印の内容を確認してください');}
  if(!v || typeof v!=='object' || Array.isArray(v) || !Object.keys(v).length) invalid();
  const rules={text:/^[ぁ-ゖァ-ヺー々〆〇一-鿿a-zA-Z0-9Ａ-Ｚａ-ｚ０-９ 　・.!?&+_()／！？＆＋（）\/-]{1,6}$/u,mask:/^[01]{2880}$/,date:/^\d{4}-\d{2}-\d{2}$/,km:/^(0|[1-9]\d{0,3})\.\d$/,high:/^-?(0|[1-9]\d{0,3})$/};
  for(const k of Object.keys(v)){
    if(!Object.prototype.hasOwnProperty.call(rules,k)||typeof v[k]!=='string'||!rules[k].test(v[k]))invalid();
  }
  if(('text' in v)!==('mask' in v))invalid();
  if(v.text){
    if(v.text.trim()!==v.text||v.text.normalize('NFC')!==v.text||!v.mask.includes('1'))invalid();
    const b=v.mask;
    for(let i=0;i<2880;i++){
      if((i<120||i>=2760||i%120===0||i%120===119)&&b[i]==='1')invalid();
      if(i<2760&&i%120!==119&&b[i]===b[i+121]&&b[i+1]===b[i+120]&&b[i]!==b[i+1])invalid();
    }
  }
  if(v.date){
    const d=new Date(v.date+'T00:00:00Z');
    if(!isFinite(d.getTime())||d.toISOString().slice(0,10)!==v.date)invalid();
  }
  return v;
}
// Only a successful acknowledgement for this specific job can enable the order link.
export function ridgeOrderTarget(payload,result){
 const sent=payload?.ridgeEngraving,back=result?.ridgeEngraving;
 if(payload?.productId!=='169956002'||!/^JB-\d{4}-[A-Z2-9]{4}$/.test(payload.receipt)||
    !validColor(payload.color)||result?.ok!==true||result.receipt!==payload.receipt||
    (sent===undefined ? back!=null : (!back||Object.keys(sent).length!==Object.keys(back).length||
      Object.entries(sent).some(([key,value])=>back[key]!==value))))
   throw Error('受付番号または底面刻印が一致しません。購入手続きに進まず、店舗へお問い合わせください。');
 return {receipt:payload.receipt,color:payload.color,url:'https://shop.flg-gear.jp/items/169956002'};
}
