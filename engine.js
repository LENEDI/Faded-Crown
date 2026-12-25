'use strict';
(()=>{
const V={
 add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),mul:(a,s)=>a.map(x=>x*s),dot:(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{let d=Math.hypot(...a)||1;return a.map(x=>x/d)}
};
const rgb=c=>{if(Array.isArray(c))return c;const x=parseInt(c.slice(1),16);return [(x>>16&255)/255,(x>>8&255)/255,(x&255)/255]};
const tint=(c,f)=>rgb(c).map(v=>Math.min(1,v*f));
function matmul(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
class Mesh {
 constructor(){this.data=[];this.transforms=[]}
 group(x,y,z,r=0,sx=1,sy=sx,sz=sx,fn){this.transforms.push({x,y,z,c:Math.cos(r),s:Math.sin(r),sx,sy,sz});fn();this.transforms.pop()}
 point(p){let [x,y,z]=p;for(let i=this.transforms.length-1;i>=0;i--){let t=this.transforms[i];let a=x*t.sx,b=z*t.sz;x=t.x+a*t.c+b*t.s;z=t.z-a*t.s+b*t.c;y=t.y+y*t.sy}return[x,y,z]}
 instance(geom,x=0,y=0,z=0,ry=0,sx=1,sy=sx,sz=sx,rx=0,rz=0){
  if(this.jobs && geom.data){
   // Store one rigid transform per model or animated joint. Reuse immutable GPU geometry.
   const cs=Math.cos(ry),sn=Math.sin(ry),cx=Math.cos(rx),xx=Math.sin(rx),cz=Math.cos(rz),zz=Math.sin(rz);
   let origin=this.point([x,y,z]),axes=[[sx,0,0],[0,sy,0],[0,0,sz]].map(([a,b,c])=>{
    let u=b*cx-c*xx,v=b*xx+c*cx,w=a*cz-u*zz;
    return V.sub(this.point([x+w*cs+v*sn,y+a*zz+u*cz,z-w*sn+v*cs]),origin);
   });
   let inv=axes.map((a,i)=>{let v=V.cross(axes[(i+1)%3],axes[(i+2)%3]);return V.mul(v,1/(V.dot(a,v)||1))});
   this.jobs.push({geom,model:new Float32Array([...axes[0],0,...axes[1],0,...axes[2],0,...origin,1]),normal:new Float32Array(inv.flat())});return
  }
  const t=geom.data||geom;if(!this.transforms.length&&x===0&&y===0&&z===0&&ry===0&&rx===0&&rz===0&&sx===1&&sy===1&&sz===1){this.data=this.data.concat(t);return}const dst=this.data,cy=Math.cos(ry),ss=Math.sin(ry),cx=Math.cos(rx),ux=Math.sin(rx),cz=Math.cos(rz),uz=Math.sin(rz),trs=this.transforms;
  for(let i=0;i<t.length;i+=9){
   let a=t[i]*sx,b=t[i+1]*sy,c=t[i+2]*sz,na=t[i+3]/sx,nb=t[i+4]/sy,nc=t[i+5]/sz;
   let bb=b*cx-c*ux,cc=b*ux+c*cx,bn=nb*cx-nc*ux,cn=nb*ux+nc*cx;b=bb;c=cc;nb=bn;nc=cn;
   let aa=a*cz-b*uz;bb=a*uz+b*cz;let an=na*cz-nb*uz;bn=na*uz+nb*cz;a=aa;b=bb;na=an;nb=bn;
   aa=a*cy+c*ss;cc=-a*ss+c*cy;an=na*cy+nc*ss;cn=-na*ss+nc*cy;a=aa+x;b+=y;c=cc+z;na=an;nc=cn;
   for(let j=trs.length-1;j>=0;j--){let q=trs[j],ax=a*q.sx,zz=c*q.sz,nx=na/q.sx,nz=nc/q.sz;a=q.x+ax*q.c+zz*q.s;c=q.z-ax*q.s+zz*q.c;b=q.y+b*q.sy;na=nx*q.c+nz*q.s;nc=-nx*q.s+nz*q.c;nb/=q.sy}
   let l=1/(Math.hypot(na,nb,nc)||1);dst.push(a,b,c,na*l,nb*l,nc*l,t[i+6],t[i+7],t[i+8])
  }
 }
 loft(x,z,profiles,col,n=12,angle=0){
  const P=(p,i)=>[x+Math.cos(i*2*Math.PI/n+angle)*p[1],p[0],z+Math.sin(i*2*Math.PI/n+angle)*(p[2]??p[1])];
  for(let j=0;j<profiles.length-1;j++)for(let k=0;k<n;k++)this.quad(P(profiles[j],k),P(profiles[j+1],k),P(profiles[j+1],k+1),P(profiles[j],k+1),Array.isArray(col)&&typeof col[0]==='string'?col[(j+k)%col.length]:col);
  let a=profiles[0],b=profiles.at(-1);for(let k=0;k<n;k++){this.tri([x,a[0],z],P(a,k),P(a,k+1),col[0]==='#' || typeof col[0]==='number'?col:col[0]);this.tri([x,b[0],z],P(b,k+1),P(b,k),col[0]==='#' || typeof col[0]==='number'?col:col[0])}
 }
 bevel(x,y,z,w,h,d,r,col){
  r=Math.min(w*.45,h*.45,d*.45,r);let contour=(W,D,R,Y)=>[[-W/2+R,Y,-D/2],[W/2-R,Y,-D/2],[W/2,Y,-D/2+R],[W/2,Y,D/2-R],[W/2-R,Y,D/2],[-W/2+R,Y,D/2],[-W/2,Y,D/2-R],[-W/2,Y,-D/2+R]].map(p=>[p[0]+x,p[1]+y,p[2]+z]);
  let a=[contour(w-r*1.6,d-r*1.6,r*.35,-h/2),contour(w,d,r,-h/2+r),contour(w,d,r,h/2-r),contour(w-r*1.6,d-r*1.6,r*.35,h/2)];
  for(let j=0;j<3;j++)for(let k=0;k<8;k++)this.quad(a[j][k],a[j+1][k],a[j+1][(k+1)%8],a[j][(k+1)%8],j===2?tint(col,1.08):j===0?tint(col,.85):col);
  for(let k=0;k<8;k++){this.tri([x,y-h/2,z],a[0][k],a[0][(k+1)%8],tint(col,.8));this.tri([x,y+h/2,z],a[3][(k+1)%8],a[3][k],tint(col,1.04))}
 }
 tri(a,b,c,col){a=this.point(a);b=this.point(b);c=this.point(c);const n=V.norm(V.cross(V.sub(b,a),V.sub(c,a))),cl=rgb(col);for(const p of[a,b,c])this.data.push(...p,...n,...cl)}
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
 box(x,y,z,w,h,d,c){let l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z-d/2,f=z+d/2,a=[l,b,n],bb=[r,b,n],cc=[r,b,f],dd=[l,b,f],e=[l,t,n],ff=[r,t,n],g=[r,t,f],hh=[l,t,f];this.quad(e,hh,g,ff,c);this.quad(a,bb,cc,dd,tint(c,.86));this.quad(dd,cc,g,hh,c);this.quad(bb,a,e,ff,c);this.quad(a,dd,hh,e,c);this.quad(cc,bb,ff,g,c)}
 cyl(x,y,z,r1,r2,h,c,n=12){let b=y-h/2,t=y+h/2;for(let i=0;i<n;i++){let a=i*2*Math.PI/n,bb=(i+1)*2*Math.PI/n;let p=[x+Math.cos(a)*r1,b,z+Math.sin(a)*r1],q=[x+Math.cos(bb)*r1,b,z+Math.sin(bb)*r1],u=[x+Math.cos(a)*r2,t,z+Math.sin(a)*r2],v=[x+Math.cos(bb)*r2,t,z+Math.sin(bb)*r2];this.quad(p,u,v,q,c);if(r2>0)this.tri([x,t,z],v,u,c);if(r1>0)this.tri([x,b,z],p,q,tint(c,.8))}}
 normal(p){let [a,b,c]=p;for(let j=this.transforms.length-1;j>=0;j--){let q=this.transforms[j],x=a/q.sx,z=c/q.sz;a=x*q.c+z*q.s;c=-x*q.s+z*q.c;b/=q.sy}let l=1/(Math.hypot(a,b,c)||1);return[a*l,b*l,c*l]}
 smoothTri(a,b,c,color){let cl=rgb(color);for(let q of[a,b,c])this.data.push(...this.point(q.p),...this.normal(q.n),...cl)}
 sphere(x,y,z,rx,ry,rz,c,n=12,m=8){const p=(i,j)=>{let a=i*2*Math.PI/n,b=j*Math.PI/m,xx=Math.sin(b)*Math.cos(a),yy=Math.cos(b),zz=Math.sin(b)*Math.sin(a);return{p:[x+rx*xx,y+ry*yy,z+rz*zz],n:[xx/rx,yy/ry,zz/rz]}};for(let i=0;i<n;i++)for(let j=0;j<m;j++){let a=p(i,j),b=p(i+1,j),d=p(i,j+1),e=p(i+1,j+1);if(j===0)this.smoothTri(a,e,d,c);else if(j===m-1)this.smoothTri(a,b,d,c);else{this.smoothTri(a,b,e,c);this.smoothTri(a,e,d,c)}}}
 roof(x,y,z,w,h,d,c){let a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],e=[x-w/2,y,z+d/2],f=[x+w/2,y,z+d/2],u=[x,y+h,z-d/2],v=[x,y+h,z+d/2];this.quad(a,u,v,e,c);this.quad(b,f,v,u,tint(c,.91));this.tri(a,b,u,'#c0ac88');this.tri(e,v,f,'#c0ac88');for(let k=1;k<4;k++){let s=k/4;this.box(x,y+h*s+.025,z,w*(1-s),.04,d+.04,tint(c,.8))}this.box(x,y+h,z,.09,.08,d+.18,tint(c,1.17))}
 ring(x,y,z,r,w,c,n=32){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,p=(s,h)=>[x+Math.cos(s)*h,y,z+Math.sin(s)*h];this.quad(p(a,r),p(b,r),p(b,r-w),p(a,r-w),c)}}
 beam(a,b,r,c){let d=V.sub(b,a),len=Math.hypot(...d);if(len<.001)return;let n=V.norm(d),u=V.norm(V.cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),v=V.cross(n,u);for(let i=0;i<6;i++){let th=i*Math.PI/3,ph=(i+1)*Math.PI/3;let q=t=>V.add(V.mul(u,r*Math.cos(t)),V.mul(v,r*Math.sin(t)));this.quad(V.add(a,q(th)),V.add(b,q(th)),V.add(b,q(ph)),V.add(a,q(ph)),c)}}
}
class Engine{
 constructor(canvas){this.canvas=canvas;this.gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});if(!this.gl)throw Error('WebGL unavailable');let g=this.gl;
 let vs=`attribute vec3 aPos;attribute vec3 aNormal;attribute vec3 aColor;uniform mat4 uVP;uniform mat4 lightVP;varying vec3 vLocal;varying vec3 vColor;varying vec3 vPos;varying vec3 vNormal;varying vec4 vShadow;uniform mat4 model;uniform mat3 normalMatrix;uniform bool instanced;
 void main(){vec4 p=vec4(aPos,1.0);vLocal=aPos;vColor=aColor;vNormal=aNormal;
 if(instanced){p=model*p;vNormal=normalMatrix*aNormal;}vPos=p.xyz;vShadow=lightVP*p;gl_Position=uVP*p;}`;
 let fs=`precision highp float;
 varying vec3 vLocal;varying vec3 vColor;varying vec3 vPos;varying vec3 vNormal;varying vec4 vShadow;
 uniform vec3 eye;uniform vec3 sun;uniform float daylight;uniform float time;uniform float rain;uniform float shadowOn;uniform float shadowTexel;uniform float textureOn;uniform sampler2D shadowMap;uniform sampler2D matter;uniform sampler2D ao;uniform float mapsReady;uniform float gallery;
 vec3 surface(vec2 uv,vec2 tile){vec2 q=abs(fract(uv*.5)*2.-1.);return texture2D(matter,tile*.5+.015+.47*q).rgb;}
 
 float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*4375.8543);}
 float field(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(hash(vec3(i,0.)),hash(vec3(i+vec2(1,0),0.)),f.x),mix(hash(vec3(i+vec2(0,1),0.)),hash(vec3(i+1.,0.)),f.x),f.y);}
 float shade(){if(shadowOn<.5)return 1.0;vec3 q=vShadow.xyz/vShadow.w*.5+.5;if(q.x<.004||q.x>.996||q.y<.004||q.y>.996||q.z>1.0)return 1.0;float r=0.0;
 for(int i=-1;i<=1;i++){for(int j=-1;j<=1;j++){vec2 depth=texture2D(shadowMap,q.xy+vec2(float(i),float(j))*shadowTexel).rg;float d=depth.r+depth.g/255.0;r+=q.z-.003>d?0.38:1.0;}}return r/9.0;}
 void main(){
 vec3 n=normalize(vNormal);vec3 v=normalize(eye-vPos);if(dot(n,v)<0.)n=-n;
 float d=shade();float l=max(dot(n,sun),0.);float fres=pow(1.-max(0.,dot(v,n)),3.);
 vec3 base=vColor,an=abs(n);
 float isWater=step(vPos.y,-.205)*step(vColor.r+.12,vColor.b)*step(vColor.r+.07,vColor.g);
 float outdoor=1.-gallery;
 bool leaf=vColor.g>vColor.r*1.105&&vColor.g>vColor.b*1.09;
 bool grass=leaf&&vPos.y<.11&&an.y>.84;
 bool gold=vColor.r>.56&&vColor.g>.33&&vColor.r>vColor.g*1.16&&vColor.g>vColor.b*1.48;
 bool steel=vColor.g>vColor.r*1.03&&vColor.b>vColor.g*1.03&&vColor.g>.17&&vColor.b<.86;
 bool timber=vColor.r>vColor.g*1.29&&vColor.r<.62&&vColor.b<vColor.g*.89;
 vec2 flatUV=an.y>.64?vLocal.xz:(an.x>an.z?vec2(vLocal.z,vLocal.y):vLocal.xy);
 float macro=field(vPos.xz*.40);
 float contact=texture2D(ao,clamp((vPos.xz+2.)/24.,.001,.999)).r;
 float footing=outdoor*(1.-smoothstep(.01,.52,vPos.y));float occ=mix(1.,contact,footing);
 if(textureOn>.5&&mapsReady>.5){
  if(grass){
   vec3 clump=surface(vPos.xz/4.72,vec2(0));
   vec3 second=surface(vec2(vPos.x*.8+vPos.z*.6,.8*vPos.z-.6*vPos.x)/2.76,vec2(0));
   vec3 meadow=mix(clump,second,.40);
   vec3 fieldColor=meadow*vec3(1.05,1.41,1.28)+vec3(.01,.07,.042);
   base=mix(vColor*.84,fieldColor,.78)*mix(.78,1.14,macro);
   base=mix(vec3(.51,.424,.279)*(.71+meadow.g),base,smoothstep(.40,.90,contact));
  }else if(leaf){
   vec3 foliage=surface(flatUV*1.08,vec2(1,1));
   base=base*vec3(.80,.88,.76)*(.47+foliage.g*1.86)+vec3(.014,.023,.027);
  }else if(timber){
   vec3 timberTex=surface(flatUV*.66,vec2(0,1));base=base*(.44+1.62*timberTex.g);
  }else{
   vec3 rock=surface(flatUV*1.42,vec2(1,0));
   float mask=mix(.56,1.20,smoothstep(.07,.81,rock.g));
   base=base*mix(1.,mask,gold||steel?.43:.89);
  }
 }else if(grass){base*=vec3(.75,.90,.77)*(.75+.33*macro);}
 float ambient=.40+.19*n.y+.084*max(dot(n,vec3(.7,.16,-.46)),0.);
 vec3 sky=vec3(.71,.84,1.04);vec3 radiance=vec3(1.03,.91,.71)*l*d;
 vec3 light=sky*ambient+radiance*.87+vec3(.15,.105,.065)*max(.0,-n.y);
 float back=max(dot(n,normalize(vec3(.75,.47,-.58))),0.);
 light+=vec3(.33,.52,.68)*back*(.1+gallery*.36);
 if(leaf&&!grass)light+=vec3(.21,.19,.06)*max(dot(-sun,n),0.);
 vec3 col=base*light;
 if((steel||gold)&&isWater<.5&&!leaf){
   vec3 reflected=reflect(-v,n);
   float strip=smoothstep(-.15,.16,reflected.y);
   vec3 room=mix(vec3(.16,.13,.104),vec3(.51,.72,.94),strip);
   float shine=pow(max(dot(normalize(v+sun),n),0.),44.)*d;
   float edge=pow(max(dot(n,normalize(v+vec3(.88,.33,-.34))),0.),30.);
   col=base*(light*.74+room*.46)+mix(vec3(.75,.89,.99),vec3(1.,.79,.43),gold?1.:0.)*(shine*.62+.22*edge+fres*.23);
 }else col+=base*fres*.14;
 col*=occ;
 if(isWater>.5){
  vec2 uv=vPos.xz;float wave=field(vec2(uv.x*3.,uv.y*5.-time*1.7)+.65*field(uv*2.+time*.74));
  float flow=field(uv*vec2(1.9,7.7)-vec2(.3,time*1.96));
  float foam=smoothstep(.67,.86,wave*.56+flow*.6);
  col=mix(vec3(.036,.238,.268),vec3(.22,.61,.62),wave*.63+fres*.49+macro*.26)+vec3(.35,.42,.41)*foam;
 }
 col*=1.-rain*.13;
 col=mix(col*vec3(.31,.48,.73)+vec3(.016,.025,.052),col,daylight);
 if(vColor.b>.68&&vColor.g>.74&&vColor.r<.52&&vPos.y>.2)col+=vec3(.01,.27,.26)*(.86+.14*sin(2.*time));
 if(vColor.r>.9&&vColor.g>.57&&vColor.b<.43)col+=vec3(.63,.31,.064)*(1.17-daylight*.83);
 float fogAmount=smoothstep(24.,69.,distance(vPos,eye))*outdoor;
 vec3 fog=mix(vec3(.09,.18,.26),vec3(.64,.754,.82),daylight);
 col=mix(col,fog,fogAmount*.87);
 col=col*(1.02+.11*(1.-min(1.,length(col))));
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
 const shader=(t,s)=>{let x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
 this.program=g.createProgram();g.attachShader(this.program,shader(g.VERTEX_SHADER,vs));g.attachShader(this.program,shader(g.FRAGMENT_SHADER,fs));g.linkProgram(this.program);if(!g.getProgramParameter(this.program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(this.program));g.useProgram(this.program);
 this.gpu=new Map();this.frame=0;this.modelUniform=g.getUniformLocation(this.program,'model');this.normalUniform=g.getUniformLocation(this.program,'normalMatrix');this.useModel=g.getUniformLocation(this.program,'instanced');this.attrs=['aPos','aNormal','aColor'].map(x=>g.getAttribLocation(this.program,x));this.uvp=g.getUniformLocation(this.program,'uVP');this.ueye=g.getUniformLocation(this.program,'eye');this.uniforms={};for(let k of ['lightVP','sun','daylight','time','rain','shadowOn','shadowTexel','textureOn','shadowMap','matter','ao','mapsReady','gallery'])this.uniforms[k]=g.getUniformLocation(this.program,k);this.sun=V.norm([-.58,.94,.68]);this.lightVP=this.lightMatrix();this.quality='high';this.shadowReady=false;this.staticDirty=true;this.t=0;this.daylight=1;this.rain=0;
 try{this.shadowProgram=g.createProgram();g.attachShader(this.shadowProgram,shader(g.VERTEX_SHADER,'attribute vec3 aPos;uniform mat4 lightVP;uniform mat4 model;uniform bool instanced;void main(){vec4 p=vec4(aPos,1.);if(instanced)p=model*p;gl_Position=lightVP*p;}'));g.attachShader(this.shadowProgram,shader(g.FRAGMENT_SHADER,'precision highp float;void main(){float z=gl_FragCoord.z*255.0;gl_FragColor=vec4(floor(z)/255.0,fract(z),0.0,1.0);}'));g.linkProgram(this.shadowProgram);if(!g.getProgramParameter(this.shadowProgram,g.LINK_STATUS))throw Error('shadow link');this.sm=g.getUniformLocation(this.shadowProgram,'model');this.si=g.getUniformLocation(this.shadowProgram,'instanced');this.shadowPos=g.getAttribLocation(this.shadowProgram,'aPos');this.shadowMatrix=g.getUniformLocation(this.shadowProgram,'lightVP');this.shadowSize=1536;this.shadowFbo=g.createFramebuffer();this.shadowTexture=g.createTexture();this.shadowDepth=g.createRenderbuffer();g.bindTexture(g.TEXTURE_2D,this.shadowTexture);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,this.shadowSize,this.shadowSize,0,g.RGBA,g.UNSIGNED_BYTE,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.bindFramebuffer(g.FRAMEBUFFER,this.shadowFbo);g.bindRenderbuffer(g.RENDERBUFFER,this.shadowDepth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,this.shadowSize,this.shadowSize);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.shadowTexture,0);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,this.shadowDepth);this.shadowReady=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE&&!!g.FRAMEBUFFER_COMPLETE;g.bindFramebuffer(g.FRAMEBUFFER,null)}catch(e){this.shadowReady=false;g.bindFramebuffer(g.FRAMEBUFFER,null)}this.atlas=this.makeTexture(1);
 this.ground=this.makeTexture(2);
 if(window.CrownAtlas&&typeof Image!=='undefined'){
  let image=new Image();image.onload=()=>{
   let c=document.createElement('canvas');c.width=c.height=1024;c.getContext('2d').drawImage(image,0,0,1024,1024);
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.atlas);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);
   g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
   g.activeTexture(g.TEXTURE0);this.ready=true;
  };image.src=window.CrownAtlas
 }
 this.static=g.createBuffer();this.dynamic=g.createBuffer();this.wire=g.createBuffer();this.count=0;this.camera={x:10,z:10,y:0,angle:.66,pitch:.97,distance:31,ortho:false};g.enable(g.DEPTH_TEST);g.clearColor(.55,.68,.70,1);
 }
 makeTexture(id){
  const g=this.gl,t=g.createTexture();g.activeTexture(g.TEXTURE0+id);g.bindTexture(g.TEXTURE_2D,t);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  for(let wrap of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,wrap,g.CLAMP_TO_EDGE);
  for(let f of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,f,g.LINEAR);
  g.activeTexture(g.TEXTURE0);return t
 }
 footprints(lots){
  let gl=this.gl,r=192,pixels=new Uint8Array(r*r);pixels.fill(255);
  for(let b of lots){
   let size=KD.buildings[b.type].foot,h=size*4,cx=(2+b.x)*8+h,cz=(2+b.z)*8+h;
   for(let j=cz-h-8;j<=cz+h+8;j++)for(let i=cx-h-8;i<=cx+h+8;i++){
    let x=Math.max(0,Math.abs(i-cx)-h*.73),z=Math.max(0,Math.abs(j-cz)-h*.73);
    let a=Math.exp(-.066*(x*x+z*z))*(b.dead?.29:.57);
    pixels[j*r+i]=Math.min(pixels[j*r+i],255*(1-a))
   }
  }
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.ground);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,r,r,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,pixels);gl.activeTexture(gl.TEXTURE0)
 }
 lightMatrix(){let e=V.add([10,0,10],V.mul(this.sun,33)),f=V.norm(V.sub([10,0,10],e)),r=V.norm(V.cross(f,[0,1,0])),u=V.cross(r,f),view=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-V.dot(r,e),-V.dot(u,e),V.dot(f,e),1]);return matmul(new Float32Array([1/20,0,0,0,0,1/20,0,0,0,0,-2/85,0,0,0,-1,1]),view)}
 resize(){let c=this.canvas,r=Math.min(devicePixelRatio||1,({low:.8,medium:1,high:1.5,ultra:2})[this.quality]||1.5),w=Math.max(1,Math.round(c.clientWidth*r)),h=Math.max(1,Math.round(c.clientHeight*r));if(c.width!==w||c.height!==h){c.width=w;c.height=h}this.gl.viewport(0,0,w,h);this.width=c.clientWidth;this.height=c.clientHeight}
 calc(){let c=this.camera,asp=this.width/Math.max(1,this.height);let eye=[c.x+Math.sin(c.angle)*Math.cos(c.pitch)*c.distance,c.y+Math.sin(c.pitch)*c.distance,c.z+Math.cos(c.angle)*Math.cos(c.pitch)*c.distance];let f=V.norm(V.sub([c.x,c.y,c.z],eye)),r=V.norm(V.cross(f,[0,1,0])),u=V.cross(r,f);this.eye=eye;this.f=f;this.r=r;this.u=u;let view=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-V.dot(r,eye),-V.dot(u,eye),V.dot(f,eye),1]);
 const near=.1,far=150,tan=Math.tan(.64/2);this.tan=tan;this.asp=asp;let p;
 if(c.ortho){let h=c.distance*tan,w=h*asp;this.orthoH=h;this.orthoW=w;p=new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1])}else p=new Float32Array([1/(tan*asp),0,0,0,0,1/tan,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*near*far/(far-near),0]);this.vp=matmul(p,view);
 }
 project(x,y,z){let d=V.sub([x,y,z],this.eye),zz=V.dot(d,this.f);if(zz<=.1)return null;let a=this.camera.ortho?this.orthoW:zz*this.tan*this.asp,b=this.camera.ortho?this.orthoH:zz*this.tan;return{x:(.5+V.dot(d,this.r)/(2*a))*this.width,y:(.5-V.dot(d,this.u)/(2*b))*this.height,depth:zz}}
 pick(px,py,y=0){let x=(px/this.width*2-1),n=1-py/this.height*2;let o=this.eye,d=this.f;if(this.camera.ortho){o=V.add(o,V.add(V.mul(this.r,x*this.orthoW),V.mul(this.u,n*this.orthoH)))}else d=V.add(d,V.add(V.mul(this.r,x*this.tan*this.asp),V.mul(this.u,n*this.tan)));let t=(y-o[1])/d[1];if(t<0||!Number.isFinite(t))return null;let q=V.add(o,V.mul(d,t));return{x:q[0],z:q[2]}}
 setStatic(mesh){let g=this.gl;g.bindBuffer(g.ARRAY_BUFFER,this.static);g.bufferData(g.ARRAY_BUFFER,new Float32Array(mesh.data),g.STATIC_DRAW);this.count=mesh.data.length/9;this.staticJobs=mesh.jobs||[];this.wireCount=0;this.staticDirty=true}
 drawBuffer(buf,count,mode){if(!count)return;let g=this.gl;g.bindBuffer(g.ARRAY_BUFFER,buf);for(let i=0;i<3;i++){g.enableVertexAttribArray(this.attrs[i]);g.vertexAttribPointer(this.attrs[i],3,g.FLOAT,false,36,i*12)}g.drawArrays(mode||g.TRIANGLES,0,count)}
 shadowDraw(buf,count){if(!count)return;let g=this.gl;g.bindBuffer(g.ARRAY_BUFFER,buf);g.enableVertexAttribArray(this.shadowPos);g.vertexAttribPointer(this.shadowPos,3,g.FLOAT,false,36,0);g.drawArrays(g.TRIANGLES,0,count)}
 drawJobs(jobs,depth=false){
  if(!jobs?.length)return;
  let gl=this.gl,flag=depth?this.si:this.useModel;
  gl.uniform1i(flag,1);
  for(let {geom,model,normal} of jobs){
   let entry=this.gpu.get(geom);
   if(!entry){let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geom.data),gl.STATIC_DRAW);entry={buf,count:geom.data.length/9};this.gpu.set(geom,entry)}
   entry.frame=this.frame;gl.uniformMatrix4fv(depth?this.sm:this.modelUniform,false,model);
   if(depth)this.shadowDraw(entry.buf,entry.count);
   else {gl.uniformMatrix3fv(this.normalUniform,false,normal);this.drawBuffer(entry.buf,entry.count)}
  }
  gl.uniform1i(flag,0)
 }
 render(mesh,wire=false){
 this.frame++;if(this.frame%12===0)for(let [geom,entry]of this.gpu)if(this.frame-entry.frame>36){this.gl.deleteBuffer(entry.buf);this.gpu.delete(geom)}this.resize();this.calc();let g=this.gl,dy=mesh.data.length/9,sh=this.shadowReady&&this.quality!=='low';
 if(dy){g.bindBuffer(g.ARRAY_BUFFER,this.dynamic);g.bufferData(g.ARRAY_BUFFER,new Float32Array(mesh.data),g.DYNAMIC_DRAW)}
 if(sh&&(this.staticDirty||(this.preview||this.quality==='ultra')&&Math.floor(this.t*12)!==this.lastShadow)){g.bindFramebuffer(g.FRAMEBUFFER,this.shadowFbo);g.viewport(0,0,this.shadowSize,this.shadowSize);g.clearColor(1,1,1,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.useProgram(this.shadowProgram);for(let a of this.attrs)if(a!==this.shadowPos)g.disableVertexAttribArray(a);g.uniformMatrix4fv(this.shadowMatrix,false,this.lightVP);this.shadowDraw(this.static,this.count);this.drawJobs(this.staticJobs,true);if(this.quality==='ultra'||this.preview){this.shadowDraw(this.dynamic,dy);this.drawJobs(mesh.jobs,true)}g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.canvas.width,this.canvas.height);this.staticDirty=false;this.lastShadow=Math.floor(this.t*12)}
 let night=1-this.daylight;if(this.relic)g.clearColor(0,0,0,0);else g.clearColor(.50-.34*night,.66-.41*night,.74-.37*night,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.useProgram(this.program);g.uniformMatrix4fv(this.uvp,false,this.vp);g.uniform3fv(this.ueye,this.eye);g.uniformMatrix4fv(this.uniforms.lightVP,false,this.lightVP);g.uniform3fv(this.uniforms.sun,this.sun);g.uniform1f(this.uniforms.daylight,this.daylight);g.uniform1f(this.uniforms.time,this.t%1000);g.uniform1f(this.uniforms.rain,this.rain);g.uniform1f(this.uniforms.shadowOn,sh?1:0);g.uniform1f(this.uniforms.shadowTexel,1/(this.shadowSize||1024));g.uniform1f(this.uniforms.textureOn,this.quality==='low'?0:1);
 g.uniform1i(this.uniforms.matter,1);g.uniform1i(this.uniforms.ao,2);
 g.uniform1f(this.uniforms.mapsReady,this.ready?1:0);g.uniform1f(this.uniforms.gallery,this.preview||this.relic?1:0);
 if(this.shadowTexture){g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.shadowTexture);g.uniform1i(this.uniforms.shadowMap,0)}
 this.drawBuffer(this.static,this.count);this.drawJobs(this.staticJobs);this.drawJobs(mesh.jobs);if(dy){this.drawBuffer(this.dynamic,dy);if(wire){const ar=[];for(let i=0;i<mesh.data.length;i+=27){for(let j of[0,9,9,18,18,0]){ar.push(...mesh.data.slice(i+j,i+j+6),.13,.94,.82)}}g.bindBuffer(g.ARRAY_BUFFER,this.wire);g.bufferData(g.ARRAY_BUFFER,new Float32Array(ar),g.DYNAMIC_DRAW);this.drawBuffer(this.wire,ar.length/9,g.LINES)}}}

}
window.K3={Mesh,Engine,V,rgb,tint};
})();
