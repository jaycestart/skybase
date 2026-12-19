// ===== 특수무장, 스킬, 보급품, 임무, 전장 이벤트 =====
const SPW={
  multi:{n:3,name:'다중 미사일',c:0,l:1,d:'앞쪽 적 최대 5대에 유도 미사일을 한꺼번에 쏩니다.'},
  rocket:{n:4,name:'로켓 포드',c:1200,l:2,d:'로켓 14발을 퍼붓습니다. 건물에 강합니다.'},
  laser:{n:4,name:'레이저포',c:2600,l:4,d:'2초 동안 앞을 태우는 광선을 쏩니다.'},
  bunker:{n:2,name:'벙커버스터',c:3400,l:6,d:'건물을 따라가는 대형 유도탄 한 발로 큰 피해를 줍니다.'}};
const SKL={
  heal:{name:'긴급 수리',l:1,cd:40,c:0,d:v=>`기체 체력을 ${38+v*7}% 회복합니다.`},
  emp:{name:'전자 교란',l:1,cd:45,c:0,d:v=>`주변 적 미사일과 방공 시설, 적기를 ${4+v}초 동안 먹통으로 만듭니다.`},
  od:{name:'오버드라이브',l:2,cd:45,c:800,d:v=>`${7+v}초 동안 빨라지고 연사 속도가 오르며 부스터를 마음껏 씁니다.`},
  drone:{name:'드론 호출',l:3,cd:60,c:1400,d:v=>`함께 싸우는 드론 ${v>2?3:2}대를 ${24+v*3}초 동안 부릅니다.`},
  shield:{name:'에너지 방어막',l:4,cd:50,c:2000,d:v=>`${(3.4+v*.6).toFixed(1)}초 동안 피해를 받지 않습니다.`},
  strike:{name:'공습 요청',l:5,cd:70,c:2800,d:v=>`조준한 적 건물에 폭탄 ${5+v}발을 떨어뜨립니다.`}};
const skUp=v=>350*v;
const RANKS=['훈련병','소위','중위','대위','소령','중령','대령','준장','소장','중장','대장'];
const rank=l=>RANKS[Math.min(RANKS.length-1,l/2|0)];

// ---- 보상, 연속 격추 ----
function got(g,x,t,stat){if(stat)G.stats[stat]=(G.stats[stat]||0)+1;
  if(stat==='air'){G.stk=G.t-(G.stt??-99)<15?(G.stk||0)+1:1;G.stt=G.t;if(G.stk>1){const b=40*Math.min(G.stk,8);G.big={t:`${G.stk}연속 격추`,s:`+${b}`,d:1.8};g+=b;snd.beep(700+G.stk*90,.16,.06);mprog('streak',G.stk,true)}mprog('air')}if(stat==='gnd')mprog('gnd');
  earn(g,x,t)}

// ---- 임무 ----
const MIS={air:['적 기체 %대 격추',[5,8,12],55],gnd:['적 건물 %개 파괴',[3,5,8],80],item:['보급품 %개 획득',[2,4],110],sp:['특수무장 %번 사용',[4,8],45],sk:['스킬 %번 사용',[4,7],45],tk:['공중 기술 %번 사용',[5,10],35],win:['작전 %번 성공',[1,2],450],streak:['%연속 격추',[2,3,4],140],net:['친구와 %판 하기',[1,2],500]};
const misText=m=>seaT(MIS[m.t][0].replace('%',m.n));
function fillMissions(){SV.mis=(SV.mis||[]).filter(m=>m&&MIS[m.t]&&m.p<m.n);const ks=Object.keys(MIS);while(SV.mis.length<3){const t=pick(ks.filter(k=>!SV.mis.some(m=>m.t===k))),n=pick(MIS[t][1]);SV.mis.push({t,n,p:0,r:Math.round(MIS[t][2]*n*(1+SV.lvl*.06)/10)*10})}}
function mprog(t,k=1,max){for(const m of SV.mis||[])if(m.t===t&&m.p<m.n){m.p=Math.min(m.n,max?Math.max(m.p,k):m.p+k);if(m.p>=m.n){earn(m.r,m.r*.3|0,`임무 완료: ${misText(m)} +${m.r}`);snd.ok()}}}

// ---- 보급품 ----
const ITEMS={gold:['골드',0xd8a520,[6,4,.8]],fix:['수리 키트',0x3fae6a,[.8,5,1.6]],ammo:['탄약',0x4d7fb0,[.8,2.4,6]],od:['오버드라이브',0xc0502c,[6,1.4,.6]]};
const IK=Object.keys(ITEMS),IG={};
function itemMesh(t){if(!IG[t]){const k=new Kit;k.box(0,-2,0,4.6,4,4.6,ITEMS[t][1]).box(0,-2.2,0,5,.5,5,0x2c3236).box(0,1.8,0,5,.5,5,0x2c3236);for(const a of[-1,1])for(const b of[-1,1])k.box(a*2.3,-2,b*2.3,.5,4,.5,0x2c3236);k.dome(0,11,0,7.5,0xe6e2d4,.42);for(let i=0;i<6;i++){const a=i/6*TAU,g=new THREE.CylinderGeometry(.06,.06,12.4,4);g.rotateZ(-.48);k.add(g,Math.cos(a)*3.8,7.4,-Math.sin(a)*3.8,0xd8d4c6,0,a,0)}IG[t]=k.mesh()}matB=matB||stdMat({vertexColors:true,roughness:.78,metalness:.08,side:THREE.DoubleSide},true);const o=new THREE.Mesh(IG[t],matB);G.scene.add(o);return o}
function addItem(t,p,id){G.items=G.items||[];const i={id:id||(G.iid=(G.iid||0)+1),t,p:p.clone(),life:55,o:itemMesh(t),isItem:true};G.items.push(i);if(NET.on&&NET.host)NET.all(['i',i.id,IK.indexOf(t),n1(p.x),n1(p.y),n1(p.z)]);return i}
function dropItem(pl){if(NET.guest||pl.skin==='drone')return;const big=pl.skin==='fort'||pl.skin==='ace';if(!big&&rnd()>.34)return;for(let i=0;i<(pl.skin==='fort'?4:1);i++)addItem(big&&i===0?'od':pick(['gold','gold','fix','ammo','ammo','od']),pl.pos.clone().add(new V3(i*90-(i?150:0),0,i*40)))}
function delItem(i){G.scene.remove(i.o);G.items=G.items.filter(x=>x!==i)}
function stepItems(dt){for(const i of[...(G.items||[])]){i.life-=dt;const fl=Math.max(150,surfH(i.p.x,i.p.z)+90);if(i.p.y>fl)i.p.y=Math.max(fl,i.p.y-26*dt);i.o.position.copy(i.p);i.o.position.y+=Math.sin(G.t*1.3+i.id)*1.5;i.o.rotation.y+=dt*.7;if(i.life<0){delItem(i);continue}
    if(i.ask>0){i.ask-=dt;continue}const me=G.player;if(me&&!me.dead&&me.st!=='off'&&me.pos.distanceTo(i.p)<75){if(NET.guest){i.ask=1;NET.to(0,['ig',i.id])}else{if(NET.on)NET.all(['id',i.id]);takeItem(i.t);delItem(i)}continue}
    if(!NET.guest&&!G.planes.some(p=>p.hum&&!p.dead&&p.pos.distanceTo(i.p)<1300))for(const pl of G.planes)if(!pl.hum&&!pl.demo&&!pl.boss&&pl.role!=='bomb'&&pl.dying===undefined&&pl.pos.distanceTo(i.p)<60){pl.hp=Math.min(pl.max,pl.hp+pl.max*.5);if(NET.on)NET.all(['id',i.id]);delItem(i);break}}}
function takeItem(t){const pl=G.player;snd.beep(990,.1,.07);setTimeout(()=>snd.beep(1480,.16,.06),90);mprog('item');const g=150+G.stg*10;if(t==='gold')earn(g,0,`보급품: 골드 +${g}`);if(!pl)return;const c=caps();
  if(t==='fix'){pl.hp=Math.min(pl.max,pl.hp+pl.max*.5);msg('보급품: 기체 수리','#8dffcf')}if(t==='ammo'){pl.msl=Math.min(c.msl+6,pl.msl+6);pl.bomb=Math.min(c.bomb+2,pl.bomb+2);pl.sp=Math.min(c.sp+1,pl.sp+1);pl.flare=4;msg('보급품: 탄약 보충','#8dffcf')}if(t==='od'){G.od=Math.max(G.od||0,10);msg('보급품: 오버드라이브','#ffb02e')}}
function stepEvents(dt){G.evT-=dt;if(G.evT<0){G.evT=rnd(50,70);const a=rnd(TAU),p=new V3(Math.cos(a)*900,1100,Math.sin(a)*900);const ks=['gold','ammo','fix','od'];for(let i=0;i<3;i++)addItem(pick(ks),p.clone().add(new V3(i*180-180,i*30,i*60)));for(const s of[0,1])if(s===0||G.pvp)tell(s,'전장 가운데에 보급품이 떨어집니다','#ffd866',5);snd.beep(1050,.2,.06)}}

// ---- 특수무장 ----
const mul=()=>pw('msl');
function beamHit(p,dir,len,side,fp,fb,dps,dt,own){let end=len;for(const s of[200,400,600,800,1000,1200,1400,1600])if(s<len){const x=p.x+dir.x*s,z=p.z+dir.z*s;if(p.y+dir.y*s<surfH(x,z)){end=s;break}}
  for(const q of G.planes){if(q.side===side||q.dead||q.dying!==undefined)continue;_a.copy(q.pos).sub(p);const t=_a.dot(dir);if(t<0||t>end)continue;if(_a.addScaledVector(dir,-t).length()<q.r*1.3+t*.006){hurtPlane(q,dps*dt*fp,own);flashFuse(q)}}
  for(const b of G.bases[side?0:1].list){if(b.dead)continue;_a.copy(b.pos).sub(p);const t=_a.dot(dir);if(t<0||t>end+60)continue;if(_a.addScaledVector(dir,-t).length()<b.r*.9){hurtB(b,dps*dt*fb,own);end=Math.min(end,t);puff({x:b.pos.x+rnd(-5,5),y:b.pos.y+rnd(-2,6),z:b.pos.z+rnd(-5,5),s:2.5,ds:9,life:.5,a:.8,heat:1.6,c:[.2,.17,.14]});break}}
  return end}
function useSpecial(pl,cand){if(pl.scd>0||pl.lz>0)return;if(pl.sp<=0){msg(`${SPW[SV.sw].name} 없음. 기지에서 보급하세요`,'#ff9c6b');snd.no();pl.scd=.4;return}
  fwdOf(pl.h,pl.p,_f);const ang=T=>_a.copy(T.pos).sub(pl.pos).normalize().angleTo(_f),f=_f.clone();
  if(SV.sw==='multi'){const l=cand.map(T=>[T,ang(T),T.pos.distanceTo(pl.pos)]).filter(a=>a[1]<.62&&a[2]<(G.lockR||2700)*1.1).sort((a,b)=>(a[0].isB?.25:0)+a[1]-(b[0].isB?.25:0)-b[1]).slice(0,5);if(!l.length){msg('앞쪽에 표적이 없습니다','#ff9c6b',1.5);snd.no();pl.scd=.4;return}
    for(let i=0;i<5;i++){const T=l[i%l.length][0],s=(i-2);_a.set(s*1.5,-1,0).applyQuaternion(pl.q).add(pl.pos);_b.set(s*.16,.05,-1).applyQuaternion(pl.q);fireMissile(_a,_b,0,T,{owner:pl,v0:pl.speed+30,v:620,dmg:pl.mdmg*.8,gdmg:pl.mg*.8,turn:2.3,life:7,rad:17})}snd.missile();pl.scd=1}
  else if(SV.sw==='rocket'){pl.rk=14;pl.rkt=0;pl.scd=1.4}
  else if(SV.sw==='laser'){pl.lz=2;pl.scd=2.4}
  else{let T=G.tgt&&G.tgt.isB?G.tgt:cand.filter(q=>q.isB&&ang(q)<.4&&q.pos.distanceTo(pl.pos)<3600).sort((a,b)=>ang(a)-ang(b))[0];if(!T){msg('앞쪽에 적 건물이 없습니다','#ff9c6b',1.5);snd.no();pl.scd=.4;return}fireMissile(_a.set(0,-2,0).applyQuaternion(pl.q).add(pl.pos),f,0,T,{owner:pl,v0:pl.speed,v:430,dmg:150,gdmg:950*mul(),turn:1.4,life:13,rad:18,big:1.5});snd.missile();pl.scd=1.5}
  pl.sp--;mprog('sp')}

// ---- 스킬 ----
const skCd=k=>SKL[k].cd*(1-.1*(G.bases[0].lv('lab')||0))*(SV.jet==='x99'?.85:1);
function useSkill(i){const pl=G.player,k=SV.sk[i];if(!k||!pl||pl.dead||pl.st==='off'||G.over||G.mode!=='war')return;if(G.skc[i]>0){snd.no();return}const v=SV.skl[k]||1;
  if(k==='heal'){if(pl.hp>=pl.max){msg('기체가 멀쩡합니다','#8dffcf',1.2);return}pl.hp=Math.min(pl.max,pl.hp+pl.max*(.38+v*.07));msg('긴급 수리 완료','#8dffcf',1.6)}
  else if(k==='emp'){applyEmp(pl.pos,0,4+v);if(NET.on)NET.all(['z',NET.abs(0),n1(pl.pos.x),n1(pl.pos.y),n1(pl.pos.z),4+v])}
  else if(k==='od'){G.od=7+v;msg('오버드라이브','#ffb02e',1.6)}
  else if(k==='shield'){pl.god=Math.max(pl.god||0,3.4+v*.6);pl.shd=pl.god}
  else if(k==='drone'){if(NET.guest)NET.to(0,['w',v]);else callDrones(pl,v);msg('드론이 합류합니다','#7fd0ff',2)}
  else{fwdOf(pl.h,pl.p,_f);let T=G.tgt&&G.tgt.isB?G.tgt:null;if(!T)T=G.bases[1].list.filter(b=>!b.dead).sort((a,b)=>_a.copy(a.pos).sub(pl.pos).normalize().angleTo(_f)-_b.copy(b.pos).sub(pl.pos).normalize().angleTo(_f))[0];if(!T||T.pos.distanceTo(pl.pos)>6000){msg('적 건물을 조준하세요','#ff9c6b',1.6);snd.no();return}if(NET.guest)NET.to(0,['y',T.gx,T.gz,v]);else airStrike(0,T.gp,pl,v);msg('공습이 시작됩니다','#ffb02e',2.4)}
  G.skc[i]=skCd(k);snd.beep(620,.1,.07);setTimeout(()=>snd.beep(930,.18,.06),70);mprog('sk')}
function applyEmp(pos,side,dur){for(let i=0;i<90;i++){const a=rnd(TAU),e=rnd(-1,1),c=Math.sqrt(1-e*e),s=rnd(500,900);puff({x:pos.x,y:pos.y,z:pos.z,vx:Math.cos(a)*c*s,vy:e*s,vz:Math.sin(a)*c*s,s:1.4,ds:5,life:rnd(.5,.9),a:1,add:2.4,c:[.4,1.2,2.4],drag:.6})}snd.noise(.9,5000,200,.3,'bandpass',2);
  for(const m of G.missiles)if(m.side!==side&&m.pos.distanceTo(pos)<2600){m.target=null;if(NET.on&&!m.cos&&m.mid)NET.all(['mf',m.mid])}for(const b of G.bases[side?0:1].list)if(!b.dead&&b.gp.distanceTo(pos)<2600)b.emp=dur;for(const p of G.planes)if(p.side!==side&&!p.hum&&p.pos.distanceTo(pos)<2600)p.emp=dur*.8;
  if(side===1&&G.player&&G.player.pos.distanceTo(pos)<2600&&!(G.player.god>0)){G.emp=2.6;G.lock=0;msg('전자 교란 피격. 락온을 쓸 수 없습니다','#ff7a66',2.6)}}
function callDrones(pl,v){for(let i=0;i<(v>2?3:2);i++){_a.set(i*16-12,4,26).applyQuaternion(pl.q).add(pl.pos);const d=addPlane('drone',pl.side,_a,pl.h,{role:'cap',speed:pl.speed,boss:pl});d.p=pl.p;d.ttl=24+v*3;d.max=d.hp=55+v*8;d.dmg=1.1;d.agi=1;d.mcd=3}}
function airStrike(side,gp,own,v){const c=gp.clone();for(let i=0;i<5+v;i++)G.later.push({t:1.6+i*.28,f:()=>{const p=c.clone().add(new V3(rnd(-38,38),650,rnd(-38,38)));addBomb(p,new V3(0,-150,0),side,own,300+v*30)}})}

// ---- 공중 요새, 레이저 방공탑 ----
function fortGuns(pl,dt){pl.ft=(pl.ft||0)-dt;if(pl.ft>0)return;pl.ft=.07;pl.fk=(pl.fk||0)+1;if(pl.fk%26>16)return;let T=null,bd=1300;for(const q of G.planes)if(q.side!==pl.side&&!q.dead&&q.dying===undefined){const d=q.pos.distanceTo(pl.pos);if(d<bd){bd=d;T=q}}if(T)aiGun(pl,T);
  if(T&&T.hum&&G.pmcd<=0){G.pmcd=G.maxPm*1.2;shootM(pl,T)}}
function stepLaser(b,B,E,dt){b.cd-=dt;if(b.cd>0)return;const R=800+b.l*100,hd=q=>{aimDir(b.pos,q,ZERO,1e6,_c);b.o.head.rotation.y=Math.atan2(-_c.x,-_c.z)-b.o.rotation.y;_a.copy(b.gp);_a.y+=b.D.my||19.5;G.beams.push({a:_a.clone(),b:q.clone(),t:.12,c:B.side?[6,1.4,1]:[1,3.4,7],w:.5})};
  if(!NET.guest){const m=G.missiles.find(m=>m.side!==B.side&&!m.kill&&m.pos.distanceTo(b.pos)<R*.75);if(m){m.kill=true;if(NET.on&&m.mid)NET.all(['mx',m.mid]);b.cd=5-b.l*.6;hd(m.pos);return}}
  let T=null,bd=R;for(const q of E){const d=q.pos.distanceTo(b.pos);if(d<bd&&q.pos.y>surfH(q.pos.x,q.pos.z)+8){bd=d;T=q}}if(!T){b.o.head.rotation.y+=dt*.3;return}b.n=(b.n||0)+1;b.cd=b.n%10===0?3:.1;hd(T.pos);if(NET.guest?T.player:!(T.hum&&T.rem))hurtPlane(T,(strong(B.side)?1.8:1*G.edmg)*LMUL(b.l),b)}

// ---- 내 기체에 매 순간 ----
function sysStep(pl,dt,cand){pl.scd=(pl.scd||0)-dt;if(G.od>0)G.od-=dt;if(G.emp>0)G.emp-=dt;if(pl.shd>0)pl.shd-=dt;
  for(const i of[0,1])if(G.skc[i]>0&&(G.skc[i]-=dt)<=0)snd.beep(1320,.08,.04);
  if(INP.sp){INP.sp=false;useSpecial(pl,cand)}if(INP.s1){INP.s1=false;useSkill(0)}if(INP.s2){INP.s2=false;useSkill(1)}
  fwdOf(pl.h,pl.p,_f);
  if(pl.rk>0&&(pl.rkt-=dt)<0){pl.rkt=.07;pl.rk--;const f=_f.clone(),T=G.tgt;if(T&&T.pos.distanceTo(pl.pos)<1900){aimDir(pl.pos,T.pos,T.vel||ZERO,700,_c);if(_c.angleTo(f)<.12)f.lerp(_c,.8)}f.x+=rnd(-.018,.018);f.y+=rnd(-.018,.018);f.z+=rnd(-.018,.018);_a.set(pl.rk%2?3:-3,-.8,0).applyQuaternion(pl.q).add(pl.pos);fireMissile(_a,f,0,null,{owner:pl,v0:pl.speed+250,v:760,dmg:34*mul(),gdmg:72*mul(),life:3,rad:12});snd.noise(.25,2600,400,.25,'bandpass')}
  if(pl.lz>0){pl.lz-=dt;pl.lzf=G.t;const f=_f.clone(),T=G.tgt;if(T&&T.pos.distanceTo(pl.pos)<1800){_c.copy(T.pos).sub(pl.pos).normalize();if(_c.angleTo(f)<.11)f.copy(_c)}const p=_b.set(0,-.4,-9).applyQuaternion(pl.q).add(pl.pos).clone(),e=beamHit(p,f,1700,0,1,1.7,115*mul(),dt,pl);pl.beam={a:p,b:p.clone().addScaledVector(f,e)};G.shake=Math.max(G.shake,.12);if((pl.ls=(pl.ls||0)-dt)<0){pl.ls=.1;snd.beep(240,.12,.06,'sawtooth')}}else pl.beam=null}
let shG,shM;function shieldMesh(pl){if(!pl.shm){shG=shG||new THREE.SphereGeometry(1,40,24);shM=shM||new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,uniforms:{k:{value:1}},vertexShader:'varying vec3 n,v,o;void main(){o=position;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v,o;void main(){float f=pow(1.-abs(dot(n,v)),3.);float g=smoothstep(.94,1.,abs(sin(o.y*22.)))*.10;gl_FragColor=vec4(vec3(.15,.75,1.5)*(f*.9+g*f+.012),1.);}'});pl.shm=new THREE.Mesh(shG,shM);pl.shm.scale.setScalar(pl.r*1.12);pl.shm.renderOrder=8;pl.o.add(pl.shm)}pl.shm.visible=pl.shd>.8||pl.shd%.2>.1}
function drawSys(cam){G.beams=(G.beams||[]).filter(b=>(b.t-=1/60)>0);const B=(a,b,w,c)=>{const n=8;for(let i=0;i<n;i++){_a.copy(a).lerp(b,i/n);_c.copy(a).lerp(b,(i+1)/n);const g=cam.distanceTo(_a)*.0011;ribbon(_a,_c,w+g,w+g,c[0],c[1],c[2],0,0,cam);ribbon(_a,_c,w*3.4+g,w*3.4+g,c[0]*.12,c[1]*.12,c[2]*.12,0,0,cam)}};
  for(const b of G.beams)B(b.a,b.b,b.w,b.c);
  for(const pl of G.planes){if(pl.beam&&!pl.dead)B(pl.beam.a,pl.beam.b,.8,pl.side?[7,1.2,1.6]:[1.2,4,8]);
    if(pl.shd>0&&!pl.dead)shieldMesh(pl);else if(pl.shm)pl.shm.visible=false}
  for(const i of G.items||[]){const c=ITEMS[i.t][2],d=cam.distanceTo(i.p),w=1+d*.0012;_a.copy(i.p);_a.y-=900;_a.y=Math.max(_a.y,0);_c.copy(i.p);_c.y+=700;const k=.16*(i.life<8?.5+.5*Math.sin(i.life*8):1);ribbon(_a,i.p,w*.3,w,c[0]*k*.2,c[1]*k*.2,c[2]*k*.2,0,0,cam);ribbon(i.p,_c,w,w*.3,c[0]*k,c[1]*k,c[2]*k,0,0,cam)}}
