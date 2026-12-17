// 赤日盾 · a raised sun, paired wings, and a fluted rim on a convex kite.
import {node,batch,TAU,sin,cos,rgb} from './render.js';
import {shaft} from './art.js';
const gilt=0xeeb14b,ivory=0xffedac,copper=0x9d5426,iron=0x211c2a;
export function emberShield(parent){
 const n=node(parent),m=batch(n);
 const half=[[0,.709],[.14,.574],[.319,.513],[.497,.601],[.465,.389],[.535,.305],
  [.471,-.019],[.38,-.276],[.188,-.529],[0,-.777]];
 const edge=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
 // +Z carries the sun. The concave -Z side faces the knight's hand.
 const point=(x,y,d,h=0)=>[x,y,d*(.054+h)+.066-.145*x*x-.09*y*y];
 const on=(v,r,d,h)=>point(v[0]*r,v[1]*r,d,h);
 for(let i=0;i<edge.length;i++){
  const a=edge[i],b=edge[(i+1)%edge.length];
  m.quad(on(a,1,1,0),on(b,1,1,0),on(b,1,-1,0),on(a,1,-1,0),copper,0,0,1,1,gilt,copper,iron);
  for(const d of [1,-1]){
   const k=.87+.21*cos(i*2.8),rim=[[1,0],[.966,.031,ivory],[.909,.034,gilt],[.873,.009,copper],
     [.81,.009,iron],[.788,.017,d>0?gilt:0xb48049],[.744,.006,d>0?0x551520:0x3d2727],
     [.48,.009,d>0?0x991d19:0x322327],[.3,.009,d>0?0x501123:0x261d24]];
   let from=on(a,1,d,0),to=on(b,1,d,0);
   for(const [r,h,color] of rim.slice(1)){
    const x=on(a,r,d,h),y=on(b,r,d,h),c=rgb(color,k);
    m.quad(from,to,y,x,c,0,0,1,1,rgb(c,1.18),c,rgb(c,.8));from=x;to=y
   }
   m.tri(from,to,point(0,0,d,.014),iron,d>0?0x501423:0x403137,d>0?0x8f291e:iron);
   if(i%2===0)shaft(n,on(a,.931,d,.027),on(a,.931,d,.057),.023,.009,ivory,6)
  }
 }
 {
  const xy=(x,y,h=.042)=>point(x,y,1,h);
  // Each feather folds along a bright ridge rather than lying flush with the face.
  function plume(s,a,b,c,t,light=ivory,shade=gilt){
   const p=([x,y],h)=>xy(s*x,y,h),tip=p(t,.046),heel=p(b,.069);
   m.tri(p(a,.029),heel,tip,gilt,light,light);
   m.tri(p(c,.029),heel,tip,copper,shade,light)
  }
  for(const s of [-1,1]){
   plume(s,[.08,.176],[.215,.269],[.163,.176],[.375,.419]);
   plume(s,[.12,.089],[.255,.169],[.186,.09],[.424,.297]);
   plume(s,[.117,.025],[.246,.075],[.18,-.015],[.376,.154]);
   plume(s,[.126,-.025],[.223,-.032],[.141,-.109],[.336,.028]);
   plume(s,[.105,-.071],[.18,-.126],[.079,-.162],[.279,-.108]);
   plume(s,[.074,-.141],[.121,-.211],[.039,-.187],[.203,-.301]);
   m.tri(xy(0,-.116,.081),xy(s*.066,-.213,.049),xy(0,-.57,.067),
    ivory,s<0?gilt:0xbf5616,s<0?0xffdf80:0xee8e25);
   plume(s,[0,.589],[.063,.377],[0,.195],[.153,.456]);
   m.tri(xy(0,.107),xy(s*.05,.296),xy(0,.562),gilt,ivory,0xff931b);
   for(const [x,y] of [[.36,.25],[.293,-.204],[.116,-.471]]){
    const p=xy(x*s,y,.036);
    shaft(n,p,xy(x*s,y,.072),.023,.004,0xffbd5c,5)
   }
  }
  const circle=(a,r,h)=>xy(r*sin(a),.028+r*cos(a),h);
  for(let i=0;i<24;i++){
   const a=i*TAU/24,b=a+TAU/24;
   for(const [r,v,h,k,c] of [[.181,.161,.054,.091,gilt],[.161,.141,.091,.085,ivory],[.141,.11,.085,.071,iron],[.11,.092,.071,.107,gilt]]){
    m.quad(circle(a,r,h),circle(b,r,h),circle(b,v,k),circle(a,v,k),rgb(c,1+.24*cos(i*1.3)))
   }
   m.tri(circle(a,.092,.107),circle(b,.092,.107),xy(0,.028,.157),i%3?0xf95513:0xffb427,0xd3340a,0xffffac);
   if(i%3===0)m.tri(circle(a-.12,.157,.094),circle(a+.12,.157,.094),circle(a,.236,.071),gilt,ivory,gilt)
  }
 }
 // Leather lining, twin curved braces and bolted mounts on the inner face.
 // Keep the grip centre as the joint socket instead of offsetting the mesh by eye.
 const inner=(x,y,h=.031)=>point(x,y,-1,h);
 n.grip=node(n,0,0,-.254);
 for(const s of [-1,1]){
  const y=s*.156,reach=s>0?.361:.277;
  for(let i=-4;i<4;i++){
   const end=(j,k)=>inner(reach*j/4,y+s*(.041*(j/4)**2+k),.033);
   m.quad(end(i,-.048),end(i+1,-.048),end(i+1,.048),end(i,.048),0x60422e,0,0,1,1,0x895536,0x583327,0x44221a);
   for(const k of [-.047,.047])shaft(n,end(i,k),end(i+1,k),.007,.007,0xc29458,4)
  }
  for(const u of [-1,1]){
   const x=u*reach*.81,v=y+s*.028;
   shaft(n,inner(x,v,.032),inner(x,v,.061),.027,.019,0xd9a45e,6);
   shaft(n,inner(x,v,.06),inner(x,v,.066),.014,.012,iron,6)
  }
  shaft(n,inner(0,y,.024),inner(0,y,.066),.093,.07,0x77503b,8);
  shaft(n,inner(0,y,.063),inner(0,y,.084),.068,.051,0xc48a48,8);
  shaft(n,inner(0,y,.078),[0,s*.12,n.grip.position.z],.039,.029,0x7c5337,7)
 }
 for(let i=0;i<10;i++){
  const z=n.grip.position.z;
  shaft(n,[0,(i-5)*.028,z],[0,(i-4)*.028,z],.037,.034,i===0||i===9?gilt:i%2?0x502e21:0x3b2420,8)
 }
 n.upper=node(n,0,.335,0);n.lower=node(n,0,-.41,0);
 return n
}
