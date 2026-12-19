// ===== 공중 기술: 키 두 개를 같이 눌러 쓴다 =====
// 움직이는 기술은 Shift + A/D/S (R 로도 된다), 나머지는 R + F/Space/E. 휴대폰은 '기술' 버튼과 함께.
const TECH={
  roll:{name:'구르기',key:'Shift+A/D',tk:'기술+좌우',cd:6,t:.8,d:'옆으로 구르며 따라오는 미사일을 떼어 냅니다. 구르는 동안 피해도 줄어듭니다'},
  brake:{name:'급제동',key:'Shift+S',tk:'기술+아래',cd:8,t:1.2,d:'기수를 세워 급히 멈춥니다. 뒤에 붙은 적이 앞으로 지나갑니다'},
  rev:{name:'급반전',key:'R+F',tk:'기술',cd:14,t:1.15,d:'순식간에 뒤로 돌아 뒤쪽 적을 봅니다'},
  salvo:{name:'일제 사격',key:'R+Space',tk:'기술+미사일',cd:9,t:0,d:'락온한 적 하나에 미사일 4발을 한꺼번에 쏩니다'},
  carpet:{name:'융단 폭격',key:'R+E',tk:'기술+폭탄',cd:12,t:0,d:'폭탄 4발을 써서 7발을 줄지어 떨어뜨립니다'}};
const isTouch=()=>document.body.classList.contains('touch');
// 기체가 기술을 시작한다. AI 와 사람이 같이 쓴다. dir: -1 왼쪽, 1 오른쪽
function startTech(pl,k,dir=1){pl.tq={k,t:0,d:TECH[k].t,dir};const near=G.player&&pl.pos.distanceTo(G.player.pos)<700;if(near)snd.noise(k==='brake'?.9:.6,k==='brake'?900:2600,200,pl.player?.4:.2,'bandpass');
  if(pl.rem)return;
  if(k==='roll'){let n=0;for(const m of G.missiles)if(m.target===pl&&m.pos.distanceTo(pl.pos)<1000&&(pl.hum||rnd()<(pl.skin==='ace'?.8:.5))){loseLock(m);n++}if(n&&pl.player){msg('미사일 회피','#8dffcf',1.4);snd.ok()}}
  if(k==='brake')overshoot(pl)}
// 급제동: 뒤에 붙은 AI 는 지나쳐 버린다
function overshoot(pl){if(NET.guest)return;fwdOf(pl.h,pl.p,_f);const f=_f.clone();for(const q of G.planes){if(q.hum||q.side===pl.side||q.role==='bomb'||q.dying!==undefined||q.demo)continue;_a.copy(q.pos).sub(pl.pos);const d=_a.length();if(d<900&&_a.dot(f)<-d*.4){q.wp=pl.pos.clone().addScaledVector(f,1500).add(new V3(rnd(-120,120),rnd(20,120),rnd(-120,120)));q.tt=rnd(2.6,3.6);q.osh=2.2;q.speed=Math.min(300,q.speed+35)}}}
// 매 순간의 움직임. 남의 기체(rem)는 모양만 바꾼다
function techMove(pl,dt){const q=pl.tq;pl.tsp=pl.tpt=0;if(!q)return;q.t+=dt;const u=q.t/q.d;if(u>=1){pl.tq=null;return}const e=u*u*(3-2*u),bell=Math.sin(u*Math.PI);
  if(q.k==='roll'){pl.tsp=-q.dir*e*TAU;if(!pl.rem)pl.pos.add(_a.set(q.dir*bell*120*dt,bell*8*dt,0).applyQuaternion(pl.q))}
  else if(q.k==='brake'){pl.tpt=Math.pow(bell,.7)*1.25;if(!pl.rem)pl.speed+=(75-pl.speed)*Math.min(1,dt*6*Math.sqrt(bell));if(rnd()<dt*40)puff({x:pl.pos.x+rnd(-4,4),y:pl.pos.y+1,z:pl.pos.z+rnd(-4,4),s:2,ds:8,life:.5,a:.35,c:[.9,.93,.96]})}
  else{pl.tsp=-q.dir*bell*1.3;pl.tpt=bell*.35;if(!pl.rem){pl.h-=q.dir*Math.PI*6*u*(1-u)*dt/q.d;pl.p*=1-Math.min(1,dt*3);pl.speed+=(165-pl.speed)*Math.min(1,dt*2.2)}}}

// ---- 내 기체 ----
function useTech(pl,k,dir=1){if(!pl||pl.dead||pl.st==='off'||G.over||pl.tq&&TECH[k].t)return;if((G.tcd[k]||0)>0){snd.no();return}
  if(k==='salvo'){if(pl.msl<4){msg('일제 사격은 미사일 4발이 필요합니다','#ff9c6b',1.8);snd.no();return}if(!(G.lock>=1&&G.tgt)){msg('락온한 다음 쓰세요','#ff9c6b',1.6);snd.no();return}pl.msl-=4;pl.sal={n:4,t:0,T:G.tgt}}
  else if(k==='carpet'){if(pl.bomb<4){msg('융단 폭격은 폭탄 4발이 필요합니다','#ff9c6b',1.8);snd.no();return}pl.bomb-=4;pl.crp={n:7,t:0}}
  else{if(k==='rev'){let b=null,bd=3000;fwdOf(pl.h,pl.p,_f);for(const q of G.planes)if(q.side===1&&!q.dead&&q.dying===undefined){_a.copy(q.pos).sub(pl.pos);const d=_a.length();if(d<bd&&_a.dot(_f)<0){bd=d;b=q}}if(b){G.tgt=b;G.lock=0;_b.set(1,0,0).applyQuaternion(pl.q);dir=_a.copy(b.pos).sub(pl.pos).dot(_b)>0?1:-1}}startTech(pl,k,dir);G.shake=Math.max(G.shake,.25)}
  G.tcd[k]=TECH[k].cd;mprog('tk')}
function techStep(pl,dt){for(const k in G.tcd)if(G.tcd[k]>0)G.tcd[k]-=dt;if(INP.tech){const[k,d]=INP.tech;INP.tech=null;useTech(pl,k,d)}
  const s=pl.sal;if(s&&(s.t-=dt)<0){s.t=.1;s.n--;const T=s.T&&!s.T.dead&&!s.T.gone?s.T:null,x=[-3,3,-1.5,1.5][s.n];fwdOf(pl.h,pl.p,_f);_b.set(x*.05,.04,-1).applyQuaternion(pl.q);_a.set(x,-.9,0).applyQuaternion(pl.q).add(pl.pos);fireMissile(_a,_b,0,T,{owner:pl,v0:pl.speed+40,v:640,dmg:pl.mdmg*.85,gdmg:pl.mg*.85,turn:2.2,life:7,rad:17});snd.missile();if(!s.n)pl.sal=null}
  const c=pl.crp;if(c&&(c.t-=dt)<0){c.t=.13;c.n--;dropBomb(pl,rnd(-3,3));snd.noise(.15,600,120,.3);if(!c.n)pl.crp=null}}
// 구르는 동안은 덜 맞는다
const techArmor=pl=>pl.tq&&pl.tq.k==='roll'?.35:1;

// ---- AI ----
function aiTech(pl,dt,E,inc){pl.tcd=(pl.tcd??rnd(2,8))-dt;if(pl.tq||pl.tcd>0||pl.role==='bomb'||pl.boss)return;const ace=pl.skin==='ace',lv=ace?1:pl.side===1&&!G.pvp?sat(.12+G.diff*.05):.35;
  if(inc&&inc.pos.distanceTo(pl.pos)<430&&rnd()<dt*5*lv){pl.tcd=ace?7:14;startTech(pl,'roll',rnd()<.5?1:-1);return}
  if(lv<.35||pl.pos.y<250)return;fwdOf(pl.h,pl.p,_f);const t=E.find(q=>q.hum&&q.pos.distanceTo(pl.pos)<480&&_a.copy(q.pos).sub(pl.pos).normalize().dot(_f)<-.8);if(t&&rnd()<dt*.6*lv){pl.tcd=15;startTech(pl,'brake');return}
  const T=pl.tg;if(ace&&T&&T.isP&&T.pos.distanceTo(pl.pos)<2200&&_a.copy(T.pos).sub(pl.pos).normalize().dot(_f)<-.5&&rnd()<dt*.5){pl.tcd=11;startTech(pl,'rev',rnd()<.5?1:-1)}}
// 온라인: 기술 중이라는 표시를 위치와 함께 보낸다
const techBits=pl=>!pl.tq?0:pl.tq.k==='roll'?(pl.tq.dir<0?64:128):pl.tq.k==='brake'?256:512;
function techSeen(pl,fl){const b=fl&960;if(b&&b!==pl.tbit){startTech(pl,b===256?'brake':b===512?'rev':'roll',b===64?-1:1);if(b===256)overshoot(pl)}pl.tbit=b}

// ---- 화면 표시 ----
function hudTech(x,W,H,k,F,T){if(isTouch())return;const X=26*k+Math.min(190*k,H*.28)+18*k;let Y=H-34*k;for(const id of Object.keys(TECH).reverse()){const cd=G.tcd[id]||0,c=cd>0?'#86a596':'#d4ffe6';F(12);T(TECH[id].key,X,Y,cd>0?'#86a596':YL,'left');T(cd>0?`${TECH[id].name} ${Math.ceil(cd)}초`:TECH[id].name,X+72*k,Y,c,'left');Y-=19*k}}
