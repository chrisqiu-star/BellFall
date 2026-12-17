import {sin,cos,atan2,clamp,mix,hypot,PI,max,camera} from './render.js';
import {ground} from './world.js';

export const smooth=v=>(v=clamp(v),v*v*(3-2*v));
export const envelope=(t,rise,fade,dur)=>smooth(t/rise)*smooth((dur-t)/fade);

// Enter and leave the close shot on the same orbit as the gameplay camera.
// Interpolate in polar space to keep the lens outside the two moving bodies.
export function stageCamera(base,game,aspect,fov){
 const p=game.p,c=game.cue;
 if(!c)return base;
 const {finisher:x,age:t,wind,dur,axis,tx,tz,side}=c;
 if(c.wings){
  // The camera swings to three-quarter view for the overhead fall, then
  // blends back into the current player-controlled orbit without a snap.
  const open=envelope(t,.32,.31,dur),strike=smooth((t-.33)/.33);
  const length=hypot(tx-p.x,tz-p.z),narrow=clamp(1.23/aspect-1,0,1.6);
  const turn=axis-side*(.46+.25*strike-.29*clamp((length-4)/5))-base.yaw;
  const yaw=base.yaw+atan2(sin(turn),cos(turn))*open;
  const r0=hypot(base.x-p.x,base.z-p.z)+1.34;
  const radius=mix(r0,7.25+.35*length+.72*strike+2.54*narrow,open);
  const aimX=mix(base.x+sin(base.yaw)*r0,mix(p.x,tx,.36),open);
  const aimZ=mix(base.z-cos(base.yaw)*r0,mix(p.z,tz,.36),open);
  const y=mix(base.y-Math.tan(base.pitch)*r0,ground(p.z)+2.27-.59*strike,open);
  const pitch=mix(base.pitch,.046+.26*strike,open),shake=game.shake*open;
  return camera(aimX-sin(yaw)*radius+shake*sin(t*139),y+Math.tan(pitch)*radius+shake*cos(t*127),
    aimZ+cos(yaw)*radius,yaw,pitch,fov+(.09+.07*strike)*open,aspect)
 }
 const k=envelope(t,x?.43:.55,x?.41:.53,dur),boss=c.target.kind===2;
 const arc=smooth(t/dur),drop=smooth((t-wind+.34)/.59);
 const impact=Math.exp(-Math.abs(t-wind)*9);
 const narrow=clamp(1.1/aspect-1,0,2);
 const dist=hypot(tx-p.x,tz-p.z);
 const offset=x?1.03+.55*arc:1.02+.36*arc-.38*clamp((dist-3)/5);
 const shotYaw=axis-side*offset;
 const delta=shotYaw-base.yaw;
 const yaw=base.yaw+atan2(sin(delta),cos(delta))*k;
 const pivot=x?.49:.59;
 const heroY=ground(p.z),targetY=ground(tz);
 const aimY=mix(heroY,targetY,pivot)+(x?(boss?1.49:1.15)+.25*drop:2.83-1.51*drop);
 const shotRange=x?(boss?4.92-.37*impact:4.18)-.43*arc+.4*drop+1.64*narrow:
  6.52+.37*dist+1.73*drop+(1.45+.72*dist)*narrow;
 const pitch=mix(base.pitch,x?.107-.098*arc:.04+.39*drop,k);
 const lens=mix(fov,x?.887-.092*arc+.058*impact:1.05+.106*drop+.066*impact,k);
 // Resolve the ordinary frame into a look point a few metres ahead of the camera.
 const r0=hypot(base.x-p.x,base.z-p.z)+dist*pivot;
 const aimX=mix(base.x+sin(base.yaw)*r0,mix(p.x,tx,pivot),k);
 const aimZ=mix(base.z-cos(base.yaw)*r0,mix(p.z,tz,pivot),k);
 const high=mix(base.y-Math.tan(base.pitch)*r0,aimY,k);
 const radius=mix(r0,shotRange,k);
 const r=game.shake*k;
 const cx=aimX-sin(yaw)*radius+r*sin(t*107);
 const cz=aimZ+cos(yaw)*radius;
 const cy=max(ground(cz)+.65,high+Math.tan(pitch)*radius+r*cos(t*136));
 return camera(cx,cy,cz,yaw,pitch,lens,aspect)
}

// Local joint targets. Timing is absolute so footwork, the weapon arc and
// impact agree even when a frame spans multiple simulation steps.
export function solo(c,shield=false){
 const t=c.age,w=c.wind;
 if(c.finisher){
  const boss=c.target.kind===2;
  const plant=smooth(t/.43),cut=boss?.5*smooth((t-w+.17)/.17)+.5*smooth((t-w-.14)/.16):smooth((t-w+.19)/.38);
  const recoil=boss?smooth((t-w-.31)/.2):smooth((t-w-.22)/.48);
  const drive=envelope(t,.35,.45,c.dur);
  const arc=cut*2.96-1.51;
  const step=sin(PI*clamp(t/.48)),back=sin(PI*clamp((t-.96)/.48));
  return {blend:drive,tuck:0,step,back,
   drop:.18*plant*(1-cut)+.055*drive+.052*back,
   slide:.135*(1-2*cut)*drive,
   lean:-.45+.61*cut-.24*recoil,yaw:shield?-.85+1.2*cut-.25*recoil:-.85+1.68*cut-.58*recoil,
   tilt:-.21+.39*cut,neck:.24-.4*cut,
   arm: .18+2.13*cut-.94*recoil,spread:.89-.51*cut+.27*recoil,
   cross:.14+.58*cut,elbow:.85-.68*sin(PI*cut)+.19*cut,
   // Keep the shield arm bent as the torso turns through the follow-through.
   left:shield?.68-.2*cut:1.35-1.88*cut,leftSpread:shield?.72-.19*cut:.56+.28*cut,
   leftBend:shield?1.12-.07*cut:.52,leftCross:shield?.35-1.08*cut:-.26,
   blade:[-.74*sin(arc),.91*sin(arc)+.12,-cos(arc)+.17*recoil],
   flash:drive*(.4+.64*sin(PI*cut)),swirl:drive*(.9-1.7*cut)
  }
 }
 const prepare=sin(PI*clamp(t/.32));
 const soar=smooth((t-.18)/.45),swing=smooth((t-w+.268)/.338);
 const landing=smooth((t-w+.11)/.19)*(1-smooth((t-w-.16)/.53));
 const settle=smooth((t-w-.31)/.48);
 const k=envelope(t,.24,.53,c.dur);
 const blade=-.85+.44*soar+2.63*swing-.39*settle;
 return {blend:k,step:0,back:0,
  tuck:sin(PI*clamp((t-.25)/.92))*(1-swing*.7),
  drop:.26*prepare+.31*landing,slide:-.064*landing,
  lean:-.44*prepare+.22*soar-.95*swing+.54*settle,
  yaw:-.47+.98*swing,tilt:.16-.28*swing,neck:-.34+.51*swing,
  arm:.74+1.84*soar-1.95*swing+.32*settle,spread:.78-.56*soar+.21*swing,
  cross:.27+.1*swing,elbow:.66-.36*soar+.23*swing,
  left:shield?.87+.74*soar-.46*swing:1.59+.49*soar-2.51*swing,
  leftSpread:shield?.73+.29*soar-.49*swing:.81+.3*soar-.23*swing,
  leftBend:shield?1.08-.31*soar:.52,leftCross:shield?.17-.53*swing:-.26,
  blade:[.36-.31*soar+.11*swing,cos(blade),-sin(blade)],
  flash:k*(.42+.65*soar),swirl:k*(.51-1.21*swing)
 }
}
