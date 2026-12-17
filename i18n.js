// Translate display text only. Keep input codes, saves and gameplay state unchanged.
const preference='bellfall.lang.v1';
export let language='en';
try{if(localStorage.getItem(preference)==='zh')language='zh'}catch{}
export const L=(zh,en)=>language==='zh'?zh:en;
export function setLanguage(value){
 language=value==='zh'?'zh':'en';
 try{localStorage.setItem(preference,language)}catch{}
}
export function translatePage(){
 document.documentElement.lang=L('zh-CN','en');
 document.title=L('暮钟残响 · BellFall','BellFall')+' Beta 0.16';
 for(const el of document.querySelectorAll('[data-zh]')){
  el.dataset.en??=el.textContent;
  el.textContent=L(el.dataset.zh,el.dataset.en)
 }
 for(const attr of ['aria-label','title']){
  for(const el of document.querySelectorAll('[data-zh-'+attr+']')){
   const en='data-en-'+attr;
   if(!el.hasAttribute(en))el.setAttribute(en,el.getAttribute(attr));
   el.setAttribute(attr,L(el.getAttribute('data-zh-'+attr),el.getAttribute(en)))
  }
 }
}
const english={
 '烬羽骑士':'Ember Knight','霜月行者':'Frostwalker','苍林钟卫':'Grove Warden',
 '守誓者':'Oathkeeper','逐月者':'Moon Chaser','守林人':'Forester',
 '均衡':'Balanced','迅捷':'Agile','坚韧':'Resilient',
 '星火架势':'Starfire','彗星波':'Comet Wave','火焰横扫':'Flame Sweep','焚天之翼':'Flamewings','弦月流光':'Moonbeam','古林回响':'Wild Echo',
 '双手架剑，轻击发射彗星波，重击使出火焰横扫':'Light fires a comet. Heavy sweeps the area with flame.',
 '向前放出一弯穿透敌人的月光':'Send a crescent of light through enemies.',
 '震开近敌，接下来 4 秒减伤六成':'Push enemies back and take 60% less damage for 4s.',
 '横斩':'Sweep','返刃':'Backswing','挑月':'Rising Moon','回身':'Whirling Cut','落星':'Falling Star',
 '重击':'Heavy','疾刺':'Lunge','环斩':'Cyclone','碎地':'Earthshatter','追风':'Windrush',
 '剑气':'Sword Wave','满蓄剑气':'Charged Sword Wave','凌空斩':'Sky Slash','坠星击':'Starfall','碎冕':'Crownbreaker','天钟陨落':'Bellfall',
 '轻松':'Story','标准':'Standard','困难':'Hard','传奇':'Legendary',
 '受到的伤害降低，治疗与体力恢复增强':'Take less damage, heal more and recover stamina faster.',
 '单次出招，半血后释放冲击波':'Single attacks. Shockwaves begin at half health.',
 '突进或横扫后接反向斩击':'A reverse slash follows each dash or sweep.',
 '三连击以重砸收尾，半血后释放双重冲击波':'Three-hit combos end in a slam. Double shockwaves begin at half health.',
 '横扫':'Sweep','突进':'Dash','重砸':'Slam','冲击波':'Shockwave',
 '裂空刃':'Rift Blade','坠钟跃击':'Bell Drop','掠地回旋':'Low Reap',
 '暮钟断桥':'The Sundered Span','落日庭院':'The Amber Court','守望灯台':'Vigil of the Last Light',
 '前进':'Forward','后退':'Back','左移':'Left','右移':'Right','奔跑':'Sprint','跳跃':'Jump','翻滚':'Roll',
 '交互 · 休息':'Interact / Rest','轻击 · 长按连击':'Light / Hold for combo','特殊技能':'Skill','锁定目标':'Lock on',
 '按住格挡 · 骑士':'Hold guard · Knight','精准弹反 · 骑士':'Parry · Knight','处决':'Execute','大招':'Ultimate','大招 · 天钟陨落':'Ultimate · Bellfall','大招 · 焚天之翼':'Ultimate · Flamewings',
 '使用余晖瓶':'Use flask','视角向上':'Look up','视角向下':'Look down','视角向左':'Look left','视角向右':'Look right',
 '切换全屏':'Toggle fullscreen','开关声音':'Toggle sound','暂停 · 继续':'Pause / Resume',
 '左键':'LMB','右键':'RMB','中键':'MMB','退格':'Bksp','移动 · 奔跑':'Move / Sprint',
 '转动视角':'Camera','锁定 · 解锁':'Lock on / Off','空中斩 · 坠星击':'Air slash / Plunge',
 '格挡':'Guard','弹反':'Parry','举盾中':'Guarding','硬直':'Stagger','韧性':'Poise',
 '退出练习':'Exit practice','弹反练习':'Parry practice','继续练习':'Resume practice','继续游戏':'Resume',
 '画质':'Quality','自动':'Auto','精细':'High','流畅':'Performance','关闭声音':'Mute','开启声音':'Unmute',
 '拾取日晶 · 攻击力提升':'Take Sunstone · Attack up','在灯台休息':'Rest at beacon',
 '烬羽骑士专属  ·  赤日盾':'Only the Ember Knight carries a shield.',
 '体力不足，无法弹反':'Not enough stamina to parry.',
 '靠近敌人后再释放大招':'Move closer to use your ultimate.',
 '再靠近守钟人一点':'Get closer to the Bellkeeper.',
 '弹反成功或击破韧性后可处决':'Parry or break poise to execute.',
 '击破守钟人的韧性后可处决':'Break the Bellkeeper’s poise to execute.',
 '靠近生命值剩四成以内的敌人可处决':'Execute nearby enemies at 40% health or less.',
 '附近没有可锁定的敌人':'No target nearby.',
 '靠近灯台或日晶后再交互':'Move closer to a beacon or Sunstone.',
 '获得日晶  ·  攻击力提升 25%':'Sunstone acquired  ·  Attack +25%',
 '灯火重燃  ·  生命与余晖瓶已恢复':'Beacon rekindled  ·  Health and flasks restored',
 '脱离战斗、站稳后可换人':'Finish your action and leave combat to change heroes.',
 '生命值已满':'Health is full.','余晖瓶已空，返回灯台可补充':'Flask empty. Rest at a beacon to refill.',
 '第二声钟响  ·  连续躲过两道光环':'Second chime  ·  Evade both shockwaves',
 '第二声钟响  ·  跳跃或翻滚越过光环':'Second chime  ·  Jump or roll through the shockwave',
 '钟屑  +75':'Bell shards  +75','灯台已点亮  ·  生命与余晖瓶已恢复':'Beacon lit  ·  Health and flasks restored',
 '敌人攻击落下前，翻滚闪避':'Roll just before impact.','锁定敌人后，翻滚躲开攻击':'Lock on, then roll to evade.',
 '按住鼠标拖动可转动视角':'Drag to rotate the camera.',
 '当前浏览器不支持全屏，可在新窗口打开':'Fullscreen unavailable. Try a new window.',
 '已到达守望灯台  ·  前方是守钟人':'Beacon reached  ·  The Bellkeeper awaits',
 '练习结束  ·  已返回原进度':'Practice complete  ·  Journey resumed',
 '弹反成功  ·  错过处决时机':'Parried  ·  Execution window missed',
 '普通格挡  ·  试着在命中前弹反':'Guarded  ·  Try a parry just before impact',
 '弹反过早  ·  再晚一点':'Too early  ·  Parry a little later',
 '受到攻击  ·  试着提前弹反':'Hit  ·  Try parrying earlier',
 '未命中  ·  面向守钟人':'Missed  ·  Face the Bellkeeper'
};
export const t=key=>language==='en'&&Object.hasOwn(english,key)?english[key]:key;
