// ===== 바다 모드: 섬 기지 대신 항공모함 함대. 배 하나하나가 건물 자리를 맡는다 =====
// hw, hl: 선체 반폭과 반길이, dk: 갑판 높이(여기에 부딪히면 땅처럼 터진다), my: 포구 높이
const SDEF={
  hq:{n:'항공모함',ic:'★',cost:0,up:1000,hp:7000,h:26,r:60,hw:38,hl:178,dk:22,max:1,d:'가라앉으면 패배합니다. 호위함, 구축함, 레이저 순양함이 떠 있으면 한 척마다 받는 피해가 8%씩, 최대 40% 줄어듭니다. 한꺼번에 큰 피해를 받으면 장갑이 잠시 버팁니다. 레벨을 올리면 튼튼해지고 함선을 더 거느릴 수 있습니다.'},
  hangar:{n:'경항공모함',ic:'✈',cost:700,up:500,hp:700,h:18,r:40,hw:17,hl:94,dk:14,max:2,d:'함께 싸우는 편대기가 늘어납니다. 레벨마다 한 대씩 더 출격합니다.'},
  aaa:{n:'호위함',ic:'╬',cost:350,up:270,hp:430,h:17,r:26,hw:8,hl:60,dk:7,my:12,max:6,d:'가까운 적기를 함포로 빠르게 쏩니다.'},
  sam:{n:'구축함',ic:'▲',cost:600,up:430,hp:460,h:20,r:30,hw:10,hl:75,dk:8,my:15,max:6,d:'먼 거리의 적기에게 유도 미사일을 쏩니다.'},
  laser:{n:'레이저 순양함',ic:'✦',cost:850,up:560,hp:500,h:24,r:34,hw:11,hl:82,dk:9,my:27,max:3,d:'날아오는 미사일을 요격하고 가까운 적기를 태웁니다.'},
  refinery:{n:'유조선',ic:'$',cost:450,up:360,hp:460,h:14,r:34,hw:13,hl:84,dk:9,max:4,d:'전투 중 골드를 계속 벌어 줍니다.'},
  depot:{n:'보급함',ic:'■',cost:450,up:330,hp:460,h:16,r:32,hw:12,hl:78,dk:9,max:3,d:'전투기에 싣는 미사일과 폭탄이 늘어납니다.'},
  repair:{n:'공작함',ic:'✚',cost:500,up:360,hp:460,h:16,r:32,hw:12,hl:78,dk:9,max:2,d:'부서진 함선을 자동으로 고칩니다.'}};
const DEF=t=>(G.sea?SDEF:BDEF)[t];
// 호위: 떠 있는 전투함 한 척마다 항공모함이 받는 피해가 줄어든다. 양쪽 편 모두 같다
const escorts=B=>B.list.filter(b=>!b.dead&&(b.t==='aaa'||b.t==='sam'||b.t==='laser')).length,screenOf=B=>Math.min(.4,escorts(B)*.08);
// 장갑: 항공모함이 짧은 시간에 체력 20%를 넘게 잃으면 나머지는 4분의 1만 먹힌다. 13초쯤이면 풀린다
function armorOf(b,d,by){const m=b.max*.2;b.rc=Math.max(0,(b.rc||0)-(G.t-(b.rt||0))*b.max*.015);b.rt=G.t;const r=Math.max(0,m-b.rc);if(d>r){d=r+(d-r)*.25;if(by&&by.player&&!(G.arT>G.t)){G.arT=G.t+20;msg('장갑이 버티는 중. 잠시 뒤에 다시 공격하세요','#ffb27a',4)}}b.rc+=d;return d}
// 적 항공모함은 작전이 오를수록 더 단단해진다. 내 폭탄도 그만큼 세지기 때문이다
const hqGrow=()=>G.pvp?1:.6+.05*(G.stg-1);
const DEFAULT_FLEET=[['hq',0,0,1],['aaa',-1,-1,1],['sam',1,-1,1],['refinery',1,1,1]];
// 같은 조건 대전의 함대
const SFAIR=[['hq',0,0,2],['hangar',-1,1,2],['aaa',-1,-1,2],['aaa',2,0,2],['sam',1,-1,2],['sam',-2,0,1],['laser',1,0,1],['refinery',1,1,2],['depot',-2,1,1],['repair',2,1,1]];
function enemyFleet(n){const r=mulberry(n*131+7),o=[['hq',0,0,1+Math.min(2,n/5|0)],['aaa',1,-1,1],['refinery',-1,1,1]],free=[];for(const x of[-3,-2,-1,1,2,3])for(const z of[-1,0,1])if(!o.some(a=>a[1]===x&&a[2]===z))free.push([x,z,Math.abs(x)+r()*1.6]);free.sort((a,b)=>a[2]-b[2]);
  ['sam','aaa','depot','hangar','sam','refinery','laser','aaa','repair','sam','aaa','hangar','laser','sam','aaa'].slice(0,Math.round(n*.8)).forEach((t,i)=>free[i]&&o.push([t,free[i][0],free[i][1],1+Math.min(2,(n+r()*3)/7|0)]));return o}
// 자리: 항모 양옆으로 세 줄씩, 뒤로 갈수록 처지는 쐐기 대형
const cellPos=(x,z)=>!G.sea?[x*CELL,z*CELL]:x?[x*85+Math.sign(x)*30,z*205+Math.abs(x)*18-18]:[0,0];
function cellOf(lx,lz){if(!G.sea)return{gx:Math.round(lx/CELL),gz:Math.round(lz/CELL)};const a=Math.abs(lx);if(a<72)return{gx:0,gz:Math.abs(lz)<190?0:9};const n=Math.max(1,Math.round((a-30)/85));return{gx:Math.sign(lx)*n,gz:Math.round((lz-n*18+18)/205)||0}}
// 선체에 맞았나, 선체에서 얼마나 떨어졌나 (건물은 둥글게 잰다)
const inB=(q,x,z,k=1)=>q.D.hw?Math.abs(x-q.gp.x)<q.D.hw&&Math.abs(z-q.gp.z)<q.D.hl:Math.hypot(x-q.gp.x,z-q.gp.z)<q.r*k;
const offB=(q,x,z)=>q.D.hw?Math.hypot(Math.max(0,Math.abs(x-q.gp.x)-q.D.hw),Math.max(0,Math.abs(z-q.gp.z)-q.D.hl)):Math.hypot(x-q.gp.x,z-q.gp.z);
function deckAt(x,z){for(const B of G.bases)if(Math.abs(x-B.c.x)<330&&Math.abs(z-B.c.z)<345)for(const b of B.list)if(!b.dead&&Math.abs(x-b.gp.x)<b.D.hw&&Math.abs(z-b.gp.z)<b.D.hl)return b.D.dk;return null}
const TK0=()=>G.sea?128:440; // 출발 자리
// 말 바꾸기: 같은 안내문을 바다에서는 배 이름으로
const seaT=(s,v=G.sea)=>!v?s:String(s).replace(/사령부(가|를|는|로)?/g,(m,j)=>'항공모함'+({가:'이',를:'을',는:'은',로:'으로'}[j]||'')).replace(/건물/g,'함선').replace(/기지(에 착륙| 근처| 위| 버튼)/g,(m,a)=>a===' 버튼'?m:'항공모함'+a).replace(/기지로 돌아가/g,'항공모함으로 돌아가').replace(/기지에서 보급/g,'항공모함에서 보급').replace(/기지(?! 버튼)/g,'함대').replace(/착륙/g,'착함').replace(/파괴/g,'격침').replace(/(\d)개 격침/,'$1척 격침').replace(/다시 지었습니다/,'새로 불러왔습니다');

// ---- 세계 바꾸기: 섬 지도와 바다 지도를 따로 들고 있다 ----
const SEAISLES=[{x:-4300,z:300,r:1000,pk:340,s:11},{x:4700,z:-900,r:1150,pk:430,s:12},{x:1750,z:350,r:330,pk:95,s:13},{x:-1900,z:-800,r:300,pk:80,s:14},{x:-6400,z:-5400,r:1200,pk:420,s:15},{x:6500,z:5200,r:1250,pk:460,s:16}];
const WORLDS=[];
function makeWorld(v){const g=new THREE.Group;buildHeight();buildTerrain(g);buildTrees(g);G.scene.add(g);return WORLDS[+v]={hm:HM,tx:U.uHeight.value,g,tr:treeCells}}
function setSea(v){v=!!v;if(!!G.sea===v)return;clearSky();for(const B of G.bases)B.clear();G.sea=v;WORLDS.forEach(w=>w&&(w.g.visible=false));const w=WORLDS[+v]||makeWorld(v);HM=w.hm;U.uHeight.value=w.tx;treeCells=w.tr;w.g.visible=true;G.pk=null;UI.sel=UI.place=null;$('#b-bar').innerHTML=''}

// ---- 배 모델. 뱃머리는 -z ----
const HUL=0x7f8a91,SUP=0x929ca2,DEK=0x474e54,BLK=0x1d2124,HRED=0x6d2a22,YEL=0xb9a13a;
function frus(k,x,y,z,w,h,d,c,tx=.82,tz=.82,sz=0){const g=new THREE.BoxGeometry(w,h,d),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setXYZ(i,p.getX(i)*tx,p.getY(i),p.getZ(i)*tz+sz);g.computeVertexNormals();return k.add(g,x,y+h/2,z,c)}
function hull(k,L,B,D,o={}){const c=o.c||HUL,rk=o.rake??L*.05,sh=o.sheer??.28,
  ww=t=>B/2*(.82+.18*sstep(0,.16,t))*(t<.58?1:Math.max(.012,1-Math.pow((t-.58)/.42,1.75))),wd=t=>B/2*(.94+.06*sstep(0,.1,t))*(t<.7?1:Math.max(.03,1-Math.pow((t-.7)/.3,2.3))),top=t=>D*(1+sh*Math.pow(sstep(.6,1,t),1.4));
  const P=(t,s,y)=>{const f=sat(y/top(t)),w=y<0?ww(t)*(1+y*.03):lerp(ww(t),wd(t),Math.pow(f,1.25));return[s*w,y,L/2-t*L-rk*f*sstep(.8,1,t)]};
  for(const s of[-1,1])for(const[a,b,q,n]of[[-5,0,HRED,1],[0,1,BLK,1],[1,0,c,4]]){const g=new Geo;g.grid(34,n,(u,v)=>P(u,s,b?lerp(a,b,v):q===c?lerp(a,top(u),v):lerp(a,b,v)));k.add(g.build(),0,0,0,q)}
  const dk=new Geo;dk.grid(34,2,(u,v)=>{const p=P(u,1,top(u));return[p[0]*(v*2-1),p[1],p[2]]});k.add(dk.build(),0,0,0,o.dk||DEK);
  const tr=new Geo;tr.grid(2,4,(u,v)=>{const y=lerp(-5,D,v),p=P(0,1,y);return[p[0]*(u*2-1),y,p[2]]});k.add(tr.build(),0,0,0,c);
  // 뱃전 난간과 닻
  for(const s of[-1,1]){for(let i=1;i<26;i++){const p=P(i/27,s,top(i/27));k.box(p[0]*.97,p[1],p[2],.12,1.1,.12,0xa9b0b3)}const r=new Geo;r.grid(26,1,(u,v)=>{const t=u*.96,p=P(t,s,top(t));return[p[0]*.97,p[1]+1+v*.1,p[2]]});k.add(r.build(),0,0,0,0xa9b0b3);const a=P(.9,s,top(.9)*.62);k.box(a[0],a[1],a[2],.8,1.6,1.4,BLK)}}
function mast(k,x,y,z,h,c=SUP){k.cyl(x,y,z,.85,h,c,.35,8);for(const[f,w]of[[.45,7],[.68,5.4],[.86,3.4]])k.box(x,y+h*f,z,w,.3,.5,c).box(x-w/2,y+h*f,z,.25,1.3,.25,c).box(x+w/2,y+h*f,z,.25,1.3,.25,c);k.box(x,y+h*.55,z-1.2,3.6,1.6,.6,0x525b60).cyl(x,y+h,z,.1,4.5,c,.05,5).dome(x,y+h*.75,z-1,.9,WHT,1)}
function spy(k,x,y,z,r,ry){const g=new THREE.CylinderGeometry(r,r,.3,8);g.rotateX(Math.PI/2);k.add(g,x,y,z,0x5a646a,0,ry)}
function ciws(k,x,y,z,f=-1){k.cyl(x,y,z,1.3,1.2,SUP,1.1,12).box(x,y+1.2,z,1.5,1.4,1.7,SUP).cyl(x,y+2.6,z,.8,1.9,WHT,.75,14).dome(x,y+4.5,z,.75,WHT).pipe(x,y+2,z+f*2,2.6,.2,BLK,'z')}
function heli(k,y,z,w){k.box(0,y,z,w,.12,w*1.1,0x3a4045);const T=new THREE.RingGeometry(w*.31,w*.35,28);T.rotateX(-Math.PI/2);k.add(T,0,y+.16,z,WHT);for(const s of[-1,1])k.box(s*w*.12,y+.1,z,.5,.08,w*.34,WHT);k.box(0,y+.1,z,w*.24,.08,.5,WHT)}
function crane(k,x,y,z,h,a=.6){k.cyl(x,y,z,.9,h,YEL,.7,8);const g=new THREE.BoxGeometry(.7,.7,h*1.15);g.translate(0,0,-h*.57);g.rotateX(a);k.add(g,x,y+h*.86,z,YEL);k.box(x,y+h*.7,z+.6,2.4,2.4,2.4,YEL).cyl(x,y+h+h*.3,z-h*.9,.08,h*.5,BLK,.08,4)}
const SGEO={};
function sGeo(t){if(SGEO[t])return SGEO[t];const k=new Kit,h=new Kit;let head=null,hy=0,hz=0;
  if(t==='sam'||t==='laser'){const z=t==='laser',L=z?166:152,D=z?9:8,B=z?22:20;hull(k,L,B,D);
    frus(k,0,D,-18,B*.84,8,32,SUP,.86,.86);frus(k,0,D+8,-20,B*.66,5,22,SUP,.84,.86);k.win(0,D+10.2,-30.4,B*.5,1.5,9).win(0,D+10.2,-9.6,B*.5,1.5,7);for(const s of[-1,1]){k.win(s*B*.315,D+10.2,-20,15,1.5,6,0x1a3240,'z');spy(k,s*B*.34,D+4.6,-31.6,2.5,-s*.45);spy(k,s*B*.34,D+4.6,-4.4,2.5,s*.45+Math.PI);ciws(k,s*B*.3,D+8,-3)}
    k.box(0,D+13,-20,B*.46,.6,14,DEK);mast(k,0,D+13,-13,17);frus(k,0,D,9,10,11,10,SUP,.7,.75);k.box(0,D+11,9,6.4,1,6.8,BLK);frus(k,0,D,31,B*.74,7,25,SUP,.9,.9);frus(k,0,D+7,26,8,7,9,SUP,.7,.75);k.box(0,D+14,26,5,.9,6,BLK);k.cyl(0,D+7,38,1.6,2.4,SUP,1.2,10).dome(0,D+9.4,38,1.8,WHT,.7);
    k.box(0,D,-41,B*.42,.7,11,0x3b4247);for(let i=0;i<4;i++)for(let j=0;j<6;j++)k.box(-3+i*2,D+.7,-45.6+j*1.8,1.5,.1,1.4,0x59636a);heli(k,D+.1,L/2-16,B*.82);
    for(const s of[-1,1]){k.box(s*(B/2-2.4),D,14,2,1.8,7,0x3a3f43).pipe(s*(B/2-1.6),D+1.3,-2,5,.35,WHT,'z').pipe(s*(B/2-1.6),D+1.3,22,5,.35,WHT,'z');for(let i=0;i<5;i++)k.pipe(s*(B/2-1.4),D+.8,-12+i*2.2,1.4,.5,WHT,'z')}
    k.cyl(0,D+1,-L/2+20,2.8,.8,DKS,2.6,14);frus(k,0,D+1.8,-L/2+20,4.6,3.2,6,SUP,.7,.75);k.pipe(0,D+3.4,-L/2+13.5,8,.24,BLK,'z');
    if(z){h.cyl(0,0,0,3,1.2,DKS,2.8,14).box(-2.6,1,0,.9,4.6,2.8,SUP).box(2.6,1,0,.9,4.6,2.8,SUP).pipe(0,4.2,-.6,7,1.6,0x39454d,'z').pipe(0,4.2,-4.2,.6,1.9,WHT,'z').pipe(0,4.2,-4.6,.1,1.35,0x59c8ff,'z');hy=D+14;hz=26}
    else{h.cyl(0,0,0,2.2,1.2,DKS,2.2,14);for(const x of[-1.5,1.5]){const G=new THREE.BoxGeometry(2.4,2.2,7.5);G.rotateX(.5);h.add(G,x,3.2,0,SUP);const E=new THREE.CylinderGeometry(.8,.8,.2,12);E.rotateX(Math.PI/2+.5);h.add(E,x,3.2+Math.sin(.5)*3.8,-Math.cos(.5)*3.8,WHT)}hy=D+7;hz=20}head=h;
  }else if(t==='aaa'){const D=7;hull(k,122,16,D);frus(k,0,D,-12,13,7,24,SUP,.82,.84);frus(k,0,D+7,-15,9.4,4.4,14,SUP,.84,.84);k.win(0,D+8.8,-21.8,7.4,1.4,7);for(const s of[-1,1])k.win(s*4.5,D+8.8,-15,10,1.4,5,0x1a3240,'z');mast(k,0,D+11.4,-10,14);frus(k,0,D,12,8,9,9,SUP,.7,.75);k.box(0,D+9,12,5,.9,6,BLK);frus(k,0,D,28,11.4,6,14,SUP,.92,.92);ciws(k,0,D+6,29,1);heli(k,D+.1,48,12.6);for(const s of[-1,1])k.box(s*5.8,D,2,1.8,1.6,6,0x3a3f43).pipe(s*6.4,D+1.2,20,4,.35,WHT,'z');k.box(0,D,-28,5,.6,5,0x3b4247);
    h.cyl(0,0,0,2.7,1,DKS,2.5,16);frus(h,0,1,0,4.8,3,5.6,SUP,.66,.7);for(const s of[-.5,.5])h.pipe(s,2.6,-5.6,7.5,.2,BLK,'z');hy=D+.5;hz=-39;head=h;
  }else if(t==='refinery'){const D=9;hull(k,170,26,D,{c:0x59666e,dk:0x6e3a30,sheer:.4});frus(k,0,D,60,22,5,22,WHT,1,1);frus(k,0,D+5,61,18,8,14,WHT,.94,.9);k.win(0,D+10,54.4,15,1.5,9).win(0,D+6.4,54,15,1.3,9);k.box(0,D+13,60,22,.8,6,WHT);frus(k,0,D+5,73,6,12,6,0x2e556b,.8,.8);k.box(0,D+17,73,4.4,1,4.4,BLK);mast(k,0,D+13.8,60,9,WHT);
    for(let i=0;i<5;i++){const z=-52+i*22;for(const s of[-1,1])k.cyl(s*7,D,z,4.4,2.4,0x8f5148,4,20).dome(s*7,D+2.4,z,4,0x8f5148,.35);k.box(0,D,z+11,22,1.2,.5,0xa9a79e)}for(const x of[-1.6,0,1.6])k.pipe(x,D+3.2,-8,112,.42,x?YEL:STEEL,'z');for(let i=0;i<9;i++)k.box(0,D,-60+i*13,5,2.9,.5,DKS);k.pipe(0,D+3.8,-4,22,.4,RED,'x').pipe(0,D+3.8,0,22,.4,YEL,'x');crane(k,0,D,4,11,.5);heli(k,D+.1,-68,9);
  }else if(t==='depot'||t==='repair'){const D=9,r=t==='repair';hull(k,158,24,D,{c:r?0x6f7c74:HUL});frus(k,0,D,r?46:52,19,9,r?22:16,SUP,.94,.92);frus(k,0,D+9,r?42:50,15,4.6,11,SUP,.9,.9);k.win(0,D+10.8,r?36.6:44.8,12,1.5,8);mast(k,0,D+13.6,r?43:51,11);frus(k,0,D+9,r?54:58,6,7,6,SUP,.8,.8);k.box(0,D+16,r?54:58,4.4,.9,4.4,BLK);heli(k,D+.1,r?68:70,11);
    if(r){frus(k,0,D,4,17,10,38,0x8c979d,.98,.98);k.box(0,D+10,4,17.6,.6,39,DKS).box(-4,D,-15.2,6,7,.4,BLK).box(4,D,-15.2,6,7,.4,BLK);crane(k,-6,D,-26,20,.35);crane(k,6,D,-46,16,.6);for(let i=0;i<5;i++)k.box(-5+i*2.4,D,-56,1.8,2.2,5,pick([RED,OLV,0x3c617c]))}
    else{const C=[RED,0x3c617c,OLV,0xb08a3c,0x6f787c];for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(let l=0;l<2+(i+j)%2;l++)k.box(-6.4+j*6.4,D+l*2.7,-44+i*22,5.8,2.6,13,C[(i*2+j+l*3)%5]);for(const z of[-32,-10,12]){for(const s of[-1,1])k.box(s*9.8,D,z,1.1,17,1.1,SUP);k.box(0,D+16,z,20.6,1.2,1.2,SUP).pipe(0,D+14,z,18,.1,BLK,'x')}}
  }else{const D=14;hull(k,188,27,D-2.4,{sheer:.05,rake:6});deckSlab(k,LDK,D-2.6,2.6);frus(k,13,D,6,6.4,7,26,SUP,.86,.9);frus(k,13,D+7,0,5,4,12,SUP,.86,.9);k.win(13,D+8.6,-5.8,3.8,1.4,4).win(10.6,D+8.6,0,9,1.4,6,0x1a3240,'z');mast(k,13,D+11,4,12);k.box(13,D+7,14,4,3.4,6,BLK);ciws(k,14,D,-30);ciws(k,-14,D,60,1)}
  return SGEO[t]={g:k.mesh(),h:head&&head.mesh(),hy,hz}}
// 비행갑판: 바깥선을 따라 두꺼운 판을 만들고, 위에는 그림을 붙인다
const CDK=[[-17,-182],[17,-182],[21,-152],[25,-100],[37,-66],[39,-20],[39,62],[36,112],[31,168],[28,182],[-20,182],[-27,166],[-37,122],[-40,40],[-40,-24],[-34,-74],[-23,-104],[-19,-152]];
const LDK=[[-8,-97],[10,-97],[15,-74],[17,-30],[17,60],[15,94],[-14,94],[-17,60],[-17,-40],[-14,-72]];
const shape=a=>{const s=new THREE.Shape;a.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));return s};
function deckSlab(k,a,y,h){const g=new THREE.ExtrudeGeometry(shape(a),{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);g.deleteAttribute('uv');k.add(g,0,y,0,0x5d676d)}
function deckPaint(a,y,num,small){const X=small?18:42,Z=small?99:184,k=small?8:8,[cv,x]=canvas(X*2*k,Z*2*k),r=mulberry(num.charCodeAt(0)),P=(u,v)=>[(u+X)*k,(v+Z)*k];x.fillStyle='#3d4246';x.fillRect(0,0,cv.width,cv.height);
  for(let i=0;i<2600;i++){x.fillStyle=`rgba(${r()<.55?'12,14,16':'150,156,160'},${r()*.07})`;x.fillRect(r()*cv.width,r()*cv.height,2+r()*26,3+r()*90)}
  const line=(p,c,w,d)=>{x.strokeStyle=c;x.lineWidth=w*k;x.setLineDash((d||[]).map(v=>v*k));x.beginPath();p.forEach(([u,v],i)=>{const q=P(u,v);i?x.lineTo(...q):x.moveTo(...q)});x.stroke();x.setLineDash([])},W='#dcdcd4',Y='#d6ad35';
  const txt=(t,u,v,s,a=0)=>{x.save();x.translate(...P(u,v));x.rotate(a);x.fillStyle=W;x.font=`bold ${s*k}px Arial`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,0);x.restore()};
  if(small){line([[-1.5,92],[-1.5,-95]],W,.5,[6,4]);line([[-9,92],[-9,-95]],Y,.35);line([[6,92],[6,-95]],Y,.35);for(const z of[-60,-25,10,45,75]){x.strokeStyle=W;x.lineWidth=.4*k;x.beginPath();x.arc(...P(-1.5,z),4.5*k,0,TAU);x.stroke()}txt(num,-1,-84,13)}
  else{// 비스듬한 착함 구역
    const q=(u,v)=>[-7+u+v*.157,50+v-u*.157];
    for(let i=0;i<150;i++){x.strokeStyle=`rgba(8,8,9,${r()*.16})`;x.lineWidth=(.4+r())*k;const u=(r()<.5?-3.4:3.4)+r()*3-1.5,v=20+r()*70;x.beginPath();x.moveTo(...P(...q(u,v)));x.lineTo(...P(...q(u+r()-.5,v-30-r()*80)));x.stroke()}
    line([q(-11.5,128),q(-11.5,-100)],W,.8);line([q(11.5,128),q(11.5,-100)],W,.8);line([q(0,128),q(0,-100)],W,.9,[9,6]);line([q(-12.6,128),q(-12.6,-100)],'#b8472c',.5,[5,5]);line([q(12.6,128),q(12.6,-100)],'#b8472c',.5,[5,5]);
    for(let i=0;i<4;i++){line([q(-14,96-i*12),q(14,96-i*12)],'#15181a',.45);line([q(-14,96.5-i*12),q(14,96.5-i*12)],'#9aa1a4',.12)}
    // 사출기 넷과 화염막이
    for(const[a,b,c,d]of[[-11,-176,-8,-72],[11,-176,14,-72],[-31,-64,-25,30],[-20,-74,-13,22]]){line([[a,b],[c,d]],'#1b1e20',1.5);line([[a,b],[c,d]],'#b6bcbe',.25);line([[a-2.4,b],[c-2.4,d]],Y,.22,[3,3]);line([[a+2.4,b],[c+2.4,d]],Y,.22,[3,3]);x.save();x.translate(...P(c,d+7));x.fillStyle='#2a2e31';x.fillRect(-6*k,-3*k,12*k,6*k);x.strokeStyle=Y;x.lineWidth=.3*k;x.strokeRect(-6*k,-3*k,12*k,6*k);x.restore()}
    for(const[u,v]of[[33,-42],[33,-4],[33,92],[-34,96]]){x.strokeStyle=Y;x.lineWidth=.4*k;x.strokeRect(...P(u-6.5,v-10),13*k,20*k);x.fillStyle='rgba(0,0,0,.13)';x.fillRect(...P(u-6.5,v-10),13*k,20*k)}
    line([[18,180],[21,60],[21,-60],[17,-100]],'#c4452c',.45,[3,2]);for(const z of[-120,-95,118,150])for(const u of[-2,24]){x.strokeStyle='rgba(220,220,212,.5)';x.lineWidth=.25*k;x.beginPath();x.arc(...P(u,z),3*k,0,TAU);x.stroke()}txt(num,0,-158,19)}
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const g=new THREE.ShapeGeometry(shape(a));g.rotateX(-Math.PI/2);const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+X)/(2*X),1-(p.getZ(i)+Z)/(2*Z));const m=new THREE.Mesh(g,stdMat({map:tx,roughness:.92,metalness:.02},true));m.position.y=y;return m}
function carrierGeo(){if(SGEO.hq)return SGEO.hq;const k=new Kit;hull(k,352,44,19.4,{sheer:0,rake:9,dk:BLK});deckSlab(k,CDK,19.4,2.6);
  // 갑판 아래로 이어지는 뱃전과 격납고 문
  for(const s of[-1,1]){for(const[z,d]of[[-40,44],[20,52],[96,46]]){const g=new THREE.BoxGeometry(15,9,d),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setX(i,-s*7.5);g.computeVertexNormals();k.add(g,s*29.5,15,z,HUL)}for(const z of[-42,-4,92])if(s>0||z>90)k.box(s*37.2,11,z,.5,7.6,18,BLK);for(let i=0;i<30;i++)k.box(s*(21.9-(i<4?3:0)-(i>23?(i-23)*1.9:0)),13.4,150-i*10.4,.3,1.1,1.6,0x20272c);k.box(s*38.6,17.6,60,3,.5,46,DEK).box(s*38.6,17.6,-30,3,.5,34,DEK)}
  // 함교
  const I=31,D=22;frus(k,I,D,16,11,9,38,SUP,.94,.94);frus(k,I,D+9,12,10,5,26,SUP,.92,.92);frus(k,I,D+14,9,10.6,5,18,SUP,.88,.9);k.win(I,D+15.8,.2,8,1.7,7).win(I-4.9,D+15.8,9,15,1.7,9,0x1a3240,'z').win(I+4.9,D+15.8,9,15,1.7,9,0x1a3240,'z').win(I-5.1,D+11,12,20,1.5,10,0x1a3240,'z').win(I,D+11,-.8,7,1.5,6);k.box(I,D+19,9,11.4,.6,19,DEK).rail(I,D+19.5,9,10.8,18);
  for(const s of[-1,1]){spy(k,I+s*3,D+5,-2.7,2,-s*.3);spy(k,I+s*2.6,D+5,34.6,2,Math.PI+s*.3)}mast(k,I,D+19.6,12,21);k.box(I,D+19.6,4,5,3,4,SUP);const R=new Geo;R.grid(14,5,(a,b)=>{const u=(a*2-1)*5.4,v=(b*2-1)*2;return[u,v,-1.7*(u*u/29)]});k.add(R.build(),I,D+25.4,4,WHT);k.box(I,D+22.6,4,.8,2.4,.8,DKS).dome(I-2.4,D+14,28,2.2,WHT,.7).dome(I+2.4,D+14,28,2.2,WHT,.7).box(I,D+9,32,6,6,5,BLK);
  for(const[x,z,f]of[[35,-58,-1],[-31,-70,-1],[29,172,1],[-22,176,1]])ciws(k,x,D,z,f);for(let i=0;i<7;i++)k.box(27+(i%3)*2.6,D,42+(i/3|0)*4,1.8,1.3,2.8,[YEL,0x5d666b,WHT][i%3]);for(let i=0;i<5;i++)k.cyl(-36+i*.5,D,130+i*8,.12,4,STEEL,.06,5);crane(k,34,D,52,9,.45);
  return SGEO.hq={g:k.mesh()}}
let matE;
function makeShip(t,side){matB=matB||stdMat({vertexColors:true,roughness:.78,metalness:.08,side:THREE.DoubleSide},true);matE=matE||stdMat({vertexColors:true,color:0xd2bfae,roughness:.8,metalness:.08,side:THREE.DoubleSide},true);const M=side?matE:matB,S=t==='hq'?carrierGeo():sGeo(t),o=new THREE.Group,s=o.sh=new THREE.Group,D=SDEF[t];o.add(s);s.add(new THREE.Mesh(S.g,M));
  if(S.h){const h=o.head=new THREE.Mesh(S.h,M);h.position.set(0,S.hy,S.hz);s.add(h)}
  if(t==='hq'||t==='hangar'){const K=t+side;deckPaint.c=deckPaint.c||{};const m=deckPaint.c[K]=deckPaint.c[K]||(t==='hq'?deckPaint(CDK,22.04,side?'13':'77'):deckPaint(LDK,14.04,side?'8':'5',1));s.add(m.clone());
    for(const[x,z,a]of t==='hq'?[[29,70,1.25],[29.5,88,1.25],[29,106,1.25],[27.5,124,1.25],[-30,62,-1.9],[-30,82,-1.9]]:[[-11,30,-2.2],[-11,48,-2.2]]){const j=makeJet(side?'enemy':'ally');for(const f of j.flames)f.visible=false;j.position.set(x,D.dk+2,z);j.rotation.y=a;s.add(j)}}
  s.traverse(m=>m.layers.enable(3));o.wk=wake(D);o.add(o.wk);return o}
// 물살: 선체 둘레 거품, 뱃머리에서 벌어지는 물결, 뒤로 길게 남는 항적
const FS_WAKE=`varying vec2 vL;varying vec3 vWP;uniform vec2 uS;uniform float uA;uniform sampler2D uNoise;${GL_COMMON}
void main(){float x=abs(vL.x),z=vL.y,L=uS.y,B=uS.x;vec2 q=vec2(vL.x,z-uTime*6.);float n=texture2D(uNoise,q/26.).g*.55+texture2D(uNoise,q.yx/9.).b*.5;float m=texture2D(uNoise,q/70.).g;
 float t=clamp((L-z)/(2.*L),0.,1.);float hw=B*(.82+.18*smoothstep(0.,.16,t))*(t<.58?1.:max(0.,1.-pow((t-.58)/.42,1.75)));
 float in1=step(-L,z)*step(z,L),d=z+L;float f=in1*exp(-max(x-hw,0.)/3.2)*(.35+.65*smoothstep(1.2*L,0.,d));
 float ln=B*.35+max(d,0.)*.20;f+=step(0.,d)*exp(-pow((x-ln)/(2.2+d*.035),2.))*exp(-d/(L*1.5))*.95;
 float s=z-L;f+=step(0.,s)*smoothstep(1.,.55,x/(B*.95+s*.05))*exp(-s/(L*1.5))*.9;
 float a=clamp(f*smoothstep(.30,.78,n*.75+m*.35+f*.22),0.,1.)*uA*smoothstep(uS.y*4.6,uS.y*3.,z);if(a<.01)discard;
 vec3 c=vec3(.80)*(uSunCol*max(uSunDir.y,.15)*cloudShade(vWP)*.42+uAmb*.75);gl_FragColor=vec4(aerial(c,vWP,cameraPosition),a);}`;
function wake(D){const L=D.hl,B=D.hw>30?22:D.hw,w=B*2+L*1.5,g=new THREE.PlaneGeometry(w,L*6,1,1);g.rotateX(-Math.PI/2);g.translate(0,0,L*1.7);const m=shMat('varying vec2 vL;varying vec3 vWP;void main(){vL=position.xz;vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',FS_WAKE,{uS:{value:new THREE.Vector2(B,L)},uA:{value:1}},{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-40});const o=new THREE.Mesh(g,m);o.position.y=.5;o.renderOrder=3;return o}

// ---- 움직임: 두 함대는 천천히 다가가고, 침몰하는 배는 기울며 가라앉는다 ----
const fleetOff=()=>G.war?Math.min(1900,(G.wt||0)*5):0;
function moveFleet(B,dt){const z=B.dir*(4600-fleetOff()),d=G.war?(z-B.c.z)*Math.min(1,dt*2):z-B.c.z;if(Math.abs(d)>1e-4){B.c.z+=d;B.g.position.z=B.c.z-B.dir*4600;for(const b of B.list)if(!b.u){b.gp.z+=d;b.pos.z+=d}B.shCam();if(B===G.bases[0]&&G.mode==='base')CAMB.z+=d}
  for(const b of B.list)if(!b.u)shipMove(b,dt)}
function shipMove(b,dt){{const s=b.o.sh;if(!s)return;if(!b.dead){if(b.t!=='hq'){s.rotation.z=Math.sin(G.t*.55+b.gx*2+b.gz)*.012;s.rotation.x=Math.sin(G.t*.42+b.gx+b.gz*3)*.006}return}
    if(!b.o.visible)return;const q=b.snk+=dt,T=b.t==='hq'?26:15,u=q/T,w=b.gx*7+b.gz*3&1?1:-1;s.rotation.z=w*.55*sstep(0,.9,u);s.rotation.x=(b.gz>=0?-1:1)*.16*sstep(.15,1,u);s.position.y=-Math.pow(u,1.7)*(b.D.dk+(b.t==='hq'?60:34));b.o.wk.material.uniforms.uA.value=Math.max(0,1-u*5);
    if(rnd()<dt*9){const z=rnd(-.8,.8)*b.D.hl;puff({x:b.gp.x+rnd(-1,1)*b.D.hw,y:1,z:b.gp.z+z,vy:rnd(4,12),s:3,ds:10,life:rnd(1,2.2),a:.5,c:[.8,.86,.9],buo:-6})}if(u>=1){b.o.visible=false}}}
function shipBoom(b){const n=b.t==='hq'?13:5;explode(b.gp.clone().setY(b.D.dk+2),2.1,true);for(let i=0;i<n;i++)G.later.push({t:.25+i*(b.t==='hq'?.5:.3)+rnd(.2),f:()=>explode(b.gp.clone().add(new V3(rnd(-.8,.8)*b.D.hw,b.D.dk*rnd(.5,1.1),rnd(-.85,.85)*b.D.hl)),rnd(1,b.t==='hq'?2.4:1.5),true)})}
// 항공모함이 가라앉는 장면을 옆에서 보여 준다
const sinkView=()=>G.sea&&G.over&&G.over.sh;
function sinkCam(c){const b=G.over.sh,a=G.over.ca+(G.t-G.over.t0)*.05;c.position.set(b.gp.x+Math.sin(a)*330,85,b.gp.z+Math.cos(a)*330);c.up.set(0,1,0);c.lookAt(b.gp.x,14,b.gp.z)}
// 기지 화면에서 빈자리 표시
let slotG=null;
function drawSlots(gh){const B=G.bases[0],on=G.sea&&G.mode==='base'&&UI.place;if(!on){if(slotG)slotG.visible=false;return}if(!slotG){slotG=new THREE.Group;const m=()=>new THREE.MeshBasicMaterial({color:0x35f0a0,transparent:true,opacity:.3,depthWrite:false,fog:false});for(const x of[-3,-2,-1,1,2,3])for(const z of[-1,0,1]){const q=new THREE.Mesh(new THREE.PlaneGeometry(44,180),m()),e=new THREE.LineSegments(new THREE.EdgesGeometry(q.geometry),new THREE.LineBasicMaterial({color:0x8dffcf,fog:false}));q.add(e);q.rotation.x=-Math.PI/2;q.userData=[x,z];q.renderOrder=4;e.renderOrder=5;slotG.add(q)}G.scene.add(slotG)}
  slotG.visible=true;for(const q of slotG.children){const[x,z]=q.userData,p=cellPos(x,z),b=B.at(x,z);q.position.set(B.c.x+p[0]*B.dir,2,B.c.z+p[1]*B.dir);q.visible=!b;q.material.opacity=gh&&gh.gx===x&&gh.gz===z?.65:.22}}
