// ===== 시뮬레이션: 기지, 비행, 무기, AI. side 0 = 나, 1 = 적 =====
const G={mode:'menu',t:0,shake:0,planes:[],missiles:[],bullets:[],bombs:[],flares:[],bases:[],player:null,war:false,paused:false,msgs:[],hit:0,slow:1,stats:{}};
const CELL=56,LMUL=l=>1+.45*(l-1);
const DEFAULT_BASE=[['hq',3,3,1],['refinery',-2,3,1],['hangar',3,0,1],['aaa',-2,-3,1],['depot',-2,0,1]];
const SAVE_KEY='skybase1';
const S0=()=>({gold:1200,xp:0,lvl:1,stage:1,b:DEFAULT_BASE.map(a=>[...a]),jet:'f22',own:['f22'],up:{eng:0,arm:0,gun:0,msl:0},set:{q:-1,sens:1,inv:0,lean:1,vol:.6},seen:0});
let SV=S0();try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));if(s&&s.b)SV={...SV,...s,up:{...SV.up,...s.up},set:{...SV.set,...s.set}}}catch(e){}
const save=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(SV))}catch(e){}};
const msg=(t,c='#8dffcf',d=3.2)=>{if(G.msgs.length&&G.msgs.at(-1).t===t)G.msgs.pop();G.msgs.push({t,c,d});if(G.msgs.length>4)G.msgs.shift()};

class Base{constructor(side){this.side=side;this.c=BASEPOS[side];this.dir=this.c.dir;this.list=[];this.g=new THREE.Group;G.scene.add(this.g);[this.cv]=canvas(2048,2048);this.tex=new THREE.CanvasTexture(this.cv);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=8;this.tex.premultiplyAlpha=true;U['uDec'+side].value=this.tex;
    this.rt=new THREE.WebGLRenderTarget(2048,2048,{depthTexture:new THREE.DepthTexture(2048,2048,THREE.FloatType)});this.rt.depthTexture.minFilter=this.rt.depthTexture.magFilter=THREE.NearestFilter;U['uBS'+side].value=this.rt.depthTexture;
    this.sc=new THREE.OrthographicCamera(-450,450,450,-450,300,1700);this.sc.layers.set(3)}
  wx(lx,lz,o=new V3){return o.set(this.c.x+lx*this.dir,PADH,this.c.z+lz*this.dir)}
  clear(){for(const b of this.list)this.g.remove(b.o);this.list=[];this.dirty=true}
  add(t,gx,gz,l=1){const D=BDEF[t],o=makeBuilding(t);const b={isB:true,t,D,gx,gz,l,base:this,side:this.side,o,pos:this.wx(gx*CELL,gz*CELL),dead:false,cd:rnd(1,4),yaw:0,sm:0,r:D.r,h:D.h};o.position.copy(b.pos);o.rotation.y=this.dir>0?0:Math.PI;b.gp=b.pos.clone();b.pos.y+=D.h*.4;this.scale(b);b.hp=b.max;this.g.add(o);this.list.push(b);this.dirty=true;return b}
  scale(b){const k=.94+b.l*.06;b.o.scale.set(k,.9+b.l*.1,k);b.max=b.D.hp*LMUL(b.l)*(this.side?G.ehp||1:1)}
  at(gx,gz){return this.list.find(b=>b.gx===gx&&b.gz===gz)}
  alive(t){return this.list.filter(b=>b.t===t&&!b.dead)}
  lv(t){let s=0;for(const b of this.list)if(b.t===t&&!b.dead)s+=b.l;return s}
  get hq(){return this.list.find(b=>b.t==='hq')}
  kill(b){b.dead=true;b.hp=0;b.o.visible=false;if(!b.rub){b.rub=makeRubble(b);this.g.add(b.rub)}b.rub.visible=true;this.dirty=true}
  revive(b,k=1){b.dead=false;b.hp=b.max*k;b.o.visible=true;if(b.rub)b.rub.visible=false;this.dirty=true}
  remove(b){this.g.remove(b.o);if(b.rub)this.g.remove(b.rub);this.list=this.list.filter(x=>x!==b);this.dirty=true}
  refresh(){this.dirty=false;paintBase(this.cv,this);this.tex.needsUpdate=true;const c=this.sc;c.position.copy(U.uSunDir.value).multiplyScalar(1000).add(this.wx(0,0));c.lookAt(this.wx(0,0));c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();c.updateProjectionMatrix();U['uBSM'+this.side].value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    const R=G.renderer,s=G.scene,e=s.environment,f=s.fog,sh=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;s.overrideMaterial=G.depthMat;s.fog=null;R.setRenderTarget(this.rt);R.clear();R.render(s,c);R.setRenderTarget(null);s.overrideMaterial=null;s.fog=f;s.environment=e;R.shadowMap.autoUpdate=sh}}
function makeRubble(b){const k=new Kit,r=mulberry(b.gx*31+b.gz*7+99);for(let i=0;i<34;i++){const a=r()*TAU,d=Math.sqrt(r())*b.r*.85,s=1+r()*4.5;k.add(new THREE.BoxGeometry(s,s*(.3+r()*.5),s*(.5+r())),Math.cos(a)*d,s*.12+Math.max(0,3-d*.2)*r(),Math.sin(a)*d,pick([0x35322f,0x4a4642,0x5d5850,0x26221f]),r()*.8,r()*3,r()*.8)}for(let i=0;i<5;i++)k.add(new THREE.BoxGeometry(.4,6+r()*7,.4),(r()-.5)*b.r,3,(r()-.5)*b.r,0x2c2320,r()-.5,0,r()-.5);const m=new THREE.Mesh(k.mesh(),matB);m.position.copy(b.gp);m.layers.enable(3);return m}

// ---- 전투기 ----
function addPlane(skin,side,pos,h,o={}){const S=SKINS[skin],me=!!o.player;const pl={isP:true,skin,S,side,pos:pos.clone(),vel:new V3,q:new Q4,h,p:0,b:0,lean:0,rx:0,ru:0,speed:o.speed||150,thr:.7,ab:0,fuel:100,hp:S.hp,max:S.hp,spd:S.spd,agi:S.agi,dmg:1,player:me,ctl:{x:0,y:0,roll:0,boost:false},gcd:0,mcd:rnd(3,7),bcd:0,flare:me?4:rnd()<.5?1:0,tr:[[],[]],name:S.name,r:S.D===B2?20:9,role:o.role||'cap',st:'fly',tt:0,wp:null,dead:false,evade:0,passes:0};
  pl.o=makeJet(skin,me);G.scene.add(pl.o);G.planes.push(pl);return pl}
function removePlane(pl){G.scene.remove(pl.o);pl.gone=true;for(const f of pl.o.flames)f.material.dispose()}
const _e=new THREE.Euler,_f=new V3,_a=new V3,_b=new V3,_c=new V3,_q=new Q4;
function movePlane(pl,dt){const c=pl.ctl;
  if(pl.dying!==undefined){pl.dying-=dt;pl.p=Math.max(-1.2,pl.p-dt*.5);pl.b+=dt*pl.spin;pl.speed=Math.min(260,pl.speed+20*dt)}
  else{const bo=c.boost&&pl.fuel>0&&!pl.dry;pl.ab+=((bo?1:0)-pl.ab)*Math.min(1,dt*4);
    if(pl.player){if(bo){pl.fuel-=dt*13;if(pl.fuel<=0){pl.fuel=0;pl.dry=true}}else{pl.fuel=Math.min(100,pl.fuel+dt*9);if(pl.fuel>18)pl.dry=false}}
    if(pl.st==='off')pl.speed=Math.min(pl.speed+52*dt,235);const tg=pl.st==='off'?pl.speed:(bo?430:lerp(115,265,pl.thr))*pl.spd;pl.speed+=(tg-pl.speed)*Math.min(1,dt*(bo?.9:.65))-9.8*Math.sin(pl.p)*dt*.7;pl.speed=clamp(pl.speed,pl.st==='off'?0:70,480);
    const sf=1.12-.42*sstep(200,440,pl.speed),W=1.08*pl.agi*sf,k=Math.min(1,dt*5.5);pl.rx+=(clamp(c.x,-1,1)*W-pl.rx)*k;pl.ru+=(clamp(c.y,-1,1)*W-pl.ru)*k;
    const cb=Math.cos(pl.b),sb=Math.sin(pl.b),rt=pl.rx*cb-pl.ru*sb,up=pl.rx*sb+pl.ru*cb,cp=Math.cos(pl.p),cc=(cp<0?-1:1)*Math.max(.22,Math.abs(cp));
    pl.h-=rt*dt/cc;pl.p+=up*dt;pl.rr=(pl.rr||0)+((c.roll||0)*2.7-(pl.rr||0))*Math.min(1,dt*7);pl.b+=pl.rr*dt;
    const le=pl.player&&!SV.set.lean?0:-clamp(pl.rx/W,-1,1)*(S_B2(pl)?.6:1.2);pl.lean+=(le-pl.lean)*Math.min(1,dt*4.2)}
  fwdOf(pl.h,pl.p,_f);pl.vel.copy(_f).multiplyScalar(pl.speed);pl.pos.addScaledVector(pl.vel,dt);pl.q.setFromEuler(_e.set(pl.p,pl.h,pl.b,'YXZ'));pl.o.position.copy(pl.pos);pl.o.quaternion.copy(pl.q);pl.o.g.rotation.z=pl.lean;
  pl.o.g.rotation.x=pl.ru*.06;if(pl.o.visible)pl.o.setPower(pl.thr,pl.ab,clamp(-pl.ru,-1,1),pl.lean*.4)}
const S_B2=pl=>pl.S.D===B2;
function trailPlane(pl,dt){const g=Math.hypot(pl.rx,pl.ru)/pl.agi,a=pl.dying!==undefined?0:sat((g-.55)*2.2)*.5+pl.ab*.10;for(let s=0;s<2;s++){const T=pl.tr[s];for(const q of T)q.t+=dt;while(T.length&&T[0].t>1.1)T.shift();const l=T.at(-1);_a.copy(pl.o.tip);if(s)_a.x*=-1;_a.applyEuler(_e.set(0,0,pl.lean)).applyQuaternion(pl.q).add(pl.pos);if(!l||l.distanceToSquared(_a)>90){const n=_a.clone();n.t=0;n.a=a;T.push(n)}}}
function flashFuse(pl){for(let i=0;i<3;i++)puff({x:pl.pos.x+rnd(-2,2),y:pl.pos.y+rnd(-1,1),z:pl.pos.z+rnd(-2,2),s:1.6,ds:7,life:.45,a:.8,heat:1,c:[.15,.14,.13]})}
function hurtPlane(pl,d,by){if(pl.dead||pl.dying!==undefined||pl.god>0)return;if(pl.player)d*=.8;pl.hp-=d;if(pl.player){G.hit=1;G.shake=Math.max(G.shake,.5);snd.hit()}if(by&&by.player)G.hm=.25;if(pl.hp>0)return;pl.hp=0;
  if(by&&by.side!==undefined&&by.side!==pl.side){const r=pl.skin==='bomber'?200:pl.skin==='ace'?500:90;if(pl.side===1){if(by.player){G.stats.air=(G.stats.air||0)+1;earn(r,r*.4|0,`${pl.name} 격추 +${r}`)}else earn(r*.3|0,0)}}
  if(pl.player){explode(pl.pos,1.6);pl.dead=true;pl.o.visible=false;G.dead=2.6;msg('격추당했습니다. 새 기체를 준비합니다','#ff7a66',4);return}
  explode(pl.pos,.8);pl.dying=rnd(1.2,3);pl.spin=rnd(-4,4)}
function earn(g,x,t){SV.gold+=g;G.stats.gold=(G.stats.gold||0)+g;SV.xp+=x;while(SV.xp>=SV.lvl*400){SV.xp-=SV.lvl*400;SV.lvl++;msg(`레벨 ${SV.lvl} 달성`,'#ffd866',4);snd.ok()}if(t)msg(t,'#ffd866')}
function hurtB(b,d,by){if(b.dead||!G.war)return;b.hp-=d*(b.side===0&&b.t==='hq'?.6:1);b.sm=Math.max(b.sm,.1);if(by&&by.player)G.hm=.25;if(b.side===0&&b.hp>0&&(b.wt||0)<G.t){b.wt=G.t+14;msg(`${b.D.n} 공격받는 중`,'#ff9c6b')}if(b.hp>0)return;
  b.base.kill(b);explode(b.gp.clone().setY(b.gp.y+6),2.1,true);for(let i=0;i<3;i++)G.later.push({t:rnd(.15,.9),f:()=>explode(b.gp.clone().add(new V3(rnd(-14,14),rnd(3,12),rnd(-14,14))),rnd(.8,1.4),true)});
  if(b.side===1){const r=b.t==='hq'?0:b.D.cost*.4|0;G.stats.gnd=(G.stats.gnd||0)+1;if(r)earn(by&&by.player?r:r*.5|0,by&&by.player?r*.3|0:0,`적 ${b.D.n} 파괴 +${by&&by.player?r:r*.5|0}`)}else msg(`아군 ${b.D.n} 파괴됨`,'#ff7a66',4);
  if(b.t==='hq')endWar(b.side===1)}

// ---- 무기 ----
function fireBullet(p,dir,side,dmg,owner,v=1150,life=1.35){G.bullets.push({p:p.clone(),v:dir.clone().multiplyScalar(v),side,dmg,owner,life})}
function fireMissile(from,dir,side,target,o){G.missiles.push({pos:from.clone(),dir:dir.clone().normalize(),speed:o.v0||260,vmax:o.v||560,turn:o.turn||1.5,side,target,dmg:o.dmg||70,gdmg:o.gdmg||160,life:o.life||8,owner:o.owner,tr:[],o:missileMesh(),arm:.25,rad:o.rad||14})}
let msGeo,msMat;function missileMesh(){if(!msGeo){const k=new Kit;k.pipe(0,0,0,3.2,.11,0xd8dadb,'z').pipe(0,0,-1.75,.4,.07,0x333a40,'z');for(const a of[0,1]){k.add(new THREE.BoxGeometry(a?.02:.8,a?.8:.02,.5),0,0,1.2,0x9aa0a4);k.add(new THREE.BoxGeometry(a?.02:.5,a?.5:.02,.4),0,0,-.5,0x9aa0a4)}msGeo=k.mesh();msMat=stdMat({vertexColors:true,roughness:.5})}const o=new THREE.Mesh(msGeo,msMat);o.scale.setScalar(1.35);G.scene.add(o);return o}
function dropBomb(pl,off=0){const r=_a.set(off,-1.4,0).applyQuaternion(pl.q).add(pl.pos);const o=missileMesh();o.scale.set(2.6,2.6,1.1);G.bombs.push({p:r.clone(),v:pl.vel.clone(),side:pl.side,owner:pl,o,dmg:(pl.player?430:270*pl.dmg)*(pl.player?1+SV.up.msl*.12:1)})}
function bombImpact(pl,o=new V3){_b.copy(pl.pos);_c.copy(pl.vel);for(let i=0;i<220;i++){_c.y-=19*.05;_b.addScaledVector(_c,.05);if(_b.y<=surfH(_b.x,_b.z))return o.copy(_b)}return null}
function dropFlares(pl){for(let i=0;i<10;i++){const a=rnd(TAU);G.flares.push({p:pl.pos.clone(),v:pl.vel.clone().multiplyScalar(.6).add(new V3(Math.cos(a)*40,rnd(-25,15),Math.sin(a)*40)),t:2.4})}for(const m of G.missiles)if(m.target===pl&&m.pos.distanceTo(pl.pos)<1700&&rnd()<(pl.player?.95:.7))m.target=null;if(pl.player)snd.noise(.5,4000,900,.2,'highpass')}
const aimDir=(from,to,vel,sp,o)=>{const t=from.distanceTo(to)/sp;return o.copy(to).addScaledVector(vel,t).sub(from).normalize()};
const ZERO=new V3;
function stepWeapons(dt){
  for(let i=G.bullets.length-1;i>=0;i--){const b=G.bullets[i];b.life-=dt;const p=b.p,v=b.v;let kill=b.life<=0;
    if(!kill)for(const pl of G.planes){if(pl.side===b.side||pl.dead||pl.dying!==undefined)continue;_a.copy(pl.pos).sub(p);const t=clamp(_a.dot(v)/v.lengthSq(),0,dt);_b.copy(v).multiplyScalar(t).sub(_a);if(_b.lengthSq()<pl.r*pl.r*(b.owner&&b.owner.player?1.5:.7)){hurtPlane(pl,b.dmg,b.owner);flashFuse(pl);kill=true;break}}
    if(!kill){_a.copy(p);p.addScaledVector(v,dt);if(p.y<90||groundH(p.x,p.z)>p.y-30){const B=G.bases[b.side?0:1];if(Math.abs(p.x-B.c.x)<470&&Math.abs(p.z-B.c.z)<470)for(const q of B.list){if(q.dead)continue;const n=3;for(let s=1;s<=n&&!kill;s++){_b.copy(_a).lerp(p,s/n);if(Math.hypot(_b.x-q.gp.x,_b.z-q.gp.z)<q.r*.85&&_b.y<q.gp.y+q.h&&_b.y>q.gp.y-2){hurtB(q,b.dmg,b.owner);puff({x:_b.x,y:_b.y,z:_b.z,s:1.5,ds:8,life:.5,a:.7,heat:1,c:[.3,.27,.22]});kill=true}}if(kill)break}
      if(!kill){const h=groundH(p.x,p.z);if(p.y<Math.max(0,h)){if(rnd()<.6)(h<0?puff({x:p.x,y:1,z:p.z,vy:16,s:1.2,ds:4,life:.6,a:.6,c:[.8,.86,.9],buo:-20}):puff({x:p.x,y:h+1,z:p.z,vy:6,s:1.4,ds:7,life:.8,a:.6,c:[.42,.36,.28]}));kill=true}}}}
    if(kill){G.bullets[i]=G.bullets.at(-1);G.bullets.pop()}}
  for(let i=G.missiles.length-1;i>=0;i--){const m=G.missiles[i];m.life-=dt;m.arm-=dt;m.speed=Math.min(m.vmax,m.speed+420*dt);const T=m.target;let boom=false;
    if(T){if(T.dead||T.gone||T.dying!==undefined)m.target=null;else{const tp=_a.copy(T.pos);if(T.isP){const d=m.pos.distanceTo(T.pos);tp.addScaledVector(T.vel,d/m.speed*.85)}tp.sub(m.pos).normalize();const an=m.dir.angleTo(tp);if(an>1.9&&m.arm<-1)m.target=null;else m.dir.lerp(tp,Math.min(1,m.turn*dt/Math.max(an,.0001))).normalize()}}
    _b.copy(m.pos);m.pos.addScaledVector(m.dir,m.speed*dt);m.o.position.copy(m.pos);m.o.quaternion.setFromUnitVectors(_c.set(0,0,-1),m.dir);const l=m.tr.at(-1);if(!l||l.distanceToSquared(m.pos)>150){const n=m.pos.clone();n.t=0;m.tr.push(n)}
    if(m.arm<0)for(const pl of G.planes){if(pl.side===m.side||pl.dead||pl.dying!==undefined)continue;_a.copy(pl.pos).sub(_b);const L=m.speed*dt,t=clamp(_a.dot(m.dir),0,L);if(_a.addScaledVector(m.dir,-t).length()<m.rad+pl.r*.4){hurtPlane(pl,m.dmg,m.owner);boom=true;break}}
    if(!boom&&m.pos.y<120){const B=G.bases[m.side?0:1];for(const q of B.list)if(!q.dead&&Math.hypot(m.pos.x-q.gp.x,m.pos.z-q.gp.z)<q.r&&m.pos.y<q.gp.y+q.h){hurtB(q,m.gdmg,m.owner);boom=true;break}}
    const h=groundH(m.pos.x,m.pos.z),gr=m.pos.y<Math.max(0,h);if(gr&&h<0){splash(m.pos,1.2);boom=true}
    if(boom||gr||m.life<=0){if(m.life>0||boom)explode(m.pos,.75,gr&&h>0);G.scene.remove(m.o);G.dtr.push(m.tr);G.missiles.splice(i,1)}}
  for(let i=G.bombs.length-1;i>=0;i--){const b=G.bombs[i];b.v.y-=19*dt;b.p.addScaledVector(b.v,dt);b.o.position.copy(b.p);b.o.quaternion.setFromUnitVectors(_c.set(0,0,-1),_a.copy(b.v).normalize());let hit=b.p.y<surfH(b.p.x,b.p.z);const B=G.bases[b.side?0:1];if(!hit&&b.p.y<80)for(const q of B.list)if(!q.dead&&Math.hypot(b.p.x-q.gp.x,b.p.z-q.gp.z)<q.r*.8&&b.p.y<q.gp.y+q.h)hit=true;
    if(hit){if(groundH(b.p.x,b.p.z)<0)splash(b.p,2.4);else explode(b.p,1.9,true);for(const q of B.list){const d=Math.hypot(b.p.x-q.gp.x,b.p.z-q.gp.z);if(d<85)hurtB(q,b.dmg*(1-sstep(24,85,d)*.85),b.owner)}G.scene.remove(b.o);G.bombs.splice(i,1)}}
  for(let i=G.flares.length-1;i>=0;i--){const f=G.flares[i];f.t-=dt;f.v.y-=20*dt;f.v.multiplyScalar(Math.exp(-.9*dt));f.p.addScaledVector(f.v,dt);puff({x:f.p.x,y:f.p.y,z:f.p.z,s:.8,ds:2.4,life:.9,a:.4,heat:.8,c:[.7,.7,.7]});puff({x:f.p.x,y:f.p.y,z:f.p.z,s:1.5,life:.06,a:1,add:4,c:[2.4,1.6,.8]});if(f.t<0)G.flares.splice(i,1)}
  for(const m of G.missiles)for(const q of m.tr)q.t+=dt;for(const m of G.missiles)while(m.tr.length&&m.tr[0].t>3.6)m.tr.shift();for(let i=G.dtr.length-1;i>=0;i--){const T=G.dtr[i];for(const q of T)q.t+=dt;while(T.length&&T[0].t>3.6)T.shift();if(!T.length)G.dtr.splice(i,1)}}

// ---- AI 조종 ----
function steer(pl,tx,ty,tz,gain=2.4){const dx=tx-pl.pos.x,dy=ty-pl.pos.y,dz=tz-pl.pos.z,d=Math.hypot(dx,dy,dz)||1,th=Math.atan2(-dx,-dz),tp=Math.asin(clamp(dy/d,-1,1)),dh=wrapA(th-pl.h);pl.ctl.x=clamp(-dh*gain,-1,1);pl.ctl.y=clamp((clamp(tp,-.9,.9)-pl.p)*gain,-1,1);fwdOf(pl.h,pl.p,_f);return Math.acos(clamp((_f.x*dx+_f.y*dy+_f.z*dz)/d,-1,1))}
function avoid(pl){fwdOf(pl.h,pl.p,_f);let need=0;for(const t of[.8,1.8,3.2,4.8]){const s=pl.speed*t,x=pl.pos.x+_f.x*s,z=pl.pos.z+_f.z*s,y=pl.pos.y+_f.y*s,g=surfH(x,z)+(S_B2(pl)?140:60);if(y<g)need=Math.max(need,sat((g-y)/(120+t*40)+.35))}
  if(need>0)pl.ctl.y=Math.max(pl.ctl.y,clamp((lerp(.1,.95,need)-pl.p)*3,-1,1));if(pl.pos.y>2900)pl.ctl.y=Math.min(pl.ctl.y,clamp((-.2-pl.p)*2,-1,1))}
function aiPlane(pl,dt){const E=G.planes.filter(q=>q.side!==pl.side&&!q.dead&&q.dying===undefined),foe=G.bases[pl.side?0:1],own=G.bases[pl.side];pl.tt-=dt;pl.gcd-=dt;pl.mcd-=dt;pl.ctl.boost=false;pl.thr=.8;
  if(pl.st==='off'){pl.offT-=dt;pl.ctl.x=0;pl.ctl.y=pl.speed>105?clamp((.22-pl.p)*2,-1,1):-pl.p;pl.ctl.boost=true;const g=PADH+2.2;if(pl.pos.y<g){pl.pos.y=g;pl.p=Math.max(0,pl.p)}if(pl.offT<0)pl.st='fly';return}
  if(pl.role==='bomb'){if(!pl.tg||pl.tg.dead){if(pl.tg)pl.passes++;const l=foe.list.filter(b=>!b.dead);pl.tg=l.length?(rnd()<.2?foe.hq:pick(l)):null}if(!pl.tg)return;const t=pl.tg.gp,alt=760,dx=t.x-pl.pos.x,dz=t.z-pl.pos.z,d=Math.hypot(dx,dz);
    if(pl.away>0){pl.away-=dt;pl.ctl.x=.0;pl.ctl.y=clamp((.03-pl.p)*2,-1,1)}else{steer(pl,t.x,Math.max(alt,pl.pos.y-(pl.pos.y-alt)*.2),t.z,2);if(d>1200)pl.ctl.y=clamp(clamp((alt-pl.pos.y)/500,-.3,.3)-pl.p,-.5,.5)*2;else pl.ctl.y=clamp(-pl.p*2,-1,1);
      const fall=Math.sqrt(2*Math.max(1,pl.pos.y-PADH)/19)*pl.speed;if(d<fall+60&&d>fall-240){pl.bcd-=dt;if(pl.bcd<0){pl.bcd=.28;dropBomb(pl,rnd(-4,4));if(++pl.drops>=6){pl.drops=0;pl.away=rnd(9,13);pl.passes++;pl.tg=null}}}else if(d<fall-240&&Math.abs(pl.ctl.x)>.9)pl.away=6}pl.drops=pl.drops||0;avoid(pl);return}
  // 회피
  const inc=G.missiles.find(m=>m.target===pl&&m.pos.distanceTo(pl.pos)<900);if(inc){if(pl.flare>0&&rnd()<dt*1.1){pl.flare--;dropFlares(pl)}if(pl.evade<=0){pl.evade=1.6;pl.ed=rnd()<.5?1:-1}}
  if(pl.evade>0){pl.evade-=dt;pl.ctl.x=pl.ed;pl.ctl.y=.4;pl.ctl.boost=true;avoid(pl);return}
  if(pl.wp){const a=steer(pl,pl.wp.x,pl.wp.y,pl.wp.z);if(pl.tt<0||a<.1&&pl.pos.distanceTo(pl.wp)<500)pl.wp=null;avoid(pl);return}
  // 표적
  if(!pl.tg||pl.tg.dead||pl.tg.gone||pl.tg.dying!==undefined||pl.tt<0){pl.tt=rnd(5,10);pl.tg=null;let bd=1e9;
    if(pl.role==='strike'){const l=foe.list.filter(b=>!b.dead);if(l.length)pl.tg=rnd()<.5?l.reduce((a,b)=>a.pos.distanceTo(pl.pos)<b.pos.distanceTo(pl.pos)?a:b):pick(l)}
    else{for(const q of E){let d=q.pos.distanceTo(pl.pos);if(q.player&&G.chasers>=G.maxChase&&pl.lastT!==q)d+=6000;if(q.role==='bomb')d*=.55;if(d<bd){bd=d;pl.tg=q}}if(bd>(pl.side?6500:7000)&&!(pl.tg&&pl.tg.role==='bomb'))pl.tg=null}pl.lastT=pl.tg}
  const T=pl.tg;if(!T){const a=G.t*.13+pl.ph,c=own.c,w=pl.side===0&&G.player&&!G.player.dead?G.player.pos:null;w&&rnd()<.995?steer(pl,w.x+Math.cos(pl.ph*9)*140,w.y+30,w.z+Math.sin(pl.ph*9)*140):steer(pl,c.x+Math.cos(a)*1400,700+pl.ph*80,c.z-own.dir*1500+Math.sin(a)*1400);if(w&&w.distanceTo(pl.pos)>900)pl.ctl.boost=true;avoid(pl);return}
  const d=T.pos.distanceTo(pl.pos);
  if(T.isB){const a=steer(pl,T.pos.x,T.pos.y+(d>1500?d*.22:0),T.pos.z);if(a<.15&&d<1900&&pl.mcd<0){pl.mcd=rnd(7,12);shootM(pl,T)}if(a<.06&&d<1000&&pl.gcd<0){pl.gcd=.09;aiGun(pl,T)}if(d<420){const s=rnd(-1,1);pl.wp=new V3(pl.pos.x+pl.vel.x*5+s*900,600,pl.pos.z+pl.vel.z*5);pl.tt=7}}
  else{aimDir(pl.pos,T.pos,T.vel,1150,_c);const L=Math.min(d,900);const a=steer(pl,pl.pos.x+_c.x*L,pl.pos.y+_c.y*L,pl.pos.z+_c.z*L,2.8);if(d>1500)pl.ctl.boost=true;else if(d<500)pl.thr=.45;
    if(a<.05&&d<850&&pl.gcd<0){pl.gcd=.1;aiGun(pl,T)}if(a<.3&&d<2200&&d>350&&pl.mcd<0&&(!T.player||G.pmcd<=0)){pl.mcd=rnd(9,15);if(T.player)G.pmcd=G.maxPm;shootM(pl,T)}
    if(d<200||(a>1.6&&rnd()<dt*.25)){const s=rnd()<.5?1:-1;pl.wp=new V3(pl.pos.x+pl.vel.x*3+s*700,pl.pos.y+rnd(-100,350),pl.pos.z+pl.vel.z*3+rnd(-500,500));pl.tt=rnd(2,4)}}
  avoid(pl)}
function aiGun(pl,T){aimDir(pl.pos,T.pos,T.vel||ZERO,1150,_c);const s=.016;_c.x+=rnd(-s,s);_c.y+=rnd(-s,s);_c.z+=rnd(-s,s);fireBullet(_a.copy(pl.pos).addScaledVector(_c,12),_c.normalize(),pl.side,3.2*pl.dmg,pl)}
function shootM(pl,T){_a.set(rnd()<.5?1.6:-1.6,-1.2,-1).applyQuaternion(pl.q).add(pl.pos);fireMissile(_a,fwdOf(pl.h,pl.p,_f),pl.side,T,{owner:pl,v0:pl.speed+30,dmg:pl.side?26*pl.dmg:60,gdmg:pl.side?115*pl.dmg:120,turn:pl.side?.95+G.diff*.03:1.4,life:7})}

// ---- 기지 자동 동작 ----
function stepBases(dt){for(const B of G.bases){const radar=B.lv('radar'),E=G.planes.filter(q=>q.side!==B.side&&!q.dead&&q.dying===undefined&&!(q.god>0));const rep=B.lv('repair');
    for(const b of B.list){if(b.o.head&&!b.dead&&b.t==='radar')b.o.head.rotation.y+=dt*.9;
      if(b.dead){if(rnd()<dt*5)smokeAt(b,1.2,9);continue}const hr=b.hp/b.max;if(hr<.6&&rnd()<dt*(hr<.3?9:4))smokeAt(b,hr<.3?1:.6,b.h*.8,hr<.35);
      if(!G.war)continue;if(rep&&b.hp<b.max)b.hp=Math.min(b.max,b.hp+dt*rep*(b.t==='hq'?2.5:5));
      if(b.t!=='aaa'&&b.t!=='sam')continue;b.cd-=dt;const R=b.t==='aaa'?1350+b.l*120:2500+b.l*250+radar*350;let T=null,bd=R;for(const q of E){const d=q.pos.distanceTo(b.pos)*(q.role==='bomb'?.7:1);if(d<bd&&q.pos.y>surfH(q.pos.x,q.pos.z)+8){bd=d;T=q}}
      if(!T){b.o.head.rotation.y+=Math.sin(G.t*.3+b.gx)*dt*.2;continue}
      aimDir(b.pos,T.pos,T.vel,b.t==='aaa'?950:1400,_c);const ya=Math.atan2(-_c.x,-_c.z)-b.o.rotation.y,dy=wrapA(ya-b.o.head.rotation.y);b.o.head.rotation.y+=clamp(dy,-2.6*dt,2.6*dt);if(Math.abs(dy)>.2||b.cd>0)continue;
      if(b.t==='aaa'){b.bur=(b.bur||0)+1;b.cd=b.bur%16===0?rnd(1.1,2):.085;const s=B.side?.03-G.diff*.0012:.02;_c.x+=rnd(-s,s);_c.y+=rnd(-s,s);_c.z+=rnd(-s,s);_a.copy(b.gp);_a.y+=6;fireBullet(_a.addScaledVector(_c,9),_c.normalize(),B.side,(B.side?2.6*G.edmg:3.4)*LMUL(b.l),b,950,1.75);puff({x:_a.x,y:_a.y,z:_a.z,s:1.8,life:.05,a:1,add:3,c:[2.2,1.4,.6]})}
      else{if(T.player&&G.pmcd>0)continue;if(T.player)G.pmcd=G.maxPm;b.cd=11-b.l*1.6;_a.copy(b.gp);_a.y+=9;_c.y+=.35;fireMissile(_a,_c.normalize(),B.side,T,{owner:b,v0:120,v:540,dmg:(B.side?28*G.edmg:55)*LMUL(b.l),turn:B.side?1.0+G.diff*.03:1.5,life:9});for(let i=0;i<8;i++)puff({x:_a.x+rnd(-2,2),y:_a.y-4,z:_a.z+rnd(-2,2),vx:rnd(-9,9),vz:rnd(-9,9),s:2,ds:8,life:2,a:.6,c:[.7,.69,.66]})}}
    if(B.dirty)B.refresh()}}
function smokeAt(b,s,h,fire){puff({x:b.gp.x+rnd(-.4,.4)*b.r,y:b.gp.y+h*.6,z:b.gp.z+rnd(-.4,.4)*b.r,vx:5,vy:rnd(7,13),vz:2,s:4*s,ds:8*s,life:rnd(3,6),a:.6,heat:fire||b.dead&&rnd()<.5?1.1:0,c:[.07,.065,.06],drag:.15})}
function launch(B,skin,role){const off=G.planes.filter(p=>p.st==='off'&&p.side===B.side).length;const pl=addPlane(skin,B.side,B.wx(rnd(-5,5),430-off*45),B.dir>0?0:Math.PI,{role,speed:50});pl.pos.y=PADH+2.2;pl.st='off';pl.offT=5;pl.ph=rnd(TAU);if(B.side){pl.max=pl.hp=pl.hp*G.ehp;pl.dmg=G.edmg;pl.agi*=.9+G.diff*.02}return pl}
function stepWar(dt){G.wt+=dt;G.pmcd-=dt;const[A,E]=G.bases,n=SV.stage;G.chasers=G.planes.filter(p=>p.side===1&&p.lastT&&p.lastT.player).length;
  const inc=2+A.lv('refinery')*2;G.incF=(G.incF||0)+inc*dt;if(G.incF>=1){const k=G.incF|0;G.incF-=k;SV.gold+=k;G.stats.gold=(G.stats.gold||0)+k}
  G.spE-=dt;const eh=E.alive('hangar').length,ef=G.planes.filter(p=>p.side===1&&p.role!=='bomb').length;if(G.spE<0&&eh&&ef<G.maxE){G.spE=(17-G.diff*.5)/Math.sqrt(eh);const ace=n%4===0&&!G.ace&&G.wt>50;if(ace){G.ace=true;msg('적 에이스 출현','#ffb02e',4)}launch(E,ace?'ace':'enemy',ace?'cap':rnd()<.35?'strike':'cap')}
  G.spB-=dt;if(G.spB<0&&eh){G.spB=Math.max(50,95-n*4);const k=1+Math.min(3,n/3|0);for(let i=0;i<k;i++)launch(E,'bomber','bomb');msg('적 폭격기가 아군 기지로 출격했습니다','#ff9c6b',4);snd.beep(520,.25,.08,'square')}
  G.spA-=dt;const want=Math.min(5,A.lv('hangar'));if(G.spA<0&&G.planes.filter(p=>p.side===0&&!p.player).length<want){G.spA=G.wt<12?2.2:17;launch(A,'ally',rnd()<.4?'strike':'cap')}
  G.spR-=dt;if(G.spR<0){G.spR=n<3?1e9:75;const d=E.list.filter(b=>b.dead&&b.t!=='hq');if(d.length){const b=pick(d);E.revive(b,.5);msg(`적이 ${b.D.n}를 다시 지었습니다`,'#ff9c6b')}}}

// 적 기지 배치 (스테이지마다 커짐)
function enemyLayout(n){const r=mulberry(n*97+5),o=[['hq',3,3,1+Math.min(2,n/4|0)],['hangar',-2,1,1],['refinery',-3,4,1],['aaa',2,-2,1]];const used=new Set(o.map(a=>a[1]+','+a[2]));
  const q=['aaa','depot','radar','sam','refinery','hangar','aaa','sam','depot','aaa','repair','sam','aaa','hangar','refinery','sam','aaa','radar','sam','aaa'];const cnt=Math.min(q.length,1+Math.round(n*1.7));
  for(let i=0;i<cnt;i++){let gx,gz,t=0;do{gx=(r()*10|0)-5;gz=(r()*10|0)-5;if(gx>=0)gx+=2;if(gx>5)gx=5}while((used.has(gx+','+gz)||Math.hypot(gx,gz)>6.2||Math.abs(gx)<(gx>0?2:1))&&t++<300);used.add(gx+','+gz);o.push([q[i],gx,gz,1+Math.min(2,(n+r()*3)/5|0)])}return o}
const okCell=(gx,gz)=>(gx<=-1||gx>=2)&&Math.hypot(gx,gz)<=6.4;
const maxSlots=()=>[10,16,24][(G.bases[0].hq?.l||1)-1];
function loadBases(){const n=SV.stage;G.ehp=.8+n*.07;G.edmg=.7+n*.045;G.diff=Math.min(12,n);G.bases.forEach(B=>{B.clear();while(B.g.children.length)B.g.remove(B.g.children[0])});for(const[t,x,z,l]of SV.b)G.bases[0].add(t,x,z,l);for(const[t,x,z,l]of enemyLayout(n))G.bases[1].add(t,x,z,l)}
const saveBase=()=>{SV.b=G.bases[0].list.map(b=>[b.t,b.gx,b.gz,b.l]);save()};
function clearSky(){for(const p of G.planes)removePlane(p);for(const m of[...G.missiles,...G.bombs])G.scene.remove(m.o);G.planes=[];G.missiles=[];G.bombs=[];G.bullets=[];G.flares=[];G.dtr=[];G.later=[];G.player=null}
function startWar(){clearSky();G.war=true;G.wt=0;G.stats={};G.ace=false;G.pmcd=6;G.dead=0;G.over=null;G.msgs=[];const n=SV.stage;G.maxE=Math.min(8,2+Math.floor(n*.6));G.maxChase=1+Math.min(3,n/3|0);G.maxPm=Math.max(2.5,8-n*.5);G.spE=3;G.spB=50;G.spA=1.5;G.spR=60;sortie();msg(`작전 ${n} 개시. 적 사령부를 파괴하세요`,'#8dffcf',5)}
function jetStats(k){const S=SKINS[k],u=SV.up;return{hp:S.hp*(1+u.arm*.18),spd:S.spd*(1+u.eng*.035),agi:S.agi*(1+u.eng*.03),gun:8.5*(1+u.gun*.2),mdmg:68*(1+u.msl*.15),mg:170*(1+u.msl*.15)}}
function sortie(){const B=G.bases[0],k=SV.jet,s=jetStats(k);if(G.player)removePlane(G.player);G.planes=G.planes.filter(p=>!p.gone);const pl=addPlane(k,0,B.wx(0,440),0,{player:true,speed:0});pl.pos.y=PADH+2.1;pl.max=pl.hp=s.hp;pl.spd=s.spd;pl.agi=s.agi;pl.gun=s.gun;pl.mdmg=s.mdmg;pl.mg=s.mg;G.player=pl;pl.st='off';pl.offT=5;pl.god=7;rearm(pl,true);G.aim={x:0,y:0};G.camq=null;G.tgt=null;G.lock=0;G.dead=0;G.mode='war'}
function caps(){const d=G.bases[0].lv('depot'),b2=SV.jet==='b2';return{msl:(b2?8:14)+d*4,bomb:(b2?16:4)+d*2}}
function rearm(pl,full){const c=caps();pl.cm=c.msl;pl.cb=c.bomb;if(full){pl.msl=c.msl;pl.bomb=c.bomb;pl.flare=4;pl.fuel=100}}
function endWar(win){if(G.over)return;G.over={win,t:win?4.5:4};G.slow=.35;if(!win)msg('사령부가 파괴되었습니다','#ff7a66',5);else msg('적 사령부 파괴 확인','#ffd866',5)}

// ---- 플레이어 ----
const INP={x:0,y:0,stick:false,roll:0,gun:false,boost:false,thrU:0,thrD:0};
function playerStep(pl,dt){const c=pl.ctl,a=G.aim;pl.gcd-=dt;pl.mcd-=dt;pl.bcd-=dt;if(pl.god>0)pl.god-=dt;
  if(pl.st==='off'){pl.offT-=dt;a.x=a.y=0;c.x=0;c.boost=true;c.roll=0;pl.thr=1;c.y=pl.speed>112?clamp((.20-pl.p)*2.2,-1,1):0;if(pl.pos.y<PADH+2.1){pl.pos.y=PADH+2.1;pl.p=Math.max(0,pl.p)}if(pl.offT<0){pl.st='fly';pl.thr=.75;G.shown||(G.shown=1,msg('기지 위를 낮게 지나가면 무장이 보급됩니다','#8dffcf',5))}return}
  if(INP.stick){c.x=INP.x;c.y=INP.y;a.x=INP.x*.34;a.y=INP.y*.34}
  else{a.x=clamp(a.x,-.62,.62);a.y=clamp(a.y,-.5,.5);c.x=clamp(a.x*3.6,-1,1);c.y=clamp(a.y*3.6,-1,1)}
  c.boost=INP.boost;pl.thr=clamp(pl.thr+(INP.thrU-INP.thrD)*dt*.8,0,1);c.roll=INP.roll;
  // 손을 떼면 수평으로
  if(INP.roll)pl.idle=0;else pl.idle=(pl.idle||0)+dt;const calm=Math.hypot(c.x,c.y)<.35;
  if(pl.idle>.9&&calm&&Math.cos(pl.p)<-.2){pl.h+=Math.PI;pl.p=Math.PI-pl.p;pl.b+=Math.PI}pl.p=wrapA(pl.p);
  if((pl.idle>.9&&calm||INP.level)&&Math.cos(pl.p)>0){const e=wrapA(pl.b);pl.b=e;c.roll=clamp(-e*1.6,-.8,.8)}
  // 지면 충돌 방지 보조
  fwdOf(pl.h,pl.p,_f);let low=false;for(const t of[.5,1,1.5]){const s=pl.speed*t;if(pl.pos.y+_f.y*s<surfH(pl.pos.x+_f.x*s,pl.pos.z+_f.z*s)+7)low=true}G.pull=low;
  if(low){const up=Math.cos(pl.b)>0?1:-1;c.y=up;c.x*=.3;a.y=Math.max(a.y*up,.1)*up}
  if(pl.pos.y>3300)c.y=Math.min(c.y,clamp((-.15-pl.p)*2,-1,1));
  // 전장 경계
  if(Math.abs(pl.pos.x)>8200||Math.abs(pl.pos.z)>8600){G.oob=true;steer(pl,0,900,0)}else G.oob=false;
  // 보급
  const B=G.bases[0];const near=Math.hypot(pl.pos.x-B.c.x,pl.pos.z-B.c.z);G.near=near<1900;if(near<620&&pl.pos.y<650){const k=caps();pl.sup=(pl.sup||0)+dt;if(pl.sup>.22){pl.sup=0;let d=0;if(pl.msl<k.msl){pl.msl++;d=1}if(pl.bomb<k.bomb){pl.bomb++;d=1}if(pl.flare<4&&rnd()<.3)pl.flare++;if(pl.hp<pl.max){pl.hp=Math.min(pl.max,pl.hp+pl.max*.05);d=1}if(d){snd.beep(1200,.04,.03);msg('보급 중','#8dffcf',.8)}}}
  if(INP.gun&&pl.gcd<=0){pl.gcd=.045;fwdOf(pl.h,pl.p,_c);const T=G.tgt;if(T&&T.pos.distanceTo(pl.pos)<1500){aimDir(pl.pos,T.pos,T.vel||ZERO,1150,_a);if(_a.angleTo(_c)<.05)_c.lerp(_a,.8)}const s=.0035;_c.x+=rnd(-s,s);_c.y+=rnd(-s,s);_c.z+=rnd(-s,s);_c.normalize();_b.set(1.4,.5,-5).applyQuaternion(pl.q).add(pl.pos);fireBullet(_b,_c,0,pl.gun,pl);puff({x:_b.x+pl.vel.x*.02,y:_b.y,z:_b.z+pl.vel.z*.02,s:.9,life:.04,a:1,add:3,c:[2.4,1.5,.6]});if((G.gs=(G.gs||0)+1)%2)snd.gun();G.shake=Math.max(G.shake,.07)}
  // 락온
  fwdOf(pl.h,pl.p,_f);const R=2700+B.lv('radar')*450;const ang=T=>_a.copy(T.pos).sub(pl.pos).normalize().angleTo(_f);let T=G.tgt;if(T&&(T.dead||T.gone||T.dying!==undefined))T=G.tgt=null;
  const cand=targets();if(!T||(ang(T)>.9&&!G.tman)){let bs=1e9,bt=null;for(const q of cand){const d=q.pos.distanceTo(pl.pos);if(d>7000)continue;const s=ang(q)*2200+d*(q.isB?.75:.5);if(s<bs){bs=s;bt=q}}if(bt!==T){G.tgt=T=bt;G.lock=0}}
  else if(!G.tman&&ang(T)>.3){const q=cand.find(q=>ang(q)<.07&&q.pos.distanceTo(pl.pos)<R);if(q){G.tgt=T=q;G.lock=0}}
  if(T){const d=T.pos.distanceTo(pl.pos);if(d<R&&ang(T)<.36)G.lock=Math.min(1,G.lock+dt*(T.isB?1.9:1.35));else G.lock=Math.max(0,G.lock-dt*2.5)}else G.lock=0;G.lockR=R;
  if(INP.msl){INP.msl=false;if(pl.msl>0&&pl.mcd<=0){pl.mcd=.42;pl.msl--;G.side=-(G.side||1);_a.set(G.side*2.6,-.8,0).applyQuaternion(pl.q).add(pl.pos);fireMissile(_a,_f,0,G.lock>=1?T:null,{owner:pl,v0:pl.speed+40,v:640,dmg:pl.mdmg,gdmg:pl.mg,turn:2.0,life:7,rad:17});snd.missile()}else if(pl.msl<=0){msg('미사일 없음. 기지로 돌아가 보급하세요','#ff9c6b');snd.no()}}
  if(INP.bomb&&pl.bcd<=0){if(pl.bomb>0){pl.bcd=.22;pl.bomb--;dropBomb(pl,rnd(-1,1));snd.noise(.15,600,120,.3)}else{pl.bcd=.6;msg('폭탄 없음. 기지로 돌아가 보급하세요','#ff9c6b')}}
  if(INP.flare){INP.flare=false;if(pl.flare>0){pl.flare--;dropFlares(pl)}}pl.frt=(pl.frt||0)+dt;if(pl.frt>14){pl.frt=0;pl.flare=Math.min(4,pl.flare+1)}
  if(pl.pos.y<45&&groundH(pl.pos.x,pl.pos.z)<0&&rnd()<dt*40)puff({x:pl.pos.x-_f.x*10+rnd(-3,3),y:.5,z:pl.pos.z-_f.z*10+rnd(-3,3),vy:rnd(4,11),s:2,ds:9,life:1.1,a:.38,c:[.85,.9,.93],buo:-9})}
const targets=()=>[...G.planes.filter(p=>p.side===1&&!p.dead&&p.dying===undefined),...G.bases[1].list.filter(b=>!b.dead)];
function cycleTarget(){const pl=G.player;if(!pl)return;fwdOf(pl.h,pl.p,_f);const c=targets().filter(q=>q.pos.distanceTo(pl.pos)<8000).map(q=>[q,_a.copy(q.pos).sub(pl.pos).normalize().angleTo(_f)+q.pos.distanceTo(pl.pos)/9000]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);if(!c.length)return;const i=c.indexOf(G.tgt);G.tgt=c[(i+1)%Math.min(c.length,6)];G.lock=0;G.tman=true;setTimeout(()=>G.tman=false,6000);snd.ui()}

function sim(dt){G.t+=dt;U.uTime.value=G.t;
  for(const pl of G.planes){if(pl.dead)continue;if(pl.player)playerStep(pl,dt);else if(pl.dying===undefined&&!pl.demo)aiPlane(pl,dt);
    movePlane(pl,dt);if(pl.player&&!INP.stick&&pl.st!=='off'){G.aim.x-=pl.rx*dt;G.aim.y-=pl.ru*dt}trailPlane(pl,dt);
    const g=groundH(pl.pos.x,pl.pos.z);if(pl.dying!==undefined){if(rnd()<dt*45)puff({x:pl.pos.x,y:pl.pos.y,z:pl.pos.z,s:2.4,ds:6,life:2.2,a:.75,heat:1.2,c:[.07,.07,.07]});if(pl.dying<0||pl.pos.y<Math.max(0,g)){if(pl.pos.y<3&&g<0)splash(pl.pos,2);explode(pl.pos,1.3,pl.pos.y<g+4);removePlane(pl)}}
    else if(pl.pos.y<Math.max(1,g+1)&&pl.st!=='off'){if(pl.player){hurtPlane(pl,pl.max*.35,null);pl.pos.y=Math.max(1,g+1)+6;pl.p=Math.max(.15,Math.abs(wrapA(pl.p))<1.5?pl.p:.15);pl.ru=.5;splash(pl.pos,1)}else{pl.hp=0;explode(pl.pos,1.3,true);removePlane(pl)}}
    else if(pl.hp<pl.max*.35&&rnd()<dt*22)puff({x:pl.pos.x-pl.vel.x*.03,y:pl.pos.y,z:pl.pos.z-pl.vel.z*.03,s:1.2,ds:5,life:1.5,a:.45,c:[.12,.12,.12]});
    if(pl.role==='bomb'&&pl.passes>=3&&Math.abs(pl.pos.z)>6500)removePlane(pl)}
  G.planes=G.planes.filter(p=>!p.gone);stepWeapons(dt);stepBases(dt);if(G.war&&!G.over)stepWar(dt);
  for(let i=G.later.length-1;i>=0;i--)if((G.later[i].t-=dt)<0){const f=G.later[i].f;G.later.splice(i,1);f()}stepFx(dt)}
function drawRibbons(cam){RB.n=0;for(const b of G.bullets){_a.copy(b.p).addScaledVector(b.v,-.016);const c=b.side?[7,1.6,.5]:[6,4,1.4],w=.16+cam.distanceTo(b.p)*.0011;ribbon(_a,b.p,w*.4,w,c[0],c[1],c[2],0,0,cam)}
  for(const pl of G.planes){if(pl.pos.distanceToSquared(cam)>1.6e7)continue;for(const T of pl.tr)for(let i=1;i<T.length;i++){const a=T[i-1],b=T[i];if(a.a<.02&&b.a<.02)continue;ribbon(a,b,.10+a.t*.5,.10+b.t*.5,.85,.9,.95,a.a*(1-a.t/1.1),b.a*(1-b.t/1.1),cam)}}
  const ms=(T,h)=>{for(let i=1;i<T.length;i++){const a=T[i-1],b=T[i],g=.80;const n=sat((a.distanceTo(cam)-25)/160),k=.62*(.15+.85*n);ribbon(a,b,.35+a.t*.75,.35+b.t*.75,g,g,g,k*Math.pow(1-a.t/3.6,1.3),k*Math.pow(1-b.t/3.6,1.3),cam)}if(h&&T.length)ribbon(T.at(-1),h,.5,.4,.8,.8,.8,.75,.75,cam)};
  for(const m of G.missiles){ms(m.tr,m.pos);_a.copy(m.pos).addScaledVector(m.dir,-7);_b.copy(m.pos).addScaledVector(m.dir,-2);const w=.6+cam.distanceTo(m.pos)*.0016;ribbon(_a,_b,w*.3,w,9,5,2,0,0,cam)}for(const T of G.dtr)ms(T)}
