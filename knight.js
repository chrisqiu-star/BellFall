import {emberShield} from './shield.js';
import {sealingPose} from './finale.js';
import {solo} from './choreography.js';
import {swordPose,twoHands,rightGrip} from './swordplay.js';
import {cowl,antlers,offhand} from './regalia.js';
import {leap} from './moves.js';
import {node,batch,rgb,sin,cos,PI,TAU,clamp,mix,max,abs,cape,night,frost,grove,shade,Vector3} from './render.js';
import {lathe,shaft,cloth} from './art.js';
import {ground,width} from './world.js';
import {silhouette} from './shadows.js';
const gold=0xe2a551,bronze=0x976638,black=0x23202a,leather=0x463030,red=0x9f1413,edge=0xffedca,
 UP=new Vector3(0,1,0),v3=new Vector3(),smooth=t=>(t=clamp(t),t*t*(3-2*t));
function forge(n,boss,foe,hero){
 const m=batch(n),L=boss?1.84:hero===1?1.37:hero===2?1.72:1.57,w=boss?.124:hero===2?.115:hero===1?.066:.078;
 lathe(n,0,0,0,[[-.326,0],[-.278,.056,gold],[-.23,.048,bronze],[-.212,.032,gold],[.17,.026,leather],[.19,.069,gold],[.247,.088,bronze],[.303,.052,gold],[.36,0,edge]],8,0,true);
 for(let s of [-1,1]){
  shaft(n,[s*.025,.211,0],[s*.24,.18,0],.049,.033,gold,6);
  shaft(n,[s*.22,.18,0],[s*.34,.267,0],.042,0,gold,6);
  shaft(n,[s*.055,.225,0],[s*.127,.394,0],.038,0,bronze,5);
  const p=[s*w*.55,.266,0],q=[s*w,.43,0],r=[s*w*.73,L-.24,0],tip=[0,L,0];
  for(let d of [-1,1]){
   const c=foe?(s>0?0x624a42:0xd39655):hero===1?(s>0?0xdbfbff:0x6c9ed6):hero===2?(s>0?0xb2edcf:0x497378):(s>0?0xbbc5cf:0x546271);
   m.quad(p,q,[0,.43,d*.031],[0,.26,d*.031],bronze);
   m.quad(q,r,[0,L-.24,d*.021],[0,.43,d*.031],c,0,0,1,1,rgb(c,1.33),rgb(c,1.25),rgb(c,.79));
   m.tri(r,tip,[0,L-.24,d*.021],rgb(c,1.27));
   m.quad(q,r,[s*w*.62,L-.24,d*.005],[s*w*.87,.43,d*.008],edge);
   m.tri([s*.013,.44,.035*d],[0,L-.45,.024*d],[0,.408,.034*d],boss?0xff7d23:0xffdc8a)
  }
 }return node(n,0,L,0)
}
function helm(head,steel,bright,boss,foe,plume){
 const m=batch(head);
 lathe(head,0,0,0,[[-.183,.135,null,.16],[-.12,.149,black,.18],[.019,.17,steel,.201],[.061,.185,bright,.213],[.138,.157,steel,.178],[.189,.096,steel,.121],[.222,0,bright,0,0,.027]],14,0,true);
 lathe(head,0,0,.025,[[-.114,.186],[-.095,.19,bronze,.192],[-.052,.174,steel,.193],[-.045,.18,gold,.211],[.016,.174,black,.198],[.029,.188,gold,.209],[.046,.186,bright,.21]],12,0,true);
 for(const s of [-1,1]){
  m.quad([0,.008,-.223],[.145*s,.036,-.147],[.157*s,-.099,-.076],[.04*s,-.198,-.175],s>0?steel:bright);
  m.tri([0,-.007,-.224],[.145*s,.021,-.155],[s*.023,-.045,-.222],0x13111a);
  if(foe)m.tri([.014*s,-.024,-.228],[.102*s,-.011,-.182],[.024*s,-.038,-.224],0xff973e);
  shaft(head,[s*.171,.02,0],[s*.045,.212,.027],.015,.007,gold,5);
  for(let i=0;i<3;i++)shaft(head,[.188*s,.041,.013+i*.021],[s*(.25+.03*i),.161+.073*i,.087+.07*i],.04,0,i===1?bright:gold,5)
 }
 shaft(head,[0,-.134,-.222],[0,.081,-.216],.011,.023,gold,5);
 shaft(head,[0,.072,-.213],[0,.221,-.01],.022,.033,gold,5);
 shaft(head,[0,.221,-.018],[0,.09,.216],.026,.013,gold,6);
 shaft(head,[0,.09,.216],[0,-.097,.222],.012,.02,bronze,5);
 for(let i=-3;i<=3;i++){
  const a=i*.37,dx=sin(a),dz=cos(a);
  shaft(head,[dx*.184,.053,dz*.213],[dx*.156,.154,.008+dz*.175],.009,.003,bronze,4);
  shaft(head,[dx*.183,.052,dz*.209],[dx*.19,.052,dz*.217],.012,.009,edge,5)
 }
 lathe(head,0,0,.013,[[.048,.187,0,.215],[.061,.188,gold,.215],[.071,.182,bronze,.212]],15);
 if(boss)for(let i=0;i<10;i++){const a=i*PI/5,u=sin(a),v=cos(a);
   shaft(head,[.18*u,.071,.2*v],[.31*u,.34+.16*(i%2),.32*v],.062,0,gold,6)
 }else if(plume)for(let j=0;j<10;j++){
   const k=j/9,pts=[[0,.184,.03],[-.03,.309+.08*k,.125],[.04-.142*k,.372+.071*k,.247],[-.36*k,.318,.362],[-.11-.38*k,.174+.128*k,.425],[-.27-.38*k,.125+.148*k,.54]];
   for(let i=1;i<pts.length;i++)shaft(plume,pts[i-1],pts[i],.036*(1-i*.12),i===5?0:.045*(1-i*.15),rgb(red,.73+.62*k),5)
 }
}
export function knight(scene,kind,hero=0){
 const foe=kind!==0,boss=kind===2,steel=boss?0x74645d:foe?0x59606b:hero===2?0x485d5a:hero===1?0x45648a:0x677585,bright=boss?0xcc9b5d:foe?0xa39385:hero===1?0xafdbff:hero===2?0xbba46c:0xa5b4c1;
 const root=node(scene),roll=node(root,0,1,0),hip=node(roll),chest=node(hip,0,.14),head=node(chest,0,.68),mantle=node(chest,0,.512,.16);
 root.scale.setScalar(boss?1.68:foe?1.04:hero===2?1.046:hero===1?.964:1);
 if(hero===2)root.scale.x*=1.124;else if(hero===1)root.scale.x*=.945;
 const legs=[],arms=[],soft=foe?0x393147:hero===1?0x223d69:hero===2?0x254941:0x741421;
 let clothUpdate=cloth(mantle,foe?night:hero===1?frost:hero===2?grove:cape,boss?1.16:hero===1?.81:1.04,hero===1?1.08:1.35,22,22);
 lathe(hip,0,0,0,[[-.34,.37,0,.26],[-.036,.259,soft,.173],[.066,.247,leather,.155],[.096,.251,gold,.164],[.14,.249,black,.156]],12,0,true);
 lathe(chest,0,0,0,[[-.077,.248,0,.168],[.048,.238,black,.157],[.068,.251,bronze,.168],[.128,.254,steel,.182],[.147,.273,gold,.183],[.209,.262,steel,.167],[.32,.324,steel,.215],[.41,.345,bright,.22],[.511,.277,steel,.172],[.567,.146,black,.13]],12,0,true);
 for(let i=0;i<4;i++){
  let r=.223+i*.013;
  lathe(chest,0,.483+i*.03,0,[[0,r,0,r*.84],[.042,r+.014,rgb(soft,.9+.2*i),r*.89],[.066,r*.81,soft,r*.72]],10,i*.21)
 }
 const plume=!foe&&!hero?node(head):null;
 if(hero===1)cowl(head);else helm(head,steel,bright,boss,foe,plume);
 if(hero===2)antlers(head);
 // Raised sunburst on the breastplate and the two mantle clasps.
 const star=node(chest,0,.353,-.217);
 const emblem=batch(star);
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const y=i*.044;
   const a=[.041*s,y-.067,0],b=[.183*s,y-.012,.027],c=[(.222+i*.023)*s,.035+y,.064];
   emblem.quad(a,b,c,[.059*s,y-.042,-.017],i%2?gold:bronze,0,0,1,1,edge,bronze,gold)
  }
  shaft(chest,[.047*s,.165,-.2],[.228*s,.257,-.154],.013,.006,gold);
  shaft(mantle,[s*.239,-.016,.063],[s*.239,-.016,.1],.052,.041,gold,10);
  shaft(mantle,[s*.239,-.016,.1],[s*.239,-.016,.112],.037,.025,0x7c1810,7);
  for(let j=0;j<6;j++){
   const p=i=>[s*i*.038,-.086+.0018*i*i,.101-.0009*i*i];
   shaft(mantle,p(j),p(j+1),.007,.008,j%2?gold:edge,4)
  }
 }
 shaft(star,[0,0,.01],[0,0,-.027],.105,.095,bronze,12);
 shaft(star,[0,0,-.028],[0,0,-.045],.084,.079,gold,12);
 shaft(star,[0,0,-.046],[0,0,-.057],.076,.066,0x301d18,10);
 emblem.quad([0,.124,-.058],[.042,0,-.066],[0,-.14,-.061],[-.042,0,-.067],0xffe1a0,0,0,1,1,gold,0xb95b12,edge);
 if(boss)for(let s of [-1,1]){
  for(let i=0;i<4;i++)shaft(head,[s*(.048+.019*i),-.049,-.221+i*.013],[s*(.043+.014*i),-.155+i*.012,-.2+i*.01],.007,.002,gold,4);
  for(let i=0;i<5;i++){
   const k=i/4;
   shaft(hip,[s*.216,-.062,.023-.162*k],[s*(.33-.181*k),-.61-.16*k,-.113-.192*k],.052,.026,i===4?gold:0x302331,5)
  }
 }
 let hand;
 for(const s of [-1,1]){
  let leg=node(hip,.151*s,-.033),knee=node(leg,0,-.443),foot=node(knee,0,-.39);
  leg.rotation.z=.086*s;
  lathe(leg,0,0,0,[[-.436,.104],[-.284,.119,black],[-.21,.123,steel],[-.055,.139,leather],[0,.102,black]],9,0,true);
  for(let j=0;j<3;j++){
   const t=node(leg,s*.028,-.29+.091*j);t.rotation.z=s*.1;
   lathe(t,0,0,0,[[0,.168,0,.176],[.015,.17,gold,.184],[.121,.139,steel,.156]],8,.4,true)
  }
  lathe(knee,0,0,0,[[-.424,.079],[-.347,.098,leather],[-.28,.085,bright],[-.139,.118,steel],[-.114,.123,gold],[-.066,.113,steel],[-.043,.134,bronze],[.047,.128,bright],[.113,0,steel]],9,0,true);
  lathe(foot,0,0,-.045,[[-.108,.113,0,.204],[-.074,.119,black,.209],[-.041,.117,bronze,.207],[.003,.103,steel,.193],[.074,.084,leather,.088,0,.039]],9,.35,true);
  foot.rotation.y=-s*.145;legs.push({s,leg,knee,foot});
  const shoulder=node(chest,s*.335,.407,0),elbow=node(shoulder,0,-.321,0),palm=node(elbow,0,-.29,0);
  if(s===1)hand=palm;else if(hero)offhand(palm,hero);
  lathe(shoulder,0,0,0,[[-.33,.087],[-.27,.1,steel],[-.12,.105,black],[.02,.117,leather],[.1,0,steel]],9,0,true);
  let pauldron=node(shoulder);pauldron.rotation.z=s*.32;pauldron.scale.setScalar(boss?1.18:hero===2?1.26:hero===1?.83:1);
  for(let j=0;j<3;j++){
   let t=.132+.023*j;
   lathe(pauldron,0,-.189+.079*j,0,[[0,t,0,t*1.1],[.013,t+.01,j===2?gold:bronze,t*1.16],[.082,t-.024,(j===2?bright:steel),t],[.134,t-.072,steel,t*.65],[.143,0,bright]],10,.32,true)
   if(j===2){
    for(let i=0;i<11;i++){
     const a=i*TAU/11,u=sin(a),v=cos(a);
     shaft(pauldron,[u*.185,-.012,v*.208],[u*.122,.071,v*.108],.012,.005,gold,4);
     shaft(pauldron,[u*.185,-.012,v*.208],[u*.195,-.004,v*.22],.015,.01,edge,5)
    }
   }
  }
  shaft(pauldron,[s*.152,.012,0],[s*.155,.068,0],.024,.028,gold,5);
  if(boss)for(let i=0;i<3;i++)shaft(pauldron,[s*.118,.041,i*.08-.08],[s*(.35-i*.045),.26+i*.058,i*.16-.14],.069,0,bronze);
  lathe(elbow,0,0,0,[[-.285,.078],[-.243,.082,bronze],[-.22,.079,black],[-.11,.107,bright],[-.07,.123,steel],[-.05,.123,gold],[-.019,.093,black],[.046,.107,bright],[.088,0,black]],8,.3,true);
  lathe(palm,0,0,0,[[-.092,0],[-.067,.074,leather],[-.024,.079,steel],[.036,.081,black],[.071,.067,steel]],8,0,true);
  arms.push({s,shoulder,elbow,palm})
 }
 const weapon=node(roll),tip=forge(weapon,boss,foe,hero);
 const shield=!foe&&hero===0?emberShield(roll):null;
 let crown=node(chest,0,.645,.31);
 const seals=[];
 if(boss){
  for(let i=0;i<5;i++){
   const a=(i-2)*.6,g=node(chest,.646*sin(a),.646+.646*cos(a),.307);
   g.rotation.z=-a;
   const p=(x,y,z=0)=>[x,y,z],m=batch(g);
   for(const side of [-1,1]){
    m.tri(p(0,.155),p(.062*side,0),p(0,-.102),side===1?0xfff7b3:0xffa332);
    m.tri(p(0,.106,-.008),p(.028*side,0,-.008),p(0,-.062,-.008),0xfffce6)
   }
   seals.push(g)
  }
 }
 if(boss)for(let i=0;i<36;i++){
  let a=TAU*i/36,b=a+TAU/36;
  const p=(t,r)=>[r*cos(t),r*sin(t),0];
  shaft(crown,p(a,.54),p(b,.54),.012,.012,gold,4);
  shaft(crown,p(a,.49),p(b,.49),.006,.006,bronze,4);
  shaft(crown,p(a,.54),p(a,i%3?.599:.74),i%3?.013:.035,0,0xffc269,4)
 }
 const sh=node(scene),S=boss?1.73:1;
 const q=(s,f)=>[s*.72*S,.029,f*.56*S];
 batch(sh,shade).quad(q(-1,-1),q(1,-1),q(1,1),q(-1,1),0xffffff);
 const cast=silhouette(sh,S,[
  [hip,chest,.31],[chest,mantle,.34],[mantle,head,.218],[head,head,boss?.31:.2],[hand,tip,.05],
  ...legs.flatMap(l=>[[l.leg,l.knee,.15],[l.knee,l.foot,.108]]),
  ...(shield?[[shield.upper,shield,.42],[shield,shield.lower,.298]]:[]),
  ...arms.flatMap(a=>[[a.shoulder,a.elbow,.15],[a.elbow,a.palm,.109]])
 ],ground,width);
 // Interpolate actual joint transforms at transitions. Keeping root displacement
 // separate prevents blending across teleports, turns or a reset to the lamp.
 const joints=[hip,chest,head,...legs.flatMap(l=>[l.leg,l.knee,l.foot]),...arms.flatMap(a=>[a.shoulder,a.elbow])];
 const anchors=joints.map(n=>n.quaternion.clone()),bladeAxis=new Vector3(),lastAxis=new Vector3(1,0,0);
 const localUp=new Vector3(),normal=new Vector3(),tilt=roll.quaternion.clone();
 let previous=null,clip='',blendStart=-1,shieldFrom=1;
 const pose=(p,t,near=true)=>{
  const duet=shield?swordPose(p,t):null;
  const {act,age,dur,walk,move,run}=p,m=!foe&&!duet?p.moveSet:null;
  const captive=boss&&p.bound;
  root.visible=sh.visible=captive?!(p.rite?.age>=4.84):p.hp>0||p.fall<1.16;
  if(!root.visible)return;
  const victim=foe&&p.cue,soloPose=p.act==='seal'?sealingPose(age):!foe&&p.cue&&!duet?solo(p.cue,!!shield):null;
  const brace=victim?smooth(victim.age/.32):0;
  const stagger=victim?sin(PI*clamp((victim.age-victim.wind)/.51)):0;
  const token=(victim?'marked':act)+'-'+p.combo+'-'+(m?.pose||'-')+(foe&&p.reverse?'-reverse':'');
  if(previous!==p){blendStart=-1;previous=p;shieldFrom=1}
  else if(token!==clip){
   if(shield)shieldFrom=shield.scale.x;
   blendStart=t-Math.min(.045,age);joints.forEach((n,i)=>anchors[i].copy(n.quaternion));lastAxis.copy(bladeAxis)
  }
  clip=token;
  const ease=duet?1:smooth((t-blendStart)/(act==='idle'?.135:act==='stun'?.067:.088));
  const time=clamp(age/(dur||1)),jump=act==='jump',skill=act==='skill';
  const vault=act==='vault',rift=act==='rift',reap=act==='reap';
  const strike=foe&&!victim?['cleave','dash','wave','smash','vault','rift','reap'].includes(act):!!m&&act!=='stun';
  const motion=m?.pose,spin=motion==='spin',rise=motion==='rise',thrust=motion==='thrust';
  const wind=m?.again&&age>(m.wind+m.again)*.5?m.again:p.wind;
  const slashSpan=motion==='slam'?.318:thrust?.195:.257;
  const f=strike?smooth((age-wind)/(vault?.31:slashSpan)+(vault?.88:.5)):0;
  const hefty=vault||rift||motion==='slam'||act==='smash'||act==='wave';
  const begin=jump?p.airStart:0,end=m?.again||p.wind;
  const charge=strike?smooth((age-begin)/max(.055,p.wind-begin-.076))*(1-smooth((age-end-.077)/max(.08,dur-end-.083))):0;
  const rt=act==='roll'?sin(time*PI):0,drink=act==='drink'?sin(time*PI):0,stun=act==='stun'?sin(time*PI):0,down=p.hp<=0&&!captive?smooth(p.fall/.85):0;
  const guarding=shield&&!duet?smooth(p.raise||0):0,kick=guarding*(p.blockKick||0)**2;
  const beat=act==='parry'?sin(PI*time):0;
  const miss=act==='recover'?sin(PI*time):0;
  const ready=foe?0:max(p.aim||0,guarding)*(1-charge);
  const broken=act==='broken',counter=act==='parried';
  const baseKneel=act==='bound'?smooth(age/.71):broken?smooth(age/.275)*smooth((dur-age)/.28):
   counter?.48*smooth((age-.095)/.21)*smooth((dur-age)/.2):0;
  const kneel=victim?mix(baseKneel,(boss?1:.42)*(1-.39*stagger),brace)*(1-smooth((victim.age-victim.dur+.3)/.3)):baseKneel;
  const reel=(broken?sin(PI*clamp(age/.26)):counter?1.33*sin(PI*clamp(age/.34)):0)*(1-brace);
  const air=soloPose?soloPose.tuck:vault?p.height/2.32:duet?.tuck|| (jump?clamp(p.height/leap.height):0);
  const tuck=jump?sin(PI*clamp((age-leap.prep+.015)/(leap.flight+.03))):air*.85;
  const land=jump?sin(PI*clamp((age-leap.prep-leap.flight+.05)/.215)):0;
  const crouch=jump?sin(PI*clamp(age/(leap.prep+.035))):0;
  const phase=sin(t*2.7),stride=sin(walk)*(foe?move:p.gait);
  const effort=sin(f*PI)*charge,angle=(1-2*f)*(p.reverse?-1:1);
  const follow=charge*smooth((age-wind+.08)/.21);
  const twist=(thrust?.26:hefty?.32:spin?.24:.73)*charge*angle;
  const turnProgress=spin?smooth((age-.026)/(m.wind+.086))+(m.again?smooth((age-m.wind-.086)/(m.again-m.wind)):0):0;
  // The low blade crosses the forward axis on its hit frame.
  const rotate=reap?smooth((age-wind)/.68+.30):0;
  const yaw=-p.yaw-TAU*(turnProgress-rotate);
  root.position.set(p.x,ground(p.z)+p.height-.74*down,p.z);root.rotation.y=yaw;sh.position.set(p.x,ground(p.z),p.z);
  roll.rotation.x=act==='roll'?-TAU*smooth(time*1.113):down*1.48;roll.position.y=1-.41*rt+.099*rt*rt;
  hip.position.set(.03*stride-.055*charge*angle,-.031*move*abs(sin(walk))-.13*rt-.09*effort-.06*stun-.376*kneel-.165*land-.105*crouch-.058*follow,0);
  hip.position.y-=.083*guarding+.039*kick;
  hip.rotation.y=-.105*stride+.29*twist-.097*guarding;
  chest.rotation.x=-.08-.225*run-.11*move-.855*rt-(thrust?.44:hefty?.32:.171)*effort+.36*stun+.025*phase-.55*kneel+.37*reel
    -.16*tuck-.235*land-.16*crouch-.12*follow+(hero===1?-.093:hero===2?.035:0);
  chest.rotation.x+=-.155*guarding+.2*kick-.09*beat-.19*miss;
  chest.rotation.y=.167*stride+twist-.232*guarding+(foe?0:hero===1?-.23:hero===2?.21:-.094);
  chest.position.y=.14+.012*phase;head.rotation.y=-chest.rotation.y*.66+.055*sin(t*.81);head.rotation.x=.1+.08*move-.16*drink+.07*tuck-.67*rt;
  head.rotation.x-=.63*kneel-.46*reel;
  chest.rotation.z=.16*kneel+.16*effort*angle-.085*p.strafe-.11*spin*charge;
  if(reap){
   hip.position.y-=.183*charge;
   chest.rotation.x-=.32*charge;
   chest.rotation.z-=.22*charge
  }
  if(rift){chest.rotation.z-=.28*charge;chest.rotation.y-=.32*charge}
  if(vault){chest.rotation.x+=.23*air-.195*follow;hip.position.y-=.124*follow}
  if(soloPose||duet){
   const a=soloPose||duet,b=a.blend;
   hip.position.x+=a.slide;hip.position.y-=a.drop;
   hip.rotation.y+=.23*a.yaw*b;
   chest.rotation.x=mix(chest.rotation.x,a.lean,b);
   chest.rotation.y=mix(chest.rotation.y,a.yaw,b);
   chest.rotation.z=mix(chest.rotation.z,a.tilt,b);
   head.rotation.y=mix(head.rotation.y,-a.yaw*.72,b);
   head.rotation.x=mix(head.rotation.x,a.neck,b);
  }
  if(victim){
   chest.rotation.x+=.78*stagger;
   chest.rotation.y-=.39*stagger;
   head.rotation.x+=.4*stagger;
   chest.rotation.z+=.26*stagger;
  }
  for(const {s,leg,knee,foot} of legs){
   // Two links solve for the ankle. During stance the sole stays near the
   // ground, during swing the knee lifts and the toe follows through.
   const wave=sin(walk)*s,lift=max(0,cos(walk)*s)**1.6*move;
   const push=wave*(foe?move:p.gait),side=wave*p.strafe;
   const stance=soloPose?.blend||duet?.blend||guarding;
   const forward=(.355+.126*run)*push+.074*s*(1-move)+charge*(s*.145+.075)+stance*(s*(duet?-.306:.175)-.045);
   const heel=soloPose?.12*(s>0?soloPose.step:soloPose.back):0;
   const lateral=.32*side+.067*s+.083*charge*s+.072*stance*s;
   const y=.82+hip.position.y-(.156+.102*run)*lift-.057*move-heel;
   const length=clamp(Math.hypot(y,forward,lateral),.24,.831);
   let fold=Math.acos(clamp((length*length-.443**2-.39**2)/(2*.443*.39),-1,1));
   leg.rotation.z=Math.atan2(lateral,y);
   leg.rotation.x=Math.atan2(forward,y)+Math.atan2(.39*sin(fold),.443+.39*cos(fold));
   knee.rotation.x=-fold;
   leg.rotation.x=mix(leg.rotation.x,s>0?1.42:.04,tuck);
   knee.rotation.x=mix(knee.rotation.x,s>0?-1.23:-1.51,tuck);
   if(soloPose){
    leg.rotation.x=mix(leg.rotation.x,s>0?1.47:-.24,soloPose.tuck);
    knee.rotation.x=mix(knee.rotation.x,s>0?-1.32:-1.14,soloPose.tuck)
   }
   leg.rotation.x=mix(leg.rotation.x,1.72,rt);knee.rotation.x=mix(knee.rotation.x,-2.12,rt);
   leg.rotation.x=mix(leg.rotation.x,s===1?.07:1.32,kneel);
   knee.rotation.x=mix(knee.rotation.x,s===1?-1.55:-1.34,kneel);
   foot.rotation.x=-leg.rotation.x-knee.rotation.x-.48*lift-.41*tuck-(s===1?1.1:0)*kneel;
   foot.rotation.z=-leg.rotation.z*.84
  }
  for(const {s,shoulder,elbow} of arms){
   shoulder.rotation.z=s*(.192+.09*move+.24*rt+.13*stun+.39*tuck*(1-charge));
   shoulder.rotation.x=-.196-s*stride*(s>0?.37:.63)+.038*phase+rt*1.05-.25*land;
   shoulder.rotation.y=0;elbow.rotation.set(.44+run*.53+rt*.56,0,0);
   if(s>0){
    shoulder.rotation.z+=charge*(hefty?.27:thrust?.19:spin?.87:.64*(.83+.33*angle));
    shoulder.rotation.x+=charge*(hefty?2.64-1.96*f:rise?.22+1.64*f:thrust?.34+1.38*f:spin?.96:1.22-.62*angle);
    shoulder.rotation.y+=charge*(thrust?.24:hefty?.12:.32*(1-angle));
    elbow.rotation.x+=charge*(thrust?.89-1.26*f:hefty?.41-.29*f:.068)
   }else{
    shoulder.rotation.x+=drink*1.13-effort*.47+(hero===2?.34:0)+spin*charge*.84;
    shoulder.rotation.z-=charge*(spin?.72:.26);
    elbow.rotation.x+=drink*1.66+(hero===2?.45:hero===1?.41:0)+charge*.32
   }
   shoulder.rotation.z+=s*(.41*reel+.23*kneel);
   shoulder.rotation.x+=.31*kneel-.46*reel;
   elbow.rotation.x+=s<0?.61*kneel:-.14*kneel;
   if(!foe&&s>0){
    const carry=(1-charge)*(1-rt);
    shoulder.rotation.x+=carry*(.38+.26*ready+.13*stride);
    shoulder.rotation.z+=carry*(.065+.06*guarding);
    elbow.rotation.x+=carry*(.29+.22*ready-.28*run)
   }
   if(shield&&s<0){
    // Hold the shield ahead of the left forearm. Shorten the walking swing
    // so even at the back of the stride the wrist stays in front of the hip.
    shoulder.rotation.x=.32+.106*stride+.026*phase+.19*run+.064*move
     +.62*rt+.73*drink-.14*effort+.18*spin*charge-.12*land;
    shoulder.rotation.y=.06+.07*move;
    shoulder.rotation.z=-.425-.075*move-.14*rt-.19*tuck-.19*charge-.13*stun;
    elbow.rotation.x=1.055+.086*run+.14*rt+.88*drink+.16*charge
   }
   if(reap&&s>0){
    shoulder.rotation.z=mix(shoulder.rotation.z,1.09,charge);
    shoulder.rotation.x=mix(shoulder.rotation.x,.66,charge);
    elbow.rotation.x=mix(elbow.rotation.x,.17,charge)
   }
   if(rift&&s<0){
    shoulder.rotation.x+=charge*1.67;
    elbow.rotation.x+=charge*.42
   }
   if(soloPose){
    const a=soloPose,b=a.blend;
    shoulder.rotation.x=mix(shoulder.rotation.x,s>0?a.arm:a.left,b);
    shoulder.rotation.y=mix(shoulder.rotation.y,s>0?a.cross:(a.leftCross??-.26),b);
    shoulder.rotation.z=mix(shoulder.rotation.z,s>0?a.spread:-a.leftSpread,b);
    elbow.rotation.x=mix(elbow.rotation.x,s>0?a.elbow:(a.leftBend??.52),b)
   }
   if(guarding){
    const g=guarding;
    if(s<0){
     shoulder.rotation.x=mix(shoulder.rotation.x,.743+.028*phase,g)-.38*kick+.41*beat;
     shoulder.rotation.y=mix(shoulder.rotation.y,-.078,g);
     shoulder.rotation.z=mix(shoulder.rotation.z,-.19,g)-.38*beat;
     elbow.rotation.x=mix(elbow.rotation.x,1.206,g)+.36*kick-.48*beat
    }else{
     shoulder.rotation.x-=.23*g;shoulder.rotation.z+=.14*g;elbow.rotation.x+=.18*g
    }
   }
   if(victim){
    shoulder.rotation.x-=.63*stagger;
    shoulder.rotation.z+=s*.73*stagger;
   }
  }
  if(act==='bound'){
   chest.rotation.x-=.17*kneel;
   head.rotation.x+=.38*kneel;
   for(const {s,shoulder,elbow} of arms){
    shoulder.rotation.x+=kneel*(s>0?.84:.28);
    elbow.rotation.x+=kneel*(s>0?.36:.16)
   }
  }
  if(duet)twoHands(arms,hip,chest,duet);
  if(ease<1)joints.forEach((n,i)=>n.quaternion.slerp(anchors[i],1-ease));
  root.updateMatrixWorld(true);v3.setFromMatrixPosition(hand.matrixWorld);roll.worldToLocal(v3);weapon.position.copy(v3);
  if(shield){
   // Fold the shield into sparks before the left wrist reaches the hilt.
   const scale=p.act==='seal'?1-soloPose.blend:duet?duet.shield:mix(shieldFrom,1,smooth((ease-.27)/.73));
   shield.visible=scale>.025;shield.scale.setScalar(max(.002,scale));
   // Solve the socket after joint blending so the grip never leaves the hand.
   v3.setFromMatrixPosition(arms[0].palm.matrixWorld);roll.worldToLocal(v3);
   // The knight faces local -Z. The shield's convex, gilded face is +Z.
   // Both the carry and guard angles therefore stay close to a half turn.
   const carry=-PI+.29+.078*move+.042*stride+.64*rt+.42*charge+.29*drink;
   shield.rotation.set(mix(.057+.041*stride,-.024,guarding)+.13*kick,
    mix(carry,-PI+.035,guarding)+.29*beat,mix(.087-.051*stride,-.028,guarding)-.17*beat-.08*kick,'YXZ');
   // Tilt around the grip when the far rim would scrape the ground during
   // a roll or a low cinematic pose. Work in the tumbling frame of the rig.
   const handY=arms[0].palm.matrixWorld.elements[13]-ground(arms[0].palm.matrixWorld.elements[14]);
   if(handY<.89&&!down){
    localUp.set(0,cos(roll.rotation.x),-sin(roll.rotation.x));
    normal.set(0,0,1).applyQuaternion(shield.quaternion);
    const elevation=Math.asin(clamp(normal.dot(localUp),-1,1));
    const limit=Math.acos(clamp((handY-.038)/.834,-1,1))-.283;
    if(elevation<limit){
     normal.cross(localUp).normalize();
     shield.quaternion.premultiply(tilt.setFromAxisAngle(normal,limit-elevation))
    }
   }
   shield.position.copy(shield.grip.position).multiplyScalar(-scale).applyQuaternion(shield.quaternion).add(v3);
   shield.flash=(1-scale)*1.6+.084*guarding+(p.blockKick||0)*.91+.35*beat;
   shield.updateMatrixWorld(true)
  }
  const slant=hefty?.16:thrust?.18:spin?.65+.29*angle:sin(angle*1.72);
  const riseAngle=rise?-.55+1.43*f:spin?.08-.28*angle:thrust?-.16+.25*f:.08+.3*angle;
  const reach=hefty?-sin(.2+f*2.13):thrust?-1:spin?-.74:-cos(angle*1.72);
  // Raise the point along local -Z when locked on. Keep it clear of the rim.
  const out=foe?.83-.22*run:.545-.43*ready+.14*guarding+.043*stride;
  const lift=foe?-.431+.1*run+.26*tuck:-.16+.29*ready+.064*run+.042*stride+.13*tuck-.08*miss;
  v3.set(mix(out,slant,charge),
    mix(lift,hefty?cos(f*2.38):riseAngle,charge),
    mix(foe?.25+.32*run:-1,reach,charge)).normalize();
  // Carry the greatsword diagonally behind the shoulder in flight. The
  // downswing finishes as the feet land, not after the damage frame.
  if(vault)v3.lerp(new Vector3(.83,.38,.47),air).normalize();
  if(reap)v3.lerp(new Vector3(.94,-.21,-.32),charge).normalize();
  if(rift)v3.lerp(new Vector3(.46-.53*f,cos(f*2.13),-sin(.3+f*1.53)),charge).normalize();
  if(rt>0)v3.lerp(new Vector3(1,-.12,.08),smooth(rt*2)).normalize();
  if(kneel>0)v3.lerp(new Vector3(.58,-.118,-.83),kneel).normalize();
  if(act==='bound')v3.lerp(new Vector3(.08,-.81,-.58),kneel).normalize();
  if(soloPose){
   const a=soloPose,b=a.blend;
   v3.set(mix(v3.x,a.blade[0],b),mix(v3.y,a.blade[1],b),mix(v3.z,a.blade[2],b)).normalize()
  }
  if(duet){
   v3.lerp(duet.axis,duet.blend).normalize();
   weapon.position.addScaledVector(v3,-rightGrip*duet.blend)
  }
  if(ease<1)v3.lerp(lastAxis,1-ease).normalize();
  if((captive||vault||rift||reap||soloPose||(!foe&&!rt&&!down))&&v3.y<0){
   // Keep the tip on the actual floor, including the slope before the arena.
   const origin=weapon.getWorldPosition(new Vector3());
   const end=roll.localToWorld(weapon.position.clone().addScaledVector(v3,tip.position.y));
   const minY=(ground(end.z)+.026-origin.y)/(root.scale.y*tip.position.y);
   if(v3.y<minY){
    const length=Math.sqrt(max(0,1-minY*minY))/max(.0001,Math.hypot(v3.x,v3.z));
    v3.set(v3.x*length,minY,v3.z*length).normalize()
   }
  }
  if(boss)weapon.scale.setScalar(act==='bound'?1-.97*smooth((age-.38)/.83):1);
  bladeAxis.copy(v3);weapon.quaternion.setFromUnitVectors(UP,v3);weapon.rotateY(-.21);
  weapon.updateMatrixWorld(true);cast(p,near);
  clothUpdate(t,run+move*.32+.33*(soloPose?.step||0),rt+.78*kneel+(soloPose?.drop||0),twist+spin*charge+(soloPose?.swirl||duet?.swirl||0),air);
  if(plume){
   plume.rotation.y=.112*sin(3.33*t)+.19*twist-.13*move;
   plume.rotation.x=-.082*sin(t*4.3)-run*.26+.19*land-.17*air;
  }
  crown.rotation.z=t*(p.phase===2?.47:.115);
  crown.position.y=.645-.18*kneel;
  crown.scale.setScalar(1-.23*kneel);
  if(boss){
   for(let i=0;i<seals.length;i++)seals[i].visible=p.poise>i*20&&p.hp>0;
   star.flash=captive?.25:broken||counter?.95:p.phase===2?.42:0
  }
  root.flash=max(0,p.flash||0)*.64;
  weapon.flash=p.drawing?.level ? .46*p.drawing.level+.08*sin(t*12) : duet?duet.flash:soloPose?soloPose.flash:strike?max(0,1-abs(age-wind)*3.3)*(skill?1.05:.66):0;
  if(boss){
   const echo=act==='wave'&&p.echo?smooth((age-p.wind-.63)/.56):0;
   crown.flash=counter?.41+.59*(1-time):broken?0:echo*1.17+(p.phase===2?.39+.18*sin(t*5):.06)
  }
 };
 return {root,pose,tip,sh,head,crown,weapon,seals,shield,arms}
}
