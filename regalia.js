// Distinct silhouettes, also visible from the follow camera.
import {node,batch,sin,cos,TAU,rgb} from './render.js';
import {lathe,shaft} from './art.js';
const amber=0xecbb69,ice=0xc4efff,iron=0x365369;
export function cowl(head){
 const b=batch(head);
 lathe(head,0,0,0,[[-.24,.258,0,.256],[-.136,.228,0x1a2746,.226],[.084,.205,0x334969,.222],
  [.206,.161,0x344771,.174,0,.016],[.266,.093,0x415586,.104,0,.035],[.31,0,0x273c66,0,0,.111]],16);
 for(let s of [-1,1]){
  const a=[0,.122,-.259],l=[s*.144,.051,-.223],m=[s*.155,-.114,-.206],d=[0,-.215,-.271];
  b.quad(a,l,m,d,0x0c1424);
  b.tri([s*.021,-.008,-.263],[s*.119,.01,-.233],[s*.039,-.03,-.262],0x8de9ff);
  shaft(head,a,l,.015,.012,ice);shaft(head,l,m,.012,.014,amber);
  shaft(head,[0,.281,.082],[s*.123,.122,.18],.007,.006,ice);
  shaft(head,[s*.123,.122,.18],[0,-.074,.243],.006,.011,ice);
  for(let k=0;k<4;k++)shaft(head,[s*.185,.001+k*.03,.062],[s*(.302-k*.026),.056+k*.073,.193],.033,.002,ice,5);
 }
 b.quad([0,.155,.173],[.037,.071,.217],[0,.011,.237],[-.037,.071,.217],0x5bd6ff,0,0,1,1,ice,0x3587bc,ice)
}
export function antlers(head){
 for(let s of [-1,1]){
  const p=[[.159,.077,0],[.255,.208,.053],[.304,.357,.062],[.276,.513,.041],[.319,.684,.038]]
    .map(v=>[s*v[0],v[1],v[2]]);
  for(let i=1;i<p.length;i++){
   const w=.067-.012*i;
   shaft(head,p[i-1],p[i],w,i===4?0:w-.012,i===1?0x946033:amber,7);
   if(i<4)shaft(head,p[i],[s*(i===2?.192:.435),.25+.124*i,.054],w*.68,0,i===2?0xace8ba:amber,5)
  }
 }
}
export function offhand(palm,hero){
 const n=node(palm),m=batch(n);
 if(hero===1){
  n.rotation.z=.6;
  const p=(x,y,z)=>[x,y,z];
  for(const s of [-1,1]){
   shaft(n,[0,0,0],[.177*s,-.036,0],.034,.014,ice,5);
   for(const d of [-1,1]){
    m.quad(p(.033*s,-.04,0),p(.061*s,-.227,0),p(0,-.848,.15),p(0,-.138,d*.044),s<0?iron:ice,0,0,1,1,0x55ccff,ice,iron)
   }
  }
  shaft(n,[0,.16,0],[0,-.05,0],.022,.022,amber)
 }else if(hero===2){
  n.position.set(-.14,.162,-.026);
  n.rotation.set(.06,-.46,.17);
  const p=(r,a)=>[-.186*(1-r*r),r*.7*cos(a),r*.463*sin(a)];
  for(let i=0;i<20;i++){
   const a=TAU*i/20,b=TAU*(i+1)/20,u=(a+b)*.5;
   for(const [lo,hi,c] of [[0,.31,0x417561],[.31,.348,amber],[.348,.847,0x18423c],[.847,.89,amber],[.89,.963,0x233f40],[.963,1,amber]]){
    m.quad(p(lo,a),p(lo,b),p(hi,b),p(hi,a),rgb(c,.81+.25*cos(u)))
   }
   m.tri(p(.35,a),p(.35,b),p(i%2?.54:.798,u),i%2?0x936531:amber);
   shaft(n,p(.922,u),[-.05,.7*.922*cos(u),.463*.922*sin(u)],.024,.016,amber);
  }
  shaft(n,[-.18,0,0],[-.26,0,0],.142,.1,amber,10);
  shaft(n,[-.26,0,0],[-.33,0,0],.09,.013,0x5effad,8)
 }
 return n
}
