import {L,t} from './i18n.js';
// A single layout drives gameplay, the pause screen and the in-game prompts.
const sections=[
 [
  [
   ['forward','前进','KeyW'],['back','后退','KeyS'],['left','左移','KeyA'],['right','右移','KeyD'],
   ['sprint','奔跑','Shift'],['jump','跳跃','Space'],['roll','翻滚','Control','KeyV'],
   ['use','交互 · 休息','KeyE']
  ],
  [
   ['light','轻击 · 长按连击','Mouse0','KeyJ'],['heavy','重击','Mouse2','KeyK'],
   ['skill','特殊技能','KeyC'],['lock','锁定目标','KeyQ','Mouse1'],
   ['block','按住格挡 · 骑士','KeyZ'],['parry','精准弹反 · 骑士','KeyF'],
   ['execute','处决','KeyX'],['ultimate','大招','KeyG'],['drink','使用余晖瓶','KeyR']
  ]
 ],
 [
  [
   ['lookUp','视角向上','ArrowUp'],['lookDown','视角向下','ArrowDown'],
   ['lookLeft','视角向左','ArrowLeft'],['lookRight','视角向右','ArrowRight'],
   ['full','切换全屏','KeyH']
  ],
  [
   ['hero0','烬羽骑士','Digit1'],['hero1','霜月行者','Digit2'],['hero2','苍林钟卫','Digit3'],
   ['mute','开关声音','KeyM'],['menu','暂停 · 继续','KeyP']
  ]
 ]
];
const rows=sections.flat(2);
const titles=Object.fromEntries(rows.map(([id,name])=>[id,name]));
const names={
 Control:'Ctrl',Shift:'Shift',Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
 Mouse0:'左键',Mouse1:'中键',Mouse2:'右键',Backquote:'`',Minus:'-',Equal:'=',Comma:',',Period:'.',
 Slash:'/',Backslash:'\\',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',
 NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .',
 PageUp:'PgUp',PageDown:'PgDn',Home:'Home',End:'End',Insert:'Ins',Delete:'Del',Backspace:'退格'
};
export function normalize(code){
 return code.replace(/^(Control|Shift)(Left|Right)$/,'$1')
}
export function label(code){
 if(Object.hasOwn(names,code))return t(names[code]);
 if(/^(Key[A-Z]|Digit[0-9])$/.test(code))return code.slice(-1);
 if(/^Numpad[0-9]$/.test(code))return 'Num '+code.slice(-1);
 return ''
}
export const defaults=()=>Object.fromEntries(rows.map(([id,,...codes])=>[id,codes]));
export function decode(saved){
 const fresh=defaults();
 try{
  const raw=JSON.parse(saved),seen=new Set();
  // Upgrade the previous layout without displacing a player's custom keys.
  const legacy=raw && !('execute' in raw) && !('ultimate' in raw);
  const added=legacy?['execute','ultimate']:[];
  if(raw&&!('block' in raw))added.push('block');
  if(raw&&!('parry' in raw)){
   added.push('parry');
   // Relocate the original F default, while keeping custom assignments intact.
   if(raw.full?.[0]==='KeyF')added.push('full')
  }
  for(const [id,slots] of Object.entries(fresh)){
   if(added.includes(id))continue;
   const list=raw?.[id];
   if(!Array.isArray(list)||list.length!==slots.length)return defaults();
   for(const code of list){
    if(typeof code!=='string'||!label(code)||seen.has(code))return defaults();
    seen.add(code)
   }
   fresh[id]=list
  }
  if(added.length){
   const missing=[];
   for(const id of added){
    if(seen.has(fresh[id][0]))missing.push(id);
    else seen.add(fresh[id][0])
   }
   for(const id of missing){
    const fallback=[...'XGTHBZUYINLOKFARMPSCDWQEJV'].map(k=>'Key'+k).concat(Array.from({length:10},(_,i)=>'Digit'+i)).find(code=>!seen.has(code));
    fresh[id]=[fallback];seen.add(fallback)
   }
  }
 }catch{return defaults()}
 return fresh
}
export function assign(layout,id,slot,code){
 if(!label(code))throw new Error('Unsupported binding');
 const old=layout[id][slot];
 if(old===code)return null;
 let swapped=null;
 for(const [action,codes] of Object.entries(layout)){
  const other=codes.indexOf(code);
  if(other!==-1){codes[other]=old;swapped=action;break}
 }
 layout[id][slot]=code;
 return swapped
}
export function indexLayout(layout){
 const index=new Map();
 for(const [id,list] of Object.entries(layout))for(const key of list)index.set(key,id);
 return index
}

const storageKey='bellfall.controls.v1';
export function createControls($,onClose){
 let active=defaults();
 try{active=decode(localStorage.getItem(storageKey))}catch{}
 let index=indexLayout(active),draft,page=0,listening=null;
 const panel=$('controls'),screen=$('keyContent'),capture=$('capture'),message=$('bindingNote');
 const help=()=>L('点击键位，再按新键。已占用的键会自动互换。','Select a binding, then press a key. Conflicting bindings swap automatically.');
 const tabs=[$('primaryKeys'),$('extraKeys')];
 const opened=()=>!panel.hidden;
 function focus(button){button.focus({preventScroll:true})}
 function note(text){message.textContent=text}
 function render(){
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',page===i));
  const columns=sections[page].map(group=>{
   const col=document.createElement('div');
   for(const [id,caption] of group){
    const title=t(caption);
    const row=document.createElement('div'),name=document.createElement('span');
    name.textContent=title;row.append(name);
    draft[id].forEach((code,slot)=>{
     const b=document.createElement('button');
     b.textContent=label(code);b.id='bind-'+id+'-'+slot;
     b.className='bindKey';b.classList.toggle('changed',code!==active[id][slot]);
     b.setAttribute('aria-label',title+L(slot?'备用键':'按键',slot?' alternate':' key')+' '+label(code));
     b.onclick=()=>{
      listening={id,slot,button:b.id};
      $('captureName').textContent=title;
      $('captureHelp').textContent=L('按下一个键，或点击鼠标左键、中键、右键','Press a key or click the left, middle or right mouse button.');
      screen.inert=true;capture.hidden=false;focus($('cancelCapture'))
     };
     row.append(b)
    });
    col.append(row)
   }
   return col
  });
  $('bindGrid').replaceChildren(...columns)
 }
 function open(){
  draft=JSON.parse(JSON.stringify(active));page=0;
  $('pause').hidden=true;panel.hidden=false;$('overlay').scrollTop=0;
  note(help());render();focus(tabs[0])
 }
 function finish(save){
  let feedback='';
  if(save){
   active=draft;index=indexLayout(active);
   try{localStorage.setItem(storageKey,JSON.stringify(active));feedback=L('键位已保存在此浏览器','Bindings saved in this browser.')}
   catch{feedback=L('浏览器无法保存，键位仅本次有效','Storage unavailable. Bindings will last for this session.')}
  }
  draft=null;panel.hidden=true;$('pause').hidden=false;
  $('overlay').scrollTop=0;onClose(feedback);focus($('editKeys'))
 }
 function choose(code){
  const {id,slot,button}=listening;
  if(code){
   if(!label(code)){
    $('captureHelp').textContent=L('这个键不可用，请换一个键','That key is unavailable. Try another.');
    return
   }
   const swapped=assign(draft,id,slot,code);
   note(swapped&&swapped!==id?L('已互换「'+titles[id]+'」与「'+titles[swapped]+'」的按键。','Swapped '+t(titles[id])+' and '+t(titles[swapped])+'.'):help());
   render()
  }
  listening=null;capture.hidden=true;screen.inert=false;focus($(button))
 }
 // While the editor is open, no captured keystroke should reach gameplay.
 function keydown(e){
  if(!opened())return false;
  if(e.code==='Escape'){
   e.preventDefault();
   if(!e.repeat){if(listening)choose();else finish(false)}
  }else if(listening){
   e.preventDefault();
   if(!e.repeat&&!e.metaKey&&!e.altKey)choose(normalize(e.code))
  }
  return true
 }
 tabs.forEach((b,i)=>b.onclick=()=>{page=i;note(help());render()});
 $('editKeys').onclick=open;
 $('resetKeys').onclick=()=>{draft=defaults();render();note(L('已恢复默认键位，保存后生效。','Defaults restored. Save to apply.'))};
 $('discardKeys').onclick=()=>finish(false);
 $('saveKeys').onclick=()=>finish(true);
 $('cancelCapture').onclick=()=>choose();
 capture.onmousedown=e=>{if(!e.target.closest('button'))e.preventDefault()};
 capture.onclick=capture.onauxclick=e=>{
  if(!listening||e.target.closest('button')||e.pointerType==='touch')return;
  e.preventDefault();choose('Mouse'+e.button)
 };
 return {
  opened,keydown,
  action:code=>index.get(normalize(code)),
  isDown:(keys,id)=>active[id].some(code=>keys.has(code)),
  primary:id=>label(active[id][0]),
  all:id=>active[id].map(label).join(' / ')
 }
}
