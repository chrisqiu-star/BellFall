export class Bells{
 constructor(){this.on=true;this.beat=0;this.when=0}
 wake(){
  if(!this.on)return;
  try{
   if(!this.ctx){
    const ac=this.ctx=new AudioContext(),bus=this.bus=ac.createGain();
    bus.gain.value=.44;bus.connect(ac.destination);
    const noise=this.noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
    let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
    let wind=ac.createBufferSource();wind.buffer=noise;wind.loop=true;
    let fl=ac.createBiquadFilter(),gain=ac.createGain();gain.gain.value=.089;fl.frequency.value=360;
    wind.connect(fl).connect(gain).connect(bus);wind.start();this.play('rest')
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }catch{}
 }
 mute(){this.on=!this.on;if(this.on)this.wake();if(this.bus)this.bus.gain.setTargetAtTime(this.on?.44:0,this.ctx.currentTime,.03)}
 note(hz,vol,length,delay=0,type='sine',end=hz,rise=.008){
  const a=this.ctx,t=a.currentTime+delay,n=a.createOscillator(),env=a.createGain();n.type=type;
  n.frequency.setValueAtTime(hz,t);n.frequency.exponentialRampToValueAtTime(end,t+length);
  env.gain.setValueAtTime(.00001,t);env.gain.exponentialRampToValueAtTime(vol,t+rise);env.gain.exponentialRampToValueAtTime(.00001,t+length);
  n.connect(env).connect(this.bus);n.start(t);n.stop(t+length+.01)
 }
 hiss(freq,end,duration,v){
  const a=this.ctx,b=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter(),t=a.currentTime;
  f.type='bandpass';f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+duration);
  b.buffer=this.noise;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+.033);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  b.connect(f).connect(g).connect(this.bus);b.start();b.stop(t+duration)
 }
 bell(f,v=1,d=0){[1,1.494,2.01,2.704,4.16,5.44].forEach((a,i)=>this.note(f*a,.186*v/(1+i),4.1/(1+i*.31),d))}
 play(name){
  if(!this.ctx||!this.on)return;
  switch(name){
   case 'edgeReady':this.note(588,.16,.35,0,'sine',880);break;
   case 'edgeFull':this.bell(880,.53);this.note(1175,.13,.57,.07);break;
   case 'edge':this.hiss(3520,220,.52,.83);this.note(294,.24,.49,0,'triangle',69);break;
   case 'steel':
    this.hiss(7100,900,.12,.65);
    [816,1382,2210,3560].forEach((f,i)=>this.note(f,.21/(1+.6*i),.51-.06*i,0,'sine',f*.988,.002));break;
   case 'rest':this.bell(220,.68);this.bell(329.63,.33,.42);break;
   case 'lock':this.note(855,.07,.2,0,'sine',566);break;
   case 'drink':this.note(268,.13,.6,0,'sine',660);break;
   case 'heal':case 'relic':this.bell(493.88,.56);this.bell(659,.42,.18);break;
   case 'change':this.bell(369.99,.5);this.bell(554.36,.31,.13);break;
   case 'jump':this.hiss(273,1160,.42,.47);this.note(80,.12,.17,0,'sine',162);break;
   case 'land':this.hiss(570,73,.26,.48);this.note(78,.39,.3,0,'triangle',28);break;
   case 'rush':this.hiss(3140,180,.24,.86);this.note(620,.08,.32,0,'sine',304);break;
   case 'stance':
    this.hiss(310,2610,.19,.31);this.bell(415.3,.37);this.note(830,.08,.54,.064,'sine',1245);break;
   case 'starDraw':this.hiss(470,3700,.21,.6);this.note(160,.19,.2,0,'triangle',780);break;
   case 'fireDraw':this.hiss(187,1300,.27,.58);this.note(94,.18,.19,0,'triangle',189);break;
   case 'comet':
    this.hiss(3750,360,.66,.92);this.note(227,.48,.41,0,'triangle',38);
    for(const f of [740,1109,1479])this.note(f,.12,.84,.023,'sine',f*.61);
    break;
   case 'shatterStar':
    this.hiss(4340,590,.31,.62);this.note(111,.46,.35,0,'triangle',38);
    [1109,1661,2217].forEach((f,i)=>this.note(f,.071,.64,i*.047));break;
   case 'riftTell':this.hiss(230,2140,.73,.48);this.note(294,.14,.66,0,'sine',622);break;
   case 'rift':this.hiss(2910,244,.43,.92);this.note(632,.17,.64,0,'triangle',74);break;
   case 'vaultTell':this.bell(98,.72);this.hiss(91,1020,.75,.51);break;
   case 'vault':this.hiss(3150,94,.86,1.06);this.note(137,.69,.82,0,'triangle',28);this.bell(49,.97);break;
   case 'reapTell':this.note(131,.21,.72,0,'triangle',247);this.bell(392,.33,.26);break;
   case 'reap':this.hiss(1890,84,.41,.9);this.note(289,.23,.42,0,'triangle',51);break;
   case 'flame':
    this.hiss(1220,108,.86,1.13);this.note(99,.58,.51,0,'triangle',29);this.hiss(512,1160,.27,.47);
    this.note(208,.11,.42,.077,'sawtooth',74);break;
   case 'ignite':
    this.hiss(199,2150,.65,.76);this.note(71,.36,.51,0,'triangle',283,.28);
    [146.83,220,293.66,440,587.33,880].forEach((f,i)=>this.bell(f,.34,i*.057));break;
   case 'wingCut':
    this.hiss(2422,68,1.38,1.03);this.hiss(640,190,.64,.96);
    this.note(116,.82,1.05,0,'triangle',29);this.note(411,.24,.32,0,'triangle',62);
    this.bell(73.42,1.29);this.bell(220,.72,.12);this.bell(329.63,.41,.36);break;
   case 'moon':this.hiss(351,3250,.52,.49);[659,987,1318].forEach((f,i)=>this.note(f,.126,1.04,i*.087,'sine',f*1.13));break;
   case 'forest':this.bell(110,.76);this.bell(164.81,.73,.24);this.note(116,.61,.79,.39,'triangle',32);break;
   case 'roll':this.hiss(432,96,.51,.61);break;
   case 'swing':case 'swing2':this.hiss(name==='swing'?1853:1154,110,.326,.91);this.note(140,.19,.19,0,'triangle',37);break;
   case 'returnSwing':this.hiss(380,1810,.33,.41);this.note(311,.13,.26,0,'triangle',659,.091);break;
   case 'echo':this.bell(329.63,.64);this.hiss(215,980,.32,.32);break;
   case 'wind':this.hiss(290,1250,.7,.28);this.note(151,.09,.69,0,'sine',244,.37);break;
   case 'charge':this.hiss(226,2404,.64,.3);break;
   case 'charged':this.bell(659.26,.42);this.bell(987.77,.32,.13);break;
   case 'parryStart':
    this.hiss(380,2700,.13,.25);this.note(220,.12,.11,0,'triangle',480);break;
   case 'parry':
    this.hiss(5100,310,.21,.76);this.note(149,.57,.25,0,'triangle',49);
    this.bell(659.25,.64);this.bell(987.77,.44,.057);
    for(const f of [1318,2217,3322])this.note(f,.12,.73,0,'sine',f*.992);break;
   case 'draw':
    this.hiss(170,2280,.66,.41);this.note(98,.2,.7,0,'triangle',196,.35);
    this.note(1648,.066,.64,.2,'sine',2217,.2);break;
   case 'sever':
    this.note(156,.79,.54,0,'triangle',33);this.hiss(5410,190,.48,.86);
    this.bell(246.94,.75);this.bell(493.88,.48,.075);
    [1661,2771,3322,4434].forEach((f,i)=>this.note(f,.066,1,.041*i,'sine',f*.93));break;
   case 'summon':
    this.hiss(97,2400,1.17,.7);this.note(55,.31,1.15,0,'sine',220,.7);
    [110,164.81,220,329.63,440,659.25,880].forEach((f,i)=>this.note(f,.13,1.1-i*.067,i*.116,'sine',f*1.005,.11));break;
   case 'toll':
    this.hiss(1430,43,1.6,1.06);this.note(117,.91,1.25,0,'triangle',24);
    this.bell(73.42,1.46);this.bell(146.83,.77,.085);this.bell(220,.54,.26);
    this.bell(293.66,.39,.48);this.bell(440,.18,.64);break;
   case 'block':
    this.hiss(4350,460,.16,.74);this.note(162,.49,.21,0,'triangle',42);
    for(const f of [880,1320,2220,3520])this.note(f,.105,.48,0,'sine',f*.97);
    this.bell(660,.32,.067);break;
   case 'break':
    this.note(112,.72,.76,0,'triangle',27);this.hiss(4200,270,.55,.88);
    this.bell(147,1.2,.045);this.bell(221,.54,.14);
    [1277,2136,1638,3099,2572,3684].forEach((f,i)=>this.note(f,.062,.46+i*.081,.024*i,'sine',f*.94));break;
   case 'punish':
    this.hiss(2400,162,.33,.86);this.note(179,.64,.44,0,'triangle',29);
    this.note(740,.13,.71,0,'sine',722);this.note(1107,.074,.5);break;
   case 'impact':case 'clang':
    this.hiss(3100,340,.33,.72);this.note(140,.68,.41,0,'triangle',32);
    [864,1321,2280,3061].forEach((f,i)=>this.note(f,.09/(i+1),.41+i*.13));
    if(name==='impact')this.note(72,.58,.6,0,'sine',27);break;
   case 'hurt':this.hiss(1342,68,.45,.93);this.note(117,.63,.56,0,'triangle',22);break;
   case 'phase':this.bell(82,1.44);this.bell(110,.9,.41);this.hiss(165,75,1.9,.42);break;
   case 'yield':
    this.bell(98,.79);this.bell(146.83,.49,.32);break;
   case 'sealDraw':
    this.hiss(103,1630,1.57,.54);
    [146.83,220,293.66,440,587.33].forEach((f,i)=>this.note(f,.118,2.78,i*.17,'sine',f*1.002,.23));break;
   case 'sealChain':
    this.hiss(4200,190,.69,.63);
    [587,880,1175,1760].forEach((f,i)=>this.bell(f,.31,i*.154));break;
   case 'sealCrown':
    this.bell(110,.84);this.bell(329.63,.47,.31);
    this.note(55,.22,2.47,0,'triangle',110,1.58);break;
   case 'sealLock':
    this.bell(440,.6);this.hiss(774,4510,.67,.42);break;
   case 'sealFall':
    this.hiss(2703,71,.78,1);this.note(222,.38,.77,0,'triangle',46,.49);break;
   case 'sealToll':
    this.hiss(1480,42,1.46,.93);
    this.note(126,.9,1.34,0,'triangle',30);
    this.bell(55,1.43);this.bell(110,1.06,.08);this.bell(220,.64,.14);
    this.bell(329.63,.41,.3);break;
   case 'sealEcho':
    this.bell(164.81,.72);this.hiss(116,2705,1.52,.36);
    [330,494,659,988].forEach((f,i)=>this.note(f,.13,1.87,i*.18,'sine',f*1.007,.26));break;
   case 'sealEmber':
    this.bell(659,.52);this.bell(987.77,.35,.14);break;
   case 'dead':this.note(146.83,.33,2.21,0,'triangle',65);this.bell(55);break;
   case 'win':[146.83,220,293.66,369.99,440,587.33].forEach((f,i)=>this.bell(f,.72,i*.25));break;
   case 'step':this.hiss(237,121,.143,.29);break
  }
 }
 music(inBoss,phase){
  if(!this.ctx||!this.on||this.ctx.currentTime<this.when)return;
  let i=this.beat++%16,root=[73.42,55,65.4,49][i>>2],time=inBoss?(phase===2?.52:.72):2.25;
  this.when=this.ctx.currentTime+time;
  if(i%4===0){this.note(root,.1,8*time,0,'sine',root*.999,.9);this.note(root*1.501,.054,5*time,0,'sine',root*1.498,1.12)}
  if(inBoss){this.note(90,.21,.38,0,'triangle',31);this.note(root*2,.048,1.2,0,'triangle',root*2,.19)}
  if(i%3===0||i===10){let f=[293.66,440,329.63,349.23,293.66,220][Math.floor(i/3)];this.note(f,.036,3.5,0,'sine',f,.26);this.note(f*2.004,.019,2.3,.11)}
 }
}
