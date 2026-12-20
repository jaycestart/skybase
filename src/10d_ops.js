// ===== 작전 고르기: 그림 카드, 지휘관 설명, 난이도 셋 =====
// ART 는 build.mjs 가 art/*.jpg 를 읽어 넣는다
const artOf=k=>`background-image:url(${(typeof ART!=='undefined'&&(ART[(G.sea?'s_':'')+k]||ART[k]))||''})`;
const rwOf=(n,d)=>Math.round((1000+n*400)*DIFS[d].pay/50)*50,starB=(a,b)=>Math.max(0,b-a)*700;
const starT=(n,m=3)=>`<i class="st">${'★'.repeat(n)}<s>${'★'.repeat(m-n)}</s></i>`;
function openOps(){G.opP=G.opP||pick(PRIV);const n=stg(),un=k=>n>=OPS[k].l;if(UI.op===undefined){UI.op=SV.lastOp||'raid';UI.dif=SV.lastDif||0}if(!OPS[UI.op]||!un(UI.op))UI.op='raid';const k=UI.op,O=OPS[k],d=UI.dif,got=starsOf(k),F=DIFS[d];
  const box=$('#o-in');box.innerHTML=`<div class="oh"><h2>작전 선택 <small>${G.sea?'바다 ':''}작전 ${n}</small></h2><span>${starT(1,1)} ${OPK.reduce((a,q)=>a+starsOf(q),0)} / ${OPK.length*3}</span><button id="o-x" class="sub">돌아가기</button></div><div class="og"><div class="ol">${OPK.map(q=>`<button class="oc ${q===k?'on':''} ${un(q)?'':'lk'}" data-o="${q}"><u style="${artOf(q)}"></u><b>${opName(q)}</b>${un(q)?starT(starsOf(q)):`<em>작전 ${OPS[q].l}부터</em>`}</button>`).join('')}</div>
  <div class="od"><div class="op" style="${artOf(k)}"><h3>${opName(k)}</h3></div><div class="ob"><img id="o-f" alt=""><p><b>${RV.cmd.n}</b>${opText(G.sea&&O.sb||O.b)}</p></div><ol>${O.g.map(g=>`<li>${opText(g)}</li>`).join('')}</ol>
  <div class="of">${DIFS.map((f,i)=>`<button data-d="${i}" class="d${i} ${i===d?'on':''}"><b>${f.n}</b>${starT(got>i?i+1:0,i+1)}</button>`).join('')}</div><p class="ot">${opText(O.tip[d])}. ${F.lives?`기체는 ${F.lives}대뿐입니다`:'격추당해도 계속 다시 출격합니다'}.</p>
  <div class="oe"><span class="gold">보상 $ ${rwOf(n,d).toLocaleString()}${got<d+1?` <small>+ 첫 성공 $ ${starB(got,d+1).toLocaleString()}</small>`:''}</span><button id="o-go" class="big">출격</button></div></div></div>`;
  $('#o-f').src=face('cmd').toDataURL();const ol=box.querySelector('.ol');ol.scrollTop=UI.ost||0;ol.scrollLeft=UI.osl||0;ol.onscroll=()=>{UI.ost=ol.scrollTop;UI.osl=ol.scrollLeft};
  for(const e of box.querySelectorAll('[data-o]'))e.onclick=()=>{const q=e.dataset.o;if(!un(q)){snd.no();toast(`작전 ${OPS[q].l}부터 할 수 있습니다`);return}snd.ui();UI.op=q;openOps()};for(const e of box.querySelectorAll('[data-d]'))e.onclick=()=>{snd.ui();UI.dif=+e.dataset.d;openOps()};
  $('#o-x').onclick=()=>UI.show('base');$('#o-go').onclick=()=>goOp(k,d);UI.show('base','ops')}
// 하늘을 바꾸는 동안 잠깐 멈추므로 알림을 먼저 띄운다
function goOp(k,d){pickOp(k,d);SV.lastOp=k;SV.lastDif=d;snd.init();snd.ok();lockPtr();const f=()=>{saveBase();setSky(skyOf(k));loadBases();doSortie()};if(G.pk!==skyOf(k)){toast('작전 지역으로 이동하는 중');UI.show();setTimeout(f,60)}else f()}
