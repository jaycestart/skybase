// ===== 친구와 하기. 방장 화면이 글을 옮기고 AI·건물·승패를 정한다 =====
// 내 기체와 내 무기는 내 화면이 정한다. 사람에게 날아가는 미사일은 맞는 사람 화면이 정한다(회피가 보이는 대로 되게).
const NVER=5,SKK=Object.keys(SKINS),BTK=Object.keys(BDEF),packLay=l=>l.map(a=>[BTK.indexOf(a[0]),a[1],a[2],a[3]]),LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fin=(v,a=-1e5,b=1e5)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):0};
const NET={on:false,host:false,me:0,code:null,key:null,ws:null,st:'off',pl:{},cfg:{m:'coop',f:1,s:0,d:0},tm:{},acc:new Map,dead:new Set,rtt:{},mc:0,
  get guest(){return this.on&&!this.host},abs:s=>s^(G.flip||0),
  ids(){return Object.keys(this.pl).map(Number)},
  mates(side){return this.ids().filter(p=>p!==this.me&&(this.tm[p]||0)===this.abs(side))},
  plane(pid){return G.planes.find(p=>p.hum&&p.pid===pid&&!p.dead&&!p.gone)},
  who(pid){return this.plane(pid)||{hum:true,pid,side:(this.tm[pid]||0)^(G.flip||0),name:this.pl[pid]?.name||'친구',gone:true}},
  send(to,m){const w=this.ws;if(w&&w.readyState===1)w.send(to+JSON.stringify(m))},
  all(m){this.send('*',m)},to(p,m){this.send(String(p),m)},
  // ---- 연결 ----
  connect(first){this.close();this.first=first;this.t0=performance.now();this.st='wait';this.dial()},
  dial(){if(this.st==='off')return;const re=this.st==='re',mk=this.first.t==='create';let w;try{w=mk?P2P.host(NVER):P2P.guest(re?this.code:this.first.code)}catch(e){return this.fail('이 브라우저에서는 친구와 할 수 없습니다.')}this.ws=w;const old=()=>w!==this.ws;
    w.onopen=()=>{if(old())return w.close();if(!mk)w.send(JSON.stringify(this.st==='re'?{t:'join',key:this.key,v:NVER}:this.first))};
    w.onmessage=e=>{if(old())return;try{this.recv(e.data)}catch(x){console.error('net',x)}};
    w.onclose=()=>{if(old()||this.st==='off')return;const el=performance.now()-this.t0;
      if(this.st==='in'){this.st='re';this.t0=performance.now();if(G.mode==='war')msg('연결이 끊겨 다시 잇는 중','#ff9c6b',4);lobbyDraw();setTimeout(()=>this.dial(),600)}
      else if(w.fatal||mk||el>(this.st==='re'?23000:30000))this.fail(this.st==='re'?'연결이 끊겨 방에서 나왔습니다.':w.why||P2P.BLOCKED);
      else setTimeout(()=>this.dial(),1200)}},
  close(){this.st='off';const w=this.ws;this.ws=null;if(w)try{w.close()}catch(e){}this.code=this.key=null;this.pl={};this.host=false;if(!this.on)this.me=0},
  leave(){if(this.ws&&this.ws.readyState===1)this.ws.send('{"t":"leave"}');if(this.on)endNet();this.close()},
  fail(m){const was=this.on;this.close();if(was){endNet();clearSky();setStage()}NET.me=0;openLobby();lobbyMsg(m,1)},
  recv(s){if(typeof s!=='string')return;if(s[0]==='{'){const d=JSON.parse(s);
      if(d.t==='seat'){const re=this.st==='re';this.st='in';this.me=d.id;this.code=d.code;this.key=d.key;this.host=d.id===0;if(re){if(this.host)this.sig='';else this.to(0,['me',this.card()]);lobbyDraw();return}this.pl={[d.id]:this.card()};this.tm={};if(this.host)this.cfg={m:'coop',f:1,s:+!!G.sea,d:0};else this.to(0,['me',this.card()]);lobbyDraw()}
      else if(d.t==='out'){const n=this.pl[d.id]?.name;delete this.pl[d.id];if(d.id===0&&!this.host)return this.fail('방장이 나가서 방이 닫혔습니다.');const p=this.plane(d.id);if(p)removePlane(p);if(n&&this.on)msg(`${n} 나감`,'#ff9c6b');if(this.host){this.lobby();if(this.on&&G.pvp)for(const s of[0,1])if(!this.ids().some(p=>(this.tm[p]||0)===this.abs(s)))endWar(s===1,'상대가 모두 나갔습니다')}lobbyDraw()}
      else if(d.t==='err')this.fail(String(d.m));return}
    const from=+s[0],m=JSON.parse(s.slice(1));if(Array.isArray(m)&&H[m[0]])H[m[0]](m,from)},
  card(){return{name:(SV.name||'조종사').slice(0,8),lvl:SV.lvl,jet:SV.jet,b:packLay((G.realSV||SV).b),fb:packLay((G.realSV||SV).fb)}},
  lobby(){if(!this.host)return;const p={};for(const i of this.ids()){const c=this.pl[i];p[i]=[c.name,c.lvl,c.jet,this.tm[i]||0]}this.all(['L',p,this.cfg,this.on?1:0]);lobbyDraw()},
  // ---- 판정 전달 ----
  hit(pl,d){const k='h'+pl.nid,a=this.acc.get(k)||{m:['h',pl.nid,0],to:pl.hum?pl.pid:0};a.m[2]+=d;this.acc.set(k,a)},
  hitB(b,d){const k='b'+b.side+b.gx+','+b.gz,a=this.acc.get(k)||{m:['H',this.abs(b.side),b.gx,b.gz,0],to:0};a.m[4]+=d;this.acc.set(k,a)},
  missile(m){m.mid=this.me*1e6+(++this.mc);const T=m.target;this.all(['m',m.mid,m.owner&&m.owner.nid!==undefined?m.owner.nid:-1,this.abs(m.side),...[m.pos.x,m.pos.y,m.pos.z].map(n1),...[m.dir.x,m.dir.y,m.dir.z].map(n3),this.tref(T),m.speed|0,m.vmax,m.turn,Math.round(m.dmg),m.life,m.rad,m.big])},
  // ---- 남의 기체 움직이기 ----
  glide(pl,dt){const n=pl.net;if(!n)return;n.t+=dt;const k=1-Math.exp(-dt*9);fwdOf(n.h,n.p,_f);n.pos.addScaledVector(_f,n.sp*dt);const cb=Math.cos(n.b),sb=Math.sin(n.b),cp=Math.cos(n.p),cc=(cp<0?-1:1)*Math.max(.22,Math.abs(cp));if(n.t<.5){n.h-=(n.rx*cb-n.ru*sb)*dt/cc;n.p+=(n.rx*sb+n.ru*cb)*dt}
    if(pl.pos.distanceToSquared(n.pos)>160000){pl.pos.copy(n.pos);pl.h=n.h;pl.p=n.p;pl.b=n.b}pl.h+=wrapA(n.h-pl.h)*k;pl.p+=wrapA(n.p-pl.p)*k;pl.b+=wrapA(n.b-pl.b)*k;pl.rx=n.rx;pl.ru=n.ru;pl.speed=n.sp;pl.ab+=((n.fl&1)-pl.ab)*Math.min(1,dt*4);
    pl.pos.lerp(_a.copy(n.pos).addScaledVector(_f,-n.sp*dt),1-Math.exp(-dt*6));pl.lean+=(-clamp(n.rx/(1.08*pl.agi),-1,1)*(S_B2(pl)?.6:1.2)-pl.lean)*Math.min(1,dt*4.2)},
  remote(pl,dt){const n=pl.net;if(!n)return;if(n.t>(pl.hum?3:1.6)){removePlane(pl);return}pl.gcd-=dt;const st=n.fl;techSeen(pl,st);pl.shd=st&4?.6:Math.min(pl.shd||0,0);
    if(st&2&&pl.gcd<0){if(pl.hum){pl.gcd=.06;fwdOf(pl.h,pl.p,_c);const T=this.ref(n.tg);if(T&&T.pos.distanceTo(pl.pos)<1500){aimDir(pl.pos,T.pos,T.vel||ZERO,1150,_a);if(_a.angleTo(_c)<.07)_c.copy(_a)}_b.set(1.4,.5,-5).applyQuaternion(pl.q).add(pl.pos);fireBullet(_b,_c,pl.side,0,pl);G.bullets.at(-1).cos=true;if(G.player&&pl.pos.distanceTo(G.player.pos)<500)snd.gun()}
      else{pl.gcd=.1;const T=this.ref(n.tg);if(T)aiGun(pl,T)}}
    if(st&32){fwdOf(pl.h,pl.p,_c);const T=this.ref(n.tg);let e=1700;if(T&&T.pos.distanceTo(pl.pos)<1800){_a.copy(T.pos).sub(pl.pos);const d=_a.length();_a.divideScalar(d);if(_a.angleTo(_c)<.16){_c.copy(_a);e=d}}pl.beam={a:pl.pos.clone().addScaledVector(_c,9),b:pl.pos.clone().addScaledVector(_c,e)}}else pl.beam=null},
  ref(t){if(t==null||t<0)return null;if(Array.isArray(t)){const B=G.bases[(t[0]&1)^(G.flip||0)],b=B.at(t[1],t[2]);return b&&!b.dead?b:null}if(t<10)return this.plane(t);return G.planes.find(p=>p.nid===t&&!p.dead&&p.dying===undefined)||null},
  tref(T){return!T||T.gone||T.dead?-1:T.isB?[this.abs(T.side),T.gx,T.gz]:T.nid},
  feed(pl,a,i,lag){const n=pl.net=pl.net||{pos:new V3};[n.h,n.p,n.b]=[fin(a[i+3]),fin(a[i+4]),fin(a[i+5])];n.sp=fin(a[i+6],0,600);n.rx=fin(a[i+7],-4,4);n.ru=fin(a[i+8],-4,4);n.fl=a[i+9]|0;n.t=0;n.pos.set(fin(a[i]),fin(a[i+1]),fin(a[i+2])).addScaledVector(fwdOf(n.h,n.p,_f),n.sp*lag);pl.st=n.fl&8?'off':'fly';pl.nk=n.fl&16?1:0;pl.offT=0},
  pack(p){return[n1(p.pos.x),n1(p.pos.y),n1(p.pos.z),n3(wrapA(p.h)),n3(wrapA(p.p)),n3(wrapA(p.b)),Math.round(p.speed),n3(p.rx),n3(p.ru)]},
  lag(p){return Math.min(.22,(this.rtt[p]||.12)/2)},
  // ---- 매 순간 보내기 ----
  tick(dt){if(this.st!=='in'){if(this.st==='off')return}this.pt=(this.pt||0)-dt;if(this.pt<0){this.pt=2;this.all(['p',performance.now()|0])}if(!this.on)return;
    this.ht=(this.ht||0)-dt;if(this.ht<0){this.ht=.09;for(const a of this.acc.values()){const i=a.m.length-1;a.m[i]=n1(a.m[i]);this.to(a.to,a.m)}this.acc.clear()}
    const full=this.ws&&this.ws.bufferedAmount>40000;this.ut=(this.ut||0)-dt;if(this.ut<0&&!full){const p=G.player;if(p&&!p.dead){this.ut=.075;const fl=(p.ctl.boost&&p.ab>.3?1:0)|(G.t-(p.gf??-9)<.12?2:0)|(p.shd>0?4:0)|(p.st==='off'?8:0)|(p.lz>0?32:0)|techBits(p);this.all(['u',SKK.indexOf(p.skin),...this.pack(p),fl,Math.round(p.hp/p.max*100),this.tref(G.tgt)])}else{this.ut=.5;this.all(['u',-1])}}
    if(!this.host)return;this.at=(this.at||0)-dt;if(this.at<0&&!full){this.at=.1;const l=G.planes.filter(p=>!p.hum&&p.dying===undefined&&!p.gone&&!p.demo).map(p=>[p.nid,SKK.indexOf(p.skin),this.abs(p.side),...this.pack(p),(p.ctl.boost?1:0)|(G.t-(p.gf??-9)<.22?2:0)|(p.god>0?4:0)|(p.st==='off'?8:0)|(p.nk?16:0)|techBits(p),Math.round(p.hp/p.max*100),G.t-(p.gf??-9)<.22?this.tref(p.gt):-1]);for(let i=0;i<l.length;i+=12)this.all(['a',l.slice(i,i+12)])}
    this.bt=(this.bt||0)-dt;if(this.bt<0){this.bt=.35;const s=G.locs.map(B=>B.list.map(b=>b.t+b.gx+','+b.gz+b.l).join()).join('|');if(s!==this.sig){this.sig=s;for(const i of[0,1])this.all(['B',i,layOf(G.locs[i])])}this.all(['b',Math.round(G.wt*10)/10,...G.locs.map(B=>B.list.map(b=>b.dead?-1:Math.max(1,Math.round(b.hp/b.max*200))))])}},
  // ---- 시작 ----
  go(to){const d={m:this.cfg.m,f:this.cfg.f,d:G.dif,s:+!!G.sea,n:G.stg,eh:n3(G.ehp),tm:this.tm,w:n1(G.wt||0),b:G.locs.map(layOf)};this.send(to,['go',d])},
  start(){if(!this.host||this.on)return;const ids=this.ids(),pv=this.cfg.m==='pvp';if(ids.length<2){toast('친구가 들어와야 시작할 수 있습니다');snd.no();return}if(pv&&new Set(ids.map(i=>this.tm[i]||0)).size<2){toast('두 편에 한 명 이상 있어야 합니다');snd.no();return}if(!pv)this.tm={};
    const cap=t=>ids.find(i=>(this.tm[i]||0)===t),sea=!!this.cfg.s,own=t=>(this.pl[cap(t)][sea?'fb':'b']||[]).map(a=>[BTK[a[0]],a[1],a[2],a[3]]);const n=pv?1+(Math.random()*6|0):sea?SV.ss:SV.stage;
    beginNet({m:this.cfg.m,f:this.cfg.f,d:this.cfg.d,s:this.cfg.s,n,tm:this.tm},pv?this.cfg.f?sea?[SFAIR,SFAIR]:[FAIR,FAIR]:[own(0),own(1)]:null);if(!pv){const x=1+.25*(ids.length-1);for(const b of G.bases[1].list){b.max*=x;b.hp=b.max}G.ehp*=x}this.sig='';this.go('*');this.lobby()}};
const layOf=B=>B.list.map(b=>[BTK.indexOf(b.t),b.gx,b.gz,b.l]);
// 같은 조건 대전의 기본 기지
const FAIR=[['hq',3,3,2],['hangar',3,0,2],['hangar',-3,1,1],['refinery',-2,4,2],['aaa',-2,-3,2],['aaa',3,-4,2],['sam',-4,-2,1],['sam',4,-2,1],['radar',5,1,1],['depot',-2,-1,1],['repair',-4,3,1],['shield',2,2,1]];
function checkLay(l,sea=G.sea){if(sea){const o=[],u=new Set(['0,0']);let h=1;for(const a of Array.isArray(l)?l.slice(0,20):[]){const t=typeof a?.[0]==='string'?a[0]:BTK[a?.[0]|0],x=a?.[1]|0,z=a?.[2]|0,k=x+','+z,v=clamp(a?.[3]|0,1,3);if(t==='hq'){h=v;continue}if(!SDEF[t]||u.has(k)||!x||Math.abs(x)>3||Math.abs(z)>1)continue;u.add(k);o.push([t,x,z,v])}return[['hq',0,0,h],...o]}const o=[],u=new Set;for(const a of Array.isArray(l)?l.slice(0,40):[]){const t=typeof a?.[0]==='string'?a[0]:BTK[a?.[0]|0],x=a?.[1]|0,z=a?.[2]|0,k=x+','+z;if(!BDEF[t]||u.has(k)||Math.abs(x)>7||Math.abs(z)>7)continue;u.add(k);o.push([t,x,z,clamp(a[3]|0,1,3)])}if(!o.some(a=>a[0]==='hq'))o.unshift(['hq',3,3,1]);return o}
function beginNet(d,lay){clearSky();G.opS=[G.op,G.dif];pickOp('raid',d.m==='pvp'?0:d.d);setSea(d.s);NET.on=true;NET.tm=d.tm||{};NET.dead.clear();NET.acc.clear();G.pvp=d.m==='pvp';G.fair=G.pvp&&!!d.f;G.paused=false;G.over=null;G.slow=1;setFlip(G.pvp?(NET.tm[NET.me]||0):0);
  if(G.pvp){G.realSV=SV;G.noSave=true;SV={...SV,gold:1000};if(d.f)Object.assign(SV,{up:{eng:3,arm:3,gun:3,msl:3},own:JETS.map(j=>j[0]),ownSw:Object.keys(SPW),skl:Object.fromEntries(Object.keys(SKL).map(k=>[k,3])),nuke:0})}
  const k=presetOf(d.n);if(G.pk!==k){G.pk=k;G.P=applyPreset(k);bakeTerrainLight();updateEnv()}
  const l=lay&&(G.flip?[lay[1],lay[0]]:lay).map(checkLay);loadBases(d.n,l);if(d.eh)G.ehp=d.eh;UI.sel=UI.place=null;UI.show('touchui');snd.init();snd.setVol(SV.set.vol);startWar();if(d.w)G.wt=d.w;lockPtr()}
function endNet(){if(!NET.on)return;NET.on=false;if(G.opS)pickOp(...G.opS);NET.acc.clear();G.war=false;G.over=null;G.slow=1;G.paused=false;if(G.realSV){const r=G.realSV,c=SV;r.xp=c.xp;r.lvl=c.lvl;r.mis=c.mis;r.set=c.set;if(r.own.includes(c.jet))r.jet=c.jet;SV=r;G.realSV=null;G.noSave=false}G.pvp=G.fair=false;setFlip(0);save()}
// ---- 받은 글 처리 ----
const H={
  me(m,f){if(!NET.host||!m[1])return;const c=m[1];NET.pl[f]={name:String(c.name||'친구').slice(0,8),lvl:fin(c.lvl,1,999)|0,jet:SKINS[c.jet]?c.jet:'f22',b:packLay(checkLay(c.b,false)),fb:packLay(checkLay(c.fb,true))};if(NET.tm[f]===undefined){const n=[0,0];for(const i of NET.ids())if(i!==f)n[NET.tm[i]||0]++;NET.tm[f]=n[1]<n[0]?1:0}snd.ok();if(NET.on){NET.sig='';NET.go(f);if(!NET.plane(f))msg(`${NET.pl[f].name} 합류`,'#7fd0ff')}NET.lobby()},
  tm(m,f){if(NET.host&&!NET.on){NET.tm[f]=m[1]?1:0;NET.lobby()}},
  L(m,f){if(f)return;const old=NET.pl;NET.pl={};for(const i in m[1]){const a=m[1][i];NET.pl[i]={name:String(a[0]).slice(0,8),lvl:a[1]|0,jet:SKINS[a[2]]?a[2]:'f22'};NET.tm[i]=a[3]?1:0}if(Object.keys(old).length<Object.keys(NET.pl).length)snd.ok();NET.cfg=m[2]||NET.cfg;NET.live=m[3];lobbyDraw()},
  go(m,f){if(f||NET.on)return;const d=m[1];beginNet({m:d.m==='pvp'?'pvp':'coop',f:d.f,d:d.d,s:d.s?1:0,n:clamp(d.n|0,1,999),tm:d.tm,eh:fin(d.eh,.1,50),w:fin(d.w,0,1e5)},d.b)},
  p(m,f){NET.to(f,['q',m[1]])},q(m,f){const r=(performance.now()-m[1])/1000;if(r>0&&r<5)NET.rtt[f]=NET.rtt[f]?NET.rtt[f]*.7+r*.3:r},
  u(m,f){if(!NET.on)return;let p=G.planes.find(q=>q.hum&&q.pid===f&&q.rem);const k=SKK[m[1]];if(!k||!JX[k]){if(p)removePlane(p);return}const side=(NET.tm[f]||0)^G.flip;if(p&&(p.skin!==k||p.side!==side||p.gone)){removePlane(p);p=null}
    if(!p){p=addPlane(k,side,new V3(fin(m[2]),fin(m[3]),fin(m[4])),fin(m[5]),{hum:true,rem:true,pid:f,nid:f,name:NET.pl[f]?.name||'친구',speed:fin(m[8],0,600)});p.p=fin(m[6])}NET.feed(p,m,2,NET.lag(f));p.hp=p.max*fin(m[12],1,100)/100;p.net.tg=m[13]},
  a(m,f){if(f||!NET.guest||!Array.isArray(m[1]))return;for(const a of m[1]){if(NET.dead.has(a[0]))continue;let p=G.planes.find(q=>q.nid===a[0]);if(!p){let k=SKK[a[1]];if(!k)continue;if(G.flip)k=k==='ally'?'enemy':k==='enemy'?'ally':k;p=addPlane(k,(a[2]&1)^G.flip,new V3(fin(a[3]),fin(a[4]),fin(a[5])),fin(a[6]),{rem:true,nid:a[0],speed:fin(a[9],0,600)});p.p=fin(a[7]);p.dmg=strong(p.side)?1:G.edmg;if(k==='bomber'||k==='fort')p.role='bomb'}if(p.dying!==undefined)continue;NET.feed(p,a,3,NET.lag(0));p.hp=p.max*fin(a[13],1,100)/100;p.net.tg=a[14]}},
  k(m,f){if(f)return;NET.dead.add(m[1]);const p=G.planes.find(q=>q.nid===m[1]&&!q.hum);if(p&&p.dying===undefined)downPlane(p)},
  d(m,f){const p=NET.plane(f);if(p&&p.rem){explode(p.pos,1.6);removePlane(p)}if(!NET.on)return;const w=NET.who(f),k=m[1];msg(k===NET.me?`${w.name} 격추`:`${w.name} 격추됨`,w.side?'#ffd866':'#ff9c6b');if(NET.host&&k>=0&&G.pvp)credit(NET.who(k),NET.who(k).side,200,90,`${w.name} 격추 +200`,'air')},
  h(m,f){if(!NET.on)return;const d=fin(m[2],0,900),by=NET.who(f);if(m[1]===NET.me){if(G.player&&by.side!==0)hurtPlane(G.player,d,by)}else if(NET.host){const p=G.planes.find(q=>q.nid===m[1]&&!q.hum);if(p&&p.side!==by.side)hurtPlane(p,d,by)}},
  H(m,f){if(!NET.host||!NET.on||G.over)return;const s=(m[1]&1)^G.flip,by=NET.who(f),b=G.bases[s].at(m[2]|0,m[3]|0);if(b&&by.side!==s)hurtB(b,fin(m[4],0,3000),by)},
  r(m,f){if(f||!NET.on)return;got(fin(m[1],0,5000),fin(m[2],0,5000),m[3]?String(m[3]).slice(0,40):0,['air','gnd'].includes(m[4])?m[4]:0)},
  t(m,f){if(f||!NET.on)return;msg(String(m[1]).slice(0,60),/^#[0-9a-f]{6}$/i.test(m[2])?m[2]:undefined,m[3]?fin(m[3],1,8):undefined)},
  m(m,f){if(!NET.on)return;const o=m[2]<0?null:m[2]<10?NET.who(m[2]):G.planes.find(p=>p.nid===m[2])||null,s=(m[3]&1)^G.flip,v=m.slice(4,10).map(x=>fin(x));if(!v[3]&&!v[4]&&!v[5])return;const q=fireMissile(new V3(v[0],v[1],v[2]),new V3(v[3],v[4],v[5]),s,NET.ref(m[10]),{owner:o,v0:fin(m[11],0,900),v:fin(m[12],50,900),turn:fin(m[13],0,5),dmg:fin(m[14],0,400),life:fin(m[15],0,20),rad:fin(m[16],0,40),big:fin(m[17],0,3),cos:true,mid:m[1]});q.pos.addScaledVector(q.dir,q.speed*NET.lag(f))},
  mx(m){for(const q of G.missiles)if(q.mid===m[1])q.kill=true},mf(m){for(const q of G.missiles)if(q.mid===m[1])q.target=null},
  f(m){const p=G.planes.find(q=>q.nid===m[1]);if(p&&p.rem)dropFlares(p,true)},
  o(m,f){if(!NET.on)return;const v=m.slice(2,8).map(x=>fin(x));if(m[8]===1){const w=f?NET.who(f):null;addNuke(new V3(v[0],v[1],v[2]),new V3(v[3],v[4],v[5]),w?w.side:(m[1]&1)^G.flip,w||(((NET.tm[0]||0)===(m[1]&1))?NET.who(0):null),true);return}addBomb(new V3(v[0],v[1],v[2]),new V3(v[3],v[4],v[5]),(m[1]&1)^G.flip,null,0,true)},
  i(m,f){if(f||!NET.on)return;const t=IK[m[2]];if(t)addItem(t,new V3(fin(m[3]),fin(m[4]),fin(m[5])),m[1])},
  id(m,f){if(f)return;const i=(G.items||[]).find(x=>x.id===m[1]);if(i)delItem(i)},
  ig(m,f){if(!NET.host||!NET.on)return;const i=(G.items||[]).find(x=>x.id===m[1]);if(!i)return;delItem(i);NET.all(['id',i.id]);NET.to(f,['iy',IK.indexOf(i.t)])},iy(m,f){if(!f&&NET.on&&IK[m[1]])takeItem(IK[m[1]])},
  z(m,f){if(NET.on)applyEmp(new V3(fin(m[2]),fin(m[3]),fin(m[4])),(m[1]&1)^G.flip,fin(m[5],0,10))},
  w(m,f){const p=NET.host&&NET.on&&NET.plane(f);if(p)callDrones(p,clamp(m[1]|0,1,5))},
  y(m,f){if(!NET.host||!NET.on)return;const w=NET.who(f),b=G.bases[w.side?0:1].at(m[1]|0,m[2]|0);if(b)airStrike(w.side,b.gp,w,clamp(m[3]|0,1,5))},
  e(m,f){if(f||!NET.on)return;endWar(((m[1]&1)^G.flip)===0)},
  B(m,f){if(f||!NET.guest)return;const B=G.locs[m[1]&1],l=checkLay(m[2]),o=[];for(const[t,x,z,v]of l){let b=B.at(x,z);if(b&&b.t!==t){B.remove(b);b=null}if(!b){b=B.add(t,x,z,v);if(G.wt>3)buildDust(b)}else if(b.l!==v){const r=b.hp/b.max;b.l=v;B.scale(b);b.hp=b.max*r;B.dirty=true;buildDust(b)}o.push(b)}for(const b of[...B.list])if(!o.includes(b)){if(UI.sel===b)UI.sel=null;B.remove(b)}B.list=o;if(G.mode==='base')uiBase()},
  b(m,f){if(f||!NET.guest)return;G.wt=fin(m[1],0,1e6);for(const i of[0,1]){const l=G.locs[i].list,a=m[2+i];if(!Array.isArray(a)||a.length!==l.length)continue;l.forEach((b,j)=>{const v=a[j];if(v<0){if(!b.dead){b.base.kill(b);boomB(b)}}else{if(b.dead)b.base.revive(b,1);const h=b.max*Math.min(1,v/200);if(h<b.hp-1)b.sm=.1;b.hp=h}})}},
  x(m,f){if(!NET.host||!NET.on)return;const s=NET.who(f).side,B=G.bases[s],x=m[2]|0,z=m[3]|0,b=B.at(x,z),no=g=>NET.to(f,['xr',g]);
    if(m[1]==='add'){const t=BTK[m[4]|0],D=DEF(t);if(!D||t==='hq'||b||!okCell(x,z)||B.list.filter(q=>q.t===t).length>=D.max||B.list.length>=slotsOf(B))return no(D?.cost||0);buildDust(B.add(t,x,z,1))}
    else if(!b)return;else if(m[1]==='up'&&!b.dead&&b.l<3)opUp(b);else if(m[1]==='fix'&&b.dead){B.revive(b,1);buildDust(b)}else if(m[1]==='del'&&b.t!=='hq')B.remove(b);if(s===0&&!G.pvp)saveBase()},
  xr(m,f){if(!f&&NET.on){SV.gold+=fin(m[1],0,2000);toast('친구가 먼저 지었습니다. 골드를 돌려받았습니다');uiBase()}}
};
function opUp(b){const r=b.hp/b.max;b.l++;b.base.scale(b);b.hp=b.max*r;b.base.dirty=true;buildDust(b)}

// 화면이 가려져도 전투가 멈추지 않게 일꾼 시계로 돌린다
try{const u=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'])),w=new Worker(u);let l=0;w.onmessage=()=>{const n=performance.now(),d=(n-l)/1000;l=n;if(G.hold||!document.hidden||!(NET.on||NET.st==='in'))return;advance(Math.min(d,.25))}}catch(e){}

// ---- 대기실 화면 ----
function lobbyMsg(t,bad){const e=$('#n-msg');if(e){e.textContent=t;e.className=bad?'bad':''}}
function openLobby(code){G.mode='menu';if(!G.demo||!G.planes.includes(G.demo))demoFlight();UI.show('net');lobbyDraw();if(code){$('#n-code').value=code}}
function lobbyDraw(){const b=$('#n-in');if(!$('#net').classList.contains('on'))return;
  if(NET.st==='off'||NET.st==='wait'){const keep=$('#n-code')?.value||'';b.innerHTML=`<h2>친구와 하기</h2><label class="fld">이름<input id="n-name" maxlength="8" value="${esc(SV.name)}" placeholder="조종사" autocomplete="off"></label><div class="n2"><div><h3>방 만들기</h3><p>방 번호를 친구에게 알려 주세요.</p><button id="n-make" class="big">방 만들기</button></div><div><h3>참가하기</h3><p>친구가 알려 준 번호 네 자리를 넣으세요.</p><div class="row"><input id="n-code" inputmode="numeric" maxlength="4" placeholder="0000" autocomplete="off" value="${esc(keep)}"><button id="n-join" class="big">참가</button></div></div></div><p id="n-msg">${NET.st==='wait'?'연결하는 중입니다.':'최대 4명까지 할 수 있습니다.'}</p><button id="n-x" class="sub">닫기</button>`;
    const nm=()=>{SV.name=$('#n-name').value.trim().slice(0,8);save();snd.init();snd.ui()};$('#n-make').onclick=()=>{nm();NET.connect({t:'create',v:NVER});lobbyMsg('방을 만드는 중입니다.')};$('#n-join').onclick=()=>{nm();const c=$('#n-code').value.trim();if(!/^\d{4}$/.test(c)){lobbyMsg('방 번호 네 자리를 넣어 주세요.',1);return}NET.connect({t:'join',code:c,v:NVER});lobbyMsg('친구의 방을 찾는 중입니다.')};$('#n-code').onkeydown=e=>{if(e.key==='Enter')$('#n-join').click()};$('#n-x').onclick=()=>{NET.close();uiMenu()};return}
  const C=NET.cfg,pv=C.m==='pvp',P=i=>{const p=NET.pl[i];return`<li class="${i===NET.me?'me':''}"><b>${esc(p.name)}</b><span>${i===0?'방장 · ':''}레벨 ${p.lvl|0} · ${esc(SKINS[p.jet]?.name||'')}</span></li>`},ids=NET.ids();
  const seg=(k,o)=>`<div class="seg">${o.map(([v,t])=>`<button data-c="${k}" data-v="${v}" class="${String(C[k])===String(v)?'on':''}" ${NET.host?'':'disabled'}>${t}</button>`).join('')}</div>`;
  b.innerHTML=`<h2>방 번호 <span class="code">${esc(NET.code||'')}</span></h2>${seg('s',[[0,'기지 모드'],[1,'바다 모드']])}${seg('m',C.s?[['coop','협동: 같이 AI 함대 공격'],['pvp','대전: 서로의 항공모함 폭격']]:[['coop','협동: 같이 AI 기지 공격'],['pvp','대전: 서로의 기지 공격']])}${pv?'':seg('d',DIFS.map((d,i)=>[i,d.n]))}${pv?seg('f',[[1,'같은 조건으로'],[0,seaT('각자 키운 기지와 강화로',C.s)]])+`<p class="dim" style="margin-bottom:12px">${seaT(C.f?'기지와 강화가 똑같습니다. 전투기와 무장은 모두 쓸 수 있고, 착륙하면 격납고에서 바꿀 수 있습니다.':'각 편 첫 번째 사람의 기지로 싸웁니다.',C.s)}</p>`:''}<div class="${pv?'n2':''}">${pv?[0,1].map(t=>`<div><h3>${t?'붉은 편':'푸른 편'}</h3><ul>${ids.filter(i=>(NET.tm[i]||0)===t).map(P).join('')||'<li class="dim">아직 없음</li>'}</ul></div>`).join(''):`<ul>${ids.map(P).join('')}</ul>`}</div><p id="n-msg">${NET.st==='re'?'연결이 끊겨 다시 잇는 중입니다.':ids.length<2?'친구를 기다리는 중입니다. 방 번호나 초대 링크를 보내 주세요.':NET.live&&!NET.on?'친구들이 전투 중입니다. 끝나면 다음 판에 같이 합니다.':NET.host?'준비되면 시작을 누르세요. 방장 화면을 닫으면 방도 닫힙니다.':'방장이 시작하기를 기다리는 중입니다.'}</p><div class="row">${NET.host?'<button id="n-go" class="big">시작</button>':''}${pv?'<button id="n-team">편 바꾸기</button>':''}<button id="n-link">초대 링크 복사</button><button id="n-jet">격납고</button><button id="n-out" class="sub">나가기</button></div>`;
  for(const e of b.querySelectorAll('[data-c]'))e.onclick=()=>{C[e.dataset.c]=e.dataset.c!=='m'?+e.dataset.v:e.dataset.v;snd.ui();NET.lobby()};if($('#n-go'))$('#n-go').onclick=()=>NET.start();
  if($('#n-team'))$('#n-team').onclick=()=>{const t=NET.tm[NET.me]?0:1;snd.ui();if(NET.host){NET.tm[0]=t;NET.lobby()}else NET.to(0,['tm',t])};
  $('#n-link').onclick=async()=>{const u=`https://jaycestart.github.io/skybase/?room=${NET.code}`;try{await navigator.clipboard.writeText(u);toast('초대 링크를 복사했습니다')}catch(e){toast(u)}};$('#n-jet').onclick=()=>{snd.ui();openHangar()};$('#n-out').onclick=()=>{NET.leave();NET.me=0;openLobby()}}
