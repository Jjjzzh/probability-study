"use strict";
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=__dirname, dest=path.resolve(base,'..'), project=path.resolve(dest,'..');
const src=(p)=>fs.readFileSync(path.resolve(base,p),'utf8').replace(/\r\n/g,'\n');
const load=(p)=>JSON.parse(src(p));
const resolve=name=>path.dirname(require.resolve(name+'/package.json'));
const assets=path.resolve(project,'题库','概率论与数理统计-2026春','图');
const imgRoot=fs.existsSync(path.join(base,'图'))?path.join(base,'图'):assets;
const katex=require('katex'), md=require('markdown-it')({html:false,linkify:false,typographer:false});
const Kdir=path.dirname(require.resolve('katex'));
const Ldir=path.dirname(require.resolve('lucide-static/package.json'));
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const img={},icons={},qs=load('questions.json'),qb={},raw={},pairs=[];
let math=0,total=0,stepCount=0;
function html(t,inline=false){
 if(!t)return '';
 const saved=[];
 const masked=t.replace(/\$\$([\s\S]*?)\$\$|\$([^$\n]+?)\$/g,(_,block,line)=>{
   const expr=(block||line).trim();
   katex.renderToString(expr,{throwOnError:true,trust:false,strict:false,displayMode:!!block});
   math++;
   return 'ZXMATHE'+(saved.push('<span class="tex'+(block?' block':'')+'">'+esc(expr)+'</span>')-1)+'XZ';
 });
 assert(!masked.includes('$'),'Unclosed formula in '+masked);
 const h=(inline?md.renderInline(masked):md.render(masked)).trim()
 .replace(/ZXMATHE(\d+)XZ/g,(_,i)=>saved[+i])
 .replace(/<img src="([^"]+)" alt="([^"]*)"\s*\/?>/g,(_,s,a)=>{
   const f=decodeURIComponent(s).split('/').pop();
   assert(/^\d\d-\d\d\.png$/.test(f),s);
   img[f]='data:image/png;base64,'+fs.readFileSync(path.join(imgRoot,f)).toString('base64');
   return `<button class="figure" data-act="figure" data-v="${f}" aria-label="放大配图"><img data-pic="${f}" alt="${a}"><span>点按放大</span></button>`;
 })
 .replace(/<table>/g,'<div class="tablewrap" tabindex="0"><table>').replace(/<\/table>/g,'</table></div>')
 .replace(/<a href="([^"]*)">/g,(_,href)=>{
    let m=href.match(/PS26-(\d\d-\d\d)\.md/);
    if(m)return '<a href="#read-'+m[1]+'" data-act="read" data-v="'+m[1]+'">';
    if(href==='#contrast')return '<a href="#pairs" data-act="pairs">';
    throw new Error(href);
 });
 assert(!/ZXMATHE|\*\*|@T|@F|�/.test(h),'Bad markup '+h.slice(0,75));
 return h;
}
for(const f of fs.readdirSync(path.join(base,'速练')).filter(s=>s.endsWith('.txt')).sort()){
 let id;
 for(const l of src('速练/'+f).split('\n').map(x=>x.trim()).filter(Boolean)){
   if(/^@\d\d-\d\d$/.test(l)){
     id=l.slice(1);assert(!(id in raw),id);raw[id]=[];continue;
   }
   const a=l.split(' || ');assert.equal(a.length,6,id);assert(a.every(v=>v&&v===v.trim()));assert.equal(new Set(a.slice(1,5)).size,4,id);
   raw[id].push(a);
 }
}
const uu={};
for(const q of qs){
 const id=q.id.slice(5);
 assert(!qb[id]);assert.equal(raw[id].length,q.units.length,id);
 const steps=[];let pos=0;
 for(const part of q.sol.split('\n\n')){
   const last=steps[steps.length-1];
   if(last && !q.units.some(u=>u.start===pos) && (/^(\$\$|\||!\[)/.test(part)||/(，|得|为|如下|于是|所以|得到|满足)$/.test(last.t)))last.t+='\n\n'+part;
   else steps.push({t:part,pos});
   pos+=part.length+2;
 }
 assert.equal(steps.map(s=>s.t).join('\n\n'),q.sol);
 stepCount+=steps.length;
 const ids=[];
 q.units.forEach((u,i)=>{
   const key=id+'.'+(i+1),a=raw[id][i],at=steps.findIndex(s=>s.pos===u.start);
   assert(at>=0,key);
   const end=i+1<q.units.length?steps.findIndex(s=>s.pos===q.units[i+1].start):steps.length;
   assert(end>at,key);
   let p=a[0];
   for(const [token,begin] of [['@T','|'],['@F','![']])if(p.includes(token)){
     const block=q.prompt.split('\n\n').find(v=>v.startsWith(begin));
     assert(block,id+' missing '+token);p=p.replace(token,'\n\n'+block);
   }
   uu[key]={id:key,q:id,name:u.name,label:u.label,star:u.star,at,end,prompt:html(p),options:a.slice(1,5).map(v=>html(v,true)),why:html(a[5],true)};
   ids.push(key);total++;
 });
 qb[id]={id,i:q.i,p:q.p,no:q.no,section:q.section,topic:q.topic,name:q.name,star:q.star,tags:q.tags,
   prompt:html(q.prompt),hint:html(q.hint,true),answer:html(q.ans,true),check:html(q.check,true),
   steps:steps.map(s=>html(s.t)),units:ids,related:[]};
}
for(const ln of src('compare.txt').trim().split(/\n/)){
 const [keys,txt]=ln.split(' | '); const ids=keys.split(' ');
 assert(ids.every(k=>k in qb));const n=pairs.length;
 pairs.push({ids,txt:html(txt,true)});for(const k of ids)qb[k].related.push(n);
}
assert(Object.values(qb).every(q=>q.related.length));
assert.equal(Object.keys(raw).length,115);assert.equal(qs.length,115);assert.equal(total,199);
assert.equal(Object.keys(img).length,20);assert.equal(pairs.length,60);
const guide=html(src('method.txt'));
const katexcss=src(path.join(Kdir,'katex.min.css')).replace(/src:url\(fonts\/([^()]+\.woff2)\) format\("woff2"\)[^}]+/g,(_,f)=>{
 const buf=fs.readFileSync(path.join(Kdir,'fonts',f)).toString('base64');
 return 'src:url(data:font/woff2;base64,'+buf+') format("woff2")';
});
assert(!katexcss.includes('url(fonts/'));
let fontLic=fs.existsSync(path.join(base,'字体授权.txt'))?src('字体授权.txt'):'';
const licenses=[['KaTeX',src(path.join(Kdir,'..','LICENSE'))],['Lucide',src(path.join(Ldir,'LICENSE'))],['KaTeX fonts',fontLic]];
console.log({questions:qs.length,units:total,math,stepCount,figures:Object.keys(img).length,pairs:pairs.length});
if(process.argv.includes('--check'))process.exit(0);
for(const name of new Set(src('icons.txt').trim().split(/\s+/))){
 const svg=src(path.join(Ldir,'icons',name+'.svg'));
 icons[name]=svg.split(/<svg[^>]+>/)[1].split('</svg>')[0].trim().replace(/\n\s*/g,'');
}
const data={qb,uu,pairs,img,icons,guide,licenses};
const script=['core.js','home.js','practice.js','tools.js','events.js'].map(s=>src(s)).join('\n');
new Function('DB',script);
const logo=src("brand.svg");
// Older system WebViews understand grid-gap and plain pixel paddings.
const css=src('app.css')
 .replace(/([{;])gap:([^;\n}]+)/g,'$1grid-gap:$2;gap:$2')
 .replace(/(padding(?:-top|-bottom)?|height|bottom):([^;\n}]*env\(safe-area-inset-(?:top|bottom)\)[^;\n}]*)/g,(_,prop,value)=>
    prop+':'+value.replace(/env\(safe-area-inset-(?:top|bottom)\)/g,'0px')+';'+prop+':'+value)
 .replace(/font-size:clamp\(([\d.]+px),/g,'font-size:$1;font-size:clamp($1,')
 .replace('max-height:clamp(','max-height:42vh;max-height:clamp(')
 .replace('max-height:min(','max-height:88vh;max-height:min(')
 .replace('max-width:min(','max-width:90vw;max-width:min(');
const favicon='data:image/svg+xml;base64,'+Buffer.from(logo).toString('base64');
const ka=src(path.join(Kdir,'katex.min.js')).replace(/<\/script/ig,'<\\/script');
const contents=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; object-src 'none'; form-action 'none'">
<meta name="theme-color" content="#f7f8fc">
<meta name="color-scheme" content="light dark">
<link rel="icon" type="image/svg+xml" href="${favicon}">
<title>概率自习室 · 概率论与数理统计</title>
<style>${katexcss}\n${css}</style></head>
<body>
<div id="root"><div class="boot" role="status">${logo}<b>概率自习室</b><span id="boot-text">正在加载离线题库…</span></div></div><div id="modal"></div><div id="toasts" role="status" aria-live="polite"></div>
<template id="brand">${logo}</template>
<template id="hero">${src('hero.svg')}</template>
<input type="file" id="backup-file" accept=".json,application/json,text/plain" hidden>
<noscript>请使用启用 JavaScript 的浏览器打开概率自习室。</noscript>
<script>setTimeout(function(){var el=document.getElementById("boot-text");if(el)el.textContent="题库暂未载入。请用支持 JavaScript 的新版浏览器打开，或更新系统 WebView 后重试。"},12000);</script>
<script>${ka}</script>
<script>(function(DB){"use strict";\n${script}\n})(${json(data)});</script></body></html>`;
const target=path.resolve(dest,'概率自习室.html');fs.writeFileSync(target,contents);
console.log('Wrote',target,fs.statSync(target).size);
