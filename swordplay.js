import {clamp,cos,sin,PI,Vector3} from './render.js';
import {smooth} from './choreography.js';
import {STARFIRE} from './moves.js';

// Angles refer to the actor's heading. The hilt travels with the breastplate,
// so the gauntlets stay on the same grip even on a slope or during a sidestep.
export function swordPose(p,t){
 const ready=p.act==='stance',wings=p.cue?.wings,cast=p.act==='skill';
 if(!ready&&!wings&&!cast)return null;
 const u=p.age,comet=cast&&p.moveSet.pose==='comet';
 const breathe=.022*sin(3*t);
 // Flamewings travels in the vertical plane. Pull the sword over the crown,
 // keep both hands together through the dive and compress on landing.
 if(wings){
  const from=p.cue.fromStance,lift=smooth(u/.295),cut=smooth((u-.388)/.194);
  const plant=smooth((u-.48)/.095)*(1-smooth((u-.61)/.21));
  const blend=(from?1:smooth(u/.16))*smooth((p.dur-u)/.19);
  const pitch=.13+1.77*lift-2.36*cut+.16*smooth((u-.65)/.18);
  const yaw=(1-lift)*2.06+.09*lift-.15*cut;
  const axis=new Vector3(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));
  const y=.16+breathe*(1-lift)+lift*.56-.472*cut;
  return {axis,blend,grip:new Vector3(.017-.012*lift,y,-.365+.094*lift-.131*cut),
   yaw:-.91+.66*lift+.44*cut,lean:-.155+.375*lift-.71*cut+.18*smooth((u-.648)/.18),
   tilt:.08-.15*lift+.12*cut,neck:.13-.31*lift+.51*cut,swirl:.74*(lift-1.83*cut)*blend,
   drop:(.104*(1-lift)+.174*plant)*blend,slide:.051*(1-lift)*blend,tuck:p.height/.87,
   flash:blend*(.55+.4*lift+.32*plant),
   shield:(from?0:1-smooth(u/.093))+smooth((u-p.dur+.101)/.101)}
 }
 const f=ready?0:smooth(comet?(u-.017)/.152:(u-.021)/.298),drive=sin(PI*f);
 const blend=ready?smooth(u/STARFIRE.ready):smooth((p.dur-u)/.155);
 const sweep=2.06-(comet?2.06:4.12)*f,pitch=comet?.13-.07*f:.13-.28*f;
 const axis=new Vector3(sin(sweep)*cos(pitch),sin(pitch)+breathe*(1-f),-cos(sweep)*cos(pitch)).normalize();
 const grip=new Vector3(.017+.026*f,.16+breathe+(comet?.154:.095)*drive+(comet?.11:0)*f,
   -.365-(comet?.071*f:.026*drive));
 return {axis,grip,blend,
   yaw:-.91+(comet?1.02:1.82)*f,lean:-.155-.21*drive-(comet?.18*f:0),
   tilt:.08-.16*f,drop:(.104+(comet?.08:.135)*drive)*blend,
   slide:(.051-.105*f)*blend,swirl:blend*(.66-1.41*f),neck:.13+.13*drive,
   flash:blend*(ready?.19+.054*sin(t*5):.49+.48*drive),
   shield:ready?1-smooth(u/.087):smooth((u-p.dur+.084)/.084)}
}

const down=new Vector3(0,-1,0);
export const rightGrip=.086,leftGrip=-.094;
// Analytic two-link IK. The bend pole is on the outside of each elbow.
// Rotate the forearm in its parent's coordinates rather than scaling the arm.
export function twoHands(arms,hip,chest,pose){
 const inv=hip.quaternion.clone().multiply(chest.quaternion).invert();
 const axis=pose.axis.clone().applyQuaternion(inv);
 for(const {s,shoulder,elbow,palm} of arms){
  const target=pose.grip.clone().addScaledVector(axis,s>0?rightGrip:leftGrip);
  const d=target.sub(shoulder.position);
  const a=-elbow.position.y,b=-palm.position.y,L=clamp(d.length(),Math.abs(a-b)+.001,a+b-.00001);
  d.normalize();
  const pole=new Vector3(s*.62,-.93,.55);
  pole.addScaledVector(d,-pole.dot(d)).normalize();
  const h=(a*a+L*L-b*b)/(2*L);
  const upper=pole.multiplyScalar(Math.sqrt(Math.max(0,a*a-h*h))).addScaledVector(d,h);
  const lower=d.multiplyScalar(L).sub(upper).normalize();
  const reach=shoulder.quaternion.clone().setFromUnitVectors(down,upper.normalize());
  lower.applyQuaternion(reach.clone().invert());
  shoulder.quaternion.slerp(reach,pose.blend);
  elbow.quaternion.slerp(elbow.quaternion.clone().setFromUnitVectors(down,lower),pose.blend)
 }
}
