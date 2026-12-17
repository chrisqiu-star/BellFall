import {L} from './i18n.js';
import {Game} from './game.js';

const drills=[
 {name:'横扫',act:'cleave',range:2.9},
 {name:'突进',act:'dash',range:7.2},
 {name:'重砸',act:'smash',range:3.12},
 {name:'冲击波',act:'wave',range:5.9},
 {name:'裂空刃',act:'rift',range:7.5},
 {name:'坠钟跃击',act:'vault',range:7.2},
 {name:'掠地回旋',act:'reap',range:3.15}
];

// One attack per round. Reuse the real movement, contact, guard, and
// execution clocks. No actor, timer, score or inventory belongs to both games.
export class GuardPractice extends Game{
 constructor(campaign,send=()=>{}){
  super(campaign.obstacles);
  this.mode=campaign.mode;this.send=send;
  this.round=0;this.blocks=0;this.parries=0;this.counters=0;this.best=null;
  this.beginRound()
 }
 get drill(){return drills[this.round%drills.length]}
 beginRound(){
  this.reset(false,true);
  this.inBoss=this.helped=this.combat=true;this.area=3;
  const b=this.boss;
  this.lock=b;b.aggro=true;b.cool=this.round?1.1:1.78;
  b.phase=this.drill.act==='wave'?2:1;
  this.p.z=b.z+this.drill.range;
  this.fired=false;this.wait=0;this.delay=null;this.guarded=false;
  this.connected=false;this.deflected=false;this.tooEarly=false;this.response=null
 }
 // A successful counter can now cross half HP in one hit on Story.
 // Stay in this drill instead of starting an unrequested phase-change wave.
 secondPhase(e){
  e.phase=2;
  this.recoverGuard(e)
 }
 enemy(e,dt){
  if(e!==this.boss)return;
  if(e.act!=='idle')return super.enemy(e,dt);
  if(this.fired||this.wait>0)return;
  if((e.cool-=dt)>0)return;
  this.fired=true;this.bossAttack(e,this.drill.act);
  // Isolate one wind-up even on combo difficulties.
  e.remaining=0
 }
 damagePlayer(a,n,boss){
  const {hp,act,blocking}=this.p;
  super.damagePlayer(a,n,boss);
  if(this.p.hp>=hp)return;
  this.connected=true;
  if(this.boss.act==='parried'&&!this.deflected){this.deflected=true;this.parries++}
  else if(blocking&&this.p.blockKick>0){this.guarded=true;this.blocks++}
  else if(act==='recover')this.tooEarly=true
 }
 beginSpecial(key,e){
  if(key==='execute'&&e.act==='parried')this.delay=e.age;
  super.beginSpecial(key,e)
 }
 specialImpact(c){
  super.specialImpact(c);
  if(c.fromParry){
   this.counters++;this.response=this.delay;
   this.best=this.best===null?this.delay:Math.min(this.best,this.delay)
  }
 }
 tick(dt,input){
  if(this.wait>0){
   this.wait=Math.max(0,this.wait-dt);
   if(!this.wait){this.round++;this.beginRound();return}
  }
  super.tick(dt,input);
  if(this.wait||this.cue)return;
  if(this.state==='ending'||(this.fired&&this.boss.act==='idle'&&!this.waves.length&&!this.blades.length)){
   this.wait=1.1;
   const summary=this.response!==null?L('处决成功  ·  用时 ','Executed  ·  ')+this.response.toFixed(2)+L(' 秒','s'):
    this.deflected?'弹反成功  ·  错过处决时机':this.guarded?'普通格挡  ·  试着在命中前弹反':
    this.tooEarly?'弹反过早  ·  再晚一点':this.connected?'受到攻击  ·  试着提前弹反':'未命中  ·  面向守钟人';
   this.send('toast',summary,this.wait)
  }
 }
}
