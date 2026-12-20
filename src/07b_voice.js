// ===== 무전: 지휘관 명령, 동료와 적의 목소리, 자막과 얼굴 =====
// 목소리는 기기에 들어 있는 한국어 음성으로 낸다. 없으면 무전기 웅얼거림과 자막만 나온다
// f 여자, p 높낮이, r 빠르기, c 자막 색
const RV={
  cmd:{n:'강태산 대령',s:'작전 지휘관',p:.62,r:1.0,c:'#ffd866',k:'cmd'},
  w0:{n:'한서윤 중위',s:'매 둘',f:1,p:1.12,r:1.12,c:'#8fdcff',k:'w0'},
  w1:{n:'오도현 중위',s:'매 셋',p:.92,r:1.14,c:'#8fdcff',k:'w1'},
  w2:{n:'정하은 소위',s:'매 넷',f:1,p:1.3,r:1.15,c:'#8fdcff',k:'w0'},
  w3:{n:'강지호 소위',s:'매 다섯',p:1.02,r:1.16,c:'#8fdcff',k:'w1'},
  man:{n:'김하늘 이병',s:'고립된 병사',p:1.18,r:1.24,c:'#ffb27a',k:'man'},
  heli:{n:'구조 헬기',s:'기장',p:.8,r:1.08,c:'#9ff0c0',k:'heli'},
  cargo:{n:'수송기 편대',s:'기장',f:1,p:.95,r:1.05,c:'#9ff0c0',k:'cargo'},
  foe:{n:'붉은 전갈',s:'적 편대장',p:.45,r:.94,c:'#ff8f7d',k:'foe'}};
const VO={q:[],cur:null,cd:{},voices:null,
  list(){if(!('speechSynthesis'in window))return[];if(!this.voices||!this.voices.length){this.voices=speechSynthesis.getVoices().filter(v=>/^ko/i.test(v.lang));if(!this.hook){this.hook=1;try{speechSynthesis.addEventListener('voiceschanged',()=>{this.voices=null})}catch(e){}}}return this.voices},
  // 남자·여자 목소리를 이름으로 가른다. 한쪽만 있으면 높낮이로 흉내 낸다
  pick(f){const l=this.list();if(!l.length)return null;const fe=/heami|sunhi|sun-hi|yuna|google|jimin|seohyeon|soonbok|yujin|female|여/i,ma=/injoon|hyunsu|hyunsoo|bongjin|gookmin|minsu|male(?!f)|남/i;const a=l.filter(v=>f?fe.test(v.name):ma.test(v.name)&&!/female/i.test(v.name)),g=a.length?a:l;return{v:g.find(v=>/natural|neural|online/i.test(v.name))||g[0],own:a.length>0}},
  // 첫 클릭 때 한 번 깨워 둔다(휴대폰)
  wake(){if(this.woke||!('speechSynthesis'in window))return;this.woke=1;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}this.list()},
  stop(){this.q=[];this.cur=null;this.id=(this.id||0)+1;try{speechSynthesis.cancel()}catch(e){}snd.duck(1)},
  step(dt){const c=this.cur;if(c){c.t+=dt;c.max-=dt;if(c.max<=0||c.done&&c.t>c.min)this.next()}else if(this.q.length)this.next();for(const m of this.q)m.age+=dt;this.q=this.q.filter(m=>m.p>1||m.age<5)},
  next(){const old=this.cur;this.cur=null;if(old){if(!old.done)try{speechSynthesis.cancel()}catch(e){}snd.duck(1);snd.squelch(0)}if(!this.q.length)return;this.q.sort((a,b)=>b.p-a.p||a.i-b.i);this.play(this.q.shift())},
  play(m){const R=RV[m.who],n=m.x.length,id=this.id=(this.id||0)+1;this.cur=m;m.t=0;m.min=Math.max(1.6,n*.085);m.max=Math.max(3.2,n*.24+1.2);m.R=R;const vo=SV.set.vo??.9;snd.squelch(1);if(!(vo>0)){m.done=true;m.min=Math.max(2,n*.11);return}snd.duck(.55);
    const V=this.pick(R.f);if(V){try{if(speechSynthesis.paused)speechSynthesis.resume();const u=this.u=new SpeechSynthesisUtterance(m.x.replace(/\.\.\./g,', '));u.lang='ko-KR';u.voice=V.v;u.pitch=clamp(V.own?lerp(1,R.p,.75):R.p,.1,2);u.rate=R.r*1.2;u.volume=vo;u.onend=()=>{if(this.id===id&&this.cur===m)m.done=true};u.onerror=e=>{if(this.id!==id||this.cur!==m)return;m.done=true;if(!/interrupt|cancel/.test(e.error)){m.min=Math.max(2,n*.105);snd.mumble(m.x,R.p*(R.f?1.5:1)*130,vo)}};speechSynthesis.speak(u);return}catch(e){}}
    snd.mumble(m.x,R.p*(R.f?1.5:1)*130,vo);m.done=true;m.min=Math.max(2,n*.105)}};
// p: 0 잡담, 1 보통, 2 명령, 3 꼭 들어야 하는 말
let sayI=0;
function say(who,x,p=1){if(who==='w0'||who==='w1'){const o=who==='w0'?'w1':'w0';if(G.CS&&G.CS[who]==='down'){if(G.CS[o]==='down'){if(p<3)return}else who=o}}x=seaT(x);if(VO.cur&&VO.cur.x===x||VO.q.some(m=>m.x===x))return;if(p<1&&(VO.cur||VO.q.length))return;const c=VO.cur;VO.q.push({who,x,p,i:sayI++,age:0});if(p>=2)VO.q=VO.q.filter(m=>m.p>=1);if(VO.q.length>4){VO.q.sort((a,b)=>b.p-a.p||a.i-b.i);VO.q.length=4}if(c&&p>c.p&&p>=2&&c.p<2)VO.next()}
// 같은 말이 잦지 않게 쉬는 시간을 둔다
function talk(k,cd,who,x,p=1){if(!G.war||G.over&&p<3||(VO.cd[k]||0)>G.t)return false;VO.cd[k]=G.t+cd;say(who,Array.isArray(x)?pick(x):x,p);return true}
const CSN=['매 둘','매 셋','매 넷','매 다섯','매 여섯','매 일곱'];
function callSign(pl){const u=new Set(G.planes.filter(p=>p.cs&&p!==pl&&p.side===0&&p.dying===undefined).map(p=>p.cs-1));let i=0;while(u.has(i)&&i<5)i++;pl.cs=i+1;pl.name=CSN[i];const k='w'+i;if(G.CS[k]==='down')say(RV[k]?k:'w1',`${CSN[i]}, 다시 합류했습니다.`);G.CS[k]='up'}
const csWho=pl=>RV['w'+(pl.cs-1)]?'w'+(pl.cs-1):pl.cs%2?'w0':'w1';
// ---- 전투 중에 저절로 나오는 말 ----
function talkKill(pl,by){if(G.pvp)return;if(pl.side===0){if(pl.cs){G.CS['w'+(pl.cs-1)]='down';talk('mdown',9,csWho(pl),[`${pl.name}, 피격! 탈출합니다!`,`맞았습니다! ${pl.name}, 빠지겠습니다!`,`${pl.name}, 조종이 안 됩니다! 탈출!`],1)}else if(pl.skin==='cargo')talk('cg',2,'cmd','수송기를 한 대 잃었다! 남은 수송기를 지켜라!',2);else if(pl.skin==='heli')talk('cg',2,'cmd','구조 헬기가 떨어졌다!',2);return}
  if(!by)return;if(by.player){const n=(G.stats.air||0);if(pl.skin==='ace')talk('kace',4,'w0',['에이스를 잡으셨습니다! 대단합니다!','지금 보셨습니까? 에이스가 떨어집니다!'],1);else if(n<1)talk('k1',1,'cmd','첫 격추 확인. 그 기세다.',1);else if(G.stk>=3)talk('kst',24,'w1',['혼자서 다 잡으실 셈입니까?','벌써 몇 대째입니까, 대장님!'],1);else talk('k',15,pick(['w0','w1']),['멋진 격추입니다, 대장님!','적기 떨어집니다!','한 대 처리했습니다!','명중! 잘하셨습니다!'],1)}
  else if(by.cs)talk('mk',16,csWho(by),[`${by.name}, 적기 격추!`,`한 대 잡았습니다! ${by.name}입니다.`,`${by.name}, 하나 처리했습니다.`],1)}
function talkHurt(b){if(G.pvp||b.side!==0)return;if(b.t==='hq'){if(b.hp<b.max*.35)talk('hq3',40,'cmd','사령부가 무너지기 직전이다! 전원 기지를 지켜라!',2);else talk('hq1',38,'cmd','사령부가 공격받고 있다. 적기를 떼어 내라!',2)}else if(b.t==='man'){if(b.hp<b.max*.4)talk('man2',14,'man',['이제 한계입니다! 살려 주십시오!','총알이 바로 옆에 떨어집니다! 빨리요!'],2);else talk('man1',16,'man',['저를 보고 쏩니다! 도와주십시오!','헬기가 바로 위에 있습니다!'],1)}}
function talkBoom(b,by){if(G.pvp)return;if(b.side===0){if(b.t!=='hq'&&!b.u)talk('lost',26,'cmd',`아군 ${b.D.n}${josa(b.D.n,'이','가')} 파괴됐다. 기지 방어가 약해진다.`,1);return}if(b.u||b.t==='hq')return;if(by&&by.player)talk('bd',20,pick(['w0','w1','cmd']),[`${b.D.n} 파괴 확인!`,'목표 명중! 불길이 보입니다!','좋다. 계속 몰아붙여라.'],1)}
function talkEnd(win){if(G.pvp)return;VO.q=[];if(win){say('cmd',pick(['작전 성공이다. 모두 훌륭했다. 돌아와라.','임무 완수를 확인했다. 귀환해라.','해냈구나. 오늘은 네가 영웅이다.']),3);say('w0',pick(['해냈습니다, 대장님!','집으로 돌아갑시다!']),2)}else say('cmd',pick(['작전 실패다. 돌아와서 다시 준비한다.','오늘은 물러난다. 다음에는 반드시 이긴다.']),3)}
// 매 순간: 미사일, 손상, 무장, 잡담
function talkStep(dt){VO.step(dt);if(!G.war||G.pvp||G.over)return;const p=G.player;if(!p||p.dead||p.st==='off')return;
  if(G.missiles.some(m=>m.target===p&&m.side&&m.pos.distanceTo(p.pos)<1500))talk('mis',17,pick(['w0','w1']),['미사일입니다! 피하십시오!','뒤에 미사일! 플레어를 쓰십시오!','미사일 접근! 구르십시오!'],2);
  const h=p.hp/p.max;if(h<.3)talk('hp',35,'cmd','기체 손상이 심하다. 기지로 돌아와 수리해라.',2);if(p.msl<=0&&p.bomb<=0)talk('am',45,'cmd','무장이 바닥났다. 기지 위를 낮게 지나가며 보급받아라.',1);else if(p.msl<=0)talk('am',45,'w0','미사일이 떨어지셨습니다. 기지에서 보급받으십시오.',1);
  if((G.idl=(G.idl||30)-dt)<0){G.idl=rnd(38,60);if(mate().length)talk('idle',30,pick(['w0','w1']),['여기는 매 편대. 대형을 유지합니다.','오늘따라 하늘이 조용하지 않네요.','돌아가면 제가 밥을 사겠습니다.','연료 충분합니다. 계속 가겠습니다.','대장님 뒤는 제가 봅니다.','이 작전이 끝나면 휴가 좀 보내 주십시오.'],0)}}
// ---- 얼굴 그림 ----
const FACE={};
function face(k){if(FACE[k])return FACE[k];const[c,x]=canvas(160,160),P={cmd:{bg:['#4a5a3c','#1c2418'],sk:'#c99a76',cap:1,hair:'#8d8f92',uni:'#39452f',must:1,old:1},w0:{bg:['#2f6d8d','#0f2a3c'],sk:'#eec3a0',hel:'#dfe5e8',st:'#2f79b8',uni:'#54604a',lash:1,hair:'#2a1c17',vis:'up'},w1:{bg:['#2f6d8d','#0f2a3c'],sk:'#d9a67f',hel:'#59656e',st:'#e0662f',uni:'#54604a',vis:'up',brow:1},man:{bg:['#8a6234','#2c1c0e'],sk:'#dfae86',steel:1,uni:'#5f6b48',dirt:1},heli:{bg:['#2f7a5a','#0f2c20'],sk:'#cf9d77',hel:'#4b5747',st:'#ffd866',uni:'#4b5747',vis:'down'},cargo:{bg:['#2f7a5a','#0f2c20'],sk:'#e8b993',set:1,hair:'#3a2a20',uni:'#3c4f63',lash:1},foe:{bg:['#7a2419','#1e0806'],sk:'#c08c6c',hel:'#1d1d21',st:'#a3301f',uni:'#26262b',vis:'down',mask:1}}[k];
  const E=(X,Y,a,b,f,r=0)=>{x.fillStyle=f;x.beginPath();x.ellipse(X,Y,a,b,r,0,TAU);x.fill()},G1=(a,b,y0,y1)=>{const g=x.createLinearGradient(40,y0,120,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g},sh=(h,v)=>{const n=parseInt(h.slice(1),16),f=s=>clamp(((n>>s)&255)*v|0,0,255);return`rgb(${f(16)},${f(8)},${f(0)})`};
  {const g=x.createRadialGradient(70,50,10,80,80,120);g.addColorStop(0,P.bg[0]);g.addColorStop(1,P.bg[1]);x.fillStyle=g;x.fillRect(0,0,160,160)}
  // 어깨와 목
  x.fillStyle=G1(sh(P.uni,1.25),sh(P.uni,.6),110,160);x.beginPath();x.moveTo(8,162);x.bezierCurveTo(14,126,40,120,62,114);x.lineTo(98,114);x.bezierCurveTo(120,120,146,126,152,162);x.fill();x.fillStyle=sh(P.sk,.72);x.fillRect(65,96,30,24);x.fillStyle=sh(P.uni,.75);x.beginPath();x.moveTo(60,113);x.lineTo(80,136);x.lineTo(100,113);x.lineTo(108,122);x.lineTo(82,150);x.lineTo(52,122);x.fill();
  if(P.cap)for(const s of[-1,1]){x.fillStyle='#c9a23a';x.fillRect(80+s*44-11,124,22,7);for(let i=0;i<3;i++)E(80+s*44-7+i*7,127.5,2.2,2.2,'#fff3c2')}
  if(P.hair&&!P.cap){E(80,66,36,40,P.hair)}
  // 얼굴
  x.fillStyle=G1(sh(P.sk,1.08),sh(P.sk,.74),50,110);x.beginPath();x.moveTo(50,62);x.bezierCurveTo(48,96,62,112,80,113);x.bezierCurveTo(98,112,112,96,110,62);x.bezierCurveTo(108,34,52,34,50,62);x.fill();E(49,76,5,9,sh(P.sk,.85));E(111,76,5,9,sh(P.sk,.72));
  for(const s of[-1,1]){const X=80+s*14;E(X,74,7,4.4,'#f6f3ee');E(X+1,74.4,3.4,4,'#2b1c14');E(X+2.2,73,1.1,1.1,'#fff');x.strokeStyle=P.old?'#85878a':'#2a1c17';x.lineCap='round';x.lineWidth=P.brow?4.4:3.2;x.beginPath();x.moveTo(X-9,66+(s<0?-1:P.k?0:1.5));x.quadraticCurveTo(X,61.5,X+9,66+(s>0?-1:1.5));x.stroke();x.lineWidth=P.lash?2.6:1.6;x.strokeStyle='#1d120d';x.beginPath();x.moveTo(X-8,73);x.quadraticCurveTo(X,67.4,X+8,73);x.stroke();if(P.old){x.strokeStyle='rgba(80,45,25,.5)';x.lineWidth=1.3;x.beginPath();x.moveTo(X-7,81);x.quadraticCurveTo(X,84,X+7,81);x.stroke()}}
  x.strokeStyle=sh(P.sk,.6);x.lineWidth=2.2;x.beginPath();x.moveTo(81,76);x.quadraticCurveTo(86,88,78,89);x.stroke();x.strokeStyle=P.lash?'#a8473f':'#8a4a38';x.lineWidth=3;x.beginPath();x.moveTo(71,99);x.quadraticCurveTo(80,P.old?98:103,89,99);x.stroke();if(P.must){x.fillStyle='#9a9c9e';x.beginPath();x.moveTo(64,97);x.quadraticCurveTo(80,87,96,97);x.quadraticCurveTo(80,94,64,97);x.fill()}
  if(P.dirt){x.globalAlpha=.4;E(62,90,8,4,'#3a2616',.4);E(100,66,7,4,'#3a2616',-.5);E(92,94,5,3,'#3a2616');x.globalAlpha=1}
  if(P.cap){x.fillStyle=G1('#4b5a3f','#232c1c',10,60);x.beginPath();x.moveTo(34,40);x.bezierCurveTo(30,12,130,12,126,40);x.lineTo(112,54);x.lineTo(48,54);x.fill();x.fillStyle='#1a1d17';x.fillRect(48,46,64,9);x.fillStyle='#111310';x.beginPath();x.moveTo(46,54);x.quadraticCurveTo(80,72,114,54);x.quadraticCurveTo(80,60,46,54);x.fill();x.strokeStyle='#c9a23a';x.lineWidth=2.5;x.beginPath();x.moveTo(50,51);x.lineTo(110,51);x.stroke();E(80,34,8,9,'#c9a23a');E(80,34,4,5,'#fff0b0')}
  if(P.steel){x.fillStyle=G1('#76845a','#39432a',12,62);x.beginPath();x.moveTo(40,62);x.bezierCurveTo(36,10,124,10,120,62);x.quadraticCurveTo(80,48,40,62);x.fill();x.fillStyle='rgba(40,46,28,.6)';for(const[a,b,r,q]of[[60,32,12,7],[96,38,13,8],[78,22,10,5]])E(a,b,r,q,'rgba(44,50,30,.65)',.4);x.strokeStyle='#2b3020';x.lineWidth=3;x.beginPath();x.moveTo(47,62);x.quadraticCurveTo(54,104,80,115);x.quadraticCurveTo(106,104,113,62);x.stroke()}
  if(P.hel){x.fillStyle=G1(sh(P.hel,1.1),sh(P.hel,.55),8,90);x.beginPath();x.moveTo(40,92);x.bezierCurveTo(22,4,138,4,120,92);x.lineTo(110,92);x.bezierCurveTo(114,50,104,52,80,50);x.bezierCurveTo(56,52,46,50,50,92);x.fill();x.save();x.clip();x.fillStyle=P.st;x.fillRect(74,0,12,52);x.restore();E(42,84,7,12,sh(P.hel,.5));E(118,84,7,12,sh(P.hel,.42));
    if(P.vis==='up'){x.fillStyle=G1('#33424f','#0a1016',20,56);x.beginPath();x.moveTo(48,50);x.bezierCurveTo(50,22,110,22,112,50);x.quadraticCurveTo(80,38,48,50);x.fill();x.strokeStyle='rgba(190,230,255,.6)';x.lineWidth=2;x.beginPath();x.moveTo(58,40);x.quadraticCurveTo(74,30,90,32);x.stroke();x.fillStyle='#20262a';x.beginPath();x.moveTo(98,104);x.lineTo(124,96);x.lineTo(126,118);x.lineTo(104,124);x.fill()}
    else{x.fillStyle=G1(k==='foe'?'#7d1c12':'#3c5a48',k==='foe'?'#1b0403':'#0a1510',50,96);x.beginPath();x.moveTo(47,54);x.quadraticCurveTo(80,44,113,54);x.quadraticCurveTo(116,84,98,88);x.quadraticCurveTo(80,80,62,88);x.quadraticCurveTo(44,84,47,54);x.fill();x.strokeStyle='rgba(255,255,255,.45)';x.lineWidth=3;x.beginPath();x.moveTo(56,60);x.quadraticCurveTo(70,54,86,55);x.stroke()}
    if(P.mask){x.fillStyle=G1('#3a3d42','#111215',84,124);x.beginPath();x.moveTo(60,88);x.quadraticCurveTo(80,78,100,88);x.lineTo(94,116);x.quadraticCurveTo(80,124,66,116);x.fill();E(80,108,8,7,'#0c0d0f');x.strokeStyle='#26292d';x.lineWidth=8;x.beginPath();x.moveTo(80,114);x.quadraticCurveTo(76,140,58,160);x.stroke()}}
  if(P.set){x.strokeStyle='#22282c';x.lineWidth=7;x.beginPath();x.arc(80,66,37,Math.PI*1.05,-.15);x.stroke();E(44,76,8,12,'#22282c');E(116,76,8,12,'#22282c');x.lineWidth=3;x.beginPath();x.moveTo(44,86);x.quadraticCurveTo(50,104,68,103);x.stroke();E(69,103,4,3,'#111')}
  return FACE[k]=c}
// 자막 상자: 얼굴, 이름, 말
function drawRadio(x,W,H,k,F,T){const m=VO.cur;if(!m)return;const R=m.R,X=26*k,s=64*k,w=Math.min(392*k,W*.46),a=sat(m.t*6);F(15);const L=[];let l='';for(const q of m.x.split(' ')){const t=l?l+' '+q:q;if(x.measureText(t).width>w-s-26*k&&l){L.push(l);l=q}else l=t}L.push(l);const h=Math.max(s+12*k,(34+L.length*19)*k),Y=isTouch()?H-h-12*k:74*k;
  x.save();x.globalAlpha=a;x.shadowBlur=0;x.fillStyle='rgba(5,18,28,.74)';x.fillRect(X,Y,w,h);x.fillStyle=R.c;x.fillRect(X,Y,3*k,h);x.drawImage(face(R.k),X+9*k,Y+6*k,s,s);x.strokeStyle=R.c;x.lineWidth=1.4;x.strokeRect(X+9*k,Y+6*k,s,s);x.globalAlpha=a*.12;x.fillStyle='#fff';for(let i=0;i<4;i++)x.fillRect(X+9*k,Y+6*k+((G.t*34+i*17)%64)*k,s,1.2*k);x.globalAlpha=a;
  F(14,1);T(R.n,X+s+18*k,Y+16*k,R.c,'left');const nw=x.measureText(R.n).width;F(12);T(R.s,X+s+25*k+nw,Y+16*k,'#9db6c3','left');if(!m.done||m.t<m.min)for(let i=0;i<5;i++){const v=(3+6*Math.abs(Math.sin(G.t*13+i*1.7)))*k;x.fillStyle=R.c;x.fillRect(X+w-34*k+i*5*k,Y+16*k-v/2,2.6*k,v)}F(15);L.forEach((t,i)=>T(t,X+s+18*k,Y+(37+i*19)*k,'#f2f7f9','left'));x.restore()}
