import {t,L,language,setLanguage,translatePage} from './i18n.js';
import {GuardPractice} from './practice.js';
import {createBell,finaleCamera,SEAL,bellMotion} from './finale.js';
import {readSensitivity,setSensitivity,scaledView} from './sensitivity.js';
import {stageCamera} from './choreography.js';
import {createControls,normalize} from './controls.js';
import {HEROES,CHARGE,STARFIRE,STAMINA,SENTINEL} from './moves.js';
import {node,renderer,camera,sin,cos,clamp,mix,hypot,max,min,abs,floor,exp} from './render.js';
import {image,textures,skyPanorama,skyDraw} from './art.js';
import {createWorld,ground} from './world.js';
import {knight} from './knight.js';
import {Game,distance,GUARD,BLOCK,PARRY,BOSS_HP,MODES} from './game.js';
import {Effects,compass} from './effects.js';
import {bladeContact} from './edge.js';
import {Bells} from './audio.js';
const $=id=>document.getElementById(id),scene=node(),fx=$('fx').getContext('2d'),sky=$('sky').getContext('2d');
const touch=matchMedia('(pointer:coarse)').matches,box=$('game'),overlay=$('overlay'),keys=new Set(),audio=new Bells();
const cp=$('compass').getContext('2d');cp.canvas.width=848;cp.canvas.height=120;
const locations=[['暮钟断桥','THE SUNDERED SPAN'],['落日庭院','THE AMBER COURT'],['守望灯台','VIGIL OF THE LAST LIGHT']];
let pendingClick=null,W,H,pixels,clock=0,toastTime=0,zoneTime=0,paused=false,game,draw,world,effects,meshes,quality=0,detail=1;
let joy=[0,0],stick=null,look=null,held=false,mouseBlocked=false,viewLock=false,lockPending=false;
let heavyPointer=null,rapid=null,shieldPointer=null,controls,campaign=null;
let sensitivity=readSensitivity();
const mouseIcon=$('attackKeys').querySelector('svg').outerHTML;
translatePage();
const seconds=n=>n+L(' 秒','s');
function setArea(i){
 if(!locations[i])return;
 put('region',t(locations[i][0]));
 put('english',L(locations[i][1]+' · β 0.16','BELLFALL · BETA 0.16'))
}
function parryHint(){
 const f=touch?t('弹反'):controls.primary('parry'),x=touch?t('处决'):controls.primary('execute');
 return L('命中前按 '+f+' 弹反，成功后 '+PARRY.opening+' 秒内按 '+x+' 处决。',
  'Tap '+f+' just before impact. Press '+x+' within '+PARRY.opening+'s to execute.')
}
const marks=['sunMark','moonMark','treeMark'];
let heroes,showTime=0,moveLife=0;
function heroInfo(){
 const i=game.hero,s=game.spec,p=game.p;
 box.style.setProperty('--accent',s.color);
 const k=controls.primary,stance=touch?t(s.skill):k('skill');
 const l=touch?L('斩','Slash'):k('light'),r=touch?t('重击'):k('heavy');
 const branches=l+' '+t(STARFIRE.light.name)+'  /  '+r+' '+t(STARFIRE.heavy.name);
 put('heroName',t(s.name));put('heroStyle',t(s.style));
 put('heroDetail',i===0?stance+'  →  '+branches:t(s.detail));
 put('cometCost',STARFIRE.light.cost);put('flameCost',STARFIRE.heavy.cost);
 ultimateLabel();
 $('defense').hidden=i!==0;
 const z=touch?t('格挡'):controls.primary('block'),f=touch?t('弹反'):controls.primary('parry');
 const chip=BLOCK.fraction*100+'%';
 const block=L('按住 '+z+' 格挡正面攻击，承受 '+chip+' 伤害','Hold '+z+' to guard · Take '+chip+' frontal damage');
 const parry=L('按 '+f+' 可打断普攻并弹反。承受 '+chip+' 伤害，成功可处决','Tap '+f+' to interrupt a swing and parry. Take '+chip+' damage and unlock an execution.');
 for(const [id,name] of [['block',block],['parry',parry]]){
  $(id).title=name;$(id).setAttribute('aria-label',name)
 }
 const guardTip=L('按住 '+z+' 格挡。两种防御都消耗体力，承受 '+chip+' 伤害。弹反落空会硬直 '+PARRY.recovery+' 秒。',
  'Hold '+z+' to guard. Both defences cost stamina and take '+chip+' damage. Miss a parry and you’re exposed for '+PARRY.recovery+'s.');
 put('specialTip',i===0?guardTip+' '+parryHint():L('靠近生命剩四成的小怪或已破防的守钟人可处决。命中蓄能，满后可召唤天钟。',
  'Execute nearby foes at 40% health or a staggered boss. Land hits to charge your ultimate.'));
 put('skillName',p.act==='stance'?L('收招','Cancel'):t(s.skill));$('skillMark').setAttribute('href','#'+marks[i]);
 $('skill').setAttribute('aria-label',t(s.skill)+' · '+controls.primary('skill'));
 const available=!game.combat&&!game.inBoss&&p.act==='idle'&&!game.moons.length&&!game.arts.some(a=>a.flying);
 const detail=i===0?stance+'  →  '+branches+L('，再按 '+stance+' 取消','  ·  '+stance+' to cancel'):t(s.detail).replace(/\.$/,'');
 put('skillTip',t(s.skill)+'  ·  '+detail+'  ·  '+seconds(s.cd)+L('冷却',' cooldown'));
 for(const el of document.querySelectorAll('[data-hero]')){
  el.setAttribute('aria-pressed',+el.dataset.hero===i);
  el.disabled=!available;
 }
}
function buildRoster(){
 for(const [i,s] of HEROES.entries()){
  const seal=document.createElement('button'),entry=document.createElement('button');
  for(const el of [seal,entry]){
   el.dataset.hero=i;el.style.setProperty('--tint',s.color);
   el.onclick=()=>{audio.wake();game.selectHero(i);if(!paused)box.focus({preventScroll:true})};
  }
  seal.innerHTML='<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="#14131a" stroke="url(#bronze)" stroke-width="3"/><circle cx="60" cy="60" r="47" fill="url(#aura)" stroke="#e9bb72" stroke-width="1.5" stroke-dasharray="2 5"/><use fill="currentColor" href="#'+marks[i]+'"/><g class="rim"><circle cx="60" cy="60" r="56" fill="none" stroke="#ffdda0" stroke-width="2"/><path fill="#fff2c8" d="M60 0 67 6 60 12 53 6ZM0 60 6 53 12 60 6 67ZM60 108 67 114 60 120 53 114ZM108 60 114 53 120 60 114 67Z"/></g></svg><kbd>'+(i+1)+'</kbd>';
  entry.innerHTML='<kbd>'+(i+1)+'</kbd><span></span>';
  $('seals').append(seal);$('lineup').append(entry)
 }
 heroInfo()
}
function equip(){
 heroes.forEach((m,i)=>{if(m&&i!==game.hero)m.root.visible=m.sh.visible=false});
 meshes[0]=game.p.mesh=heroes[game.hero]??=knight(scene,0,game.hero);
 effects.trails.delete(game.p);effects.spark(game.p,game.spec.ink,23);
 showTime=2.8;moveLife=0;heroInfo()
}
function combatUI(dt,p){
 const wait=p.cool,charge=game.energy,ready=charge===CHARGE.max;
 const special=game.cue,pose=p.act==='stance'&&game.state==='play';
 $('artChoices').hidden=!pose;
 $('hud').classList.toggle('inStance',pose);
 if($('skill').getAttribute('aria-pressed')!==String(pose))$('skill').setAttribute('aria-pressed',String(pose));
 put('skillName',pose?L('收招','Cancel'):t(game.spec.skill));
 if(pose){
  put('stanceStamina',Math.floor(p.st));
  $('artLight').classList.toggle('short',p.st<STARFIRE.light.cost);
  $('artHeavy').classList.toggle('short',p.st<STARFIRE.heavy.cost)
 }
 const value=ready?L('就绪','Ready'):charge+'%';
 if($('chargeLabel').textContent!==value){
  put('chargeLabel',value);
  $('chargeArc').style.strokeDashoffset=String(CHARGE.max-charge);
  $('ultimate').classList.toggle('ready',ready);
  ultimateLabel()
 }
 const target=game.canExecute?game.targetFor('execute'):null,counter=target?.act==='parried';
 $('execute').hidden=!target;
 $('counterTime').hidden=$('counterBar').hidden=!counter;
 put('executeTitle',t('处决'));
 if(counter){
  const left=Math.max(0,target.dur-target.age);
  put('counterTime',seconds((Math.ceil(left*10-1e-8)/10).toFixed(1)));
  bar('counterBar',left/target.dur)
 }
 if($('block').getAttribute('aria-pressed')!==String(p.blocking))$('block').setAttribute('aria-pressed',p.blocking);
 put('blockTitle',t(p.blocking?'举盾中':'格挡'));
 const active=p.act==='parry',recover=p.act==='recover';
 $('parry').classList.toggle('active',active);
 $('parry').classList.toggle('cooling',recover||p.st<PARRY.cost);
 put('parryTitle',recover?seconds((Math.ceil((p.dur-p.age)*10)/10).toFixed(1)):t('弹反'));
 const finale=game.finale,cast=game.state==='sealing';
 $('cinema').hidden=!special&&!cast;
 $('hud').classList.toggle('inShot',!!special||!!finale);
 $('aftermath').hidden=!(game.state==='win'&&finale?.waiting&&!finale.done);
 $('skipSeal').hidden=!cast||finale.age<.8;
 if(cast){
  $('cinema').style.opacity=clamp(finale.age*2.4)*clamp((SEAL.duration-finale.age)*2.1);
  $('shotName').parentElement.style.opacity=clamp((3.4-finale.age)*1.35)
 }else $('shotName').parentElement.style.opacity=1;
 if(special){
  const amount=clamp(special.age*5)*clamp((special.dur-special.age)*4);
  $('cinema').style.opacity=amount
 }
 $('skill').classList.toggle('cooling',wait>0);
 $('hud').classList.toggle('warding',p.ward>0);
 if(wait>0)$('timer').style.strokeDashoffset=String(clamp(wait/game.spec.cd));
 put('cd',wait>0?Math.ceil(wait):'');
 if(showTime>0)showTime-=dt;
 const off=game.started&&(showTime<=0||game.combat||p.move>.1||p.act!=='idle');
 if(off&&showTime>0)showTime=0;
 $('roster').classList.toggle('away',off);
 $('edgeMeter').hidden=!p.drawing;
 if(p.drawing){
  const level=p.drawing.level,st=p.st+p.drawing.original.cost;
  put('edgeLabel',level===2?L('满蓄剑气','Full charge'):level?L('剑气就绪','Release for wave'):
    st<38?L('精力不足 · 重击','Low stamina · Heavy'):L('蓄力','Charging'));
  $('edgeFill').style.transform='scaleX('+min(st<38?0:st<50?.5:1,p.holdTime/1.2)+')';
  $('edgeMeter').classList.toggle('ready',level>0)
 }
 if(moveLife>0)moveLife-=dt;
 $('combo').hidden=moveLife<=0||!off||pose;
 if(moveLife>0)$('combo').style.opacity=clamp(moveLife*4)
}

function size(){
 W=innerWidth;H=innerHeight;pixels=min(devicePixelRatio||1,1.65);
 for(const can of [sky.canvas,fx.canvas]){can.width=Math.round(W*pixels);can.height=Math.round(H*pixels)}
}
function toast(message,life=1.8){$('info').textContent=t(message);toastTime=life}
function shotTitle(shot){
 return t(shot.finisher?(shot.target.kind===2?'碎冕':'处决'):shot.move.name)
}
function event(type,...args){
 switch(type){
 case 'hero':equip();break;
 case 'cancelMelee':
  pendingClick=rapid=null;effects.trails.delete(game.p);moveLife=0;break;
 case 'sealReady':
  release();$('aftermath').hidden=false;box.focus({preventScroll:true});break;
 case 'sealStart':
  $('aftermath').hidden=true;release();effects.reset();box.focus({preventScroll:true});
  put('shotName',L('暮钟封印','Bellfall'));break;
 case 'sealImpact':
  effects.spark(game.boss,0xffdd7a,84);effects.land(game.boss);break;
 case 'move':
  put('moveName',t(args[0]));moveLife=.82;
  $('points').hidden=!args[1];
  [...$('points').children].forEach((el,i)=>el.classList.toggle('lit',i<args[1]));
  $('moveName').animate([{opacity:.5,transform:'translateX(-5px)'},{opacity:1,transform:'translateX(0)'}],170);break;
 case 'pulse':effects.pulse(...args);break;
 case 'cast':effects.cast(...args);break;
 case 'charged':audio.play('charged');break;
 case 'cinema':{
  const shot=args[0];
  toastTime=moveLife=0;
  put('shotName',shotTitle(shot));
  effects.trails.clear();
  effects.spark(game.p,game.spec.ink,26);
  break
 }
 case 'impact':{
  const {finisher,target,wings}=args[0];
  effects.spark(target,game.spec.ink,finisher?44:78);
  if(!finisher&&!wings)effects.land(game.p);
  break
 }
 case 'land':effects.land(...args);break;
 case 'reset':showTime=moveLife=0;effects.reset();toastTime=0;$('rupture').hidden=true;break;
 case 'area':zoneTime=3.7;setArea(args[0]);break;
 case 'toast':toast(...args);break;
 case 'sound':
  if(args[0]==='parryStart')pendingClick=null;
  audio.play(args[0]);break;
 case 'tired':$('st').parentNode.animate([{opacity:.25},{opacity:1}],260);break;
 case 'spark':effects.spark(...args);break;
 case 'hit':effects.hit(...args);break;
 case 'block':
  effects.deflect(game.p);
  toast((args[1]?L('体力耗尽','Guard broken'):L('普通格挡','Guarded'))+'  ·  −'+args[0]+' HP',.85);break;
 case 'parry':
  effects.deflect(game.p,true);
  toast(L('弹反成功','Parried')+'  ·  −'+args[0]+' HP',1);break;
 case 'miss':toast(L('弹反落空','Missed parry')+'  ·  '+seconds(PARRY.recovery),PARRY.recovery);break;
 case 'boss':zoneTime=0;toast(game.hero===0?parryHint():
  L('打空韧性条，靠近'+(touch?'点「处决」':'按 '+controls.primary('execute')+' 处决'),
   'Break poise, then '+(touch?'tap Execute':'press '+controls.primary('execute'))+' up close.'),2.7);break;
 case 'break':toastTime=0;effects.shatter(args[0]);put('advantage',L('伤害提升 ','Damage +')+GUARD.bonus+'%');$('rupture').hidden=false;break;
 case 'result':showResult(args[0]);break;
 case 'ending':release();break
 }
}
function connect(){[game.p,...game.foes].forEach((a,i)=>a.mesh=meshes[i]);world.orb.visible=!game.relic}
function release(){
 keys.clear();pendingClick=rapid=heavyPointer=shieldPointer=null;look=null;held=false;joy=[0,0];stick=null;$('joy').firstElementChild.style.transform='';
 if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock()
}
function grab(){
 if(touch||mouseBlocked||document.pointerLockElement||lockPending||!box.requestPointerLock||paused)return;
 lockPending=true;
 try{const request=box.requestPointerLock();if(request&&request.catch)request.catch(noGrab)}catch{noGrab()}
}
function noGrab(){
 if(mouseBlocked)return;
 mouseBlocked=true;lockPending=false;if(!game.combat)toast('按住鼠标拖动可转动视角',2.3)
}
function showResult(out){
 release();const win=out==='win';
 $('aftermath').hidden=$('cinema').hidden=$('skipSeal').hidden=true;
 $('pause').hidden=true;$('result').hidden=false;overlay.hidden=false;
 $('outTop').textContent=win?'THE FINAL CHIME':'DUSK RETURNS';
 put('outTitle',game.sealed?L('暮钟长鸣','Seal complete'):win?L('守钟人已败','Victory'):L('灯火熄灭','Light faded'));
 const text=game.sealed?L('守钟人已封入暮钟。最后一缕钟声，归于你的剑锋。','The Bellkeeper is sealed. The last echo rests in your blade.'):
  win?L('守钟人已倒下。钟城再次听见了自己的回响。','The Bellkeeper has fallen. The city rings again.'):
  L('观察敌人的抬手动作，在攻击落下前翻滚。','Watch the windup and roll just before impact.');
 const duration=floor(game.time/60)+'m '+floor(game.time%60)+'s';
 const stats=win?L('用时 '+floor(game.time/60)+' 分 '+floor(game.time%60)+' 秒 · 倒下 '+game.deaths+' 次 · 钟屑 '+game.score,
  duration+'  ·  Deaths '+game.deaths+'  ·  Shards '+game.score):
  L('复活点  ·  ','Checkpoint  ·  ')+t(game.checkpoint?'守望灯台':'暮钟断桥');
 $('outText').replaceChildren(text,document.createElement('br'),stats);
 put('retry',win?L('重新踏上断桥','New journey'):L('从灯台苏醒','Respawn'));$('again').hidden=!win
}
function retry(bossOnly=false){
 if(!['win','dead'].includes(game.state)||game.finale&&!game.finale.done)return;
 if(bossOnly){game.defeated.delete(3);game.score=max(0,game.score-500);game.kills=max(0,game.kills-1)}
 game.reset(game.state==='dead'||bossOnly,bossOnly);connect();resetCamera();
 overlay.hidden=true;$('result').hidden=true;release();audio.play('rest')
}
function togglePractice(){
 const entering=!campaign;
 if(entering){
  if(!paused||game.state!=='play')return;
  campaign=game;game=new GuardPractice(campaign,event)
 }else{
  game=campaign;campaign=null;
  effects.reset();$('rupture').hidden=true;
  if(game.cue)put('shotName',shotTitle(game.cue))
 }
 $('drill').hidden=!entering;
 $('roundFade').style.opacity=0;
 $('hud').classList.toggle('practicing',entering);
 equip();connect();resetCamera();displayMode();updateHints();
 zoneTime=0;hint=null;toastTime=0;
 if(!game.started&&!entering){zoneTime=3.7;setArea(0)}
 pause(false);
 if(entering)toast(parryHint(),2.35);
 else if(!game.cue)toast('练习结束  ·  已返回原进度',1.5)
}
function practiceUI(){
 const fade=game.wait>0?1-game.wait/.23:game.round?1-game.time/.29:0;
 $('roundFade').style.opacity=clamp(fade);
 put('drillName',t(game.drill.name));
 put('drillParries',game.parries);
 put('drillBlocks',game.blocks);
 put('drillCounters',game.counters);
 put('drillBest',game.best===null?'—':seconds(game.best.toFixed(2)))
}
function pause(value){
 if(game.state!=='play')return;
 paused=value;$('hud').inert=value;overlay.hidden=!value;$('pause').hidden=!value;$('result').hidden=true;release();
 if(value){
  heroInfo();
  $('skip').hidden=game.checkpoint||game.inBoss;
  $('overlay').scrollTop=0;
  updateHints();updateBoss();
  $('resume').focus({preventScroll:true})
 }else{box.focus({preventScroll:true});audio.wake()}
}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await box.requestFullscreen()}
 catch{toast('当前浏览器不支持全屏，可在新窗口打开',2.1)}
}
function sound(){audio.mute();$('sound').classList.toggle('muted',!audio.on);$('sound').setAttribute('aria-label',t(audio.on?'关闭声音':'开启声音'))}
function ultimateLabel(){
 const first=game.hero===0;
 const name=t(first?'大招 · 焚天之翼':'大招 · 天钟陨落')+' '+controls.primary('ultimate');
 put('ultimateName',t(game.ultimate.name));
 $('bellSeal').style.display=first?'none':'';
 $('wingSeal').style.display=first?'':'none';
 $('ultimate').title=name+(first?L(' · 满能量时腾空展翼，向下劈斩，基础伤害 600',' · At full charge, take flight and plunge for 600 base damage'):
  L(' · 命中蓄能，满后召唤天钟攻击周围敌人',' · Land hits to charge, then strike nearby enemies'));
 $('ultimate').setAttribute('aria-label',name+' '+$('chargeLabel').textContent);
 $('execute').setAttribute('aria-label',t('处决')+' '+controls.primary('execute'))
}
function updateHints(){
 ultimateLabel();
 const key=controls.primary,all=controls.all;
 const move=['forward','left','back','right'].map(key);
 const directions=move.join(move.every(k=>k.length===1)?'':' ');
 const roster=[0,1,2].map(i=>key('hero'+i)).join(' / ');
 for(const el of document.querySelectorAll('[data-bind]'))el.textContent=key(el.dataset.bind);
 for(const el of document.querySelectorAll('[data-hero]')){
  const i=Number(el.dataset.hero),hero=HEROES[i],binding=key('hero'+i);
  el.querySelector('kbd').textContent=binding;
  const title=t(hero.name)+' · '+t(hero.skill);
  el.title=title+'  ['+binding+']';el.setAttribute('aria-label',title);
  const name=el.querySelector('span');
  if(name)name.textContent=t(hero.name)
 }
 put('moveKeys',directions);
 const light=key('light'),heavy=key('heavy');
 const attacks=$('attackKeys');
 if(light===t('左键')&&heavy===t('右键'))attacks.innerHTML=mouseIcon+L('连击 / 重击','Combo / Heavy');
 else attacks.textContent=light+L(' 连击 / ',' Combo / ')+heavy+L(' 重击',' Heavy');
 $('potion').title=t('使用余晖瓶')+' '+key('drink');
 $('skill').title=t('特殊技能')+' '+key('skill');
 $('sound').title=L('声音 ','Sound ')+key('mute');
 $('sound').setAttribute('aria-label',t(audio.on?'关闭声音':'开启声音'));
 $('full').title=L('全屏 ','Fullscreen ')+key('full');
 $('menu').title=L('暂停和键位设置','Pause and controls')+' Esc / '+key('menu');
 put('practice',t(campaign?'退出练习':'弹反练习'));
 put('resume',t(campaign?'继续练习':'继续游戏'));
 put('quest',campaign?L('每轮练习一招，自动恢复生命。退出后回到原进度。','One move per round. Health resets and your journey stays saved.'):
  game.inBoss?L('破防后有 '+GUARD.seconds+' 秒追击。击败守钟人后按 P 封印。','A poise break lasts '+GUARD.seconds+'s. Press P after victory to seal the Bellkeeper.'):
  game.area===1&&!game.relic?L('庭院东侧藏有日晶，能使你的攻击力提升 25%。','Find the Sunstone in the eastern courtyard for 25% more attack.'):
  L('沿断桥向北，击败最后的守钟人。','Cross the bridge to the north and defeat the last Bellkeeper.'));
 put('quality',t('画质')+' · '+t(['自动','精细','流畅'][quality]));
 const guide=[
  ['移动 · 奔跑',directions+' · '+key('sprint')],
  ['转动视角',L('鼠标 / ','Mouse / ')+['lookUp','lookLeft','lookDown','lookRight'].map(key).join(' ')],
  ['轻击 · 长按连击',all('light')],[L('重击 · 长按剑气','Heavy / Hold for wave'),all('heavy')],
  ['跳跃',key('jump')],['翻滚',all('roll')],
  ['特殊技能',key('skill')],['锁定 · 解锁',all('lock')],
  ['按住格挡 · 骑士',key('block')],['精准弹反 · 骑士',key('parry')+' · '+seconds(PARRY.active)],
  ['处决',key('execute')],[game.hero===0?'大招 · 焚天之翼':'大招 · 天钟陨落',key('ultimate')],
  ['使用余晖瓶',key('drink')],['交互 · 休息',key('use')],
  ['空中斩 · 坠星击',light+' · '+heavy],['暂停 · 继续','Esc / '+key('menu')]
 ];
 $('quickGuide').replaceChildren(...guide.map(pair=>{
  const row=document.createElement('div');
  for(const text of pair){const cell=document.createElement('span');cell.textContent=t(text);row.append(cell)}
  return row
 }));
 const switchHelp=game.combat?L('战斗中无法换人。','Heroes are locked in combat. '):L('按 '+roster+' 换人。','Switch heroes with '+roster+'. ');
 put('guide',touch?L('摇杆移动，拖动画面转向。长按斩可连击，空中按重击可砸地。','Move with the stick and drag to look. Hold Slash for combos or tap Heavy in the air.'):
  switchHelp+L('轻击一、二或四次再按'+heavy+'，可接疾刺、环斩或碎地。','Use '+heavy+' after 1, 2 or 4 light hits for different finishers.'));
 if(!game.combat&&$('lineup').firstChild.disabled)put('guide',L('等当前动作结束后即可换人。','Finish this action before changing heroes.'));
 hint=null
}
function languageUI(){
 put('language',L('EN','中文'));
 $('language').lang=L('en','zh-CN');
 $('language').title=L('切换到英文','Switch to Chinese');
 $('language').setAttribute('aria-label',$('language').title);
 for(const el of document.querySelectorAll('[data-lang]'))el.setAttribute('aria-pressed',el.dataset.lang===language)
}
function changeLanguage(value){
 if(value===language)return;
 setLanguage(value);translatePage();languageUI();
 setArea(game.area);heroInfo();updateHints();displayMode();
 toastTime=moveLife=0;
 if(game.cue)put('shotName',shotTitle(game.cue));
 put('advantage',L('伤害提升 ','Damage +')+GUARD.bonus+'%');
 ui(0);
 if(!paused)box.focus({preventScroll:true})
}
const modeStore='bellfall.difficulty.v1';
function displayMode(){
 const label=t(game.difficulty.name);
 put('assist',L('难度 · ','Difficulty · ')+label);
 $('assist').dataset.mode=game.mode;
 put('modeCurrent',L('当前难度  ·  ','Current  ·  ')+label);
 for(const b of $('levelList').children){
  const id=b.dataset.mode,m=MODES[id];
  b.setAttribute('aria-pressed',id===game.mode);
  b.querySelector('.modeName').lastChild.textContent=t(m.name);
  b.querySelector('small').textContent=t(m.detail);
  b.setAttribute('aria-label',t(m.name)+L('，守钟人生命值 ','. Boss health ')+BOSS_HP[id]+L('，攻速 ','. Speed ')+Math.round(m.speed*1000)/10+'%'+L('，伤害 ','. Damage ')+Math.round(m.damage*100)+'%. '+t(m.detail))
 }
 updateBoss()
}
function modePanel(open){
 $('pause').hidden=open;$('difficulty').hidden=!open;
 $('overlay').scrollTop=0;
 if(open){
  displayMode();
  $('levelList').querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }else $('assist').focus({preventScroll:true})
}
function buildModes(){
 try{game.setDifficulty(localStorage.getItem(modeStore))}catch{}
 const stat=v=>Math.round(v*1000)/10+'%';
 for(const [id,mode] of Object.entries(MODES)){
  const button=document.createElement('button');
  button.dataset.mode=id;
  const name=document.createElement('span');
  name.className='modeName';name.textContent=t(mode.name);
  const seal=document.createElement('i');seal.setAttribute('aria-hidden','true');
  name.prepend(seal);
  const description=document.createElement('small');description.textContent=t(mode.detail);
  button.append(name);
  for(const value of [BOSS_HP[id],stat(mode.speed),stat(mode.damage)]){
   const item=document.createElement('span');item.textContent=value;button.append(item)
  }
  button.append(description);
  button.onclick=()=>{
   game.setDifficulty(id);
   if(!campaign)try{localStorage.setItem(modeStore,id)}catch{}
   displayMode();modePanel(false);
   put('guide',t(mode.name)+'  ·  '+t(mode.detail));
   audio.play('change')
  };
  $('levelList').append(button)
 }
 $('assist').onclick=()=>modePanel(true);
 $('closeMode').onclick=()=>modePanel(false);
 displayMode()
}
function bind(){
 controls=createControls($,feedback=>{
  release();heroInfo();updateHints();
  if(feedback)put('guide',feedback)
 });
 buildRoster();buildModes();updateHints();languageUI();
 $('language').onclick=()=>changeLanguage(language==='en'?'zh':'en');
 for(const button of document.querySelectorAll('[data-lang]'))button.onclick=()=>changeLanguage(button.dataset.lang);
 function updateSensitivity(value,persist=true){
  sensitivity=persist?setSensitivity(value):value;
  const slider=$('sensitivity');
  slider.value=String(sensitivity);
  slider.style.setProperty('--position',(sensitivity-20)/2.3+'%');
  slider.setAttribute('aria-valuetext',sensitivity+'%');
  put('sensitivityValue',sensitivity+'%')
 }
 updateSensitivity(sensitivity,false);
 $('sensitivity').oninput=e=>updateSensitivity(e.target.value);
 $('resetSensitivity').onclick=()=>updateSensitivity(100);
 const castSeal=()=>{audio.wake();game.input('seal')};
 $('sealChoice').onclick=castSeal;
 $('continueChoice').onclick=()=>game.finishVictory();
 $('skipSeal').onclick=()=>game.finishVictory();
 function perform(code){
  const act=controls.action(code);
  if(!act)return;
  if(act==='mute'){sound();return}
  audio.wake();
  if(act==='full'){full();return}
  if(act==='menu'){if(document.pointerLockElement)document.exitPointerLock();else pause(!paused);return}
  if(game.state!=='play')return;
  if(act.startsWith('hero')){
   if(!paused||!game.combat)game.selectHero(Number(act.slice(-1)));
   return
  }
  if(paused)return;
  keys.add(normalize(code));
  if(['jump','roll','light','heavy','lock','skill','drink','use','block','parry','execute','ultimate'].includes(act))game.input(act)
 }
 addEventListener('keydown',e=>{
  if(controls.keydown(e))return;
  if(!$('difficulty').hidden){
   if(e.code==='Escape'){
    e.preventDefault();if(!e.repeat)modePanel(false)
   }else if(e.code==='ArrowDown'||e.code==='ArrowUp'){
    e.preventDefault();
    const rows=[...$('levelList').children],i=rows.indexOf(document.activeElement);
    rows[(i+(e.code==='ArrowUp'?-1:1)+rows.length)%rows.length].focus()
   }
   return
  }
  if(e.metaKey||e.altKey)return;
  if(paused&&e.target===$('sensitivity')&&/^(Arrow|Page|Home|End)/.test(e.code))return;
  // P is contextual. Keep every existing combat binding, including pause.
  if(!paused&&game.canSeal&&e.code==='KeyP'){
   e.preventDefault();if(!e.repeat)castSeal();return
  }
  if(game.finale&&!game.finale.done){
   if(e.code==='Enter'){
    e.preventDefault();
    if(!e.repeat&&(game.state==='win'||game.state==='sealing'&&game.finale.age>=.8))game.finishVictory()
   }else if(e.code==='Space'&&e.target.closest('button'))return;
   else if(!e.repeat&&controls.action(e.code)==='mute')sound();
   return
  }
  if(e.ctrlKey&&normalize(e.code)!=='Control'&&!keys.has('Control'))return;
  if(paused&&e.target.closest('button')&&(e.code==='Space'||e.code==='Enter'))return;
  if(e.code==='Escape'||e.code==='Enter'||controls.action(e.code)||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape'){if(document.pointerLockElement)document.exitPointerLock();else pause(!paused);return}
  if(e.code==='Enter'){if(paused)pause(false);else if(game.state!=='play')retry();return}
  perform(e.code)
 });
 addEventListener('keyup',e=>keys.delete(normalize(e.code)));
 addEventListener('blur',()=>{keys.clear();held=false;rapid=heavyPointer=pendingClick=shieldPointer=null;if(!paused&&game.combat&&game.state==='play')pause(true)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();if(!paused&&game.started&&game.state==='play')pause(true)}});
 box.addEventListener('contextmenu',e=>e.preventDefault());
 box.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.target.closest('button,#overlay,#joy')||paused||game.state!=='play')return;
  audio.wake();box.focus({preventScroll:true});
  look={id:e.pointerId,x:e.clientX,y:e.clientY};box.setPointerCapture(e.pointerId);e.preventDefault()
 });
 // Mouse events include additional buttons pressed during a held combo.
 // If pointer lock is unavailable, a drag still rotates the camera.
 box.addEventListener('mousedown',e=>{
  if(paused||game.state!=='play'||e.target.closest('button,#overlay,#joy')||e.button>2)return;
  e.preventDefault();box.focus({preventScroll:true});audio.wake();
  const code='Mouse'+e.button,act=controls.action(code);
  if(act==='menu'){perform(code);return}
  held=true;grab();
  if(pendingClick){perform(pendingClick.code);pendingClick=null}
  if((mouseBlocked||!box.requestPointerLock)&&act==='light'&&(e.buttons&(e.buttons-1))===0){
   pendingClick={code,x:e.clientX,y:e.clientY,since:performance.now()}
  }else perform(code)
 });
 addEventListener('mouseup',e=>{
  const code='Mouse'+e.button;
  if(pendingClick?.code===code){
   if(!paused)perform(code);
   pendingClick=null
  }
  keys.delete(code);
  held=e.buttons!==0
 });
 document.addEventListener('mousemove',e=>{
  if(paused||!(document.pointerLockElement||held))return;
  if(abs(e.movementX)>400||abs(e.movementY)>300)return;
  if(pendingClick&&hypot(e.clientX-pendingClick.x,e.clientY-pendingClick.y)>5)pendingClick=null;
  scaledView(game,sensitivity,e.movementX*.0034,e.movementY*.00235)
 });
 document.addEventListener('pointerlockerror',noGrab);
 document.addEventListener('pointerlockchange',()=>{
  lockPending=false;
  if(viewLock&&!document.pointerLockElement&&!paused&&game.state==='play')pause(true);
  viewLock=!!document.pointerLockElement
 });
 const dot=$('joy').firstElementChild;
 function drag(e){
  if(e.pointerId===stick){
   const rect=$('joy').getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
   const d=max(hypot(x,y),40);joy=[x/d,-y/d];dot.style.transform='translate('+x*30/d+'px,'+y*30/d+'px)'
  }else if(look&&e.pointerId===look.id){
   scaledView(game,sensitivity,(e.clientX-look.x)*.0068,(e.clientY-look.y)*.0044);look.x=e.clientX;look.y=e.clientY
  }
 }
 $('joy').onpointerdown=e=>{stick=e.pointerId;e.target.setPointerCapture(e.pointerId);drag(e)};
 addEventListener('pointermove',drag);
 function up(e){
  if(e.pointerId===rapid)rapid=null;
  if(e.pointerId===heavyPointer)heavyPointer=null;
  if(e.pointerId===shieldPointer)shieldPointer=null;
  if(e.pointerId===stick){stick=null;joy=[0,0];dot.style.transform=''}
  if(look&&e.pointerId===look.id)look=null;
  if(e.type==='pointercancel'&&e.pointerType==='mouse'){
   for(const code of ['Mouse0','Mouse1','Mouse2'])keys.delete(code);
   pendingClick=null;held=false
  }
 }
 addEventListener('pointerup',up);addEventListener('pointercancel',up);
 for(const b of document.querySelectorAll('[data-act]'))b.onpointerdown=e=>{
  if(paused)return;audio.wake();const ready=game.p.act==='stance';game.input(b.dataset.act);
  if(b.dataset.act==='light'&&!ready){rapid=e.pointerId;b.setPointerCapture(e.pointerId)}
  if(b.dataset.act==='heavy'&&!ready){heavyPointer=e.pointerId;b.setPointerCapture(e.pointerId)}
  if(b.dataset.act==='block'){shieldPointer=e.pointerId;b.setPointerCapture(e.pointerId)}
 };
 $('potion').onclick=()=>game.input('drink');$('prompt').onclick=()=>game.input('use');
 $('sound').onclick=sound;$('full').onclick=full;$('menu').onclick=()=>pause(true);
 $('resume').onclick=()=>pause(false);$('retry').onclick=()=>retry();$('again').onclick=()=>retry(true);
 $('practice').onclick=$('leaveDrill').onclick=togglePractice;
 $('skip').onclick=()=>{game.reset(true,true);connect();resetCamera();pause(false);toast('已到达守望灯台  ·  前方是守钟人',2.4)};
 $('quality').onclick=()=>{quality=(quality+1)%3;put('quality',t('画质')+' · '+t(['自动','精细','流畅'][quality]))};
 addEventListener('resize',size)
}
function input(dt){
 const key=id=>Number(controls.isDown(keys,id));
 if(pendingClick&&controls.action(pendingClick.code)==='light'&&held&&performance.now()-pendingClick.since>130){
  keys.add(pendingClick.code);pendingClick=null;game.input('light')
 }
 scaledView(game,sensitivity,(key('lookRight')-key('lookLeft'))*dt*2.18,(key('lookDown')-key('lookUp'))*dt*1.13);
 return {x:key('right')-key('left')+joy[0],y:key('forward')-key('back')+joy[1],
  blockHeld:shieldPointer!==null||controls.isDown(keys,'block'),
  heavyHeld:heavyPointer!==null||controls.isDown(keys,'heavy'),
  lightHeld:rapid!==null||controls.isDown(keys,'light'),
  sprint:controls.isDown(keys,'sprint')||(!game.combat&&hypot(...joy)>.95)}
}
function put(id,txt){if($(id).textContent!==String(txt))$(id).textContent=txt}
function bar(id,v){$(id).style.transform='scaleX('+clamp(v)+')'}
function updateBoss(){
 const b=game.boss;
 const hp=Math.ceil(b.hp);
 put('bossValue',hp+' / '+b.max);
 for(const [key,n] of [['aria-valuenow',hp],['aria-valuemax',b.max]]){
  if($('bossLife').getAttribute(key)!==String(n))$('bossLife').setAttribute(key,n)
 }
 if(paused)$('assist').title=L('守钟人生命值 ','Bellkeeper health ')+b.max
}
let hint='';
function ui(dt){
 const p=game.p,b=game.boss,fight=game.combat;
 combatUI(dt,p);
 if(campaign)practiceUI();
 bar('hp',p.hp/p.max);bar('loss',p.hp/p.max);bar('st',p.st/STAMINA);put('num',game.flasks);put('score',game.score);
 $('potion').classList.toggle('empty',game.flasks===0);
 $('hurt').style.opacity=game.damageGlow+max(0,.23-p.hp/p.max)*1.8;
 $('hud').classList.toggle('fighting',fight);$('boss').hidden=!game.inBoss;
 if(game.inBoss){
  updateBoss();bar('bhp',b.hp/b.max);bar('blost',b.hp/b.max);put('phase',t(game.difficulty.name)+' · '+(b.phase===1?L('初鸣 Ⅰ','Phase I'):L('余震 Ⅱ','Phase II')));
  const open=b.act==='broken'&&b.hp>0&&!b.cue;
  $('boss').classList.toggle('broken',open);
  if(!open||b.age>1)$('rupture').hidden=true;
  put('opening',b.act==='parried'&&!b.cue?L('弹反成功','Parried'):open?(game.canExecute?L('破防  ·  伤害 +','Staggered  +')+GUARD.bonus+'%':L('破防  ·  靠近可处决','Move closer')):b.hp&&!b.impact&&!game.cue&&SENTINEL[b.act]?t(SENTINEL[b.act].name):'');
  $('guardTrack').classList.toggle('ten',game.mode==='legendary');
  bar('poise',b.poise/GUARD.max);bar('guardLost',b.poise/GUARD.max);
  if(open)bar('countdown',1-b.age/b.dur);
  put('guardLabel',t(open?'硬直':'韧性'));
  put('guardValue',open?seconds((Math.ceil((b.dur-b.age)*10)*.1).toFixed(1)):b.poise+' / '+GUARD.max);
  const text=open?L('韧性耗尽，硬直剩余 ','Poise broken, time remaining ')+$('guardValue').textContent:b.poise+' / '+GUARD.max;
  if($('guardTrack').getAttribute('aria-valuetext')!==text)$('guardTrack').setAttribute('aria-valuetext',text);
  if($('guardTrack').getAttribute('aria-valuenow')!==String(b.poise))$('guardTrack').setAttribute('aria-valuenow',b.poise)
 }
 if(game.started)zoneTime-=dt;toastTime-=dt;
 $('info').style.opacity=toastTime>.01&&$('rupture').hidden?1:0;
 $('place').style.opacity=zoneTime>0&&!fight?1:0;
 $('compass').style.opacity=zoneTime<=0&&!game.inBoss?1:0;
 if(zoneTime<=.3&&!game.inBoss)compass(cp,game);
 let prompt=game.canExecute?'':t(game.prompt);
 if(hint!==prompt){hint=prompt;$('prompt').hidden=!hint;
  $('prompt').replaceChildren();if(!touch){let k=document.createElement('kbd');k.textContent=controls.primary('use');$('prompt').append(k)}
  $('prompt').append(document.createTextNode(hint))
 }
}
let combat=0,runner=0,lockBlend=0,exposed=0,lift=0,focusSkill=0,stanceLens=0,vaultLens=0,cometLens=0;
function resetCamera(){combat=runner=lockBlend=exposed=lift=focusSkill=stanceLens=vaultLens=cometLens=0}
function viewpoint(dt){
 const p=game.p;
 combat=mix(combat,game.combat?1:0,1-exp(-dt*3.6));lockBlend=mix(lockBlend,game.lock?1:0,1-exp(-dt*5));runner=mix(runner,p.run,1-exp(-dt*4));
 exposed=mix(exposed,game.boss.act==='broken'?1:0,1-exp(-dt*6.5));
 lift=mix(lift,p.height,1-exp(-dt*11));
 focusSkill=mix(focusSkill,p.act==='skill'?1:0,1-exp(-dt*9));
 const aiming=!game.cue&&(p.act==='stance'||p.moveSet?.pose==='comet'||game.arts.some(a=>a.flying));
 stanceLens=mix(stanceLens,aiming?1:0,1-exp(-dt*9));
 const vault=game.lock===game.boss&&game.boss.act==='vault'&&!game.boss.impact;
 const bolt=game.hero===0&&((p.act==='skill'&&p.moveSet?.pose==='comet')||game.arts.some(a=>a.flying));
 const pull=vault?clamp(1.55-(game.boss.wind-game.boss.age)*1.52):0;
 vaultLens=mix(vaultLens,pull,1-exp(-dt*(pull>vaultLens?11:8)));
 cometLens=mix(cometLens,bolt?1:0,1-exp(-dt*(bolt?12:7)));
 const mobile=clamp((1.14-W/H)*2.8),pitch=game.pitch+.19*combat+.028*lockBlend+.023*exposed-.093*vaultLens;
 const yaw=game.yaw,shake=game.shake,r=()=>shake*(Math.random()-.5);
 const fov=.99+runner*.039+combat*.099+mobile*.22-.063*exposed+.057*focusSkill+.082*vaultLens;
 const range=4.45+combat*1.28+runner*.32+mobile*1.24+.53*lift+.45*focusSkill+2.03*vaultLens,side=(.24+.97*cometLens+.81*combat+lockBlend*.54+stanceLens*(1.08-.71*combat))*(1-.71*mobile);
 const dy=1.79+1.21*vaultLens+.47*lift+sin(pitch)*range+combat*.14+.022*sin(p.walk*2)*p.move;
 const height=max(ground(p.z)+dy,ground(p.z+cos(yaw)*range)+.91);
 const focus=game.lock?Math.atan2(side,range+distance(p,game.lock))*.71*lockBlend:
  Math.atan2(side,range+11)*stanceLens;
 const normal=camera(p.x-sin(yaw)*range+cos(yaw)*side+r(),height+r(),p.z+cos(yaw)*range+sin(yaw)*side+r(),yaw-focus,pitch,fov,W/H);
 return game.finale?finaleCamera(normal,game,W/H,fov):stageCamera(normal,game,W/H,fov)
}
async function boot(){
 const [bg,tile]=await Promise.all([image('dusk.png'),image('stone.png')]);size();
 const pano=skyPanorama(bg);draw=renderer($('scene'),textures(tile));
 scene.fixed=node(scene);world=createWorld(scene.fixed,node(scene));effects=new Effects(fx,world);
 const bell=createBell(scene);
 meshes=[0,1,1,1,2].map(k=>knight(scene,k));game=new Game(world.obstacles,event);heroes=[meshes[0]];connect();bind();
 let prev=0,lastFrame=0,frames=0,average=0,lastStep=0,lastSky='',lastCost=0,eclipse=0;
 function render(now){
  if(paused||game.state==='dead'||game.finale?.done||document.hidden){prev=0;requestAnimationFrame(render);return}
  if(!game.started&&lastFrame>0&&now-lastFrame<29){requestAnimationFrame(render);return}
  // Cap combat catch-up to keep inputs fair. Let the cinematic follow
  // visible real time, even on the software renderer. Keep a frame at impact.
  const rite=game.finale;
  let dt=prev?min((now-prev)*.001,rite?2:.205):.016;
  let carry=0;
  if(game.state==='sealing'){
   if(rite.age===0)dt=min(dt,.045);
   if(rite.age<SEAL.impact&&rite.age+dt>SEAL.impact+.065){
    carry=rite.age+dt-SEAL.impact-.065;dt-=carry
   }
  }
  prev=now-carry*1000;lastFrame=now;clock+=dt;
  const start=performance.now(),command=input(dt);
  for(let s=dt;s>.000001;s-=1/90)game.tick(min(s,1/90),command);
  // Practice swaps both actors atomically at the start of each round.
  if(!game.p.mesh)connect();
  const p=game.p,cam=viewpoint(dt);
  const spell=game.moons[0]||p;
  const power=game.moons.length?1.32:p.act==='skill'?1.18*sin(Math.PI*p.age/p.dur):
   p.ward>0?.28*min(1,p.ward):0;
  const bolt=game.arts.find(a=>a.flying);
  bell.update(game.finale);
  if(game.finale){
   const c=game.finale,b=bellMotion(c.age);
   cam.source={x:c.x-1.67*sin(c.axis),y:ground(c.z)+1.65+.9*b.y,z:c.z+1.67*cos(c.axis),
    ink:0xffcc76,power:c.waiting?.56:1.13+1.96*b.shock+.38*sin(c.age*4)}
  }else if(game.cue?.wings){
   const w=game.cue;
   cam.source={x:p.x+sin(w.axis)*.95,y:ground(p.z)+1.96+p.height,z:p.z-cos(w.axis)*.95,ink:0xff7321,
    power:clamp(w.age*5)*clamp((w.dur-w.age)*5)*(1.45+clamp(1-6*abs(w.age-w.wind)))}
  }else if(game.cue){
   const {tx:x,tz:z,age,wind,dur,finisher}=game.cue;
   const h=finisher?1.35:1.2+2*clamp((wind-age)*2);
   const strength=clamp(age*3)*clamp((dur-age)*2)*(.63+1.16*clamp(1-4.9*abs(age-wind)));
   cam.source={x,y:ground(z)+h,z,ink:game.spec.ink,power:strength}
  }
  else if(bolt){
   const z=bolt.z-cos(bolt.yaw)*bolt.distance;
   cam.source={x:bolt.x+sin(bolt.yaw)*bolt.distance,y:ground(z)+1.21,z,ink:0x40d8ff,power:2.75}
  }else if(p.moveSet?.pose==='comet'&&p.act==='skill'){
   cam.source={x:p.x+sin(p.yaw),y:ground(p.z)+1.5,z:p.z-cos(p.yaw),ink:0x42caff,power:1.54}
  }else if(p.act==='stance'){
   cam.source={x:p.x+cos(p.yaw)*.83,y:ground(p.z)+1.33,z:p.z+sin(p.yaw)*.83,ink:0xff8d32,power:.56+.07*sin(clock*4)}
  }
  else if(p.blockKick>0)cam.source={x:p.x+sin(p.yaw)*.91,y:ground(p.z)+1.25,z:p.z-cos(p.yaw)*.91,ink:0xffc55a,power:p.blockKick*1.44};
  else if(power>0)cam.source={x:spell.x,y:ground(spell.z)+1.03+(spell.height||0),z:spell.z,ink:game.spec.ink,power};
  else if(game.boss.act==='broken'&&game.boss.age<.48){
   const e=game.boss;cam.source={x:e.x,y:ground(e.z)+1.22,z:e.z,ink:0xffb343,power:1.13*(1-e.age/.48)}
  }
  if(p.act==='idle'&&p.move>.62&&clock-lastStep>Math.PI/((10.18+p.run*2.34)*game.spec.speed)){audio.play('step');lastStep=clock}
  if(!game.finale)audio.music(game.inBoss,game.boss.phase);
  world.update(clock,p);world.orb.visible=!game.relic;cam.subject=p;
  if(game.finale)cam.secondSubject=game.boss;
  for(let a of [p,...game.foes]){
   const hidden=game.finale&&a.kind===1||distance(a,p)>34||a!==p&&distance(a,cam)<1.34;
   if(hidden){a.mesh.root.visible=false;a.mesh.sh.visible=false}
   else a.mesh.pose(a,clock,distance(a,cam)<18)
  }
  if(game.state==='play'&&!game.cue){
   const contact=bladeContact(p,game.foes);
   if(contact){
    effects.steel(contact);audio.play('steel');game.shake=max(game.shake,.035)
   }
  }
  eclipse=game.boss.phase===2?min(1,eclipse+dt*.76):0;
  const key=[cam.yaw,cam.pitch,cam.f,W,H,eclipse].map(n=>n.toFixed(4)).join('/');
  if(key!==lastSky){skyDraw(sky,pano,cam,sky.canvas.width,sky.canvas.height,eclipse);lastSky=key}
  const limit=draw.soft?(quality===1?2100000:quality===2?390000:game.started?980000*detail:1630000):quality===2?900000:quality===1?8294400:3800000;
  const scale=min(quality===1?(draw.soft?max(pixels,1.1):min(2.25,max(devicePixelRatio||1,1.36))):pixels,Math.sqrt(limit/(W*H)));
  draw.render(scene,cam,Math.round(W*scale),Math.round(H*scale));
  effects.draw(cam,game,draw,clock,dt);ui(dt);
  if(!frames)$('loading').hidden=true;
  if(game.started&&draw.soft&&quality===0){
   average+=performance.now()-start;if(++lastCost>=14){
    if(average/lastCost>31&&detail>.51)detail=max(.51,detail-.16);else if(average/lastCost<17&&detail<.97)detail=min(1,detail+.16);
    lastCost=0;average=0
   }
  }
  frames++;requestAnimationFrame(render)
 }
 render(performance.now())
}
boot().catch(e=>{$('loading').lastElementChild.textContent=L('载入中断，请刷新页面 · ','Loading interrupted. Please refresh · ')+e.message;console.error(e)});
