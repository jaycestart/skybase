// 소스(src/*.js)와 three.js, PeerJS 를 한 장짜리 index.html 로 합친다. node build.mjs
import fs from 'fs';
let t=fs.readFileSync('vendor/three.module.min.js','utf8');
const i=t.lastIndexOf('export{');const ex=t.slice(i+7,t.lastIndexOf('}'));
const obj=ex.split(',').map(s=>{const [a,b]=s.trim().split(/\s+as\s+/);return `${b||a}:${a}`}).join(',');
t=`const THREE=(()=>{${t.slice(0,i)};return{${obj}}})();`;
const src=fs.readdirSync('src').filter(f=>f.endsWith('.js')).sort().map(f=>`// ---- ${f}\n`+fs.readFileSync('src/'+f,'utf8')).join('\n');
const html=fs.readFileSync('src/template.html','utf8').replace('/*STYLE*/',()=>fs.readFileSync('src/style.css','utf8'))
 .replace('/*GAME*/',()=>(fs.readFileSync('vendor/peerjs.min.js','utf8').replace(/\/\/# sourceMappingURL.*/,'')+'\n;'+t+'\n(()=>{"use strict";\n'+src+'\n})();').replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('index.html',html);console.log('index.html',(html.length/1024|0)+'KB');
