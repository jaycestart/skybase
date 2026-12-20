// 헤드리스 크롬으로 게임을 띄우고 장면 스크립트를 돌려 사진을 남긴다.
// node tools/shot.mjs <장면파일.mjs> <출력폴더> [w] [h]
import {spawn} from 'child_process';import fs from 'fs';import path from 'path';import http from 'http';import os from 'os';import {pathToFileURL} from 'url';
const [,,scene,out,W=1440,H=810]=process.argv;const root=path.resolve(import.meta.dirname,'..');
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.png')?'image/png':'application/json'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');
await new Promise(r=>srv.on('listening',r));const url=`http://127.0.0.1:${srv.address().port}/`;const prof=fs.mkdtempSync(path.join(os.tmpdir(),'sbshot-'));
const ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[...(process.env.HEAD?['--start-maximized']:['--headless=new']),'--remote-debugging-port=0',`--user-data-dir=${prof}`,`--window-size=${W},${H}`,'--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--no-first-run','about:blank'],{stdio:['ignore','ignore','pipe']});
const ws=await new Promise((res,rej)=>{let b='';ch.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/\S+/);if(m)res(m[0])});setTimeout(()=>rej('chrome timeout'),20000)});
const port=new URL(ws).port;const t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
const s=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>s.onopen=r);let id=0;const P={};
s.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&P[m.id]){P[m.id](m);delete P[m.id]}else if(m.method==='Runtime.consoleAPICalled')console.log('[con]',m.params.type,m.params.args.map(a=>a.value||a.description||'').join(' ').slice(0,1800));else if(m.method==='Runtime.exceptionThrown')console.log('[EXC]',JSON.stringify(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text).slice(0,900))};
const cmd=(method,params={})=>new Promise(r=>{const i=++id;P[i]=r;s.send(JSON.stringify({id:i,method,params}))});
const ev=async x=>{const r=await cmd('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.result?.exceptionDetails)console.log('[eval]',r.result.exceptionDetails.exception?.description);return r.result?.result?.value};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const shot=async n=>{const r=await cmd('Page.captureScreenshot',{format:'jpeg',quality:88});fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,n+'.jpg'),Buffer.from(r.result.data,'base64'));console.log('shot',n)};
try{await cmd('Runtime.enable');await cmd('Page.enable');if(!process.env.HEAD)await cmd('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:1,mobile:false});await cmd('Page.navigate',{url});
 for(let i=0;i<120;i++){await wait(500);if(await ev(`!!document.querySelector('#load.gone')||/못했/.test(document.querySelector('#ld')?.textContent||'')`))break}console.log('boot:',await ev(`document.querySelector('#ld').textContent`));await wait(900);await ev(`document.body.classList.toggle('touch',${!!process.env.TOUCH})`);// 이 컴퓨터가 터치 모드여도 시험 조건이 같게
 await (await import(pathToFileURL(path.resolve(scene)))).default({ev,shot,wait,cmd})}catch(e){console.log('ERR',e)}finally{s.close();ch.kill();srv.close();setTimeout(()=>{try{fs.rmSync(prof,{recursive:true,force:true})}catch(e){}process.exit()},800)}
