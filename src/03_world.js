// ===== 섬 지형, 바다, 하늘, 나무 =====
const BASEPOS=[{x:0,z:4600,dir:1},{x:0,z:-4600,dir:-1}],PADH=22;
const ISLES=[{x:150,z:5000,r:2350,pk:640,s:1},{x:-150,z:-5000,r:2350,pk:700,s:2},{x:-3900,z:700,r:1250,pk:420,s:3},{x:3700,z:-500,r:1400,pk:520,s:4},{x:1500,z:900,r:420,pk:130,s:5},{x:-1500,z:-700,r:480,pk:170,s:6},{x:-6100,z:-4200,r:1300,pk:460,s:7},{x:6200,z:4100,r:1350,pk:480,s:8},{x:5900,z:-6400,r:900,pk:300,s:9},{x:-6200,z:6200,r:1000,pk:330,s:10}];
let HM=null;
function rawHeight(x,z){let best=-70;
  for(const I of G.sea?SEAISLES:ISLES){const dx=x-I.x,dz=z-I.z;let d=Math.hypot(dx,dz)/I.r;if(d>1.7)continue;
    d+=fbm2(x/900+I.s*9,z/900+I.s*5,4,256,I.s*13)*.62;
    const land=1-d;let h=land<0?Math.max(-70,land*150):30*sstep(0,.22,land)+land*14;
    if(land>.1){const m=sstep(.12,.62,land);const q=.55+.75*fbm2(x/1500+I.s*2,z/1500+I.s*4,2,256,I.s*23);h+=m*I.pk*q*Math.pow(ridge2(x/1700+I.s*3,z/1700+I.s*7,6,I.s*17),1.25)*1.12+m*fbm2(x/210,z/210,3,256,9)*22}
    best=Math.max(best,h)}
  if(!G.sea)for(const B of BASEPOS){const d=Math.hypot(x-B.x,z-B.z);const k=1-sstep(600,1080,d);if(k>0)best=lerp(best,PADH,k)}
  return best}
function buildHeight(){HM=new Float32Array(HN*HN);
  for(let j=0;j<HN;j++)for(let i=0;i<HN;i++)HM[j*HN+i]=rawHeight(-WH+(i+.5)*HC,-WH+(j+.5)*HC);
  const hf=new Uint16Array(HN*HN);for(let i=0;i<hf.length;i++)hf[i]=THREE.DataUtils.toHalfFloat(HM[i]);
  U.uHeight.value=dataTex(hf,HN,HN,{format:THREE.RedFormat,type:THREE.HalfFloatType,mip:false,clamp:true})}
function terH(x,z){const u=clamp((x+WH)/HC-.5,0,HN-1.001),v=clamp((z+WH)/HC-.5,0,HN-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*HN+i;
  return lerp(lerp(HM[k],HM[k+1],f),lerp(HM[k+HN],HM[k+HN+1],f),g)}
// 바다 모드에서는 배의 갑판도 땅으로 친다
function groundH(x,z){if(G.sea){const d=deckAt(x,z);if(d!==null)return d}return terH(x,z)}
const surfH=(x,z)=>Math.max(0,groundH(x,z));
function bakeTerrainLight(){const d=U.uSunDir.value,a=new Uint8Array(HN*HN*4),sh=new Float32Array(HN*HN).fill(1);const hl=Math.hypot(d.x,d.z),sx=d.x/hl,sz=d.z/hl,sl=d.y/hl*HC;
  for(let j=1;j<HN-1;j++)for(let i=1;i<HN-1;i++){const k=j*HN+i,h=HM[k];if(h<-3)continue;let s=1;
    for(let t=1.5;t<90;t*=1.13){const x=i+sx*t|0,y=j+sz*t|0;if(x<0||y<0||x>=HN||y>=HN)break;const c=(h+sl*t-HM[y*HN+x]);s=Math.min(s,sat(.5+c/(t*2.2)));if(s<=0)break}sh[k]=s}
  for(let j=1;j<HN-1;j++)for(let i=1;i<HN-1;i++){const k=j*HN+i;const nx=(HM[k-1]-HM[k+1])/(2*HC),nz=(HM[k-HN]-HM[k+HN])/(2*HC),l=1/Math.hypot(nx,1,nz);
    const ao=sat(.5+.5-(HM[k-3<0?k:k-3]+HM[k+3]+HM[Math.max(0,k-3*HN)]+HM[Math.min(HN*HN-1,k+3*HN)]-4*HM[k])/160);
    a[k*4]=127.5+127.5*nx*l;a[k*4+1]=127.5+127.5*nz*l;a[k*4+2]=255*ao;a[k*4+3]=255*(sh[k]*2+sh[k-1]+sh[k+1]+sh[k-HN]+sh[k+HN])/6}
  if(U.uTerN.value)U.uTerN.value.dispose();U.uTerN.value=dataTex(a,HN,HN,{clamp:true,aniso:4})}
const VS_WP='varying vec3 vWP;void main(){vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}';
const FS_TER=`varying vec3 vWP;uniform sampler2D uNoise,uTerN,uDec0,uDec1;uniform float uGrid;uniform vec4 uGhost;${GL_COMMON}${GL_BSHADOW}
void main(){vec3 p=vWP;float dist=length(p-cameraPosition);vec4 tn=texture2D(uTerN,(p.xz+${WH}.)/${2*WH}.);vec3 n;n.xz=tn.xy*2.-1.;n.y=sqrt(max(.02,1.-dot(n.xz,n.xz)));
 vec4 a=texture2D(uNoise,p.xz/1400.),b=texture2D(uNoise,p.xz/230.),c=texture2D(uNoise,p.xz/37.),d=texture2D(uNoise,p.zx/9.);
 float nr=1./(1.+dist/900.);float e=.6;vec2 g=vec2(texture2D(uNoise,(p.xz+vec2(e*3.,0.))/60.).g-texture2D(uNoise,(p.xz-vec2(e*3.,0.))/60.).g,texture2D(uNoise,(p.xz+vec2(0.,e*3.))/60.).g-texture2D(uNoise,(p.xz-vec2(0.,e*3.))/60.).g);
 vec2 g2=vec2(texture2D(uNoise,(p.xz+vec2(9.,0.))/400.).g-texture2D(uNoise,(p.xz-vec2(9.,0.))/400.).g,texture2D(uNoise,(p.xz+vec2(0.,9.))/400.).g-texture2D(uNoise,(p.xz-vec2(0.,9.))/400.).g);
 float slope0=1.-n.y;n=normalize(n-vec3(g.x,0.,g.y)*1.5*nr*(.4+slope0*4.)-vec3(g2.x,0.,g2.y)*(.5+slope0*5.));float slope=1.-n.y;
 float fine=(c.g*.5+d.b*.5);float hh=p.y+(b.g-.5)*9.+(c.g-.5)*3.;
 vec3 sand=mix(vec3(.62,.52,.36),vec3(.78,.69,.52),fine);
 vec3 grass=mix(vec3(.065,.105,.028),vec3(.17,.19,.07),sat1(a.g*1.3-.2+(fine-.5)*.7));
 vec3 forest=mix(vec3(.012,.034,.010),vec3(.045,.085,.024),c.g*c.g+d.b*.25);
 vec3 rock=mix(vec3(.11,.10,.085),vec3(.33,.295,.25),sat1(b.g*.8+c.g*.45-.12));rock*=.75+.5*texture2D(uNoise,vec2((p.x+p.z)/900.,p.y/210.)).g;
 vec3 al=mix(sand,grass,smoothstep(5.5,11.,hh));
 float fo=smoothstep(.47,.56,a.r*.45+b.g*.55+smoothstep(20.,90.,p.y)*.10)*smoothstep(10.,18.,hh);vec2 bq=p.xz-vec2(0.,p.z>0.?4600.:-4600.);float bl=smoothstep(800.,480.,length(bq)+(a.g-.5)*500.);fo*=1.-bl;al=mix(al,mix(vec3(.105,.135,.045),vec3(.17,.175,.075),b.g*.7+c.g*.3)*(.8+.4*d.g),bl*smoothstep(6.,12.,hh));al=mix(al,forest,fo);
 al=mix(al,rock,smoothstep(.20,.36,slope+(c.g-.5)*.14)*smoothstep(3.,9.,p.y));al=mix(al,rock*1.1,smoothstep(400.,520.,p.y+(b.g-.5)*160.));
 al*=mix(.5,1.,smoothstep(.2,2.6,p.y+(c.g-.5)*1.5));
 vec2 q=p.z>0.?(p.xz-vec2(0.,${BASEPOS[0].z}.)):-(p.xz-vec2(0.,${BASEPOS[1].z}.));vec2 du=vec2(q.x/1200.+.5,.5-q.y/1200.);
 if(abs(q.x)<598.&&abs(q.y)<598.){vec4 dc=p.z>0.?texture2D(uDec0,du):texture2D(uDec1,du);dc.rgb/=max(dc.a,.01);al=mix(al,dc.rgb*(.72+.36*c.g+.22*d.b),dc.a);
  n=normalize(mix(n,vec3(0.,1.,0.),dc.a*.9));
  if(uGrid*p.z>0.&&length(q)<375.){vec2 gq=abs(fract(q/56.)-.5);float l=smoothstep(.487,.497,max(gq.x,gq.y));al=mix(al,vec3(.2,1.,.9),l*.45);
   vec2 gg=abs(q-uGhost.xy);if(max(gg.x,gg.y)<27.&&uGhost.w>.5)al=mix(al,uGhost.z>.5?vec3(.1,1.,.45):vec3(1.2,.12,.06),.6);}}
 float sh=tn.a*cloudShade(p);if(dot(q,q)<600000.)sh*=baseShadow(p+vec3(0.,.4,0.));
 float nl=max(dot(n,uSunDir),0.);vec3 amb=mix(uAmb*.55+vec3(.02,.03,.02),uAmb*1.15,n.y)*mix(.45,1.,tn.b);
 vec3 col=al*(uSunCol*nl*sh+amb);col+=al*uSunCol*fo*.10*pow(max(dot(normalize(p-cameraPosition),uSunDir),0.),4.);
 gl_FragColor=vec4(aerial(col,p,cameraPosition),1.);}`.replace('void main(){','float sat1(float x){return clamp(x,0.,1.);}\nvoid main(){');
const terU={uGrid:{value:0},uGhost:{value:new THREE.Vector4}};
function buildTerrain(scene){const m=shMat(VS_WP,FS_TER,terU),S=64,idx=[];
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const a=j*(S+1)+i;idx.push(a,a+S+1,a+1,a+1,a+S+1,a+S+2)}
  const ix=new THREE.Uint16BufferAttribute(idx,1);
  for(let cj=0;cj<HN/S;cj++)for(let ci=0;ci<HN/S;ci++){const pos=new Float32Array((S+1)**2*3);let mx=-99,k=0;
    for(let j=0;j<=S;j++)for(let i=0;i<=S;i++){const I=Math.min(HN-1,ci*S+i),J=Math.min(HN-1,cj*S+j),h=HM[J*HN+I];mx=Math.max(mx,h);pos[k++]=-WH+(I+.5)*HC;pos[k++]=h;pos[k++]=-WH+(J+.5)*HC}
    if(mx<-2)continue;const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(ix);g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.matrixAutoUpdate=false;scene.add(o)}
}
function buildTrees(scene){const r=mulberry(99),parts=[];const P=[],C=[];
  const blob=(x,y,z,s,sy,c)=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),k=.8+.35*Math.sin(X*7+Y*5+s*3)*Math.sin(Z*6+x);
    P.push(x+X*s*k,y+Y*sy*k,z+Z*s*k);const sh=.45+.55*sat(Y*.5+.5);C.push(c[0]*sh,c[1]*sh,c[2]*sh)}};
  blob(0,5.5,0,3.6,3.2,[.045,.10,.026]);blob(1.8,7.6,1,2.5,2.2,[.07,.14,.034]);
  for(let i=0;i<4;i++){const a=i*TAU/4,b=a+TAU/4;P.push(Math.cos(a)*.4,0,Math.sin(a)*.4,Math.cos(b)*.4,0,Math.sin(b)*.4,0,5,0);for(let j=0;j<3;j++)C.push(.08,.055,.035)}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();
  const n=g.attributes.normal;for(let i=0;i<n.count;i++){const v=new V3(P[i*3],P[i*3+1]-5,P[i*3+2]).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  const m=stdMat({vertexColors:true,roughness:1,envMapIntensity:.8});const cells={};
  for(const I of G.sea?SEAISLES:ISLES)for(let t=0;t<I.r*I.r/260;t++){const a=r()*TAU,d=Math.sqrt(r())*I.r*1.2,x=I.x+Math.cos(a)*d,z=I.z+Math.sin(a)*d,h=groundH(x,z);if(h<12||h>330)continue;
    if(!G.sea&&BASEPOS.some(b=>Math.hypot(x-b.x,z-b.z)<560))continue;const sl=Math.abs(groundH(x+9,z)-h)+Math.abs(groundH(x,z+9)-h);if(sl>7)continue;
    const f=U.uNoise.value.image.data,tx=(u,v,c)=>f[((((v*512|0)%512+512)%512)*512+((u*512|0)%512+512)%512)*4+c]/255;
    if(tx(x/1400,z/1400,0)*.45+tx(x/230,z/230,1)*.55+sstep(20,90,h)*.1<.49)continue;const k=(x/700|0)+'_'+(z/700|0)+(x<0)+(z<0);(cells[k]=cells[k]||[]).push([x,h,z,.7+r()*.9,r()*TAU])}
  const M=new THREE.Matrix4,q=new Q4,up=new V3(0,1,0);treeCells=[];
  for(const k in cells){const c=cells[k],im=new THREE.InstancedMesh(g,m,c.length);c.forEach((t,i)=>{q.setFromAxisAngle(up,t[4]);M.compose(new V3(t[0],t[1]-.6,t[2]),q,new V3(t[3],t[3]*(.8+t[4]*.08),t[3]));im.setMatrixAt(i,M)});im.computeBoundingSphere();im.userData.c=im.boundingSphere.center;scene.add(im);treeCells.push(im)}
}
let treeCells=[];
const FS_SEA=`varying vec3 vWP;uniform sampler2D uWave,uHeight,uNoise;${GL_COMMON}
void main(){vec3 p=vWP;vec3 V=cameraPosition-p;float dist=length(V);V/=dist;float t=uTime;
 float f1=exp(-dist/260.),f2=exp(-dist/1100.),f3=exp(-dist/5200.);
 vec2 n=(texture2D(uWave,p.xz/31.+vec2(t*.030,t*.018)).xy-.5)*.55*f1+(texture2D(uWave,p.zx/97.-vec2(t*.013,-t*.016)).xy-.5).yx*.62*f2+(texture2D(uWave,p.xz/430.+vec2(t*.0045,t*.003)).xy-.5)*.5*f3+(texture2D(uWave,p.xz/2300.+t*.0008).xy-.5)*.22;
 vec3 N=normalize(vec3(-n.x,1.,-n.y));
 vec2 huv=(p.xz+${WH}.)/${2*WH}.;float h=abs(p.x)<${WH}.&&abs(p.z)<${WH}.?texture2D(uHeight,huv).r:-70.;float dp=max(-h,0.);
 float rough=1.-f2*.75;float nv=max(dot(N,V),0.);float F=.02+.98*pow(1.-nv,5.)/(1.+rough*3.2);
 vec3 R=reflect(-V,N);R.y=abs(R.y)+.04*rough;R=normalize(R);vec3 refl=skyBase(R);
 float cs=cloudShade(p);vec3 light=uSunCol*max(uSunDir.y,.12)*cs+uAmb;
 vec4 nz=texture2D(uNoise,p.xz/1700.+.3);float patchy=texture2D(uNoise,p.xz/5200.).g;
 vec3 body=uDeep*(.75+.6*patchy)*(.6+.6*cs);
 vec3 sand=mix(vec3(.50,.44,.31),vec3(.20,.24,.16),smoothstep(.45,.62,texture2D(uNoise,p.xz/310.).g)*.8);
 vec3 ab=exp(-dp*vec3(.30,.060,.042));vec3 sh=sand*ab*light*.62+vec3(.0,.14,.17)*light*(1.-exp(-dp*.13))*exp(-dp*.055);
 body=mix(body,sh,exp(-dp*dp/1500.));
 vec3 H=normalize(V+uSunDir);float nh=max(dot(N,H),0.);float e=mix(700.,90.,rough);float sp=pow(nh,e)*(e+8.)/60.;
 float gl=texture2D(uWave,p.xz/13.+t*.04).z*texture2D(uWave,p.zx/19.-t*.03).z;sp*=mix(1.,.45+smoothstep(.16,.5,gl)*1.1,f2);
 vec3 col=mix(body,refl,F)+uSunCol*sp*cs*(.10+F*.9);
 float wv=sin(dp*1.5-t*1.1+nz.g*9.)*.5+.5;float fn=texture2D(uNoise,p.xz/26.+t*.006).g*.6+texture2D(uNoise,p.zx/9.-t*.01).b*.4;
 float foam=smoothstep(2.6,0.,dp+fn*1.6-.8)*.9+smoothstep(7.5,1.,dp)*smoothstep(.72,1.,wv)*smoothstep(.40,.62,fn)*.75;
 float wc=smoothstep(.80,.95,texture2D(uWave,p.xz/210.+t*.004).z*.6+texture2D(uWave,p.zx/61.+t*.009).z*.5)*smoothstep(.5,.66,fn)*f3;
 col=mix(col,vec3(.82)*light*.55,clamp(foam+wc*.16,0.,1.));
 gl_FragColor=vec4(aerial(col,p,cameraPosition),1.);}`;
let sea,sky;
function buildSea(scene){const R=90,S=96,p=[],ix=[];for(let i=0;i<=R;i++){const r=i?Math.pow(i/R,4)*52000+i*6:0;for(let j=0;j<S;j++){const a=j/S*TAU;p.push(Math.cos(a)*r,0,Math.sin(a)*r)}}
  for(let i=0;i<R;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S;ix.push(a,b,a+S,b,b+S,a+S)}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);sea=new THREE.Mesh(g,shMat(VS_WP,FS_SEA,{},{side:THREE.DoubleSide}));sea.frustumCulled=false;sea.renderOrder=1;scene.add(sea)}
const FS_SKY=`varying vec3 vD;uniform sampler2D uNoise;${GL_COMMON}
void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);float m=dot(d,uSunDir);
 if(d.y>.01){vec2 q=d.xz/(d.y+.12);float a=texture2D(uNoise,q*vec2(.10,.22)+uTime*.0005).g,b=texture2D(uNoise,q*vec2(.5,1.1)+a*.12).g;float ci=smoothstep(.44,.82,a*.62+b*.42)*smoothstep(.02,.28,d.y);c=mix(c,(uSunCol*.30+uAmb)*(1.+.8*pow(max(m,0.),8.)),ci*.5);}
 {float nt=smoothstep(.10,.05,uZen.b);if(nt>0.&&d.y>0.){vec3 a=abs(d),q=d/max(a.x,max(a.y,a.z));vec2 g=(a.x>a.y&&a.x>a.z?q.yz+3.:a.y>a.z?q.xz+7.:q.xy+13.)*95.,id=floor(g);float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5),h2=fract(h*91.7);vec2 o=vec2(fract(h*37.),fract(h*71.))*.6+.2;float r=length(fract(g)-o);
  c+=nt*smoothstep(0.,.22,d.y)*step(.86,h)*smoothstep(.16,.02,r)*mix(vec3(1.,.82,.62),vec3(.7,.84,1.),h2)*(.25+1.5*h2*h2)*(.8+.2*sin(uTime*(2.+h2*5.)+h*60.));float mw=texture2D(uNoise,d.xz*.35+d.y*.2).r;c+=nt*vec3(.016,.020,.034)*smoothstep(.45,.8,mw)*smoothstep(.35,0.,abs(dot(d,normalize(vec3(.6,.35,.5)))));}}
 c+=uSunCol*(smoothstep(.99985,.99993,m)*34.+pow(max(m,0.),900.)*1.6);
 if(d.y<0.)c=mix(c,uDeep*1.5+uAmb*.10,smoothstep(0.,-.12,d.y)*uBelow);
 gl_FragColor=vec4(c,1.);}`.replace('varying','uniform float uBelow;varying');
function buildSky(scene,below=0){const o=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),shMat('varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',FS_SKY,{uBelow:{value:below}},{side:THREE.DoubleSide,depthWrite:false,depthFunc:THREE.LessEqualDepth}));o.frustumCulled=false;o.renderOrder=2;scene.add(o);return o}
