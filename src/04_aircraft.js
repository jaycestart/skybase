// ===== 전투기 모델 (절차 생성). x 오른쪽, y 위, 기수 -z. s = 기수에서 뒤로 잰 거리 =====
class Geo{constructor(){this.p=[];this.u=[];this.i=[]}
  v(x,y,z,u=0,v=0){this.p.push(x,y,z);this.u.push(u,v);return this.p.length/3-1}
  quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
  grid(nx,ny,f){const o=this.p.length/3;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)this.v(...f(i/nx,j/ny));
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=o+j*(nx+1)+i;this.quad(a,a+1,a+nx+2,a+nx+1)}}
  build(){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setIndex(this.i);g.computeVertexNormals();return g}}
// 표 보간: 단조 구간은 부드럽게, 7번째 칸이 1이면 꺾임
function table(rows){return(s,k)=>{if(s<=rows[0][0])return rows[0][k];
  for(let i=1;i<rows.length;i++)if(s<=rows[i][0]){const a=rows[i-1],b=rows[i],dx=b[0]-a[0],t=(s-a[0])/dx;
    if(a[6]||b[6])return lerp(a[k],b[k],t);
    const pr=rows[i-2]||a,nx=rows[i+1]||b,d=(b[k]-a[k])/dx,sl=(p,q)=>q[0]===p[0]?d:(q[k]-p[k])/(q[0]-p[0]);
    const lim=m=>d===0||Math.sign(m)!==Math.sign(d)?0:Math.sign(d)*Math.min(Math.abs(m),3*Math.abs(d));
    const m0=lim(sl(pr,b))*dx,m1=lim(sl(a,nx))*dx,t2=t*t,t3=t2*t;
    return(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[k]+(t3-t2)*m1}
  return rows[rows.length-1][k]}}
// rows=[s,반폭,윗높이,아랫높이,옆벽위,옆벽아래,각짐]
function loftBody(g,dark,D){const T=table(D.rows),L=D.len,NS=110,s0=D.rows[0][0],s1=D.rows.at(-1)[0],pm=D.pw||3.2;
  const uv=(x,s)=>[x/D.uw+.5,1-s/D.ul];
  const prof=(u,p,q)=>Math.pow(Math.max(0,1-Math.pow(Math.abs(u),p)),1/q);
  for(const up of[1,0])g.grid(60,NS,(a,b)=>{const s=lerp(s0,s1,b<.3?b*b/.3*.8+b*.2:b),u=Math.sin((a*2-1)*Math.PI/2),w=T(s,1),x=u*w,e=T(s,up?4:5),h=T(s,up?2:3);
    const p=lerp(1.9,pm,sstep(D.mid-2,D.mid+2,s)),q=lerp(1.35,2.2,sstep(D.mid-3,D.mid+2,s));let y=e+(h-e)*prof(u,p,q);
    if(up&&D.hump)y+=D.hump(x,s);if(up&&D.eng){const E=D.eng,q=sstep(E.s0,E.s0+4.5,s);y+=q*(E.a*Math.exp(-(((Math.abs(x)-E.x)/E.w)**2))-E.d*Math.exp(-((x/(E.x*.55))**2)))}if(!up&&D.belly)y-=D.belly(x,s);return[x,y,s-L/2,...uv(x,s)]});
  for(const sg of[-1,1]){const f=(t0,t1,G)=>G.grid(4,40,(a,b)=>{const s=lerp(t0,t1,b),w=T(s,1);return[sg*w,lerp(T(s,4),T(s,5),a),s-L/2,...uv(sg*w,s)]});
    if(D.inlet){f(s0,D.inlet[0],g);f(D.inlet[0],D.inlet[1],dark);f(D.inlet[1],s1,g)}else f(s0,s1,g)}
  const w=T(s1,1);dark.grid(20,1,(a,b)=>{const u=a*2-1,k=prof(u,pm,2.2);return[u*w,b?T(s1,4)+(T(s1,2)-T(s1,4))*k:T(s1,5)+(T(s1,3)-T(s1,5))*k,s1-L/2]})}
const AF=[[0,0],[.015,.28],[.06,.55],[.18,.88],[.38,1],[.6,.82],[.82,.42],[1,.03]];
// 날개판: st=[[x,y,앞s,뒤s,두께,(법선x,법선y,t)]]
function plate(g,st,D,sg=1,uvf){const L=D.len,n=AF.length-1;
  for(const up of[1,-1])g.grid(n,st.length-1,(a,b)=>{const q=st[Math.round(b*(st.length-1))],A=AF[Math.round(a*n)],s=lerp(q[2],q[3],A[0]),th=A[1]*q[4]*.5*up;
    const nx=q.length>5?q[5]:0,ny=q.length>5?q[6]:1;return[sg*(q[0]+nx*th),q[1]+ny*th,s-L/2,...(uvf?uvf(q,s,up):[sg*q[0]/D.uw+.5,1-s/D.ul])]})}
function densify(st,k=5){const o=[];for(let i=0;i<st.length-1;i++)for(let j=0;j<k;j++)o.push(st[i].map((v,m)=>lerp(v,st[i+1][m],j/k)));o.push(st.at(-1));return o}

const F22={len:18.9,uw:14,ul:19,mid:7.5,pw:3.4,inlet:[5.95,7.0],
  rows:[[0,.02,.02,-.02,0,0],[.5,.2,.15,-.12,0,0],[1.5,.46,.35,-.28,0,0],[3,.76,.55,-.47,0,0],[4.5,.97,.70,-.62,.02,-.02],[5.9,1.12,.84,-.78,.04,-.04],[5.96,1.2,.85,-.8,.16,-.82,1],[7,1.97,.86,-.9,.2,-.84,1],[9,2.08,.88,-.92,.2,-.74],[12,2.08,.80,-.82,.17,-.58],[15,2.0,.60,-.60,.14,-.38],[16.3,1.80,.50,-.46,.12,-.28]],
  hump:(x,s)=>.50*sstep(5.2,6.3,s)*(1-sstep(6.4,12,s))*Math.exp(-((x/.52)**2)*1.4)+.13*sstep(9,13,s)*Math.exp(-(((Math.abs(x)-.85)/.5)**2))-.10*sstep(11,15,s)*Math.exp(-((x/.22)**2)),
  wing:[[1.6,.10,7.5,15.15,.42],[2.1,.09,8.05,15.05,.36],[6.35,-.12,11.85,13.8,.11],[6.78,-.14,12.4,13.2,.05]],
  stab:[[1.55,.0,14.7,17.35,.16],[1.8,.0,14.95,17.55,.15],[3.75,-.04,16.75,18.75,.08],[4.45,-.05,17.35,18.05,.035]],stabPivot:16.6,
  fin:{base:[1.72,.35],cant:.49,h:3.05,root:[12.0,16.2],tip:[13.55,15.05],cut:.2},canopy:[4.62,1.95,.52,.58],noz:'flat',nozS:17.55,nozX:.82,eng:{x:.92,w:.62,s0:8,a:.16,d:.12},arm:[[3.1,11.9],[4.5,12.6]]};
const SU57={len:20,uw:16,ul:20.4,mid:7,pw:2.4,inlet:[6.6,7.5],
  rows:[[0,.02,.02,-.02,0,0],[.6,.24,.2,-.16,0,0],[2,.58,.46,-.38,0,0],[4,.92,.66,-.56,0,0],[5.6,1.15,.8,-.66,.03,-.03],[6.5,1.6,.84,-.7,.05,-.06],[6.6,1.9,.84,-.72,.08,-.6,1],[7.5,2.45,.86,-.9,.1,-.8,1],[10,2.75,.84,-1.0,.1,-.72],[13,2.7,.72,-.9,.08,-.5],[16,2.5,.5,-.6,.05,-.28],[17.2,2.2,.36,-.4,.04,-.16]],
  hump:(x,s)=>.46*sstep(5.3,6.6,s)*(1-sstep(7,13,s))*Math.exp(-((x/.6)**2)*1.3)+.22*sstep(10,15,s)*Math.exp(-(((Math.abs(x)-1.5)/.55)**2)),
  belly:(x,s)=>-.45*sstep(8,10,s)*Math.exp(-((x/.6)**2)),
  wing:[[1.9,.06,7.0,15.9,.4],[2.7,.05,8.6,15.8,.36],[6.4,-.02,12.9,15.2,.12],[7.05,-.03,13.8,14.7,.05]],
  stab:[[2.0,-.02,15.5,18.2,.15],[2.4,-.02,15.8,18.4,.14],[4.6,-.04,18.1,19.6,.07],[5.0,-.05,18.6,19.2,.035]],stabPivot:17.4,
  fin:{base:[2.2,.2],cant:.42,h:2.35,root:[14.2,17.1],tip:[15.9,17.4],cut:.15},canopy:[4.75,2.0,.50,.56],noz:'round',nozS:18.6,nozX:1.5,nozR:1.12,sting:1,eng:{x:1.5,w:.72,s0:9,a:.34,d:.1},arm:[[3.6,12.2],[5.0,13.4]]};
const B2={len:21,uw:44,ul:22,mid:3,pw:2.6,rows:[[0,.3,.04,-.04,0,0],[1,2,.5,-.3,0,0],[3,3.6,1.1,-.6,.1,-.1],[6,5,1.5,-.9,.3,-.2],[10,5.6,1.4,-.9,.35,-.2],[14,5.2,.9,-.5,.2,-.1],[17.5,3.6,.3,-.2,.05,-.04]],
  hump:(x,s)=>.75*sstep(4,6,s)*(1-sstep(8,13.5,s))*Math.exp(-(((Math.abs(x)-3)/1.0)**2)),
  wing:[[2,.05,1.4,16.5,1.4],[5.2,.1,3.7,15.2,1.5],[10.5,.1,7.4,11.6,.75],[18.2,.1,12.8,16.2,.45],[20.6,.1,14.5,15.2,.12]],canopy:[3.0,1.5,.95,.5],noz:'none',nozS:14,nozX:3};

const KF21={len:16.9,uw:12.4,ul:17,mid:6.5,pw:3,inlet:[5.4,6.2],
  rows:[[0,.02,.02,-.02,0,0],[.5,.2,.16,-.13,0,0],[1.5,.42,.36,-.3,0,0],[3,.66,.56,-.5,0,0],[4.4,.82,.68,-.62,.02,-.02],[5.3,.92,.78,-.72,.04,-.04],[5.4,1.0,.78,-.74,.14,-.7,1],[6.2,1.6,.8,-.82,.18,-.78,1],[8.2,1.72,.82,-.86,.18,-.7],[11,1.7,.74,-.78,.14,-.55],[13.5,1.55,.58,-.6,.1,-.36],[14.8,1.35,.46,-.46,.08,-.26]],
  hump:(x,s)=>.42*sstep(4.8,5.8,s)*(1-sstep(6,11,s))*Math.exp(-((x/.48)**2)*1.4)+.14*sstep(8,12,s)*Math.exp(-(((Math.abs(x)-.75)/.42)**2)),
  wing:[[1.3,.08,6.7,13.0,.36],[1.75,.08,7.3,12.9,.32],[5.0,-.02,10.3,12.0,.11],[5.6,-.03,11.0,11.6,.05]],
  stab:[[1.3,0,13.3,15.3,.14],[1.5,0,13.5,15.4,.13],[3.2,-.03,15.1,16.5,.07],[3.7,-.04,15.7,16.1,.03]],stabPivot:14.8,
  fin:{base:[1.4,.3],cant:.42,h:2.5,root:[11.0,14.4],tip:[12.6,13.8],cut:.2},canopy:[4.1,1.7,.48,.56],noz:'round',nozS:16.3,nozX:.74,nozR:1.06,eng:{x:.8,w:.5,s0:7,a:.2,d:.14},arm:[[2.6,10.4],[3.7,10.9],[5.58,11.2,1]]};
const F15={len:19.4,uw:14,ul:19.6,mid:7,pw:4.5,inlet:[5.6,6.1],
  rows:[[0,.02,.02,-.02,0,0],[.6,.22,.2,-.18,0,0],[2,.5,.46,-.42,0,0],[4,.72,.68,-.62,0,0],[5.4,.8,.8,-.7,.04,-.04],[5.6,.95,.8,-.75,.4,-.9,1],[6.1,1.75,.8,-.98,.5,-.95,1],[9,1.95,.78,-.9,.45,-.75],[13,1.95,.66,-.72,.36,-.5],[16.5,1.8,.5,-.5,.25,-.35],[17.4,1.7,.42,-.42,.2,-.3]],
  hump:(x,s)=>.5*sstep(5,6.2,s)*(1-sstep(7,13,s))*Math.exp(-((x/.55)**2)*1.3)+.16*sstep(10,14,s)*Math.exp(-(((Math.abs(x)-.9)/.5)**2)),
  wing:[[1.6,.35,8.0,14.3,.4],[2.1,.34,8.5,14.3,.34],[5.9,.25,12.2,14.2,.12],[6.5,.24,13.1,14.1,.05]],
  stab:[[1.8,.05,15.2,18.0,.15],[2.1,.05,15.5,18.3,.14],[3.9,.02,17.2,19.1,.07],[4.3,.02,17.7,18.8,.03]],stabPivot:17,
  fin:{base:[1.9,.35],cant:.03,h:3.1,root:[13.4,17.4],tip:[16.0,17.7],cut:.12},canopy:[4.5,1.9,.54,.72],noz:'round',nozS:18.9,nozX:.9,nozR:1.2,eng:{x:.95,w:.56,s0:8,a:.26,d:.16},arm:[[2.9,11.9,0,1],[4.1,12.2],[4.9,12.6]]};
const EF={len:16,uw:12,ul:16.2,mid:6,pw:2.6,inlet:[4.9,5.5],
  rows:[[0,.02,.02,-.02,0,0],[.5,.18,.15,-.13,0,0],[1.5,.4,.34,-.3,0,0],[3,.62,.56,-.5,0,0],[4.7,.74,.72,-.66,.02,-.02],[4.9,.8,.74,-.7,.02,-.75,1],[5.5,1.05,.76,-1.0,.08,-.95,1],[8,1.25,.8,-1.0,.15,-.7],[12,1.25,.7,-.8,.15,-.45],[14.3,1.05,.5,-.5,.1,-.25]],
  hump:(x,s)=>.4*sstep(4.6,5.6,s)*(1-sstep(8,14,s))*Math.exp(-((x/.45)**2)*1.4),
  wing:[[1.0,-.2,5.9,14.3,.36],[1.4,-.2,6.5,14.2,.32],[4.8,-.25,11.9,13.9,.12],[5.5,-.25,13.0,13.7,.05]],
  canard:[[.6,.25,3.3,4.9,.12],[.9,.22,3.6,4.9,.1],[2.1,.02,4.8,5.4,.04]],
  fin:{base:[0,.6],cant:0,h:2.7,root:[9.3,14.0],tip:[12.7,14.3],cut:.15,single:1},canopy:[3.7,1.6,.48,.6],noz:'round',nozS:15.9,nozX:.54,nozR:.9,eng:{x:.54,w:.36,s0:9,a:.14,d:.08},arm:[[2.2,11.2],[3.3,12.0],[4.3,12.6]]};
const F35={len:15.7,uw:12,ul:15.8,mid:6,pw:3,inlet:[4.95,5.8],
  rows:[[0,.02,.02,-.02,0,0],[.5,.2,.17,-.14,0,0],[1.5,.45,.38,-.34,0,0],[3,.75,.62,-.58,0,0],[4.3,.95,.78,-.74,.02,-.02],[4.9,1.0,.84,-.82,.05,-.1],[4.95,1.1,.85,-.85,.2,-.8,1],[5.8,1.75,.95,-1.05,.25,-.9,1],[8,1.85,1.0,-1.1,.25,-.75],[11,1.75,.85,-.9,.2,-.5],[13,1.3,.65,-.6,.12,-.3],[13.9,.85,.5,-.45,.08,-.2]],
  hump:(x,s)=>.42*sstep(4.3,5.3,s)*(1-sstep(5.6,10,s))*Math.exp(-((x/.5)**2)*1.4),
  wing:[[1.4,.1,6.0,12.2,.38],[1.8,.1,6.5,12.1,.34],[4.8,0,9.4,11.2,.12],[5.35,0,10.1,10.7,.05]],
  stab:[[1.1,0,12.2,14.3,.14],[1.4,0,12.5,14.5,.13],[3.0,-.03,13.9,15.5,.07],[3.45,-.04,14.5,15.0,.03]],stabPivot:13.7,
  fin:{base:[1.3,.35],cant:.44,h:2.4,root:[9.9,13.2],tip:[11.6,12.9],cut:.2},canopy:[3.7,1.6,.52,.56],noz:'round',nozS:15.3,nozX:0,nozR:1.5,arm:[[2.6,9.8],[3.9,10.2]]};
const A10={len:16.3,uw:18,ul:16.4,mid:5,pw:2.4,
  rows:[[0,.1,.1,-.12,0,0],[.3,.4,.3,-.4,0,0],[1.2,.6,.5,-.62,0,0],[3,.7,.75,-.7,0,0],[6,.75,.85,-.7,0,0],[10,.7,.7,-.55,0,0],[13.5,.45,.55,-.1,0,0],[16,.2,.45,.15,.3,.25]],
  wing:[[.6,-.45,6.0,9.1,.4],[2.6,-.45,6.0,9.1,.38],[7.6,.25,6.9,8.9,.22],[8.75,.4,7.3,8.7,.08]],
  stab:[[.15,.35,13.3,15.4,.16],[1.5,.35,13.4,15.4,.15],[2.6,.35,13.5,15.4,.13],[2.85,.35,13.6,15.3,.1]],stabPivot:14.6,
  fin:{base:[2.8,-.2],cant:0,h:2.7,root:[13.0,15.6],tip:[13.7,15.4],cut:.2},canopy:[2.7,1.4,.5,.75],nac:{x:1.45,y:1.15,s0:9.2,s1:11.9,r:.72},noz:'round',nozS:12.7,nozX:1.45,nozY:1.15,nozR:1.12,gun:1,arm:[[1.9,7.3,0,1],[3.3,7.4],[4.7,7.5],[6.1,7.6]]};
// 대형 수송기: 높은 날개에 엔진 넷, T 모양 꼬리
const C17={len:26,uw:32,ul:26.5,mid:2,pw:2.1,rows:[[0,.05,.02,-.3,0,0],[.4,.55,.35,-.75,0,0],[1.4,1.15,.95,-1.25,0,0],[3,1.65,1.55,-1.6,0,0],[5,1.85,1.8,-1.75,0,0],[14,1.85,1.8,-1.75,0,0],[17.5,1.6,1.78,-1.2,.1,0],[21,1.0,1.7,.1,.6,.5],[24.5,.4,1.55,.95,1.2,1.15],[25.6,.1,1.4,1.2,1.3,1.28]],
  hump:(x,s)=>.5*sstep(7.4,8.6,s)*(1-sstep(13.5,15.5,s))*Math.exp(-((x/1.5)**4)),
  wing:[[1.2,2.0,8.2,14.4,.95],[2.6,1.95,9.0,14.2,.8],[8.2,1.55,11.9,14.9,.42],[13.2,1.2,14.6,16.2,.2],[13.7,1.5,15.2,16.4,.06]],
  stab:[[.05,5.9,21.6,25.2,.3],[.6,5.9,21.9,25.2,.28],[4.2,5.75,24.2,26.0,.12],[4.6,5.74,24.7,26.0,.04]],stabPivot:24,
  fin:{base:[0,1.4],cant:0,h:4.6,root:[19.2,25.0],tip:[21.8,25.2],cut:.05,single:1},canopy:[1.95,.75,.95,.12],nacs:[{x:4.3,y:.75,s0:8.6,s1:12.0,r:.78},{x:7.7,y:.5,s0:10.4,s1:13.8,r:.78}],noz:'none',nozS:14,nozX:4};
const X99={len:18.9,uw:15,ul:19,mid:7.5,pw:3.4,inlet:[5.95,7.0],rows:F22.rows,hump:F22.hump,
  wing:[[1.6,.12,10.2,15.9,.4],[2.1,.12,9.9,15.6,.34],[6.4,.22,7.5,9.9,.11],[7.1,.24,7.2,8.5,.05]],
  canard:[[1.0,.2,4.5,6.7,.14],[1.4,.2,4.9,6.7,.12],[3.2,.28,6.3,7.2,.04]],
  fin:{base:[1.75,.35],cant:.72,h:3.2,root:[12.4,16.4],tip:[14.9,16.6],cut:.15},canopy:[4.62,1.95,.5,.5],noz:'flat',nozS:17.55,nozX:.82,eng:F22.eng,arm:[[3.2,10.6],[4.7,9.9]]};
function jetTexture(D,o){const W=2048,[c,x]=canvas(W,W),[bc,b]=canvas(W,W),X=v=>(v/D.uw+.5)*W,Y=s=>s/D.ul*W,r=mulberry(o.seed);
  x.fillStyle=o.base;x.fillRect(0,0,W,W);b.fillStyle='#808080';b.fillRect(0,0,W,W);
  for(const cm of o.camo)for(const[cx,cy,rx,ry,ro]of cm.b){x.save();x.fillStyle=cm.c;if(!o.sharp)x.filter='blur(14px)';x.translate(X(cx),Y(cy));x.rotate(ro);x.beginPath();const n=o.sharp?7:26;
    for(let i=0;i<n;i++){const a=i/n*TAU,k=1+(o.sharp?.5*r()-.2:.16*Math.sin(a*3+cx)+.1*Math.sin(a*5+cy));x.lineTo(Math.cos(a)*rx*k/D.uw*W,Math.sin(a)*ry*k/D.ul*W)}x.fill();x.restore()}
  const poly=(pts,sg)=>{x.beginPath();pts.forEach(([a,s],i)=>x[i?'lineTo':'moveTo'](X(a*sg),Y(s)));x.closePath()};
  const outline=st=>[...st.map(q=>[q[0],q[2]]),...st.slice().reverse().map(q=>[q[0],q[3]])];
  for(const sg of[-1,1])for(const st of[D.wing,D.stab,D.canard])if(st){x.save();poly(outline(st),sg);x.clip();x.strokeStyle=o.edge;x.globalAlpha=.8;x.lineWidth=.15/D.uw*W;poly(outline(st),sg);x.stroke();x.restore()}
  const line=(pts,w=1.6,al=.5)=>{for(const sg of[-1,1])for(const[k,st]of[[x,`rgba(18,22,27,${al})`],[b,'rgba(0,0,0,.75)']]){k.strokeStyle=st;k.lineWidth=w;k.beginPath();pts.forEach(([a,s],i)=>k[i?'lineTo':'moveTo'](X(a*sg),Y(s)));k.stroke()}};
  const w=D.wing,le=a=>{for(let i=1;i<w.length;i++)if(a<=w[i][0]){const t=(a-w[i-1][0])/(w[i][0]-w[i-1][0]);return[lerp(w[i-1][2],w[i][2],t),lerp(w[i-1][3],w[i][3],t)]}return[w.at(-1)[2],w.at(-1)[3]]};
  const x0=w[1][0]+.05,x1=w.at(-2)[0],xm=lerp(x0,x1,.5),ch=(a,f)=>{const[l,t]=le(a);return[a,lerp(l,t,f)]};
  line([ch(x0,.09),ch(x1,.14)],2,.45);line([ch(x0+.1,.80),ch(xm,.77),ch(x1-.1,.70)],3.2,.8);line([ch(xm,.77),ch(xm,1)],3.2,.8);line([ch(x0+.1,.8),ch(x0+.1,1)],3,.8);line([ch(x1-.1,.7),ch(x1-.1,1)],3,.8);
  for(const f of[.3,.48,.64])line([ch(x0,f),ch(x1,f)],1.3,.28);for(const f of[.18,.36,.62,.8])line([ch(lerp(x0,x1,f),.1),ch(lerp(x0,x1,f),.76)],1.3,.28);
  const bw=Math.max(...D.rows.map(q=>q[1])),saw=(a,e,s,n,d)=>{const p=[];for(let i=0;i<=n*2;i++)p.push([lerp(a,e,i/(n*2)),s+(i%2?d:0)]);return p};
  for(const s of[.1,.17,.3,.42,.5,.58,.66,.74,.82])line(saw(0,bw*.98*Math.min(1,.2+s*1.6),s*D.len,2,.16),1.5,.36);
  line([[.28,D.len*.36],[.28,D.len*.84]],1.5,.35);line([[bw*.55,D.len*.45],[bw*.55,D.len*.84]],1.5,.4);line([[bw*.97,D.len*.40],[bw*.97,D.len*.85]],2.2,.5);
  for(let i=0;i<26;i++){const a=r()*bw*.8+.1,s=D.len*(.33+r()*.5),p=.1+r()*.22,q=.12+r()*.3;line([[a,s],[a+p,s+.05],[a+p,s+q],[a,s+q-.05],[a,s]],1.2,.32)}
  // 날개 뿌리와 동체 사이의 그늘, 가운데로 갈수록 밝게
  for(const sg of[-1,1]){const g=x.createLinearGradient(X(sg*bw*.78),0,X(sg*(bw+.9)),0);g.addColorStop(0,'rgba(10,14,18,0)');g.addColorStop(.42,'rgba(10,14,18,.36)');g.addColorStop(1,'rgba(10,14,18,0)');x.fillStyle=g;const a=X(sg*bw*.78),e=X(sg*(bw+.9));x.fillRect(Math.min(a,e),Y(w[0][2]),Math.abs(e-a),Y(w[0][3])-Y(w[0][2]))}
  {const g=x.createLinearGradient(X(-bw*.5),0,X(bw*.5),0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(X(-bw*.5),Y(D.len*.3),X(bw*.5)-X(-bw*.5),Y(D.len*.55))}
  // 못 자국과 작은 점검창, 경고 글씨
  x.fillStyle='rgba(16,20,24,.34)';for(const f of[.1,.3,.48,.64,.76])for(let i=0;i<46;i++)for(const sg of[-1,1]){const[a,s]=ch(lerp(x0,x1,i/46),f);x.fillRect(X(a*sg)-1,Y(s)+4,2,2)}for(const u of[.28,bw*.55,bw*.9])for(let i=0;i<150;i++)for(const sg of[-1,1])x.fillRect(X(u*sg)+4,Y(D.len*(.36+.48*i/150)),2,2);
  for(const sg of[-1,1]){x.save();x.translate(X(sg*(D.canopy[2]+.16)),Y(D.canopy[0]+.1));x.fillStyle='#c4372a';x.beginPath();x.moveTo(0,-11);x.lineTo(10,8);x.lineTo(-10,8);x.fill();x.restore();x.save();x.translate(X(sg*(bw+.12)),Y(D.len*.47));x.rotate(Math.PI/2);x.fillStyle='rgba(190,50,38,.8)';x.font='bold 15px Arial';x.textAlign='center';x.fillText('NO STEP',0,0);x.restore()}
  // 문양: 자체 부대 마크 (삼각 날개)
  for(const sg of[-1,1]){x.save();x.translate(X(sg*xm),Y(ch(xm,.42)[1]));const k=D.uw*.04/D.uw*W;x.fillStyle=o.mark;x.beginPath();x.moveTo(0,-k);x.lineTo(k*.95,k*.6);x.lineTo(0,k*.18);x.lineTo(-k*.95,k*.6);x.fill();x.fillStyle=o.mark2;x.beginPath();x.moveTo(0,-k*.5);x.lineTo(k*.4,k*.2);x.lineTo(0,0);x.lineTo(-k*.4,k*.2);x.fill();x.restore()}
  if(o.accent)for(const sg of[-1,1]){x.save();poly(outline(D.wing),sg);x.clip();x.globalAlpha=.85;x.fillStyle=o.accent;poly([[x1-.55,0],[x1-.15,0],[x1-.15,D.len],[x1-.55,D.len]],sg);x.fill();x.restore()}
  for(let i=0;i<1500;i++){x.fillStyle=r()<.6?`rgba(20,22,25,${r()*.05})`:`rgba(255,255,255,${r()*.05})`;x.fillRect(r()*W,r()*W,2+r()*9,14+r()*90)}
  const g=x.createLinearGradient(0,Y(D.len*.78),0,Y(D.len*.9));g.addColorStop(0,'rgba(30,24,20,0)');g.addColorStop(1,'rgba(38,30,26,.62)');x.fillStyle=g;x.fillRect(X(-bw*.75),Y(D.len*.78),X(bw*.75)-X(-bw*.75),Y(D.len*.12));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const tb=new THREE.CanvasTexture(bc);tb.anisotropy=8;return[t,tb]}
function finTexture(o){const[c0,x0]=canvas(1024,512),[c,x]=canvas(512,512);x.fillStyle=o.base;x.fillRect(0,0,512,512);x.fillStyle=o.camo[0].c;x.filter='blur(12px)';x.beginPath();x.ellipse(180,360,220,120,.4,0,TAU);x.fill();x.filter='none';
  x.strokeStyle=o.edge;x.lineWidth=18;x.strokeRect(0,0,512,512);x.strokeStyle='rgba(18,22,27,.7)';x.lineWidth=3;x.beginPath();x.moveTo(360,18);x.lineTo(345,495);x.stroke();x.lineWidth=1.5;for(const v of[150,290,410]){x.beginPath();x.moveTo(18,v);x.lineTo(494,v);x.stroke()}
  if(o.accent){x.fillStyle=o.accent;x.globalAlpha=.9;x.fillRect(0,40,512,34);x.globalAlpha=1}x.fillStyle=o.text||'rgba(30,34,40,.85)';x.beginPath();x.moveTo(190,110);x.lineTo(265,270);x.lineTo(190,226);x.lineTo(115,270);x.fill();x.font='bold 74px Bahnschrift,Arial';x.textAlign='center';x.fillText(o.code||'',205,392);x.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<60;i++)x.fillRect((i*97)%512,(i*53)%512,3,40);
  // 오른쪽 면은 뒤집어 입히므로 글자만 다시 뒤집어 쓴다
  x0.drawImage(c,0,0);x0.translate(1024,0);x0.scale(-1,1);x0.drawImage(c,0,0);x0.setTransform(1,0,0,1,0,0);const bx=x.getImageData(30,330,2,90).data;x0.fillStyle=`rgb(${bx[0]},${bx[1]},${bx[2]})`;
  const t=new THREE.CanvasTexture(c0);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const CAMO_R=[[.8,7.3,.95,1.5,.2],[-1.1,10.4,1.0,1.5,-.2],[1.0,13.4,.9,1.4,.3],[-3.2,11.5,2.0,1.3,.5],[3.5,12,1.8,1.2,-.6],[-1,3.2,.9,1.2,.3],[4.2,17.4,1,.8,0],[-3,17,.9,.8,0]];
const CAMO_S=[[0,9,2.2,2,0],[-4,13,1.9,1.4,.5],[4,12.4,2,1.4,-.4],[0,15,1.6,1.6,.2],[0,2.6,1,1.4,.3],[3.8,17.8,1,.8,0]],CAMO_T=[[1.4,11,1.1,.9,0],[-2,7.8,1,1.2,.5],[5.3,13.6,.8,.6,0],[-5.6,14,.8,.7,0]],CAMO_B=[[0,7,5,4,0],[-10,11,4,2,.5],[10,11,4,2,-.5]];
const SKINS={
  f22:{D:F22,seed:4,base:'#8b949b',edge:'#c2c8ca',camo:[{c:'#626b73',b:CAMO_R}],mark:'#4b545c',mark2:'#a5adb2',code:'SB 01',hp:100,spd:1,agi:1,name:'F-22 랩터'},
  ally:{D:F22,seed:9,base:'#7f8b96',edge:'#aab3ba',camo:[{c:'#5d6873',b:CAMO_R}],mark:'#4b545c',mark2:'#a5adb2',accent:'#2f79b8',code:'SB 07',hp:80,spd:.96,agi:.8,name:'편대기'},
  su57:{D:SU57,seed:12,base:'#8fa3b2',edge:'#bccad3',sharp:1,camo:[{c:'#4d6276',b:CAMO_S},{c:'#39495a',b:CAMO_T}],mark:'#2d3a48',mark2:'#c3cdd4',code:'57',hp:115,spd:1.04,agi:1.06,name:'Su-57 펠론'},
  enemy:{D:SU57,seed:21,base:'#6d6a66',edge:'#93897c',sharp:1,camo:[{c:'#3c3b3c',b:CAMO_S},{c:'#28282b',b:CAMO_T}],mark:'#8e2d22',mark2:'#d9c7b5',accent:'#a3301f',code:'13',hp:60,spd:.95,agi:.72,name:'적 전투기'},
  ace:{D:SU57,seed:31,base:'#34343a',edge:'#c9a23a',sharp:1,camo:[{c:'#1c1c21',b:CAMO_S}],mark:'#c9a23a',mark2:'#1c1c21',accent:'#c9a23a',code:'ACE',text:'#e0bb55',hp:190,spd:1.08,agi:1.0,name:'적 에이스'},
  kf21:{D:KF21,seed:51,base:'#7c858d',edge:'#a9b1b6',camo:[{c:'#5f6971',b:[[.7,7,.9,1.4,.2],[-1,10,.9,1.4,-.2],[-2.8,10.6,1.5,1,.5],[3,10.9,1.4,1,-.6],[0,2.4,.7,.9,0]]}],mark:'#3f4a55',mark2:'#c3352f',accent:'#2c5f9e',code:'21',hp:110,spd:.99,agi:1.06,name:'KF-21 보라매'},
  f15:{D:F15,seed:52,base:'#6d7a86',edge:'#8f9ba5',camo:[{c:'#515d69',b:CAMO_R}],mark:'#3d4751',mark2:'#97a2ab',code:'15',hp:125,spd:1.1,agi:.95,name:'F-15 이글'},
  ef:{D:EF,seed:53,base:'#929aa0',edge:'#b4babe',camo:[{c:'#7f888f',b:CAMO_T}],mark:'#39424b',mark2:'#d8dcde',accent:'#27496e',code:'EF',hp:105,spd:1.05,agi:1.15,name:'유로파이터 타이푼'},
  f35:{D:F35,seed:54,base:'#737b82',edge:'#989fa4',camo:[{c:'#5c646b',b:CAMO_T}],mark:'#454e56',mark2:'#8d969c',code:'35',hp:115,spd:.97,agi:1.0,name:'F-35 라이트닝'},
  a10:{D:A10,seed:55,base:'#6f7669',edge:'#7f8678',camo:[{c:'#4b5446',b:[[-5,7.6,1.8,1,.2],[4,7.4,1.9,1,-.2],[0,5,.8,2,0],[0,12,.7,1.6,0],[7,8,1,.8,0]]}],mark:'#3b4236',mark2:'#8f9688',code:'10',hp:230,spd:.74,agi:.9,name:'A-10 선더볼트'},
  x99:{D:X99,seed:56,base:'#26282e',edge:'#e0662f',sharp:1,camo:[{c:'#191a1f',b:CAMO_S}],mark:'#e0662f',mark2:'#26282e',accent:'#e0662f',code:'X',hp:140,spd:1.12,agi:1.2,name:'X-99 번개'},
  drone:{D:B2,seed:57,sc:.34,base:'#59626a',edge:'#2f79b8',camo:[{c:'#48515a',b:CAMO_B}],mark:'#2f79b8',mark2:'#59626a',accent:'#2f79b8',code:'D',hp:55,spd:.98,agi:1.0,name:'드론'},
  fort:{D:B2,seed:58,sc:4.2,base:'#37383d',edge:'#a3301f',camo:[{c:'#28292d',b:CAMO_B}],mark:'#a3301f',mark2:'#d9c7b5',accent:'#a3301f',code:'Z',hp:2600,spd:.42,agi:.22,name:'공중 요새'},
  b2:{D:B2,seed:41,base:'#474c52',edge:'#5f666d',camo:[{c:'#3b4046',b:CAMO_B}],mark:'#2f3439',mark2:'#6b737a',code:'B2',hp:260,spd:.72,agi:.55,name:'B-2 스피릿'},
  bomber:{D:B2,seed:43,base:'#4a4643',edge:'#6d6257',camo:[{c:'#33302f',b:CAMO_B}],mark:'#8e2d22',mark2:'#b8a894',accent:'#a3301f',code:'B',hp:200,spd:.58,agi:.4,name:'적 폭격기'},
  cargo:{D:C17,seed:61,sc:1.5,r:26,base:'#8f979b',edge:'#a9b0b3',camo:[{c:'#7b848a',b:[[0,7,3,4,0],[-7,13,4,1.6,.4],[8,13.6,4,1.5,-.4],[0,17,2,3,0]]}],mark:'#2c5f9e',mark2:'#d8dcde',accent:'#2c5f9e',code:'MC',hp:430,spd:.62,agi:.35,name:'수송기'},
  heli:{heli:1,r:10,hp:360,spd:.4,agi:.4,name:'구조 헬기',c:[0x98a1a6,0xc9541f,0x1c2328]},
  eheli:{heli:2,r:10,hp:60,spd:.4,agi:.4,name:'적 공격 헬기',c:[0x47423c,0x8e2d22,0x1f1e1f]}};
const jetCache={},MAT={};
function jetParts(k){if(SKINS[k].heli)return heliParts(k);if(jetCache[k])return jetCache[k];const S=SKINS[k],D=S.D,L=D.len,g=new Geo,dark=new Geo,fin=new Geo,stab=new Geo,can=new Geo;
  loftBody(g,dark,D);if(D.noz==='flat'){const z=16.2,L2=L/2,fair=(x0,x1,t0,b0,len,t1,b1)=>{for(const sg of x0<0?[1]:[1,-1])g.grid(16,6,(a,b)=>{const t=a*4,k=t|0,f=t-k,w=x1-x0,c=(x0+x1)/2,hw=w/2*(1-.35*b),top=lerp(t0,t1,b),bot=lerp(b0,b1,b);const P=[[-hw,top],[hw,top],[hw,bot],[-hw,bot],[-hw,top]],A=P[Math.min(k,3)],B=P[Math.min(k,3)+1],ff=k>3?1:f;const x=sg*(c+lerp(A[0],B[0],ff)),s=z+b*len;return[x,lerp(A[1],B[1],ff),s-L2,x/D.uw+.5,1-s/D.ul]})};fair(-.24,.24,.46,-.42,1.75,.06,-.04);fair(1.40,1.98,.30,-.34,1.55,.10,-.10)}const wg=densify(D.wing,5);plate(g,wg,D,1);plate(g,wg,D,-1);
  if(D.sting)g.grid(10,8,(a,b)=>{const t=a*TAU,r=lerp(.42,.12,b),s=lerp(16.4,20,b);return[Math.cos(t)*r,Math.sin(t)*r*.8+.02,s-L/2,.5,1-s/D.ul]});
  const c=D.canopy,T=table(D.rows);can.grid(20,28,(a,b)=>{const s=c[0]+(b*2-1)*c[1],u=(a*2-1)*Math.PI/2,f=Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(b,.80))),.62),h=T(s,2);
    const y0=h*.5;return[Math.sin(u)*c[2]*f,y0+(h*.48+c[3]*f)*Math.pow(Math.max(0,Math.cos(u)),.75),s-L/2]});
  if(D.fin){const F=D.fin,cn=Math.sin(F.cant),cs=Math.cos(F.cant),st=[];for(const t of[0,.2,.4,.6,.8,1-F.cut*.35,1]){const h=t*F.h,cut=t===1?.28:0;st.push([F.base[0]+cn*h,F.base[1]+cs*h,lerp(F.root[0],F.tip[0],t)+cut,lerp(F.root[1],F.tip[1],t)-cut*.6,lerp(.24,.07,t),cs,-cn,t])}
    for(const sg of F.single?[1]:[1,-1])plate(fin,st,D,sg,(q,s,up)=>{const u=clamp((s-q[2])/(q[3]-q[2]),.004,.996);return[sg*up>0?1-u*.5:u*.5,q[7]*.98+.01]});if(D.stab)plate(stab,densify(D.stab,3),D,1)}
  if(D.canard)for(const sg of[1,-1])plate(g,densify(D.canard,3),D,sg);
  for(const N of D.nacs||(D.nac?[D.nac]:[]))for(const sg of[1,-1]){g.grid(26,14,(a,b)=>{const t=a*TAU,r=N.r*(.86+.2*Math.sin(Math.PI*Math.pow(b,.7))),s=lerp(N.s0,N.s1,b);return[sg*N.x+Math.cos(t)*r,N.y+Math.sin(t)*r,s-L/2,.5+sg*.02,1-s/D.ul]});dark.grid(20,1,(a,b)=>{const t=a*TAU,r=b*N.r*.84;return[sg*N.x+Math.cos(t)*r,N.y+Math.sin(t)*r,N.s0+.18-L/2]});if(D.nacs){g.grid(2,6,(a,b)=>{const s=lerp(N.s0+.9,N.s1+.6,b);return[sg*(N.x+(a-.5)*.12),lerp(N.y+N.r*.7,N.y+1.35,a),s-L/2+a*.6,.5,1-s/D.ul]});dark.grid(20,1,(a,b)=>{const t=a*TAU,r=b*N.r*.8;return[sg*N.x+Math.cos(t)*r,N.y+Math.sin(t)*r,N.s1-.06-L/2]})}else g.grid(2,6,(a,b)=>{const s=lerp(N.s0+.6,N.s1-.2,b);return[sg*lerp(.2,N.x-.4,a),lerp(.5,N.y-.2,a),s-L/2,.5,1-s/D.ul]})}
  const noz=[];
  if(D.noz==='flat')for(const up of[1,-1]){const G=new Geo,yy=s=>up>0?lerp(.50,.17,s/1.65):lerp(-.46,-.13,s/1.65);
    for(const of of[0,-.055*up])G.grid(8,6,(a,b)=>{const s=(1.35+.42*(1-Math.abs(a*2-1)))*b;return[(a*2-1)*.60*(1-.10*b),yy(s)+of,s,a,1-b]});noz.push(G.build())}
  else if(D.noz==='round'){const G=new Geo;const PN=16;for(const q of[0,.045])G.grid(PN*4,10,(a,b)=>{const t=a*TAU,e=Math.abs((a*PN%1)-.5)*2,r=(b<.34?lerp(.60,.645,sstep(0,.34,b)):lerp(.645,.47,sstep(.34,1,b)))-q-.016*Math.pow(e,6)*sstep(.3,.5,b);return[Math.cos(t)*r,Math.sin(t)*r,b*1.7*(1-.03*e*sstep(.5,1,b)),a*4,1-b]});G.grid(32,1,(a,b)=>{const t=a*TAU,r=.63*b;return[Math.cos(t)*r,Math.sin(t)*r,.5,.5,.62]});noz.push(G.build())}
  const[tx,bm]=jetTexture(D,S);
  return jetCache[k]={S,D,body:g.build(),dark:dark.build(),...jetDetail(D,S),fin:D.fin&&fin.build(),stab:D.stab&&stab.build(),can:can.build(),noz,
    m:stdMat({map:tx,bumpMap:bm,bumpScale:.9,roughness:S.D===B2?.6:.42,metalness:.34,side:THREE.DoubleSide}),mf:stdMat({map:finTexture(S),roughness:.44,metalness:.32,side:THREE.DoubleSide})}}
function initJetMats(){const[c,x]=canvas(256,256),g=x.createLinearGradient(0,256,0,0);for(const[a,b]of[[0,'#6f6a66'],[.1,'#8a8580'],[.3,'#77727a'],[.5,'#6a6672'],[.62,'#8b8178'],[.68,'#9da2a6'],[1,'#a9aeb2']])g.addColorStop(a,b);
  x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<4;i++){x.fillRect(i*64-2,88,5,168);x.fillRect(i*64+31,88,1.5,168)}x.fillRect(0,84,256,4);x.fillRect(0,40,256,2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  MAT.noz=stdMat({map:t,metalness:.82,roughness:.36,side:THREE.DoubleSide});MAT.dark=stdMat({color:0x07080a,roughness:.9,side:THREE.DoubleSide});
  // 조종석 유리: 정면으로 보면 안이 보이고 비스듬하면 하늘이 비친다
  const glass=(a,b,c,k)=>shMat('varying vec3 vN,vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
   `varying vec3 vN,vWP;${GL_COMMON}
    void main(){vec3 V=normalize(cameraPosition-vWP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.),F=.06+.94*pow(1.-nv,3.6);vec3 R=reflect(-V,N);vec3 s=R.y>0.?skyBase(R):uDeep*2.+uAmb*.25;s+=uSunCol*(pow(max(dot(R,uSunDir),0.),900.)*9.+pow(max(dot(R,uSunDir),0.),60.)*.35);
    vec3 t=vec3(${a},${b},${c})*(uAmb+uSunCol*.14);float A=clamp(${k}+F*.8,0.,1.);gl_FragColor=vec4(aerial(t*.7+s*F*1.1,vWP,cameraPosition),A);}`,{},{transparent:true,depthWrite:false,side:THREE.BackSide});
  MAT.can=glass('.30','.24','.12','.34');MAT.can2=glass('.10','.17','.20','.30');
  MAT.det=stdMat({vertexColors:true,roughness:.6,metalness:.15,side:THREE.DoubleSide});
  MAT.nav=[[6,.5,.3],[.4,6,1.4],[5,5,5]].map(c=>new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(...c,THREE.LinearSRGBColorSpace),fog:false}));
  MAT.flame=()=>shMat('varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
   `varying vec2 vU;varying vec3 vN,vV;uniform float uTime,uPow;void main(){float l=clamp(vU.y,0.,1.);float r=.15+.85*pow(abs(dot(normalize(vN),normalize(vV))),1.4);float d=.65+.5*sin(l*34.-uTime*3.)*(1.-l)+.12*sin(uTime*90.+l*20.);
    vec3 c=mix(vec3(1.2,.9,1.3),vec3(1.4,.42,.12),smoothstep(0.,.55,l))*pow(1.-l,1.6)*r*d*uPow*3.2;gl_FragColor=vec4(c,0.);}`,{uPow:{value:0}},{transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor})}
const flameGeo=(()=>{const G=new Geo;G.grid(20,14,(a,b)=>{const t=a*TAU,r=b<.12?lerp(.75,1,b/.12):lerp(1,.12,(b-.12)/.88);return[Math.cos(t)*r,Math.sin(t)*r,b,a,b]});return G.build()})();
function makeJet(k,shadow){if(SKINS[k].heli)return makeHeli(k,shadow);const P=jetParts(k),D=P.D,L=D.len,root=new THREE.Group,g=new THREE.Group,sc=P.S.sc||1;root.add(g);root.g=g;g.scale.setScalar(sc);
  const add=(geo,m,par=g)=>{const o=new THREE.Mesh(geo,m);if(shadow)o.castShadow=o.receiveShadow=true;par.add(o);return o};
  add(P.body,P.m);add(P.dark,MAT.dark);{const c=add(P.can,k==='x99'||k==='ace'||k==='enemy'?MAT.can:MAT.can2);c.castShadow=c.receiveShadow=false;c.renderOrder=3}if(P.det)add(P.det,MAT.det);if(P.gear){root.gear=add(P.gear,MAT.det);root.gear.visible=false}if(P.lamp){root.lamps=P.lamp.map(([p,m])=>{const o=new THREE.Mesh(navGeo,MAT.nav[m]);o.position.copy(p);o.scale.setScalar(sc>1?1:1);g.add(o);return o})}root.stabs=[];root.noz=[];root.flames=[];
  if(P.fin)add(P.fin,P.mf);if(P.stab){for(const sg of[1,-1]){const h=new THREE.Group,z=D.stabPivot-L/2;h.position.z=z;const o=add(P.stab,P.m,h);o.position.z=-z;if(sg<0)o.scale.x=-1;g.add(h);root.stabs.push(h)}}
  const flat=D.noz==='flat';
  if(D.noz!=='none')for(const sg of D.nozX?[1,-1]:[1]){const z0=D.nozS-(flat?1.65:1.7)-L/2,ny=D.nozY??(flat?0:-.06),nr=D.nozR||1;for(const n of P.noz){const h=new THREE.Group;h.position.set(sg*D.nozX,ny,z0);if(!flat)h.scale.set(nr,nr,1);add(n,MAT.noz,h);g.add(h);root.noz.push(h)}
    if(flat)for(const e of[-.6,.6]){const w=add(new THREE.BoxGeometry(.06,.55,1.1),MAT.noz);w.position.set(sg*D.nozX+e,.02,z0+.55)}
    const f=new THREE.Mesh(flameGeo,MAT.flame());f.position.set(sg*D.nozX,D.nozY??.02,D.nozS-L/2-.75);f.userData.r=nr;f.renderOrder=5;g.add(f);root.flames.push(f)}
  const tp=D.wing.at(-1);root.tip=new V3(tp[0],tp[1],tp[3]-L/2).multiplyScalar(sc);root.len=L*sc;
  root.setPower=(thr,ab,pitch=0,roll=0)=>{if(root.lamps)root.lamps.at(-1).visible=(G.t*1.1+(root.lo??=Math.random()))%1<.09;for(const f of root.flames){f.scale.set(flat?.5:.44*f.userData.r,flat?.16+.08*ab:.42*f.userData.r,ab>.02?lerp(2,7.5,ab)*rnd(.93,1.07):.9);f.material.uniforms.uPow.value=ab>.02?.5+ab*.9:.22*thr;f.rotation.x=flat?pitch*.22:0}
    if(flat)for(const n of root.noz)n.rotation.x=pitch*.22;if(root.stabs.length){root.stabs[0].rotation.x=pitch*.3+roll*.2;root.stabs[1].rotation.x=pitch*.3-roll*.2}};
  return root}

const navGeo=new THREE.SphereGeometry(.1,8,6);
// 작은 것들: 조종사와 좌석, 유리 틀, 날개 밑 무장, 안테나, 바퀴, 항법등
function jetDetail(D,S){const L=D.len,T=table(D.rows),c=D.canopy,k=new Kit,big=D===B2||D===C17,top=s=>T(s,2)+(D.hump?D.hump(0,s):0);const at=s=>s-L/2,DK=0x6b747a,FR=0x3a4146,MS=0xd4d7d8;
  // 유리 아래 조종석 바닥(어두운 판)
  {const g=new Geo,yy=(x,s)=>{const w=Math.max(.01,T(s,1)),e=T(s,4),h=T(s,2),p=lerp(1.9,D.pw||3.2,sstep(D.mid-2,D.mid+2,s)),q=lerp(1.35,2.2,sstep(D.mid-3,D.mid+2,s));return e+(h-e)*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x/w)),p)),1/q)+(D.hump?D.hump(x,s):0)+.014};g.grid(14,18,(a,b)=>{const v=b*2-1,s=c[0]+v*c[1]*.95,hw=c[2]*(D.nacs?1.15:.9)*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(v),D.nacs?6:2.4))),x=(a*2-1)*hw;return[x,yy(x,s),at0(s)]});k.add(g.build(),0,0,0,0x0d1013);function at0(s){return s-L/2}}
  // 유리 테두리와 앞쪽 활대
  if(!D.nacs){const f=(b,u)=>{const s=c[0]+(b*2-1)*c[1],q=Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(b,.80))),.62),h=T(s,2),a=u*Math.PI/2;return new V3(Math.sin(a)*c[2]*q,h*.5+(h*.48+c[3]*q)*Math.pow(Math.max(0,Math.cos(a)),.75),at(s))};
    const tube=(pts,r,col)=>{const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*2,r,6);g.deleteAttribute('uv');k.add(g,0,0,0,col)};
    tube([...Array(13)].map((_,i)=>f(.30,(i/12*2-1)*.97).multiplyScalar(1).add(new V3(0,.006,0))),.026,FR);tube([...Array(9)].map((_,i)=>f(.80,(i/8*2-1)*.97)),.02,FR);
    for(const sg of[-1,1])tube([...Array(15)].map((_,i)=>{const b=.05+.9*i/14;return f(b,sg*.93).add(new V3(sg*.012,0,0))}),.026,FR);
    // 조종사. 머리가 유리 안에 보이는 높이로 앉힌다
    const seat=(s,n)=>{const y=top(s)+(big?.08:.02),z=at(s);k.box(0,y-.42,z+.30,.42,.86,.16,0x1d2124).box(0,y+.28,z+.27,.30,.20,.14,0x2c3236).box(0,y-.44,z-.05,.50,.40,.30,0x4c5840);const H=new THREE.SphereGeometry(.152,18,14);k.add(H,0,y+.20,z-.02,n?0xbfc6ca:0xd9dee0);const V=new THREE.SphereGeometry(.157,16,8,Math.PI*1.08,Math.PI*.84,Math.PI*.30,Math.PI*.28);V.rotateY(0);k.add(V,0,y+.20,z-.024,0x0c0f12);const M=new THREE.CylinderGeometry(.05,.075,.13,10);M.rotateX(Math.PI/2);k.add(M,0,y+.11,z-.17,0x2b2f33);k.box(0,y+.345,z-.02,.05,.012,.22,S.accent?new THREE.Color(S.accent).getHex():0x2f79b8)};
    if(big){seat(c[0]-.2);}else seat(c[0]+.12);
    const ds=c[0]-c[1]*.52;k.box(0,top(ds)-.06,at(ds),c[2]*1.1,.16,.34,0x15181b);
    // 기수 끝 대롱, 등과 배의 안테나, 공기 온도계
    k.pipe(0,-.01,at(-.28),.9,.018,0xb9bec1,'z');for(const sg of[-1,1])k.box(sg*T(1.9,1)*.96,-.06,at(1.9),.18,.02,.12,DK)}
  // 날개 밑 무장. [옆자리, 앞뒤, 날개끝, 연료통]
  const w=D.wing,wy=a=>{for(let i=1;i<w.length;i++)if(a<=w[i][0])return lerp(w[i-1][1],w[i][1],(a-w[i-1][0])/(w[i][0]-w[i-1][0]));return w.at(-1)[1]};
  for(const[x,s,tip,tank]of D.arm||[])for(const sg of[-1,1]){const y=wy(x)-(tip?0:.58),X=sg*(tip?x+.12:x),z=at(s);if(!tip)k.box(sg*x,y+.16,z+.25,.09,.40,1.5,0x6f787e);if(tank){const g=new THREE.SphereGeometry(.36,16,14);g.scale(1,1,6.4);k.add(g,X,y-.14,z+.3,0x7d878d);for(const a of[0,1])k.box(X,y-.15-(a?0:.36),z+2.2,a?.8:.03,a?.03:.74,.4,0x6f787e);continue}
    k.pipe(X,y,z+.2,2.9,.075,MS,'z');const n=new THREE.ConeGeometry(.075,.42,12);n.rotateX(-Math.PI/2);k.add(n,X,y,z-1.46,0x3b4146);k.pipe(X,y,z-.6,.09,.078,0xb9902c,'z');for(const a of[.785,2.356])for(const[q,f,g]of[[1.42,.34,.36],[-.5,.22,.2]]){const b=new THREE.BoxGeometry(f*2,.012,g);b.rotateZ(a);k.add(b,X,y,z+q,0xa9afb2)}}
  if(D.gun){for(let i=0;i<7;i++){const a=i/7*TAU;k.pipe(Math.cos(a)*.08,-.24+Math.sin(a)*.08,at(.1),1.2,.032,0x2a2e31,'z')}k.pipe(0,-.24,at(.35),.5,.16,0x3a4044,'z')}
  // 바퀴
  const G=new Kit,wh=(x,y,z,r,d)=>{const g=new THREE.CylinderGeometry(r,r,d,16);g.rotateZ(Math.PI/2);G.add(g,x,y,z,0x17191a);const h=new THREE.CylinderGeometry(r*.5,r*.5,d*1.05,12);h.rotateZ(Math.PI/2);G.add(h,x,y,z,0xc9cdce)};
  if(!D.nacs){const gy=-2.05/(S.sc||1),ns=D.len*.24,ms=D.len*.62,mx=big?3:Math.max(...D.rows.map(q=>q[1]))*.78;G.cyl(0,gy+.3,at(ns),.07,-gy-.6,0xd5d9da,.08,8).box(.16,-1.0,at(ns)+.1,.04,.6,.7,0xc9cdce);for(const s of[-.13,.13])wh(s,gy+.28,at(ns),.28,.16);for(const sg of[-1,1]){G.cyl(sg*mx,gy+.4,at(ms),.10,-gy-.8,0xd5d9da,.10,8).box(sg*(mx+.3),-1.15,at(ms),.05,.62,1.1,0xc9cdce);wh(sg*(mx+.05),gy+.42,at(ms),.42,.28)}}
  const tp=w.at(-1),lamp=big&&D!==C17?null:[[new V3(-tp[0],tp[1],at(lerp(tp[2],tp[3],.3))),0],[new V3(tp[0],tp[1],at(lerp(tp[2],tp[3],.3))),1],[new V3(0,top(D.len*.5)+.2,at(D.len*.5)),2]];
  return{det:k.p.length?k.mesh():null,gear:G.p.length?G.mesh():null,lamp}}

// ---- 헬리콥터: 1 구조, 2 공격 ----
const heliGeo={};
function hull2(k,S,col,n=20){const g=new Geo;g.grid(n,S.length*5-5,(a,b)=>{const f=b*(S.length-1),i=Math.min(S.length-2,f|0),t=f-i,u=t*t*(3-2*t),q=S[i].map((v,m)=>lerp(v,S[i+1][m],m?u:t)),A=a*TAU,c=Math.cos(A),s=Math.sin(A),p=.8;return[Math.sign(c)*Math.pow(Math.abs(c),p)*q[2]/2,q[1]+Math.sign(s)*Math.pow(Math.abs(s),p)*q[3]/2,q[0]]});return k.add(g.build(),0,0,0,col)}
function heliParts(k){if(heliGeo[k])return heliGeo[k];const S=SKINS[k],[A,B,C]=S.c,at=S.heli===2,q=new Kit,gl=new Kit,r=new Kit,t=new Kit;
  if(!at){hull2(q,[[-6.6,-.25,.2,.2],[-5.9,-.1,1.5,1.2],[-4.4,.25,2.3,2.2],[-1,.4,2.5,2.6],[2.4,.45,2.4,2.5],[4.6,.75,1.5,1.5],[6,1.0,.8,.8],[11.6,1.35,.42,.5]],A);hull2(q,[[-2.4,1.8,.6,.2],[-1.4,1.95,1.5,.9],[1.4,2.0,1.6,1.0],[3.4,1.7,.9,.4]],A);hull2(gl,[[-6.15,.12,1.0,.6],[-5.5,.35,1.75,1.15],[-4.3,.75,2.18,1.5],[-3.7,.9,2.2,1.4]],C);
    for(const s of[-1,1]){q.box(s*1.24,-.3,-.6,.06,1.5,2,C).box(s*1.26,-.55,1.4,.05,.5,5.4,B).pipe(s*1.4,-1.7,-.2,7,.09,DKS,'z');for(const z of[-2,1.8]){const g=new THREE.CylinderGeometry(.06,.06,1.2,6);g.rotateZ(s*.45);q.add(g,s*1.1,-1.15,z,DKS)}q.pipe(s*.7,2.0,2.6,1.4,.26,0x33393d,'z')}
    q.box(1.32,.1,-.4,.06,.9,.28,0xf2f2ee).box(1.32,.42,-.4,.06,.28,.9,0xf2f2ee).box(-1.32,.1,-.4,.06,.9,.28,0xf2f2ee).box(-1.32,.42,-.4,.06,.28,.9,0xf2f2ee);q.box(1.5,1.5,-.6,.5,.3,.9,YEL)}
  else{hull2(q,[[-6.8,-.4,.2,.2],[-6,-.3,.9,.9],[-4.6,-.1,1.15,1.6],[-2,.1,1.5,2.1],[1.6,.25,1.6,2.0],[4,.6,1.0,1.2],[11.4,1.1,.4,.5]],A);hull2(q,[[-1.8,1.4,.5,.2],[-.8,1.55,1.7,.9],[2,1.55,1.8,1.0],[3.8,1.3,.8,.4]],A);hull2(gl,[[-5.7,.3,.5,.3],[-5.1,.55,.95,.75],[-4.2,.8,1.05,.9],[-3.6,.95,1.0,.7]],C);hull2(gl,[[-3.7,.95,.8,.5],[-3.1,1.2,1.1,1.0],[-2.2,1.3,1.15,.9],[-1.6,1.3,.8,.5]],C);q.pipe(0,-1.05,-6,2,.08,0x1c1e20,'z').cyl(0,-1.15,-5.2,.34,.5,DKS);
    for(const s of[-1,1]){q.box(s*1.9,.1,-.2,2.8,.14,1.3,A);for(const x of[1.9,3.0]){q.pipe(s*x,-.25,-.4,2.0,.30,0x2f3230,'z')}q.box(s*.84,.2,-1,.04,.3,4,B).box(s*1.1,-1.5,-2.6,.16,.9,.16,DKS);const g=new THREE.CylinderGeometry(.34,.34,.24,12);g.rotateZ(Math.PI/2);q.add(g,s*1.15,-1.7,-2.6,0x17191a)}}
  const tz=at?11.2:11.4,ty=at?1.1:1.35;{const g=new THREE.BoxGeometry(.2,2.6,1.2);g.translate(0,1.1,0);g.rotateX(-.45);q.add(g,0,ty,tz,A)}q.box(0,ty-.1,tz-1.6,3.2,.12,.8,A).cyl(0,at?1.9:2.3,0,.16,.9,DKS);
  const nb=at?5:4,R=at?7.6:8.6;for(let i=0;i<nb;i++){const g=new THREE.BoxGeometry(R,.06,.44);g.translate(R/2+.3,0,0);g.rotateY(i/nb*TAU);r.add(g,0,0,0,0x22272a)}r.cyl(0,-.12,0,.4,.3,DKS);for(let i=0;i<4;i++){const g=new THREE.BoxGeometry(.05,.95,.16);g.translate(0,.48,0);g.rotateX(i/4*TAU);t.add(g,0,0,0,0x22272a)}
  return heliGeo[k]={q:q.mesh(),gl:gl.mesh(),r:r.mesh(),t:t.mesh(),R,hy:at?2.75:3.15,ty:ty+1.5,tz:tz-.25}}
function makeHeli(k,shadow){const P=heliParts(k),root=new THREE.Group,g=new THREE.Group;root.add(g);root.g=g;MAT.hgl=MAT.hgl||stdMat({vertexColors:true,color:0x8fb3c4,metalness:.85,roughness:.08,envMapIntensity:1.5});MAT.disc=MAT.disc||new THREE.MeshBasicMaterial({color:0x20262a,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const add=(q,m)=>{const o=new THREE.Mesh(q,m);g.add(o);return o};add(P.q,MAT.det);add(P.gl,MAT.hgl);const r=add(P.r,MAT.det);r.position.y=P.hy;const t=add(P.t,MAT.det);t.position.set(.2,P.ty,P.tz);const d=add(P.dg=P.dg||new THREE.CircleGeometry(P.R,40).rotateX(-Math.PI/2),MAT.disc);d.position.y=P.hy+.03;d.renderOrder=3;
  root.stabs=[];root.noz=[];root.flames=[];root.tip=new V3;root.len=14;root.lamps=[];g.scale.setScalar(1.25);root.spin=dt=>{r.rotation.y+=dt*19;t.rotation.x+=dt*40};root.setPower=()=>{};return root}
