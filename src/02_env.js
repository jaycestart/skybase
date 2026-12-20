// ===== 시간대, 공용 유니폼, 공용 GLSL, 잡음 텍스처 =====
const C3=(r,g,b)=>new THREE.Color().setRGB(r,g,b,THREE.LinearSRGBColorSpace);
const PRESETS={
  day:{n:'맑은 낮',sun:[.55,.62,.42],sunCol:[2.9,2.65,2.25],zen:[.045,.16,.42],hor:[.33,.58,.82],mie:[.75,.68,.55],amb:[.30,.42,.60],deep:[.004,.035,.085],haze:.000062,cov:.46,exp:.82},
  dusk:{n:'노을',sun:[-.72,.20,-.62],sunCol:[3.2,1.65,.72],zen:[.06,.10,.26],hor:[.80,.44,.26],mie:[1.5,.62,.2],amb:[.30,.27,.36],deep:[.008,.022,.05],haze:.00007,cov:.50,exp:.9},
  dawn:{n:'새벽',sun:[.80,.26,-.45],sunCol:[2.5,1.85,1.45],zen:[.05,.12,.30],hor:[.58,.50,.56],mie:[1.1,.62,.42],amb:[.28,.31,.44],deep:[.006,.028,.062],haze:.000085,cov:.40,exp:.95},
  storm:{n:'흐린 하늘',sun:[-.4,.6,.5],sunCol:[1.5,1.5,1.5],zen:[.12,.18,.27],hor:[.40,.48,.55],mie:[.25,.25,.25],amb:[.34,.40,.47],deep:[.006,.026,.042],haze:.00011,cov:.62,exp:1.0},
  night:{n:'달밤',sun:[.46,.52,-.60],sunCol:[.50,.62,.92],zen:[.006,.014,.044],hor:[.035,.068,.135],mie:[.10,.13,.20],amb:[.062,.088,.155],deep:[.001,.006,.018],haze:.00005,cov:.36,exp:1.75}};
const WH=9000,HN=1024,HC=2*WH/HN; // 월드 반폭, 높이맵 크기
const U={uSunDir:{value:new V3},uSunCol:{value:new THREE.Color},uZen:{value:new THREE.Color},uHor:{value:new THREE.Color},uMie:{value:new THREE.Color},uAmb:{value:new THREE.Color},uDeep:{value:new THREE.Color},
  uHaze:{value:0},uTime:{value:0},uCov:{value:.5},uNoise:{value:null},uWave:{value:null},uCovMap:{value:null},uN3:{value:null},uHeight:{value:null},uTerN:{value:null},
  uBS0:{value:null},uBS1:{value:null},uBSM0:{value:new THREE.Matrix4},uBSM1:{value:new THREE.Matrix4},uDec0:{value:null},uDec1:{value:null}};
const CLOUD0=1250,CLOUD1=2350;
const GL_COMMON=`
uniform vec3 uSunDir,uSunCol,uZen,uHor,uMie,uAmb,uDeep;uniform float uHaze,uTime,uCov;uniform sampler2D uCovMap;
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(uZen,uHor,exp(-h*5.2)*.86+.14*exp(-h*22.));
 float m=max(dot(d,uSunDir),0.);return c+uMie*(pow(m,5.)*.20+pow(m,48.)*.34);}
vec3 aerial(vec3 col,vec3 wp,vec3 cam){vec3 v=wp-cam;float d=length(v);vec3 dir=v/max(d,.001);float dy=v.y/1700.;
 float f=abs(dy)<.001?1.:(1.-exp(-dy))/dy;float od=uHaze*d*exp(-max(cam.y,0.)/1700.)*f;
 vec3 tr=exp(-od*vec3(.72,1.,1.38));return col*tr+skyBase(normalize(vec3(dir.x,max(dir.y,0.)+.015,dir.z)))*(1.-tr);}
float cloudShade(vec3 p){vec2 q=p.xz+uSunDir.xz*(1500.-p.y)/max(uSunDir.y,.2);float c=texture2D(uCovMap,q/15000.+uTime*.0004).r;return 1.-.62*smoothstep(1.-uCov+.06,1.-uCov+.34,c);}
`;
const GL_BSHADOW=`
uniform sampler2D uBS0,uBS1;uniform mat4 uBSM0,uBSM1;
float bsOne(sampler2D t,mat4 m,vec3 p){vec3 q=(m*vec4(p,1.)).xyz*.5+.5;if(q.x<.01||q.y<.01||q.x>.99||q.y>.99||q.z>1.)return 1.;
 float s=0.;vec2 px=vec2(1./2048.);for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(1.,.4):i==2?vec2(-.4,1.):i==3?vec2(-1.,-.4):vec2(.4,-1.);s+=step(q.z-.0012,texture2D(t,q.xy+o*px).r);}return s*.2;}
float baseShadow(vec3 p){return p.z>0.?bsOne(uBS0,uBSM0,p):bsOne(uBS1,uBSM1,p);}
`;
// three 기본 재질의 안개를 우리 대기 산란으로 바꾼다
THREE.ShaderChunk.fog_pars_vertex='varying vec3 vWP;';
THREE.ShaderChunk.fog_vertex=`vec4 _wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
_wp=instanceMatrix*_wp;
#endif
vWP=(modelMatrix*_wp).xyz;`;
THREE.ShaderChunk.fog_pars_fragment='varying vec3 vWP;'+GL_COMMON;
THREE.ShaderChunk.fog_fragment='gl_FragColor.rgb=aerial(gl_FragColor.rgb,vWP,cameraPosition);';
function stdMat(p,building){const m=new THREE.MeshStandardMaterial(p);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    if(building){s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uNoise;'+GL_BSHADOW)
      .replace('#include <color_fragment>',`#include <color_fragment>
       {vec3 g=texture2D(uNoise,vWP.xy*.021+vWP.zz*.017).rgb;vec3 g2=texture2D(uNoise,vWP.xz*.09+vWP.y*.05).rgb;
        float st=texture2D(uNoise,vec2(vWP.x*.11+vWP.z*.09,vWP.y*.008)).g;diffuseColor.rgb*=(.62+.5*g.g+.24*g2.b)*mix(.8,1.08,st);}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
       {float bs=baseShadow(vWP+normalize(uSunDir)*.8)*cloudShade(vWP);reflectedLight.directDiffuse*=bs;reflectedLight.directSpecular*=bs;}`);}
  };return m}
function shMat(vs,fs,extra={},o={}){return new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:Object.assign({},U,extra),...o})}

function makeNoiseTextures(){
  const N=512,a=new Uint8Array(N*N*4),w=new Uint8Array(N*N*4),h=new Float32Array(N*N),r=mulberry(5);
  const cov=new Float32Array(N*N);let lo=9,hi=-9;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N,v=y/N;
    a[i*4]=255*sat(.5+fbm2(u*4,v*4,5,4,3)*.9);a[i*4+1]=255*sat(.5+fbm2(u*16,v*16,5,16,40)*.9);
    a[i*4+2]=255*sat(.5+fbm2(u*64,v*64,3,64,80)*.9);a[i*4+3]=255*r();
    const c=fbm2(u*5,v*5,5,5,120);cov[i]=c;lo=Math.min(lo,c);hi=Math.max(hi,c)}
  const W=[];for(let i=0;i<46;i++){const k=2+Math.pow(r(),1.6)*26,an=.5+(r()-.5)*2.3;W.push([Math.round(Math.cos(an)*k),Math.round(Math.sin(an)*k),r()*TAU,1/Math.pow(k,1.05)])}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0;for(const q of W)s+=q[3]*Math.sin((q[0]*x+q[1]*y)/N*TAU+q[2]);h[y*N+x]=s}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];
    w[i*4]=255*sat(.5+dx*1.5);w[i*4+1]=255*sat(.5+dy*1.5);w[i*4+2]=255*sat(.5+h[i]*.35);w[i*4+3]=255}
  const c=new Uint8Array(N*N*4);for(let i=0;i<N*N;i++){c[i*4]=255*sat((cov[i]-lo)/(hi-lo));c[i*4+3]=255}
  U.uNoise.value=dataTex(a,N,N,{aniso:8});U.uWave.value=dataTex(w,N,N,{aniso:8});U.uCovMap.value=dataTex(c,N,N);
  // 구름용 3D 잡음: 이어지는 워리(세포) 세 겹
  const M=64,d=new Uint8Array(M*M*M);const layers=[4,8,16].map(k=>{const p=new Float32Array(k*k*k*3);for(let i=0;i<p.length;i++)p[i]=r();return[k,p]});
  for(let z=0;z<M;z++)for(let y=0;y<M;y++)for(let x=0;x<M;x++){let s=0,am=.6;
    for(const[k,p]of layers){const fx=x/M*k,fy=y/M*k,fz=z/M*k,ix=fx|0,iy=fy|0,iz=fz|0;let b=9;
      for(let c1=-1;c1<2;c1++)for(let b1=-1;b1<2;b1++)for(let a1=-1;a1<2;a1++){const X=(ix+a1+k)%k,Y=(iy+b1+k)%k,Z=(iz+c1+k)%k,j=(Z*k*k+Y*k+X)*3;
        const ux=ix+a1+p[j]-fx,uy=iy+b1+p[j+1]-fy,uz=iz+c1+p[j+2]-fz,q=ux*ux+uy*uy+uz*uz;if(q<b)b=q}
      s+=am*(1-Math.min(1,Math.sqrt(b)));am*=.5}
    d[z*M*M+y*M+x]=255*sat(s)}
  const t=new THREE.Data3DTexture(d,M,M,M);t.format=THREE.RedFormat;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;U.uN3.value=t;
}
function applyPreset(k){const P=PRESETS[k];U.uSunDir.value.set(...P.sun).normalize();
  for(const[a,b]of[['uSunCol','sunCol'],['uZen','zen'],['uHor','hor'],['uMie','mie'],['uAmb','amb'],['uDeep','deep']])U[a].value.setRGB(...P[b],THREE.LinearSRGBColorSpace);
  U.uHaze.value=P.haze;U.uCov.value=P.cov;return P}
