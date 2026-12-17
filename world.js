import {node,batch,rgb,rand,sin,cos,PI,TAU,clamp,mix,hypot,max,min,floor,abs,sqrt,stone,flag,grass,leaves,paint} from './render.js';
import {lathe,shaft,box,annulus,cloth} from './art.js';
import {bakeAfternoon} from './shadows.js';
const R=rand(7703),rn=(a,b)=>mix(a,b,R()),pick=a=>a[floor(a.length*R())];
const tan=0x88745d,dark=0x494146,gilt=0xc99758,rock=0x706563;
export const center=-9, lamps=[{x:-2.58,z:41.1},{x:-2.28,z:8.3}],relic={x:8.6,z:19.8};
export function width(z){
 if(z>39)return 5.85;
 if(z>36)return 4.05+(z-36)*.6;
 if(z>26)return 4.05;
 if(z>23)return 4.05+(26-z)*2.22;
 if(z>15)return 10.71;
 if(z>12)return 4.26+(z-12)*2.15;
 if(z>4)return 4.26;
 return max(z>3?4.26:0,sqrt(max(0,13.32**2-(z-center)**2)))
}
export const ground=z=>clamp((14-z)/6)*1.08;
export function createWorld(scene,live=scene){
 const cloths=[],fires=[],obstacles=[],paving=[];
 function group(x,z,r=5,far=80,off=0,y=ground(z)){
  const n=node(scene,x,y,z);n.range=r;n.far=far;n.hideClose=off;return n
 }
 function color(x,z){
  const dist=width(z)-abs(x),bank=clamp(dist*.44),d=hypot(x,z-center);
  const mottling=sin(.9*z+x*.62)*.045+cos(1.25*x-z*.6)*.04+cos(z*2.2)*.025;
  let light=.52+.42*bank+mottling+.1*cos(.52*z-.44*x)+.09*R();
  light-=.24*clamp((sin(x*1.37+z*.71)+.16)*2)*clamp(.5+abs(x)*.25);
  if(z<3)light=.8-.22*cos(1.18*d)+.13*mottling;
  if(z>37)light-=.115;
  let shine=.21*max(0,1-abs(x-1.9+sin(z*.91))*.29),glow=0;
  for(const l of lamps)glow+=max(0,1-hypot(x-l.x,z-l.z)*.39)**2;
  return [115*light+shine*115+glow*226,104*light+shine*56+glow*109,104*light+shine*26+glow*32]
 }
 for(let z0=-22.25;z0<50;z0+=4){
  let g=node(group(0,z0+2,16,67,0,0),0,0,-z0-2),m=batch(node(g),stone),cols=z0<4?88:z0<24?60:40;
  m.paving={cols,z:z0+2};paving.push(m);
  for(let j=0;j<=16;j++){
   let z=z0+4*j/16,w=width(z),y=ground(z);
   for(let i=0;i<=cols;i++){
    const x=(i/cols*2-1)*w,idx=m.v([x,y,z],color(x,z),x/6.2,z/6.2);
    if(j*i)m.rect(idx-cols-2,idx-cols-1,idx,idx-1)
   }
  }
  for(let s of [-1,1])for(let j=0;j<6;j++){
   let z=z0+j*4/6+1/3,w=width(z);
   if(w>1.6&&z>4&&z<49){
    if(z>8&&z<14&&s<0)box(g,0,ground(z)-.076,z,2*w,.15,.66,0x978064,stone);
    box(g,s*(w-.34),ground(z)+.025,z,.71,.16,.66,tan,stone)
   }
  }
 }
 let court=group(0,center,15,65);
 for(let r of [3.5,3.62,7.35,7.6,10.4,11.1,12.8])annulus(court,0,.023,0,r,r===7.35?.17:.052,0xb28952,104);
 batch(court,paint).quad([-5,.021,-5],[5,.021,-5],[5,.021,5],[-5,.021,5],0xeab974);
 for(let j=0;j<24;j++){
  let a=TAU*j/24;
  const p=(r,t=0)=>[sin(a+t)*r,.027,cos(a+t)*r];
  batch(court).quad(p(8.1),p(9,-.061),p(10.38),p(9,.061),0xb88f55,0,0,1,1,0xe6bf72,0x967346,0x79532b);
  const k=(r,t=0)=>[sin(a+t)*r,.035,cos(a+t)*r];
  batch(court).quad(k(8.45),k(9,-.038),k(9.81),k(9,.038),0x654333,0,0,1,1,0x543a2b,0xb69263,0x775443);
  batch(court).quad(k(8.73),k(9,-.017),k(9.43),k(9,.017),0xffd989);
  for(let i=0;i<7;i++){
   const b=i*TAU/168;
   batch(court).tri(k(10.5,b-.011),k(10.5,b+.011),k(i?10.72:11,b),0xb7874c)
  }
 }
 for(let z of [43,19.4,7]){
  let g=group(0,z,4,45);annulus(g,0,.022,0,2.55,.04,0xaa8656);annulus(g,0,.022,0,2.63,.022,0xb99459)
 }
 function tuft(n,x,y,z,size,b=1){
  let a=rn(-1.5,1.5),dx=cos(a)*size*.86,dz=sin(a)*size*.86,c=rgb(0xfff5de,b);
  batch(n,grass).quad([x-dx,y+size,z-dz],[x+dx,y+size,z+dz],[x+dx,y,z+dz],[x-dx,y,z-dz],c)
 }
 function rockPile(n,x,y,z,size){
  let a=rn(0,PI),col=pick([0x594842,0x735f56,0x635553,0x47404a,0x504849]),h=rn(.3,.96)*size;
  lathe(n,x,y,z,[[0,size],[h*.63,size*.81,col,size*.68,.06*size],[h,size*.43,rgb(col,1.18),size*.51,-.12*size],[h*1.08,0,col]],5,a)
 }
 for(let q=-22;q<50;q+=4){
  const g=node(group(0,q+2,15,29,0,0),0,0,-q-2);
  for(let i=0;i<42;i++){
   let z=q+R()*4,s=R()>.5?1:-1,x=s*(width(z)-rn(.05,z<4?.95:2.1)),y=ground(z);
   if(R()>.55)rockPile(g,x,y-.03,z,rn(.073,.39));
   tuft(g,x,y-.04,z,rn(.22,.89),rn(.65,1.14))
  }
  for(let i=0;i<310;i++){
   let z=q+R()*4,w=width(z),x=rn(-w,w),y=ground(z)+rn(.018,.03);
   if(z<4&&i>95)break;
   if(abs(x)<w*.5&&R()<.66)continue;
   let e=rn(.014,.065),l=rn(-.06,.06),col=rgb(pick([0xb8782c,0xefa735,0xf5cb6d,0x6c4224,0xbd4f1c]),rn(.5,1.3));
   batch(g).tri([x-e,y,z],[x+e,y+.011,z-l],[x,y+.003,z+.038],col)
  }
 }
 function pier(x,z,h,r,full=true){
  const g=group(x,z,h+1,73,r+.9),a=rn(0,.07);
  const simple=g.distant=node(g);
  simple.visible=false;
  box(simple,0,.32,0,r*2.3,.64,r*2.3,rock,stone);
  lathe(simple,0,0,0,[[.59,r],[1,r,gilt],[1.1,r*.86,tan],[h,r*.86,tan],[h+.02,0,rock]],8,0,false,true);
  if(full)box(simple,0,h+.27,0,r*2.34,.71,r*2.34,tan,stone);
  box(g,0,.17,0,r*2.55,.34,r*2.55,rock,stone,a);
  box(g,0,.43,0,r*2.2,.18,r*2.18,tan,stone,a);
  box(g,0,.6,0,r*1.99,.17,r*1.99,rock,stone,a);
  const b=rgb(0xa08771,rn(.78,1.1));
  let levels=[[.64,r*.91],[.81,r*1.08,b],[.94,r*.87,b],[1,r*.91,gilt],[1.1,r*.79,b]];
  for(let i=1;i<=5;i++){
   let y=1.1+i*(h-1.1)/5,c=rgb(b,rn(.8,1.13));
   levels.push([y-.03,r*.77,c],[y-.015,r*.76,dark],[y,r*.78,b])
  }
  levels.push([h+.04,0,b]);lathe(g,0,0,0,levels,14,PI/14,false,true);
  for(let i=0;i<6;i++){
   let dx=cos(i*TAU/6)*r*.78,dz=sin(i*TAU/6)*r*.78;
   shaft(g,[dx,.82,dz],[dx,h,dz],.098*r,.128*r,0x967962,6);
   for(let y of [1.01,h-.23]){
    const len=h>3?.31:.18,dir=y<1.1?1:-1;
    shaft(g,[dx,y,dz],[dx*1.21,y+len*dir,dz*1.21],r*.128,r*.055,0xc8924b,5);
    shaft(g,[dx*1.21,y+len*dir,dz*1.21],[dx,y+len*1.95*dir,dz],r*.069,0,gilt,4)
   }
  }
  if(full){
   lathe(g,0,h,0,[[0,r*.8],[.1,r*.91,gilt],[.15,r*1.04,rock],[.29,r*1.16,tan],[.38,r*.96,rock]],10);
   box(g,0,h+.47,0,r*2.43,.24,r*2.43,tan,stone,a);box(g,0,h+.63,0,r*2.21,.12,r*2.21,rock,stone,a)
   lathe(g,0,h-.49,0,[[0,r*.77],[.14,r*.85,gilt],[.19,r*.89,0x5f3829],[.22,r*.91,gilt],[.35,r*.85,tan],[.41,r,gilt]],12);
   for(let k=0;k<8;k++){
    const u=sin(k*PI/4)*r,v=cos(k*PI/4)*r;
    shaft(g,[u*.78,h-.42,v*.78],[u*1.06,h+.23,v*1.06],.042,.144,0xb99668)
   }
  }else for(let i=0;i<3;i++)rockPile(g,rn(-.3,.3),h-.11,rn(-.25,.25),rn(.14,.43))
 }
 function pennant(x,z,h,w,L,turn=-.15){
  const n=group(x,z,L+1,59,1.18);n.rotation.y=turn;live.add(n);
  shaft(n,[0,0,0],[0,h+.32,0],.062,.036,0x6c4b32);
  shaft(n,[0,h+.24,0],[0,h+.87,0],.105,0,gilt,5);
  shaft(n,[-w*.64,h,0],[w*.64,h,0],.038,.038,gilt);
  for(let i of [-1,1])lathe(n,i*w*.63,h,0,[[-.14,0],[0,.09,gilt],[.14,0,gilt]],6);
  cloths.push({fn:cloth(node(n,0,h,.021),flag,w,L,10,15),off:R()*4,z})
 }
 function arch(g,r,h,t,depth){
  const m=batch(g,stone),P=(a,R,z)=>[cos(a)*R,h+sin(a)*R,z];
  for(let i=0;i<18;i++){
   if(h===5.43&&i>1&&i<15)continue;
   let a=PI*i/18,b=PI*(i+1)/18-.003,C=rgb(rock,rn(.66,1.17));
   for(const dz of [-depth,depth])m.quad(P(a,r,dz),P(b,r,dz),P(b,r+t,dz),P(a,r+t,dz),C,.12*i,.12*i,.22,.17);
   m.quad(P(a,r,-depth),P(b,r,-depth),P(b,r,depth),P(a,r,depth),rgb(C,.53),0,0,.3,.2);
   m.quad(P(a,r+t,-depth),P(b,r+t,-depth),P(b,r+t,depth),P(a,r+t,depth),rgb(C,1.56),0,0,.3,.2)
   for(let d of [-1,1]){
    const z=d*(depth+.014);
    const lip=(r,w,c)=>batch(g).quad(P(a,r,z),P(b,r,z),P(b,r+w,z),P(a,r+w,z),c);
    lip(r+.065,.038,0xd9a864);lip(r+t-.14,.021,0xb69963);
    if(i%3===2){
     const mid=(a+b)/2;
     batch(g).quad(P(mid,r+.15,z),P(mid+.033,r+.48*t,z),P(mid,r+t-.14,z),P(mid-.033,r+.48*t,z),0xd6a458)
    }
   }
  }
 }
 // The bells mark the approach and are also visible from the far side of the arena.
 function bell(g,x,y,z,size,length){
  const b=node(g,x,y,z);b.scale.setScalar(size);
  const gold=0xd19648,cast=0x75503a,edge=0xf0c16c;
  lathe(b,0,0,0,[[-.24,0],[-.12,.12,gold],[.02,.055,cast],[.11,.048,cast],
   [.12,.62,0x36271f],[.16,.66,gold],[.21,.66,cast],[.24,.61,edge],[.32,.54,cast],
   [.35,.53,gold],[.43,.466,cast],[.81,.40,cast],[.86,.42,gold],[.89,.406,cast],
   [.94,.414,gold],[1.06,.33,cast],[1.12,.19,cast],[1.14,.2,gold],[1.18,.1,cast],[1.29,0,edge]],16,0,true);
  for(let i=0;i<12;i++){
   let a=i*PI/6,u=sin(a),v=cos(a),p=(r,h,w=0)=>[r*u+w*v,h,r*v-w*u];
   batch(b).quad(p(.54,.335),p(.49,.48,.051),p(.415,.806),p(.49,.48,-.051),gold)
  }
  const links=Math.ceil(length/.21),step=length/links;
  for(let i=0;i<links;i++){
   const p=(a)=>[cos(a)*.061,1.17+step*(i+.5)+sin(a)*step*.68,cos(a)*.058*(i%2?1:-1)];
   for(let j=0;j<6;j++)shaft(b,p(j*PI/3),p((j+1)*PI/3),.017,.017,j%2?gold:cast,4)
  }
 }
 for(let s of [-1,1]){
  for(let z=4;z<49;z+=1.51){
   if(z>14&&z<24||z>36&&z<39||R()>.8)continue;
   let x=s*(width(z)-.18),g=group(x,z,3,54,1.2),h=rn(.21,.8);
   box(g,0,h*.5,0,.66,h,1.48,rock,stone);box(g,0,h+.07,0,.78,.14,1.51,tan,stone)
  }
  pier(s*5.56,44.9,4.7,.83);pier(s*4.82,38.4,s===1?4.07:2.1,.72,s===1);
  pier(s*3.89,32,s===1?2.57:3.58,.64,false);pier(s*3.93,26.15,4.8,.65);
  pier(s*4.24,12.8,4.2,.72);pier(s*4.19,5.4,2.2,.74,false);
  for(let z of [15.2,19.4,23.2])pier(s*10.64,z,rn(3,7),.72,z===19.4);
  for(let z of [15.35,23]){
   let g=group(s*8.1,z,4,49,1.3);box(g,0,.46,0,4.8,.95,.7,rock,stone);box(g,0,1.01,0,4.9,.17,.85,tan,stone)
  }
 }
 pennant(3.95,39.3,4.62,1.2,3.61,-.3);pennant(-3.48,32.5,4.3,1.14,3.1,.25);
 pennant(3.31,25.9,4.72,1.05,3.61);pennant(-3.22,12.83,4.14,1,3.18);
 arch(group(0,26.15,9,68,1),3.47,5.43,.8,.49);arch(group(0,12.8,9,68,1),3.79,4.82,.87,.51);
 const crossing=group(0,12.8,10,68);
 bell(crossing,0,4.03,0,1.64,1.65);
 for(const s of [-1,1])bell(crossing,s*2.16,5.11,0,.54,3.99);
 // Keep a separate seed for ornamental details so the old path stays intact.
 const decor=rand(1643);
 function filigree(g,x,y,z,r){
  const pt=(a,d)=>[x+sin(a)*r*d,y+cos(a)*r*d,z];
  const brass=batch(g);
  for(let i=0;i<36;i++){
   const a=TAU*i/36,b=TAU*(i+1)/36;
   brass.quad(pt(a,1),pt(b,1),pt(b,.959),pt(a,.959),gilt);
   if(i%3===0){
    brass.tri(pt(a,1.18),pt(a+.064,.95),pt(a-.064,.95),0xffd797);
    brass.quad(pt(a,.98),pt(a+.069,.73),pt(a,.36),pt(a-.069,.73),0xd9a869)
   }
  }
  for(let s of [-1,1]){
   brass.tri([x,y+r*.86,z],[x+.18*s*r,y,z],[x,y-.86*r,z],s>0?0xffeba3:0xb87126);
   brass.tri([x,y+r*.17,z],[x+.68*s*r,y,z],[x,y-.17*r,z],gilt)
  }
 }
 filigree(crossing,0,9.02,.58,.832);
 for(let s of [-1,1]){
  lathe(crossing,s*4.24,4.89,0,[[0,.65],[.18,.73,tan],[.27,.62,gilt],[.84,.53,rock],[1.02,.58,gilt],[2.2,.098,dark],[2.82,0,gilt]],8);
  for(let i=1;i<=5;i++){
   const a=i*.239,y=4.82+4.62*sin(a),x=4.62*s*cos(a);
   shaft(crossing,[x,y-.041,0],[x,y+.43+.049*i,0],.09,0,gilt,6)
  }
 }
 // Thin trailing creepers down the old piers.
 for(const [x,z,h] of [[4.82,38.4,4.6],[-3.93,26.15,5.2],[4.24,12.8,4.7],[-4.24,12.8,4.79],[-3.89,32,3.2],[3.89,32,2.4]]){
  const ivy=group(x,z,6,32,1.53),m=batch(ivy);
  for(let j=0;j<9;j++){
   const t=(decor()-.56)*2.3-Math.sign(x)*.33,l=5+floor(decor()*14);
   const pt=k=>{const a=t+.13*sin(.55*k+j);return [sin(a)*.82,h-k*.151,cos(a)*.82]};
   for(let k=0;k<l;k++){
    let [u,v,w]=pt(k),r=.034+.065*decor(),s=k%2?-1:1,mid=u+s*r;
    m.tri([u-.013,v,w],[u+.013,v,w],pt(k+1),0x644133);
    const col=decor()>.6?0xb57126:decor()>.4?0x7e411b:0x543523;
    m.quad([u,v,w],[mid,v+.43*r,w+.46*r],[mid+s*r,v-1.18*r,w+.81*r],[u+.3*s*r,v-r,w+.31*r],rgb(col,.76),0,0,1,1,rgb(col,1.45),rgb(col,.9),col)
   }
  }
 }
 for(let i=1;i<18;i++){
  const a=TAU*i/18,x=sin(a)*13.4,z=center+cos(a)*13.4,h=i>=6&&i<=12?6.9:rn(2.3,6.9);
  pier(x,z,h,.73,h>5);
  let edge=group(x,z,4,61,1.1);edge.rotation.y=a;
  box(edge,0,.3,0,4.92,.6,.81,rock,stone);box(edge,0,.71,0,4.92,.18,.9,tan,stone);
  if(i>=6&&i<12){
   const u=a+PI/18,g=group(sin(u)*13.16,center+cos(u)*13.16,10,65,1.2);g.rotation.y=u;
   arch(g,1.9,7.56,.68,.48);
   if(i%2===0)bell(g,0,4.55,0,1.47,2.19);
   for(let s of [-1,1]){
    const B=0x9d7f55;
    shaft(g,[s*1.77,7.48,0],[s*.64,8.92,0],.074,.057,B,6);
    shaft(g,[s*.64,8.92,0],[0,9.51,0],.059,.072,B,6);
    lathe(g,s*2.25,7.43,0,[[0,.39],[.39,.32,tan],[.48,.35,gilt],[1.84,.07,dark],[2.46,0,gilt]],7)
   }
   if(i%2)pennant(sin(u)*12.84,center+cos(u)*12.84,6.82,1.65,4.8,u)
  }
 }
 function tree(x,y,z,size,turn){
  const g=group(x,z,size*1.5,55,1.2,y);g.rotation.y=turn;
  function branch(A,dir,l,ra,d){
   let B=[A[0]+cos(dir)*l,A[1]+sin(dir)*l,A[2]+rn(-.45,.45)*l];shaft(g,A,B,ra,ra*.64,0x513b30,5);
   if(ra>.091){
    const middle=A.map((n,i)=>.47*n+.53*B[i]);
    const side=decor()>.5?1:-1;
    const bud=[middle[0]+l*.35*side,middle[1]+l*.48,middle[2]+.16*l];
    shaft(g,middle,bud,ra*.32,ra*.093,0x59413a,5);
    const bud2=[bud[0]+l*.22*side,bud[1]+l*.13,bud[2]-.077*l];
    shaft(g,bud,bud2,ra*.117,0,0x6a4837,4);
    for(let j=0;j<3;j++){
     const a=j*.7+.85*decor(),k=ra*(.73+j*.071);
     const rib=(pt,v)=>[pt[0]+Math.sin(dir)*k*v*cos(a),pt[1]-Math.cos(dir)*k*v*cos(a),pt[2]+k*v*sin(a)];
     shaft(g,rib(A,1.1),rib(B,.65),ra*.082,.011,j===1?0x98653d:0x3a2a23,4)
    }
    const [u,v,w]=bud2,r=l*(.37+.38*decor());
    batch(g,leaves).quad([u-r,v+.74*r,w],[u+r,v+.57*r,w+.2],[u+r,v-.45*r,w+.4],[u-r,v-.6*r,w],rgb(0xffc57a,.76+.42*decor()))
   }
   if(d===0){
    for(let i=0;i<2;i++){
     let [u,v,w]=B;u+=rn(-.5,.5);v+=rn(-.2,.2);w+=rn(-.4,.4);
     let r=l*rn(1.14,1.76),h=r*rn(.48,.9),s=rn(-1,1)*r;
     batch(g,leaves).quad([u-r,v+h,w-s],[u+r,v+.6*h,w+s],[u+r,v-h,w+s],[u-r,v-.72*h,w-s],rgb(0xffe3aa,rn(.61,1.2)))
    }
   }else{
    branch(B,dir-rn(.22,.86),l*.76,ra*.68,d-1);branch(B,dir+rn(.29,.88),l*.73,ra*.65,d-1)
   }
  }
  branch([0,-.37,0],rn(1.37,1.84),size*.4,size*.069,4)
 }
 tree(-8.63,-1.32,37,6.95,.24);tree(7.8,-1.65,31.2,4.51,.25);
 tree(-8.5,0,18.1,5.2,-.31);obstacles.push({x:-8.5,z:18.1,r:.55});
 tree(11,-.45,24,5,2.8);tree(12,0,-1,7.7,.4);tree(-13.4,.5,-14,8.8,0);
 for(let s of [-1,1])for(let i=0;i<13;i++){
  let z=-38+i*7.45+rn(-2,2),x=s*rn(31,56),r=rn(2.6,7),h=rn(-12,-3);
  let g=group(x,z,19,90,0,h);
  lathe(g,0,0,0,[[-41,r*.4],[-13,r*.79,dark],[-5,r*.94,rock,r*.89,1.1],[0,r,rock],[.8,0,tan]],8,rn(0,1));
  if(R()<.73){
   let h=rn(4.2,12.5),r=rn(1.5,2.54);
   lathe(g,0,0,0,[[0,r],[h*.72,r,rock],[h*.76,r*1.15,tan],[h*.81,r,rock],[h,r,dark],[h+.37,r*1.12,tan],[h+rn(2,9),0,0x514354]],8);
   for(let i=0;i<6;i++){
    let a=i*PI/3;box(g,r*sin(a),.51*h,r*cos(a),.5,h*1.06,.5,rock);
    shaft(g,[r*sin(a),h,r*cos(a)],[r*sin(a),h+2.8,r*cos(a)],.49,0,dark)
   }
  }
 }
 for(let x of [-24.3,26.3])for(let z of [-23,-10,3,16,29,42]){
  let g=group(x,z,15,83,0,-10);g.rotation.y=PI/2;
  box(g,-6.45,-9,0,2,25,2.04,rock,stone);arch(g,5.54,3,.99,.95);
  if(z!==16&&z!==29)box(g,0,9.77,0,13,2.57,2.2,rock,stone)
 }
 function brazier(x,z,S){
  const g=group(x,z,4,56,.94);g.scale.setScalar(S);
  lathe(g,0,0,0,[[0,.64],[.14,.64,rock],[.22,.55,tan],[.28,.55,dark],[.33,.39,gilt],[.66,.3,rock],[.75,.33,gilt],[.83,.48,dark],[1.06,.58,0x8b5e37],[1.12,.61,gilt],[1.16,.52,0xffb639],[1.24,0,0xffed88]],10,0,true);
  for(let j=0;j<8;j++){
   let a=TAU*j/8,dx=sin(a),dz=cos(a);
   shaft(g,[.4*dx,.8,.4*dz],[.62*dx,1.39,.62*dz],.089,0,gilt,5);shaft(g,[.36*dx,.31,.36*dz],[.3*dx,.78,.3*dz],.05,.033,gilt)
  }
  // A fluted bronze bowl and recessed base under the flame.
  for(let j=0;j<20;j++){
   const a=TAU*j/20,p=(a,r,h)=>[r*sin(a),h,r*cos(a)];
   const rim=batch(g),b=a+TAU/20;
   rim.quad(p(a,.49,.856),p(b,.49,.856),p(b,.592,1.05),p(a,.592,1.05),rgb(0x795134,.63+.28*sin(3*a)));
   rim.tri(p(a,.49,.856),p(a+.116,.581,1.014),p(a-.116,.581,1.014),0xc8823a);
   shaft(g,p(a,.364,.382),p(a,.311,.72),.013,.031,j%2?0x4c3831:0xb5905c,4);
   shaft(g,p(a,.639,.095),p(a,.669,.095),.021,.018,gilt,4)
  }
  lathe(g,0,0,0,[[.117,.648],[.15,.657,0x9e6d45],[.19,.614,0x58412e],[.203,.598,gilt],[.22,.567,0xad8149]],16);
  fires.push({x,y:ground(z)+1.16*S,z,s:S});obstacles.push({x,z,r:.54*S})
 }
 for(let {x,z} of lamps)brazier(x,z,1);
 for(let s of [-1,1])for(let z of [27.1,11.9,3.8,-20.2])brazier(s*(z<0?4.5:3.03),z,.71);
 const chest=group(relic.x,relic.z,3,44,1);box(chest,0,.23,0,1.26,.46,1.18,tan,stone);
 box(chest,0,.49,0,1.4,.15,1.21,gilt);obstacles.push({...relic,r:.66});
 const orb=node(live,relic.x,1.14,relic.z);lathe(orb,0,0,0,[[-.46,0],[-.04,.21,0x60bfbd],[.31,0,0xffefab]],6,.5,true);
 bakeAfternoon(scene,paving,fires);
 // The lower-resolution grid samples the lit high-resolution paving directly.
 for(const m of paving){
  const L=m.distant=batch(node(),stone),cols=m.paving.cols;
  for(let j=0;j<=16;j+=4)for(let i=0;i<=cols;i+=4){
   const o=(j*(cols+1)+i)*8,k=L.data.length/8;
   L.data.push(...m.data.slice(o,o+8));
   if(j*i)L.rect(k-cols/4-2,k-cols/4-1,k,k-1)
  }
 }
 return {fires,obstacles,orb,update(t,p){orb.rotation.y=t;orb.position.y=1.18+.09*sin(t*2.65);for(let f of cloths)if(abs(f.z-p.z)<55)f.fn(t+f.off)}}
}
