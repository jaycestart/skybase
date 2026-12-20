const V3=THREE.Vector3,Q4=THREE.Quaternion,TAU=Math.PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sat=x=>clamp(x,0,1);
const sstep=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
const wrapA=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0];
function mulberry(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PERM=(()=>{const r=mulberry(77),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}return Uint8Array.from({length:1024},(_,i)=>p[i&255])})();
const G2=Array.from({length:256},(_,i)=>{const a=i/256*TAU;return[Math.cos(a),Math.sin(a)]});
const fade=t=>t*t*t*(t*(t*6-15)+10);
// 주기 per 로 이어지는 2D 펄린
function pn2(x,y,per=256,seed=0){
  const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,m=(a)=>((a%per)+per)%per;
  const x0=m(xi),x1=m(xi+1),y0=m(yi)+seed,y1=m(yi+1)+seed;
  const g=(X,Y,dx,dy)=>{const v=G2[PERM[(PERM[X&255]+Y)&1023]];return v[0]*dx+v[1]*dy};
  const u=fade(fx),v=fade(fy);
  return lerp(lerp(g(x0,y0,fx,fy),g(x1,y0,fx-1,fy),u),lerp(g(x0,y1,fx,fy-1),g(x1,y1,fx-1,fy-1),u),v)*1.45;
}
function fbm2(x,y,o,per=256,seed=0){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*pn2(x,y,per,seed+i*7);x*=2;y*=2;per=Math.min(per*2,256);a*=.5}return s}
function ridge2(x,y,o,seed=0){let a=.5,s=0,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(pn2(x,y,256,seed+i*11));n*=n;s+=a*n*w;w=sat(n*1.6);x*=2.03;y*=2.03;a*=.5}return s}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]}
function dataTex(arr,w,h,o={}){const t=new THREE.DataTexture(arr,w,h,o.format||THREE.RGBAFormat,o.type||THREE.UnsignedByteType);
  t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=o.mip===false?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;
  t.generateMipmaps=o.mip!==false;t.anisotropy=o.aniso||1;t.needsUpdate=true;return t}
const fwdOf=(h,p,o=new V3)=>o.set(-Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p));
const $=s=>document.querySelector(s);
// 받침에 맞는 조사
const josa=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1);return c>=0xac00&&c<=0xd7a3?(c-0xac00)%28?a:b:/[013678LMNR]$/i.test(w)?a:b};
