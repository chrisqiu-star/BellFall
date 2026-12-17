import {edgeLight,edgeWave} from './edge.js';
import {sealEffects} from './finale.js';
import {starfireEffects} from './starfire.js';
import {resonance} from './resonance.js';
import {HEROES} from './moves.js';
import {rand,PI,TAU,clamp,mix,hypot,max,min,abs,cos,sin,Vector3} from './render.js';
import {ground,relic} from './world.js';
import {distance,bearing,wrap} from './game.js';
import {canvas,sunDisc} from './art.js';
const R=rand(7355);
function blaze(){
 let c=canvas(128),g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,'#ffffda');gr.addColorStop(.08,'#fff4a9de');gr.addColorStop(.2,'#ffbc5196');gr.addColorStop(.43,'#ff7b203b');gr.addColorStop(1,'#e8460400');
 g.fillStyle=gr;g.fillRect(0,0,128,128);return c
}
export class Effects{
 constructor(ctx,world){this.c=ctx;this.world=world;this.flare=blaze();this.embers=Array.from({length:200},()=>[R(),R(),R(),R()]);this.reset()}
 reset(){this.particles=[];this.numbers=[];this.trails=new Map();this.burst=null;this.hitIndex=0;this.rings=[]}
 hit(e,n,critical,heavy){
  // Spread successive damage numbers to either side of the lock reticle.
  this.numbers.push({x:e.x,z:e.z,y:ground(e.z)+e.height+(e.kind===2?(critical?2.91:3.83):2.28),n,critical,heavy,
   side:[-.44,.45,0][this.hitIndex++%3],life:.83})
 }
 deflect(p,parry=false){
  const shield=p.mesh.shield;
  const hit=shield.localToWorld(new Vector3(0,.03,.26));
  const sparks=parry?54:17;
  for(let i=0;i<sparks;i++){
   const a=i*TAU/sparks,r=(2.6+4*R())*(parry?1.25:.65),v=.4+2*R();
   this.particles.push({x:hit.x,y:hit.y,z:hit.z,
    vx:r*cos(a)*cos(p.yaw)+v*sin(p.yaw),vy:r*sin(a)+1.28,vz:r*cos(a)*sin(p.yaw)-v*cos(p.yaw),
    life:.14+.31*R(),size:.02+.023*R(),col:i%3?'#ffd879':'#fff5c2'})
  }
  this.trails.delete(p)
 }
 shatter(e){
  this.trails.delete(e);
  this.burst={x:e.x,y:ground(e.z)+2.51,z:e.z,age:0,shards:Array.from({length:32},(_,i)=>{
   const a=i*TAU/32,v=2.3+R()*4.6;
   return {x:cos(a),y:sin(a),v,z:R()*5-2.5,l:.1+.23*R(),d:.44+.34*R()}
  })};
  this.spark(e,0xffda76,48)
 }
 steel(point){
  for(let i=0;i<32;i++){
   const a=TAU*i/32,v=1.1+R()*5;
   this.particles.push({x:point.x,y:point.y,z:point.z,vx:cos(a)*v,vy:R()*7-2,vz:sin(a)*v,
    life:.14+R()*.29,col:i%3?'#ffb33b':'#fff9cb',size:.012+.035*R()})
  }
 }
 spark(e,col,count){
  const ink='#'+col.toString(16).padStart(6,'0');
  for(let j=0;j<count;j++){
   let a=R()*TAU,v=R()*4.45;
   this.particles.push({x:e.x,z:e.z,y:ground(e.z)+(e.height||0)+(e.kind===2?1.69:.86)*(.6+R()*.8),vx:sin(a)*v,vy:R()*5-1.08,vz:cos(a)*v,life:.16+R()*.49,col:ink,size:R()*.027+.009})
  }
 }
 // Draw in world space so a cast stays at the point of contact as the player turns.
 pulse(a,id,r){
  const origin={x:a.x,z:a.z};
  if(id===3){origin.x+=1.27*sin(a.yaw);origin.z-=1.27*cos(a.yaw)}
  this.rings.push({...origin,id,r,age:0,duration:id===2?.73:id===3?.42:.49});
  this.spark(origin,id===1?0xa9eaff:id===2?0x71ffd2:0xffc471,id===2?39:18)
 }
 cast(a,id){
  if(id===0&&a.mesh?.shield){
   const s=a.mesh.shield.getWorldPosition(new Vector3());
   for(let i=0;i<29;i++){
    const q=i*TAU/29;
    this.particles.push({x:s.x+.4*cos(q)*cos(a.yaw),y:s.y+.62*sin(q),z:s.z+.4*cos(q)*sin(a.yaw),
     vx:cos(q)*1.65,vy:1.71+sin(q),vz:sin(q)*1.54,life:.14+R()*.24,col:'#ffbf52',size:.026})
   }
  }else this.spark(a,HEROES[id].ink,23);
 }
 land(a){
  for(let j=0;j<19;j++){
   let h=TAU*j/19,v=.7+R()*2.49;
   this.particles.push({x:a.x,z:a.z,y:ground(a.z)+.05,vx:sin(h)*v,vy:R()*1.65,vz:cos(h)*v,life:.13+R()*.24,col:'#efc37f',size:.012+R()*.02})
  }
 }
 arcana(g,t,dt,path,project,H){
  const c=this.c;
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  const vertex=(a,r,h,origin)=>{
   const z=origin.z-r*cos(a);
   return [origin.x+r*sin(a),ground(z)+h,z]
  };
  const p=g.p;
  if(g.hero!==0&&p.act==='skill'&&p.age<p.wind&&p.hp){
   const u=p.age/p.wind;
   c.globalAlpha=clamp(u*2.4);
   for(let i=0;i<38;i++){
    const a=TAU*i/38+t*4,b=a+.142;
    const on=(a,r)=>vertex(a,r,.105+.41*u,p);
    path([on(a,1.04+.37*u),on(b,1.04+.37*u)],g.spec.color,1.72);
    if(i%2===0)path([on(a,1.09+.37*u),on(b,1.09+.37*u),on(a+.07,1.33+.37*u)],g.spec.color,1,true)
   }
  }
  for(const r of this.rings){
   const u=clamp(r.age/r.duration),green=r.id===2,frost=r.id===1;
   const color=green?'#6ffff0':frost?'#85daff':'#ffac47';
   const tint=green?'#27ffad44':frost?'#4cb3ff5b':'#ff671942';
   const rad=.41+(r.r-.41)*(1-(1-u)**3);
   const point=(a,k=1,y=0)=>vertex(a,rad*k,(r.id===0?.64+.3*sin(a*2+u*5):.075)+y,r);
   c.globalAlpha=clamp((1-u)*1.53);
   for(let i=0;i<64;i++){
    const a=TAU*i/64+u*.56,b=a+TAU/64;
    const w=(.075+.07*sin(a*3+u*5))*(1-u);
    path([point(a),point(b),point(b,.78+w),point(a,.78+w)],tint,1,true);
    path([point(a),point(b)],color,1+(1-u)*2.5);
    if(i%2===0){
     const h=(green?1.4:.52)*(1-u)*(.31+.68*cos(7*a)**2);
     path([point(a,.98),point(a+.06,1,h),point(a+.22,.96)],tint,1,true);
     path([point(a,.963),point(a+.054,.997,h*.68)],color,1.1)
    }
    if(i%4===0){
     const mid=a+.135;
     path([point(a,.88),point(mid,.936),point(a+.27,.88),point(mid,.67),point(a,.88)],color,1.25)
    }
   }
   r.age+=dt
  }
  this.rings=this.rings.filter(r=>r.age<r.duration);
  if(p.drawing)edgeLight(c,p,path,t,g.spec.color);
  for(const m of g.moons){
   if(m.edge){edgeWave(c,m,path);continue}
   c.globalAlpha=clamp((.81-m.age)*6);
   const pt=(u,k=0)=>[
    m.x+sin(m.yaw)*(.46-1.06*u*u-k)+cos(m.yaw)*u*1.51,
    ground(m.z)+1.18+u*.45+.096*sin(m.age*11),
    m.z-cos(m.yaw)*(.46-1.06*u*u-k)+sin(m.yaw)*u*1.51
   ];
   for(let i=-16;i<16;i++){
    let a=i/16,b=a+.0625;
    path([pt(a),pt(b),pt(b,.59*(1-b*b)),pt(a,.59*(1-a*a))],'#58cdff99',1,true);
    path([pt(a),pt(b)],'#9edaff60',10);path([pt(a),pt(b)],'#e3fbff',2.8);
    if(i%2===0)path([pt(a,.11),pt(b,.12),pt(a,.6+cos(a*9)**2)],'#79c1ff4e',1,true)
   }
  }
  if(p.ward>0&&p.hp){
   const phase=t*1.2,c0='#7ffac4';
   for(let i=0;i<32;i++){
    const a=TAU*i/32+phase,b=a+TAU/32,h=.41+.11*sin(a*4-t),pt=(a,h,r=.95)=>vertex(a,r,h+p.height,p);
    c.globalAlpha=clamp(p.ward*2)*.8;
    path([pt(a,.14),pt(b,.14)],c0,1.27);
    if(i%4===0){
     path([pt(a,h+.61),pt(a+.14,h+.12),pt(a,h-.15),pt(a-.14,h+.12),pt(a,h+.61)],c0,1.46);
     path([pt(a,h+.35),pt(a+.07,h+.12),pt(a,h),pt(a-.07,h+.12)],'#4efba588',1,true)
    }
   }
  }
  c.restore()
 }
 draw(cam,g,render,t,dt){
  const c=this.c,W=c.canvas.width,H=c.canvas.height;
  const project=(x,y,z)=>{const p=cam.project(x,y,z);p.x*=W;p.y*=H;return p};
  const ok=(p,d=0)=>p.z>.23&&p.x>-d&&p.y>-d&&p.x<W+d&&p.y<H+d;
  const glow=(x,y,size,opacity=1)=>{c.globalAlpha=clamp(opacity);c.drawImage(this.flare,x-size,y-size,size*2,size*2);c.globalAlpha=1};
  c.clearRect(0,0,W,H);
  c.globalCompositeOperation='lighter';
  const sun=sunDisc(cam,W,H),hot=g.boss.phase===2;
  if(sun.x>-sun.r&&sun.x<W+sun.r&&sun.y>-sun.r){
   const v=hot?.16:.27;
   glow(sun.x,sun.y,sun.r*4.6,v);
   c.save();c.translate(sun.x,sun.y);c.rotate(.53);
   const ray=c.createLinearGradient(0,0,0,H*.72);
   ray.addColorStop(0,hot?'#ff5b192c':'#ffdf9131');ray.addColorStop(1,'#ffaf4200');
   c.fillStyle=ray;
   for(let i=0;i<10;i++){
    const l=(i*.2-1)*sun.r,shift=H*(i*.064-.28),w=.003+.04*cos(i*22.47)**6;
    c.globalAlpha=.47+.16*sin(i*17+t*.72);
    c.beginPath();c.moveTo(l,0);c.lineTo(l+shift,H*.72);c.lineTo(l+shift+H*w,H*.72);c.lineTo(l+H*w*.26,0);c.fill()
   }
   c.restore()
  }
  if(g.p.mesh.shield?.visible&&g.p.hp>0){
   const s=g.p.mesh.shield,v=s.localToWorld(new Vector3(0,.028,.275));
   const point=project(v.x,v.y,v.z),kick=g.p.blockKick;
   if(ok(point)){
    const size=H*cam.f/point.z;
    const M=s.matrixWorld.elements;
    const faceVisible=(cam.x-v.x)*M[8]+(cam.y-v.y)*M[9]+(cam.z-v.z)*M[10]>0;
    if(faceVisible&&!g.p.blocking&&!g.cue)glow(point.x,point.y,size*.115,.38+.15*sin(t*3));
    if(kick>0){
     glow(point.x,point.y,size*.65,kick);
     c.save();c.translate(point.x,point.y);c.rotate(-.31);c.scale(1,.055);
     glow(0,0,size*1.44,kick);c.restore()
    }
   }
  }
  if(g.inBoss&&g.boss.hp>0){
   const e=g.boss,v=new Vector3();
   for(const seal of e.mesh.seals)if(seal.visible){
    v.setFromMatrixPosition(seal.matrixWorld);
    const p=project(v.x,v.y,v.z);if(ok(p))glow(p.x,p.y,H*.46/p.z,.73+.13*cos(4*t+v.x*10))
   }
   if(hot&&e.act!=='broken'&&e.act!=='parried'){
    v.setFromMatrixPosition(e.mesh.head.matrixWorld);
    const p=project(v.x,v.y,v.z);
    if(ok(p)){glow(p.x,p.y,H*1.3/p.z,.69);c.save();c.translate(p.x,p.y);c.scale(1,.14);glow(0,0,H*.79/p.z,.91);c.restore()}
   }
  }
  for(let f of this.world.fires){
   let p=project(f.x,f.y,f.z);
   if(!ok(p,120)||p.z>37||hypot(cam.x-f.x,cam.z-f.z)<1.02)continue;
   if(render.occluded(p.x/W,p.y/H,p.z-.12)&&p.z>8)continue;
   let s=H*.5*cam.f*f.s/p.z;
   glow(p.x,p.y-s*.23,s*1.53,.72+.1*sin(t*4.5));glow(p.x,p.y-s*.13,s*.74,.88);
   for(let j=0;j<24;j++){
    let u=(j*.618+t*(.78+(j%7)*.108))%1;
    const x=p.x+(sin(j*15.8)*.39*(1-u)-u*u*.16+.064*sin(j+7*t+u*2))*s,y=p.y-u*(.52+.4*cos(j*7.1)**2)*s;
    glow(x,y,s*(.21-u*.17),.92-u*.44);
    if(j%2===0){
     c.fillStyle='rgba(255,178,41,'+((1-u)*.59)+')';
     c.beginPath();c.moveTo(x-.055*s*(1-u),y);c.quadraticCurveTo(x+.035*s,y-.1*s,x-.05*s,y-.26*s*(1-u));c.lineTo(x+.06*s*(1-u),y);c.fill()
    }
   }
   for(let j=0;j<21;j++){
    let u=(j*.163+t*.47)%1,x=p.x+s*(.48*sin(12*j+t*.41)-u*u*.62),y=p.y-(u*1.61+.18)*s;glow(x,y,max(1,.041*s),1-u)
   }
  }
  if(!g.relic){
   let p=project(relic.x,1.2+.09*sin(2.65*t),relic.z);if(ok(p)){
    let s=H*.45/p.z;glow(p.x,p.y,s*1.72,.48);
    c.fillStyle='#abfff5';c.globalAlpha=.27;c.fillRect(p.x-.027*s,p.y-1.9*s,.054*s,2.61*s);c.globalAlpha=1
   }
  }
  for(const [a,b,d,r] of this.embers){
   let u=(a+10-(t*(.0038+r*.022))%1-cam.yaw*.124)%1,v=(b+10-(t*(.009+r*.031))%1+.034*sin(t*1.45+a*100)+cam.pitch*.59)%1;
   const x=W*u,y=v*H,size=H*(.00054+.0011*d),opacity=clamp(.29+.42*sin(b*10+t*1.81)+.32*d);
   if(d>.59)glow(x,y,size*5,opacity*.68);
   c.fillStyle='rgba(255,'+(hot?107:190)+',68,'+opacity+')';c.fillRect(x,y,size*(.76+2*r),size)
  }
  c.globalCompositeOperation='source-over';
  // Wind-driven leaves at different depths move with the world, not the camera.
  for(let i=0;i<85;i++){
   const [u,v,w,r]=this.embers[i],z=w*71-22;
   const x=((u*25+2*t*(.41+.48*r))%25)-12.5+.6*cos(2*t+v*24);
   const y=ground(z)+9.2*((v+1-(t*(.069+.032*r))%1)%1);
   const p=project(x,y,z);if(!ok(p)||p.z<1.8||p.z>24||render.occluded(p.x/W,p.y/H,p.z))continue;
   const h=clamp(H*(.023+.024*r)/p.z,1,13),f=sin(i+t*3.6);
   c.save();c.translate(p.x,p.y);c.rotate(1.9*f+i);c.globalAlpha=.83*clamp(1-(p.z-13)/11);
   c.fillStyle=f<0?'#ae5119':hot?'#ff7d27':'#ffca60';c.beginPath();
   c.moveTo(-h,0);c.lineTo(0,-h*.49*f);c.lineTo(h,h*.19);c.lineTo(0,h*.28*f);c.fill();c.restore()
  }
  const path=(list,ink,lw,fill=false)=>{
   const pts=list.map(pt=>project(...pt));if(pts.some(p=>p.z<.2))return;
   c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);
   if(fill){c.fillStyle=ink;c.fill()}else{c.strokeStyle=ink;c.lineWidth=lw;c.stroke()}
  };
  this.arcana(g,t,dt,path,project,H);
  if(g.cue&&!g.cue.wings)resonance(c,g,cam,project,path);
  starfireEffects(c,g,cam,project,path,t);
  if(g.finale)sealEffects(c,g,cam,project,path,t);
  const burst=this.burst;
  if(burst){
   const u=burst.age,k=1-Math.pow(1-clamp(u/.64),3),p=project(burst.x,burst.y,burst.z);
   c.globalCompositeOperation='lighter';
   if(ok(p)){
    const s=H*cam.f*.5/p.z;
    glow(p.x,p.y,3.75*s,1-u*3.7);
    c.save();c.translate(p.x,p.y);c.scale(1,.033);glow(0,0,5.1*s,1-u*4.3);c.restore();
    for(const h of burst.shards){
     let v=clamp(u/h.d),r=.55+h.v*(v-.49*v*v),w=(1-v)*h.l*s;
     const x=p.x+s*(h.x*r+h.z*u*.4),y=p.y+s*(-h.y*r+3.7*u*u);
     c.save();c.translate(x,y);c.rotate(Math.atan2(h.y,-h.x)+h.z*u);c.globalAlpha=1-v*v;
     c.fillStyle=h.z>0?'#ffebaa':'#ff9e47';c.beginPath();c.moveTo(-w,0);c.lineTo(.72*w,-.16*w);c.lineTo(1.6*w,.1*w);c.lineTo(.21*w,.17*w);c.fill();c.restore()
    }
   }
   c.globalAlpha=(1-k)*.92;
   for(let i=0;i<32;i++){
    const a=i*TAU/32,b=a+TAU/32,pt=(a,r)=>[burst.x+r*cos(a),burst.y-2.38,burst.z+r*sin(a)];
    path([pt(a,1+3*k),pt(b,1+3*k),pt(b,.69+3*k),pt(a,.69+3*k)],'#ffb54f',1,true)
   }
   c.globalCompositeOperation='source-over';c.globalAlpha=1;
   burst.age+=dt;if(burst.age>.81)this.burst=null
  }
  for(const e of g.foes){
   if(g.cue||!e.hp||!e.aggro||!e.wind||e.impact)continue;
   // The visual cue stays on the moving actor, with no footprint on the floor.
   const v=clamp(e.age/e.wind);
   const p=project(e.x,ground(e.z)+e.height+(e.kind===2?2.72:1.60),e.z);
   if(ok(p)){c.globalCompositeOperation='lighter';glow(p.x,p.y,H*.59*v/p.z,.69);c.globalCompositeOperation='source-over'}
  }
  for(let w of g.waves){
   c.globalCompositeOperation='lighter';
   for(let j=0;j<84;j++){
    const a=TAU*j/84,b=a+TAU/84,pt=(a,r,h)=>[w.x+sin(a)*r,1.13+h,w.z-cos(a)*r];
    path([pt(a,w.r,0),pt(b,w.r,0)],'#ffc44d',3.5);
    path([pt(a,w.r,.06),pt(b,w.r,.06),pt(b,w.r-.3,.54),pt(a,w.r-.3,.26+.17*sin(9*a+t*6))],'#ffbd4557',0,true)
   }c.globalCompositeOperation='source-over'
  }
  for(let a of [g.p,...g.foes]){
   let trail=this.trails.get(a)||[];
   const active=a.act==='skill'||(a===g.p&&!!g.cue),spin=a.moveSet?.pose==='spin',hue=a.act==='reap'?'#49e0c7':a.act==='rift'?'#bd86fb':a.kind?'#ff673d':a.moveSet?.pose==='comet'?'#55eaff':g.spec.color;
   const swipe=active&&spin||abs(a.age-a.wind)<(spin?.235:.165);
   if(a.hp&&a.wind&&!a.drawing&&a.act!=='drink'&&swipe&&(!g.cue||a===g.p)){
    const tip=a.mesh.tip.getWorldPosition(new Vector3());
    const base=a.mesh.weapon.getWorldPosition(new Vector3());
    trail.unshift({p:[tip.x,tip.y,tip.z],h:[base.x,base.y,base.z],life:active?.24:.16});
    let q=project(tip.x,tip.y,tip.z);if(ok(q))glow(q.x,q.y,H*.47/q.z,.84)
   }
   c.globalCompositeOperation='lighter';
   for(let j=0;j<trail.length;j++){
    const q=trail[j];q.life-=dt;if(j===0)continue;
    c.globalAlpha=clamp(q.life/.16);
    const prev=trail[j-1];
    const inside=(v,r)=>v.p.map((n,k)=>mix(v.h[k],n,r));
    path([prev.p,q.p,inside(q,.45),inside(prev,.45)],hue+(active?'69':'39'),1,true);
    path([prev.p,q.p,inside(q,.83),inside(prev,.83)],hue+'4f',1,true);
    path([prev.p,q.p],hue,active?6:3);
    path([inside(prev,.96),inside(q,.96)],a.kind?'#ffcca1':'#fff7df',1.21)
   }
   c.globalAlpha=1;c.globalCompositeOperation='source-over';this.trails.set(a,trail.filter(q=>q.life>0))
  }
  c.globalCompositeOperation='lighter';
  for(let o of this.particles){
   o.life-=dt;let a=project(o.x,o.y,o.z);
   o.x+=dt*o.vx;o.y+=dt*o.vy;o.vy-=dt*8;o.z+=dt*o.vz;
   if(!ok(a))continue;
   let b=project(o.x,o.y,o.z),s=clamp(H*o.size/a.z,1,6);
   c.globalAlpha=clamp(o.life*3.5);c.strokeStyle=o.col;c.lineWidth=s;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();glow(a.x,a.y,s*3,o.life*1.56)
  }
  this.particles=this.particles.filter(o=>o.life>0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  for(const e of g.foes){
   if(e.hp<=0)continue;
   const boss=e.kind===2;
   if(!g.cue&&!boss&&(e.aggro||g.lock===e||e.hp<e.max&&distance(g.p,e)<11)){
    const pos=project(e.x,ground(e.z)+2.39,e.z);
    if(ok(pos)){
     let w=clamp(W*.092,69,151),x=pos.x-w*.5;
     c.fillStyle='#190f0eeb';c.fillRect(x-2,pos.y-2,w+4,8);c.fillStyle='#cb4731';c.fillRect(x,pos.y,w*e.hp/e.max,4);
     c.fillStyle='#f6cc81';c.fillRect(x,pos.y,w*e.hp/e.max,1)
    }
   }
   if(!g.cue&&g.lock===e){
    const open=e.act==='broken'||e.act==='parried',h=open?(e.act==='parried'?.48:1)*clamp(e.age/.26)*clamp((e.dur-e.age)/.28):0;
    let p=project(e.x,ground(e.z)+e.height+(boss?2.36-.83*h:1.43),e.z);
    if(ok(p)){
     if(open){
      c.globalCompositeOperation='lighter';glow(p.x,p.y,H*(.83+.14*sin(13*t))/p.z,.97);c.globalCompositeOperation='source-over';
      c.strokeStyle='#ffe394';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,20,-PI*.5,TAU*(1-e.age/e.dur)-PI*.5);c.stroke()
     }
     c.save();c.translate(p.x,p.y);c.rotate(PI/4);c.shadowColor='#100b05';c.shadowBlur=5;c.strokeStyle='#fff8e0';c.lineWidth=1.6;
     c.strokeRect(-8,-8,16,16);c.fillStyle='#ffefa7';c.fillRect(-3,-3,6,6);c.restore()
    }
   }
  }
  for(let o of this.numbers){
   o.life-=dt;o.y+=dt*.97;let p=project(o.x,o.y,o.z);if(!ok(p))continue;
   const scale=1+.28*Math.sin(PI*clamp((.83-o.life)*6.3)),size=clamp(H*(o.critical?.043:o.heavy?.038:.032),19,54);
   let x=p.x+o.side*size*2.8,y=max(size+2,p.y-14);
   if(g.cue){
    if(g.cue.finisher)x=W*(g.cue.side>0?.78:.22);
    x=clamp(x,size*1.6,W-size*1.6);
    y=clamp(y,max(H*.227,size*1.2),H*.78)
   }else if(burst&&y<H*.23&&abs(x-W*.5)<W*.15){x=W*(x<W*.5?.34:.66);y=max(y,H*.16)}
   c.save();c.translate(x,y);c.scale(scale,scale);
   c.font='bold '+size+'px Georgia';c.textAlign='center';c.fillStyle=o.critical?'#fff29a':'#ffe8c0';c.globalAlpha=clamp(o.life*4);
   c.strokeStyle='#31150ede';c.lineWidth=max(2,size*.1);c.strokeText(o.n,0,0);
   c.shadowColor=o.critical?'#ff842a':'#301308';c.shadowBlur=o.critical?9:5;c.fillText(o.n,0,0);c.restore()
  }this.numbers=this.numbers.filter(o=>o.life>0)
 }
}
export function compass(c,g){
 const W=c.canvas.width,H=c.canvas.height;
 c.clearRect(0,0,W,H);c.save();c.translate(W/2,0);c.shadowColor='#261511';c.shadowBlur=4;
 const b=c.createLinearGradient(-W/2,0,W/2,0);b.addColorStop(0,'#fff0c800');b.addColorStop(.28,'#ffe9b3bb');b.addColorStop(.72,'#ffe9b3bb');b.addColorStop(1,'#fff0c800');
 c.fillStyle=b;c.fillRect(-W*.5,54,W,2);c.font='28px Georgia';c.textAlign='center';
 for(let i=0;i<32;i++){
  const x=wrap(i*TAU/32-g.yaw)*W/2.48;if(abs(x)>W*.5)continue;
  c.globalAlpha=clamp((W*.5-abs(x))*.019);const h=i%4?8:17;
  c.fillStyle='#fff2ca';c.fillRect(x-1,54-h,2,h);
  if(i%8===0)c.fillText('NESW'[i/8],x,30)
 }
 c.globalAlpha=1;
 const xx=clamp(wrap(bearing(g.p,g.boss)-g.yaw)*W/2.48,-W*.455,W*.455);
 c.translate(xx,54);c.rotate(PI/4);c.fillStyle='#ebb663';c.strokeStyle='#fff2c3';c.lineWidth=2.5;
 c.fillRect(-6,-6,12,12);c.strokeRect(-10,-10,20,20);c.restore()
}
