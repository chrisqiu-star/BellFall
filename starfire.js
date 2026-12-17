import {sin,cos,PI,TAU,abs,clamp,max,min,mix,Vector3} from './render.js';
import {ground} from './world.js';
import {STARFIRE,WINGS,SENTINEL} from './moves.js';
import {smooth,envelope} from './choreography.js';

const strip=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count,i));
const hot='#fff6c2',gold='#ffb73d',ice='#b0faff';
function frame(a){
 const u=cos(a.yaw),v=sin(a.yaw);
 return (right,height,forward)=>{
  const z=a.z+v*right-u*forward;
  return [a.x+u*right+v*forward,ground(z)+height,z]
 }
}

// Blade, projectile, feathers and scorch marks share the gameplay projection.
// Use the cast origin even after the knight turns away or starts a dodge.
export function starfireEffects(c,g,cam,project,path,clock){
 const p=g.p,ready=g.hero===0&&p.act==='stance',art=g.hero===0&&p.act==='skill';
 const foe=g.boss,enemyCast=!g.cue&&foe.hp&&SENTINEL[foe.act];
 if(!ready&&!art&&!g.cue?.wings&&!g.arts.length&&!enemyCast&&!g.blades.length)return;
 const {width:W,height:H}=c.canvas,S=clamp(H/850,.68,2.1);
 c.save();c.lineCap='round';c.lineJoin='round';
 const add=()=>c.globalCompositeOperation='lighter';
 const paint=()=>c.globalCompositeOperation='source-over';
 const alpha=k=>c.globalAlpha=clamp(k);
 function mist(pos,r,color,intensity){
  const v=project(...pos);
  if(v.z<.5||intensity<=0||r<=0)return;
  const radius=min(H*.89,r*H*cam.f*.5/v.z);
  if(v.x< -radius||v.x>W+radius||v.y< -radius||v.y>H+radius)return;
  const glow=c.createRadialGradient(v.x,v.y,0,v.x,v.y,radius);
  glow.addColorStop(0,color);glow.addColorStop(.17,color+'a1');glow.addColorStop(.51,color+'35');glow.addColorStop(1,color+'00');
  alpha(intensity);c.fillStyle=glow;c.fillRect(v.x-radius,v.y-radius,radius*2,radius*2)
 }
 function line(pts,ink,w=1,shine=0){
  if(shine)path(pts,ink+'31',(w+shine)*S);
  path(pts,ink,w*S)
 }
 function star(pt,r,ink,k){
  const v=project(...pt);
  if(v.z<.6)return;
  const L=min(H*.14,H*r*cam.f/(2*v.z));
  c.save();c.translate(v.x,v.y);c.rotate(-.27);
  alpha(k);c.fillStyle=ink;c.beginPath();
  for(let i=0;i<8;i++){
   const a=i*PI/4,f=L*(i%2?.12:i%4?1:.69);
   c.lineTo(f*cos(a),f*sin(a))
  }
  c.closePath();c.fill();c.restore()
 }
 // The two seals use the vertical plane normal to the cast, not the viewport.
 // The empty centre keeps the target and the knight's hands visible.
 function seal(F,h,z,r,t,k,sun=false){
  if(k<.015)return;
  const n=sun?16:10,ink=sun?gold:ice,shade=sun?'#d46e15':'#3769ff';
  const Q=(a,d)=>F(r*d*sin(a),h+r*d*cos(a),z);
  const rot=t*(sun?.58:-1.83);
  paint();alpha(.61*k);
  const rim=strip(76,u=>Q(u*TAU,1.037));
  path(rim.concat(strip(76,u=>Q(-u*TAU,.88))),sun?'#592616aa':'#10206bca',0,true);
  add();alpha(k*.86);
  for(const b of [.7,.885,1,1.037]){
   line(strip(76,u=>Q(u*TAU,b)),b===1?ink:shade,b===1?1.94:1,b===1?4:1)
  }
  for(let i=0;i<n;i++){
   const a=i*TAU/n+rot,d=PI/n;
   const major=i%2===0,spike=major?1.33:1.16;
   alpha(k*.87);
   line([Q(a-d*.74,1),Q(a,spike),Q(a+d*.74,1)],ink,1.03,2);
   path([Q(a-.029,1.02),Q(a,spike),Q(a+.029,1.02),Q(a,1.07)],ink+'aa',0,true);
   line([Q(a-d,.7),Q(a,.875),Q(a+d,.7)],ink,1.08);
   for(let j=-1;j<=1;j++){
    const b=a-rot*1.7+j*d*.55;
    line([Q(b,.91),Q(b,j?.94:.983)],ink,1.26)
   }
   if(major){
    star(Q(a,1),sun?.108:.091,ink,.98*k);
    if(sun){
     const L=1.45+sin(a*3.38+t*4)**2*.93;
     alpha(k*.24);path([Q(a-.034,1.11),Q(a,L),Q(a+.034,1.11)],gold,0,true)
    }
   }
  }
 }
 // Shards fly out from each contact, independent of the piercing head.
 function starBurst(F,b,t){
  const u=clamp((t-b.at)/.336),k=(1-u)**1.15;
  if(k<.007)return;
  const h=b.boss?1.6:1.08,R=(b.boss?2.87:1.92)*(1-(1-u)**2.8);
  const P=(a,r,z=0)=>F(b.across+r*cos(a),h+r*sin(a),b.d+z);
  const core=P(0,0);
  paint();mist(core,2.78,'#2525d7',k);
  add();mist(core,1.83,'#009bff',.94*k);
  alpha(k);
  line(strip(46,v=>P(v*TAU,R)),ice,1.65,6);
  for(let i=0;i<31;i++){
   const a=i*2.4,p=sin(7.14*i),s=.71+.64*p*p,d=R*s+.25,z=cos(i*13)*R*.65;
   const tip=P(a,d,z);
   alpha(.87*k);
   path([P(a-.031,d*.79,z),tip,P(a+.031,d*.75,z),P(a,d*.41,z*.68)],i%3?'#5cbfff':'#edeaff',0,true);
   if(i%5===0)star(tip,.093,ice,k)
  }
  // A horizontal flare and two twisting streams of stardust unfurl on hit.
  const pulse=smooth(u*8)*k;
  for(const side of [-1,1]){
   const wing=(q,w=0)=>F(b.across+side*q*R*1.42,
    h+(q*q-.31*q)*1.26+.22*sin(q*6-u*12)*q+w,b.d-q*q*1.32);
   const tail=strip(27,q=>wing(q)),edge=strip(27,q=>wing(1-q,.28*sin(PI*q)));
   paint();alpha(pulse*.71);
   path(tail.concat(edge),'#0759e3',0,true);
   add();alpha(pulse);
   line(tail,ice,2.37,8);line(edge,'#5aaaff',1.7,4);
   for(let j=1;j<=6;j++){
    const v=j/7;
    alpha(pulse*.84);
    path([wing(v),wing(v+.12,.18),wing(v+.23,.64*v),wing(v+.048,.15)],j%2?'#4fcaff':'#aeeaff',0,true);
    star(wing(v+.23,.64*v),.121,ice,pulse)
   }
  }
  alpha(pulse);line([P(PI,R*1.76),core,P(0,R*1.76)],ice,1.2,7);
  star(core,.87,'#ffffff',k)
 }
 // A streak of blue-white starlight, coiled vapour and a curved shock front.
 function comet(a){
  const m=STARFIRE.light,F=frame(a),d=a.distance,t=a.age,k=1-smooth((t-(m.range-1.5)/m.speed)/.18);
  for(const b of a.bursts)starBurst(F,b,t);
  const span=min(d-.64,12),front=1.26+.04*sin(t*16);
  const P=(u,f=0,o=0)=>F(u,front+u*.2+o,d-1.02*u*u-f);
  if(k<=0||d<.5)return;
  const tip=P(0);
  const ring=1-smooth((t-.042)/.375);
  seal(F,1.39,1.84,1.22+.53*smooth(t/.31),t,ring);
  // A refracting tunnel of detached fronts and a hot core down its axis.
  paint();mist(F(0,front,d-span*.38),2.54,'#11137d',k*.85);
  for(const [i,h] of [[0,0],[1,.12],[2,.24]]){
   if(t<h)continue;
   const v=t-h,r=.53+1.1*smooth(v/.24),z=1.73+h*m.speed+v*6.21;
   const W=(q,off=0)=>F(r*cos(q),front+r*sin(q),z+off+.23*sin(q+3*t));
   add();alpha(k*(1-smooth(v/.36))*.76);
   line(strip(40,u=>W(u*TAU)),i===0?ice:'#78cbff',1.38,4);
   for(let j=0;j<5;j++){
    const b=TAU*(j/5+.52*v);
    line(strip(8,u=>W(b+.69*u,.1)),ice,1.37)
   }
  }
  const wake=(u,s)=>F(.23*s*sin(PI*u)**.6,front+.04*cos(u*7),d-u*span);
  paint();alpha(.83*k);
  const tube=strip(22,u=>wake(u,-1)).concat(strip(22,u=>wake(1-u,1)));
  path(tube,'#326afa',0,true);
  const beam=strip(20,u=>wake(u,0));
  add();alpha(k);line(beam,'#3fa7ff',10,22);line(beam,'#c4ffff',3,6);
  paint();mist(tip,2.13,'#1f37e8',.99*k);
  for(let j=0;j<3;j++){
   const coil=(u,r=0)=>{
    const angle=TAU*j/3+13.1*u-14*t;
    const rad=.86*(.43+.74*sin(PI*u))*(1-.38*u)+r;
    return F(rad*cos(angle),front+rad*sin(angle),d-u*span)
   };
   const q=strip(24,u=>coil(u));
   paint();alpha(k*.74);
   path(q.concat(strip(24,u=>coil(1-u,.19*u))),'#3651d6be',1,true);
   add();alpha(k*.69);line(q,j===0?ice:'#559dff',1.63,8)
  }
  const edge=strip(42,u=>P((u-.5)*2.6));
  paint();alpha(k*.86);
  path(edge.concat(strip(42,u=>P((.5-u)*2.6,1.2*sin(PI*u)))),'#134ec7cb',1,true);
  add();alpha(k);
  for(const [i,r] of [[0,1.29],[1,1.03],[2,.85]]){
   const row=strip(32,u=>P((u-.5)*2*r,.032*i,-.08*i));
   line(row,i?'#4fbfff':ice,i?1.6:3.2,8)
  }
  for(let i=0;i<36;i++){
   const u=(i*.618+t*2.17)%1,side=sin(13.4*i+u*2),lift=cos(6.4*i+2*u);
   const arc=v=>F(side*(.38+v*v),front+lift*(.29+v*.71),d-span*v);
   alpha(k*(1-u));line([arc(u),arc(u+.11)],i%3?'#69ecff':'#ffffff',1.42)
  }
  mist(tip,1.4,'#248eff',k);mist(tip,.74,'#76faff',k);
  for(let j=0;j<12;j++){
   const a=j*TAU/12+5*t,rad=.61+.15*cos(j*7);
   const s=(q,r=.17)=>F((rad+r*q)*cos(a+q*.25),front+(rad+r*q)*sin(a+q*.25),d-.23+.71*q);
   alpha(k);path([s(0),s(-.62,.06),s(-1),s(-.62,.34)],j%2?ice:'#5aaaff',0,true);
   if(j%3===0)star(s(0),.133,'#ffffff',k)
  }
  star(tip,.82,ice,k);alpha(k*.94);line([P(-1.04),tip,P(1.04)],'#efffff',1.85,3);
  mist(F(0,.04,d),1.89,'#2389ff',.46*k)
 }
 function sweepFire(a){
  const F=frame(a),m=STARFIRE.heavy,elapsed=a.age;
  const u=clamp((elapsed+.08)/.46),k=1-smooth((elapsed-.13)/.48);
  const take=smooth((elapsed+.08)/.179),sweep=m.arc;
  const R=1.16+m.range*(1-(1-u)**2.71)-u*1.16;
  const at=(angle,r,y)=>F(sin(angle)*r,y,cos(angle)*r);
  const A=v=>sweep*(1-2*v*take);
  if(k>0){
   const P=(v,f=0,h=0)=>{
    const q=A(v),r=R*(.98+.02*sin(11*q+elapsed*7));
    return at(q,r-f,.86-.27*sin(q)+h+.089*sin(6*q+elapsed*17))
   };
   // Draw the translucent blade as a single surface so there are no seams.
   const rim=strip(80,v=>P(v)),inside=strip(80,u=>{
    const v=1-u,w=(.11+sin(PI*v))*.94;
    return P(v,w,-.32*w)
   });
   paint();alpha(.75*k);
   path(rim.concat(inside),'#fc531392',0,true);
   for(let i=0;i<62;i++){
    const v=i/62,b=v+1/62,waist=(.35+sin(PI*v))*.84;
    const e=P(v),f=P(b);
    const flicker=(.21+sin(i*21.2+elapsed*21)**2*.58+.42*sin(8*v+elapsed*4)**2)*waist;
    path([e,P(b+.014,.37,flicker*.52),P(b+.045,.82,flicker),P(b,.16,flicker*.34),f],
     i%3?'#ff7312c9':'#ff4c04cb',0,true)
   }
   add();alpha(k);
   for(let j=0;j<4;j++)line(strip(62,v=>P(v,j*.08,-.052*j)),j===0?hot:j===1?gold:'#ff641b',j===0?3.6:1.6,8-j);
   for(let j=0;j<47;j++){
    const v=(j+.5)/47,fl=.31+.63*sin(j*13+elapsed*27)**2;
    alpha(.94*k);
    path([P(v-.018),P(v+.021,.43,fl*.79),P(v+.012)],j%3?'#ff9c3b98':'#ffdd76a8',0,true);
    line([P(v),P(v+.015,.22,.24*fl)],gold,1.5);
    if(j%4===1)mist(P(v),1.01,'#ff700e',.55*k)
   }
   for(let i=0;i<57;i++){
    const v=(i*.618)%1,sp=sin(i*16.27)**2,ang=A(v);
    const ember=time=>at(ang+.13*time,R*(.68+sp*.38)-.9*time,1+time*(3+sp*3)-4.3*time*time);
    alpha(k*(.58+.42*sp));line([ember(u),ember(u+.045)],i%3?gold:hot,1.46,2)
   }
  }
 }
 // The dive slices a vertical crescent through the arena. Fissures and
 // falling plumes keep their world positions after the player can move again.
 function sunfall(a,F){
  const t=a.age-WINGS.wind;
  if(t<-.184)return;
  const strike=clamp((t+.184)/.244),d=a.targetDistance;
  const swing=smooth(strike),brightness=smooth(strike*2.3)*(1-smooth((t-.014)/.33));
  if(brightness>.01){
   const A=(v,off=0)=>{
    const q=2.08-2.52*swing*v,r=(1.1+2.13*swing)*(.34+.66*v)-off;
    return F(-.09,1.34+sin(q)*r+.68*(1-v),.33+cos(q)*r+2.6*max(t,0))
   };
   const edge=strip(33,v=>A(v)),belt=strip(33,v=>A(1-v,.89*sin(PI*v)**.64));
   paint();alpha(.86*brightness);path(edge.concat(belt),'#ff6424',0,true);
   add();alpha(brightness);line(edge,hot,4.2,17);
   line(strip(30,v=>A(v,.17)),gold,1.72,6);
   mist(A(1),1.93,'#ffa12b',brightness*.87)
  }
  if(t<0)return;
  const travel=smooth(t/.31),heat=(1-smooth((t-.25)/1.38));
  const fire=1-smooth((t-.064)/.55);
  const beam=clamp(d,1.7,9),grounded=F(0,.21,beam);
  // Cut a bright path along the bridge, with a sharp overexposed lip.
  const L=2+8*travel,centre=strip(14,(q,i)=>F(.104*sin(i*17),.074,1.09+q*L));
  paint();alpha(heat*.75);line(centre,'#602206',10);
  add();alpha(.9*heat);line(centre,gold,3,9);
  for(let j=-6;j<=6;j++){
   const q=j*.235+.041*sin(16*j),r=min(L,3.9+5.4*sin(j*8.9)**2);
   const vein=strip(12,(v,i)=>{
    const h=q+.134*sin(i*20+j)*(.5+.5*v),R=1.24+v*r;
    return F(R*sin(h),.058,R*cos(h))
   });
   paint();alpha(heat*.78);line(vein,'#852c0c',4.2);
   add();alpha(heat*(.66+.22*cos(j+t*13)));line(vein,gold,1.37,4);
   if(heat>.35)mist(vein[10],.72,'#ff671a',heat*.6)
  }
  if(fire>.002){
   // An incandescent, travelling slice, followed by the impact column.
   const head=1.2+travel*8.45;
   const edge=(q,back=0)=>F(.05*sin(PI*q),.065+q*6.2,head+sin(PI*q)*1.47-q*2.21-back);
   const rim=strip(34,u=>edge(u));
   paint();alpha(fire*.81);
   path(rim.concat(strip(34,u=>edge(1-u,1.53*sin(PI*u)))),'#ff5e12',0,true);
   add();alpha(fire);
   line(rim,hot,3.64,14);line(strip(31,u=>edge(u,.18)),gold,2,6);
   for(let i=-3;i<=3;i++){
    const r=i===0?0:Math.sign(i)*(1.58+.79*abs(i));
    const z=beam-.55*abs(i)+.81*sin(9*i),delay=abs(i)*.045;
    const u=clamp((t-delay)/.52),k=smooth((u+.035)*7)*(1-smooth((u-.21)/.77));
    if(t<delay||k<.005)continue;
    const h=(i?3.9+.79*cos(i*27):8.6)*(.62+.38*smooth(u*4));
    const P=(x,y)=>F(r+x+.126*i*y,.059+h*y,max(1.22,z));
    // Asymmetric tongues surround a narrow white-hot spine.
    paint();alpha(.78*k);
    for(let j=0;j<9;j++){
     const x=sin(j*17+i)*.67*(1-.58*u),w=(.11+.053*cos(i+j))*(1-u),tip=.2+.65*sin(j*7+i+t*8)**2;
     path([P(x-w,0),P(x-w*.67,.24*tip),P(x*.71,tip*.61),P(x+.18*sin(t*9+j),tip),P(x+w,.35*tip),P(x+w,0)],j%2?'#e5420adb':'#ff9111cf',0,true)
    }
    add();alpha(k);
    line([P(0,0),P(0,1)],gold,i?2:5,11);
    path([P(-.18,0),P(.0,.94),P(.21,0)],hot+'ad',0,true);
    mist(P(0,.18),i?1.41:2.67,'#ff7812',.92*k);
    star(P(0,.08),i?.21:.81,hot,k)
   }
   mist(grounded,2.48,'#ff9e40',fire*.86)
  }
  // Hot pieces travel outward, loft, then fall under gravity.
  add();
  for(let i=0;i<52;i++){
   const u=clamp((t-.006*(i%22))/1.42),side=sin(i*17.8),speed=.4+.6*sin(i*7.1)**2;
   const k=smooth(u*12)*(1-smooth((u-.36)/.61));
   if(k<=0)continue;
   const plume=(v,w=0)=>F(side*(.6+6.2*v*speed)+w+.23*sin(v*7+i),
    .18+v*(7.5+9*speed)-v*v*15.53,1.39+5.44*speed+1.72*v*cos(i));
   const q=plume(u);
   if(q[1]<ground(q[2]))continue;
   alpha(k*.88);
   if(i%3===0){
    path([q,plume(u+.035,.075),plume(u+.083),plume(u+.024,-.043)],gold,0,true)
   }
   line([q,plume(u+.058)],i%3?gold:hot,1.24,2)
  }
 }
 // The feathers grow from the two shoulder sockets. Each plume has a warm
 // core, a burned edge and a central filament that frays as it dissolves.
 function wings(a){
  const t=a.age,F=frame(a),w=WINGS.wind,after=max(0,t-w);
  const flare=smooth((t-.09)/.29),rise=smooth((t-.16)/.34),fade=1-smooth((t-.59)/.64);
  const drop=smooth((t-.44)/.37);
  const dim=envelope(t,.24,.32,1.01)*(.59-.38*smooth((t-w+.05)/.19));
  paint();alpha(dim);
  const center=project(...F(0,1.7,0));
  const dusk=c.createRadialGradient(center.x,center.y,0,center.x,center.y,H*.54);
  dusk.addColorStop(0,'#11081c42');dusk.addColorStop(.53,'#11081cda');dusk.addColorStop(1,'#11081c');
  c.fillStyle=dusk;c.fillRect(0,0,W,H);
  const altitude=a.height||0;
  const aura=flare*(1-smooth((t-.482)/.351));
  const radius=1.69+flare*.71+drop*1.07;
  seal(F,2.11+altitude,1.39,radius,t,aura*.85,true);
  for(const sign of [-1,1]){
   const wing=(x,y,z)=>F(sign*(.34+1.19*x*flare),1.49+altitude+(y-.19)*(.58+.51*rise)-.49*x*drop+.19*drop,z);
   function feather(i,row){
    const u=i/10,order=1-u;
    const v=.37+.63*u;
    const curl=.074*sin(11*t+13*u);
    const gather=smooth((t-.093-order*.071)/.217);
    const spread=(row?.63:1)*gather;
    const endX=(.82+2.86*u+.23*sin(PI*u)+.17*sin(3*i))*spread;
    const endY=(-1.04+3.9*u+.179*sin(5*u)+curl)*spread;
    const x0=.036+.78*u,y0=-.145+1.21*u;
    const featherAt=(q,r=0)=>{
     const x=mix(x0,endX,q)+sin(q*PI)*.09;
     const y=mix(y0,endY,q)+sin(q*PI)*(.42*v-.36*order+curl)+r;
     return wing(x,y+.1*row,.06-x*.28+.07*row-.053*sin(i+q*4)+.57*drop*q)
    };
    const width=(.096+v*.139)*(row?.71:1);
    const spine=strip(9,q=>featherAt(q));
    const vane=strip(9,q=>featherAt(q,width*sin(q*PI)**.63));
    const under=strip(9,q=>featherAt(1-q,-width*sin(q*PI)**.83*(q<.38?.54:1)));
    const power=fade*gather*(1-.31*drop);
    if(power<=.001)return;
    paint();alpha(power*.93);
    path(vane.concat(under),i%2?'#da3508':'#f65b0d',0,true);
    path(spine.concat(under),i%2?'#ff991e':'#ffb329',0,true);
    add();alpha(power*.85);
    line(vane,gold,.88,2.6);line(spine,row?gold:hot,row?1.14:1.74,4.4);
    path([featherAt(.03),featherAt(.46,.065),featherAt(.88),featherAt(.46,-.042)],'#fff2a98e',0,true);
    for(const q of [.37,.59,.73]){
     line([featherAt(q),featherAt(q+.156,-width*.5),featherAt(q+.222,-width*.87)],'#ffe6a0',.79)
    }
    if(!row){
     mist(featherAt(.73),.68,'#fe560a',power*.49);
     const h=.09+.14*sin(23*i+16*t)**2;
     alpha(power*.78);
     path([featherAt(.82),featherAt(.94,.038),featherAt(1.04,h),featherAt(1),featherAt(.9,-.027)],'#ff9629',0,true)
    }
   }
   if(fade>0&&flare>0){
    add();mist(wing(1.84,1.47,-.6),2.27,'#ff580d',.49*fade*flare);
    for(let i=10;i>=0;i--)feather(i,0);
    for(let i=10;i>=0;i--)feather(i,1);
    add();alpha(fade*flare*.85);
    for(const j of [0,1])line(strip(24,u=>wing(u*1.4,1.07*sin(u*1.65)+.22*u-.04*j,.13-.25*u)),j?gold:hot,1.88,4);
    mist(wing(.99,1.1,-.32),1.54,'#ff740d',fade*flare*.52)
   }
   add();
   for(let i=0;i<69;i++){
    const q=(i*.618)%1,u=clamp((t-.03-.65*q)/1.57),r=sin(i*23.32)**2;
    const ember=v=>F(sign*(.39+q*3.24*flare+v*(r*2.9+.56)),1.31+q*2.11+v*(2+r*3)-4.21*v*v+.061*sin(i*16+t*7),-q+v*sin(i)*2.5);
    const k=clamp(u*14)*(1-u)**1.4;
    if(k<.02)continue;
    alpha(k);line([ember(u),ember(u+.018)],i%3?gold:hot,1+.61*r,2);
    if(i%5===1)star(ember(u),.09,gold,k)
   }
  }
  if(after<.25){
   const k=1-smooth(after/.25);
   add();
   for(let i=0;i<36;i++){
    const v=(i*.618+min(t,w)*2.8)%1,r=.46+(1-v)*2.31,angle=TAU*(i*.314+v*.24);
    const spark=h=>F((r+h)*sin(angle),.1+v*2.79-h,(r+h)*cos(angle));
    alpha(v*k);line([spark(0),spark(.14)],i%2?hot:gold,1.13,2)
   }
  }
  sunfall(a,F)
 }
 // Telegraph on the weapon and in the air. Only a released attack traces
 // the ground, so there is no advance footprint under the player.
 if(enemyCast){
  const F=frame(foe),t=foe.age-foe.wind,v=smooth(foe.age/foe.wind);
  const leap=foe.act==='vault',low=foe.act==='reap';
  const ink=leap?gold:low?'#71ffdb':'#bd93ff',base=leap?'#ff8621':low?'#18b5a3':'#6f24dc';
  if(!foe.impact&&foe.mesh){
   const a=foe.mesh.weapon.getWorldPosition(new Vector3()),b=foe.mesh.tip.getWorldPosition(new Vector3());
   const Q=(u)=>[mix(a.x,b.x,u),mix(a.y,b.y,u),mix(a.z,b.z,u)];
   paint();mist(Q(.76),1.54,base,v);
   add();alpha(v);line([Q(.23),Q(1)],ink,2.3,7);
   star(Q(1),.17+.29*smooth((t+.25)/.22),ink,.91*v);
   for(let i=0;i<18;i++){
    const u=(i*.618+foe.age*1.7)%1,angle=TAU*i/18+foe.age*4;
    const mote=r=>{
     const q=Q(.46+.46*u);
     q[0]+=cos(angle)*r;q[2]+=sin(angle)*r;q[1]+=r*sin(i*13);
     return q
    };
    alpha(v*u);line([mote(1-u),mote(1.17-u)],ink,1.27)
   }
  }
  if(leap&&foe.height>.04){
   add();alpha(.78*clamp(foe.height));
   for(let i=0;i<17;i++){
    const phi=TAU*i/17+t*3,h=foe.height;
    const P=u=>F(sin(phi)*(.86+.17*u),h+1+u*(.24+.96*sin(i*12)**2)-.81,cos(phi)-u);
    line([P(0),P(1)],i%2?gold:hot,1.27,3)
   }
  }
  if(t>=-.04&&t<.48&&(low||leap)){
   const v=smooth((t+.04)/.36),k=1-smooth(t/.47);
   const reach=SENTINEL[foe.act].reach,R=low?reach*(.84+.16*v):reach*(.23+.77*v);
   const P=(q,r=0,h=0)=>F((R-r)*sin(q),h+(low?.53+.13*sin(q*2):.14),(R-r)*cos(q));
   const arc=strip(60,u=>P(u*TAU));
   paint();alpha(k*.62);path(arc.concat(strip(60,u=>P(-u*TAU,.7,low?.03:.31))),base+'aa',0,true);
   add();alpha(k);line(arc,ink,2.5,7);
   for(let j=0;j<28;j++){
    const a=j*TAU/28,r=sin(j*16)**2;
    line([P(a),P(a+.24,.31,low?.18:.32+r*.76)],ink,1.32,2)
   }
  }
 }
 if(!g.cue)for(const b of g.blades){
  const F=frame(b),d=b.d;
  const edge=(v,r=0)=>F(.42*(v-.5),.053+3.18*v,d-4.31*(v-.46)**2-r);
  const arc=strip(24,u=>edge(u));
  paint();mist(edge(.5),2.02,'#6212b9',.95);
  alpha(.9);path(arc.concat(strip(24,u=>edge(1-u,min(2.53,d)*sin(PI*u)))),'#5614c9b6',0,true);
  add();alpha(.94);line(arc,'#efd7ff',3,11);
  line(strip(24,u=>edge(u,.18)),'#ad72ff',1.7,6);
  for(let j=0;j<20;j++){
   const v=j/20,r=(j*.691+d*.32)%1;
   alpha(1-r);line([edge(v,r*2.36),edge(v,r*2.36+.77)],'#ce95ff',1.96)
  }
  mist(edge(.51),1.25,'#8657ff',.88);star(edge(.53),.37,'#efe4ff',1)
 }
 for(const a of g.arts){
  if(g.cue&&g.cue.art!==a)continue;
  if(a.pose==='wings')wings(a);
  else if(a.pose==='comet')comet(a);
  else sweepFire(a)
 }
 const wing=g.cue?.wings;
 if((ready||wing||art)&&p.mesh){
  const base=p.mesh.weapon.getWorldPosition(new Vector3()),tip=p.mesh.tip.getWorldPosition(new Vector3());
  const edge=(u,y=0)=>[mix(base.x,tip.x,u),mix(base.y,tip.y,u)+y,mix(base.z,tip.z,u)];
  const k=ready?smooth(p.age/.16):wing?envelope(p.age,.18,.22,WINGS.dur):smooth((p.dur-p.age)/.135);
  const cold=art&&p.moveSet?.pose==='comet',ink=cold?'#4bdeff':gold;
  if(cold&&!p.impact){
   const v=smooth(p.age/p.wind);
   seal(frame(p),1.39,1.84,.52+.7*v,p.age-p.wind,v);
   paint();mist(edge(.76),1.73,'#2147dd',v*.88);
   add();star(edge(.94),.54*v,ice,v)
  }
  add();alpha(k*(ready?.69:.94));line([edge(.25),edge(1)],cold?ice:hot,1.9,6.5);
  mist(edge(.88),ready?.23:.48,cold?'#29ccff':'#ff8d1d',k*.8);
  star(edge(1),(.075+.043*sin(clock*4))*(wing?2.8:1),cold?ice:hot,k);
  for(let i=0;i<17;i++){
   const v=(clock*.62+.382*i)%1,u=.24+.76*((i*.766+clock*.21)%1);
   const point=j=>{
    const pos=edge(u,(.15+.235*sin(i)**2)*j);pos[0]+=.064*sin(j*6+i)*j;return pos
   };
   alpha(k*(1-v));line([point(v),point(v+.11)],i%2?ink:ice,1.04,2)
  }
 }
 c.restore()
}
