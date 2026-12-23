// ===== 계정: 로그인하면 기지와 성장이 계정에 저장되어 다른 기기에서도 이어진다 =====
// 로그인 창과 로그인 상태는 PLAYVERSE 통합 계정(포털의 account.js)이 맡는다. 기록은 users/<계정>/skybase 칸에만 둔다.
// 저장본에는 세 값이 붙는다. acc: 주인 계정(없으면 손님), ts: 이 기기에서 바뀐 때, syn: 마지막으로 계정과 맞춘 때
const PV_SRC=(/^(jaycestart\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname)?'':'https://jaycestart.github.io')+'/playverse/account.js?v=1';
const ACT={me:null,st:'off',ready:false,dirty:false,t:0,sent:0,clash:null,wait:null,ref:null};
const acSV=()=>G.realSV||SV,acPlayed=s=>s.stage>1||s.ss>1||s.lvl>1||s.xp>0||s.gold!==1200||s.b.length>5,acSum=s=>`기지 작전 ${s.stage}, 바다 작전 ${s.ss||1}, 레벨 ${s.lvl}, 골드 ${Math.round(s.gold).toLocaleString()}`;
const acLim=(p,ms=9000)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('net')),ms))]);
const acJs=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();no(Error('net'))};document.head.append(s)});
const acLoad=()=>window.PV?Promise.resolve():acJs(PV_SRC);
function acInit(){return ACT.p||(ACT.p=(async()=>{await acLoad();const f=await PV.init();ACT.db=f.db;f.db.ref('.info/serverTimeOffset').on('value',s=>ACT.off=s.val()||0)})().catch(e=>{ACT.p=null;throw e}))}
const acNow=()=>Date.now()+(ACT.off||0);
// 계정 칸을 열고 지켜본다. 다른 기기에서 저장하면 바로 알 수 있다
function acOpen(u){ACT.me={uid:u.uid,id:u.id};ACT.ready=false;ACT.st='sync';const r=ACT.ref=ACT.db.ref('users/'+u.uid+'/skybase');
  return new Promise((ok,no)=>{r.on('value',s=>{if(ACT.ref!==r)return;acSeen(s.val());ok()},e=>{ACT.st='err';acUI();no(e)})})}
function acSeen(v){const s=acSV(),me=ACT.me.uid;ACT.clash=null;
  // 이 기기에 남은 것이 다른 계정의 기록이면 섞지 않는다
  if(s.acc&&s.acc!==me){if(!v){acApply(acFresh(s));return acSeen(v)}ACT.ready=false;return acOffer(v,()=>false)}
  if(v&&(v.ts===s.syn||v.ts===ACT.sent)){ACT.ready=true;ACT.st='ok';if((s.ts||0)>v.ts)ACT.dirty=true}
  else if(!v){ACT.ready=true;ACT.st='ok';s.acc=me;s.syn=0;s.ts=acNow();ACT.dirty=true;ACT.t=-1e9;acKeep(s)}
  // 이 기기에서 따로 한 기록이 없으면 계정 기록을 그대로 받고, 양쪽 다 있으면 고르게 한다
  else return acOffer(v,()=>{const s=acSV();return s.acc?(s.ts||0)>(s.syn||0):acPlayed(s)});
  acTick();acUI()}
function acOffer(v,ask){let c=null;try{c=JSON.parse(v.s)}catch(e){}ACT.ready=false;if(!c||!Array.isArray(c.b)){ACT.st='err';acUI();return}c=normSV(c);c.ts=c.syn=v.ts;ACT.clash={c,ask};acTick();acUI()}
const acFresh=s=>({...S0(),set:s.set,seen:s.seen,acc:undefined,ts:0,syn:0});
// 설정이나 시각만 바뀐 것은 새 기록으로 치지 않는다
const acJson=s=>{const{acc,ts,syn,set,...o}=s;return JSON.stringify(o)};
const acKeep=s=>{if(s===acSV())ACT.j=acJson(s);try{localStorage.setItem(SAVE_KEY,JSON.stringify(s))}catch(e){}};
// 기록을 통째로 바꾼다. 화질과 소리 같은 설정은 기기마다 다르니 그대로 둔다
function acApply(c){const set=SV.set,seen=SV.seen||c.seen;SV=normSV(c);SV.set=set;SV.seen=seen;acKeep(SV);UI.sel=UI.place=null;const m=G.mode;clearSky();G.demo=null;setStage();acKeep(SV);if(m==='base')enterBase();else uiMenu()}
const acFree=()=>!G.war&&NET.st==='off'&&(G.mode==='menu'||G.mode==='base')&&!window.PV?.isOpen&&!document.querySelector('.modal.on:not(#acc)');
function acTake(mine){if(!ACT.clash)return uiMenu();const c=ACT.clash.c;ACT.clash=null;ACT.ready=true;ACT.st='ok';if(mine){SV.acc=ACT.me.uid;SV.syn=c.ts;SV.ts=acNow();acKeep(SV);ACT.dirty=true;acFlush().catch(()=>{});uiMenu()}else{c.acc=ACT.me.uid;acApply(c);toast('계정 기록을 불러왔습니다')}acUI()}
// 전투 중에는 기록을 바꾸지 않고, 기지나 첫 화면에 있을 때 맞춘다
function acTick(){if(!ACT.me)return;if(ACT.clash&&acFree()){if(!ACT.clash.ask())acTake(false);else if(!$('#acc').classList.contains('on')||ACT.busy!=='pick')acPick()}
  if(ACT.dirty&&ACT.ready&&!ACT.fly&&performance.now()-ACT.t>4000)acFlush().catch(()=>{})}
// save() 가 부른다
function acMark(s){if(!s.acc)return;const j=acJson(s);if(j===ACT.j)return;ACT.j=j;s.ts=acNow();ACT.dirty=true}
// 그사이 다른 기기가 저장했으면 덮어쓰지 않는다. 그때는 acSeen 이 어느 쪽을 쓸지 정한다
function acFlush(){const s=acSV();if(!ACT.me||!ACT.ready||!ACT.dirty||s.acc!==ACT.me.uid)return Promise.resolve();ACT.dirty=false;ACT.t=performance.now();const old=[s.syn||0,ACT.sent],ts=ACT.sent=s.ts||(s.ts=acNow()),o={s:acJson(s),ts,lvl:s.lvl,stage:s.stage};
  return ACT.fly=ACT.ref.transaction(v=>!v||old.includes(v.ts)||v.ts===ts?o:undefined,undefined,false).then(r=>{if(!r.committed){ACT.sent=0;ACT.dirty=true;if(ACT.me)acSeen(r.snapshot.val());return}const n=acSV();if(n.acc===s.acc){n.syn=ts;try{localStorage.setItem(SAVE_KEY,JSON.stringify(n))}catch(e){}}if(ACT.ready)ACT.st='ok'}).catch(e=>{ACT.dirty=true;ACT.st='err';throw e}).finally(()=>{ACT.fly=null;acUI()})}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')acFlush().catch(()=>{})});addEventListener('pagehide',()=>{acFlush().catch(()=>{})});
setInterval(()=>{try{acTick()}catch(e){console.error(e)}},500);
// 로그아웃하기 전에 부른다. 계정에 다 올리지 못했으면 실패로 알려 로그아웃을 멈춘다
async function acPush(){if(!ACT.me)return;const s=acSV(),mine=s.acc===ACT.me.uid;if(mine&&!ACT.ready&&(s.ts||0)>(s.syn||0))throw Error('net');while(ACT.fly)await ACT.fly;if(ACT.ready&&ACT.dirty)await acFlush();if(ACT.dirty&&mine&&ACT.ready)throw Error('net')}
// 로그아웃한 뒤. 다른 게임이나 포털에서 로그아웃했을 수도 있다
function acOut(old){const mine=acSV().acc===old.uid;ACT.ref?.off();ACT.ref=null;ACT.me=null;ACT.ready=ACT.dirty=false;ACT.st='off';ACT.clash=null;ACT.sent=0;
  if(mine){if(G.war||NET.st!=='off'){G.noSave=true;acKeep(acFresh(acSV()));location.reload();return}acApply(acFresh(SV))}else if(G.mode==='menu')uiMenu();acUI()}
function acUser(u,w,old){if(u){if(ACT.me?.uid!==u.uid)acInit().then(()=>PV.user===u&&acOpen(u)).catch(()=>{ACT.st='err';acUI()});return}
  if(old&&ACT.me)return acOut(old);
  // 다른 게임에서 로그아웃해 둔 경우: 계정에 다 올라간 기록이면 이 기기에서는 비운다
  if(SV.acc&&!localStorage.getItem('pv-acc')&&(SV.ts||0)<=(SV.syn||0))acApply(acFresh(SV));acUI()}
const acLogin=()=>openAcc(),acLogout=()=>PV.logout();
function acUI(){const b=$('#m-acc');b.textContent=ACT.me?'내 계정':'로그인';$('#m-id').textContent=ACT.me?`${ACT.me.id} 님, ${ACT.st==='ok'?'계정에 저장됩니다':ACT.st==='sync'?'계정 기록 확인 중':'계정에 저장하지 못하고 있습니다'}`:ACT.boot?'로그인 확인 중':'손님, 이 기기에만 저장됩니다'}
function acShow(h,busy=''){ACT.busy=busy;$('#acc-in').innerHTML=h;UI.show('acc')}
function acPick(){const c=ACT.clash.c;G.mode==='base'&&uiMenu();acShow(`<h2>어느 기록으로 할까요?</h2><p>이 기기와 계정에 서로 다른 기록이 있습니다. 고르지 않은 기록은 지워집니다.</p><div class="n2"><div><h3>계정 기록</h3><p>${acSum(c)}</p><button id="a-c" class="big">계정 기록</button></div><div><h3>이 기기 기록</h3><p>${acSum(SV)}</p><button id="a-m" class="big">이 기기 기록</button></div></div>`,'pick');$('#a-c').onclick=()=>acTake(false);$('#a-m').onclick=()=>acTake(true)}
function openAcc(up){snd.init();snd.ui();if(NET.st!=='off'){toast('방에서 나간 뒤에 누르세요');return}acLoad().then(()=>PV.open(up?'up':'in')).then(acUI).catch(()=>toast('서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요'))}
// 다른 게임이나 포털에서 로그인했으면 여기서도 로그인된다
function acBoot(){ACT.j=acJson(SV);$('#m-acc').onclick=()=>openAcc(false);ACT.boot=!!(localStorage.getItem('pv-acc')||localStorage.getItem('mr-acc')||localStorage.getItem('skybase-acc'));acUI();
  acLoad().then(()=>{PV.beforeLogout(acPush);PV.on(acUser);return PV.ready}).catch(()=>{}).finally(()=>{ACT.boot=false;acUI()})}
