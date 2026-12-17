// A single clock drives the casting pose, camera, moving bell and sound cues.
import {camera,node,batch,Vector3,cos,sin,PI,TAU,abs,min,max,clamp,mix,atan2,hypot} from './render.js';
import {lathe,shaft} from './art.js';
import {ground} from './world.js';
import {smooth,envelope} from './choreography.js';

const impact=4.86;
export const SEAL=Object.freeze({
 duration:8.4,impact,
 beats:[[1.17,'sealChain'],[2.12,'sealCrown'],[3.69,'sealLock'],[4.24,'sealFall'],
        [impact,'sealToll'],[6.09,'sealEcho'],[7.52,'sealEmber']]
});
export function bellMotion(t){
 const cast=smooth((t-1.48)/1.23),drop=clamp((t-4.08)/(impact-4.08));
 const close=smooth((t-5.84)/1.14),strike=max(0,t-impact);
 const recoil=.085*Math.exp(-strike*9)*abs(sin(strike*26));
 return {scale:cast*(1-close),turn:.34*t+.61*smooth((t-3.66)/1.2)+close*2.06,
  y:.018+(1-drop**2.6)*(3.55+.32*(1-cast)+.46*smooth((t-3.48)/.6))+
   recoil+close*1.49,shock:Math.exp(-abs(t-impact)*7.3)}
}

// Dark metal and repoussé gold trim catch the same moving light as the arena.
// The open mouth, inset flutes, double yoke and suspended clapper are 3D.
export function createBell(scene){
 const root=node(scene),m=batch(root),gold=0xd19843,light=0xffdc91,ebony=0x242033,brass=0x96512c;
 root.visible=false;
 const shell=[
  [.58,0],[.58,1.26,ebony],[.16,1.82,0x52312d],[0,1.98,brass],[.038,2.06,light],
  [.12,2.07,gold],[.155,2.02,brass],[.18,2.03,light],[.23,1.97,gold],
  [.34,1.79,0x3f2941],[.37,1.79,light],[.42,1.72,gold],[.48,1.65,0x925135],
  [.51,1.65,light],[.59,1.56,gold],[.78,1.47,brass],[.83,1.49,light],
  [.88,1.45,gold],[1.09,1.36,0x483042],[1.65,1.26,0x38253a],[2.05,1.22,0x352439],
  [2.11,1.27,light],[2.19,1.27,gold],[2.22,1.23,brass],[2.42,1.2,ebony],
  [2.45,1.24,light],[2.51,1.23,gold],[2.56,1.18,brass],[2.73,1.1,0x654137],[2.91,.94,brass],
  [2.96,.94,light],[3.01,.85,gold],[3.13,.49,brass],[3.2,.43,gold],[3.26,.45,light],[3.32,.36,gold],[3.32,0,0x6f4137]
 ];
 lathe(root,0,0,0,shell,32,0,true);
 lathe(root,0,0,0,[[-.1,0],[.06,.18,gold],[.28,.14,brass],[.65,.08,ebony]],10,0,true);
 const P=(a,h,r)=>[r*sin(a),h,r*cos(a)];
 for(let i=0;i<16;i++){
  const a=i*TAU/16;
  // Each arched field carries a four-point enamel star and a raised rib.
  const left=P(a-.176,1.63,1.31),right=P(a+.176,1.63,1.31),top=P(a,2.11,1.28),foot=P(a,.88,1.47);
  const points=[foot,left,top,right,foot];
  for(let j=0;j<4;j++)shaft(root,points[j],points[j+1],.022,.022,gold,4);
  for(const s of [-1,1]){
   const u=P(a+s*.092,1.58,1.334),v=P(a,1.55,1.39);
   m.tri(u,v,P(a,1.97,1.28),s>0?light:gold);
   m.tri(v,u,P(a,1.06,1.43),s>0?gold:light);
   m.tri(P(a,1.51,1.36),P(a+s*.156,1.6,1.337),P(a,1.65,1.34),light)
  }
  shaft(root,P(a,3.13,.49),P(a,2.5,1.25),.022,.051,gold,5);
  for(let j=0;j<3;j++){
   const r=a+(j-1)*TAU/48;
   m.quad(P(r,2.42,1.222),P(r+.038,2.32,1.236),P(r,2.23,1.246),P(r-.038,2.32,1.236),j===1?light:gold);
   m.tri(P(r,.715,1.54),P(r-.056,.413,1.77),P(r+.056,.413,1.77),gold)
  }
 }
 for(const sign of [-1,1])for(let i=0;i<24;i++){
  const point=u=>[.46*sin(u)*.707,3.62+.51*cos(u),sign*.46*sin(u)*.707];
  shaft(root,point(TAU*i/24),point(TAU*(i+1)/24),.081,.081,gold,7)
 }
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  shaft(root,P(a,3.02,.69),P(a,3.59,.8),.086,0,light,6)
 }
 return {root,update(c){
  root.visible=!!c&&!c.waiting&&!c.done&&c.age>1.5&&c.age<6.978;
  if(!root.visible)return;
  const b=bellMotion(c.age);
  root.position.set(c.x,ground(c.z)+b.y,c.z);root.rotation.y=b.turn;
  root.scale.setScalar(max(.0001,b.scale));
  root.flash=.055+.08*(1-b.scale)+.96*b.shock+.21*smooth((c.age-5.8)/.78)
 }}
}

export function finaleCamera(base,g,aspect,fov){
 const c=g.finale,p=g.p,t=c.age,d=hypot(p.x-c.x,p.z-c.z);
 // Open on both figures. Tilt up as the bell materializes, sink with the
 // impact, then track its light back into the raised sword.
 const blend=smooth(g.endTime/1.22),summon=smooth((t-.42)/2.12),
  fall=smooth((t-4.22)/.98),home=smooth((t-5.6)/2.1),orbit=smooth(t/5.3);
 const narrow=clamp(1.22/aspect-1,0,2.3);
 const focus=.54+.19*summon-.075*fall-.37*home;
 const axis=c.axis-c.side*(.72+.64*orbit-.59*home);
 const yaw=base.yaw+atan2(sin(axis-base.yaw),cos(axis-base.yaw))*blend;
 const boom=7.06+.32*d+3.01*summon-1.23*fall-2.74*home+3.94*narrow;
 const start=hypot(p.x-base.x,p.z-base.z)+1.32;
 const r=mix(start,boom,blend);
 const x=mix(base.x+sin(base.yaw)*start,mix(p.x,c.x,focus),blend);
 const z=mix(base.z-cos(base.yaw)*start,mix(p.z,c.z,focus),blend);
 const height=ground(c.z)+1.26+2.21*summon-1.81*fall-.27*home;
 const h=mix(base.y-Math.tan(base.pitch)*start,height,blend);
 const pitch=mix(base.pitch,.16-.168*summon+.255*fall-.16*home,blend);
 const recoil=g.shake*blend;
 const lens=mix(fov,.86+.143*summon-.119*home+.05*bellMotion(t).shock,blend);
 return camera(x-r*sin(yaw)+recoil*sin(t*131),h+Math.tan(pitch)*r+recoil*cos(t*144),z+r*cos(yaw),yaw,pitch,lens,aspect)
}

// Hero motion, in local joint space. All three weapons follow the hand.
export function sealingPose(t){
 const prepare=smooth(t/.85),rise=smooth((t-.72)/1.36),
  strike=smooth((t-4.21)/.66),hold=smooth((t-5.05)/1.16),salute=smooth((t-6.03)/1.18);
 const lift=rise-strike,lean=prepare-rise,plant=strike-hold;
 const breathe=.024*sin(5.3*t);
 const k=envelope(t,.42,.73,SEAL.duration);
 const angle=-.37+.79*prepare+1.07*rise-2.06*strike+.68*hold+1.19*salute;
 return {blend:k,tuck:0,step:sin(PI*strike),back:0,
  drop:k*(.11*lean+.246*plant+.045*salute),slide:k*(-.068*lean+.13*plant),
  lean:-.08-.27*lean+.24*lift-.59*plant,tilt:.14*lean-.108*lift+.26*plant,
  yaw:-.57*prepare+.38*rise+.65*strike-.79*salute,neck:.06-.47*lift+.39*plant-.19*salute,
  arm:.41+.6*prepare+1.61*rise-1.73*strike+.6*hold+.09*salute+breathe,
  spread:.54+.42*lean-.25*lift-.29*salute,cross:.23+.32*salute+.31*plant,
  elbow:.61-.44*lift-.43*plant+.27*salute,
  left:.58+.79*lean+.69*lift-.92*plant,leftSpread:.62+.73*lift+.12*plant,
  leftBend:.61-.27*lift+.53*salute,leftCross:-.17-.42*lift,
  blade:[.41-.46*rise-.19*salute,sin(angle),-cos(angle)],
  flash:k*(.35+.49*lift+1.22*plant+.69*salute),swirl:k*(.51-1.3*plant+.23*salute)}
}

const points=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const gold='#ffc062',ivory='#fff6ce',brass='#ff9241';
const blend=(a,b,q)=>[mix(a[0],b[0],q),mix(a[1],b[1],q),mix(a[2],b[2],q)];
export function sealEffects(ctx,g,cam,project,path,clock){
 const c=g.finale;
 if(!c||c.done)return;
 const {age:t,x,z}=c,groundY=ground(z);
 const W=ctx.canvas.width,H=ctx.canvas.height,S=clamp(H/900,.62,2.4);
 const ink=['#ff9744','#77ddff','#71ffbc'][g.hero],b=bellMotion(t);
 const attack=smooth(t/.85),after=t-impact,close=smooth((t-5.85)/1.22);
 const start=smooth(g.endTime/.94),end=1-smooth((t-7.6)/.8);
 const strength=attack*end;
 const Q=(a,r,y=.07)=>[x+sin(a)*r,groundY+y,z-cos(a)*r];
 const ring=(r,y)=>points(72,u=>Q(u*TAU,r,y));
 const pole=(u,y,d=0)=>[x+cos(cam.yaw)*u+sin(cam.yaw)*d,groundY+y,z+sin(cam.yaw)*u-cos(cam.yaw)*d];
 const center=project(...Q(0,0,1.52));
 const alpha=v=>ctx.globalAlpha=clamp(v);
 const light=()=>ctx.globalCompositeOperation='lighter',paint=()=>ctx.globalCompositeOperation='source-over';
 function line(row,col,width=1,bloom=0){
  if(bloom)path(row,col+'29',(width+bloom)*S);
  path(row,col,width*S)
 }
 function glow(point,r,col,k){
  if(k<.004||r<.001)return;
  const v=project(...point);if(v.z<.3)return;
  const size=min(H*.97,H*cam.f*r*.5/v.z);
  const glow=ctx.createRadialGradient(v.x,v.y,0,v.x,v.y,size);
  glow.addColorStop(0,col);glow.addColorStop(.19,col+'86');glow.addColorStop(.57,col+'29');glow.addColorStop(1,col+'00');
  ctx.fillStyle=glow;alpha(k);ctx.fillRect(v.x-size,v.y-size,size*2,size*2)
 }
 function star(point,rad,k,col=ivory){
  if(k<.003)return;
  const v=project(...point);if(v.z<.25)return;
  const size=min(H*.19,H*cam.f*rad*.5/v.z);
  ctx.beginPath();
  for(let j=0;j<8;j++){
   const a=j*PI/4+.07,r=size*(j%2?.11:j%4?1:.61);
   ctx.lineTo(v.x+r*cos(a),v.y+r*sin(a))
  }
  alpha(k);ctx.fillStyle=col;ctx.fill()
 }
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 paint();
 // An eclipse darkens the sky first, leaving the bronze silhouette readable.
 const vignette=ctx.createRadialGradient(center.x,center.y,0,center.x,center.y,max(W,H)*.77);
 vignette.addColorStop(0,'#170d2608');vignette.addColorStop(.46,'#08092288');vignette.addColorStop(1,'#030214');
 alpha(start*.45+strength*.48);
 ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
 light();
 const bind=(.49*start+.45*attack)*end*(1-.87*close);
 const R=1.68+.69*smooth(t/.81)+.42*smooth((t-1.52)/.96)+.55*smooth(after/.4);
 const turn=c.waiting?clock*.13:t*.44;
 // Inlaid floor rose. Two opposing bands, radial ticks and eight lancets.
 for(const [i,r] of [1,.968,.853,.69,.42].entries()){
  alpha(bind*(i<2?.94:.62));line(ring(R*r,.087),i===0?ivory:i%2?gold:ink,i?1:1.83,i?2:5)
 }
 for(let i=0;i<32;i++){
  const a=TAU*i/32+turn,rad=(i%4?.95:1.25)*R;
  alpha(bind);
  line([Q(a-.054,.91*R),Q(a,rad),Q(a+.054,.91*R),Q(a,.85*R),Q(a-.054,.91*R)],gold,1.08);
  if(i%4===0){
   const ang=a-turn*1.7;
   line([Q(ang,.87*R),Q(ang+PI*.25,.26*R),Q(ang+PI*.5,.87*R)],ink,1.2,3);
   star(Q(a,rad),.13,bind)
  }
 }
 glow(Q(0,0,.11),2.2,ink,bind*.46);
 if(c.waiting){
  for(let i=0;i<35;i++){
   const u=(clock*.31+i*.618)%1,a=i*2.4+clock*.34;
   const spark=v=>Q(a+.3*v,1.11+.61*sin(i)**2,v*2.86);
   alpha(sin(PI*u)*start*.78);line([spark(u),spark(u+.047)],gold,1.43,2)
  }
  ctx.restore();return
 }
 const tip=g.p.mesh.tip.getWorldPosition(new Vector3()),base=g.p.mesh.weapon.getWorldPosition(new Vector3());
 const blade=[tip.x,tip.y,tip.z],hilt=[base.x,base.y,base.z];
 const draw=envelope(t,.54,.83,SEAL.duration);
 alpha(draw);line([blend(blade,hilt,.68),blade],ivory,2.48,9);
 glow(blade,1.24,ink,draw*.9);star(blade,.28+.16*sin(t*6)**2,draw);
 // A thin luminous tether travels along the raised sword into the sky.
 const beacon=smooth((t-.62)/1.16)*(1-smooth((t-3.94)/.54));
 if(beacon>.003){
  const end=[tip.x,tip.y+beacon*10.1,tip.z];
  alpha(.86*beacon);line([blade,end],gold,1.76,11);
  for(let i=0;i<22;i++){
   const v=(i*.618+t*.56)%1,a=i*2.4+t*3;
   const spark=q=>[tip.x+sin(a+q*7)*(.06+q*.54),tip.y+q*6,tip.z+cos(a+q*7)*(.06+q*.54)];
   alpha(beacon*(1-v));line([spark(v),spark(v+.055)],ink,1.25,2)
  }
 }
 // An iris opens in the sky. Long rays descend outside the bell.
 const gate=smooth((t-.77)/1.41)*(1-smooth((t-4.5)/.72));
 if(gate>.01){
  const top=6.96+.73*gate,r=3.46*gate;
  for(let j=0;j<3;j++){
   alpha(gate*.87);line(ring(r*(1-.136*j),top-.11*j),j===1?ivory:gold,j===1?1.7:1,4)
  }
  for(let i=0;i<24;i++){
   const a=i*TAU/24-.21*t,len=1.24+sin(13*i+t*.52)**2*4.43;
   const B=(off,y)=>Q(a+off,r,top-y);
   alpha(gate*.64);line([B(0,0),B(0,len)],i%3?gold:ivory,1,3);
   path([B(-.052,0),B(0,len),B(.034,0)],gold+'44',1,true);
   if(!(i%3)){
    const z=top-.14;
    line([Q(a,r*.53,z),Q(a+.16,r,z),Q(a+.32,r*.53,z)],gold,1.1);
    star(B(0,len),.11,gate)
   }
  }
 }
 // Six linked chains grow inwards in pairs and clamp around the kneeling
 // Bellkeeper. Adjacent links present alternating broad and narrow faces.
 const chain=smooth((t-.8)/.72)*(1-smooth((t-4.49)/.54));
 if(chain>.002){
  for(let j=0;j<6;j++){
   const a=j*PI/3+.38+t*.097;
   const h=1.34+.48*sin(2*j+t*1.56),k=smooth((t-.84-.11*(j%3))/.82);
   const A=Q(a,3.79,.11),B=Q(a+.71,1.1,h);
   const link=(v,w=0,up=0)=>{
    const q=blend(A,B,v);q[1]+=up-.49*(1-k)*sin(PI*v);
    q[0]+=cos(a)*w;q[2]+=sin(a)*w;return q
   };
   for(let i=0;i<13*k;i++){
    const v=i/13;
    const row=points(8,u=>link(v+.057*sin(u*TAU),(i%2?.024:.091)*cos(u*TAU),(i%2?.083:.024)*cos(u*TAU)));
    paint();alpha(.9*chain);line(row,'#774118',3.28);
    light();alpha(.92*chain);line(row,i%2?gold:ivory,1.1,2.2)
   }
   glow(A,.64,gold,chain*.59);star(link(k),.145,chain);
  }
  for(let j=0;j<3;j++){
   const loop=points(54,u=>Q(u*TAU,1.29+.05*j,1.28+.33*j+.36*sin(u*TAU+t+j*2.1)));
   alpha(chain*.74);line(loop,j===1?ivory:ink,1,2)
  }
 }
 // Trace the front half of the physical bell so its far rim stays occluded.
 if(b.scale>.02){
  const front=cam.yaw+PI;
  const B=(a,r,y)=>Q(a,r*b.scale,b.y+y*b.scale);
  const bright=clamp(b.scale*1.42);
  for(const [r,y] of [[2.07,.11],[1.51,.77],[1.28,2.1],[1.25,2.46],[.96,2.96]]){
   alpha((.65+.25*sin(t*3+y))*bright);
   line(points(42,u=>B(front+(u-.5)*PI,r,y)),gold,1.24,5)
  }
  for(let j=0;j<16;j++){
   const a=j*TAU/16+b.turn,vis=cos(a-front);
   if(vis<.05)continue;
   const k=bright*(.52+.38*sin(j+t*3)**2)*vis;
   const gem=B(a,1.38,1.57);
   glow(gem,.44*b.scale,ink,k*.95);star(gem,.14*b.scale,k);
   alpha(.77*k);line([B(a,1.44,1.07),B(a,1.39,1.68),B(a,1.26,2.08)],ivory,1,2.87)
  }
  glow(B(0,0,4.16),1.35*b.scale,gold,bright*.56);
  star(B(0,0,4.16),.35*b.scale,bright)
 }
 if(after>0){
  const u=clamp(after/1.32);
  const flash=Math.exp(-after*5.48);
  glow(Q(0,0,.78),6.42,gold,flash);glow(Q(0,0,1.12),2.91,ivory,flash);
  alpha(flash*.97);line([pole(-8,1),pole(8,1)],ivory,4.1,18);
  for(let j=0;j<4;j++){
   const v=clamp((after-.106*j)/1.19),r=1.94+8*(1-(1-v)**2.44);
   if(v===0||v>=1)continue;
   alpha((1-v)**1.6);line(ring(r,.127+.053*j),j%2?ink:ivory,3.19-j*.69,9);
   for(let i=0;i<24;i++){
    const a=i*TAU/24+.14*j;
    path([Q(a-.105,r,.12),Q(a,r,.29+(1-v)*.83),Q(a+.105,r,.12)],gold+'61',1,true)
   }
  }
  if(u<1){
   for(let i=0;i<105;i++){
    const a=i*2.4,mag=sin(i*17)**2,r=.98+(3.26+mag*4.42)*(1-(1-u)**2.13);
    const y=.18+u*(4.12+mag*9.1)-u*u*12.76;
    if(y<0)continue;
    alpha(1-u);line([Q(a,r-.19,y-.13),Q(a,r,y)],i%3?gold:ivory,1.56,3);
    if(i%5===0)star(Q(a,r,y),.107,1-u)
   }
  }
 }
 // The last chord folds the metal into a small sun. Loose fragments follow
 // arcing paths back to the actual sword tip, even for a different hero.
 if(t>5.48){
  const u=smooth((t-5.48)/1.46),swallow=smooth((t-6.93)/.68),flare=1-smooth((t-7.6)/.6);
  const heart=Q(0,0,1.52),gem=blend(heart,blade,swallow);gem[1]+=.84*sin(PI*swallow);
  glow(gem,2.69,ink,u*flare);glow(gem,1.37,ivory,u*flare);
  star(gem,.88,u*flare);
  for(let j=0;j<82;j++){
   const a=j*2.4,k=sin(j*41)**2,v=clamp((t-5.49-k*.61)/1.68);
   const trail=q=>{
    const w=smooth(q),arrive=smooth((q-.48)/.52);
    const m=Q(a+q*3.4,(1-w)*(2.36+2.33*k),1.41+.93*sin(a+q*5)+sin(PI*q)*2.68*k);
    return blend(m,blade,arrive)
   };
   if(v<=0||v>=1)continue;
   alpha(.93*sin(PI*v));line([trail(v),trail(v+.026)],j%3?gold:ink,1.54,3);
   if(j%6===0)star(trail(v),.077,sin(PI*v))
  }
 }
 ctx.restore()
}
