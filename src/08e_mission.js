// ===== 작전: 목표가 서로 다른 임무들과 난이도 셋 =====
// eh 적 체력, ed 적 공격력, df 적 솜씨, e 더 나오는 적기, pm 내게 쏘는 미사일 간격, lives 쓸 수 있는 기체 수(0이면 제한 없음)
const DIFS=[{n:'쉬움',eh:1,ed:1,df:0,e:0,pm:1,pay:.8,lives:0,d:'적이 적고 약합니다. 격추당해도 계속 다시 출격합니다'},
  {n:'보통',eh:1.25,ed:1.35,df:2,e:1,pm:.85,pay:1.2,lives:5,d:'적이 늘고 더 아프게 쏩니다. 기체는 5대뿐입니다'},
  {n:'어려움',eh:1.6,ed:1.75,df:5,e:2,pm:.7,pay:2,lives:3,d:'적 에이스와 대규모 편대가 나옵니다. 기체는 3대뿐입니다'}];
G.op='raid';G.dif=0;
const DF=()=>G.pvp?DIFS[0]:DIFS[G.dif||0],by3=(a,b,c)=>[a,b,c][G.dif||0];
const opHq=()=>G.pvp||G.op==='raid'||G.op==='nuke';
const PRIV=['김하늘','박도윤','이준서','최유진','정다온','강민재','윤서호','임지우','한결','오세빈'];

// ---- 전장에 놓는 것: 배, 발사대, 사람. 건물 목록에 끼워 두면 무기·표적·레이더가 그대로 통한다 ----
function addUnit(side,t,D,pos,o,x={}){const B=G.bases[side];G.uid=(G.uid||0)+1;const b={isB:true,u:true,t,D:{cost:0,ic:'',d:'',...D},gx:900+G.uid,gz:0,l:1,base:B,side,o,pos:pos.clone(),gp:pos.clone(),dead:false,cd:rnd(2,6),yaw:0,sm:0,r:D.r,h:D.h,...x};b.pos.y+=D.h*.4;b.max=b.hp=D.hp*(side?G.ehp:1);o.position.copy(b.gp);G.scene.add(o);B.list.push(b);B.nu=(B.nu||0)+1;return b}
const addShip=(t,pos,h,n,hp)=>{const o=makeShip(t,1);o.rotation.y=h;return addUnit(1,t,{...SDEF[t],n,hp},pos.setY(0),o,{ship:true,hd:h})};
function unitStep(dt){for(const B of G.bases)if(B.nu)for(const b of B.list)if(b.u&&b.ship){if(!b.dead&&b.way&&G.war){const w=b.way[b.wi],dx=w[0]-b.gp.x,dz=w[1]-b.gp.z;if(Math.hypot(dx,dz)<160&&b.wi<b.way.length-1)b.wi++;b.hd+=clamp(wrapA(Math.atan2(-dx,-dz)-b.hd),-.09*dt,.09*dt);const s=b.sp*dt;b.gp.x-=Math.sin(b.hd)*s;b.gp.z-=Math.cos(b.hd)*s;b.pos.x=b.gp.x;b.pos.z=b.gp.z;b.o.position.copy(b.gp);b.o.rotation.y=b.hd}shipMove(b,dt)}}
// 섬 위에서 평평하고 낮은 자리를 찾는다
function landSpot(x0,z0,R,seed=1,h0=5,h1=60){const r=mulberry(seed);let b=null,bs=1e9;for(let i=0;i<260;i++){const a=r()*TAU,d=Math.sqrt(r())*R,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d,h=terH(x,z);if(h<h0||h>h1)continue;const s=Math.abs(terH(x+14,z)-h)+Math.abs(terH(x-14,z)-h)+Math.abs(terH(x,z+14)-h)+Math.abs(terH(x,z-14)-h)+h*.03;if(s<bs){bs=s;b=new V3(x,h,z)}}return b||new V3(x0,Math.max(0,terH(x0,z0)),z0)}
const isles=()=>G.sea?SEAISLES:ISLES;

// ---- 사람과 발사대 모델 ----
function manMesh(sea){const k=new Kit,G2=0x55603f,S=0xd9a77c;for(const s of[-1,1])k.box(s*.28,0,0,.36,1.3,.42,0x3c4530).box(s*.28,0,-.14,.4,.24,.66,0x1d1a17);k.box(0,1.3,0,1.05,1.25,.6,G2).box(0,1.5,.42,.8,.95,.34,0x3f4a33).cyl(0,2.55,0,.18,.16,S,.18,8).dome(0,2.95,0,.31,S,1).dome(0,3.02,0,.4,0x4a5538,.55);
  {const a=new THREE.BoxGeometry(.28,1.2,.3);a.translate(0,.55,0);a.rotateZ(-.5);k.add(a,.6,2.3,0,G2);const b=new THREE.BoxGeometry(.28,1.1,.3);b.translate(0,-.5,0);b.rotateZ(-.35);k.add(b,-.6,2.4,0,G2);k.cyl(1.12,3.3,0,.09,.5,0xd8482c,.09,6)}
  const o=new THREE.Group,m=new THREE.Mesh(k.mesh(),matK());o.add(m);m.scale.setScalar(1.7);if(sea){const q=new Kit,T=new THREE.TorusGeometry(3.4,.75,10,28);T.rotateX(Math.PI/2);q.add(T,0,.5,0,0xe0662f);q.cyl(0,.2,0,3.2,.3,0x2c3236,3.2,24);o.add(new THREE.Mesh(q.mesh(),matK()));m.position.y=.5}else{const q=new Kit;for(let i=0;i<9;i++){const a=i/9*TAU;q.box(Math.cos(a)*5.6,0,Math.sin(a)*5.6,3,1.1,1.2,0x8d8062,-a+Math.PI/2)}o.add(new THREE.Mesh(q.mesh(),matK()))}return o}
function matK(){return matB=matB||stdMat({vertexColors:true,roughness:.78,metalness:.08,side:THREE.DoubleSide},true)}
function siloMesh(){const k=new Kit,h=new Kit,C=0x4f5641;k.cyl(0,-3,0,17,3.4,CONC,16,10).box(0,1.2,0,5.4,1.6,21,C).box(0,2.8,-8.4,5.4,3.4,4.4,C).box(0,4.2,-10.7,4.6,1.4,.2,0x1a3240);for(const z of[-8,-4.6,3,6,9])for(const s of[-1,1]){const w=new THREE.CylinderGeometry(1.15,1.15,.9,14);w.rotateZ(Math.PI/2);k.add(w,s*2.7,1.2,z,0x1c1d1e)}k.box(-11,0,6,5,3.2,9,OLV).box(11,0,-4,4,2.6,6,OLV).cyl(11,0,8,.2,9,STEEL,.1,6);for(let i=0;i<12;i++){const a=i/12*TAU;k.box(Math.cos(a)*15.5,0,Math.sin(a)*15.5,6,2,1.6,0x8d8062,-a+Math.PI/2)}
  h.pipe(0,0,-8.5,17,1.25,0xdad8cf,'z').pipe(0,0,-9,1,1.3,RED,'z').pipe(0,0,-3,1,1.3,RED,'z');{const c=new THREE.ConeGeometry(1.25,4.2,18);c.rotateX(-Math.PI/2);h.add(c,0,0,-19.1,0x9c2f22)}for(const a of[0,1,2,3]){const b=new THREE.BoxGeometry(.2,2.4,2.6);b.translate(0,1.9,0);b.rotateZ(a*Math.PI/2);h.add(b,0,0,-1.4,0x9c2f22)}h.box(0,-2,-7,3.2,.6,13,C);
  const o=new THREE.Group;o.add(new THREE.Mesh(k.mesh(),matK()));const t=o.tube=new THREE.Mesh(h.mesh(),matK());t.position.set(0,4.4,8.6);o.add(t);o.traverse(m=>{m.castShadow=false});return o}
const groundUnit=(t,pos,n,hp)=>{const M=bGeo(t),o=new THREE.Group;o.add(new THREE.Mesh(M.g,matK()));const h=new THREE.Mesh(M.h,matK());h.position.y=M.hy;o.add(h);o.head=h;return addUnit(1,t,{...BDEF[t],n,hp:hp||BDEF[t].hp},pos,o)};

// ---- 헬리콥터 ----
function heliMove(pl,dt){if(pl.dying!==undefined){pl.dying-=dt;pl.vel.y-=16*dt;pl.vel.x*=1-dt*.4;pl.vel.z*=1-dt*.4;pl.h+=dt*5.5}
  else{const g=pl.go||pl.pos,dx=g.x-pl.pos.x,dz=g.z-pl.pos.z,d=Math.hypot(dx,dz)||1,s=Math.min(pl.vm||95,d*.45),k=1-Math.exp(-dt*1.1);pl.vel.x+=(dx/d*s-pl.vel.x)*k;pl.vel.z+=(dz/d*s-pl.vel.z)*k;let fl=surfH(pl.pos.x,pl.pos.z)+(pl.low||32);for(const t of[1.5,3,5])fl=Math.max(fl,surfH(pl.pos.x+pl.vel.x*t,pl.pos.z+pl.vel.z*t)+(d<500?pl.low||32:32));const ty=Math.max(g.y,fl);pl.vel.y+=(clamp((ty-pl.pos.y)*.7,-16,26)-pl.vel.y)*Math.min(1,dt*2.2);
    const f=pl.face?Math.atan2(pl.pos.x-pl.face.x,pl.pos.z-pl.face.z):Math.hypot(pl.vel.x,pl.vel.z)>6?Math.atan2(-pl.vel.x,-pl.vel.z):pl.h;pl.h+=clamp(wrapA(f-pl.h),-1.5*dt,1.5*dt)}
  pl.pos.addScaledVector(pl.vel,dt);pl.speed=pl.vel.length();const c=Math.cos(pl.h),s=Math.sin(pl.h),fw=-(pl.vel.x*s+pl.vel.z*c),rt=pl.vel.x*c-pl.vel.z*s;pl.p+=(-fw*.0036-pl.p)*Math.min(1,dt*2);pl.b+=(-rt*.005-pl.b)*Math.min(1,dt*2);if(pl.dying!==undefined)pl.b+=dt;pl.q.setFromEuler(_e.set(pl.p,pl.h,pl.b,'YXZ'));pl.o.position.copy(pl.pos);pl.o.quaternion.copy(pl.q);pl.o.spin(dt)}
// 적 공격 헬기: 구조 대상을 둘러싸고 쏜다
function aiGunship(pl){const M=G.M,H=M&&M.heli&&!M.heli.gone&&M.heli.dying===undefined?M.heli:null,T=H&&(M.k>=3||H.pos.distanceTo(pl.pos)<800)?H:M&&M.man&&!M.man.dead?M.man:H;if(!T){pl.go=pl.pos.clone().setY(300);return}
  const d=T.pos.distanceTo(pl.pos),a=pl.ph+G.t*.09;pl.go=_gv.set(T.pos.x+Math.cos(a)*330,T.pos.y+75+pl.ph*6,T.pos.z+Math.sin(a)*330).clone();pl.face=d<900?T.pos:null;pl.vm=T===H?118:100;
  if(d<620&&pl.gcd<0){pl.bn=(pl.bn||0)+1;pl.gcd=pl.bn%9?.11:rnd(1.6,2.6);aimDir(pl.pos,T.pos,T.vel||ZERO,950,_c);const s=.014;_c.x+=rnd(-s,s);_c.y+=rnd(-s,s);_c.z+=rnd(-s,s);pl.gf=G.t;pl.gt=T;fireBullet(_a.copy(pl.pos).addScaledVector(_c,8),_c.normalize(),1,2.4*pl.dmg,pl,950,1.2)}
  const me=G.player;if(me&&!me.dead&&me.st!=='off'&&(G.dif||0)&&(pl.mcd-=1/60)<0&&me.pos.distanceTo(pl.pos)<1500&&G.pmcd<=0){pl.mcd=rnd(9,14);G.pmcd=G.maxPm;_a.copy(pl.pos);fireMissile(_a,_b.copy(me.pos).sub(pl.pos).normalize(),1,me,{owner:pl,v0:120,dmg:22*pl.dmg,turn:1+G.diff*.02,life:6})}}
const _gv=new V3;

// ---- 적 보내기 ----
function foeAir(skin,pos,o={}){const g=surfH(pos.x,pos.z);pos.y=Math.max(pos.y,g+250);const t=o.to||G.bases[0].c,pl=addPlane(skin,1,pos,Math.atan2(pos.x-t.x,pos.z-t.z),{role:o.role||'cap',speed:skin==='bomber'?110:210,name:o.name});tuneAI(pl,o.role);pl.mis=1;if(o.hp)pl.max=pl.hp=pl.hp*o.hp;if(o.prey)pl.prey=o.prey;return pl}
function foeHeli(pos){pos.y=surfH(pos.x,pos.z)+90;const pl=addPlane('eheli',1,pos,0,{speed:0});pl.max=pl.hp=60*G.ehp;pl.dmg=G.edmg;pl.mis=1;pl.ai=aiGunship;return pl}
const wave=(n,at,f)=>{for(let i=0;i<n;i++)f(i,at.clone().add(new V3((i-(n-1)/2)*170,rnd(-60,60),rnd(-160,160))))};
const alive=l=>l.filter(p=>p&&!p.gone&&!p.dead&&p.dying===undefined);
const mate=()=>G.planes.filter(p=>p.side===0&&p.cs&&p.dying===undefined);

// ---- 임무 목록 ----
// w: 평소 적의 움직임. e 적기 수 배율, b 폭격기가 오나, x 에이스·요새·핵폭격기가 나오나. sky 하늘, l 열리는 작전 단계
const OPS={
  raid:{n:'사령부 타격',sn:'항공모함 격침',l:1,w:{e:1,b:1,x:1},
    b:'적 사령부를 무너뜨려라. 대공포와 미사일 포대를 먼저 줄이면 접근이 쉬워진다.',sb:'적 항공모함을 가라앉혀라. 호위함이 떠 있는 동안은 피해가 줄어드니 호위부터 정리해라.',
    g:['적 사령부 파괴','아군 사령부가 무너지면 실패'],tip:['적 전투기와 폭격기가 계속 나옵니다','적기와 폭격기가 더 자주 나옵니다','에이스와 핵폭격기까지 나옵니다'],
    start(M){say('cmd',G.sea?'전 편대, 적 항공모함이 사정거리에 들어왔다. 반드시 가라앉혀라.':'전 편대, 목표는 적 사령부다. 방공망을 뚫고 무너뜨려라.',2);say('w0','알겠습니다. 뒤를 맡겠습니다.')},
    step(M){const q=G.bases[1].hq,a=G.bases[1].list.filter(b=>!b.dead&&['sam','aaa','laser'].includes(b.t)&&!b.u).length;M.txt=seaT('적 사령부 파괴');M.sub=a?`남은 ${G.sea?'호위함':'방공 포대'} ${a}`:G.sea?'호위가 사라졌다. 항공모함을 노려라':'방공망이 뚫렸다';if(!a&&!M.f1&&G.wt>8){M.f1=1;say('cmd',G.sea?'호위가 모두 사라졌다. 이제 항공모함이다!':'방공망이 뚫렸다. 사령부를 쳐라!',2)}if(q&&q.hp<q.max*.35&&!M.f2){M.f2=1;say('w1','거의 다 됐습니다! 한 번만 더 때리면 무너집니다!')}}},

  rescue:{n:'이병 구출',l:1,sky:'storm',sk:['heli','eheli'],w:{e:.5,b:0,x:0},
    b:'정찰 나갔던 %P 이병이 적진 한가운데에 고립됐다. 구조 헬기가 데려올 때까지 지켜라.',
    g:['신호가 오는 곳으로 가기','적 헬기로부터 %P 이병 지키기','구조 헬기를 기지까지 호위하기'],tip:['적 헬기 2대씩, 구조 헬기 3대까지 보낼 수 있습니다','적 헬기 2대씩에 전투기까지 붙습니다. 구조 헬기는 2대까지 보낼 수 있습니다','적 헬기 3대씩에 전투기까지 붙습니다. 구조 헬기는 한 대뿐입니다'],
    start(M){const P=M.who=G.opP||pick(PRIV);let at;if(G.sea){at=pick([[1000,-900],[-900,-300],[2900,-500],[-2900,900]]);at=new V3(at[0],0,at[1])}else{const I=ISLES[pick([2,3,4,5])];at=landSpot(I.x,I.z,I.r*.8,(Math.random()*1e6)|0,4,26)}
      M.man=addUnit(0,'man',{n:`${P} 이병`,hp:by3(520,460,420),r:9,h:10},at,manMesh(G.sea));M.man.o.rotation.y=rnd(TAU);M.at=at.clone();M.n=by3(3,2,1);M.wv=0;RV.man.n=`${P} 이병`;
      say('cmd',`${P} 이병이 적진에 고립됐다. 우리는 전우를 버리지 않는다. 신호가 오는 곳으로 가라.`,2);say('w0','반드시 데려오겠습니다.')},
    foes(M){const n=by3(2,2,3),d=G.bases[1].c,a=Math.atan2(d.x-M.at.x,d.z-M.at.z)+rnd(-.8,.8);M.wv++;M.gs=(M.gs||[]);wave(n,M.at.clone().add(new V3(Math.sin(a)*2300,0,Math.cos(a)*2300)),(i,p)=>M.gs.push(foeHeli(p)))},
    call(M){M.n--;const B=G.bases[0],p=B.wx(60,-60);p.y=PADH+12;const h=M.heli=addPlane('heli',0,p,B.dir>0?0:Math.PI,{speed:0,name:'구조 헬기'});h.max=h.hp=by3(560,640,700);h.mis=1;h.ai=()=>{};h.go=M.at.clone().setY(M.at.y+90);h.vm=112;say('heli','구조 헬기 이륙했습니다. 길을 열어 주십시오.',1)},
    step(M,dt){const m=M.man,me=G.player,H=M.heli;M.marks=[];
      // 구조 연막과 조명
      if(!m.dead&&M.k<3){if(rnd()<dt*9)puff({x:M.at.x+rnd(-1,1),y:M.at.y+5,z:M.at.z+rnd(-1,1),vx:4,vy:rnd(11,17),vz:2,s:1.8,ds:5,life:rnd(4,6.5),a:.7,c:[.78,.20,.04],drag:.12});if(M.k<3)M.marks.push({p:m.pos,n:m.D.n,c:'#ffb02e',hp:m.hp/m.max})}
      if(m.dead&&M.k<3)return endWar(false,`${M.who} 이병을 지키지 못했습니다`);
      M.gs=alive(M.gs||[]);
      if(M.k===0){M.txt='구조 신호가 오는 곳으로 이동';M.sub=me?`남은 거리 ${(me.pos.distanceTo(m.pos)/1000).toFixed(1)}km`:'';if(G.wt>by3(26,18,12)&&!M.wv)this.foes(M);if(me&&me.st!=='off'&&me.pos.distanceTo(m.pos)<1700){M.k=1;M.t=0;say('man',`여기입니다! 주황색 연막을 피웠습니다!`,2);say('cmd',`${M.who} 이병을 확인했다. 구조 헬기를 보낸다. 그때까지 지켜라!`,2);this.call(M);if(!M.wv)this.foes(M)}return}
      // 적 헬기 파도
      M.wt=(M.wt??by3(38,30,24))-dt;if(M.wt<0&&M.wv<by3(4,6,8)){M.wt=by3(44,38,34);this.foes(M);say(pick(['man','w1']),M.k<3?'적 헬기가 또 옵니다!':'적 헬기가 더 붙습니다!',1);if(H&&(G.dif||M.wv>2))wave(by3(1,2,2),H.pos.clone().add(new V3(rnd(-900,900),700,-2900)),(i,p)=>foeAir(foeSkin(G.stg,0),p,{to:H.pos,prey:H}))}
      if(!H||H.gone||H.dying!==undefined){if(M.k>=3)return endWar(false,`구조 헬기가 격추되어 ${M.who} 이병을 잃었습니다`);if(M.n<=0)return endWar(false,'구조 헬기를 모두 잃었습니다');M.txt='새 구조 헬기 준비 중';M.rw=(M.rw||0)+dt;if(M.rw>6){M.rw=0;M.k=1;this.call(M)}return}
      M.marks.push({p:H.pos,n:'구조 헬기',c:BL,hp:H.hp/H.max});const d=Math.hypot(H.pos.x-M.at.x,H.pos.z-M.at.z);
      if(M.k===1){M.txt=`적 헬기로부터 ${M.who} 이병 지키기`;M.sub=`구조 헬기 도착까지 ${Math.max(0,d/105|0)}초`;if(d<240){M.k=2;M.t=0;H.low=9;H.go=M.at.clone().setY(M.at.y+10);say('heli','도착했습니다. 내려갑니다. 엄호 부탁합니다!',2)}}
      else if(M.k===2){M.txt=`${M.who} 이병 태우는 중`;const near=d<30&&H.pos.y<M.at.y+22;if(near)M.t2=(M.t2||0)+dt;else M.t2=M.t2||0;const N=by3(8,11,14);M.sub=`${Math.max(0,Math.ceil(N-M.t2))}초 남음`;M.bar=M.t2/N;if(rnd()<dt*22)puff({x:H.pos.x+rnd(-9,9),y:M.at.y+1,z:H.pos.z+rnd(-9,9),vx:rnd(-16,16),vy:rnd(1,4),vz:rnd(-16,16),s:2,ds:7,life:1.2,a:.3,c:G.sea?[.8,.86,.9]:[.5,.45,.36]});
        if(M.t2>=N){M.k=3;M.bar=0;m.dead=true;m.o.visible=false;const c=G.bases[0].c;H.low=0;H.go=new V3(c.x,PADH+60,c.z-G.bases[0].dir*40);H.vm=by3(104,96,92);say('man','탔습니다! 정말 감사합니다!',2);say('cmd','좋다. 헬기를 기지까지 호위해라. 끝까지 방심하지 마라.',2);M.wt=Math.min(M.wt,6);for(const g of M.gs)g.ph=rnd(TAU)}}
      else{const c=G.bases[0].c,r=Math.hypot(H.pos.x-c.x,H.pos.z-c.z);H.go.x=c.x;H.go.z=c.z-G.bases[0].dir*40;M.txt='구조 헬기를 기지까지 호위';M.sub=`남은 거리 ${(r/1000).toFixed(1)}km`;if(r<420){say('man','살았다! 집이다! 감사합니다, 대장님!',3);endWar(true,`${M.who} 이병 구출 성공`)}}}},

  nuke:{n:'핵 타격',l:2,sky:'dusk',w:{e:.8,b:0,x:0},
    b:'적 사령부는 깊은 지하에 있어 보통 폭탄이 통하지 않는다. 방공망을 걷어 내고 핵폭탄 한 발로 적 기지를 지도에서 지워라.',sb:'적 함대는 장갑이 두꺼워 보통 폭탄이 통하지 않는다. 호위함을 걷어 내고 핵폭탄 한 발로 함대를 통째로 지워라.',
    g:['방공 포대 파괴','기지로 돌아와 핵폭탄 싣기','적 기지 위에 투하하기'],tip:['방공 포대 3곳, 핵폭탄은 몇 번이든 다시 싣습니다','방공 포대 5곳, 핵폭탄 3발','방공 포대 7곳, 핵폭탄 2발. 싣고 나면 요격 편대가 몰려옵니다'],
    start(M){G.mnk=0;M.left=by3(99,3,2);const A=['sam','aaa','laser'];let l=G.bases[1].list.filter(b=>A.includes(b.t)),need=by3(3,5,7),i=0;const r=mulberry(G.stg*7+3);
      for(const[x,z]of G.sea?[[1,0],[-1,-1],[2,-1],[-2,0],[1,1],[-1,0],[2,1],[-2,-1]]:[[-3,-3],[3,-2],[-4,1],[4,1],[-2,-5],[2,-5],[-5,-1],[5,-1],[-4,-3],[4,-4]]){if(l.length>=need)break;if(!G.bases[1].at(x,z))l.push(G.bases[1].add(i++%2?'aaa':'sam',x,z,1))}
      M.aa=l.slice(0,need);say('cmd',G.sea?'상부에서 핵 사용을 승인했다. 먼저 호위함을 걷어 내라. 그래야 폭탄을 떨어뜨릴 수 있다.':'상부에서 핵 사용을 승인했다. 먼저 방공망을 걷어 내라. 그래야 폭탄을 떨어뜨릴 수 있다.',2);say('w0','핵이라니. 이번 작전은 다르네요.')},
    sortie(M,pl){if(M.k>=1&&M.left>0&&!G.mnk)this.load(M,pl)},
    load(M,pl){G.mnk=1;M.left--;pl.hv=1;pl.spd*=.88;if(M.k<2){M.k=2;M.t=0}snd.ok();msg('핵폭탄 탑재 완료. 기체가 무거워졌습니다','#ffd866',4);say('cmd','핵폭탄을 실었다. 적 기지로 가라. 투하 표시가 뜨면 바로 떨어뜨려라.',2);if(!M.hw){M.hw=1;wave(by3(1,3,5),new V3(rnd(-900,900),900,G.bases[1].c.z*.35),(i,p)=>foeAir(foeSkin(G.stg+i,0),p,{to:pl.pos,prey:pl}));if(G.dif===2)foeAir('ace',new V3(0,1200,G.bases[1].c.z*.3),{prey:pl})}},
    step(M,dt){const B=G.bases[0],p=G.player,q=G.bases[1].hq;M.marks=[];
      if(M.k===0){const l=M.aa.filter(b=>!b.dead);M.txt=`${G.sea?'호위함':'방공 포대'} 파괴 ${M.aa.length-l.length} / ${M.aa.length}`;M.sub='';M.bar=1-l.length/M.aa.length;for(const b of l)M.marks.push({p:b.pos,n:'',c:'#ffb02e'});if(!l.length){M.k=1;M.bar=0;say('cmd',seaT('방공망이 사라졌다. 기지로 돌아와 핵폭탄을 실어라. 낮게 지나가면 된다.'),2)}}
      else if(M.k===1||!G.mnk&&!G.bombs.some(b=>b.nk)&&M.k===2){if(M.k===2&&M.left<=0&&!(G.t-G.nk<9))return endWar(false,'핵폭탄을 모두 써 버렸습니다');M.txt=seaT('기지로 돌아와 핵폭탄 싣기');M.sub=M.left<9?`남은 핵폭탄 ${M.left}발`:seaT('기지 위를 낮게 지나가면 실립니다');if(p){M.marks.push({p:new V3(B.c.x,PADH+60,B.c.z),n:seaT('기지'),c:YL});if(p.st!=='off'&&!p.dead&&!(G.t-G.nk<6)&&Math.hypot(p.pos.x-B.c.x,p.pos.z-B.c.z)<620&&p.pos.y<650){if(M.k===2)say('cmd','이번에는 정확히 맞혀라.',1);this.load(M,p)}}}
      else{if(p&&p.hv&&!G.mnk){p.hv=0;p.spd/=.88}M.txt=seaT('적 사령부 위에 핵폭탄 투하');M.sub=G.bombs.some(b=>b.nk)?'투하했다. 폭발 반경에서 벗어나라':isTouch()?'표시가 뜨면 핵 버튼':'표시가 뜨면 N';if(q)M.marks.push({p:q.pos,n:'투하 지점',c:RD})}}},

  escort:{n:'수송기 호위',l:1,sky:'dusk',sk:['cargo'],w:{e:.35,b:0,x:0},
    b:'전방 부대의 보급이 끊겼다. 수송기 세 대를 목적지까지 호위해라. 적이 가만두지 않을 것이다.',
    g:['수송기를 목적지까지 호위'],tip:['세 대 가운데 한 대만 도착하면 됩니다','세 대 가운데 두 대가 도착해야 합니다','두 대가 도착해야 하고, 적 에이스가 나옵니다'],
    start(M){const s=pick([1,-1]),P=M.way=G.sea?[[s*1500,700,4300],[s*2900,750,1500],[s*3100,750,-1500],[s*5200,750,-5200]]:[[s*2100,900,5600],[s*2300,1000,2600],[s*2500,900,-1900],[s*5900,850,s>0?-6400:-4200]];M.need=by3(1,2,2);M.cg=[];
      for(let i=0;i<3;i++){const p=new V3(P[0][0]+(i-1)*130,P[0][1]+i*25,P[0][2]+Math.abs(i-1)*170),c=addPlane('cargo',0,p,0,{speed:105,name:`수송기 ${i+1}호`});c.max=c.hp=by3(520,560,620);c.mis=1;c.spd=.62;c.agi=.35;c.wi=1;c.off=(i-1)*130;c.ai=aiCargo;M.cg.push(c)}
      M.nx=by3(24,18,14);M.wv=0;say('cmd','수송기 세 대가 떴다. 저 안에 전방 부대의 목숨이 달려 있다. 한 대도 잃지 마라.',2);say('cargo','수송기 1호, 잘 부탁합니다. 우리는 피할 재주가 없습니다.')},
    step(M,dt){const l=alive(M.cg).filter(c=>!c.done),dn=M.cg.filter(c=>c.done).length,E=M.way.at(-1);M.marks=l.map(c=>({p:c.pos,n:c.name,c:BL,hp:c.hp/c.max}));const ld=l[0];if(ld)M.sub=`목적지까지 ${(Math.hypot(ld.pos.x-E[0],ld.pos.z-E[2])/1000).toFixed(1)}km`;M.txt=`수송기 호위 (도착 ${dn} / ${M.need})`;
      if(dn+l.length<M.need)return endWar(false,'수송기를 지키지 못했습니다');if(!l.length)return endWar(true,`수송기 ${dn}대 도착 확인`);
      M.nx-=dt;if(M.nx<0&&M.wv<by3(5,7,8)){M.wv++;M.nx=by3(27,21,19);const n=by3(1,2,2)+(M.wv>3?1:0),a=rnd(TAU),at=ld.pos.clone().add(new V3(Math.sin(a)*2900,500,-Math.abs(Math.cos(a))*2900));wave(n,at,(i,p)=>foeAir(i===0&&G.dif===2&&M.wv===4?'ace':foeSkin(G.stg+i,0),p,{to:ld.pos,prey:pick(l)}));say(pick(['w0','w1','cargo']),pick(['적기 접근! 수송기를 노리고 있습니다!','새 편대가 옵니다. 막아야 합니다!','레이더에 적기! 수송기 쪽으로 갑니다!']),1)}}},

  ace:{n:'에이스 편대 격추',l:2,sky:'day',sk:['ace'],w:{e:.4,b:0,x:0},
    b:'적의 에이스 편대 붉은 전갈이 하늘을 장악했다. 우리 조종사 여럿이 당했다. 네가 나가서 끝내라.',
    g:['붉은 전갈 편대 전원 격추'],tip:['에이스 3명이 차례로 옵니다','에이스 5명이 세 번에 나눠 옵니다','에이스 6명. 편대장은 아주 단단합니다'],
    start(M){M.l=[];M.N=by3(3,5,6);M.sp=0;M.nx=5;say('cmd','붉은 전갈 편대가 떴다. 지금까지 상대한 적과는 다르다. 조심해라.',2);say('foe','새 얼굴이군. 오래 버티지는 못할 거다.',1)},
    step(M,dt){M.nx-=dt;const c=alive(M.l);if(M.sp<M.N&&(M.nx<0&&M.sp===0||M.sp&&c.length===0)){const n=Math.min(M.sp===0&&M.N%2?1:2,M.N-M.sp),me=G.player;if(me){wave(n,new V3(me.pos.x*.5+rnd(-600,600),1100,me.pos.z-2900*G.bases[0].dir),(i,p)=>{const ld=M.sp+i===M.N-1;const q=foeAir('ace',p,{to:me.pos,prey:ld?null:me,name:ld?'붉은 전갈 편대장':`붉은 전갈 ${M.sp+i+1}`,hp:ld?by3(1.9,2.1,2.3):by3(1.2,1.3,1.35)});q.ld=ld;M.l.push(q)});M.sp+=n;if(M.sp>n)say('foe',M.sp===M.N?'내가 직접 상대해 주지.':'동료들의 빚을 갚아 주마.',2)}}
      const d=M.l.filter(p=>p.gone||p.dying!==undefined).length;M.txt=`붉은 전갈 격추 ${d} / ${M.N}`;M.sub='';M.marks=c.map(p=>({p:p.pos,n:p.ld?'편대장':'',c:'#ffb02e',hp:p.hp/p.max}));if(d>(M.d||0)){M.d=d;if(d<M.N)say(pick(['w0','cmd']),pick(['에이스 격추! 역시 대장님이십니다!','한 명 줄었다. 계속 몰아붙여라!']),1)}
      if(d>=M.N){say('foe','이럴 리가 없다...!',3);endWar(true,'붉은 전갈 편대 전멸')}}},

  convoy:{n:'보급선단 격침',l:1,sky:'day',w:{e:.6,b:0,x:0},
    b:'적 보급선단이 해협을 지나고 있다. 전방에 닿기 전에 모두 가라앉혀라. 폭탄을 아끼지 마라.',
    g:['수송선이 해협을 빠져나가기 전에 격침'],tip:['수송선 3척, 호위함 1척','수송선 4척, 호위함 2척','수송선 5척, 호위함 4척. 한 척도 놓치면 안 됩니다'],
    start(M){const s=pick([1,-1]),W=(G.sea?[[-6400,-2900],[-2600,-2300],[0,-1900],[2700,-2500],[6600,-3300]]:CONVOY).map(a=>[...a]);if(s<0)W.reverse();const n=by3(3,4,5),e=by3(1,2,4),sp=by3(21,25,28);M.sh=[];M.miss=by3(1,1,0);const h=Math.atan2(W[0][0]-W[1][0],W[0][1]-W[1][1]);
      const put=(t,i,sd,nm,hp)=>{const p=new V3(W[0][0]+Math.sin(h)*(i*260)+Math.cos(h)*sd,0,W[0][1]+Math.cos(h)*(i*260)-Math.sin(h)*sd);const b=addShip(t,p,h,nm,hp);b.way=W.map(([x,z],j)=>j?[x+Math.cos(h)*sd*.6,z-Math.sin(h)*sd*.6]:[x,z]);b.wi=1;b.sp=sp;return b};
      for(let i=0;i<n;i++)M.sh.push(put(i%2?'refinery':'depot',i,i%2?70:-70,i%2?'유조선':'수송선',760));for(let i=0;i<e;i++)put(i%2?'sam':'aaa',i*.9-.4,i%2?-250:250,i%2?'적 구축함':'적 호위함');
      M.T=0;for(let i=1;i<W.length;i++)M.T+=Math.hypot(W[i][0]-W[i-1][0],W[i][1]-W[i-1][1]);M.sp=sp;M.end=W.at(-1);say('cmd','적 보급선단을 발견했다. 저 배들이 도착하면 전방이 무너진다. 전부 가라앉혀라.',2);say('w1','폭탄 준비 끝. 낮게 들어가겠습니다.')},
    step(M,dt){const l=M.sh.filter(b=>!b.dead&&!b.out);for(const b of l)if(b.wi===b.way.length-1&&Math.hypot(b.gp.x-M.end[0],b.gp.z-M.end[1])<420){b.out=1;b.dead=true;b.o.visible=false;b.snk=99;M.lost=(M.lost||0)+1;if(M.lost<=M.miss)say('cmd','한 척이 빠져나갔다! 더는 놓치지 마라!',2)}
      const k=M.sh.filter(b=>b.dead&&!b.out).length;if((M.lost||0)>M.miss)return endWar(false,'보급선단이 해협을 빠져나갔습니다');M.txt=`수송선 격침 ${k} / ${M.sh.length-(M.lost||0)}`;M.bar=k/M.sh.length;const f=l[0];M.left=f?Math.max(0,(Math.hypot(f.gp.x-M.end[0],f.gp.z-M.end[1])-420)/M.sp):0;M.sub='';M.marks=l.map(b=>({p:b.pos,n:b.D.n,c:'#ffb02e',hp:b.hp/b.max}));
      if(k>(M.d||0)){M.d=k;if(l.length)say('w1',pick(['한 척 가라앉습니다!','명중! 배가 기울고 있습니다!','좋습니다, 다음 배로 갑니다!']),1)}if(!l.length)endWar(true,'보급선단 격침 확인')}},

  silo:{n:'탄도 미사일 저지',l:3,sky:'dawn',w:{e:.6,b:0,x:0},
    b:'적이 여러 섬에 탄도 미사일 발사대를 숨겨 놓았다. 목표는 우리 도시다. 발사되기 전에 모두 부숴라.',
    g:['제한 시간 안에 발사대 모두 파괴'],tip:['발사대 3곳, 5분 20초','발사대 4곳, 4분 20초','발사대 5곳, 3분 40초. 미사일 포대가 지킵니다'],
    start(M){const n=by3(3,4,5),I=(G.sea?[0,1,2,3,4]:[4,5,2,3,8]).map(i=>isles()[i]);M.left=by3(320,260,220);M.T=M.left;M.s=I.slice(0,n).map((q,i)=>{const p=landSpot(q.x,q.z,q.r*.85,G.stg*31+i*7+(Math.random()*999|0),5,55);p.y-=.5;const b=addUnit(1,'silo',{n:`발사대 ${i+1}`,hp:700,r:17,h:16},p,siloMesh());b.o.rotation.y=rnd(TAU);const g=by3(1,2,3);for(let j=0;j<g;j++){const a=landSpot(p.x,p.z,190,i*3+j+9,4,90);groundUnit(G.dif&&j===g-1&&(i%2||G.dif===2)?'sam':'aaa',a,G.dif&&j===g-1&&(i%2||G.dif===2)?'미사일 포대':'대공포',260)}return b});
      say('cmd','탄도 미사일이 발사 준비에 들어갔다. 우리 도시가 표적이다. 시간이 없다, 서둘러라!',2);say('w0','발사대 위치를 확인했습니다. 흩어져 있습니다.')},
    step(M,dt){M.left-=dt;const l=M.s.filter(b=>!b.dead),k=M.s.length-l.length;M.txt=`발사대 파괴 ${k} / ${M.s.length}`;M.sub='발사까지';M.marks=l.map(b=>({p:b.pos,n:b.D.n,c:'#ffb02e',hp:b.hp/b.max}));for(const b of l)b.o.tube.rotation.x=1.5*sat(1-M.left/M.T);
      if(k>(M.d||0)){M.d=k;if(l.length)say(pick(['cmd','w1']),pick([`잘했다. ${l.length}곳 남았다.`,`발사대 파괴 확인! ${l.length}곳 남았습니다!`]).replace('잘했다. ','잘했다. '),1)}for(const s of[60,30,10])if(M.left<s&&!M['w'+s]){M['w'+s]=1;say('cmd',`발사까지 ${s}초!`,2);snd.beep(700,.3,.08,'square')}
      if(!l.length)return endWar(true,'모든 발사대 파괴 확인');if(M.left<=0){for(const b of l){const m=fireMissile(b.pos.clone().add(new V3(0,12,0)),new V3(0,1,0),1,null,{v0:20,v:420,life:9,turn:0,cos:1,big:3,dmg:0});m.arm=9}G.shake=1;snd.noise(4,900,90,.8);endWar(false,'탄도 미사일이 발사되었습니다')}}},

  defend:{n:'야간 대공습 방어',l:3,sky:'night',sk:['bomber'],w:{e:.4,b:0,x:0},
    b:'적이 밤을 틈타 폭격기를 모두 띄웠다. 동이 틀 때까지 사령부를 지켜라.',sb:'적이 밤을 틈타 폭격기를 모두 띄웠다. 항공모함을 지켜라.',
    g:['밀려오는 폭격기 편대를 모두 막기','아군 사령부가 무너지면 실패'],tip:['공습 4번','공습 5번. 마지막에 핵폭격기가 옵니다','공습 5번. 핵폭격기가 두 번 옵니다'],
    start(M){M.N=by3(4,5,5);M.wv=0;M.nx=9;M.l=[];say('cmd','레이더에 폭격기가 가득하다. 모두 우리 쪽으로 오고 있다. 하나도 통과시키지 마라!',2);say('w1','이렇게 많은 건 처음 봅니다.')},
    step(M,dt){const l=M.l=alive(M.l),b=l.filter(p=>p.role==='bomb');M.nx-=dt;M.txt=`공습 ${Math.max(1,M.wv)} / ${M.N}`;M.marks=b.map(p=>({p:p.pos,n:p.nk?'핵폭격기':'폭격기',c:p.nk?RD:'#ffb02e',hp:p.hp/p.max}));M.sub=b.length?`남은 폭격기 ${b.length}`:M.wv<M.N?`다음 공습까지 ${Math.max(0,Math.ceil(M.nx))}초`:`남은 적기 ${l.length}`;
      if(M.wv<M.N&&M.nx<0&&(!b.length||M.nx<-55)){M.wv++;M.nx=12;const B=G.bases[0],n=by3(2,2,3)+Math.ceil(M.wv*(G.dif===2?.5:.6)),f=by3(1,2,3)+(M.wv>2?1:0),s=rnd(-2200,2200),at=new V3(B.c.x+s,900,B.c.z-B.dir*4700);wave(n,at,(i,p)=>{const q=foeAir('bomber',p,{role:'bomb'});q.ph=0;M.l.push(q);if(i===0&&(M.wv===M.N&&G.dif||G.dif===2&&M.wv===3)){q.nk=1;q.max=q.hp=q.hp*1.3}});wave(f,at.clone().add(new V3(0,250,-500*-B.dir)),(i,p)=>M.l.push(foeAir(i===0&&G.dif===2&&M.wv>=3?'ace':foeSkin(G.stg+i,0),p,{prey:i%2?G.player:null})));
        snd.beep(520,.3,.08,'square');say('cmd',l.some(q=>q.nk)||M.l.some(q=>q.nk)?'핵폭격기가 섞여 있다! 저것부터 떨어뜨려라!':M.wv===1?'첫 번째 공습이다. 요격해라!':M.wv===M.N?'마지막 공습이다. 조금만 더 버텨라!':`${M.wv}번째 공습이 온다!`,2)}
      if(M.wv>=M.N&&!b.length&&M.nx<4){say('w0','하늘이 깨끗해졌습니다. 해냈습니다!',2);endWar(true,'대공습을 막아 냈습니다')}}},

  fort:{n:'공중 요새 격추',l:4,sky:'dawn',sk:['fort'],w:{e:.6,b:0,x:0},
    b:'적의 공중 요새가 우리 기지로 날아온다. 방어막을 만드는 호위기를 먼저 떨어뜨려야 요새에 흠집이라도 낼 수 있다.',
    g:['방어막 호위기 격추','공중 요새 격추'],tip:['호위기 3대. 방어막이 한 번 되살아납니다','호위기 5대. 방어막이 한 번 되살아납니다','호위기 6대. 방어막이 두 번 되살아납니다'],
    start(M){const E=G.bases[1],f=M.f=addPlane('fort',1,E.wx(rnd(-900,900),-400).setY(950),E.dir>0?0:Math.PI,{role:'bomb',speed:120});f.ph=0;f.fort=true;f.mis=1;f.dmg=G.edmg;f.passes=-999;f.max=f.hp=f.max*(.62+Math.min(G.stg,14)*.05)*G.ehp;M.sh=[];M.re=by3(1,1,2);this.guard(M);say('cmd','저게 공중 요새다. 기지에 닿으면 끝장이다. 호위기가 방어막을 만들고 있으니 호위기부터 떨어뜨려라.',2);say('w0','저렇게 큰 게 날아다닌다고요?')},
    guard(M){const n=by3(3,5,6);for(let i=0;i<n;i++){const q=foeAir(i%2?'su57':'enemy',M.f.pos.clone().add(new V3(Math.cos(i/n*TAU)*260,40,Math.sin(i/n*TAU)*260)),{name:'방어막 호위기',hp:by3(1,1.1,1.2)});q.gd=1;M.sh.push(q)}},
    step(M,dt){const f=M.f,g=M.sh=alive(M.sh);if(f.gone||f.dying!==undefined){say('w0','요새가 떨어집니다! 믿을 수 없습니다!',3);return endWar(true,'공중 요새 격추 확인')}
      const u=g.length>0;f.god=u?1:0;f.shd=u?1:0;if(u!==M.u){M.u=u;if(!u)say('cmd','방어막이 사라졌다! 지금이다, 요새를 쏴라!',2)}if(!u&&M.re>0&&f.hp<f.max*(M.re===2?.7:.4)){M.re--;this.guard(M);say('w1','호위기가 더 나왔습니다! 방어막이 되살아났습니다!',2)}
      for(const q of g)if(rnd()<dt*7)G.beams.push({a:q.pos.clone(),b:f.pos.clone(),t:.14,c:[.3,1.8,3.4],w:.5});const c=G.bases[0].c,d=Math.hypot(f.pos.x-c.x,f.pos.z-c.z);M.txt=u?`방어막 호위기 격추 (남은 ${g.length}대)`:'공중 요새 격추';M.sub=d<900?'요새가 기지를 폭격하는 중':`기지까지 ${(d/1000).toFixed(1)}km`;M.bar=f.hp/f.max;M.marks=u?g.map(p=>({p:p.pos,n:'호위기',c:'#ffb02e',hp:p.hp/p.max})):[{p:f.pos,n:'공중 요새',c:RD,hp:f.hp/f.max}]}}};
const OPK=Object.keys(OPS);
// 섬 지도의 해협. 양 끝은 바다 쪽으로 트여 있다
const CONVOY=[[-6900,-1500],[-5300,-2100],[-2600,-2350],[0,-2000],[2100,-1700],[2900,-2600],[5200,-2900],[6900,-3000]];
const opName=(k=G.op,s=G.sea)=>s&&OPS[k].sn||OPS[k].n,opText=s=>seaT(String(s).replace(/%P/g,G.opP||'김하늘'));
// 수송기: 정해진 길을 똑바로 난다
function aiCargo(pl,dt){const M=G.M,W=M.way;pl.thr=.36;if(pl.done)return;const w=W[pl.wi],x=w[0]+pl.off,z=w[2],d=Math.hypot(x-pl.pos.x,z-pl.pos.z);steer(pl,x,w[1],z,1.6);pl.ctl.y=clamp((clamp((w[1]-pl.pos.y)/600,-.15,.2)-pl.p)*2,-1,1);avoid(pl);if(d<420){if(pl.wi<W.length-1)pl.wi++;else{pl.done=1;for(let i=0;i<4;i++)G.later.push({t:i*.35,f:()=>{if(!pl.gone)addItem(pick(['fix','ammo','gold']),pl.pos.clone().add(new V3(0,-8,0)))}});say('cargo',`${pl.name}, 목적지에 도착했습니다. 고맙습니다!`,2);earn(250,60,`${pl.name} 도착 +250`);G.later.push({t:2.4,f:()=>pl.gone||removePlane(pl)})}}}

// ---- 진행 ----
function opStart(){const O=OPS[G.op],M=G.M={k:0,t:0,txt:'',sub:'',marks:[]};G.mnk=0;M.op=O;O.start(M);msg(`${opName()} 개시 (${DF().n})`,'#8dffcf',5);save()}
function opStep(dt){const M=G.M;if(!M||G.pvp)return;M.t+=dt;M.bar=0;M.op.step(M,dt)}
function opSortie(pl){const M=G.M;if(M&&M.op.sortie)M.op.sortie(M,pl)}
// 내가 격추됐을 때: 남은 기체를 센다
function opDown(){if(G.lives>0&&--G.lives===0){G.later.push({t:1.2,f:()=>endWar(false,'출격할 기체가 남지 않았습니다')});say('cmd','마지막 기체까지 잃었다. 작전을 중단한다.',3)}else say('cmd',G.lives>0?`탈출 확인. 남은 기체는 ${G.lives}대다. 다시 올라가라.`:'탈출 확인. 새 기체를 준비했다. 다시 올라가라.',2)}
// 작전을 고른다. 하늘이 바뀌면 빛을 다시 굽는다
const skyOf=k=>OPS[k].sky||presetOf(stg());
function setSky(k){if(G.pk===k)return;G.pk=k;G.P=applyPreset(k);bakeTerrainLight();updateEnv();for(const B of G.bases)B.dirty=true}
function pickOp(k,d){G.op=OPS[k]?k:'raid';G.dif=clamp(d|0,0,2)}
const opKey=k=>(G.sea?'s_':'')+k,starsOf=k=>(SV.ops||{})[opKey(k)]|0;
const allStars=()=>Object.values(SV.ops||{}).reduce((a,b)=>a+(b|0),0);
