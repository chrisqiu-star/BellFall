import {SEAL} from './finale.js';
import {L,t} from './i18n.js';
import {STAMINA,SENTINEL,HEROES,LIGHT,HEAVY,EDGE,RUSH,AIR,SKILLS,STARFIRE,leap,EXECUTE,ULTIMATE,WINGS,CHARGE} from './moves.js';
import {cos,sin,hypot,atan2,min,max,clamp,abs,PI,mix,exp} from './render.js';
import {center,width,lamps,relic} from './world.js';
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const bearing=(a,b)=>atan2(b.x-a.x,a.z-b.z);
export const wrap=a=>atan2(sin(a),cos(a)),turn=(a,b,t)=>a+wrap(b-a)*clamp(t);
export const BOSS_HP=Object.freeze({relaxed:610,standard:1200,hard:2400,legendary:4800});
export const MODES=Object.freeze({
 relaxed:  {name:'轻松',speed:1,  damage:.57, chain:1,echo:false,detail:'受到的伤害降低，治疗与体力恢复增强'},
 standard: {name:'标准',speed:1,  damage:1,   chain:1,echo:false,detail:'单次出招，半血后释放冲击波'},
 hard:     {name:'困难',speed:1.2,damage:1.25,chain:2,echo:false,detail:'突进或横扫后接反向斩击'},
 legendary:{name:'传奇',speed:1.236,walkSpeed:1.2,damage:1.3, chain:3,echo:true, detail:'三连击以重砸收尾，半血后释放双重冲击波'}
});
// One division of the guard is one confirmed light hit. Misses never change it.
export const GUARD=Object.freeze({max:100,light:20,heavy:40,seconds:2.8,bonus:35,refund:30});
export const BLOCK=Object.freeze({fraction:.2,arc:PI*4/9,cost:24,stagger:.6});
export const PARRY=Object.freeze({active:.2,recovery:.6,opening:1,cost:18});
function actor(kind,x,z,health){
 return {kind,x,z,yaw:kind?PI:0,home:{x,z},move:0,run:0,walk:0,age:0,dur:0,act:'idle',wind:0,
  hp:health,max:health,st:STAMINA,cool:0,phase:1,step:0,aggro:false,fall:0,reverse:false,flash:0,
  height:0,hero:0,ward:0,blocking:false,raise:0,blockKick:0,aim:0,gait:0,strafe:0,queue:'',choice:'',until:0,iframes:0,poise:kind===2?GUARD.max:0,staggerHits:0,combo:0,chain:0,shove:0,back:false}
}
function setAction(a,act,dur,wind=0){
 if(a.kind===2){a.height=0;a.jumpPlan=null}
 if(!a.kind){a.drawing=null;a.holdTime=0}
 a.stroke=(a.stroke||0)+1;
 a.act=act;a.dur=dur;a.age=0;a.wind=wind;a.impact=false;a.second=false}
function face(a,yaw,d){a.yaw=turn(a.yaw,yaw,d)}
function velocity(a,speed,yaw,dt){a.x+=sin(yaw)*speed*dt;a.z-=cos(yaw)*speed*dt}
function animate(a,m,r,dt){
 a.move=mix(a.move,m,1-exp(-dt*16));a.run=mix(a.run,r,1-exp(-dt*11));a.walk+=dt*(a.kind?7.6+a.run*4:(10.18+a.run*2.34)*HEROES[a.hero].speed)*a.move
}
export class Game{
 constructor(obstacles,send=()=>{}){this.obstacles=obstacles;this.send=send;this.hero=0;this.mode='standard';this.reset(false)}
 reset(retry=false,bossOnly=false){
  this.checkpoint=bossOnly||retry&&this.checkpoint||false;
  if(!retry){this.deaths=0;this.score=0;this.relic=false;this.kills=0;this.time=0;this.defeated=new Set()}
  this.p=actor(0,0,this.checkpoint?7.8:43,this.spec.hp);this.p.hero=this.hero;this.moons=[];this.arts=[];
  this.foes=[actor(1,.26,29.15,84),actor(1,6.67,19.64,108),actor(1,-1.46,15.62,98),actor(2,0,center-2,this.bossMax)];
  if(this.checkpoint)for(let i=0;i<3;i++)if(this.defeated.has(i)){this.foes[i].hp=0;this.foes[i].fall=2}
  this.boss=this.foes[3];this.stWait=0;this.flasks=3;this.lock=null;this.inBoss=false;this.combat=false;
  this.waves=[];this.blades=[];this.yaw=0;this.pitch=.091;this.started=this.checkpoint;this.state='play';this.endTime=0;this.result='';this.area=this.checkpoint?2:0;
  this.cue=null;this.energy=0;this.finale=null;this.sealQueued=false;this.sealed=false;
  this.shake=0;this.damageGlow=0;this.hitStop=0;this.helped=false;this.breakCount=0;this.send('area',this.area);this.send('reset')
 }
 get bossMax(){return BOSS_HP[this.mode]}
 get difficulty(){return MODES[this.mode]}
 get assist(){return this.mode==='relaxed'}
 set assist(enabled){this.setDifficulty(enabled?'relaxed':'standard')}
 setDifficulty(mode){
  if(!Object.hasOwn(MODES,mode)||mode===this.mode)return;
  this.mode=mode;
  const boss=this.boss;
  // Switching difficulty never splices an unexpected follow-up into a swing.
  if(boss){
   boss.remaining=0;boss.echo=false
  }
  // Keep the health fraction, current phase and guard when switching mid-fight.
  if(boss&&boss.max!==this.bossMax){
   boss.hp=boss.hp*this.bossMax/boss.max;
   boss.max=this.bossMax
  }
 }
 get potion(){return this.assist?82:64}
 get power(){return this.spec.power*(this.relic?1.25:1)*(this.assist?1.27:1)}
 get prompt(){
  const p=this.p;if(this.inBoss||this.cue||this.state!=='play')return '';
  if(!this.relic&&distance(p,relic)<2.35)return '拾取日晶 · 攻击力提升';
  if(lamps.some(a=>distance(p,a)<2.5)&&!this.foes.some(e=>e.aggro&&e.hp>0&&distance(p,e)<5.4))return '在灯台休息';
  return ''
 }
 get near(){
  let best=null,d=17;
  for(let i of this.foes)if(i.hp>0&&(i.kind===2?this.inBoss||this.p.z<5.2:!this.inBoss)){
   const v=distance(this.p,i)+abs(wrap(bearing(this.p,i)-this.yaw))*.7;if(v<d){best=i;d=v}
  }return best
 }
 // Lock has priority only if that target is actually eligible.
 targetFor(action){
  const finisher=action==='execute';
  const range=finisher?EXECUTE.range:this.ultimate.range;
  let chosen=null,limit=range;
  for(const e of this.foes){
   if(!e.hp||(e.kind===2)!==this.inBoss)continue;
   // A shield counter can carry the knight back to the source of a distant wave.
   if(finisher&&e.act==='parried')return e;
   if(finisher && (e.kind===2?e.act!=='broken':e.hp>e.max*EXECUTE.threshold))continue;
   const d=distance(this.p,e);
   if(d>range)continue;
   if(this.lock===e)return e;
   if(d<=limit){chosen=e;limit=d}
  }
  return chosen
 }
 get canExecute(){
  return this.state==='play'&&!this.cue&&!!this.targetFor('execute')
 }
 changeView(y,p){
  if(this.cue||this.state!=='play')return;
  if(!this.lock)this.yaw=wrap(this.yaw+y);
  this.pitch=clamp(this.pitch+p,-.18,.49)
 }
 // A defensive input supersedes both the active stroke and buffered combo.
 // Spent stamina and damage already dealt remain, pending hit frames do not.
 interruptMelee(){
  const p=this.p;
  const queued=p.act==='idle'&&(p.queue==='light'||p.queue==='heavy');
  if(!queued&&p.act!=='light'&&p.act!=='heavy')return;
  p.queue=p.follow=p.choice='';p.moveSet=null;p.chain=p.combo=p.until=0;
  p.reverse=false;p.suppressLight=true;
  setAction(p,'idle',0);this.send('cancelMelee')
 }
 get canSeal(){
  return !this.boss.hp&&this.inBoss&&!this.sealed&&!this.finale?.done&&
   (this.finale?.waiting===true||this.state==='play'&&!!this.cue)
 }
 input(act){
  if(act==='seal'){
   if(this.canSeal){
    if(this.state==='win')this.startSeal();
    else this.sealQueued=true
   }
   return
  }
  if(this.state!=='play')return;
  const p=this.p;this.started=true;
  if(this.cue){
   // Buffer the first follow-up while the knight recovers from the final cut.
   if(this.cue.wings&&!this.cue.next&&this.cue.age>=.7-1e-9&&['light','heavy','roll','jump','parry','skill'].includes(act))
    this.cue.next=act;
   return
  }
  if(p.drawing&&['light','heavy','skill','execute','ultimate','drink'].includes(act))return;
  if(act==='light')p.suppressLight=false;
  if(this.hero===0){
   const attack=act==='light'||act==='heavy';
   if(p.act==='stance'){
    if(attack){p.choice ||= act;return}
    if(['skill','block','parry','jump','roll','drink','use'].includes(act)){
     this.dropStance();
     if(act==='skill')return
    }
   }else if(p.queue==='skill'){
    // A quick C + click can arrive before the next simulation tick.
    if(attack){p.follow ||= act;return}
    if(act==='skill'){p.queue=p.follow='';return}
    if(act==='block'||act==='parry')p.queue=p.follow=''
   }
  }
  if(act==='block'||act==='parry'){
   if(this.hero!==0){this.send('toast','烬羽骑士专属  ·  赤日盾',1.2);return}
   // Commit once, on the key edge. A tap cannot queue another parry.
   const swinging=p.act==='light'||p.act==='heavy';
   if(act==='block'){
    if(p.st>0)this.interruptMelee();
    return
   }
   if(!swinging&&(p.act!=='idle'||p.queue==='execute'||p.queue==='ultimate'))return;
   if(p.st<PARRY.cost){this.send('tired');this.send('toast','体力不足，无法弹反',.8);return}
   this.interruptMelee();
   p.queue=p.follow='';p.chain=0;p.moveSet=null;p.blocking=false;
   p.st-=PARRY.cost;this.stWait=.66;
   setAction(p,'parry',PARRY.active);this.send('sound','parryStart');
   return
  }
  if(act==='execute'||act==='ultimate'){
   if(act==='ultimate'&&this.energy<CHARGE.max){
    this.send('toast',L('命中敌人蓄能  ·  ','Land hits to charge  ·  ')+this.energy+' / '+CHARGE.max,1.2);return
   }
   if(!this.targetFor(act)){
    this.send('toast',act==='ultimate'?'靠近敌人后再释放大招':this.inBoss?
     (this.boss.act==='broken'?'再靠近守钟人一点':this.hero===0?'弹反成功或击破韧性后可处决':'击破守钟人的韧性后可处决'):'靠近生命值剩四成以内的敌人可处决',1.4);return
   }
   // An ultimate can rise straight from the low guard without redrawing the shield.
   if(p.act==='stance'&&act==='execute')this.dropStance();
   // Keep a press made during hit stop or recovery, even with light attack held.
   p.follow='';p.queue=act;p.until=max(.6,p.dur-p.age+.08);return
  }
  if(p.queue==='execute'||p.queue==='ultimate')return;
  if(act==='lock'){
   if(this.lock)this.lock=null;
   else{this.lock=this.near;if(!this.lock){this.yaw=p.yaw;this.pitch=.091;this.send('toast','附近没有可锁定的敌人',1.1)}else this.send('sound','lock')}
   return
  }
  if(act==='use'){
   if(!this.prompt){this.send('toast','靠近灯台或日晶后再交互',1.25);return}
   if(!this.relic&&distance(p,relic)<2.35){
    this.relic=true;this.send('toast','获得日晶  ·  攻击力提升 25%',2.1);this.send('spark',relic,0xffe894,55);this.send('sound','relic')
   }else{
    this.checkpoint=distance(p,lamps[1])<2.5;p.hp=p.max;this.flasks=3;p.st=STAMINA;
    this.send('toast','灯火重燃  ·  生命与余晖瓶已恢复',1.8);this.send('spark',p,0xffc25b,36);this.send('sound','rest')
   }return
  }
  if(act==='skill'&&p.cool>0){this.send('toast',t(this.spec.skill)+'  ·  '+Math.ceil(p.cool)+L(' 秒后可用','s cooldown'),.85);return}
  if((p.queue==='roll'||p.queue==='jump')&&act!=='roll'&&act!=='jump'){
   // Space and an attack may arrive during the very same render frame.
   if(p.queue==='jump'&&(act==='light'||act==='heavy'))p.follow=act;
   return
  }
  // A buffered skill takes precedence over repeated attack clicks.
  if(p.queue==='skill'&&(act==='light'||act==='heavy'))return;
  if(p.queue==='heavy'&&act==='light')return;
  if(p.queue==='light'&&p.act==='idle'&&(act==='light'||act==='heavy')){
   p.follow=act;return
  }
  p.follow='';p.queue=act;
  const chainInput=p.act==='light'&&(act==='light'||act==='heavy'||act==='skill');
  p.until=chainInput?max(.38,p.link-p.age+.08):(act==='roll'||act==='jump')?.34:.39
 }
 selectHero(id){
  if(!HEROES[id]||this.state!=='play'||this.hero===id)return false;
  const p=this.p;
  if(this.combat||this.inBoss||p.act!=='idle'||this.moons.length||this.arts.some(a=>a.pose==='comet'&&a.flying)){
   this.send('toast','脱离战斗、站稳后可换人',1.35);return false
  }
  this.hero=id;this.arts=[];
  const spec=HEROES[id];
  p.hp=spec.hp*(p.hp/p.max);p.max=spec.hp;
  p.blocking=false;p.raise=p.blockKick=0;
  p.hero=id;p.chain=0;p.queue=p.follow='';p.ward=0;p.combo=0;p.move=p.run=0;
  this.send('hero',id);this.send('sound','change');
  return true
 }
 get spec(){return HEROES[this.hero]}
 get ultimate(){return this.hero===0?WINGS:ULTIMATE}
 dropStance(){
  const p=this.p;
  p.choice=p.queue=p.follow='';p.moveSet=null;setAction(p,'idle',0)
 }
 releaseArt(){
  const p=this.p,m=STARFIRE[p.choice];
  p.choice='';
  if(p.st<m.cost){
   this.send('tired');
   this.send('toast',t(m.name)+L('  ·  需要 '+m.cost+' 点体力','  ·  Needs '+m.cost+' stamina'),.77);
   return
  }
  p.st-=m.cost;this.stWait=.65;p.cool=this.spec.cd;p.moveSet=m;
  p.yaw=this.lock?bearing(p,this.lock):this.yaw;
  setAction(p,'skill',m.dur,m.wind);
  this.send('sound',m.pose==='comet'?'starDraw':'fireDraw')
 }
 castArt(p,m){
  const comet=m.pose==='comet';
  const a={pose:m.pose,yaw:p.yaw,x:p.x,z:p.z,age:0,arena:this.inBoss,
   duration:comet?(m.range-1.5)/m.speed+.34:.67,bursts:[],flying:comet,hit:new Set(),distance:0};
  this.arts.push(a);
  this.send('sound',m.pose);this.shake=comet?.063:.087;
  if(comet)return;
  for(const e of this.foes){
   if(!e.hp||(e.kind===2)!==this.inBoss)continue;
   if(distance(p,e)<=m.range && abs(wrap(bearing(p,e)-p.yaw))<=m.arc)
    this.damageEnemy(e,m.damage,true,m.guard)
  }
 }
 stepArts(dt){
  if(!this.arts.length)return;
  const m=STARFIRE.light;
  for(const a of this.arts){
   if(a.arena!==this.inBoss){a.age=a.duration;continue}
   a.age+=dt;
   if(!a.flying)continue;
   const end=min(m.range,1.5+a.age*m.speed),prev=a.distance;
   a.distance=end;a.flying=end<m.range;
   // Test the full swept segment in cast-local space to prevent tunnelling.
   for(const e of this.foes){
    if(!e.hp||a.hit.has(e)||(e.kind===2)!==a.arena)continue;
    const dx=e.x-a.x,dz=e.z-a.z,d=dx*sin(a.yaw)-dz*cos(a.yaw);
    const across=dx*cos(a.yaw)+dz*sin(a.yaw);
    if(d<0||d>m.range||hypot(across,d-clamp(d,prev,end))>m.width+(e.kind===2?.46:0))continue;
    a.hit.add(e);
    a.bursts.push({at:a.age,d,across,boss:e.kind===2});
    if(a.hit.size===1)this.send('sound','shatterStar');
    this.damageEnemy(e,m.damage,true,m.guard);this.send('spark',e,0x6cecff,31)
   }
  }
  this.arts=this.arts.filter(a=>a.age<a.duration)
 }
 actPlayer(dir,moving){
  const p=this.p,key=p.queue;if(!key)return;
  if(key==='execute'||key==='ultimate'){
   const canLink=p.impact&&['light','heavy','skill'].includes(p.act)&&(!p.moveSet?.again||p.second);
   if(p.act!=='idle'&&p.act!=='stance'&&!canLink&&!(p.act==='jump'&&p.landed)&&!(p.act==='roll'&&p.age>.48))return;
   p.queue=p.follow=p.choice='';
   const target=this.targetFor(key);
   if(target&&(key==='execute'||this.energy===CHARGE.max))this.beginSpecial(key,target);
   return
  }
  const atk=key==='light'||key==='heavy',dodge=key==='roll',spec=this.spec;
  if(p.act==='jump'){
   if(atk&&!p.moveSet&&p.age<leap.prep+leap.flight-.015){
    const slam=key==='heavy',cost=AIR[+slam].cost;
    if(p.st<cost){p.queue='';this.send('tired');return}
    p.queue='';p.st-=cost;this.stWait=.49;p.moveSet=AIR[+slam];
    p.wind=slam?leap.prep+leap.flight:clamp(p.age+.145,leap.prep+.26,leap.prep+leap.flight-.01);
    p.dur+=slam?.19:.045;p.airStart=p.age;
    const e=this.lock||this.near;
    if(e&&distance(p,e)<5.5)p.yaw=bearing(p,e);
    if(slam)this.send('sound','charge');
   }
   return
  }
  const link=p.act==='light'&&p.age>=p.link;
  const evade=(dodge||key==='jump')&&(p.act==='light'||p.act==='heavy');
  const rollAttack=p.act==='roll'&&p.age>.483&&atk;
  const artDodge=(dodge||key==='jump')&&this.hero===0&&p.act==='skill'&&p.age>=p.wind+.1;
  if(p.act!=='idle'&&!artDodge&&!evade&&!rollAttack&&!(link&&(atk||key==='skill')))return;
  if(this.hero===0&&key==='skill'){
   p.choice=p.follow||'';p.queue=p.follow='';p.chain=p.combo=0;p.blocking=false;
   p.reverse=false;p.moveSet=null;setAction(p,'stance',0);
   this.send('sound','stance');this.send('cast',p,0);return
  }
  const chain=p.chain>0?p.combo+1:0;
  const rush=rollAttack||p.act==='idle'&&p.run>.58&&moving;
  const i=rush?0:chain%LIGHT.length;
  const branch=chain>=4?3:chain>=2?2:chain;
  const move=key==='skill'?SKILLS[this.hero]:key==='heavy'?HEAVY[branch]:key==='light'?(rush?RUSH:LIGHT[i]):null;
  const cost=key==='light'?spec.light:move?.cost??({roll:21,jump:10,drink:0,skill:0}[key]);
  if(cost===undefined){p.queue='';return}
  if(p.st<cost){if(p.until<.08)this.send('tired');return}
  if(evade){
   const next=key==='jump'?p.follow:'';
   this.interruptMelee();p.follow=next
  }
  p.queue='';p.moveSet=move;p.chain=0;p.reverse=false;
  if(key==='drink'){
   if(!this.flasks||p.hp===p.max){this.send('toast',this.flasks?'生命值已满':'余晖瓶已空，返回灯台可补充',1.25);return}
   setAction(p,'drink',.99,.56);this.send('sound','drink');return
  }
  p.st-=cost;this.stWait=.51;
  if(dodge){
   p.yaw=moving?dir:this.lock?bearing(p,this.lock)+PI:this.yaw;
   setAction(p,'roll',.56);p.iframes=.405;this.send('sound','roll');return
  }
  if(key==='jump'){
   if(this.lock)p.yaw=bearing(p,this.lock);else if(moving)p.yaw=dir;
   setAction(p,'jump',leap.prep+leap.flight+leap.settle);
   p.airX=moving?sin(dir):0;p.airZ=moving?-cos(dir):0;p.airSpeed=(p.run>.45?6.96:4.82)*spec.speed;
   p.landed=false;p.airStart=0;this.send('sound','jump');
   if(p.follow){p.queue=p.follow;p.follow='';p.until=.24}
   return
  }
  const e=this.lock||this.near;
  const seeking=key==='skill'&&this.hero===1;
  if(e&&distance(p,e)<(seeking?14:5.1))p.yaw=bearing(p,e);else p.yaw=moving?dir:this.yaw;
  if(key==='skill'){
   p.cool=spec.cd;p.iframes=this.hero===2?.47:0;
   setAction(p,key,move.dur,move.wind);
   this.send('cast',p,this.hero);this.send('sound',this.hero===1?'moon':'forest');return
  }
  if(key==='light'){
   p.combo=i;p.reverse=move.pose==='back';p.link=move.link*spec.tempo;
   p.chain=(move.dur+.33)*spec.tempo;
   if(p.follow){p.queue=p.follow;p.follow='';p.until=p.link+.08}
  }else this.send('sound','charge');
  setAction(p,key,move.dur*spec.tempo,move.wind*spec.tempo)
 }
 beginSpecial(key,e){
  const p=this.p,finisher=key==='execute',move=finisher?EXECUTE:this.ultimate,wings=move===WINGS;
  const axis=bearing(p,e),d=distance(p,e),boss=e.kind===2;
  if(!finisher)this.energy=0;
  // Snapshot the cause of the opening before the animation freezes enemy time.
  const fromParry=finisher&&e.act==='parried';
  const lateral=cos(axis)*p.x+sin(axis)*(p.z-center);
  const cue=this.cue={finisher,fromParry,wings,fromStance:p.act==='stance',move,target:e,axis,px:p.x,pz:p.z,tx:e.x,tz:e.z,
   from:p.yaw,view:this.yaw,facing:e.yaw,age:0,wind:move.wind,dur:move.dur,
   advance:finisher?d-(boss?1.66:1.06):min(.95,max(0,d-(boss?1.93:1.45))),
   side:lateral>7?-1:1};
  p.cue=cue;p.blocking=false;
  if(finisher){e.cue=cue;e.shove=0}
  p.shove=p.height=p.run=p.gait=p.strafe=p.move=p.chain=p.combo=0;
  p.moveSet=null;p.reverse=false;
  setAction(p,key,move.dur,move.wind);
  if(wings){
   cue.art={pose:'wings',x:p.x,z:p.z,yaw:axis,age:0,arena:this.inBoss,duration:2.42,height:0,targetDistance:d-cue.advance};
   this.arts.push(cue.art)
  }
  this.send('cinema',cue);this.send('sound',finisher?'draw':wings?'ignite':'summon')
 }
 specialImpact(cue){
  const {finisher,target,move,tx:x,tz:z}=cue;
  if(finisher){
   this.damageEnemy(target,move.damage,true,0,'execute')
  }else{
   for(const e of this.foes){
    if(!e.hp||(e.kind===2)!==this.inBoss)continue;
    const hit=cue.wings?distance(this.p,e)<=move.radius&&abs(wrap(bearing(this.p,e)-cue.axis))<=move.arc:
     distance(e,{x,z})<=move.radius;
    if(hit)this.damageEnemy(e,move.damage,true,move.guard,'ultimate')
   }
  }
  this.hitStop=cue.wings?0:finisher?.112:.14;this.shake=finisher?.105:cue.wings?.134:.171;
  this.send('impact',cue);this.send('sound',finisher?'sever':cue.wings?'wingCut':'toll')
 }
 stepSpecial(dt){
  const c=this.cue,{finisher,target:e,axis,wind,dur}=c,p=this.p;
  p.raise=max(0,p.raise-dt*7);
  const age=p.age=c.age=min(dur,c.age+dt);
  // Let trailing fire disperse if an execution follows the attack.
  if(this.arts.length){
   for(const a of this.arts)if(a!==c.art&&!a.flying)a.age+=dt;
   this.arts=this.arts.filter(a=>a.age<a.duration)
  }
  const smooth=u=>(u=clamp(u),u*u*(3-2*u));
  const faceTime=smooth(age/.27);
  p.yaw=turn(c.from,axis,faceTime);
  if(c.wings)this.yaw=turn(c.view,axis,smooth(age/.4));
  if(finisher)e.yaw=turn(c.facing,axis+PI,smooth(age/.36));
  const drift=finisher?smooth(age/.54):c.wings?smooth((age-.36)/.29):smooth((age-.27)/.9);
  const withdraw=finisher?.53*smooth((age-wind-.27)/.48):0;
  const drive=finisher&&e.kind===2?.31*(smooth((age-wind+.17)/.17)-smooth((age-wind-.25)/.23)):0;
  const d=c.advance*drift+drive-withdraw;
  p.x=c.px+sin(axis)*d;p.z=c.pz-cos(axis)*d;
  if(c.wings){
   const u=clamp((age-.105)/(wind-.105));
   p.height=4*.87*u*(1-u);
   c.art.height=p.height
  }else if(!finisher){
   const u=clamp((age-.26)/(wind-.26));
   p.height=4*1.83*u*(1-u)
  }
  this.restrict(p);
  if(c.wings){
   c.art.age=age;
   if(!p.impact){c.art.x=p.x;c.art.z=p.z}
  }
  if(!p.impact&&age>=wind){p.impact=true;this.specialImpact(c)}
  if(age<dur-1e-9)return;
  p.height=0;p.cue=null;this.cue=null;p.iframes=max(p.iframes,.18);
  setAction(p,'idle',0);
  if(finisher){
   e.cue=null;
   if(e.hp>0&&(e.kind===2||e.act==='parried'))this.recoverGuard(e)
  }
  if(this.boss.hp<=0){this.end('win');return}
  this.combat=this.inBoss||this.foes.some(a=>a.hp>0&&a.aggro);
  this.solve(0);
  if(c.next)this.input(c.next)
 }
 strike(p,move){
  const skill=p.act==='skill',hero=this.hero;
  const strong=move.guard>=40;
  const fin=move.pose==='slam';
  if(skill&&hero===0){this.send('move',move.name,0);this.castArt(p,move);return}
  this.send('sound',strong||fin?'swing2':move.pose==='thrust'?'rush':'swing');
  this.send('move',move.name||this.spec.skill,p.act==='light'?p.combo+1:0);
  if(move.hold){
   this.moons.push({x:p.x,z:p.z,yaw:p.yaw,age:0,hit:new Set(),arena:this.inBoss,edge:move,ink:this.spec.color});
   this.send('sound','edge');this.shake=.045;return
  }
  if(skill&&hero===1){
   this.moons.push({x:p.x,z:p.z,yaw:p.yaw,age:0,hit:new Set(),arena:this.inBoss});
   return
  }
  if(skill&&hero===2)p.ward=4;
  if(skill||fin||move===HEAVY[2]){
   this.send('pulse',p,skill?hero:fin?3:4,move.range);
   if(fin)this.shake=.071
  }
  for(const e of this.foes){
   if(!e.hp||(e.kind===2)!==this.inBoss)continue;
   const a=abs(wrap(bearing(p,e)-p.yaw)),d=distance(p,e);
   if(d<move.range+(e.kind===2?.48:0)&&a<=move.arc){
    this.damageEnemy(e,move.damage,strong,move.guard);
    if(skill&&hero===2&&e.kind===1&&e.hp>0)e.shove=13
   }
  }
 }
 stepJump(p,dir,len,dt){
  const u=clamp((p.age-leap.prep)/leap.flight);
  // The visual rig, shockwave collision and shadow all use this same height.
  p.height=4*leap.height*u*(1-u);
  if(u<1){
   const t=1-exp(-dt*(len>.05?8:1.55));
   p.airX=mix(p.airX,len*sin(dir),t);p.airZ=mix(p.airZ,-len*cos(dir),t);
   let speed=p.airSpeed*(p.moveSet&&u>.62?.67:1);
   if(this.lock){
    face(p,bearing(p,this.lock),dt*11);
    if(p.moveSet&&distance(p,this.lock)<1.9&&p.airX*sin(p.yaw)-p.airZ*cos(p.yaw)>.55)speed*=.12
   }else if(len>.08&&!p.moveSet)face(p,dir,dt*7);
   p.x+=speed*p.airX*dt;p.z+=speed*p.airZ*dt
  }else if(!p.landed){
   p.landed=true;this.send('land',p);this.send('sound','land');
   if(!p.moveSet)this.shake=.027
  }
  if(p.moveSet&&!p.impact&&p.age>=p.wind){
   p.impact=true;this.strike(p,p.moveSet)
  }
 }
 stepMoons(dt){
  for(const m of this.moons){
   if(m.arena!==this.inBoss){m.age=1;continue}
   const speed=m.edge?23:18;
   m.age+=dt;velocity(m,speed,m.yaw,dt);
   for(const e of this.foes){
    if(!e.hp||m.hit.has(e)||(e.kind===2)!==m.arena)continue;
    if(m.edge){
     const dx=e.x-m.x,dz=e.z-m.z,along=dx*sin(m.yaw)-dz*cos(m.yaw);
     const width=(m.edge===EDGE[1]?1.7:1.25)+(e.kind===2?.46:.25);
     if(along+speed*m.age>m.edge.range+1e-6||abs(dx*cos(m.yaw)+dz*sin(m.yaw))>width||
        along>0||along< -dt*speed-.001)continue;
     m.hit.add(e);this.damageEnemy(e,m.edge.damage,true,m.edge.guard);
     this.send('spark',e,this.spec.ink,24);continue
    }
    if(distance(e,m)<(e.kind===2?1.54:1.2)){
     m.hit.add(e);this.damageEnemy(e,SKILLS[1].damage,true,SKILLS[1].guard);
     this.send('pulse',e,1,1.8);
    }
   }
  }
  this.moons=this.moons.filter(m=>m.age<(m.edge?m.edge.range/23:SKILLS[1].range/18))
 }
 startWave(e,phaseChange){
  e.remaining=0;e.echo=this.difficulty.echo;
  const wind=phaseChange?1.42:1.16;
  setAction(e,'wave',wind+(e.echo?1.99:phaseChange?.88:.82),wind);
  this.send('sound','phase')
 }
 emitWave(e){
  this.waves.push({x:e.x,z:e.z,r:.32,age:0,touched:false});
  this.send('spark',e,0xffb550,55);this.send('sound','impact');this.shake=.085
 }
 secondPhase(e){
  e.phase=2;e.step=0;this.blades.length=0;this.startWave(e,true);
  this.send('toast',e.echo?'第二声钟响  ·  连续躲过两道光环':'第二声钟响  ·  跳跃或翻滚越过光环',2.25)
 }
 breakGuard(e){
  // The switch cancels the current hit frame, including an incoming dash or shockwave.
  e.remaining=0;e.echo=false;
  setAction(e,'broken',GUARD.seconds);
  e.shove=e.move=e.run=e.cool=0;this.waves.length=this.blades.length=0;
  this.p.st=min(STAMINA,this.p.st+GUARD.refund);this.stWait=.13;
  this.breakCount++;this.hitStop=.105;this.shake=.157;
  this.send('break',e);this.send('sound','break')
 }
 recoverGuard(e){
  if(e.act==='broken')e.poise=GUARD.max;
  if(e.kind===2&&e.phase===1&&e.hp<=e.max*.5)this.secondPhase(e);
  else{setAction(e,'idle',0);e.cool=e.phase===2?.24:.37}
 }
 damageEnemy(e,n,heavy,guard=heavy?GUARD.heavy:GUARD.light,source='normal'){
  if(!e.hp||this.state!=='play')return;
  const p=this.p,boss=e.kind===2,parried=e.act==='parried';
  const broken=e.act==='broken'||(parried&&source==='execute');
  // No energy from misses or the ultimate's own blast.
  if(source!=='ultimate'&&this.energy<CHARGE.max){
   this.energy=min(CHARGE.max,this.energy+(source==='execute'?CHARGE.execute:heavy?CHARGE.heavy:CHARGE.light));
   if(this.energy===CHARGE.max)this.send('charged')
  }
  // An execution spends its opening. Do not multiply it by the stagger bonus again.
  const amount=source==='execute'?n:Math.round(n*this.power*(broken?1+GUARD.bonus/100:1));
  e.hp=max(0,e.hp-amount);e.flash=1;e.aggro=true;
  e.shove=broken||parried?0:heavy?(boss?1.6:3.4):1.23;e.shoveYaw=bearing(p,e);
  this.hitStop=broken?0:heavy?.066:.043;this.shake=heavy?.096:.048;
  this.send('spark',e,broken?0xffeda1:0xffcd7d,heavy?29:15);
  this.send('hit',e,amount,broken||source!=='normal',heavy);
  if(source==='normal')this.send('sound',broken?'punish':heavy?'impact':'clang');
  if(e.hp<=0){
   const id=this.foes.indexOf(e);if(this.lock===e)this.lock=null;
   if(!this.defeated.has(id)){
    this.defeated.add(id);this.score+=boss?500:75;this.kills++;
    if(!boss)this.send('toast','钟屑  +75',1.45)
   }
   e.aggro=false;e.fall=0;this.send('spark',e,0xff9b48,48);
   if(boss){
    this.waves=[];this.blades=[];e.height=0;e.bound=true;
    if(!this.cue)this.end('win')
   }return
  }
  if(boss){
   if(broken)return; // Extra hits cannot shorten, refresh or chain the stun.
   e.poise=max(0,e.poise-guard*(this.mode==='legendary'?.5:1));
   if(!e.poise)this.breakGuard(e);
   else if(!parried&&e.phase===1&&e.hp<=e.max*.5)this.secondPhase(e);
   return
  }
  if(heavy||e.act==='idle'||++e.staggerHits>=3){
   setAction(e,'stun',heavy?.65:.35);e.cool=.15;e.staggerHits=0
  }
 }
 damagePlayer(attacker,n,fromBoss=attacker===this.boss){
  const p=this.p;if(this.cue||p.iframes>0||p.hp<=0||this.state!=='play')return;
  const scale=fromBoss||this.assist?this.difficulty.damage:1;
  const hit=Math.round(n*scale*(p.ward>0?.4:1));
  const parry=p.act==='parry',guard=p.blocking&&p.act==='idle'&&p.st>0;
  if(this.hero===0&&(guard||parry)&&abs(wrap(bearing(p,attacker)-p.yaw))<=BLOCK.arc){
   // Difficulty is already applied. Both defences lose the same fractional HP.
   const loss=Number((hit*BLOCK.fraction).toFixed(2));
   p.hp=max(0,Number((p.hp-loss).toFixed(6)));
   p.blockKick=parry?1:.64;p.shove=0;this.shake=parry?.107:.052;
   if(!parry){p.st=max(0,p.st-BLOCK.cost);this.stWait=.62}
   if(!p.hp){this.deaths++;this.end('dead');return}
   if(parry){
    setAction(p,'idle',0);p.queue=p.follow='';p.raise=1;
    const e=fromBoss?this.boss:attacker;
    setAction(e,'parried',PARRY.opening);
    e.remaining=e.shove=e.move=e.run=e.cool=0;e.echo=false;
    if(fromBoss)this.waves.length=this.blades.length=0;
    this.send('parry',loss);this.send('sound','parry')
   }else{
    const exhausted=p.st===0;
    if(exhausted){
     p.blocking=false;p.queue=p.follow='';p.chain=0;
     setAction(p,'stun',BLOCK.stagger);this.send('tired')
    }
    this.send('block',loss,exhausted);this.send('sound',exhausted?'break':'block')
   }
   return
  }
  p.blocking=false;
  p.hp=max(0,p.hp-hit);p.flash=.81;p.iframes=.68;p.shove=5;p.shoveYaw=bearing(attacker,p);
  this.damageGlow=.96;this.shake=.135;this.hitStop=.044;
  this.send('spark',p,0xf27442,20);this.send('sound','hurt');
  if(!p.hp){this.deaths++;this.end('dead');return}
  if(p.act==='jump'||p.ward>0||p.act==='skill')return;
  if(p.act==='stance')this.dropStance();
  if(p.act!=='heavy'||p.age<.34){
   const stun=p.act==='recover'?max(.34,p.dur-p.age):.34;
   setAction(p,'stun',stun);p.chain=0;p.moveSet=null
  }
 }
 end(outcome){
  const p=this.p,b=this.boss;
  p.blocking=false;this.state='ending';this.result=outcome;this.endTime=0;this.lock=null;
  if(outcome==='win'){
   // Back out of the bell's footprint. At the arena rim, pivot towards
   // the free side so clamping the player cannot leave them inside the bell.
   const initial=bearing(p,b),d=distance(p,b),target=clamp(d,3.96,6.2);
   const radius=hypot(b.x,b.z-center),inward=atan2(b.x,center-b.z);
   const limit=radius+target<=11.95?PI:
    Math.acos(clamp((radius**2+target**2-11.95**2)/(2*radius*target),-1,1));
   const axis=inward+clamp(wrap(initial-inward),-limit,limit);
   this.finale={waiting:true,done:false,age:0,axis,initial,target,x:b.x,z:b.z,from:p.yaw,facing:b.yaw,
    gap:d,side:cos(axis)*b.x+sin(axis)*(b.z-center)>0?-1:1};
   p.queue=p.choice=p.follow='';p.chain=0;p.moveSet=null;p.shove=0;
   b.aggro=false;b.shove=b.move=b.run=0;b.remaining=0;b.bound=true;
   setAction(b,'bound',0);setAction(p,'idle',0);
   this.combat=false;this.hitStop=0;this.moons.length=this.blades.length=this.waves.length=0
  }
  this.send('sound',outcome==='win'?'yield':outcome);this.send('ending')
 }
 startSeal(){
  const c=this.finale;
  if(!c?.waiting||c.done)return;
  this.sealQueued=false;c.waiting=false;c.age=0;
  this.state='sealing';this.arts.length=0;
  setAction(this.p,'seal',SEAL.duration,SEAL.impact);
  this.p.rite=this.boss.rite=c;
  this.send('sealStart');this.send('sound','sealDraw')
 }
 finishVictory(){
  const c=this.finale;
  if(!c||c.done||this.state==='ending')return;
  this.sealed=!c.waiting;c.done=true;
  if(this.sealed)c.age=SEAL.duration;
  this.state='win';this.send('sound','win');this.send('result','win')
 }
 stepFinale(dt){
  const c=this.finale,b=this.boss,p=this.p;
  if(c.done)return;
  const smooth=u=>(u=clamp(u),u*u*(3-2*u));
  b.age+=dt;p.raise=max(0,p.raise-7*dt);p.height=max(0,p.height-dt*5);
  if(this.state==='ending'){
   this.endTime+=dt;
   const u=smooth(this.endTime/1.17);
   const angle=turn(c.initial,c.axis,u);
   p.yaw=turn(c.from,angle,smooth(this.endTime/.42));
   b.yaw=turn(c.facing,angle+PI,smooth(this.endTime/.59));
   const gap=mix(c.gap,c.target,u);
   p.x=c.x-sin(angle)*gap;p.z=c.z+cos(angle)*gap;this.restrict(p);
   const stride=sin(PI*u)*min(1,abs(c.target-c.gap)*2+abs(wrap(c.axis-c.initial)));
   animate(p,stride,c.gap>9?stride:0,dt);p.gait=stride*(c.gap<3.96?-1:1);
   p.age+=dt;
   if(this.endTime>=1.32){
    this.state='win';p.move=p.run=p.gait=p.strafe=0;
    c.axis=p.yaw=bearing(p,b);c.gap=distance(p,b);
    if(this.sealQueued)this.startSeal();else this.send('sealReady')
   }
   return
  }
  if(c.waiting)return;
  const prev=c.age;
  c.age=p.age=min(SEAL.duration,prev+dt);
  for(const [at,sound] of SEAL.beats){
   if(prev<at&&c.age>=at){
    this.send('sound',sound);
    if(at===SEAL.impact){p.impact=true;this.shake=.185;this.send('sealImpact')}
   }
  }
  if(c.age>=SEAL.duration)this.finishVictory()
 }
 // A tap follows the original move, including combo finishers. Holding
 // past the initial windup suspends the hit until the player lets go.
 drawEdge(dt,input){
  const p=this.p;
  if(p.act!=='heavy'||p.impact||(p.moveSet?.hold&&!p.drawing))return;
  if(input.heavyHeld && (p.age<.11||p.drawing)){
   p.holdTime+=dt;
   if(p.holdTime<.11)return;
   if(!p.drawing){
    p.drawing={original:p.moveSet,level:0};p.queue=p.follow='';
    p.moveSet=EDGE[0];p.wind=.5;p.dur=1.6;
   }
   p.age=min(.32,p.holdTime*.69)-dt;
   const q=p.drawing,available=p.st+q.original.cost;
   const next=EDGE[q.level];
   if(next&&p.holdTime+1e-8>=next.hold&&available>=next.cost){
    q.level++;this.send('sound',q.level===2?'edgeFull':'edgeReady')
   }
  }else if(p.drawing){
   const {original,level}=p.drawing;
   const move=EDGE[level-1]||original;
   p.st-=move.cost-original.cost;this.stWait=.51;
   p.moveSet=move;setAction(p,'heavy',move.dur*this.spec.tempo,move.wind*this.spec.tempo);
   if(!level)p.age=min(.11,p.wind*.55)
  }
 }
 stepPlayer(dt,input){
  const p=this.p,len=min(1,hypot(input.x,input.y)),dir=this.yaw+atan2(input.x,input.y);
  if(len>.06)this.started=true;
  p.iframes-=dt;p.until-=dt;p.chain-=dt;
  p.cool=max(0,p.cool-dt);p.ward=max(0,p.ward-dt);
  if(p.until<=0){p.queue='';p.follow=''}
  this.stWait-=dt;
  const shield=this.hero===0&&!!input.blockHeld;
  if(this.stWait<=0&&p.act!=='heavy'&&p.act!=='roll')p.st=min(STAMINA,p.st+dt*(this.assist?42:31)*(shield?.3:1));
  p.aim=mix(p.aim,this.lock?1:0,1-exp(-dt*13));
  const airAttack=p.act==='jump'&&!p.moveSet&&p.age>leap.prep;
  if(shield){
   this.started=true;
   if(!p.queue&&p.impact&&(p.act==='light'||p.act==='heavy')&&p.age>=p.wind+.08){
    p.moveSet=null;setAction(p,'idle',0)
   }
  }
  if(!input.lightHeld)p.suppressLight=false;
  if(!p.suppressLight&&!shield&&input.lightHeld&&!p.queue&&p.st>=this.spec.light&&(p.act==='idle'||p.act==='light'||airAttack)){p.queue='light';p.until=dt*1.5}
  this.actPlayer(dir,len>.06);if(this.cue)return;
  this.drawEdge(dt,input);
  if(p.act==='stance'&&p.choice&&p.age>=STARFIRE.ready-1e-9)this.releaseArt();
  p.age+=dt;
  let walk=0,run=0;
  if(p.act==='parry'&&p.age>PARRY.active+1e-9){
   const over=p.age-PARRY.active;
   setAction(p,'recover',PARRY.recovery);p.age=over;
   this.send('miss')
  }
  p.blocking=shield&&p.act==='idle'&&p.st>0;
  p.raise=clamp(p.raise+(p.act==='parry'?23:p.blocking?8:-7)*dt);
  if(p.act==='parry'){
   face(p,this.lock?bearing(p,this.lock):this.yaw,dt*22)
  }else if(p.blocking||p.act==='stance'){
   face(p,this.lock?bearing(p,this.lock):this.yaw,dt*22);
   if(len>.06){
    walk=.63*len;p.back=cos(dir-p.yaw)<0;
    velocity(p,2.12*this.spec.speed*len,dir,dt)
   }
  }else if(p.act==='idle'){
   if(len>.06){
    run=input.sprint&&p.st>1&&(!p.spent||p.st>18)?1:0;
    if(run){p.spent=false;p.st=max(0,p.st-dt*13);this.stWait=.48;if(p.st<=1)p.spent=true}
    walk=len;p.back=!!this.lock&&cos(dir-p.yaw)<0;
    velocity(p,(run?7.07:this.lock?3.97:4.66)*this.spec.speed*len,dir,dt);
    if(!this.lock)face(p,dir,dt*20)
   }
   if(this.lock)face(p,bearing(p,this.lock),dt*17)
  }else if(p.act==='jump'){
   this.stepJump(p,dir,len,dt)
  }else if(p.act==='roll'){
   velocity(p,3.71/.56*PI/2*sin(PI*clamp(p.age/p.dur)),p.yaw,dt)
  }else if(p.drawing||p.act==='drink'){
   const rate=p.drawing ? .38 : .5;
   walk=len*rate;
   if(len>.06)velocity(p,(this.lock?3.97:4.66)*this.spec.speed*walk,dir,dt);
   face(p,this.lock?bearing(p,this.lock):p.drawing?this.yaw:len>.06?dir:p.yaw,dt*17);
   if(!p.drawing&&!p.impact&&p.age>=p.wind){
    p.impact=true;this.flasks--;p.hp=min(p.max,p.hp+this.potion);this.send('spark',p,0x92f4c0,45);this.send('sound','heal')
   }
  }else if(p.moveSet&&p.act!=='stun'){
   const m=p.moveSet;
   if(!p.impact){
    const e=m.hold||p.act==='skill'&&this.hero===0?this.lock:this.lock||this.near;
    if(e&&distance(p,e)<(p.act==='skill'||m.hold?18:4))face(p,bearing(p,e),dt*12);
    if(m.step){
     const advance=m.step*(clamp(p.age/p.wind)**1.6-clamp((p.age-dt)/p.wind)**1.6);
     const gap=e?max(0,distance(p,e)-(e.kind===2?1.74:1.12)):advance;
     velocity(p,min(gap,advance),p.yaw,1);
    }
    if(p.age>=p.wind){p.impact=true;this.strike(p,m)}
   }
   if(m.again&&p.age>=m.again&&!p.second){
    p.second=true;this.strike(p,m)
   }
  }
  if(p.act!=='idle'&&p.act!=='parry'&&p.act!=='stance'&&p.age>=p.dur-1e-9){setAction(p,'idle',0);p.moveSet=null}
  const strafe=this.lock||p.blocking||p.act==='stance'||p.drawing;
  const lateral=strafe?sin(dir-p.yaw)*walk:0;
  p.strafe=mix(p.strafe,lateral,1-exp(-dt*14));
  p.gait=mix(p.gait,(strafe?cos(dir-p.yaw):1)*walk,1-exp(-dt*13));
  animate(p,walk,run,dt)
 }
 // The first approach stays familiar. Later moves depend on spacing, with a
 // different sequence after the second bell. Never aim a shot after release.
 bossChoice(e,d){
  const n=e.step;
  if(d>4.2){
   if(!n)return 'dash';
   return ['dash','rift','vault'][n%3]
  }
  const order=e.phase===2?['vault','cleave','wave','reap','rift','smash','cleave']:
   ['cleave','reap','smash','rift','cleave','vault'];
  return order[n%order.length]
 }
 bossAttack(e,act,follow=false){
  const pace=e.phase===2?1.13:1;
  if(act==='wave'){this.startWave(e,false);return}
  e.echo=false;
  if(follow){e.remaining--;e.reverse=!e.reverse}
  else e.remaining=(act==='cleave'||act==='dash')?this.difficulty.chain-1:0;
  const skill=SENTINEL[act];
  if(skill){
   setAction(e,act,(skill.wind+skill.recover)/pace,skill.wind/pace);
   this.send('sound',act+'Tell');
   return
  }
  const [duration,wind]=act==='dash'?[1.9,.95]:act==='smash'?[2.04,1.12]:[1.57,.82];
  // Keep the tell and recovery independent of the difficulty clock.
  const legend=this.mode==='legendary',tell=wind+(legend?.09:0);
  const recovery=e.remaining?(legend?.61:.36):(duration-wind)*(legend?1.16:.87);
  setAction(e,act,(tell+recovery)/pace,tell/pace);
  this.send('sound',follow?'returnSwing':'wind')
 }
 stepBlades(dt){
  const m=SENTINEL.rift,p=this.p;
  for(const b of this.blades){
   const prev=b.d;
   b.d=min(m.reach,b.d+dt*this.difficulty.speed*m.speed);
   const dx=p.x-b.x,dz=p.z-b.z;
   const along=dx*sin(b.yaw)-dz*cos(b.yaw),side=dx*cos(b.yaw)+dz*sin(b.yaw);
   if(!b.spent&&along>0&&hypot(side,along-clamp(along,prev,b.d))<=m.width){
    b.spent=true;
    this.damagePlayer(b,b.damage,true)
   }
  }
  this.blades=this.blades.filter(b=>!b.spent&&b.d<m.reach)
 }
 // Once airborne the landing point is fixed. A sidestep can bait a miss.
 vault(e,remaining,d){
  const flight=SENTINEL.vault.flight/(e.phase===2?1.13:1);
  if(remaining>flight||e.impact)return;
  if(!e.jumpPlan)e.jumpPlan={x:e.x,z:e.z,length:clamp(d-1.88,0,8.65)};
  const a=e.jumpPlan,u=clamp(1-remaining/flight),s=a.length*u;
  e.height=2.32*4*u*(1-u);
  e.x=a.x+sin(e.yaw)*s;e.z=a.z-cos(e.yaw)*s
 }
 sentinelImpact(e){
  const m=SENTINEL[e.act],p=this.p,n=m.damage+(e.phase===2?4:0);
  this.send('sound',e.act);
  if(e.act==='rift'){
   this.blades.push({x:e.x,z:e.z,yaw:e.yaw,d:0,damage:n,spent:false});
   return
  }
  const slam=e.act==='vault';
  this.shake=slam?.122:.068;
  this.send('spark',e,slam?0xffcd72:0x75f7e4,slam?39:24);
  if(distance(e,p)<=m.reach&&(slam||p.height<.66))this.damagePlayer(e,n)
 }
 enemy(e,dt){
  const boss=e.kind===2,p=this.p,d=distance(e,p),a=bearing(e,p),hot=e.phase===2;
  // Advance only the boss's action clock. Animation, tracking and contact
  // stay in sync. Both kinds of opening use unscaled player time.
  const open=e.act==='broken'||e.act==='parried';
  if(boss&&!open)dt*=e.act==='idle'?(this.difficulty.walkSpeed??this.difficulty.speed):this.difficulty.speed;
  e.cool-=dt;e.age+=dt;
  if(open){
   if(e.age>=e.dur||(e.act==='parried'&&e.dur-e.age<1e-9))this.recoverGuard(e);
   return
  }
  if(boss&&!this.inBoss||!boss&&this.inBoss){e.aggro=false;animate(e,0,0,dt);return}
  if(boss||d<7.65&&abs(p.z-e.home.z)<9.8)e.aggro=true;
  if(!boss&&(abs(p.z-e.home.z)>10.7||p.z<9.25||d>13.4)){
   e.aggro=false;
   if(this.lock===e)this.lock=null;
   if(e.act!=='idle')setAction(e,'idle',0)
  }
  if(!e.aggro){
   const walk=distance(e,e.home)>.19;
   if(walk){face(e,bearing(e,e.home),dt*6.9);velocity(e,2.18,e.yaw,dt)}
   else face(e,PI,dt*3);
   animate(e,walk?1:0,0,dt);return
  }
  const pace=hot?1.13:1;
  let walk=0,run=0;
  if(e.act==='idle'){
   face(e,a,dt*8.4);
   // Alternate long-range pressure with closing the gap for a dash or leap.
   const reach=boss?(e.step%3===1?14.45:9.65):2.63;
   if(e.cool<=0&&d<reach){
    e.reverse=e.step%2===1;
    if(boss){
     this.bossAttack(e,this.bossChoice(e,d))
    }else{setAction(e,'cleave',1.49,.82);this.send('sound','wind')}
    e.step++
   }else if(d>(boss?2.75:1.82)){
    walk=1;run=d>4?.65:0;velocity(e,(boss?2.38:1.88)*pace+.6*run,e.yaw,dt)
   }
  }else if(e.act!=='stun'){
   let left=e.wind-e.age;
   const lock=e.act==='vault'?SENTINEL.vault.flight/pace:e.act==='rift'?.39:e.act==='dash'?.48:.24;
   if(left>lock)face(e,a,dt*8);
   if(e.act==='vault')this.vault(e,left,d);
   if(e.act==='dash'&&left<.39&&left>-.065&&d>1.92)velocity(e,14.95,e.yaw,dt);
   if(e.act==='cleave'&&left<.26&&left>0&&d>(boss?2.25:1.46))velocity(e,2.15,e.yaw,dt);
   if(!e.impact&&left<=0){
    e.impact=true;const smash=e.act==='smash',dash=e.act==='dash';
    if(SENTINEL[e.act]){
     this.sentinelImpact(e)
    }else if(e.act==='wave'){
     this.emitWave(e)
    }else{
     this.send('sound',boss?'swing2':'swing');
     const reach=boss?(smash?4.5:dash?3.58:3.96):2.66;
     if(distance(p,e)<reach&&abs(wrap(bearing(e,p)-e.yaw))<(smash?.86:dash?1.03:1.71))this.damagePlayer(e,boss?(smash?43:dash?31:28)+(hot?4:0):18);
     if(smash){this.shake=.105;this.send('spark',{x:e.x+sin(e.yaw)*3.1,z:e.z-cos(e.yaw)*3.1},0xffa047,38);this.send('sound','impact')}
    }
   }
  }
  if(e.act==='wave'&&e.echo&&e.impact){
   if(!e.second&&e.age>=e.wind+.74){e.second=true;this.send('sound','echo')}
   if(e.age>=e.wind+1.26){e.echo=false;this.emitWave(e)}
  }
  if(e.act!=='idle'&&e.age>=e.dur){
   if(boss&&e.remaining>0&&d<5.3){
    this.bossAttack(e,this.difficulty.chain===3&&e.remaining===1?'smash':'cleave',true)
   }else{
    e.remaining=0;setAction(e,'idle',0);e.cool=hot?.21:boss?.35:.53
   }
  }
  animate(e,walk,run,dt)
 }
 restrict(a){
  if(this.inBoss&&(a===this.p||a===this.boss)){
   const d=hypot(a.x,a.z-center),r=a===this.p?12.01:11.41;
   if(d>r){a.x*=r/d;a.z=center+(a.z-center)*r/d}
  }else{
   a.z=clamp(a.z,a.kind===1?9.3:-21.2,48.06);const w=width(a.z)-1.06;a.x=clamp(a.x,-w,w)
  }
 }
 solve(dt){
  const all=[this.p,...this.foes].filter(a=>a.hp>0);
  for(let i=0;i<all.length;i++){
   let a=all[i];if(a.shove>.12){velocity(a,a.shove,a.shoveYaw,dt);a.shove*=exp(-8.1*dt)}
   this.restrict(a);
   for(let o of this.obstacles){
    const d=distance(a,o),r=o.r+(a.kind===2?.76:.33);
    if(d>0&&d<r){a.x=o.x+(a.x-o.x)/d*r;a.z=o.z+(a.z-o.z)/d*r}
   }
   for(let j=0;j<i;j++){
    let b=all[j],d=distance(a,b),r=a.kind===2?1.56:.96;
    if(d>=r||b.act==='roll')continue;
    const weigh=a.act==='broken'||a.act==='parried'?0:a.kind===2?.22:.56,dx=(a.x-b.x)/(d||1)*(r-d),dz=(a.z-b.z)/(d||1)*(r-d);
    a.x+=dx*weigh;a.z+=dz*weigh;b.x-=dx*(1-weigh);b.z-=dz*(1-weigh);this.restrict(b)
   }
   this.restrict(a)
  }
 }
 tick(dt,input){
  const p=this.p;
  p.blockKick=max(0,p.blockKick-dt*3.9);
  this.shake=max(0,this.shake-dt*.42);this.damageGlow=max(0,this.damageGlow-dt*1.43);
  for(let a of [p,...this.foes]){if(!a.hp&&!a.bound)a.fall+=dt;a.flash=max(0,a.flash-dt*6.75)}
  if(this.finale){
   for(const a of this.arts)a.age+=dt;
   this.arts=this.arts.filter(a=>a.age<a.duration);
   this.stepFinale(dt);return
  }
  if(this.state==='ending'){
   for(const a of this.arts)a.age+=dt;
   this.arts=this.arts.filter(a=>a.age<a.duration);
   p.height=max(0,p.height-dt*4.7);this.endTime+=dt;if(this.endTime>1.32){this.state=this.result;this.send('result',this.state)}
   return
  }
  if(this.state!=='play')return;
  if(this.hitStop>0){this.hitStop-=dt;return}
  if(this.started)this.time+=dt;
  // During either move only the staged actors advance. Enemy attacks, stun
  // countdowns and projectiles stay on their own clocks until control returns.
  if(this.cue){this.stepSpecial(dt);return}
  if(this.lock&&(!this.lock.hp||distance(p,this.lock)>18))this.lock=null;
  if(this.lock)this.yaw=turn(this.yaw,bearing(p,this.lock),dt*7.75);
  this.stepPlayer(dt,input);
  if(this.state!=='play')return;
  if(this.cue){this.stepSpecial(dt);return}
  this.stepMoons(dt);this.stepArts(dt);
  if(this.state!=='play')return;
  if(p.z<8.92&&!this.checkpoint){
   this.checkpoint=true;this.flasks=3;p.hp=p.max;
   this.send('spark',p,0xffed9a,38);this.send('sound','rest');this.send('toast','灯台已点亮  ·  生命与余晖瓶已恢复',2.45)
  }
  if(p.z<2.78&&!this.inBoss){
   this.inBoss=true;this.helped=true;this.lock=this.boss;this.boss.cool=.61;this.send('sound','phase');this.send('boss')
  }
  const zone=this.inBoss?3:p.z<13.1?2:p.z<24.2?1:0;
  if(this.area!==zone){this.area=zone;if(zone!==3)this.send('area',zone)}
  for(let e of this.foes)if(e.hp>0&&this.state==='play')this.enemy(e,dt);
  if(this.blades.length)this.stepBlades(dt);
  for(let w of this.waves){
   w.age+=dt*this.difficulty.speed;w.r=.4+8.8*w.age;let d=distance(w,p);
   if(!w.touched&&w.r>=d-.27){w.touched=true;if(d>w.r-.9&&p.height<.57)this.damagePlayer(w,34,true)}
  }
  this.waves=this.waves.filter(w=>w.age<2.68);
  this.combat=this.inBoss||this.foes.some(a=>a.hp>0&&a.aggro);
  if(this.combat&&!this.helped){this.helped=true;this.send('toast',this.lock?'敌人攻击落下前，翻滚闪避':'锁定敌人后，翻滚躲开攻击',2.1)}
  this.solve(dt)
 }
}
