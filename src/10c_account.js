// ===== 계정: 로그인하면 기지와 성장이 계정에 저장되어 다른 기기에서도 이어진다 =====
// 미리내와 같은 Firebase 계정을 쓰되 기록은 users/<계정>/skybase 칸에만 둔다.
// 저장본에는 세 값이 붙는다. acc: 주인 계정(없으면 손님), ts: 이 기기에서 바뀐 때, syn: 마지막으로 계정과 맞춘 때
const FBC={apiKey:'AIzaSyCA3cHggCfBJEb6NKBWXNPfhNM0Ghqz6N0',authDomain:'mirinae-raid.firebaseapp.com',databaseURL:'https://mirinae-raid-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'mirinae-raid',appId:'1:842653859376:web:9d1be7a3ff99dab278f7f5'};
const IDD='@mirinae-raid.game',AFLAG='skybase-acc',ACT={me:null,st:'off',ready:false,dirty:false,t:0,sent:0,clash:null,wait:null,ref:null};
const acSV=()=>G.realSV||SV,acPlayed=s=>s.stage>1||s.ss>1||s.lvl>1||s.xp>0||s.gold!==1200||s.b.length>5,acSum=s=>`기지 작전 ${s.stage}, 바다 작전 ${s.ss||1}, 레벨 ${s.lvl}, 골드 ${Math.round(s.gold).toLocaleString()}`;
const acLim=(p,ms=9000)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('net')),ms))]);
const acJs=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();no(Error('net'))};document.head.append(s)});
function acErr(e){const c=String(e?.code||''),m=String(e?.message||'');
  if(/already-in-use/.test(c))return'이미 있는 아이디입니다. 다른 아이디를 쓰거나 로그인하세요.';
  if(/invalid-cred|invalid-login|wrong-pass|user-not-found/.test(c))return'아이디나 비밀번호가 틀렸습니다.';
  if(/weak-pass/.test(c))return'비밀번호는 6자 이상이어야 합니다.';
  if(/too-many/.test(c))return'너무 여러 번 시도했습니다. 잠시 뒤에 다시 하세요.';
  if(/network/.test(c)||m==='net')return'서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.';
  return'문제가 생겼습니다. 잠시 뒤에 다시 하세요.'}
// 로그인한 적이 없는 사람에게는 아무것도 내려받지 않는다
function acInit(){return ACT.p||(ACT.p=(async()=>{const V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';if(!window.firebase)await acJs(V+'app-compat.js');await Promise.all([firebase.auth||acJs(V+'auth-compat.js'),firebase.database||acJs(V+'database-compat.js')]);
  // 이름을 따로 붙여야 여기서 로그아웃해도 미리내는 로그인이 유지된다
  const a=firebase.apps.find(q=>q.name==='skybase')||firebase.initializeApp(FBC,'skybase');ACT.au=a.auth();ACT.db=a.database();ACT.db.ref('.info/serverTimeOffset').on('value',s=>ACT.off=s.val()||0);
  const q=await acLim(new Promise(ok=>{const u=ACT.au.onAuthStateChanged(q=>{ok(q);setTimeout(()=>u())})}));
  if(q&&localStorage.getItem(AFLAG))acOpen(q).catch(()=>{});else if(q)await ACT.au.signOut();else localStorage.removeItem(AFLAG)})().catch(e=>{ACT.p=null;throw e}))}
const acNow=()=>Date.now()+(ACT.off||0);
// 계정 칸을 열고 지켜본다. 다른 기기에서 저장하면 바로 알 수 있다
function acOpen(u){ACT.me={uid:u.uid,id:(u.email||'').split('@')[0]};localStorage.setItem(AFLAG,ACT.me.id);ACT.ready=false;ACT.st='sync';const r=ACT.ref=ACT.db.ref('users/'+u.uid+'/skybase');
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
const acFree=()=>!G.war&&NET.st==='off'&&(G.mode==='menu'||G.mode==='base')&&!document.querySelector('.modal.on:not(#acc)');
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
async function acLogin(up,id,pw){await acInit();const m=up?'createUserWithEmailAndPassword':'signInWithEmailAndPassword',u=(await acLim(ACT.au[m](id+IDD,pw),15000)).user;
  if(up){const r=ACT.db.ref('users/'+u.uid);r.child('id').set(id).catch(()=>{});r.child('created').set(firebase.database.ServerValue.TIMESTAMP).catch(()=>{})}
  if(!ACT.me)await acLim(acOpen(u))}
// 계정에 다 올린 것을 확인한 뒤에만 이 기기에서 지운다
async function acLogout(){const go=async()=>{while(ACT.fly)await ACT.fly;if(ACT.dirty)await acFlush()};const mine=SV.acc===ACT.me.uid;if(mine&&!ACT.ready&&(SV.ts||0)>(SV.syn||0))throw Error('net');if(ACT.ready)await acLim(go());if(ACT.dirty&&mine&&ACT.ready)throw Error('net');ACT.ref.off();ACT.ref=null;ACT.me=null;ACT.ready=ACT.dirty=false;ACT.st='off';ACT.clash=null;localStorage.removeItem(AFLAG);if(mine)acApply(acFresh(SV));else uiMenu();await ACT.au.signOut().catch(()=>{})}
function acUI(){const b=$('#m-acc');b.textContent=ACT.me?'로그아웃':'로그인';$('#m-id').textContent=ACT.me?`${ACT.me.id} 님, ${ACT.st==='ok'?'계정에 저장됩니다':ACT.st==='sync'?'계정 기록 확인 중':'계정에 저장하지 못하고 있습니다'}`:ACT.boot?'로그인 확인 중':'손님, 이 기기에만 저장됩니다'}
function acShow(h,busy=''){ACT.busy=busy;$('#acc-in').innerHTML=h;UI.show('acc')}
function acPick(){const c=ACT.clash.c;G.mode==='base'&&uiMenu();acShow(`<h2>어느 기록으로 할까요?</h2><p>이 기기와 계정에 서로 다른 기록이 있습니다. 고르지 않은 기록은 지워집니다.</p><div class="n2"><div><h3>계정 기록</h3><p>${acSum(c)}</p><button id="a-c" class="big">계정 기록</button></div><div><h3>이 기기 기록</h3><p>${acSum(SV)}</p><button id="a-m" class="big">이 기기 기록</button></div></div>`,'pick');$('#a-c').onclick=()=>acTake(false);$('#a-m').onclick=()=>acTake(true)}
function openAcc(up){snd.init();snd.ui();if(ACT.me){if(NET.st!=='off'){toast('방에서 나간 뒤 로그아웃하세요');return}
    acShow(`<h2>로그아웃</h2><p>기록은 <b>${esc(ACT.me.id)}</b> 계정에 저장되어 있습니다. 다시 로그인하면 이어서 할 수 있습니다.</p><p id="a-msg" class="bad"></p><div class="row"><button id="a-go" class="big">로그아웃</button><button id="a-x" class="sub">취소</button></div>`);
    $('#a-x').onclick=uiMenu;$('#a-go').onclick=async e=>{e.target.disabled=true;$('#a-msg').textContent='';try{await acLogout();toast('로그아웃했습니다')}catch(q){e.target.disabled=false;$('#a-msg').textContent='아직 계정에 저장하지 못한 기록이 있습니다. 인터넷 연결을 확인하고 다시 누르세요.'}acUI()};return}
  const keep=$('#a-id')?.value||'';acShow(`<h2>${up?'회원가입':'로그인'}</h2><div class="tabs"><button id="a-t0" class="${up?'':'on'}">로그인</button><button id="a-t1" class="${up?'on':''}">회원가입</button></div><p class="dim">${up?(acPlayed(SV)?`지금 기록(${acSum(SV)})이 새 계정에 그대로 저장됩니다.`:'가입하면 다른 기기에서도 이어서 할 수 있습니다.'):'미리내에서 만든 아이디도 그대로 쓸 수 있습니다.'}</p>
<form id="a-f"><label>아이디<input id="a-id" type="text" maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="영어 소문자, 숫자 3~16자"></label><label>비밀번호<input id="a-pw" type="password" maxlength="64" autocomplete="${up?'new-password':'current-password'}" placeholder="6자 이상"></label>${up?'<label>비밀번호 확인<input id="a-p2" type="password" maxlength="64" autocomplete="new-password" placeholder="한 번 더"></label><p class="dim">비밀번호를 잊으면 되찾을 수 없으니 꼭 기억해 두세요.</p>':''}<p id="a-msg" class="bad"></p><div class="row"><button id="a-go" class="big" type="submit">${up?'가입하기':'로그인'}</button><button id="a-x" class="sub" type="button">취소</button></div></form>`,'form');
  $('#a-id').value=keep;$('#a-x').onclick=uiMenu;$('#a-t0').onclick=()=>openAcc(false);$('#a-t1').onclick=()=>openAcc(true);$('#a-f').onsubmit=async e=>{e.preventDefault();const id=$('#a-id').value.trim().toLowerCase(),pw=$('#a-pw').value,go=$('#a-go'),say=t=>{const q=$('#a-msg');if(q)q.textContent=t};
    if(!/^[a-z0-9_]{3,16}$/.test(id))return say('아이디는 영어 소문자, 숫자, _ 로 3~16자입니다.');if(pw.length<6)return say('비밀번호는 6자 이상이어야 합니다.');if(up&&pw!==$('#a-p2').value)return say('두 비밀번호가 서로 다릅니다.');if(up&&/^(nam|raidmaster)$/.test(id))return say('쓸 수 없는 아이디입니다.');
    say('');go.disabled=true;go.textContent='잠시만 기다리세요';try{await acLogin(up,id,pw);if(!ACT.clash&&ACT.busy==='form'){uiMenu();toast(up?'가입했습니다':'로그인했습니다')}}catch(q){say(acErr(q));if($('#a-go')===go){go.disabled=false;go.textContent=up?'가입하기':'로그인'}}acUI()}}
// 지난번에 로그인했으면 이어서 로그인한다
function acBoot(){ACT.j=acJson(SV);$('#m-acc').onclick=()=>openAcc(false);if(localStorage.getItem(AFLAG)){ACT.boot=true;acInit().catch(()=>{}).finally(()=>{ACT.boot=false;acUI()})}acUI()}
