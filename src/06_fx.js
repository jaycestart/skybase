// ===== 입자, 리본(궤적·예광탄), 후처리 =====
const PREMUL={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
const FX={n:0,max:2600,ord:[]},RB={n:0,max:7000};
const FK=['x','y','z','vx','vy','vz','s','ds','r','vr','life','age','cr','cg','cb','a','add','heat','drag','buo'];
function initFx(scene){const N=FX.max;for(const k of FK)FX[k]=new Float32Array(N);FX.D=new Float32Array(N);
  const g=new THREE.InstancedBufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  for(const[k,n]of[['A',4],['B',4],['C',3]]){FX[k]=new THREE.InstancedBufferAttribute(new Float32Array(N*n),n).setUsage(THREE.DynamicDrawUsage);g.setAttribute('i'+k,FX[k])}
  const S=256,d=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S*2-1,v=y/S*2-1,q=Math.hypot(u,v),n=fbm2(x/52+3,y/52+8,5,256,60),i=(y*S+x)*4;
    d[i]=255*sat((1-q*1.06+n*.55)*1.7)*sstep(1,.82,q);d[i+1]=255*sat(.5+n*.9);d[i+2]=255*sat(1-q);d[i+3]=255}
  FX.geo=g;const m=shMat(`attribute vec4 iA,iB;attribute vec3 iC;varying vec2 vU,vR;varying vec4 vB;varying vec3 vC,vWP;void main(){vU=position.xy;float c=cos(iB.x),s=sin(iB.x);vec2 p=mat2(c,s,-s,c)*position.xy;vR=p;vB=iB;vC=iC;vec4 q=viewMatrix*vec4(iA.xyz,1.);q.xy+=p*iA.w;vWP=iA.xyz;gl_Position=projectionMatrix*q;}`,
   `varying vec2 vU,vR;varying vec4 vB;varying vec3 vC,vWP;uniform sampler2D uPuff;${GL_COMMON}void main(){vec4 t=texture2D(uPuff,vU*.5+.5);float a=t.r*vB.y;if(a<.004)discard;vec3 L=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);vec3 N=normalize(vec3(vR+(t.g-.5)*.9,.75));float li=clamp(dot(N,L)*.6+.45,0.,1.);
    vec3 c=vC*(uSunCol*li*.85+uAmb)*(.7+.6*t.g);float h=vB.w;vec3 hot=mix(vec3(1.6,.28,.03),vec3(7.,3.6,1.3),clamp(h*1.5-.5+t.b*.5,0.,1.))*h*(.35+1.2*t.g);float ad=min(vB.z,1.);
    c=aerial(c,vWP,cameraPosition)*a*(1.-ad)+hot*a+vC*vB.z*a*(.4+t.b*1.5);gl_FragColor=vec4(c,a*(1.-ad)*(1.-.55*min(h,1.)));}`,
   {uPuff:{value:dataTex(d,S,S,{clamp:true})}},PREMUL);
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=10;scene.add(o);
  const Q=RB.max;RB.p=new Float32Array(Q*12);RB.c=new Float32Array(Q*16);const sd=new Float32Array(Q*4),rg=new THREE.BufferGeometry,ix=new Uint32Array(Q*6);for(let i=0;i<Q;i++){ix.set([i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2],i*6);sd.set([-1,1,-1,1],i*4)}
  rg.setAttribute('position',RB.pa=new THREE.BufferAttribute(RB.p,3).setUsage(THREE.DynamicDrawUsage));rg.setAttribute('col',RB.ca=new THREE.BufferAttribute(RB.c,4).setUsage(THREE.DynamicDrawUsage));rg.setAttribute('sd',new THREE.BufferAttribute(sd,1));rg.setIndex(new THREE.BufferAttribute(ix,1));RB.geo=rg;
  const rm=shMat('attribute vec4 col;attribute float sd;varying vec4 vC;varying float vS;varying vec3 vWP;void main(){vC=col;vS=sd;vWP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',`varying vec4 vC;varying float vS;varying vec3 vWP;${GL_COMMON}void main(){float e=1.-vS*vS;e*=e;float a=vC.a*e;vec3 c=a>.0001?aerial(vC.rgb,vWP,cameraPosition)*a:vC.rgb*e;gl_FragColor=vec4(c,a);}`,{},{...PREMUL,side:THREE.DoubleSide});
  const ro=new THREE.Mesh(rg,rm);ro.frustumCulled=false;ro.renderOrder=9;scene.add(ro)}
// 알파 0 이면 더하기(빛), 아니면 덮기(연기)
function ribbon(a,b,wa,wb,cr,cg,cb,aa,ab,cam){if(RB.n>=RB.max)return;const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,vx=cam.x-a.x,vy=cam.y-a.y,vz=cam.z-a.z;let nx=dy*vz-dz*vy,ny=dz*vx-dx*vz,nz=dx*vy-dy*vx;const l=1/(Math.hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l;
  const i=RB.n++;RB.p.set([a.x-nx*wa,a.y-ny*wa,a.z-nz*wa,a.x+nx*wa,a.y+ny*wa,a.z+nz*wa,b.x-nx*wb,b.y-ny*wb,b.z-nz*wb,b.x+nx*wb,b.y+ny*wb,b.z+nz*wb],i*12);RB.c.set([cr,cg,cb,aa,cr,cg,cb,aa,cr,cg,cb,ab,cr,cg,cb,ab],i*16)}
function puff(o){if(FX.n>=FX.max)return;const i=FX.n++,c=o.c||[.5,.5,.5];FX.x[i]=o.x;FX.y[i]=o.y;FX.z[i]=o.z;FX.vx[i]=o.vx||0;FX.vy[i]=o.vy||0;FX.vz[i]=o.vz||0;FX.s[i]=o.s||1;FX.ds[i]=o.ds||0;FX.r[i]=rnd(TAU);FX.vr[i]=rnd(-.4,.4);FX.life[i]=o.life||1;FX.age[i]=0;FX.cr[i]=c[0];FX.cg[i]=c[1];FX.cb[i]=c[2];FX.a[i]=o.a??.8;FX.add[i]=o.add||0;FX.heat[i]=o.heat||0;FX.drag[i]=o.drag??1;FX.buo[i]=o.buo||0}
// 날아가는 파편은 불붙은 연기 꼬리를 남긴다
FX.rg=[];FX.db=[];
function stepDebris(dt){for(const r of FX.rg)r.t+=dt;FX.rg=FX.rg.filter(r=>r.t<.75);for(const d of FX.db){d.t+=dt;d.v.y-=45*dt;d.v.multiplyScalar(1-dt*.35);d.p.addScaledVector(d.v,dt);if((d.e-=dt)<0){d.e=.045;const q=1-d.t/d.l;puff({x:d.p.x,y:d.p.y,z:d.p.z,s:1.5*d.s*(.5+q),ds:3.4*d.s,life:rnd(.7,1.3),a:.6*q+.1,heat:q>.35?1.3*q:0,c:[.12,.11,.10],drag:2})}}FX.db=FX.db.filter(d=>d.t<d.l&&d.p.y>0)}
function drawRings(cam){for(const r of FX.rg){const q=r.t/.75,R=(1-Math.pow(1-q,2.4))*58*r.s,a=(1-q)*(1-q)*.55;for(let i=0;i<48;i++){const u=i/48*TAU,v=(i+1.12)/48*TAU;_a.set(r.p.x+Math.cos(u)*R,r.p.y+(r.g?3:0),r.p.z+Math.sin(u)*R);_b.set(r.p.x+Math.cos(v)*R,_a.y,r.p.z+Math.sin(v)*R);const w=(.5+1.5*q)*r.s;ribbon(_a,_b,w,w,1.5*a,1.2*a,.9*a,0,0,cam)}}}
// 비: 카메라 둘레를 따라다니는 빗줄기
function drawRain(cam,vel){if(G.pk!=='storm'||cam.y>1300)return;const n=isTouch()?120:240,B=46;for(let i=0;i<n;i++){const h=(i*.61803)%1,g=(i*.75488)%1,f=(i*.56984)%1,m=(a,c)=>((a-c)%B+B)%B-B/2;_a.set(cam.x+m(h*B,cam.x),cam.y+m(f*B-G.t*62,cam.y),cam.z+m(g*B,cam.z));_b.set(-vel.x*.010,.95-vel.y*.010,-vel.z*.010).add(_a);ribbon(_a,_b,.011,.011,.62,.70,.78,.0,.30,cam)}}
function stepFx(dt){stepDebris(dt);for(let i=0;i<FX.n;i++){if((FX.age[i]+=dt)>=FX.life[i]){const j=--FX.n;if(i<j)for(const k of FK)FX[k][i]=FX[k][j];i--;continue}
  const d=Math.exp(-FX.drag[i]*dt);FX.vx[i]*=d;FX.vy[i]=FX.vy[i]*d+FX.buo[i]*dt;FX.vz[i]*=d;FX.x[i]+=FX.vx[i]*dt;FX.y[i]+=FX.vy[i]*dt;FX.z[i]+=FX.vz[i]*dt;FX.s[i]+=FX.ds[i]*dt;FX.ds[i]*=Math.exp(-1.2*dt);FX.r[i]+=FX.vr[i]*dt}}
function drawFx(cam){const o=FX.ord,D=FX.D,A=FX.A.array,B=FX.B.array,C=FX.C.array;o.length=FX.n;for(let i=0;i<FX.n;i++){o[i]=i;D[i]=(FX.x[i]-cam.x)**2+(FX.y[i]-cam.y)**2+(FX.z[i]-cam.z)**2}o.sort((a,b)=>D[b]-D[a]);
  for(let j=0;j<FX.n;j++){const i=o[j],t=FX.age[i]/FX.life[i],q=j*4,fd=Math.min(1,t*12)*Math.pow(1-t,.9)*sat(D[i]/(FX.s[i]*FX.s[i]*2.2)-.2);A[q]=FX.x[i];A[q+1]=FX.y[i];A[q+2]=FX.z[i];A[q+3]=FX.s[i];B[q]=FX.r[i];B[q+1]=FX.a[i]*fd;B[q+2]=FX.add[i];B[q+3]=FX.heat[i]*Math.pow(1-t,3.2);C[j*3]=FX.cr[i];C[j*3+1]=FX.cg[i];C[j*3+2]=FX.cb[i]}
  FX.geo.instanceCount=FX.n;FX.A.needsUpdate=FX.B.needsUpdate=FX.C.needsUpdate=true;RB.geo.setDrawRange(0,RB.n*6);
  for(const[a,n]of[[RB.pa,12],[RB.ca,16]]){a.clearUpdateRanges();a.addUpdateRange(0,RB.n*n);a.needsUpdate=true}}
function explode(p,s=1,ground=false){const v=G.camera?p.distanceTo(G.camera.position):999,far=v>4000?.45:1;
  puff({x:p.x,y:p.y,z:p.z,s:16*s,ds:60*s,life:.16,a:1,add:3.2,c:[2.2,1.6,1],drag:0});
  if(far===1&&s>.6){FX.rg.push({p:p.clone(),t:0,s,g:ground});if(FX.rg.length>10)FX.rg.shift();for(let i=0;i<Math.min(9,4*s+1);i++){const a=rnd(TAU),k=rnd(45,110)*Math.sqrt(s);FX.db.push({p:p.clone(),v:new V3(Math.cos(a)*k,rnd(ground?30:-20,95)*Math.sqrt(s),Math.sin(a)*k),t:0,l:rnd(1,2.2),s:rnd(.7,1.4)*Math.sqrt(s),e:0})}if(FX.db.length>70)FX.db.splice(0,FX.db.length-70);puff({x:p.x,y:p.y,z:p.z,s:34*s,ds:20*s,life:.42,a:.5,add:1.5,c:[2.2,.9,.28],drag:0})}
  for(let i=0;i<22*far;i++){const a=rnd(TAU),e=rnd(-.4,1),k=rnd(8,34)*s;puff({x:p.x+rnd(-3,3)*s,y:p.y+rnd(-2,4)*s,z:p.z+rnd(-3,3)*s,vx:Math.cos(a)*k,vy:e*k+(ground?14*s:0),vz:Math.sin(a)*k,s:rnd(3,6)*s,ds:rnd(9,16)*s,life:rnd(.9,2.6),a:.95,heat:rnd(.8,1.5),c:[.09,.08,.075],drag:1.9,buo:4})}
  for(let i=0;i<12*far;i++){const a=rnd(TAU),k=rnd(40,120)*s,e=rnd(ground?.1:-1,1);puff({x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*k,vy:e*k,vz:Math.sin(a)*k,s:rnd(.5,1.2)*s,life:rnd(.4,1.1),a:1,add:3,c:[2.4,1.1,.3],drag:1.1,buo:-30})}
  if(ground)for(let i=0;i<12*far;i++){const a=rnd(TAU),k=rnd(18,42)*s;puff({x:p.x,y:p.y+1,z:p.z,vx:Math.cos(a)*k,vy:rnd(2,9),vz:Math.sin(a)*k,s:4*s,ds:12*s,life:rnd(2,4),a:.55,c:[.34,.30,.24],drag:1.6})}
  snd.boom(v,s);if(v<900)G.shake=Math.max(G.shake,(1-v/900)*Math.min(1,s))}
function splash(p,s=1){for(let i=0;i<14;i++){const a=rnd(TAU),k=rnd(1,8)*s;puff({x:p.x,y:1,z:p.z,vx:Math.cos(a)*k,vy:rnd(14,38)*s,vz:Math.sin(a)*k,s:rnd(1.5,3)*s,ds:6*s,life:rnd(.9,1.9),a:.7,c:[.8,.86,.9],drag:.9,buo:-22})}}

const VS_Q='varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const FS_CLOUD=`precision highp sampler3D;varying vec2 vU;uniform sampler2D tDepth;uniform sampler3D uN3;uniform mat4 uIVP;uniform vec3 uCam;uniform float uSteps;${GL_COMMON}
const float C0=${CLOUD0}.,C1=${CLOUD1}.;
float dens(vec3 p,bool fine){float h=(p.y-C0)/(C1-C0);if(h<0.||h>1.)return 0.;float c=textureLod(uCovMap,p.xz/15000.+uTime*.0004,0.).r;float lo=smoothstep(1.-uCov-.02,1.-uCov+.30,c);if(lo<=0.)return 0.;
 float pr=smoothstep(0.,.07,h)*(1.-smoothstep(lo*.45,lo*.95+.05,h));float n=textureLod(uN3,p/vec3(2100.,1700.,2100.)+vec3(uTime*.001,0.,0.),0.).r;float d=pr*(.25+.75*lo)-(1.-n)*.62+.06;if(d<=0.)return 0.;
 if(fine){float m=textureLod(uN3,p/430.-vec3(0.,uTime*.006,0.),0.).r;d-=(1.-m)*.30*(1.-d*.8);}return clamp(d*5.5,0.,1.);}
void main(){float z=texture2D(tDepth,vU).r;vec4 w=uIVP*vec4(vU*2.-1.,z*2.-1.,1.);vec3 V=w.xyz/w.w-uCam;float D=length(V);vec3 d=V/D;if(z>=.99999)D=60000.;
 float dy=abs(d.y)<1e-4?1e-4:d.y;float a=(C0-uCam.y)/dy,b=(C1-uCam.y)/dy;float t0=max(min(a,b),0.),t1=min(min(max(a,b),D),34000.);
 if(t1<=t0){gl_FragColor=vec4(0.,0.,0.,1.);return;}t1=min(t1,t0+15000.);
 float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float N=uSteps,T=1.;vec3 L=vec3(0.);float tw=0.,sw=0.,len=t1-t0;
 float mu=max(dot(d,uSunDir),0.);float ph=.55+.9*pow(mu,6.)+pow(mu,40.);
 for(float i=0.;i<N;i++){float q0=i/N,q1=(i+1.)/N;float s0=t0+len*q0*q0,s1=t0+len*q1*q1;float ds=s1-s0;float t=s0+ds*ig;vec3 p=uCam+d*t;float den=dens(p,true);if(den>.001){
   float od=dens(p+uSunDir*45.,false)*60.+dens(p+uSunDir*130.,false)*120.+dens(p+uSunDir*330.,false)*260.;
   float be=max(exp(-od*.016),exp(-od*.0022)*.40);float pw=1.-.55*exp(-den*5.);float h=(p.y-C0)/(C1-C0);
   vec3 S=uSunCol*be*pw*ph*.86+(uAmb*1.12+uHor*.24+uSunCol*.035)*(.42+.75*h)*(.72+.5*(1.-den));float e=exp(-den*ds*.014);float k=T*(1.-e);L+=S*k;tw+=t*k;sw+=k;T*=e;if(T<.02){T=0.;break;}}}
 if(sw>0.){float tm=tw/sw;vec3 c=aerial(L/sw,uCam+d*tm,uCam);float fa=smoothstep(34000.,20000.,tm);L=c*sw*fa;T=1.-(1.-T)*fa;}
 gl_FragColor=vec4(L,T);}`;
const FS_COMP=`varying vec2 vU;uniform sampler2D tC,tCl,tDepth;uniform vec2 uLP,uNF;float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
void main(){vec3 c=texture2D(tC,vU).rgb;float d=lin(texture2D(tDepth,vU).r);vec4 s=vec4(0.);float w=0.;vec2 b=floor(vU/uLP-.5),f=vU/uLP-.5-b;for(int i=0;i<4;i++){vec2 o=vec2(i==1||i==3?1.:0.,i>1?1.:0.);vec2 q=(b+o+.5)*uLP;float e=lin(texture2D(tDepth,q).r);float r=abs(e-d)/min(e,d);vec2 g=mix(1.-f,f,o);float k=(g.x*g.y+.002)/(.01+r*r*4.);s+=texture2D(tCl,q)*k;w+=k;}s/=w;gl_FragColor=vec4(min(c*s.a+s.rgb,vec3(60.)),1.);}`;
const FS_CBLUR=`varying vec2 vU;uniform sampler2D tCl,tDepth;uniform vec2 uLP,uNF;float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
void main(){float d=lin(texture2D(tDepth,vU).r);vec4 s=vec4(0.);float w=0.;for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){vec2 q=vU+vec2(x,y)*uLP;float e=lin(texture2D(tDepth,q).r);float r=abs(e-d)/min(e,d);float k=((x==-1||x==2)?.6:1.)*((y==-1||y==2)?.6:1.)/(.01+r*r*4.);s+=texture2D(tCl,q)*k;w+=k;}gl_FragColor=s/w;}`;
const FS_BRIGHT=`varying vec2 vU;uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 c=texture2D(tC,vU+o*uPx).rgb;float l=max(c.r,max(c.g,c.b));c*=max(l-1.15,0.)/(l+.001);float k=1./(1.+l*.15);s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
const FS_DOWN=`varying vec2 vU;uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=texture2D(tC,vU).rgb*4.;s+=texture2D(tC,vU+uPx).rgb+texture2D(tC,vU-uPx).rgb+texture2D(tC,vU+vec2(uPx.x,-uPx.y)).rgb+texture2D(tC,vU+vec2(-uPx.x,uPx.y)).rgb;gl_FragColor=vec4(s/8.,1.);}`;
const FS_UP=`varying vec2 vU;uniform sampler2D tC,tB;uniform vec2 uPx;void main(){vec3 s=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float k=(x==0?2.:1.)*(y==0?2.:1.);s+=texture2D(tB,vU+vec2(x,y)*uPx).rgb*k;}gl_FragColor=vec4(texture2D(tC,vU).rgb+s/16.*.9,1.);}`;
const FS_FINAL=`varying vec2 vU;uniform sampler2D tC,tB;uniform float uFl,uExp,uHit,uBoost,uGray,uAsp;uniform vec3 uSun2;
vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 c=vU-.5;vec3 col;float r2=dot(c,c);
 if(uBoost>.01){col=vec3(0.);for(int i=0;i<6;i++){float k=1.-(float(i)+fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))))*.012*uBoost*smoothstep(.04,.30,r2);col+=texture2D(tC,.5+c*k).rgb;}col/=6.;}else col=texture2D(tC,vU).rgb;
 col+=texture2D(tB,vU).rgb*.085;
 if(uSun2.z>0.){vec3 sh=vec3(0.);vec2 st=(uSun2.xy-vU)/14.;vec2 q=vU;float w=1.;for(int i=0;i<14;i++){q+=st;sh+=min(texture2D(tB,q).rgb,vec3(3.))*w;w*=.93;}col+=sh*.0075*uSun2.z;
  vec2 as=vec2(uAsp,1.),ax=.5-uSun2.xy;vec3 gh=vec3(0.);float vis=min(1.,dot(texture2D(tB,uSun2.xy).rgb,vec3(.06)))*uSun2.z;
  for(int i=0;i<4;i++){float f=float(i);vec2 p=uSun2.xy+ax*(.6+f*.42);float d=length((vU-p)*as);float rr=.03+.035*mod(f*1.7,2.);gh+=(smoothstep(rr,rr*.82,d)*.5+smoothstep(.012,0.,abs(d-rr)))*vec3(.4+.09*f,.5,.9-.2*f)*.028;}col+=gh*vis;}
 col*=uExp;col=aces(col);col=pow(col,vec3(1./2.2));col=mix(col,col*col*(3.-2.*col),.22);float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,1.10-uGray);
 col*=1.-r2*.62;col=mix(col,vec3(.75,.04,.02),uHit*smoothstep(.10,.5,r2));col=mix(col,vec3(1.,.97,.90),uFl);col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(col,1.);}`;
const PP={q:1};
function initPost(){const qm=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS_Q,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false}),T=()=>({value:null}),v2=()=>({value:new THREE.Vector2});
  PP.cam=new THREE.Camera;PP.mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2));PP.mesh.frustumCulled=false;PP.sc=new THREE.Scene;PP.sc.add(PP.mesh);
  PP.cloud=qm(FS_CLOUD,Object.assign({},U,{tDepth:T(),uIVP:{value:new THREE.Matrix4},uCam:{value:new V3},uSteps:{value:36}}));
  PP.cblur=qm(FS_CBLUR,{tCl:T(),tDepth:T(),uLP:v2(),uNF:v2()});PP.comp=qm(FS_COMP,{tC:T(),tCl:T(),tDepth:T(),uLP:v2(),uNF:v2()});PP.bright=qm(FS_BRIGHT,{tC:T(),uPx:v2()});PP.down=qm(FS_DOWN,{tC:T(),uPx:v2()});PP.up=qm(FS_UP,{tC:T(),tB:T(),uPx:v2()});
  PP.fin=qm(FS_FINAL,{tC:T(),tB:T(),uExp:{value:1},uHit:{value:0},uFl:{value:0},uBoost:{value:0},uGray:{value:0},uAsp:{value:1},uSun2:{value:new V3}})}
function sizePost(w,h){w=Math.max(16,w|0);h=Math.max(16,h|0);for(const t of[PP.rt,PP.crt,PP.crb,PP.cmp,...(PP.dn||[]),...(PP.ups||[])])if(t){t.depthTexture?.dispose();t.dispose()}
  const R=(a,b,o={})=>new THREE.WebGLRenderTarget(Math.max(2,a|0),Math.max(2,b|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});
  PP.rt=R(w,h,{depthBuffer:true,samples:[0,2,4][PP.q],depthTexture:new THREE.DepthTexture(w,h,THREE.FloatType)});const cd=PP.q>0?3:4;PP.crt=R(w/cd,h/cd);PP.crb=R(w/cd,h/cd);PP.cmp=R(w,h);PP.dn=[];PP.ups=[];let a=w/2,b=h/2;for(let i=0;i<5;i++){PP.dn.push(R(a,b));PP.ups.push(R(a,b));a/=2;b/=2}PP.w=w;PP.h=h}
function blit(r,m,t){PP.mesh.material=m;r.setRenderTarget(t);r.render(PP.sc,PP.cam)}
const _ps=new V3;
function renderPost(r,scene,cam){r.setRenderTarget(PP.rt);r.render(scene,cam);const D=PP.rt.depthTexture,u=PP.cloud.uniforms;u.tDepth.value=D;u.uIVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).invert();u.uCam.value.copy(cam.position);u.uSteps.value=[24,36,52][PP.q];blit(r,PP.cloud,PP.crt);
  let c=PP.cblur.uniforms;c.tCl.value=PP.crt.texture;c.tDepth.value=D;c.uLP.value.set(1/PP.crt.width,1/PP.crt.height);c.uNF.value.set(cam.near,cam.far);blit(r,PP.cblur,PP.crb);c=PP.comp.uniforms;c.tC.value=PP.rt.texture;c.tCl.value=PP.crb.texture;c.tDepth.value=D;c.uLP.value.set(1/PP.crt.width,1/PP.crt.height);c.uNF.value.set(cam.near,cam.far);blit(r,PP.comp,PP.cmp);
  let src=PP.cmp;c=PP.bright.uniforms;c.tC.value=src.texture;c.uPx.value.set(1/src.width,1/src.height);blit(r,PP.bright,PP.dn[0]);c=PP.down.uniforms;
  for(let i=1;i<5;i++){src=PP.dn[i-1];c.tC.value=src.texture;c.uPx.value.set(1/src.width,1/src.height);blit(r,PP.down,PP.dn[i])}
  let up=PP.dn[4];c=PP.up.uniforms;for(let i=3;i>=0;i--){c.tC.value=PP.dn[i].texture;c.tB.value=up.texture;c.uPx.value.set(1/up.width,1/up.height);blit(r,PP.up,PP.ups[i]);up=PP.ups[i]}
  c=PP.fin.uniforms;c.tC.value=PP.cmp.texture;c.tB.value=up.texture;c.uAsp.value=cam.aspect;_ps.copy(U.uSunDir.value).multiplyScalar(1e4).add(cam.position).applyMatrix4(cam.matrixWorldInverse);const front=_ps.z<0;_ps.applyMatrix4(cam.projectionMatrix);c.uSun2.value.set(_ps.x*.5+.5,_ps.y*.5+.5,front?sat(1.6-Math.max(Math.abs(_ps.x),Math.abs(_ps.y))*1.1):0);blit(r,PP.fin,null)}
