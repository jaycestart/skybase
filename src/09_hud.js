// ===== 비행 HUD (2D 캔버스) =====
const HUD={};
const GR='#7dffb0',RD='#ff5a48',YL='#ffd866',BL='#7fd0ff';
function sizeHud(){const d=Math.min(2,devicePixelRatio||1);HUD.w=innerWidth;HUD.h=innerHeight;HUD.cv=$('#hud');HUD.cv.width=HUD.w*d;HUD.cv.height=HUD.h*d;HUD.x=HUD.cv.getContext('2d');HUD.d=d}
const _pv=new V3;
function proj(p){_pv.copy(p).applyMatrix4(G.camera.matrixWorldInverse);const b=_pv.z>-1;_pv.applyMatrix4(G.camera.projectionMatrix);return{x:(_pv.x*.5+.5)*HUD.w,y:(.5-_pv.y*.5)*HUD.h,b}}
function drawHud(dt){const x=HUD.x,W=HUD.w,H=HUD.h;x.setTransform(HUD.d,0,0,HUD.d,0,0);x.clearRect(0,0,W,H);const pl=G.player;if(G.mode!=='war'||!pl)return;
  const k=clamp(Math.min(W/1280,H/720),.62,1.25);x.lineWidth=1.6;x.textBaseline='middle';x.shadowColor='rgba(0,20,10,.75)';x.shadowBlur=3;
  const F=(s,b)=>{x.font=`${b?'700 ':'500 '}${Math.round(s*k)}px "Bahnschrift","DIN Alternate","Malgun Gothic",sans-serif`},T=(t,a,b,c=GR,al='center')=>{x.fillStyle=c;x.textAlign=al;x.fillText(t,a,b)};
  drawMsgs(x,W,H,k,F,T,dt);drawWarBars(x,W,k,F,T);
  if(pl.dead||pl.st==='off'&&pl.offT>2)return;const main=pl.hp<pl.max*.3?RD:GR;
  // 기수 방향
  const far=fwdOf(pl.h,pl.p,new V3).multiplyScalar(2500).add(pl.pos),c=proj(far);const cx=c.x,cy=c.y;
  x.strokeStyle=main;x.beginPath();x.arc(cx,cy,9*k,0,TAU);x.moveTo(cx-24*k,cy);x.lineTo(cx-9*k,cy);x.moveTo(cx+9*k,cy);x.lineTo(cx+24*k,cy);x.moveTo(cx,cy-18*k);x.lineTo(cx,cy-9*k);x.stroke();
  if(!INP.stick&&Math.hypot(G.aim.x,G.aim.y)>.012){const f=H/2/Math.tan(G.camera.fov*Math.PI/360),ax=cx+Math.tan(G.aim.x)*f,ay=cy-Math.tan(G.aim.y)*f;x.globalAlpha=.75;x.beginPath();x.arc(ax,ay,15*k,0,TAU);x.stroke();x.beginPath();x.arc(ax,ay,1.6,0,TAU);x.fillStyle=main;x.fill();x.globalAlpha=1}
  // 속도·고도
  const bx=Math.min(W*.27,330*k),yy=H*.5;const tag=(X,lab,v,sg)=>{const w=92*k,h=27*k;x.beginPath();x.moveTo(X-sg*w/2,yy-h/2);x.lineTo(X+sg*w*.36,yy-h/2);x.lineTo(X+sg*w/2,yy);x.lineTo(X+sg*w*.36,yy+h/2);x.lineTo(X-sg*w/2,yy+h/2);x.closePath();x.fillStyle='rgba(6,40,26,.35)';x.fill();x.stroke();F(21,1);T(v,X-sg*4*k,yy+1);F(14);T(lab,X-sg*w*.5,yy-h*.95,main,sg>0?'left':'right')};
  tag(W/2-bx,'속도',Math.round(pl.speed*3.6),1);tag(W/2+bx,'고도',Math.round(Math.max(0,pl.pos.y)),-1);F(12);T(`추력 ${Math.round(pl.thr*100)}%`,W/2-bx,yy+28*k);
  {const w=92*k,X=W/2-bx-w/2,Y=yy+40*k;x.globalAlpha=.5;x.strokeRect(X,Y,w,6*k);x.globalAlpha=1;x.fillStyle=pl.dry?RD:pl.ab>.3?YL:GR;x.fillRect(X,Y,w*pl.fuel/100,6*k);F(11);T('부스터',X,Y+15*k,GR,'left')}
  // 방위 띠
  {const hd=((-pl.h*180/Math.PI)%360+360)%360,w=Math.min(300*k,W*.4),Y=64*k;x.save();x.beginPath();x.rect(W/2-w/2,Y-18*k,w,34*k);x.clip();F(13);for(let a=Math.floor(hd/10)*10-50;a<=hd+50;a+=10){const X=W/2+(a-hd)*w/80,n=(a+360)%360;x.beginPath();x.moveTo(X,Y+10*k);x.lineTo(X,Y+(n%30?6:2)*k);x.stroke();if(n%30===0)T({0:'N',90:'E',180:'S',270:'W'}[n]||n/10,X,Y-6*k)}x.restore();x.beginPath();x.moveTo(W/2,Y+12*k);x.lineTo(W/2-5*k,Y+19*k);x.lineTo(W/2+5*k,Y+19*k);x.closePath();x.stroke()}
  // 표적
  const tgt=G.tgt;for(const q of targets()){const d=q.pos.distanceTo(pl.pos);if(d>(q.isB?6500:7500))continue;const p=proj(q.pos);if(p.b)continue;const me=q===tgt;if(p.x<-40||p.x>W+40||p.y<-40||p.y>H+40)continue;const s=(me?19:q.isB?8:11)*k,col=me?(G.lock>=1?RD:GR):q.isB?'#ffb27a':GR;x.strokeStyle=col;x.globalAlpha=me?1:sat(1.25-d/7500);
    x.beginPath();if(q.isB){x.moveTo(p.x,p.y-s);x.lineTo(p.x+s,p.y);x.lineTo(p.x,p.y+s);x.lineTo(p.x-s,p.y);x.closePath()}else x.rect(p.x-s,p.y-s,s*2,s*2);x.stroke();
    if(me||!q.isB&&d<4500||q.t==='hq'&&d<3000){F(me?14:12);T(q.isB?q.D.n:q.name,p.x,p.y-s-11*k,col);if(me||q.isP)T((d/1000).toFixed(1)+'km',p.x,p.y+s+11*k,col)}
    if(me){const hp=q.hp/q.max;x.fillStyle='rgba(0,0,0,.5)';x.fillRect(p.x-24*k,p.y+s+20*k,48*k,4*k);x.fillStyle=hp>.5?GR:hp>.25?YL:RD;x.fillRect(p.x-24*k,p.y+s+20*k,48*k*sat(hp),4*k);
      if(G.lock>0){const r=lerp(64,27,G.lock)*k;x.save();x.translate(p.x,p.y);x.rotate(G.lock>=1?G.t*1.5:G.t*4);x.strokeStyle=G.lock>=1?RD:GR;x.lineWidth=2.4;for(let i=0;i<4;i++){x.beginPath();x.arc(0,0,r,i*TAU/4+.3,i*TAU/4+1.2);x.stroke()}x.restore();x.lineWidth=1.6}
      if(d<1450&&q.isP){aimDir(pl.pos,q.pos,q.vel,1150,_c);const l=proj(_c.multiplyScalar(d).add(pl.pos));x.strokeStyle=YL;x.beginPath();x.arc(l.x,l.y,7*k,0,TAU);x.moveTo(l.x-3,l.y);x.lineTo(l.x+3,l.y);x.moveTo(p.x,p.y);x.lineTo(l.x,l.y);x.stroke()}}x.globalAlpha=1}
  for(const q of G.planes)if(q.side===0&&!q.player&&q.dying===undefined){const d=q.pos.distanceTo(pl.pos),p=proj(q.pos);if(d>4000||p.b)continue;x.fillStyle=BL;x.beginPath();x.moveTo(p.x,p.y-16*k);x.lineTo(p.x-5*k,p.y-24*k);x.lineTo(p.x+5*k,p.y-24*k);x.fill()}
  if(tgt){const p=proj(tgt.pos);if(p.b||p.x<30||p.x>W-30||p.y<30||p.y>H-30){_pv.copy(tgt.pos).applyMatrix4(G.camera.matrixWorldInverse);const a=Math.atan2(-_pv.y,_pv.x),r=Math.min(W,H)*.30,X=W/2+Math.cos(a)*r*1.25,Y=H/2+Math.sin(a)*r;x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=GR;x.beginPath();x.moveTo(15*k,0);x.lineTo(-8*k,-9*k);x.lineTo(-3*k,0);x.lineTo(-8*k,9*k);x.fill();x.restore();F(12);T((tgt.pos.distanceTo(pl.pos)/1000).toFixed(1)+'km',X,Y+18*k)}}
  // 폭탄 낙하점
  if(pl.bomb>0&&pl.pos.y<2400){const im=bombImpact(pl,HUD.im=HUD.im||new V3);if(im&&Math.abs(im.z+4600)<900){const p=proj(im);if(!p.b){let on=false;for(const b of G.bases[1].list)if(!b.dead&&Math.hypot(b.gp.x-im.x,b.gp.z-im.z)<b.r+10)on=true;x.strokeStyle=on?RD:GR;x.beginPath();x.ellipse(p.x,p.y,16*k,9*k,0,0,TAU);x.moveTo(p.x-3,p.y);x.lineTo(p.x+3,p.y);x.stroke();F(12);T(on?'폭탄 투하':'폭탄',p.x,p.y+18*k,on?RD:GR)}}}
  // 레이더 (왼쪽 아래, 비스듬한 초록 판)
  {const s=Math.min(190*k,H*.28),X=26*k+(document.body.classList.contains('touch')?W*.02:0),Y=H-s-(document.body.classList.contains('touch')?H*.36:30*k);x.save();x.shadowBlur=0;x.transform(1,-.045,.03,1,X,Y+6*k);x.fillStyle='rgba(4,58,28,.55)';x.strokeStyle='#39ff88';x.lineWidth=2;x.fillRect(0,0,s,s);x.strokeRect(0,0,s,s);x.beginPath();x.rect(0,0,s,s);x.clip();const C=s/2,CY=s*.62,R=5200,sc=s*.6/R;x.lineWidth=1;x.globalAlpha=.55;for(const r of[.25,.5,.75])x.beginPath(),x.arc(C,CY,s*r*.8,0,TAU),x.stroke();x.beginPath();x.moveTo(C,CY);x.lineTo(0,CY-s*.75);x.moveTo(C,CY);x.lineTo(s,CY-s*.75);x.stroke();x.globalAlpha=1;
    const ch=Math.cos(pl.h),sh=Math.sin(pl.h),bl=q=>{const dx=q.x-pl.pos.x,dz=q.z-pl.pos.z;return[C+(dx*ch-dz*sh)*sc,CY+(dx*sh+dz*ch)*sc]};
    for(const B of G.bases)for(const b of B.list)if(!b.dead){const[a,e]=bl(b.pos);x.fillStyle=B.side?'#ff9d6e':'#6fc6ff';const z=b.t==='hq'?3.4:1.8;x.fillRect(a-z,e-z,z*2,z*2)}
    for(const q of G.planes){if(q.player||q.dying!==undefined)continue;const[a,e]=bl(q.pos);x.fillStyle=q.side?(q===tgt?'#fff':RD):BL;const r=pl.h-q.h;x.save();x.translate(a,e);x.rotate(r);x.beginPath();x.moveTo(0,-5);x.lineTo(3.6,4);x.lineTo(-3.6,4);x.fill();x.restore()}
    x.fillStyle='#fff';for(const m of G.missiles)if(m.target===pl){const[a,e]=bl(m.pos);x.fillRect(a-1.5,e-1.5,3,3)}x.fillStyle=GR;x.beginPath();x.moveTo(C,CY-7);x.lineTo(C+5,CY+5);x.lineTo(C-5,CY+5);x.fill();F(13,1);for(const[n,a]of[['N',0],['E',90],['S',180],['W',270]]){const t=a*Math.PI/180+pl.h;T(n,clamp(C+Math.sin(t)*s*.52,9,s-9),clamp(CY-Math.cos(t)*s*.52,9,s-9))}x.restore()}
  // 무장
  {const t=document.body.classList.contains('touch'),X=W-26*k,Y=t?96*k:H-150*k,row=(i,a,b,c=GR)=>{F(15);T(a,X-96*k,Y+i*25*k,c,'left');F(19,1);T(b,X,Y+i*25*k,c,'right')};row(0,'미사일',pl.msl,pl.msl?GR:RD);row(1,'폭탄',pl.bomb,pl.bomb?GR:RD);row(2,'플레어',pl.flare,pl.flare?GR:RD);const hp=Math.ceil(pl.hp/pl.max*100);row(3,'기체',hp+'%',hp>50?GR:hp>25?YL:RD);x.fillStyle='rgba(0,0,0,.4)';x.fillRect(X-96*k,Y+90*k,96*k,6*k);x.fillStyle=hp>50?GR:hp>25?YL:RD;x.fillRect(X-96*k,Y+90*k,96*k*hp/100,6*k)}
  const thr=G.missiles.some(m=>m.target===pl&&m.side),bl=(G.t*5%1)<.6;if(thr&&bl){F(25,1);T('미사일 경보',W/2,H*.345,RD)}else if(G.pull&&bl){F(25,1);T('상승',W/2,H*.345,RD)}else if(G.oob){F(20,1);T('전장을 벗어났습니다. 자동으로 돌아갑니다',W/2,H*.345,YL)}
  if(G.near&&pl.st!=='off'){F(14);T(document.body.classList.contains('touch')?'기지 버튼: 착륙':'B: 기지에 착륙',W/2,H*.285,BL)}
  if(G.hm>0){G.hm-=dt;x.strokeStyle='#fff';x.beginPath();for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){x.moveTo(cx+a*7*k,cy+b*7*k);x.lineTo(cx+a*15*k,cy+b*15*k)}x.stroke()}
  snd.tone(thr?3:G.lock>=1?2:G.lock>.05?1:0)}
function drawMsgs(x,W,H,k,F,T,dt){F(17,1);G.msgs=G.msgs.filter(m=>(m.d-=dt)>0);G.msgs.forEach((m,i)=>{x.globalAlpha=sat(m.d*2);T(m.t,W/2,108*k+i*25*k,m.c)});x.globalAlpha=1}
function drawWarBars(x,W,k,F,T){for(const B of G.bases){const h=B.hq;if(!h)continue;const w=Math.min(230*k,W*.24),sg=B.side?1:-1,X=B.side?W-w-26*k:26*k,Y=34*k,v=sat(h.hp/h.max);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(X,Y,w,8*k);x.fillStyle=B.side?RD:BL;x.fillRect(B.side?X+w*(1-v):X,Y,w*v,8*k);F(14,1);T(B.side?'적 사령부':'아군 사령부',B.side?X+w:X,Y-13*k,B.side?'#ff9d8f':BL,B.side?'right':'left');F(12);T(`건물 ${B.list.filter(b=>!b.dead).length}`,B.side?X+w:X,Y+20*k,'#cfe',B.side?'right':'left')}
  const t=G.wt|0;F(16,1);T(`${t/60|0}:${String(t%60).padStart(2,'0')}`,W/2-46*k,24*k,'#dff');T(`$ ${SV.gold}`,W/2+46*k,24*k,YL)}
