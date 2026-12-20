// ===== 핵폭탄: 2만 골드에 한 발, 쓰면 없어진다 =====
const NUKE={c:20000,max:5,R:220};
// 건물 하나가 받는 피해 비율. 가까우면 무너지고 멀면 조금만 다친다. 사령부는 한 발에 끝나지 않는다
function nukeHurt(q,p,s){const d=Math.hypot(q.gp.x-p.x,q.gp.z-p.z),ai=strong(s?0:1);if(s===0&&G.op==='nuke'&&!G.pvp)return d<700?1.3:0;return(1-sstep(230,560,d))*(q.t==='hq'?ai?.25:G.pvp||G.sea?.35:.5:ai?.5:1.2)}
const nukes=()=>G.war&&G.op==='nuke'&&!G.pvp?G.mnk|0:SV.nuke|0;
// 쓴 즉시 저장한다. 대전에서는 빌려 온 저장(SV)이 아니라 진짜 저장에서 뺀다
function useNuke(){if(G.war&&G.op==='nuke'&&!G.pvp){G.mnk--;return}SV.nuke=Math.max(0,nukes()-1);const r=G.realSV;if(r){r.nuke=Math.min(r.nuke|0,SV.nuke);acMark(r);try{localStorage.setItem(SAVE_KEY,JSON.stringify(r))}catch(e){}}else save()}
// 지금 놓으면 어디에 떨어지나
function nukeSpot(pl){const p=pl.pos.clone(),v=pl.vel.clone();for(let i=0;i<440;i++){v.y-=19*.05;p.addScaledVector(v,.05);if(p.y<=surfH(p.x,p.z))return p}return null}
function nukeStep(pl){if(nukes()<1){G.nkr=false;INP.nk=false;return}const c=G.bases[1].c,near=p=>Math.hypot(p.x-c.x,p.z-c.z);
  if((G.nkc=(G.nkc||0)+1)%5===0||INP.nk){const s=near(pl.pos)<5200&&nukeSpot(pl);G.nkr=!!s&&near(s)<NUKE.R+(G.nkr?90:0);const q=G.bases[1].hq;G.nkd=s&&q?Math.round(nukeHurt(q,s,0)*100):0}
  if(!INP.nk)return;INP.nk=false;if(G.over)return;if(!G.nkr){msg('적 기지 쪽으로 날면서 투하 표시가 뜰 때 누르세요','#ff9c6b',2.4);snd.no();return}
  useNuke();G.nkr=false;mprog('sp');addNuke(_a.set(0,-3,0).applyQuaternion(pl.q).add(pl.pos),pl.vel,0,pl);G.shake=Math.max(G.shake,.4)}
function addNuke(p,v,side,owner,cos){const o=missileMesh();o.scale.set(9,9,2.3);G.bombs.push({p:p.clone(),v:v.clone(),side,owner,o,dmg:0,cos,nk:true});if(NET.on&&!cos)NET.all(['o',NET.abs(side),...[p.x,p.y,p.z,v.x,v.y,v.z].map(n1),1]);
  msg(side?'적 핵폭탄 낙하 중':'핵폭탄 투하',side?'#ff5a48':'#ffd866',5);for(let i=0;i<6;i++)setTimeout(()=>snd.beep(side?740:560,.22,.08,'square'),i*420)}
// 폭발: 건물과 AI 기체는 방장(혼자면 나), 내 기체는 내 화면이 정한다
function nukeBlast(b){const p=b.p.clone(),s=b.side,by=b.owner;p.y=Math.max(p.y,0);G.nk=G.t;G.nkp=p;nukeFx(p);const me=G.player,hq=G.bases[1].hq;G.nka=undefined;G.nkw=s===0&&!G.pvp&&hq&&!hq.dead&&hq.hp<=hq.max*nukeHurt(hq,p,s);if(G.nkw&&me)me.god=Math.max(me.god||0,12);
  if(me&&me.side!==s&&!me.dead&&me.pos.distanceTo(p)<450)hurtPlane(me,me.max*(by&&by.hum?1.5:.75),by);if(NET.guest)return;
  for(const q of[...G.planes])if(q.side!==s&&!q.hum&&!q.demo&&q.dying===undefined){const d=q.pos.distanceTo(p);if(d<600)G.later.push({t:d/300,f:()=>q.gone||q.dying!==undefined||hurtPlane(q,q.skin==='fort'?q.max*.6:1e5,by)})}
  for(const q of G.bases[s?0:1].list){if(q.dead)continue;const d=Math.hypot(q.gp.x-p.x,q.gp.z-p.z),hq=q.t==='hq',f=nukeHurt(q,p,s);if(f>0)G.later.push({t:hq?3.2:.3+d/260,f:()=>hurtB(q,q.max*f,by,true)})}}
function nukeFx(p){FX.n=Math.min(FX.n,1500);const v=G.camera?p.distanceTo(G.camera.position):2000;G.fl=v<3500?.92:v<7000?.5:.25;G.nks=G.nks||[];G.nks.push({p:p.clone(),t:0});snd.nuke(v);G.later.push({t:Math.min(6,v/420),f:()=>{G.shake=Math.max(G.shake,v<3000?1.5:.6)}});
  const D=.3,P=(x,y,z,o)=>puff({x:p.x+x,y:p.y+y,z:p.z+z,drag:D,...o});
  puff({x:p.x,y:p.y+40,z:p.z,s:130,ds:420,life:.9,a:1,add:6,c:[3,2.4,1.7],drag:0});
  // 갓: 함께 솟아오르며 옆으로 퍼진다
  for(let i=0;i<150;i++){const hot=i%2,a=rnd(TAU),r=Math.sqrt(rnd()),e=rnd(-1,1)*Math.sqrt(1-r*r*.7),k=r*44;P(Math.cos(a)*r*34,40+e*24,Math.sin(a)*r*34,{vx:Math.cos(a)*k,vy:98+e*17-r*r*7,vz:Math.sin(a)*k,s:rnd(23,33),ds:rnd(52,74),life:hot?rnd(6,9):rnd(20,27),a:1,heat:hot?rnd(1.2,2)*(1.1-r*.3):e<0?.2:0,c:e<-.1?[.11,.085,.07]:[.27,.225,.19]})}
  // 갓 아래로 말려 내려오는 테
  for(let i=0;i<48;i++){const a=i/48*TAU+rnd(-.05,.05);P(Math.cos(a)*30,26,Math.sin(a)*30,{vx:Math.cos(a)*52,vy:rnd(74,84),vz:Math.sin(a)*52,s:17,ds:40,life:i%3?rnd(17,23):7,a:1,heat:i%3?.1:1.4,c:[.2,.16,.135]})}
  // 기둥
  for(let i=0;i<100;i++){const h=i/100,a=rnd(TAU),r=rnd(4,20)*(1.5-Math.sin(h*Math.PI)*.8);P(Math.cos(a)*r,10+h*10,Math.sin(a)*r,{vx:Math.cos(a)*rnd(4),vy:3+h*92,vz:Math.sin(a)*rnd(4),s:rnd(14,20),ds:rnd(20,32),life:i%3?rnd(18,25):rnd(6,8),a:1,heat:i%3?.06:1.2,c:[.19,.155,.13]})}
  // 땅을 훑는 먼지
  for(let i=0;i<90;i++){const a=rnd(TAU),k=i%3?rnd(130,250):rnd(20,130);P(Math.cos(a)*20,8,Math.sin(a)*20,{vx:Math.cos(a)*k,vy:rnd(4,26),vz:Math.sin(a)*k,s:rnd(15,23),ds:rnd(46,72),life:rnd(13,20),a:.85,drag:.62,c:groundH(p.x,p.z)<0||G.sea?[.62,.68,.72]:[.42,.36,.29]})}
  for(let i=0;i<60;i++){const a=rnd(TAU),e=rnd(.15,1),k=rnd(150,330);P(0,20,0,{vx:Math.cos(a)*k,vy:e*k*.8,vz:Math.sin(a)*k,s:rnd(3,7),life:rnd(1.4,3.2),a:1,add:3,c:[2.6,1.2,.35],drag:.7,buo:-40})}}
function stepNukes(dt){if(G.fl>0)G.fl=Math.max(0,G.fl-dt*(G.fl>.5?.75:.42));if(G.nks&&G.nks.length){for(const n of G.nks)n.t+=dt;G.nks=G.nks.filter(n=>n.t<5)}
  for(const b of G.bombs)if(b.nk)puff({x:b.p.x,y:b.p.y,z:b.p.z,s:1.6,ds:6,life:1.8,a:.5,c:[.75,.75,.75]})}
function drawNukes(cam){for(const n of G.nks||[]){const R=70+330*n.t,k=Math.pow(1-n.t/5,2)*.55,N=72,w=10+n.t*16;for(const[y,q]of[[14,1],[14+R*.22,.45]]){const r=y>14?R*.95:R;for(let i=0;i<N;i++){const a=i/N*TAU,e=(i+1)/N*TAU;_a.set(n.p.x+Math.cos(a)*r,n.p.y+y,n.p.z+Math.sin(a)*r);_c.set(n.p.x+Math.cos(e)*r,n.p.y+y,n.p.z+Math.sin(e)*r);ribbon(_a,_c,w,w,k*q*1.5,k*q*1.35,k*q*1.1,0,0,cam)}}}}
// 사령부가 무너지는 폭발은 섬광이 가신 뒤 멀리서 보여 준다
const nukeView=()=>!(G.sea&&G.over&&G.t-G.nk>6)&&G.nkp&&(G.over&&G.t-G.nk<14||G.nkw&&!G.over&&G.t-G.nk<5);
// 산에 가리지 않는 쪽을 고른다
function nukeSpotCam(p,c){let best=1e9,ba=0;const a0=Math.atan2(c.position.x-p.x,c.position.z-p.z);for(let i=0;i<32;i++){const a=a0+i/32*TAU;let y=640;for(let j=2;j<=20;j++){const k=j/20,d=1300*k,g=surfH(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d)+25;y=Math.max(y,(g-20)/k+20)}const s=y+Math.abs(wrapA(a-a0))*30;if(s<best){best=s;ba=a;G.nkh=Math.min(y,1000)}}return ba}
function nukeCam(c,dt){const p=G.nkp;if(G.nka===undefined)G.nka=nukeSpotCam(p,c);const a=G.nka+(G.t-G.nk)*.012,R=1300;c.position.set(p.x+Math.sin(a)*R,G.nkh,p.z+Math.cos(a)*R);c.position.y=Math.max(c.position.y,surfH(c.position.x,c.position.z)+30);c.up.set(0,1,0);c.lookAt(p.x,p.y+lerp(140,255,sstep(0,6,G.t-G.nk)),p.z)}
function hudNuke(x,W,H,k,F,T,pl){const t=document.body.classList.contains('touch');
  for(const b of G.bombs)if(b.nk){const p=proj(b.p);if(p.b)continue;const c=b.side?RD:YL,s=13*k,h=Math.max(0,b.p.y-surfH(b.p.x,b.p.z)),vy=-b.v.y,tt=(-vy+Math.sqrt(vy*vy+38*h))/19;x.strokeStyle=c;x.beginPath();x.moveTo(p.x-s,p.y-s*.8);x.lineTo(p.x+s,p.y-s*.8);x.lineTo(p.x,p.y+s);x.closePath();x.stroke();F(15,1);T(`핵폭탄 ${tt.toFixed(1)}초`,p.x,p.y+s+13*k,c)}
  if(G.nkr&&nukes()>0&&pl.st!=='off'){F(20,1);T(`${t?'핵 버튼':'N'}: 핵폭탄 투하 (사령부 -${G.nkd}%)`,W/2,H*.40,(G.t*4%1)<.65?YL:'#ff9c4b')}}
