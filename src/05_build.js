// ===== 기지 건물 모델과 정의 =====
class Kit{constructor(){this.p=[];this.n=[];this.c=[]}
  add(g,x,y,z,col,rx=0,ry=0,rz=0){g=g.index?g.toNonIndexed():g;g.applyMatrix4(new THREE.Matrix4().compose(new V3(x,y,z),new Q4().setFromEuler(new THREE.Euler(rx,ry,rz)),new V3(1,1,1)));const c=new THREE.Color(col),a=g.attributes.position.array,n=g.attributes.normal.array;
    for(let i=0;i<a.length;i+=3){this.c.push(c.r,c.g,c.b);this.p.push(a[i],a[i+1],a[i+2]);this.n.push(n[i],n[i+1],n[i+2])}return this}
  box(x,y,z,w,h,d,c,ry=0){return this.add(new THREE.BoxGeometry(w,h,d),x,y+h/2,z,c,0,ry)}
  cyl(x,y,z,r,h,c,r2=r,s=20){return this.add(new THREE.CylinderGeometry(r2,r,h,s),x,y+h/2,z,c)}
  pipe(x,y,z,l,r,c,ax){return this.add(new THREE.CylinderGeometry(r,r,l,10),x,y,z,c,ax==='x'?0:Math.PI/2,0,ax==='x'?Math.PI/2:0)}
  dome(x,y,z,r,c,f=.5){return this.add(new THREE.SphereGeometry(r,24,12,0,TAU,0,Math.PI*f),x,y,z,c)}
  win(x,y,z,w,h,n,c=0x1a3240,ax='x'){for(let i=0;i<n;i++){const t=(i+.5)/n*w-w/2;ax==='x'?this.box(x+t,y,z,w/n*.66,h,.25,c):this.box(x,y,z+t,.25,h,w/n*.66,c)}return this}
  rail(x,y,z,w,d,c=0xb9a13a){for(const[a,b,e,f]of[[0,-d/2,w,.12],[0,d/2,w,.12],[-w/2,0,.12,d],[w/2,0,.12,d]]){this.box(x+a,y+1,z+b,e,.1,f,c);this.box(x+a,y+.5,z+b,e,.08,f,c)}return this}
  ac(x,y,z){return this.box(x,y,z,3,1.5,2.2,0x8f9699).cyl(x,y+1.5,z,.8,.15,0x30363a)}
  mesh(){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g}}
const CONC=0xa9a79e,CONC2=0x8a8982,STEEL=0x7d878d,DKS=0x444d53,OLV=0x59614a,WHT=0xd5d6d0,RED=0xa8402c;
const BDEF={
  hq:{n:'사령부',ic:'★',cost:0,up:900,hp:2400,h:34,r:26,d:'파괴되면 패배합니다. 레벨을 올리면 체력이 늘고 건물을 더 지을 수 있습니다.',max:1},
  refinery:{n:'정유소',ic:'$',cost:400,up:350,hp:420,h:26,r:22,d:'전투 중 골드를 계속 벌어 줍니다.',max:6},
  hangar:{n:'격납고',ic:'✈',cost:600,up:450,hp:620,h:15,r:25,d:'함께 싸우는 편대기가 출격합니다. 레벨마다 한 대씩 늘어납니다.',max:3},
  aaa:{n:'대공포',ic:'╬',cost:300,up:250,hp:380,h:9,r:12,d:'가까운 적기를 빠르게 쏩니다.',max:8},
  sam:{n:'미사일 포대',ic:'▲',cost:550,up:420,hp:380,h:10,r:14,d:'먼 거리의 적기에게 유도 미사일을 쏩니다.',max:6},
  radar:{n:'레이더',ic:'◎',cost:350,up:300,hp:300,h:24,r:14,d:'내 락온 거리와 미사일 포대의 사거리를 늘립니다.',max:2},
  depot:{n:'탄약고',ic:'■',cost:400,up:320,hp:420,h:10,r:22,d:'전투기에 싣는 미사일과 폭탄이 늘어납니다.',max:4},
  repair:{n:'정비창',ic:'✚',cost:450,up:350,hp:420,h:14,r:20,d:'부서진 건물을 자동으로 고칩니다.',max:2},
  shield:{n:'방어막 발생기',ic:'◠',cost:700,up:500,hp:360,h:20,r:15,d:'근처 건물이 받는 피해를 35~50% 줄입니다.',max:3},
  laser:{n:'레이저 방공탑',ic:'✦',cost:800,up:550,hp:400,h:24,r:13,d:'날아오는 미사일을 요격하고 가까운 적기를 태웁니다.',max:3},
  lab:{n:'연구소',ic:'⚛',cost:600,up:450,hp:420,h:18,r:20,d:'스킬을 다시 쓰는 시간이 레벨마다 10%씩 줄어듭니다.',max:1}};
const BGEO={};
const halfTube=(r,l,open,a=1)=>{const G=new THREE.CylinderGeometry(r,r,l,28,1,open,0,Math.PI);G.rotateZ(Math.PI/2);G.rotateY(Math.PI/2);G.computeBoundingBox();if(G.boundingBox.max.y<r*.5)G.rotateZ(Math.PI);G.computeBoundingBox();G.scale(1,a,1);return G};
function archShell(r,l,a){const g=new Geo;g.grid(30,1,(u,v)=>{const t=u*Math.PI;return[Math.cos(t)*r,Math.sin(t)*r*a,(v-.5)*l]});return g.build()}
function bGeo(t){if(BGEO[t])return BGEO[t];const k=new Kit,h=new Kit;let head=null,hy=0;
  if(t==='hq'){k.box(0,0,2,42,9,28,CONC).box(0,9,2,40,1,26,CONC2).box(0,10,0,28,8,18,WHT).box(0,18,0,30,1,20,CONC2).win(0,3,-12.1,38,3,11).win(0,3,16.1,38,3,11).win(21.1,3,2,24,3,7,0x1a3240,'z').win(-21.1,3,2,24,3,7,0x1a3240,'z').win(0,12.4,-9.1,26,3.4,9).win(0,12.4,9.1,26,3.4,9).win(14.1,12.4,0,16,3.4,5,0x1a3240,'z').win(-14.1,12.4,0,16,3.4,5,0x1a3240,'z');
    k.box(-8,19,0,7,10,7,CONC).cyl(-8,29,0,6.4,1,CONC2,7.4,8).cyl(-8,30,0,6.6,3.4,0x1c3b4a,7.6,8).cyl(-8,33.4,0,7.8,.8,WHT,7.2,8).cyl(-8,34,0,.25,9,RED,.1,6).box(-8,37,0,3,.15,.15,WHT);
    k.dome(8,19,0,4.5,WHT,.62).ac(-15,10,12).ac(15,10,12).ac(10,10,12.5).rail(0,10,2,39,25).rail(3,19,0,26,18).box(0,0,-14,10,5,5,CONC2).box(0,5,-14,11,.6,6,0x3c617c).box(-17,0,18,6,3.4,3.4,OLV).box(16,0,19,6,3.4,3.4,OLV).cyl(19,10,-8,.15,12,STEEL,.08,6).cyl(17,10,-9,.15,9,STEEL,.08,6);
  }else if(t==='refinery'){for(const[x,z,r,y]of[[-13,-12,7.5,10],[-13,7,7.5,10],[3,-15,5.5,8]]){k.cyl(x,0,z,r,y,WHT,r,28).cyl(x,y,z,r,1.4,0xbfc2bd,r*.25,28).cyl(x,y*.6,z,r+.06,.5,RED,r+.06,28).rail(x,y+.1,z,r*1.2,r*1.2);for(let i=0;i<9;i++)k.box(x+Math.cos(i*.28)*r*1.03,i*y/9,z+Math.sin(i*.28)*r*1.03,1.1,.2,1.1,STEEL)}
    k.cyl(10,0,6,2.2,24,STEEL,2,18).cyl(15.5,0,9,1.6,19,STEEL,1.5,16).cyl(7,0,13,1.3,16,0x9aa3a6,1.2,14).cyl(17,0,0,.7,27,0x8a8f90,.5,12).cyl(17,27,0,.9,1,RED,.9,10);for(const y of[6,12,18])k.cyl(10,y,6,3.4,.25,0xb9a13a,3.4,14).rail(10,y+.2,6,5,5);
    k.pipe(0,2,-3,30,.45,0xb9a13a,'x').pipe(0,3,-2,30,.45,STEEL,'x').pipe(4,2,4,18,.4,RED,'z').pipe(5,3,4,18,.4,STEEL,'z').box(13,0,-13,9,4.5,6,CONC).win(13,2,-16.1,8,1.5,4).ac(13,4.5,-13);for(let i=-3;i<4;i++)k.box(i*4.4,0,-2.5,.35,3.2,.35,DKS);
  }else if(t==='hangar'){k.add(archShell(17,40,.82),0,0,0,0x8d969a).add(archShell(16.4,39.4,.82),0,0,0,0x3b4144);
    for(let i=-4;i<5;i++){const R=new THREE.TorusGeometry(17.1,.28,5,28,Math.PI);R.scale(1,.82,1);k.add(R,0,0,i*4.9,STEEL)}const C=new THREE.CircleGeometry(16.8,28,0,Math.PI);C.scale(1,.82,1);k.add(C,0,0,19.6,0x777f83);
    for(const s of[-1,1])k.box(s*13.4,0,-19.4,6,8.5,.8,0x6d7579).box(s*20,0,4,6,5,18,CONC).win(s*23.1,2,4,16,1.6,6,0x1a3240,'z').ac(s*20,5,0).ac(s*20,5,9);k.box(0,13.9,0,2.4,1,34,DKS).box(-9,0,-22,1.2,1.2,3,0xb9a13a).box(9.5,0,-23,3,1.8,5,OLV);
  }else if(t==='aaa'){k.cyl(0,0,0,10,1.6,CONC,9,8).cyl(0,1.6,0,4,1.6,DKS,3.4,16);for(let i=0;i<14;i++){const a=i/14*TAU;k.box(Math.cos(a)*9.5,0,Math.sin(a)*9.5,4.4,2.6,1.6,0x8d8062,-a+Math.PI/2)}k.box(8,0,12,5,2.6,3,OLV).box(13,0,11,2.4,1.6,2.4,0x6b6a45);
    h.box(0,0,0,4,3.2,4.6,0x6c767b).box(0,3.2,.8,2.2,1.4,2,DKS).cyl(0,4.6,.8,1,.9,WHT,.8,12);for(const s of[-1.5,1.5]){h.box(s,1,-2.6,1,1.2,3,DKS);for(const q of[-.22,.22])h.pipe(s+q,1.6,-6,6,.13,0x202428,'z')}hy=3.2;head=h;
  }else if(t==='sam'){k.cyl(0,0,0,13,1,CONC,12.4,8).box(0,1,0,8,1.6,10,DKS).box(-12,0,11,8,3.2,3.4,OLV).box(12,0,11,3,5,3,OLV).cyl(12,5,11,.12,6,STEEL,.1,6);for(const[x,z]of[[-6,-6],[6,-6],[-6,6],[6,6]])k.box(x,.6,z,3,.5,1,DKS,x*z>0?.7:-.7);
    h.cyl(0,0,0,2.6,1.4,DKS,2.6,14);const el=.62;for(const x of[-2.3,0,2.3])for(const y of[0,2]){const G=new THREE.BoxGeometry(2,1.8,10);G.rotateX(el);h.add(G,x,3.4+y*.82,y*.55,OLV);const E=new THREE.CylinderGeometry(.72,.72,.2,14);E.rotateX(Math.PI/2+el);h.add(E,x,3.4+y*.82+Math.sin(el)*5.1,y*.55-Math.cos(el)*5.1,WHT)}hy=2.6;head=h;
  }else if(t==='radar'){k.box(0,0,0,13,5,13,CONC).box(0,5,0,14,.7,14,CONC2).win(0,2,-6.6,11,1.6,4).ac(4.5,5.7,4.5).box(9,0,7,4,2.6,6,OLV);for(const[x,z]of[[-3,-3],[3,-3],[-3,3],[3,3]]){const G=new THREE.CylinderGeometry(.22,.3,11,6);G.rotateZ(x*.04);G.rotateX(-z*.04);k.add(G,x*.82,11,z*.82,RED)}for(const y of[8,11,14])k.box(0,y,0,5.4,.25,5.4,WHT);k.box(0,16.3,0,5,.6,5,DKS);
    h.cyl(0,0,0,1,2,DKS,.8,12);const G=new Geo;G.grid(16,6,(a,b)=>{const u=(a*2-1)*8,v=(b*2-1)*2.8;return[u,v,-2.6*(u*u/64)-.5*(v*v/7.8)]});h.add(G.build(),0,4.2,1.5,WHT);for(let i=-3;i<4;i++)h.box(i*2.2,1.6,1.8-2.6*(i*i*4.84/64),.14,5.2,.14,STEEL);h.pipe(0,3.2,-2,6,.12,STEEL,'z').box(0,2.8,-5,1,1,1,DKS);hy=17;head=h;
  }else if(t==='depot'){for(const x of[-12,0,12])k.add(archShell(6.6,30,.95),x,0,2,0x55603d).box(x,0,-13,8.4,6.4,1.4,CONC).box(x,0,-13.8,4.6,4.6,.4,0x39424a).box(x,4.8,-13.9,4.8,.4,.5,0xb9a13a).box(x,0,17,8,5.6,1,CONC);
    for(const[x,z]of[[-18,-17],[-14,-18],[6,-19],[18,-17]])k.box(x,0,z,3.2,1.1,1.6,OLV).pipe(x,1.6,z,2.9,.34,0xb7bbb6,'x').pipe(x,1.6,z+.7,2.9,.34,0xb7bbb6,'x');for(let i=-5;i<6;i++)k.box(i*4.4,0,22,4,1.9,.8,CONC2);
  }else if(t==='shield'){k.cyl(0,0,0,13,1.4,CONC,12.4,8).cyl(0,1.4,0,7,2.4,DKS,6,16).cyl(0,3.8,0,3,8,STEEL,2.2,16);for(let i=0;i<4;i++){const a=i/4*TAU+.4,x=Math.cos(a)*9.5,z=Math.sin(a)*9.5;k.box(x,1.4,z,2.6,5,2.6,0x5c676e,-a).cyl(x,6.4,z,.5,4,0x3fa7d6,.2,10)}for(const y of[6,8.5])k.cyl(0,y,0,4,.5,0x3fa7d6,4,20);k.box(11,0,10,5,3,4,OLV);
    h.cyl(0,0,0,1.6,1.2,DKS,1.6,14).dome(0,1.2,0,4.2,0x8fd3f0,1);for(const r of[0,1]){const T=new THREE.TorusGeometry(5.4,.28,8,36);T.rotateX(r?Math.PI/2:.5);h.add(T,0,5,0,STEEL)}hy=11.6;head=h;
  }else if(t==='laser'){k.cyl(0,0,0,12,1.4,CONC,11.4,8).cyl(0,1.4,0,5,13,0x8c979d,3.4,14).cyl(0,14.4,0,4.6,.8,DKS,4.6,14).rail(0,15.2,0,8,8).box(-9,0,8,5,3,4,OLV).box(8,0,8,4,4,5,STEEL);for(let i=0;i<3;i++)k.cyl(0,4+i*3.4,0,4.9-i*.4,.4,0xb9a13a,4.9-i*.4,14);
    h.cyl(0,0,0,2.6,1,DKS,2.6,14).box(-2.3,1,0,.8,4,2.4,STEEL).box(2.3,1,0,.8,4,2.4,STEEL).pipe(0,3.8,-.6,6,1.35,0x39454d,'z').pipe(0,3.8,-3.8,.6,1.6,WHT,'z').pipe(0,3.8,-4.12,.1,1.15,0x59c8ff,'z').box(0,5,1,1,1,2.4,DKS);hy=15.2;head=h;
  }else if(t==='lab'){k.box(0,0,0,30,7,20,WHT).box(0,7,0,31,.8,21,CONC2).win(0,2,-10.1,27,3,9).win(0,2,10.1,27,3,9).win(15.1,2,0,17,3,6,0x1a3240,'z').win(-15.1,2,0,17,3,6,0x1a3240,'z').box(7,7.8,0,13,6,14,CONC).box(7,13.8,0,14,.6,15,CONC2).win(7,9.6,-7.1,11,2.4,5).win(13.6,9.6,0,12,2.4,4,0x1a3240,'z').dome(-7,7.8,0,6.6,0xb9d7e2,.5).cyl(-7,7.4,0,6.9,.8,STEEL,6.9,28).ac(4,14.4,3).ac(10,14.4,3).cyl(12,14.4,-5,.15,9,STEEL,.06,6).box(0,0,-12,7,4,4,0x3c617c).box(18,0,5,3,2.6,6,OLV);
  }else{k.box(0,0,0,34,11,24,0x93a0a6).box(0,11,0,35,.8,25,CONC2);for(let i=-2;i<3;i++)k.add(archShell(3.3,24,.55),i*6.8,11.6,0,STEEL);k.box(-8,0,-12.1,11,8.4,.5,0x2b3338).box(8,0,-12.1,11,8.4,.5,0x2b3338).box(-8,8.4,-12.2,11.6,.6,.6,0xb9a13a).box(8,8.4,-12.2,11.6,.6,.6,0xb9a13a).win(0,7,12.1,30,2,9).win(17.1,6,0,20,2,6,0x1a3240,'z').box(22,0,4,6,5,10,CONC).ac(22,5,4).box(-8,0,-17,4,2.6,7,OLV).box(8,0,-18,6,1.2,3,0xb9a13a).cyl(-14,11.8,8,.8,6,STEEL,.8,10).cyl(-11,11.8,8,.8,5,STEEL,.8,10)}
  return BGEO[t]={g:k.mesh(),h:head&&head.mesh(),hy}}
let matB;
function makeBuilding(t,side){if(G.sea)return makeShip(t,side);matB=matB||stdMat({vertexColors:true,roughness:.78,metalness:.08,side:THREE.DoubleSide},true);const M=bGeo(t),o=new THREE.Group,a=new THREE.Mesh(M.g,matB);a.layers.enable(3);o.add(a);if(M.h){const h=new THREE.Mesh(M.h,matB);h.position.y=M.hy;h.layers.enable(3);o.add(h);o.head=h}return o}
// 기지 바닥(활주로·유도로·콘크리트) 그림
function paintBase(cv,B){const x=cv.getContext('2d'),W=cv.width,k=W/1200,X=v=>(v+600)*k,r=mulberry(B.side+3);x.clearRect(0,0,W,W);
  const R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(X(a-w/2),X(b-h/2),w*k,h*k)};
  R(58,0,24,900,'#4a4c4c');for(const z of[-420,-210,0,210,420])R(30,z,60,24,'#4a4c4c');R(0,0,50,1000,'#6b6b66');R(0,0,44,1000,'#333637');
  for(let i=0;i<900;i++){x.fillStyle=`rgba(${r()<.5?'0,0,0':'210,210,200'},${r()*.07})`;x.fillRect(X(r()*42-22),X(r()*960-500),(1+r()*2)*k,(5+r()*35)*k)}
  for(const z of[-390,390])for(let i=0;i<60;i++){x.fillStyle=`rgba(8,8,9,${r()*.22})`;x.fillRect(X((r()<.5?-5:4)+r()*3-1.5),X(z+r()*130-65),(.6+r())*k,(20+r()*50)*k)}
  for(let z=-380;z<390;z+=34)R(0,z,1.1,18,'#d9d9d2');
  for(const s of[-1,1]){R(s*20.4,0,.9,990,'#d9d9d2');for(const e of[-1,1]){for(let i=0;i<6;i++)R(s*(4+i*2.9),e*478,1.6,30,'#d9d9d2');R(s*5,e*350,2.6,36,'#d9d9d2')}}
  for(const[z,a,n]of[[440,0,'36'],[-440,Math.PI,'18']]){x.save();x.fillStyle='#d9d9d2';x.font=`bold ${18*k}px Arial`;x.textAlign='center';x.translate(X(0),X(z));x.rotate(a);x.scale(.8,1.3);x.fillText(n,0,0);x.restore()}
  x.strokeStyle='#c8a42c';x.lineWidth=.8*k;x.beginPath();x.moveTo(X(58),X(-445));x.lineTo(X(58),X(445));for(const z of[-420,-210,0,210,420]){x.moveTo(X(58),X(z));x.lineTo(X(0),X(z))}x.stroke();
  for(const b of B.list)if(!b.u){const px=b.gx*56,pz=b.gz*56,tx=b.gx>0?58:-22;R((px+tx)/2,pz-21,Math.abs(px-tx)+12,11,'#55575a')}
  for(const b of B.list)if(!b.u){const px=b.gx*56,pz=b.gz*56;R(px,pz,53,53,'#85847c');x.strokeStyle='rgba(0,0,0,.16)';x.lineWidth=.35*k;x.beginPath();for(let i=-3;i<4;i++){x.moveTo(X(px+i*7.6),X(pz-26));x.lineTo(X(px+i*7.6),X(pz+26));x.moveTo(X(px-26),X(pz+i*7.6));x.lineTo(X(px+26),X(pz+i*7.6))}x.stroke();x.strokeStyle='#c8a42c';x.lineWidth=.7*k;x.strokeRect(X(px-25),X(pz-25),50*k,50*k);
    if(b.dead){const g=x.createRadialGradient(X(px),X(pz),2,X(px),X(pz),30*k);g.addColorStop(0,'rgba(8,7,6,.95)');g.addColorStop(.6,'rgba(14,12,10,.75)');g.addColorStop(1,'rgba(14,12,10,0)');x.fillStyle=g;x.fillRect(X(px-34),X(pz-34),68*k,68*k)}}}
