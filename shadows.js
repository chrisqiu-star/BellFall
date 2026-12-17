import {batch,node,min,max,abs,floor,ceil,sqrt,sin,cos,grass,leaves,shade,paint} from './render.js';

// Project articulated silhouettes into a small single-use shadow texture per actor.
// Project in the sun's coordinate frame so all limbs can share a soft, non-additive mask.
export function silhouette(parent,size,segments,ground,width){
 const n=node(parent),m=batch(n,shade),N=128,M=16,alpha=new Uint8Array(N*N);
 const rgba=new Uint8Array(N*N*4);
 m.mask={size:N,rgba,data:new Uint32Array(rgba.buffer)};
 const points=new Map();
 for(const [a,b] of segments)for(const joint of [a,b])points.set(joint,[0,0]);
 for(let j=0;j<=M;j++){
  for(let i=0;i<2;i++){
   const k=m.v([0,0,0],0xffffff);
   if(j*i)m.rect(k-3,k-2,k,k-1)
  }
 }
 m.freeze();
 return (p,live)=>{
  n.visible=live;if(!live)return;
  const x=p.x,z=p.z,y=ground(z),v=m.data;
  for(let j=0;j<=M;j++){
   const dz=(j/M*7.7-1.18)*size,bounds=max(0,width(z+dz)-.025),offset=-.352*dz;
   for(let i=0;i<2;i++){
    const k=(j*2+i)*8,dx=min(bounds-x,max(-bounds-x,offset+(i-.5)*4.6*size));
    v[k]=dx;v[k+1]=ground(z+dz)-y+.038;v[k+2]=dz;
    v[k+6]=min(.9999,max(.0001,(dx-offset)/(4.6*size)+.5));v[k+7]=j/M*.9999
   }
  }
  m.dirty=true;alpha.fill(0);
  for(const [joint,coord] of points){
   const a=joint.matrixWorld.elements;
   coord[0]=N*(.5+(a[12]-x+.352*(a[14]-z))/(4.6*size));
   coord[1]=N*((a[14]-z+2.44*(a[13]-y))/size+1.18)/7.7
  }
  for(const [a,b,r] of segments){
   if(!a.visible||!b.visible)continue;
   const [sx,sy]=points.get(a),[tx,ty]=points.get(b),dx=tx-sx,dy=(ty-sy)*.72;
   const w=r*N/4.6*min(a.scale.x,b.scale.x),inv=1/max(.001,dx*dx+dy*dy);
   const l=max(1,floor(min(sx,tx)-w-2)),u=min(N-2,ceil(max(sx,tx)+w+2));
   const top=max(1,floor(min(sy,ty)-1.45*w-3)),bottom=min(N-2,ceil(max(sy,ty)+1.45*w+3));
   for(let j=top;j<=bottom;j++)for(let i=l;i<=u;i++){
    const xx=i-sx,yy=(j-sy)*.72,k=max(0,min(1,(xx*dx+yy*dy)*inv));
    const d=sqrt((xx-k*dx)**2+(yy-k*dy)**2);
    const fade=min(1,(w+1.63-d)/3.26)*min(1,j*.06,(N-j)*.064);
    const idx=i+j*N;alpha[idx]=max(alpha[idx],fade*(170-.55*j))
   }
  }
  for(let i=0;i<alpha.length;i++)rgba[i*4+3]=alpha[i]
 }
}

// A one-time orthographic depth pass from the direction of the setting sun.
// Only the paving needs to sample it. Keep the same soft penumbra on both renderers.
export function bakeAfternoon(fixed,paving,lights){
 const S=14,W=42*S,H=87*S,depth=new Float32Array(W*H),floorSet=new Set(paving);
 const px=(x,y)=>(21+x-.86*y)*S,pz=(z,y)=>(28+z+2.44*y)*S;
 function raster(ax,az,bx,bz,cx,cz,y){
  const l=max(0,ceil(min(ax,bx,cx))),r=min(W-1,floor(max(ax,bx,cx)));
  const t=max(0,ceil(min(az,bz,cz))),b=min(H-1,floor(max(az,bz,cz)));
  if(r<l||b<t)return;
  const dx=bx-ax,dy=bz-az,ex=cx-ax,ey=cz-az,k=dx*ey-ex*dy;
  if(abs(k)<.0001)return;
  const u=ey/k,v=-dy/k;
  for(let z=t;z<=b;z++){
   let a=(l-ax)*u-(z-az)*ex/k,c=(l-ax)*v+(z-az)*dx/k;
   for(let i=z*W+l,end=z*W+r;i<=end;i++,a+=u,c+=v){
    if(a>=0&&c>=0&&a+c<=1&&y>depth[i])depth[i]=y
   }
  }
 }
 fixed.updateMatrixWorld(true);
 fixed.traverse(o=>{
  if(!o.pieces)return;
  const m=o.matrixWorld.elements;
  if(abs(m[12])>22||m[13]<-7)return;
  for(const mesh of o.pieces){
   if(floorSet.has(mesh)||[grass,shade,paint].includes(mesh.tex))continue;
   const data=mesh.data,indices=mesh.faces,tmp=new Float32Array(3*data.length/8);
   for(let i=0,k=0;i<data.length;i+=8,k+=3){
    const x=data[i],y=data[i+1],z=data[i+2],h=x*m[1]+y*m[5]+z*m[9]+m[13];
    tmp[k]=px(x*m[0]+y*m[4]+z*m[8]+m[12],h);
    tmp[k+1]=pz(x*m[2]+y*m[6]+z*m[10]+m[14],h);
    tmp[k+2]=h
   }
   for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3;
    const h=(tmp[a+2]+tmp[b+2]+tmp[c+2])/3;
    if(h<.05 || mesh.tex===leaves&&j%12!==0)continue;
    raster(tmp[a],tmp[a+1],tmp[b],tmp[b+1],tmp[c],tmp[c+1],h)
   }
  }
 });
 const taps=Array.from({length:29},(_,i)=>[cos(i*2.4)*sqrt(i),sin(i*2.4)*sqrt(i)]);
 for(const m of paving){
  const v=m.data;
  for(let i=0;i<v.length;i+=8){
   const x=v[i],y=v[i+1],z=v[i+2];if(y>1.1)continue;
   const u=px(x,y),w=pz(z,y);
   let shadow=0;
   for(let k=0;k<taps.length;k++){
    const off=taps[k];
    const h=depth[floor(w+off[1])*W+floor(u+off[0])];
    if(h>y+.13)shadow++
   }
   shadow/=taps.length;
   let light=0;
   for(const f of lights){
    const d=(x-f.x)**2+(z-f.z)**2;
    if(d<8)light+=f.s*max(0,1-d/8)**3
   }
   v[i+3]=v[i+3]*(1.18-.56*shadow)+light*104;
   v[i+4]=v[i+4]*(1.08-.38*shadow)+light*52;
   v[i+5]=v[i+5]*(1.03-.14*shadow)+light*14
  }
 }
}

