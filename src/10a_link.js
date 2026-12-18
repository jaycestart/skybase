// ===== 브라우저끼리 직접 잇기(WebRTC). 술래 런의 연결 코드를 옮겨 왔다 =====
// 전투 내용은 친구들 브라우저끼리만 오간다. 방 번호로 서로를 찾을 때만 바깥 안내소를 쓴다.
// 안내소는 둘: ① PeerJS 공용 안내소 ② ntfy.sh 쪽지함(열쇠를 새로 만들어 잠근 쪽지). 한쪽이 막혀도 다른 쪽으로 만난다.
// host / guest 는 WebSocket 처럼 생긴 것을 돌려준다(onopen, onmessage, onclose, send, close, why).
const P2P=(()=>{
const ID=c=>'skybase-v1-'+c,BOX=c=>'https://ntfy.sh/skybase-v1-'+c,OPT={reliable:true,serialization:'raw'},ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const BLOCKED='친구를 찾아 주는 안내 서버에 닿지 못했습니다. 학교나 회사 인터넷이 막고 있을 수 있습니다. 휴대폰 핫스팟으로 바꿔서 다시 해 보세요.',NOICE='친구의 방은 찾았지만 두 기기가 직접 이어지지 않습니다. 한 명이 휴대폰 핫스팟으로 바꾸거나 같은 와이파이를 써 보세요.',NONE='그 번호의 방이 없습니다. 번호를 다시 확인해 주세요. 방장 화면이 켜져 있어야 합니다.';
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),EC={name:'ECDH',namedCurve:'P-256'},rid=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
const newKeys=async()=>{const k=await crypto.subtle.generateKey(EC,false,['deriveKey']);return{priv:k.privateKey,pub:b64(await crypto.subtle.exportKey('raw',k.publicKey))}};
const shared=async(priv,pub)=>crypto.subtle.deriveKey({name:'ECDH',public:await crypto.subtle.importKey('raw',un64(pub),EC,false,[])},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const lock=async(key,t)=>{const n=crypto.getRandomValues(new Uint8Array(12));return{n:b64(n),c:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv:n},key,new TextEncoder().encode(t)))}};
const unlock=async(key,m)=>new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(m.n)},key,un64(m.c)));
const post=async(c,o)=>{const r=await fetch(BOX(c)+'?cache=no&firebase=no',{method:'POST',body:JSON.stringify(o)});if(!r.ok)throw Error('쪽지 '+r.status)};
function listen(c,onMsg,onUp,onDown){let es=null,off=false,t=0;const go=()=>{if(off)return;es=new EventSource(BOX(c)+'/sse');es.onopen=()=>{if(!off)onUp()};es.onmessage=e=>{if(off)return;let m;try{m=JSON.parse(JSON.parse(e.data).message)}catch(x){return}if(m&&typeof m==='object')onMsg(m)};es.onerror=()=>{if(off)return;onDown&&onDown();if(es.readyState===2){es.close();t=setTimeout(go,10000)}}};go();return()=>{off=true;clearTimeout(t);es&&es.close()}}
const gathered=pc=>new Promise(r=>{const done=()=>r({type:pc.localDescription.type,sdp:pc.localDescription.sdp.replace(/a=candidate:\S+ \d+ tcp .*\r\n/gi,'')});if(pc.iceGatheringState==='complete')return done();pc.addEventListener('icegatheringstatechange',()=>pc.iceGatheringState==='complete'&&done());setTimeout(done,2500)});
// 쪽지함으로 이은 연결을 PeerJS 연결과 같은 모양으로 감싼다
function channel(pc){const h={},emit=(k,v)=>{for(const f of h[k]||[])f(v)},c={open:false,dataChannel:null,on(k,f){(h[k]=h[k]||[]).push(f)},send(s){c.dataChannel.send(s)},close(){if(c.gone)return;c.gone=true;c.open=false;try{pc.close()}catch(e){}emit('close')},
  use(dc){c.dataChannel=dc;const up=()=>{if(c.open||c.gone)return;c.open=true;emit('open')};dc.onopen=up;dc.onmessage=e=>emit('data',e.data);dc.onclose=()=>c.close();if(dc.readyState==='open')up()}};pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='failed')c.close()});return c}
const buf=c=>c&&c.dataChannel?c.dataChannel.bufferedAmount:0;

// ---- 방장: 자리를 나눠 주고 글을 옮긴다. 첫 글자는 받는 사람('*' 모두), 받는 쪽에는 보낸 사람 번호 ----
function host(ver){
 const w={readyState:0,onopen:null,onmessage:null,onclose:null,why:null,get bufferedAmount(){return Math.max(0,...m.map(o=>o&&o.c?buf(o.c):0))}},m=[{id:0,key:rid(9),self:true},null,null,null];
 let code='',peer=null,unbox=null,dead=false,open=false,again=0,boxUp=false,peerDown=false;const wait=new Map;
 const give=(o,s)=>{if(o.self)queueMicrotask(()=>{if(!dead)w.onmessage?.({data:s})});else if(o.c&&o.c.open&&buf(o.c)<400000)try{o.c.send(s)}catch(e){}};
 const route=(from,s)=>{const b=from.id+s.slice(1);if(s[0]==='*'){for(const o of m)if(o&&o!==from)give(o,b)}else{const o=m[+s[0]];if(o&&o!==from)give(o,b)}};
 const out=o=>{if(m[o.id]!==o)return;clearTimeout(o.t);m[o.id]=null;for(const q of m)if(q)give(q,JSON.stringify({t:'out',id:o.id}))};
 const up=()=>{if(dead||open)return;clearTimeout(limit);open=true;w.readyState=1;w.onopen?.();give(m[0],JSON.stringify({t:'seat',id:0,code,key:m[0].key}))};
 const accept=c=>{let me=null,seen=Date.now(),tok=400,last=seen;const say=o=>{try{c.send(JSON.stringify(o))}catch(e){}},no=t=>{say({t:'err',m:t});setTimeout(()=>c.close(),400)};
  const wd=setInterval(()=>{if(Date.now()-seen>12000)c.close()},3000);
  c.on('data',s=>{seen=Date.now();if(dead||typeof s!=='string'||!s||s.length>6000)return;tok=Math.min(400,tok+(seen-last)/1000*150);last=seen;if(--tok<0)return;
   if(me&&s[0]!=='{'){if(me.c===c)route(me,s);return}let q;try{q=JSON.parse(s)}catch(e){return}if(!q)return;if(q.t==='leave'){if(me)out(me);me=null;return c.close()}if(me||q.t!=='join')return;
   const old=q.key&&m.find(o=>o&&!o.self&&o.key===q.key);if(old){clearTimeout(old.t);const p=old.c;old.c=c;me=old;if(p&&p!==c)p.close()}else{if(q.v!==ver)return no('게임 버전이 다릅니다. 두 사람 모두 새로고침해 주세요.');const id=m.indexOf(null);if(id<0)return no('방이 꽉 찼습니다. 네 명까지 들어올 수 있습니다.');me=m[id]={id,key:rid(9),c}}say({t:'seat',id:me.id,code,key:me.key})});
  c.on('close',()=>{clearInterval(wd);const o=me;if(o&&o.c===c){o.c=null;o.t=setTimeout(()=>out(o),25000)}});c.on('error',()=>{})};
 const viaPeer=()=>{if(dead)return;const p=peer=new Peer(ID(code),{config:ICE});let on=false,done=false;const fail=taken=>{if(done||on||dead||p!==peer)return;done=true;clearTimeout(slow);p.destroy();if(taken&&!open)return start();peerDown=true;if(boxUp)up();again=setTimeout(viaPeer,open?15000:1500)},slow=setTimeout(fail,10000);
  p.on('open',()=>{if(dead||p!==peer||done)return;on=true;clearTimeout(slow);up()});p.on('connection',accept);p.on('disconnected',()=>{if(!dead&&on&&p===peer)setTimeout(()=>{if(!dead&&!p.destroyed&&p.disconnected)p.reconnect()},2000)});
  p.on('error',e=>{if(!on)fail(e.type==='unavailable-id');else if(!dead&&!p.destroyed&&p.disconnected)setTimeout(()=>{if(!dead&&!p.destroyed&&p.disconnected)p.reconnect()},4000)})};
 const viaBox=()=>{wait.clear();boxUp=false;const my=code;unbox=listen(my,async g=>{try{if(typeof g.g!=='string'||!open||my!==code)return;
   if(g.k&&!wait.has(g.g)){if(wait.size>=6)return;const q={};wait.set(g.g,q);const pc=new RTCPeerConnection(ICE),c=channel(pc);accept(c);const t=setTimeout(()=>{if(!c.open)c.close()},25000),fin=()=>{clearTimeout(t);wait.delete(g.g)};c.on('open',fin);c.on('close',fin);
    try{c.use(pc.createDataChannel('g',{ordered:true}));const k=await newKeys();q.key=await shared(k.priv,g.k);q.pc=pc;await pc.setLocalDescription(await pc.createOffer());await post(my,{to:g.g,k:k.pub,...await lock(q.key,JSON.stringify(await gathered(pc)))})}catch(e){c.close()}}
   else if(g.c){const q=wait.get(g.g);if(q&&q.key&&!q.ans){q.ans=true;await q.pc.setRemoteDescription(JSON.parse(await unlock(q.key,g)))}}}catch(e){}},()=>{boxUp=true;if(peerDown)up()},()=>{boxUp=false})};
 const start=()=>{if(dead)return;clearTimeout(again);if(unbox)unbox();code=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);viaBox();viaPeer();setTimeout(()=>{peerDown=true;if(boxUp)up()},4000)};
 const shut=()=>{if(dead)return;for(const o of m)if(o&&!o.self){clearTimeout(o.t);give(o,'{"t":"out","id":0}')}dead=true;w.readyState=3;clearTimeout(again);clearTimeout(limit);if(unbox)unbox();removeEventListener('pagehide',shut);const p=peer;setTimeout(()=>{for(const o of m)o&&o.c&&o.c.close();p&&p.destroy()},300)};
 const limit=setTimeout(()=>{if(open||dead)return;shut();w.why=BLOCKED;w.onclose?.()},25000);
 w.send=s=>{if(!dead&&s[0]!=='{')route(m[0],s)};w.close=shut;addEventListener('pagehide',shut);start();return w}

// ---- 손님: 두 안내소로 한 번 시도한다. 다시 하기는 NET 이 맡는다 ----
function guest(code){const w={readyState:0,onopen:null,onmessage:null,onclose:null,why:null,fatal:false,get bufferedAmount(){return buf(conn)}},off=[];let conn=null,dead=false,found=false,reached=false,box=false;const r={};let seen=0;
 const bye=()=>{try{conn&&conn.send('{"t":"leave"}')}catch(e){}};
 const end=why=>{if(dead)return;dead=true;w.readyState=3;w.why=why||null;removeEventListener('pagehide',bye);setTimeout(()=>{for(const f of off)try{f()}catch(e){}},200);w.onclose?.()};
 const live=()=>!dead&&!conn,lose=(k,why)=>{if(!live()||r[k])return;r[k]=why;if(k==='a')viaBox();if(r.a&&r.b){const none=!found&&r.a!=='ice'&&r.b!=='ice'&&(r.a==='none'||r.b==='none');w.fatal=none;end(none?NONE:found?NOICE:reached?NOICE:BLOCKED)}};
 const wire=(c,k)=>{c.on('open',()=>{if(!live())return c.close();conn=c;seen=Date.now();w.readyState=1;const t=setInterval(()=>{if(Date.now()-seen>9000)end()},2000);off.push(()=>clearInterval(t));addEventListener('pagehide',bye);w.onopen?.()});c.on('data',s=>{if(c!==conn||dead||typeof s!=='string')return;seen=Date.now();w.onmessage?.({data:s})});const x=()=>{if(c===conn)end();else lose(k,'ice')};c.on('close',x);c.on('error',x);off.push(()=>c.close())};
 function viaPeer(){const p=new Peer('skybase-g-'+crypto.randomUUID(),{config:ICE});off.push(()=>p.destroy());let on=false;const t=setTimeout(()=>{if(live()&&on)found=true;lose('a',on?'ice':'down')},12000);off.push(()=>clearTimeout(t));p.on('open',()=>{if(!live()||on)return;on=reached=true;wire(p.connect(ID(code),OPT),'a')});p.on('error',e=>lose('a',e.type==='peer-unavailable'?'none':on?'ice':'down'))}
 async function viaBox(){if(box||!live())return;box=true;const g=rid(9);let key=null,on=false,sent=false;const t=setTimeout(()=>{if(!key)lose('b',on?'none':'down')},7000),t2=setTimeout(()=>lose('b','ice'),24000);off.push(()=>{clearTimeout(t);clearTimeout(t2)});
  try{const k=await newKeys();if(!live())return;off.push(listen(code,async m=>{try{if(m.to!==g||key||!live())return;key=await shared(k.priv,m.k);const of=JSON.parse(await unlock(key,m));if(!live())return;found=true;const pc=new RTCPeerConnection(ICE),c=channel(pc);wire(c,'b');pc.ondatachannel=e=>c.use(e.channel);await pc.setRemoteDescription(of);await pc.setLocalDescription(await pc.createAnswer());await post(code,{g,...await lock(key,JSON.stringify(await gathered(pc)))})}catch(e){lose('b','ice')}},()=>{on=reached=true;if(!sent){sent=true;post(code,{g,k:k.pub}).catch(()=>lose('b','down'))}}))}catch(e){lose('b','down')}}
 w.send=s=>{if(conn&&conn.open)try{conn.send(s)}catch(e){}};w.close=()=>end();viaPeer();const t=setTimeout(viaBox,3000);off.push(()=>clearTimeout(t));return w}
return{host,guest,BLOCKED}})();
