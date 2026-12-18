// Vertices use the local model frame only, never geographical coordinates.
export function meshGrid(n){
 if(!Number.isInteger(n)||n<2||n>512)throw Error('Invalid grid');
 const pts=[],indices=[],edge=[];
 for(let a=0;a<n*n;a++){
  const i=a%n,j=Math.floor(a/n);
  pts.push(i*96/(n-1)-48,48-j*96/(n-1),0);
  if(i<n-1&&j<n-1)indices.push(a,a+n,a+1,a+1,a+n,a+n+1);
 }
 for(let i=0;i<n-1;i++)edge.push(i);
 for(let i=0;i<n-1;i++)edge.push(n-1+i*n);
 for(let i=0;i<n-1;i++)edge.push(n*n-1-i);
 for(let i=0;i<n-1;i++)edge.push(n*(n-1-i));
 const k=n*n,center=k+edge.length;
 edge.forEach((a,i)=>{
  const j=(i+1)%edge.length,b=edge[j];
  pts.push(pts[a*3],pts[a*3+1],0);
  indices.push(a,b,k+i,b,k+j,k+i,center,k+i,k+j);
 });
 pts.push(0,0,0);
 return {pts,indices};
}
export function makeExport(positions,indices,width,level,routeIncluded=true){
 const factor=[1,1.6,2,2.4][level];
 if(![96,144,192].includes(width)||!factor||indices.length%3)throw Error('Invalid model');
 const name='RIDGE-'+width+'-'+'ABCD'[level];
 const count=indices.length/3;
 const data=new ArrayBuffer(84+50*count),v=new DataView(data);
 new Uint8Array(data).set(new TextEncoder().encode(name+' mm'));
 v.setUint32(80,count,true);
 const xyz=Float32Array.from(positions,p=>p*width/96);
 let height=0,off=84;
 for(let i=2;i<xyz.length;i+=3)height=Math.max(height,xyz[i]);
 function put(x){v.setFloat32(off,x,true);off+=4}
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const ux=xyz[b]-xyz[a],uy=xyz[b+1]-xyz[a+1],uz=xyz[b+2]-xyz[a+2];
  const vx=xyz[c]-xyz[a],vy=xyz[c+1]-xyz[a+1],vz=xyz[c+2]-xyz[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,len=Math.hypot(x,y,z);
  if(!Number.isFinite(len)||len===0)throw Error('Invalid triangle');
  put(x/len);put(y/len);put(z/len);
  for(const p of [a,b,c]){put(xyz[p]);put(xyz[p+1]);put(xyz[p+2])}
  off+=2;
 }
 const info={model:name,unit:'mm',width,depth:width,height:+height.toFixed(5),reliefFactor:factor,baseThickness:2,routeIncluded,routeReliefMax:routeIncluded?1.1:0,triangles:count};
 return {name,data,info};
}

// One height field for the direct order and the interactive model.
export function ridgeGeometry({n,heights,tracks,routeIncluded=true}){
 let mask;
 if(routeIncluded){
 const map=document.createElement('canvas');map.width=map.height=n;
 const ctx=map.getContext('2d');ctx.lineWidth=3.75;ctx.lineJoin=ctx.lineCap='round';
 for(const seg of tracks){ctx.beginPath();for(const [x,y] of seg)ctx.lineTo(x+.5,y+.5);ctx.stroke()}
 mask=ctx.getImageData(0,0,n,n).data;
 }
 const lo=Math.min(...heights),range=Math.max(...heights)-lo;
 const eligibleTrack=tracks.some(seg=>seg.length>1&&seg.some(([x,y])=>x!==seg[0][0]||y!==seg[0][1]))&&(!routeIncluded||mask.some((v,i)=>i%4===3&&v>0));
 const {pts,indices}=meshGrid(n);
 function shape(vertices,width,factor){
   let max=0;
   heights.forEach((h,a)=>{
    const z=2+(range>0?14*factor*width/96*(h-lo)/range:0)+(routeIncluded?1.1*mask[a*4+3]/255:0);
    vertices[a*3+2]=z*96/width;max=Math.max(max,z);
   });
   return max;
 }
 return {pts,indices,eligibleTrack,shape};
}
