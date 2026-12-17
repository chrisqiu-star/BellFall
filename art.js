import {node,batch,rgb,rand,sin,cos,PI,TAU,clamp,mix,hypot,abs,max,min,stone,flag,cape,night,grass,leaves,shade,paint,frost,grove} from './render.js';
const R=rand(72071),range=(a,b)=>mix(a,b,R());
export const image=async path=>{const a=new Image;a.src=path;await a.decode();return a};
export const canvas=(s=512,h=s)=>{const c=document.createElement('canvas');c.width=s;c.height=h;return c};
function trace(c,points,ink,w=1,fill=false){
 c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.lineWidth=w;c.strokeStyle=ink;c.fillStyle=ink;fill?c.fill():c.stroke()
}
function sigil(c,x,y,s,ink){
 c.save();c.translate(x,y);c.scale(s,s);c.strokeStyle=c.fillStyle=ink;
 for(let a=0;a<2;a++){
  c.scale(-1,1);
  for(let k=0;k<3;k++){
   c.beginPath();c.moveTo(17+k*9,62-k*5);c.quadraticCurveTo(72+k*30,21,91+k*29,-90+k*13);c.quadraticCurveTo(124+k*21,-47,53+k*9,40);c.lineTo(17+k*9,62-k*5);c.fill();
   trace(c,[[36+k*35,-52+k*11],[46+k*35,-66+k*8],[42+k*35,-40+k*8]],ink,1,true)
  }
  trace(c,[[0,-162],[18,-48],[5,-27],[9,12],[0,161]],ink,1,true);trace(c,[[0,137],[24,85],[0,65]],ink,3)
 }
 c.beginPath();c.arc(0,-15,63,0,TAU);c.lineWidth=3;c.stroke();
 trace(c,[[-50,-16],[0,-32],[50,-16],[0,-8]],ink,1,true);c.restore()
}
function silk(c,kind){
 const blue=kind===night,moon=kind===frost,green=kind===grove;
 let g=c.createLinearGradient(0,0,0,512);
 g.addColorStop(0,moon?'#356399':green?'#247055':blue?'#474456':'#af2921');g.addColorStop(.48,moon?'#17396a':green?'#0e483d':blue?'#262739':'#891412');g.addColorStop(1,moon?'#0b1637':green?'#09252b':blue?'#0e1522':'#3c0c11');c.fillStyle=g;c.fillRect(0,0,512,512);
 let gold=moon?'#c1f1ff':green?'#eed390':blue?'#ad9264':'#e9ac57';
 c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(23,-9,466,473);c.lineWidth=1;c.strokeRect(30,-8,452,467);
 for(let i=0;i<32;i++)for(let x of [16,496])trace(c,[[x,16*i],[x+6,16*i+7],[x,16*i+14],[x-6,16*i+7]],gold,1,true);
 c.save();c.translate(256,187);c.scale(1,kind===flag?.58:.9);if(moon){
  c.fillStyle=gold;
  c.beginPath();c.arc(0,-15,97,.05*Math.PI,1.56*Math.PI);c.bezierCurveTo(-64,-59,-2,42,96,0);c.fill();
  for(let i=0;i<3;i++){
   const x=34+i*36,y=-28-(i%2)*65,r=i===0?29:11;
   trace(c,[[x,y-r*1.8],[x-r*.42,y],[x,y+r*1.8],[x+r*.42,y]],gold,1,true);
   trace(c,[[x-r,y],[x,y-.29*r],[x+r,y],[x,y+.29*r]],gold,1,true)
  }
 }else if(green){
  c.strokeStyle=gold;c.lineWidth=3;
  for(let r of [100,107]){c.beginPath();c.arc(0,-15,r,0,TAU);c.stroke()}
  for(let side of [-1,1]){
   c.scale(-1,1);
   for(let i=0;i<4;i++){
    let v=55-i*38;
    trace(c,[[0,v],[51-i*5,v-18],[78-i*7,v-59],[54-i*8,v-36],[0,v-12]],gold,1,true);
    trace(c,[[35,v-22],[29,v-50],[49,v-27]],gold,1,true)
   }
   trace(c,[[0,-165],[9,26],[50,67],[0,51]],gold,1,true)
  }
 }else sigil(c,0,0,.92,gold);
 for(let k=0;k<24;k++){let a=k*PI/12,l=k%3===0?109:87;trace(c,[[cos(a)*70,sin(a)*70-15],[cos(a)*l,sin(a)*l-15]],gold,1.6)}
 c.restore();trace(c,[[253,283],[249,362],[256,395],[263,362],[259,283]],gold,1,true);
 // Running embroidery picks up changing highlights on the folds.
 for(let k=0;k<2;k++){
  c.save();c.translate(k?463:49,0);c.lineWidth=1.5;c.strokeStyle=gold;c.globalAlpha=.76;
  for(let i=0;i<20;i++){
   c.beginPath();c.moveTo(0,22*i);c.quadraticCurveTo(-14,22*i+14,0,22*i+24);
   c.quadraticCurveTo(14,22*i+14,0,22*i);c.stroke()
  }
  c.restore()
 }
 for(let i=0;i<13;i++)trace(c,[[63+i*30,430],[78+i*30,448],[93+i*30,430]],gold,1);
 const noise=c.getImageData(0,0,512,512),pixels=noise.data;
 for(let x=0;x<512;x++){
  let end=500-(moon?Math.max(0,150-2.1*Math.abs(x-256)):0)-28*R()-Math.pow(R(),14)*60-12*sin(.08*x)-15*cos(.3*x);
  for(let y=0;y<512;y++){
   const i=(x+y*512)*4;let f=(.89+R()*.17+.052*sin(.16*x+.01*y)+.056*cos(.078*x)+.04*cos(.3*x))*(R()>.989?.56:1);
   pixels[i]*=f;pixels[i+1]*=f;pixels[i+2]*=f;
   if(y>end||y>405&&R()<.0005)pixels[i+3]=0
  }
 }c.putImageData(noise,0,0)
}
export function textures(stoneImage){
 let t=[null,stoneImage];
 for(let i=2;i<=11;i++){
  if(i===9){t[i]=null;continue}
  let co=t[i]=canvas(),c=co.getContext('2d');
  if([flag,cape,night,frost,grove].includes(i))silk(c,i);
  if(i===shade){
   const g=c.createRadialGradient(256,256,0,256,256,250);
   g.addColorStop(0,'#000f');g.addColorStop(.62,'#0006');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,512,512)
  }
  if(i===grass){
   for(let j=0;j<540;j++){
    let x=range(14,481),h=range(79,444)*(1-.68*((x-250)/250)**2),d=range(-65,30),v=range(.62,1.35);
    const g=c.createLinearGradient(0,512,0,512-h);g.addColorStop(0,'#241b1b');g.addColorStop(.58,'rgb('+124*v+','+69*v+','+23*v+')');g.addColorStop(1,'rgb('+243*v+','+167*v+','+61*v+')');
    c.beginPath();c.moveTo(x,515);c.quadraticCurveTo(x+d*.34,512-h*.75,x+d,512-h);c.quadraticCurveTo(x+d*.37+5,512-h*.75,x+range(2,9),515);c.fillStyle=g;c.fill();
    if(j%13===2)for(let k=0;k<6;k++)trace(c,[[x+d+k,512-h+k*4],[x+d+(-1)**k*9,494-h+k*4],[x+d+k+3,516-h+k*4]],'#ffda8c',1,true)
   }
  }
  if(i===leaves)for(let j=0;j<100;j++){
   let a=TAU*R(),r=Math.sqrt(R())*199,x=256+cos(a)*r,y=256+sin(a)*r*.82;
   for(let l=0;l<24;l++){
    let u=x+range(-36,36),v=y+range(-39,39),w=range(4,17),h=range(-9,15),light=range(-19,26)-.1*(v-238);
    let col='hsl('+range(20,44)+' 84% '+clamp(47+light,21,78)+'%)';
    trace(c,[[u,v],[u+w,v+h-6],[u+w*1.7,v+h],[u+4,v+h+3]],col,1,true)
   }
  }
  if(i===paint){
   c.translate(256,256);c.strokeStyle='#eabd71';
   for(let r of [85,97,113,174,177,195,203,227,232,249]){c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=r%2?1.5:3;c.stroke()}
   for(let j=0;j<32;j++){
    c.rotate(PI/16);trace(c,[[0,201],[-9,212],[0,223],[9,212]],'#c69756',1,true);
    if(j%4===0)trace(c,[[0,40],[-14,99],[0,170],[14,99]],'#d3a95e',1,true)
   }
  }
 }return t
}
export function skyPanorama(img){
 const w=img.width,h=img.height,pan=canvas(3*w,h),ctx=pan.getContext('2d');
 ctx.drawImage(img,w,0);
 function panel(x,start,end,a,b){
  ctx.save();ctx.translate(x,0);ctx.scale(Math.sign(b-a),1);
  ctx.drawImage(img,start*w,0,(end-start)*w,h,0,0,abs(b-a)*w,h);ctx.restore()
 }
 panel(w,0,.24,1,.57);panel(0,0,.24,0,.57);
 panel(2.43*w,.76,1,2.43,2);panel(2.43*w,.76,1,2.43,3);
 const g=ctx.createLinearGradient(0,0,h,0);g.addColorStop(0,'#8c6860');g.addColorStop(.35,'#9d685300');ctx.fillStyle=g;ctx.fillRect(0,0,h,h);
 ctx.translate(3*w,0);ctx.scale(-1,1);ctx.fillStyle=g;ctx.fillRect(0,0,h,h);return pan
}
export function sunDisc(cam,W,H){
 const th=H*cam.f*.59,tw=th*3*1923/818;
 return {x:W*.5+tw*((1185/1923-.5)/3-cam.yaw/TAU),y:H*(.5-.5*cam.f*Math.tan(cam.pitch))+(282/818-.474)*th,r:th*.102}
}
export function skyDraw(ctx,pan,cam,W,H,eclipse=0){
 const tw=H*cam.f*.59*pan.width/pan.height,th=H*cam.f*.59;
 const angle=Math.atan2(sin(cam.yaw),cos(cam.yaw)),x=(W-tw)*.5-angle*tw/TAU;
 const y=H*(.5-.5*cam.f*Math.tan(cam.pitch))-.474*th;
 const sky=()=>{ctx.drawImage(pan,x,y,tw,th);if(x>0)ctx.drawImage(pan,x-tw,y,tw,th);if(x+tw<W)ctx.drawImage(pan,x+tw,y,tw,th)};
 sky();if(y>0||y+th<H){ctx.save();ctx.translate(0,y>0?2*y+1:2*(y+th)-1);ctx.scale(1,-1);sky();ctx.restore()}
 if(eclipse>0){
  const {x:sx,y:sy,r}=sunDisc(cam,W,H);
  ctx.save();ctx.globalAlpha=eclipse;
  const g=ctx.createRadialGradient(sx,sy,r,sx,sy,H*.79);
  g.addColorStop(0,'#ff4a0621');g.addColorStop(.4,'#8e1b0baa');g.addColorStop(1,'#190e25cc');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.translate(sx+r*1.65*(1-eclipse),sy-r*.59*(1-eclipse));
  ctx.beginPath();ctx.arc(0,0,r*.959,0,TAU);
  ctx.fillStyle='#281320';ctx.fill();ctx.shadowColor='#fe610c';ctx.shadowBlur=22;
  ctx.lineWidth=3.3;ctx.strokeStyle='#ffdc79';ctx.stroke();ctx.restore()
 }
}
export function tone(c,l){c=rgb(c);return [c[0]*l,c[1]*(.18+.79*l),c[2]*(.42+.56*l)]}
export function lathe(n,x,y,z,profile,N=10,rot=0,metal=false,masonry=false){
 let m=batch(n,metal?9:masonry?stone:0),last;
 if(metal){
  // Explicit profile normals preserve hard seams while smoothing the curved plates.
  const steps=N>=10?N*2:N+3;
  for(let i=1;i<profile.length;i++){
   const [h,r,mat,dep=r]=profile[i],[h0,r0]=profile[i-1],slope=Math.atan2(r0-r,h-h0);
   const hard=mat===0x23202a||mat===0x463030||mat===0x741421||mat===0x393147;
   const col=rgb(mat,hard?.74:1);
   for(let j=0;j<=steps;j++){
    let a=rot+TAU*j/steps,theta=Math.atan2(sin(a)*dep,cos(a)*r);
    if(!r||!dep)theta=a;
    for(let k=i-1;k<=i;k++){
     const [Y,R,,D=R,X=0,Z=0]=profile[k];
     m.v([x+X+sin(a)*R,y+Y,z+Z+cos(a)*D],col,theta,slope)
    }
    if(j){let q=m.data.length/8-4;
     if(r0)m.faces.push(q,q+2,q+1);
     if(r)m.faces.push(q+1,q+2,q+3)
    }
   }
  }
  return
 }
 for(let i=0;i<profile.length;i++){
  const [h,r,mat,dep=r,ox=0,oz=0]=profile[i],row=[];
  for(let j=0;j<N;j++){let a=rot+TAU*j/N;row.push([x+ox+sin(a)*r,y+h,z+oz+cos(a)*dep])}
  if(i){
   let slope=Math.atan2(profile[i-1][1]-r,h-profile[i-1][0]),ny=sin(slope),ns=cos(slope);
   for(let j=0;j<N;j++){
    let k=(j+1)%N,a=rot+TAU*(j+.5)/N,nx=sin(a)*ns,nz=cos(a)*ns;
    let li=.55+.22*ny+.66*max(0,nx*.51+ny*.63-nz*.68);
    const col=tone(mat,li);
    if(masonry&&r&&profile[i-1][1]){
     const u=j/N*1.23,v=profile[i-1][0]*.28;
     m.quad(last[j],last[k],row[k],row[j],rgb(col,1.14),u,v,1.23/N,h*.28-v);continue
    }
    if(r===0)m.tri(last[j],last[k],row[j],col);
    else if(!profile[i-1][1])m.tri(last[j],row[k],row[j],col);
    else m.quad(last[j],last[k],row[k],row[j],col)
   }
  }last=row
 }
}
export function shaft(n,A,B,ra,rb,col,N=6){
 const m=batch(n),[x,y,z]=A,dx=B[0]-x,dy=B[1]-y,dz=B[2]-z,l=hypot(dx,dy,dz)||1,s=hypot(dx,dz);
 const u=s?[dz/s,0,-dx/s]:[1,0,0],v=[dy*u[2]/l,(dz*u[0]-dx*u[2])/l,-dy*u[0]/l];
 function p(a,o,r){return [o[0]+r*(cos(a)*u[0]+sin(a)*v[0]),o[1]+r*sin(a)*v[1],o[2]+r*(cos(a)*u[2]+sin(a)*v[2])]}
 for(let i=0;i<N;i++){let a=i*TAU/N,b=(i+1)*TAU/N,c=tone(col,.74+.36*cos(a+.32));
 if(rb)m.quad(p(a,A,ra),p(b,A,ra),p(b,B,rb),p(a,B,rb),c);else m.tri(p(a,A,ra),p(b,A,ra),B,c)}
}
export function box(n,x,y,z,w,h,d,col,tex=0,turn=0){
 let m=batch(n,tex),u=cos(turn),v=sin(turn),a=[],b=[];
 for(let i=0;i<4;i++){
  let dx=i===0||i===3?-w*.5:w*.5,dz=i<2?d*.5:-d*.5;
  a.push([x+dx*u+dz*v,y-h*.5,z+dz*u-dx*v]);b.push([x+dx*u+dz*v,y+h*.5,z+dz*u-dx*v])
 }
 for(let i=0;i<4;i++){
  let j=(i+1)%4,li=.55+.67*max(0,sin(turn+i*PI*.5)*.44-cos(turn+i*PI*.5)*.85),c=tone(col,li);
  m.quad(b[i],b[j],a[j],a[i],c,x*.191+y*.121,z*.33-y*.3,(i%2?d:w)*.29,h*.29,c,rgb(c,.8),rgb(c,.8))
 }
 m.quad(...b,tone(col,1.25),x*.31,z*.31,w*.3,d*.3);m.quad(...a,tone(col,.44))
}
export function annulus(n,x,y,z,r,w,col,count=72){
 let m=batch(n);for(let j=0;j<count;j++){
  let a=TAU*j/count,b=a+TAU/count,p=(a,r)=>[x+sin(a)*r,y,z+cos(a)*r];m.quad(p(a,r),p(b,r),p(b,r+w),p(a,r+w),col)
 }
}
export function cloth(n,kind,w,h,cols,rows){
 let m=batch(n,kind);
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const k=m.v([0,0,0],0xffffff,.001+.998*i/cols,.001+.998*j/rows);
  if(i*j)m.rect(k-cols-2,k-cols-1,k,k-1)
 }
 m.freeze();
 return (t,run=0,bend=0,turn=0,air=0)=>{
  let a=m.data;
  for(let j=0,o=0;j<=rows;j++)for(let i=0;i<=cols;i++,o+=8){
   let u=i/cols-.5,v=j/rows,wind=sin(5*v+u*4-t*3.4),fold=sin(23*u-v*2+t*.83),s=v*v;
   if(kind===flag){
    a[o]=w*u-h*s*(.16+wind*.075);a[o+1]=-v*h+h*.055*s*(cos(u*4)+.5*wind);
    a[o+2]=h*(.024*fold*v+v*.12+wind*s*.09)
   }else{
    a[o]=w*u*(.62+.48*v)-s*(.2+.087*wind+.28*turn)+v*.043*fold;
    a[o+1]=-v*h+s*(.06+.07*wind+run*.23+bend*.52+air*.26+.07*turn*wind)+.06*fold*v;
    a[o+2]=.06+v*.24-.37*u*u+v*.055*fold+s*(.1*wind+run*.48+bend*.12+air*.35+.25*abs(turn))
   }
   let l=.85+.245*cos(23*u-v*2+t*.83)+.1*wind-.24*u+.22*(.6-v)+.081*sin(42*u+4*v+.7*t)+.2*Math.pow(abs(2*u),8);
   a[o+3]=255*l;a[o+4]=247*l;a[o+5]=235*l
  }m.dirty=true
 }
}
