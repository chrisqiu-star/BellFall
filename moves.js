// Times are in game seconds. Damage, timing and reach are independent so a
// graze at maximum range still counts as exactly one confirmed hit.
export const STAMINA=140;
export const SENTINEL=Object.freeze({
 rift: {name:'裂空刃',wind:.89,recover:.83,damage:30,speed:15,reach:16,width:.84},
 vault:{name:'坠钟跃击',wind:1.24,recover:1.01,damage:42,reach:3.86,flight:.62},
 reap: {name:'掠地回旋',wind:.97,recover:.84,damage:33,reach:4.65}
});
export const HEROES = [
 {name:'烬羽骑士',title:'守誓者',hp:120,power:1,speed:1,tempo:1,light:14,
  skill:'星火架势',detail:'双手架剑，轻击发射彗星波，重击使出火焰横扫',style:'均衡',cd:6,color:'#ffb049',ink:0xffac38},
 {name:'霜月行者',title:'逐月者',hp:100,power:.86,speed:1.13,tempo:.82,light:11,
  skill:'弦月流光',detail:'向前放出一弯穿透敌人的月光',style:'迅捷',cd:5,color:'#8ddfff',ink:0x79ccff},
 {name:'苍林钟卫',title:'守林人',hp:155,power:1.17,speed:.9,tempo:1.15,light:15,
  skill:'古林回响',detail:'震开近敌，接下来 4 秒减伤六成',style:'坚韧',cd:9,color:'#8bf0c1',ink:0x6bfabc}
];
// Windup is also the moment the hit is tested. Link lets another attack
// replace the recovery, while releasing the button completes the motion.
export const LIGHT = [
 {name:'横斩',pose:'cut',  wind:.166,link:.323,dur:.47,damage:31,range:2.43,arc:1.45,step:.55},
 {name:'返刃',pose:'back', wind:.153,link:.305,dur:.46,damage:31,range:2.49,arc:1.5,step:.5},
 {name:'挑月',pose:'rise', wind:.21, link:.372,dur:.54,damage:37,range:2.58,arc:1.17,step:.68},
 {name:'回身',pose:'spin', wind:.26, link:.427,dur:.57,damage:38,range:2.76,arc:Math.PI,step:.76},
 {name:'落星',pose:'slam', wind:.303,link:.549,dur:.73,damage:55,range:2.85,arc:1.22,step:.86}
];
export const HEAVY = [
 {name:'重击',pose:'slam',cost:31,wind:.535,dur:.95,damage:69,range:2.84,arc:1.08,step:1.19,guard:40},
 {name:'疾刺',pose:'thrust',cost:21,wind:.21,dur:.59,damage:52,range:3.32,arc:.8,step:1.66,guard:40},
 {name:'环斩',pose:'spin',cost:25,wind:.286,dur:.75,damage:62,range:3.27,arc:Math.PI,step:.79,guard:40},
 {name:'碎地',pose:'slam',cost:27,wind:.36,dur:.87,damage:84,range:3.47,arc:1.9,step:1.16,guard:60}
];
// Costs include the initial heavy strike. A wave replaces its melee hit.
export const EDGE=[
 {name:'剑气',pose:'cut',hold:.6,cost:38,damage:110,guard:45,range:7,wind:.17,dur:.52},
 {name:'满蓄剑气',pose:'cut',hold:1.2,cost:50,damage:170,guard:60,range:12,wind:.17,dur:.55}
];
export const RUSH =
 {name:'追风',pose:'thrust',cost:14,wind:.184,link:.34,dur:.47,damage:36,range:2.94,arc:1.02,step:1.33};
export const AIR = [
 {name:'凌空斩',pose:'back',cost:10,damage:43,range:2.85,arc:1.74,guard:20},
 {name:'坠星击',pose:'slam',cost:22,damage:75,range:3.06,arc:Math.PI,guard:40}
];
// The stance is free. Lock in one branch, snapshot its aim and pay only on release.
export const STARFIRE=Object.freeze({
 ready:.14,
 light:Object.freeze({name:'彗星波',pose:'comet',wind:.15,dur:.42,damage:300,cost:45,range:18,speed:32,width:.96,guard:40}),
 heavy:Object.freeze({name:'火焰横扫',pose:'flame',wind:.17,dur:.46,damage:300,cost:32,range:6.4,arc:Math.PI*2/3,guard:40})
});
export const SKILLS = [
 STARFIRE,
 {pose:'rise',wind:.28,dur:.66,damage:85,range:14,guard:40},
 {pose:'slam',wind:.42,dur:.91,damage:62,range:4.5,arc:Math.PI,guard:60}
];
export const leap = {prep:.078,flight:.74,height:1.49,settle:.165};

// Choreography, damage and camera all follow the same game clock.
export const EXECUTE={name:'碎冕',wind:.72,dur:1.56,range:3.45,threshold:.4,damage:500};
export const ULTIMATE={name:'天钟陨落',wind:1.17,dur:2.05,range:9,radius:5.6,damage:235,guard:60};
export const WINGS=Object.freeze({name:'焚天之翼',wind:.55,dur:.9,range:9,arc:Math.PI*.58,radius:10,damage:600,guard:60});
export const CHARGE={max:100,light:10,heavy:18,execute:20};
