import {Object3D,Matrix4,Vector3} from './three.js';
export {Object3D,Vector3};
export const {sin,cos,abs,atan2,sqrt,hypot,PI,min,max,floor,exp,ceil}=Math;
export const TAU=PI*2, clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
export function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
export function node(parent,x=0,y=0,z=0){
 const n=new Object3D();n.position.set(x,y,z);if(parent)parent.add(n);return n
}
export const rgb=(v,k=1)=>Array.isArray(v)?[v[0]*k,v[1]*k,v[2]*k]:[(v>>16)*k,((v>>8)&255)*k,(v&255)*k];
export const stone=1,cape=2,flag=3,grass=4,leaves=5,shade=6,paint=7,night=8,metal=9,frost=10,grove=11;
export function batch(n,tex=0){
 n.pieces??=[];let b=n.pieces.find(b=>b.tex===tex);
 if(!b){b=new Geometry(tex);n.pieces.push(b)}return b
}
class Geometry{
 constructor(tex){this.tex=tex;this.data=[];this.faces=[];this.dirty=true}
 v(p,c,u=0,v=0){c=typeof c==='number'?rgb(c):c;this.data.push(...p,...c,u,v);return this.data.length/8-1}
 tri(a,b,c,col,bc=col,cc=col){const i=this.v(a,col);this.v(b,bc);this.v(c,cc);this.faces.push(i,i+1,i+2)}
 quad(a,b,c,d,col,u=0,v=0,w=1,h=1,cb=col,cc=col,cd=col){
  const i=this.v(a,col,u,v);this.v(b,cb,u+w,v);this.v(c,cc,u+w,v+h);this.v(d,cd,u,v+h);this.rect(i,i+1,i+2,i+3)
 }
 rect(a,b,c,d){this.faces.push(a,b,d,d,b,c)}
 freeze(){if(Array.isArray(this.data)){this.data=new Float32Array(this.data);this.faces=new Uint32Array(this.faces)}return this}
}
export function camera(x,y,z,yaw,pitch,fov,aspect){
 const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),f=1/Math.tan(fov*.5);
 const view=new Matrix4().set(a,0,b,-x*a-z*b,b*d,c,-a*d,-x*b*d-y*c+z*a*d,b*c,-d,-a*c,-x*b*c+y*d+z*a*c,0,0,0,1);
 const project=(xx,yy,zz)=>{
  let dx=xx-x,dy=yy-y,dz=zz-z,fr=b*dx-a*dz,depth=c*fr-d*dy;
  return {x:.5+.5*f*(a*dx+b*dz)/(aspect*depth),y:.5-.5*f*(d*fr+c*dy)/depth,z:depth}
 };
 return {view,project,f,aspect,x,y,z,yaw,pitch};
}
export function renderer(canvas,textures){
 let r=null;
 try{const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:false});if(gl)r=hardware(gl,textures)}catch(e){console.warn(e)}
 if(!r){
  if(!canvas.getContext('2d')){const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh}
  r=software(canvas.getContext('2d'),textures)
 }
 // The active spell provides a temporary point light to both renderers.
 function light(c){
  if(!c.source)return null;
  const {x,y,z,ink,power}=c.source;
  const origin=new Vector3(x,y,z).applyMatrix4(c.view);
  const [r,g,b]=rgb(ink,power/255);
  return [origin.x,origin.y,origin.z,r,g,b];
 }
 const mat=new Matrix4();let cam,prevKey='',cacheKey='',lastW=0,lastH=0;
 // Clip scenery bounds before a CPU draw or WebGL submission. Thin walls,
 // paving rows and high arches benefit most when the camera is close.
 function measure(n){
  n.traverse(o=>{
   for(const m of o.pieces||[]){
    if(m.data.length<256)continue;
    let x=Infinity,y=x,z=x,X=-x,Y=X,Z=X;
    const v=m.data;
    for(let i=0;i<v.length;i+=8){
     x=min(v[i],x);y=min(v[i+1],y);z=min(v[i+2],z);
     X=max(v[i],X);Y=max(v[i+1],Y);Z=max(v[i+2],Z);
    }
    m.bounds={x:(X+x)*.5,y:(Y+y)*.5,z:(Z+z)*.5,w:(X-x)*.5,h:(Y-y)*.5,d:(Z-z)*.5}
   }
   o.matrixAutoUpdate=false
  });
  n.measured=true
 }
 function outside(b,a){
  const x=b.x,y=b.y,z=b.z,w=b.w,h=b.h,d=b.d;
  const cz=a[2]*x+a[6]*y+a[10]*z+a[14];
  if(cz+w*abs(a[2])+h*abs(a[6])+d*abs(a[10])<.119)return true;
  const cx=a[0]*x+a[4]*y+a[8]*z+a[12],fx=cx>0?cam.f/cam.aspect:-cam.f/cam.aspect;
  if(cx*fx>cz+w*abs(fx*a[0]-a[2])+h*abs(fx*a[4]-a[6])+d*abs(fx*a[8]-a[10]))return true;
  const cy=a[1]*x+a[5]*y+a[9]*z+a[13],fy=cy>0?cam.f:-cam.f;
  return cy*fy>cz+w*abs(fy*a[1]-a[2])+h*abs(fy*a[5]-a[6])+d*abs(fy*a[9]-a[10])
 }
 function visit(n,bright){
  if(!n.visible)return;
  if(n.range){
   const {x,y,z}=n.position,p=cam.project(x,y,z),rad=n.range;
   if(p.z<-rad||(p.z>rad&&abs(p.x-.5)>.53+rad*cam.f/(cam.aspect*p.z))||p.z>n.far)return;
   if(r.soft&&p.z>28&&n.distant){
    n.distant.visible=true;visit(n.distant,bright);n.distant.visible=false;return
   }
   if(n.hideClose){
    if(hypot(cam.x-x,cam.z-z)<n.hideClose)return;
    // During Bellfall, protect both lines of sight from foreground columns.
    for(let j=0;j<(cam.secondSubject?2:1);j++){
     const a=j?cam.secondSubject:cam.subject;
     if(!a)continue;
     const u=a.x-cam.x,v=a.z-cam.z,t=((x-cam.x)*u+(z-cam.z)*v)/(u*u+v*v);
     const clearance=cam.secondSubject?n.hideClose*1.24:n.hideClose*.86;
     if(t>0&&t<.94&&hypot(cam.x+u*t-x,cam.z+v*t-z)<clearance)return
    }
   }
  }
  bright+=n.flash||0;
  if(n.pieces){
   mat.multiplyMatrices(cam.view,n.matrixWorld);
   for(let m of n.pieces)if(m.faces.length){
    if(m.bounds&&outside(m.bounds,mat.elements))continue;
    if(r.soft&&m.distant&&abs(m.paving.z-cam.z)>16)m=m.distant;
    r.draw(m.freeze(),mat.elements,bright)
   }
  }
  for(let c of n.children)visit(c,bright)
 }
 return {soft:r.soft,render(scene,c,w,h){cam=c;c.lamp=light(c);
  if(lastW!==w||lastH!==h){canvas.width=w;canvas.height=h;r.resize(w,h);lastW=w;lastH=h;cacheKey=''}
  scene.updateMatrixWorld();
  if(scene.fixed&&!scene.fixed.measured)measure(scene.fixed);
  if(r.soft&&scene.fixed){
   const key=[c.x,c.y,c.z,c.yaw,c.pitch,c.f].map(n=>n.toFixed(4)).join('/');
   const reuse=!c.lamp&&key===cacheKey;r.begin(c,reuse);
   if(!reuse){visit(scene.fixed,0);if(!c.lamp&&prevKey===key){r.capture();cacheKey=key}}
   for(let n of scene.children)if(n!==scene.fixed)visit(n,0);prevKey=key
  }else{r.begin(c);visit(scene,0)}
  r.end()
 },occluded:(x,y,z)=>r.occluded?.(x,y,z)}
}
function hardware(gl,tex){
 const prog=gl.createProgram();
 function add(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
 add(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 pos;layout(location=1) in vec3 tint;layout(location=2) in vec2 uv;
 uniform mat4 mv;uniform vec2 focal;uniform float hit;
 out vec2 texc;out vec3 col;out float fog;out vec3 eye,norm;
 void main(){
  vec3 p=(mv*vec4(pos,1.)).xyz;
  gl_Position=vec4(p.xy*focal,p.z*1.0016-.2402,p.z);
  texc=uv;col=tint/255.+vec3(1.,.67,.34)*hit;
  float d=max(p.z-3.8,0.);fog=d*d/(d*d+1250.);
  eye=p;
  vec3 radial=vec3(sin(uv.x)*cos(uv.y),sin(uv.y),cos(uv.x)*cos(uv.y));
  norm=normalize(mat3(mv)*radial);
 }`);
 add(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 texc;in vec3 col;in float fog;in vec3 eye,norm;
 uniform vec3 sun,up,source,emission;
 uniform sampler2D picture;uniform int type;out vec4 color;
 void main(){
  vec4 t=vec4(1.);
  if(type!=0&&type!=9){t=texture(picture,texc);if(t.a<0.42&&type!=6)discard;}
  if(type==6){color=vec4(0.018,0.014,0.025,t.a*0.76*(1.-fog));return;}
  vec3 albedo=t.rgb*col*(type==1?1.7:1.0);
  vec3 V=-normalize(eye);
  if(type==9){
   vec3 n=normalize(norm),r=reflect(-V,n);
   float h=dot(r,up),f=pow(1.-clamp(abs(dot(n,V)),0.,1.),3.);
   float s=clamp(dot(r,sun),0.,1.);
   float seam=exp(-abs(h-.18)*9.);
   float flank=exp(-abs(r.x+.83)*16.)*smoothstep(-.35,.4,h);
   vec3 env=mix(vec3(.27,.235,.28),vec3(1.08,1.12,1.33),smoothstep(-.11,.66,h));
   env+=vec3(.26,.18,.094)*pow(max(0.,dot(n,sun)),3.);
   env+=vec3(1.56,1.19,.82)*seam+vec3(.56,.75,.95)*flank;
   env+=vec3(1.,.65,.31)*(.33*max(dot(n,sun),0.)+2.4*pow(s,18.));
   albedo=col*env+vec3(.75,.91,1.)*f*.42+vec3(1.,.87,.59)*pow(s,82.);
   albedo*=.99+.024*fract(sin(dot(gl_FragCoord.xy,vec2(74.52,37.19)))*4731.);
  }else if(type==1){
   vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
   if(dot(n,V)<0.)n=-n;
   float l=dot(t.rgb,vec3(.28,.57,.15));
   float shimmer=clamp(dot(reflect(-V,n),sun),0.,1.);
   if(dot(n,up)>.9){
    vec2 pixel=1./vec2(textureSize(picture,0));
    vec2 grain=vec2(texture(picture,texc+vec2(pixel.x,0.)).r,texture(picture,texc+vec2(0.,pixel.y)).r)-t.rr;
    float facet=clamp(shimmer+dot(grain,vec2(.22,.38)),0.,1.);
    float spec=pow(facet,11.)*.21+pow(facet,90.)*.42;
    albedo+=vec3(1.,.75,.45)*spec*smoothstep(.13,.65,l)*col.r*1.95;
    albedo*=1.+clamp(dot(grain,vec2(.58,1.)),-.19,.19)*.94;
   }
  }else if(type==2||type==8||type==3||type>=10){
   vec3 N=normalize(cross(dFdx(eye),dFdy(eye)));
   float silk=pow(max(0.,1.-abs(dot(N,V))),3.);
   albedo+=vec3(.98,.68,.38)*silk*.19;
   albedo*=.85+.21*abs(dot(N,sun));
  }
  vec3 L=source-eye;
  float strength=max(0.,1.-dot(L,L)*.047);
  albedo+=emission*strength*strength*(.23+.72*albedo);
  color=vec4(mix(albedo,vec3(.961,.698,.455),fog),1.);
 }`);
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);const loc=s=>gl.getUniformLocation(prog,s),M=loc('mv'),F=loc('focal'),D=loc('type'),H=loc('hit');
 const source=loc('source'),emission=loc('emission');
 const sun=loc('sun'),up=loc('up'),aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const ts=tex.map((pic,idx)=>{
  if(!pic)return null;
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  if(idx===stone&&aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t
 });
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const uniform=new Float32Array(16);
 return {soft:false,resize(w,h){gl.viewport(0,0,w,h)},begin(c){
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(F,c.f/c.aspect,c.f);
  const v=c.view.elements;
  gl.uniform3f(sun,v[0]*.31-v[8]*.88,v[1]*.31+v[5]*.36-v[9]*.88,v[2]*.31+v[6]*.36-v[10]*.88);
  gl.uniform3f(up,0,v[5],v[6]);
  if(c.lamp){
   const [x,y,z,r,g,b]=c.lamp;
   gl.uniform3f(source,x,y,z);gl.uniform3f(emission,r,g,b)
  }else gl.uniform3f(emission,0,0,0)
 },end(){},
 draw(m,mv,flash){
  if(!m.vao){
   m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
   m.vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo);
   const ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.faces,gl.STATIC_DRAW);
   for(let a=0;a<3;a++){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,a===2?2:3,gl.FLOAT,false,32,a*12)}
  }else gl.bindVertexArray(m.vao);
  if(m.dirty){gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);m.dirty=false}
  uniform.set(mv);gl.uniformMatrix4fv(M,false,uniform);gl.uniform1f(H,flash);gl.uniform1i(D,m.tex);
  if(m.mask){
   const {size,rgba}=m.mask;
   if(!m.depthTex){
    m.depthTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,m.depthTex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
   }else{
    gl.bindTexture(gl.TEXTURE_2D,m.depthTex);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
   }
  }else gl.bindTexture(gl.TEXTURE_2D,ts[m.tex]||ts[1]);
  if(m.tex===6){gl.enable(gl.BLEND);gl.depthMask(false)}
  gl.drawElements(gl.TRIANGLES,m.faces.length,gl.UNSIGNED_INT,0);
  if(m.tex===6){gl.disable(gl.BLEND);gl.depthMask(true)}
 }}
}
// Scanline rasteriser with near clipping and a cache of motionless scenery.
function software(ctx,textures){
 let lamp=null,upY=1,upZ=0,sunX=.31,sunY=.36,sunZ=.88;
 let out,depth,clip=new Uint8Array(1024),W,H,X,Y,F,img,buf,dep,Q=new Float32Array(8192),mode=0,levels,near=.12;
 const maps=textures.map((pic,id)=>{
  if(!pic)return null;
  let size=id===1?1024:id===6?64:512,arr=[];
  while(size>=16){
   const c=document.createElement('canvas');c.width=c.height=size;
   let t=c.getContext('2d');t.imageSmoothingQuality='high';t.drawImage(pic,0,0,size,size);
   arr.push({data:new Uint32Array(t.getImageData(0,0,size,size).data.buffer),size});size/=2
  }return arr
 });
 function fill(i,j,k){
  if(Q[i+1]>Q[j+1]){const w=i;i=j;j=w}
  if(Q[j+1]>Q[k+1]){const w=k;k=j;j=w;if(Q[i+1]>Q[j+1]){const u=i;i=j;j=u}}
  const ya=Q[i+1],yb=Q[j+1],yc=Q[k+1],y0=max(0,ceil(ya)),y2=min(H,ceil(yc));
  if(y0>=y2)return;
  const xa=Q[i],xb=Q[j],xc=Q[k];if((xa<0&&xb<0&&xc<0)||(xa>=W&&xb>=W&&xc>=W))return;
  const dx=xb-xa,dy=yb-ya,ex=xc-xa,ey=yc-ya,area=dx*ey-ex*dy;
  if(abs(area)<.08)return;
  let iz=1/area,ax=ey*iz,ay=-ex*iz,bx=-dy*iz,by=dx*iz;
  let z=Q[i+2],r=Q[i+3],g=Q[i+4],b=Q[i+5],u=Q[i+6],v=Q[i+7];
  const dz=(Q[j+2]-z)*ax+(Q[k+2]-z)*bx,rz=(Q[j+2]-z)*ay+(Q[k+2]-z)*by;
  const dr=(Q[j+3]-r)*ax+(Q[k+3]-r)*bx,rr=(Q[j+3]-r)*ay+(Q[k+3]-r)*by;
  const dg=(Q[j+4]-g)*ax+(Q[k+4]-g)*bx,rg=(Q[j+4]-g)*ay+(Q[k+4]-g)*by;
  const db=(Q[j+5]-b)*ax+(Q[k+5]-b)*bx,rb=(Q[j+5]-b)*ay+(Q[k+5]-b)*by;
  let du=0,dv=0,ru=0,rv=0,tex=null,sz=0,mask=0,scale=1;
  if(mode){
   du=(Q[j+6]-u)*ax+(Q[k+6]-u)*bx;ru=(Q[j+6]-u)*ay+(Q[k+6]-u)*by;
   dv=(Q[j+7]-v)*ax+(Q[k+7]-v)*bx;rv=(Q[j+7]-v)*ay+(Q[k+7]-v)*by;
   let d=(z+Q[j+2]+Q[k+2])/3,tc=levels[0].size;
   let grad=(abs(du-dz*u/z)+abs(dv-dz*v/z)+abs(ru-rz*u/z)+abs(rv-rz*v/z))*.32*tc/d;
   let level=levels[clamp(floor(Math.log2(max(1,grad))),0,levels.length-1)];
   sz=level.size;tex=level.data;mask=sz-1;scale=(mode===1?1.7:1)/255
  }
  let sl=ex/ey,s1=dy===0?sl:dx/dy,s2=yc===yb?sl:(xc-xb)/(yc-yb);
  for(let y=y0;y<y2;y++){
   let oy=y-ya,lo=xa+oy*sl,hi=y<yb?xa+oy*s1:xb+(y-yb)*s2;
   let start=max(0,ceil(min(lo,hi))),end=min(W,ceil(max(lo,hi)));if(start>=end)continue;
   let ox=start-xa,tz=z+rz*oy+dz*ox,tr=r+rr*oy+dr*ox,tg=g+rg*oy+dg*ox,tb=b+rb*oy+db*ox;
   let p=W*y+start,last=p+end-start;
   if(!mode){
    for(;p<last;p++,tz+=dz,tr+=dr,tg+=dg,tb+=db){
     if(tz<=dep[p])continue;
     buf[p]=0xff000000|(min(255,tr)|0)|((min(255,tg)|0)<<8)|((min(255,tb)|0)<<16);dep[p]=tz
    }
   }else{
    let tu=u+ru*oy+du*ox,tv=v+rv*oy+dv*ox;
    for(;p<last;p++,tz+=dz,tr+=dr,tg+=dg,tb+=db,tu+=du,tv+=dv){
     if(tz<=dep[p])continue;
     let f=sz/tz,col=tex[(floor(tu*f)&mask)+(floor(tv*f)&mask)*sz],al=col>>>24;
     if(mode===6){
      if(!al||!dep[p])continue;
      const q=buf[p],l=1-al*.00294;
      buf[p]=0xff000000|((q&255)*l|0)|((((q>>8)&255)*l|0)<<8)|((((q>>16)&255)*(.16+.84*l)|0)<<16);continue
     }
     if(al<107)continue;
     let R=(col&255)*scale*tr,G=((col>>8)&255)*scale*tg,B=((col>>16)&255)*scale*tb;
     buf[p]=0xff000000|(min(255,R)|0)|((min(255,G)|0)<<8)|((min(255,B)|0)<<16);dep[p]=tz
    }
   }
  }
 }
 function intersect(o,a,b){
  const t=(near-Q[a+2])/(1/Q[b+2]-Q[a+2]);
  Q[o]=X+(Q[a]+((Q[b]-X)/(F*Q[b+2])-Q[a])*t)*F/near;
  Q[o+1]=Y-(Q[a+1]+((Y-Q[b+1])/(F*Q[b+2])-Q[a+1])*t)*F/near;
  Q[o+2]=1/near;
  for(let n=3;n<6;n++)Q[o+n]=mix(Q[a+n],Q[b+n],t);
  for(let n=6;n<8;n++)Q[o+n]=mix(Q[a+n],Q[b+n]/Q[b+2],t)/near
 }
 function draw(m,A,hit){
  let v=m.data,I=m.faces,n=v.length;
  if(n+16>Q.length){Q=new Float32Array(n+1024);clip=new Uint8Array((n+1024)/8)}
  const glossy=m.tex===metal&&A[14]<18;
  mode=m.tex===metal?0:m.tex;levels=m.mask?[m.mask]:maps[mode];let clipped=false,vis=false;
  if(glossy&&!m.normals){
   m.normals=new Float32Array(n/8*3);
   for(let o=0,j=0;o<n;o+=8,j+=3){
    const a=v[o+6],b=v[o+7];
    m.normals[j]=sin(a)*cos(b);m.normals[j+1]=sin(b);m.normals[j+2]=cos(a)*cos(b)
   }
  }
  const normScale=glossy?1/sqrt(A[0]*A[0]+A[1]*A[1]+A[2]*A[2]):1;
  for(let o=0;o<n;o+=8){
   let x=v[o],y=v[o+1],z=v[o+2],cz=A[2]*x+A[6]*y+A[10]*z+A[14],cx=A[0]*x+A[4]*y+A[8]*z+A[12],cy=A[1]*x+A[5]*y+A[9]*z+A[13];
   let f=max(0,cz-3.8);f=f*f/(1250+f*f);
   let q=1;clip[o>>3]=cz<near;
   if(cz<near){Q[o]=cx;Q[o+1]=cy;Q[o+2]=cz;clipped=true}
   else{q=1/cz;Q[o]=X+cx*q*F;Q[o+1]=Y-cy*q*F;Q[o+2]=q;vis=true}
   Q[o+3]=(v[o+3]+hit*255)*(1-f)+245*f;
   Q[o+4]=(v[o+4]+hit*171)*(1-f)+178*f;
   Q[o+5]=(v[o+5]+hit*87)*(1-f)+116*f;
   if(glossy){
    const h=o/8*3,N=m.normals,X=N[h],Y=N[h+1],Z=N[h+2];
    let nx=(A[0]*X+A[4]*Y+A[8]*Z)*normScale,ny=(A[1]*X+A[5]*Y+A[9]*Z)*normScale,nz=(A[2]*X+A[6]*Y+A[10]*Z)*normScale;
    const inv=1/sqrt(cx*cx+cy*cy+cz*cz+.000001),dot=(nx*cx+ny*cy+nz*cz)*inv;
    const rx=cx*inv-2*nx*dot,ry=cy*inv-2*ny*dot,rz=cz*inv-2*nz*dot;
    const level=ry*upY+rz*upZ,sky=clamp((level+.07)*1.45);
    const horizon=1/(1+99*(level-.18)*(level-.18)),flank=sky*max(0,1-abs(rx+.83)*6.4);
    const sun=max(0,rx*sunX+ry*sunY+rz*sunZ),s2=sun*sun,s4=s2*s2,s8=s4*s4;
    const high=1.95*s8*s8+.28*max(0,nx*sunX+ny*sunY+nz*sunZ),rim=1-abs(dot),edge=95*rim*rim*rim;
    const light=.24+.84*sky+.58*flank;
    Q[o+3]=max(0,(v[o+3]*(light+1.19*horizon+high)+hit*255+edge*.76)*(1-f)+245*f);
    Q[o+4]=max(0,(v[o+4]*(light+.86*horizon+.68*high+.09*sky)+hit*171+edge*.9)*(1-f)+178*f);
    Q[o+5]=max(0,(v[o+5]*(light+.52*horizon+.38*high+.25*sky)+hit*87+edge)*(1-f)+116*f)
   }
   if(lamp&&mode!==shade&&abs(cz-lamp[2])<4.62){
    const m=1-.047*((cx-lamp[0])**2+(cy-lamp[1])**2+(cz-lamp[2])**2);
    if(m>0){
     const k=m*m;
     Q[o+3]+=k*lamp[3]*(59+.72*Q[o+3]);
     Q[o+4]+=k*lamp[4]*(59+.72*Q[o+4]);
     Q[o+5]+=k*lamp[5]*(59+.72*Q[o+5])
    }
   }
   Q[o+6]=v[o+6]*q;Q[o+7]=v[o+7]*q
  }
  if(!vis)return;
  if(!clipped){for(let p=0;p<I.length;p+=3)fill(I[p]*8,I[p+1]*8,I[p+2]*8);return}
  for(let p=0;p<I.length;p+=3){
   let i=I[p]*8,j=I[p+1]*8,k=I[p+2]*8;
   const cnt=clip[i>>3]+clip[j>>3]+clip[k>>3];
   if(cnt===3)continue;if(!cnt){fill(i,j,k);continue}
   if(cnt===1){
    if(clip[j>>3]){let t=i;i=j;j=t}else if(clip[k>>3]){let t=i;i=k;k=t}
    intersect(n,i,j);intersect(n+8,i,k);fill(n,j,k);fill(n,k,n+8)
   }else{
    if(!clip[j>>3]){let t=i;i=j;j=t}else if(!clip[k>>3]){let t=i;i=k;k=t}
    intersect(n,j,i);intersect(n+8,k,i);fill(i,n,n+8)
   }
  }
 }
 return {soft:true,draw,resize(w,h){W=w;H=h;X=w/2-.5;Y=h/2-.5;img=ctx.createImageData(w,h);buf=new Uint32Array(img.data.buffer);dep=new Float32Array(w*h);out=depth=null},
 capture(){if(!out){out=new Uint32Array(W*H);depth=new Float32Array(W*H)}out.set(buf);depth.set(dep)},
 begin(c,reuse){
  lamp=c.lamp;F=H*.5*c.f;const v=c.view.elements;upY=v[5];upZ=v[6];
  sunX=v[0]*.31-v[8]*.88;sunY=v[1]*.31+v[5]*.36-v[9]*.88;sunZ=v[2]*.31+v[6]*.36-v[10]*.88;
  if(reuse){buf.set(out);dep.set(depth)}else{dep.fill(0);buf.fill(0)}
 },end(){ctx.putImageData(img,0,0)},
 occluded:(x,y,z)=>dep[floor(y*H)*W+floor(x*W)]>1/(z-.38)}
}
