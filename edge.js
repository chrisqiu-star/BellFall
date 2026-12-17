import {Vector3,cos,sin,clamp,TAU} from './render.js';
import {ground} from './world.js';

// Closest points on two finite blade segments. Re-clamp the first parameter
// if the second point sits on a guard or tip.
export function contact(a,b,c,d){
 const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c);
 const A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w),det=A*C-B*B;
 if(A<1e-7||C<1e-7)return null;
 let s=det<1e-7?0:clamp((B*E-C*D)/det);
 const t=clamp((B*s+E)/C);
 s=clamp((B*t-D)/A);
 const x=a.clone().addScaledVector(u,s),y=c.clone().addScaledVector(v,t);
 return x.distanceToSquared(y)<.23**2?x.lerp(y,.5):null
}
const ends=a=>[a.mesh.weapon,a.mesh.tip].map(n=>n.getWorldPosition(new Vector3()));
export function bladeContact(p,foes){
 if(!p.hp||p.drawing||!['light','heavy','jump'].includes(p.act)||!p.moveSet||Math.abs(p.age-p.wind)>.185)return;
 for(const e of foes){
  if(!e.hp||!e.mesh?.root.visible||!['cleave','smash','dash','reap','vault'].includes(e.act)||
    Math.abs(e.age-e.wind)>.245||e.clashed===e.stroke)continue;
  const point=contact(...ends(p),...ends(e));
  if(point){e.clashed=e.stroke;return point}
 }
}
export function edgeLight(c,p,path,t,ink){
 const [grip,tip]=ends(p),power=clamp(p.holdTime/1.2);
 const pt=(v,r=0,a=0)=>{
  const q=grip.clone().lerp(tip,v);return [q.x+r*cos(a),q.y+r*sin(a),q.z+r*sin(a*.5)]
 };
 c.globalAlpha=.35+.63*power;
 path([pt(.14),pt(1)],ink+'76',9+power*7);
 path([pt(.14),pt(1)],'#fffad5',1.7+power*2);
 for(let i=0;i<28;i++){
  const a=i*2.4+t*3,u=(i*.37+t*1.38)%1,v=.24+.76*u;
  c.globalAlpha=(1-u)*power;
  path([pt(v,(1-u)*.58,a),pt(v+.06,(1-u)*.45,a)],i%3?ink:'#fff6cc',1.9)
 }
 c.globalAlpha=1
}
export function edgeWave(c,m,path){
 const full=m.edge.hold>1,span=full?1.7:1.25,ink=m.ink;
 const pt=(u,k=0)=>{
  const f=-1.32*u*u-k,z=m.z-cos(m.yaw)*f+sin(m.yaw)*span*u;
  return [m.x+sin(m.yaw)*f+cos(m.yaw)*span*u,ground(z)+1.22+.33*u+.25*u*u,z]
 };
 c.globalAlpha=clamp((m.edge.range-m.age*23)*.65+.16);
 for(let j=-20;j<20;j++){
  const a=j/20,b=a+.05,tail=u=>(1-u*u)*(full?1.07:.66);
  path([pt(a),pt(b),pt(b,tail(b)),pt(a,tail(a))],ink+'65',1,true);
  path([pt(a),pt(b)],ink+'99',full?10:7);
  path([pt(a),pt(b)],'#ffffdd',full?3.6:2.2);
  if(full)path([pt(a,.46),pt(b,.46)],ink,2);
  if(j%2===0)path([pt(a,.18),pt(a,tail(a)+.64*sin(j*3+m.age*17)**2)],'#ffe4adbb',1.25)
 }
 c.globalAlpha=1
}
