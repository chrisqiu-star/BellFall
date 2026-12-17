// Project the bell, its engraved bands and the floor markings with the same
// lens as the actors. The magic changes hue with the active character.
import {sin,cos,clamp,PI,TAU,mix,max,min,abs} from './render.js';
import {ground} from './world.js';
import {smooth,envelope} from './choreography.js';

const sequence=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const glints=['#ffbe51','#86daff','#7ffad1'];
const shades=['#ff8722','#408aff','#20db88'];
export function resonance(ctx,g,cam,project,path){
 const cue=g.cue;
 if(!cue)return;
 const {age:t,wind,dur,finisher,tx:x,tz:z,target}=cue;
 const W=ctx.canvas.width,H=ctx.canvas.height,delta=t-wind;
 const level=envelope(t,.34,.42,dur);
 const hue=glints[g.hero],dark=shades[g.hero],gold='#ffde8d',hot='#fff7d4';
 const base=ground(z),contact=finisher?(target.kind===2?1.61:1.19):.36;
 const focus=project(x,base+contact,z);
 const S=H*cam.f*.5/max(.31,focus.z),weight=clamp(S/141,.75,2.4);
 const flash=clamp(1-abs(delta-.013)*5.7);
 const a=clamp(.14*level+(.28-.25*smooth((delta+.12)/.3))*level);
 ctx.save();ctx.globalCompositeOperation='source-over';
 const vignette=ctx.createRadialGradient(W*.5,H*.48,0,W*.5,H*.48,Math.hypot(W,H)*.57);
 vignette.addColorStop(0,'rgba(8,6,18,'+a*.55+')');
 vignette.addColorStop(.56,'rgba(14,10,30,'+a+')');
 vignette.addColorStop(1,'rgba(1,2,14,'+a*1.78+')');
 ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
 ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
 const opacity=v=>{ctx.globalAlpha=clamp(v)*level};
 function glow(p,r,color,alpha){
  if(p.z<.23||r<=0)return;
  const q=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
  q.addColorStop(0,color);q.addColorStop(.22,color+'94');q.addColorStop(.48,color+'39');q.addColorStop(1,color+'00');
  opacity(alpha);ctx.fillStyle=q;ctx.fillRect(p.x-r,p.y-r,r*2,r*2)
 }
 function line(pts,ink,w=1,bloom=0){
  if(bloom)path(pts,ink+'29',weight*(w+bloom));
  path(pts,ink,weight*w)
 }
 const orb=(angle,r,y=0)=>[x+r*sin(angle),base+y,z-r*cos(angle)];
 const floor=(a,r,h=.08)=>{const p=orb(a,r);p[1]=ground(p[2])+h;return p};
 const axis=cam.yaw+PI;
 const frontal=(u,v,off=.03)=>[x+cos(cam.yaw)*u-sin(cam.yaw)*off,base+contact+v,z+sin(cam.yaw)*u+cos(cam.yaw)*off];
 const hoop=(a,r)=>frontal(cos(a)*r,sin(a)*r);
 if(finisher){
  // The crest gathers on the armour, then splits along the rising stroke.
  const light=clamp((t-.06)*3.4)*(1-smooth((delta+.05)/.28));
  const rad=(target.kind===2?.82:.61)*(.84+.24*smooth(t/wind)+.77*smooth(delta/.32));
  opacity(light*.7);
  for(const r of [1,.94,.72])line(sequence(64,u=>hoop(TAU*u,r*rad)),r===1?hue:gold,r===1?1.12:.52);
  for(let i=0;i<16;i++){
   const a=i*TAU/16+t*.91;
   const long=i%4===0;
   line([hoop(a-.059,.94*rad),hoop(a,(long?1.34:1.09)*rad),hoop(a+.059,.94*rad),hoop(a,.79*rad),hoop(a-.059,.94*rad)],gold,.83);
   if(long)line([hoop(a,.66*rad),hoop(a+.32,.58*rad),hoop(a+PI/4,.66*rad)],hue,.98);
  }
  glow(focus,S*.89,hue,.29*light);
  const q=clamp((delta+.145)/.315);
  if(q>0&&delta<.59){
   opacity((1-smooth((delta-.08)/.47))*smooth(q*2.3));
   for(const s of [-1,1]){
    const reach=(1.38+1.25*q)*(s>0?q*1.6:1);
    const rot=.57+.1*q;
    const slash=(l,w)=>frontal(s*l*cos(rot)-w*sin(rot),s*l*sin(rot)+w*cos(rot));
    path([slash(0,.15),slash(reach,0),slash(0,-.15)],dark+'95',1,true);
    path([slash(0,.035),slash(reach,0),slash(0,-.035)],hot,1,true);
    line([slash(.3,.16),slash(reach*.87,.08)],gold,.85,3)
   }
   const sweep=(u,r)=>frontal(-.41+r*cos(u*2.16-1.27)-1.16,r*sin(u*2.16-1.27));
   for(const r of [1.36,1.42,1.48]){
    const ribbon=sequence(30,u=>sweep(u*q,r));
    line(ribbon,r===1.42?hot:hue,r===1.42?2.2:.69,4)
   }
  }
 }else{
  // Summoning circle. Each visible point sits on the sloped stone surface.
  const cast=smooth((t-.08)/.48),crash=smooth((delta+.355)/.38);
  const halo=2.56*cast+2.3*smooth(delta/.56);
  opacity(.83*cast*(1-smooth((delta-.1)/.58)));
  for(const r of [1,.97,.82,.63]){
   line(sequence(72,u=>floor(u*TAU,halo*r)),r===1?hue:gold,r===1?1.58:.79,2)
  }
  for(let i=0;i<24;i++){
   const a=TAU*i/24+.43*t;
   line([floor(a-.06,.88*halo),floor(a,1.07*halo),floor(a+.06,.88*halo),floor(a,.75*halo),floor(a-.06,.88*halo)],hue,.95);
   if(i%3===0)line([floor(a,.82*halo),floor(a+TAU*3/8,.82*halo)],gold,.81)
  }
  // Lathed silhouette with a lifted crown, a handle and faceted bronze panels.
  const bellAlpha=smooth((t-.15)/.41)*(1-smooth((delta+.01)/.32));
  if(bellAlpha>0){
   const size=.81+.32*cast+.61*smooth(delta/.31);
   const height=.15+(1-crash)*(2.45+.51*(1-cast));
   const B=(a,r,y)=>orb(a,size*r,height+size*y);
   const profile=[[1.54,0],[1.54,.09],[1.38,.18],[1.23,.37],[1.05,.8],[.96,1.44],[.86,1.67],[.69,1.84],[.38,1.97],[.21,2.03]];
   const point=(a,i)=>B(a,...profile[i]);
   glow(project(x,base+height+.77,z),S*2.63,hue,.26*bellAlpha);
   for(let i=0;i<32;i++){
    const a=TAU*i/32+t*.58,b=a+TAU/32,bright=.2+.8*abs(cos(a-axis))**4;
    opacity(bellAlpha*bright);
    const band=profile.map((_,j)=>point(a,j));
    path([...band,...profile.map((_,j)=>point(b,j)).reverse()],i%2?dark+'31':hue+'24',1,true);
    if(i%4===0)line(band,i%8===0?hot:hue,.97,2);
    if(i%2===0){
     const k=a+TAU/32;
     line([B(k,1,.55),B(k-.113,1.054,1.03),B(k,.95,1.56),B(k+.113,1.054,1.03),B(k,1,.55)],gold,.93);
     path([B(k,1.05,.82),B(k-.067,1.064,1.04),B(k,1.036,1.33),B(k+.067,1.064,1.04)],hot+'dd',1,true)
    }
   }
   opacity(bellAlpha*.94);
   for(const i of [0,1,2,3,5,6,8,9]){
    line(sequence(56,u=>point(u*TAU,i)),i%3===0?hot:hue,i===0||i===5?2.6:.95,5)
   }
   line(sequence(32,u=>B(axis+PI/2,.24*sin(TAU*u),2.22+.29*cos(TAU*u))),gold,2.4,7);
   for(let j=0;j<19;j++){
    const a=j*2.4+t*.36,r=1.47+.62*sin(j*2.6);
    opacity(bellAlpha*(.28+.43*sin(2.4*j+t*2.3)**2));
    line([B(a,r,.12),B(a,r,2.2+sin(j)*1.9)],hue,.69,4)
   }
  }
  if(delta>=0){
   const u=clamp(delta/.84),radius=cue.move.radius*(1-(1-u)**3);
   for(let k=0;k<3;k++){
    opacity((1-u)*(.96-k*.18));const r=radius*(1-k*.12);
    line(sequence(88,f=>floor(f*TAU,r,.12+.06*k)),k===0?hot:hue,k===0?3.4:1.72,5)
   }
   for(let i=0;i<38;i++){
    const a=i*TAU/38,s=.38+.62*sin(i*18)**2;
    const r=radius*(.47+.5*s);
    const h=(1-u)**2*s*5.9;
    opacity((1-u)*.71);
    path([floor(a-.081,r),floor(a,r,h),floor(a+.081,r)],hue+'63',1,true);
    line([floor(a,r*.97),floor(a,r,h)],hue,1.4,5);
    line([floor(a,.26),floor(a,r*.85)],gold,.93);
   }
  }
 }
 // Moving chips of light have a shared impact time, even during hit stop.
 if(delta>=0){
  const u=clamp(delta/(dur-wind));
  const n=finisher?41:63;
  for(let j=0;j<n;j++){
   const a=TAU*j/n+sin(j)*.23;
   const reach=(finisher?2.92:5.82)*(.3+.7*abs(cos(j*71)))*(1-(1-u)**2);
   const y=contact+u*(finisher?2.78:6.7)*(.61+sin(j*17))-4.9*u*u;
   if(y<0)continue;
   opacity((1-u)**.72);
   const size=(.087+.15*abs(sin(j*4)))*(1-u);
   const v=orb(a,reach,y);
   path([orb(a,reach-size,y-.14),orb(a+.03,reach,y),orb(a,reach+size,y+size),orb(a-.024,reach,y)],j%2?gold:hue,.7,true);
   if(j%3===0)line([orb(a,reach-size*3,y-.16),v],hot,1.24,3)
  }
 }
 if(flash>0){
  glow(focus,S*(finisher?1.96:5.12),hue,.85*flash);
  glow(focus,S*(finisher?.88:2.11),hot,.92*flash);
  opacity(.78*flash);
  const r=finisher?2.1:5.6;
  path([frontal(-r,0),frontal(0,.049),frontal(r,0),frontal(0,-.049)],hot,1,true)
 }
 ctx.restore()
}
