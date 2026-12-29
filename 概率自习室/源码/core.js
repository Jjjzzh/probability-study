const Q=DB.qb,U=DB.uu,qids=Object.keys(Q),uids=Object.keys(U),allids=uids.concat(qids);
const $=s=>document.querySelector(s),$$=(s,ctx=document)=>Array.from(ctx.querySelectorAll(s));
const root=$('#root'),modal=$('#modal'),toasts=$('#toasts');
const KEY='prob-study-v1',num=n=>String(n).padStart(2,'0');
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const valid=k=>typeof k==='string'&&(has(Q,k)||has(U,k));
const qOf=k=>has(Q,k)?Q[k]:Q[U[k].q],quick=k=>has(U,k),titleOf=k=>quick(k)?U[k].name:Q[k].name;
const fullLabel=k=>{const q=qOf(k);return '原书第 '+q.p+' 页 · 第 '+q.no+' 题'+(quick(k)&&U[k].label?'（'+U[k].label+'）':'')};
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pc=(a,b)=>b?Math.round(a/b*100):0;
const pct=(a,b)=>b?pc(a,b)+'%':'—';
const dateKey=(date=new Date())=>date.getFullYear()+'-'+num(date.getMonth()+1)+'-'+num(date.getDate());
function shiftDay(n=0,base=new Date()){const t=new Date(base);t.setDate(t.getDate()+n);return dateKey(t)}
function shortTime(now){const t=new Date(now);return (t.getMonth()+1)+'月'+t.getDate()+'日 '+num(t.getHours())+':'+num(t.getMinutes())}
function clock(ms){const t=Math.max(0,Math.ceil(ms/1000));return num(Math.floor(t/60))+':'+num(t%60)}
function I(n,size=20,c=''){if(!n)return '';if(!DB.icons[n])throw Error('Missing icon '+n);
return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" class="icon ${c}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${DB.icons[n]}</svg>`}
function btn(a,lab,i='',cls='btn',v='',attr=''){return `<button type="button" data-act="${a}" data-v="${esc(v)}" class="${cls}" ${attr}>${I(i,18)}${lab}</button>`}
function ib(a,lab,i,v='',cls='',size=20){return btn(a,I(i,size),'','ib '+cls,v,'title="'+esc(lab)+'" aria-label="'+esc(lab)+'"')}
function tag(l,c=''){return `<span class="tag ${c}">${l}</span>`}
function bar(x,y,c=''){return `<div class="linebar ${c}"><i style="width:${y?100*x/y:0}%"></i></div>`}
const GR=['随机事件与概率','古典概型与条件概率','独立性与贝叶斯公式','离散型随机变量','分布函数与连续型变量','随机变量函数的分布','联合分布与边缘分布','条件分布与独立性','二维随机变量函数的分布','数学期望','方差','协方差与相关系数','大数定律与中心极限定理','数理统计基本概念','参数估计','假设检验'];
const G=GR.map((name,j)=>{
 const id=j+1,qs=qids.filter(k=>Q[k].i===id),q=Q[qs[0]],last=Q[qs[qs.length-1]];
 return {name,id,qs,us:qs.reduce((a,k)=>a.concat(Q[k].units),[]),section:q.section,topic:q.topic,
  range:q.p===last.p?String(q.p):q.p+'–'+last.p};
});
const isAndroid=!!window.StudyAndroid;
const defaults=()=>({app:KEY,version:1,pref:{goal:10,theme:'auto',size:1,style:'fast',shuffle:true},rec:{},days:{},sessions:[],history:[],recent:[]});
let S=defaults(),noStore=false,offlineReadError=false;
function checkedState(s){
 if(!s||s.app!==KEY||s.version!==1||!s.pref||!s.rec||!s.days||!Array.isArray(s.sessions)||!Array.isArray(s.history)||!Array.isArray(s.recent))throw Error('请选择概率自习室导出的 JSON 备份');
 const t=defaults(),p=s.pref;
 if(!['light','auto','dark'].includes(p.theme)||![0,1,2].includes(p.size)||!['fast','orig'].includes(p.style)||!Number.isInteger(p.goal)||p.goal<1||p.goal>199)throw Error('备份中的偏好设置无效');
 t.pref={goal:p.goal,theme:p.theme,size:p.size,style:p.style,shuffle:p.shuffle!==false};
 const natural=n=>Number.isSafeInteger(n)&&n>=0;
 const safeDate=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k);
 const error=()=>{throw Error('备份数据不完整，原记录已保留')};
 for(const k of Object.keys(s.rec)){
   const r=s.rec[k];
   if(!valid(k)||!r||!['tries','ok','run','miss','at'].every(n=>natural(r[n]))||r.ok>r.tries||typeof r.note!=='string'||r.note.length>5000||r.due&&!safeDate(r.due))error();
   t.rec[k]={tries:r.tries,ok:r.ok,run:r.run,miss:r.miss,at:r.at,wrong:!!r.wrong,due:r.due||'',note:r.note,mark:!!r.mark,flag:!!r.flag,last:!!r.last};
 }
 for(const k of Object.keys(s.days)){
   const d=s.days[k];if(!safeDate(k)||!d||!['n','hit','orig','master'].every(n=>natural(d[n]))||d.hit>d.n||d.master>d.orig)error();
   t.days[k]={n:d.n,hit:d.hit,orig:d.orig,master:d.master};
 }
 const validRun=(a,i)=>{
   if(!a||!natural(a.key)||!['free','exam'].includes(a.mode)||typeof a.title!=='string'||a.title.length>240||!Array.isArray(a.ids)||a.ids.length<1||a.ids.length>allids.length||!a.ids.every(valid)||new Set(a.ids).size!==a.ids.length||!natural(a.start)||!natural(a.limit)||!natural(a.idx)||a.idx>=a.ids.length||!a.a||!a.orders||!a.flags)error();
   if(a.mode==='exam'&&(!a.limit||!a.ids.every(quick)))error();
   const m={key:a.key,mode:a.mode,title:a.title,ids:a.ids,start:a.start,limit:a.limit,idx:a.idx,a:{},orders:{},flags:{},drafts:{},revealed:{},spent:natural(a.spent)?a.spent:0,finished:i&&natural(a.finished)?a.finished:0};
   for(const k of m.ids){
    const r=a.a[k];
    if(r){if(!Number.isInteger(r.pick)||r.pick<-1||r.pick>3||!natural(r.at))error();m.a[k]={pick:r.pick,ok:quick(k)?r.pick===0:!!r.ok,at:r.at,omit:!!r.omit}}
    if(quick(k)){
      if(!Array.isArray(a.orders[k])||a.orders[k].length!==4||[0,1,2,3].some(n=>!a.orders[k].includes(n)))error();
      m.orders[k]=a.orders[k];
    }
    if(a.flags[k])m.flags[k]=true;
    if(a.revealed&&a.revealed[k])m.revealed[k]=true;
    if(a.drafts&&typeof a.drafts[k]==='string')m.drafts[k]=a.drafts[k].slice(0,3200);
   }
   return m;
 };
 t.sessions=s.sessions.slice(0,10).map(a=>validRun(a,false));
 t.history=s.history.slice(0,35).map(a=>validRun(a,true));
 t.recent=s.recent.filter(valid).slice(0,100);
 return t;
}
const nativeStore=isAndroid&&typeof window.StudyAndroid.saveState==='function'&&typeof window.StudyAndroid.loadState==='function';
let migrateWebData=false;
try{
 let str=nativeStore?window.StudyAndroid.loadState():null;
 if(!str){str=localStorage.getItem(KEY);migrateWebData=nativeStore&&!!str}
 if(str)S=checkedState(JSON.parse(str))
}catch(e){offlineReadError=true}
let lastAlert=false,draftTimer=0;
function saveDraft(){
 if(!nativeStore){save();return}
 clearTimeout(draftTimer);draftTimer=setTimeout(save,200);
}
function save(){
 clearTimeout(draftTimer);
 try{
  if(offlineReadError)throw Error('read failed');
  const raw=JSON.stringify(S);
  if(nativeStore){
   if(!window.StudyAndroid.saveState(raw))throw Error('native storage failed');
   if(migrateWebData){try{localStorage.removeItem(KEY)}catch(e){}migrateWebData=false}
  }else localStorage.setItem(KEY,raw);
  noStore=false;return true;
 }
 catch(e){noStore=true;if(!lastAlert){lastAlert=true;toast('本机存储不可用，离开前请到设置导出记录',6000)}return false}
}
const emptyRec=()=>({tries:0,ok:0,run:0,miss:0,at:0,wrong:false,due:'',note:'',mark:false,flag:false,last:false});
const rec=k=>S.rec[k]||emptyRec();
function mutable(k){if(!valid(k))throw Error('Invalid question');if(!S.rec[k])S.rec[k]=emptyRec();return S.rec[k]}
function day(key=dateKey()){return S.days[key]||{n:0,hit:0,orig:0,master:0}}
function grade(k,ok,when=Date.now()){
 const r=mutable(k),key=dateKey(new Date(when)),d=S.days[key]=day(key);
 r.at=when;r.tries++;r.last=ok;
 if(ok){r.ok++;r.run++;if(r.run>=2)r.wrong=false}
 else{r.wrong=true;r.miss++;r.run=0}
 r.due=shiftDay([0,1,3,7,14,30][Math.min(5,r.run)],new Date(when));
 if(quick(k)){d.n++;d.hit+=ok?1:0}else{d.orig++;d.master+=ok?1:0}
 S.recent=[k].concat(S.recent.filter(a=>a!==k)).slice(0,100);
}
const practiced=ids=>ids.filter(k=>rec(k).tries>0).length;
const isDue=k=>!!rec(k).due&&rec(k).due<=dateKey();
function shuffled(src){
 const a=src.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function fixedOrder(k){
 let seed=(uids.indexOf(k)+23)*11311,order=[0,1,2,3];
 for(let i=3;i>0;i--){seed=seed*48271%2147483647;const j=Math.floor((i+1)*seed/2147483647);[order[i],order[j]]=[order[j],order[i]]}
 return order;
}
const units=()=>S.pref.style==='fast'?uids:qids;
const groupIds=(g,sty=S.pref.style)=>sty==='fast'?g.us:g.qs;
function todaySet(){
 const n=Math.min(S.pref.goal,units().length),set=units(),fresh=set.filter(k=>!rec(k).tries);
 const due=set.filter(isDue).sort((a,b)=>rec(a).at-rec(b).at);
 const spare=set.filter(k=>rec(k).tries&&!isDue(k)).sort((a,b)=>rec(a).at-rec(b).at);
 const selected=due.slice(0,fresh.length?Math.ceil(n*.5):n);
 return selected.concat(fresh,due.slice(selected.length),spare).slice(0,n);
}
function totalStats(){return Object.values(S.days).reduce((t,d)=>({n:t.n+d.n,hit:t.hit+d.hit,orig:t.orig+d.orig,master:t.master+d.master}),day(''))}
function listFor(type){
 let arr=allids;
 if(type==='recent')return S.recent;
 if(type==='due')return arr.filter(isDue).sort((a,b)=>rec(a).due.localeCompare(rec(b).due)||rec(a).at-rec(b).at);
 if(type==='wrong')arr=arr.filter(k=>rec(k).wrong);
 else if(type==='mark')arr=arr.filter(k=>rec(k).mark);
 else if(type==='note')arr=arr.filter(k=>!!rec(k).note);
 else if(type==='star')return units().filter(k=>quick(k)?U[k].star:Q[k].star);
 return arr.sort((a,b)=>rec(b).at-rec(a).at);
}
const ui={screen:'home',group:0,filter:'all',text:'',count:36,review:'wrong',source:'',readId:'',rKey:0,pairFilter:'',topicTag:''};
let prev=[],popActive=false,layer='',dialogFocus=null,lastFocus=null,drawing=null;
let viewClock=Date.now(),sessionKey=0,answerDetail=0,noticeTimer=0;
const media=window.matchMedia('(prefers-color-scheme: dark)');
function theme(){
 const dark=S.pref.theme==='dark'||S.pref.theme==='auto'&&(isAndroid?window.StudyAndroid.darkSystem():media.matches);
 if(isAndroid)window.StudyAndroid.tint(dark);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.documentElement.dataset.size=String(S.pref.size);
 $('meta[name="theme-color"]').content=dark?'#131629':'#f6f7fc';
}
if(media.addEventListener)media.addEventListener('change',theme);else if(media.addListener)media.addListener(theme);
function toast(msg,d=2300){clearTimeout(noticeTimer);toasts.textContent=msg;toasts.classList.add('on');noticeTimer=setTimeout(()=>toasts.classList.remove('on'),d)}
const mathCache=new Map();
function hydrate(ctx=root){
 $$('.tex:not([data-done])',ctx).forEach(el=>{
  const tex=el.textContent,block=el.classList.contains('block'),key=(block?'b:':'i:')+tex;
  if(!mathCache.has(key)){
   if(mathCache.size>650)mathCache.clear();
   mathCache.set(key,katex.renderToString(tex,{displayMode:block,trust:false,strict:false,throwOnError:true}));
  }
  el.innerHTML=mathCache.get(key);el.dataset.done='1';
  const next=el.nextSibling;
  if(!block&&next&&next.nodeType===3&&/^[。，、？！：）]/.test(next.nodeValue)){
   el.appendChild(document.createTextNode(next.nodeValue[0]));
   next.nodeValue=next.nodeValue.slice(1);
  }
 });
 $$('[data-pic]',ctx).forEach(el=>{if(!el.hasAttribute('src'))el.src=DB.img[el.dataset.pic]});
 requestAnimationFrame(()=>measureMath(ctx));
}
function measureMath(ctx=root){
 if(!ctx.isConnected)return;
 const widths=$$('.tex,.tablewrap',ctx).map(el=>[el,el.clientWidth,el.scrollWidth]);
 for(const [el,width,needed] of widths){
  if(!width)continue;
  const wide=needed>width+4;
  el.classList.toggle('wide',wide);
  if(wide){el.setAttribute('title','左右滑动可查看完整内容');el.tabIndex=0}
  else{el.removeAttribute('title');if(el.classList.contains('tex'))el.removeAttribute('tabindex')}
 }
}
function track(){try{if(!popActive&&!isAndroid&&(ui.screen!=='home'||layer)){history.pushState({ps26:true},'',location.href);popActive=true}}catch(e){}}
function jump(target,hold=true){
 if(layer)closeModal();
 if(ui.screen==='session')pulse();
 if(hold)prev.push({ui:Object.assign({},ui),y:window.scrollY,detail:{readerCount,peek,answerDetail,origOpen,hintOpen}});
 if(prev.length>30)prev.shift();
 if(target.screen==='session')resetQuestion();
 if(target.screen==='read')readerCount=qOf(target.readId).steps.length;
 Object.assign(ui,target);track();draw();
}
function mainTab(tab,extra={}){
 if(layer)closeModal();if(ui.screen==='session')pulse();
 prev=[];Object.assign(ui,{screen:tab,text:'',group:0,topicTag:'',filter:'all',count:36,review:'wrong'},extra);track();draw();
}
function goBack(){
 if(layer){closeModal();return true}
 if(ui.screen==='session')pulse();
 if(prev.length){
   const p=prev.pop();Object.assign(ui,p.ui);
   if(ui.screen==='session'&&!S.sessions.find(s=>s.key===ui.rKey))return mainTab('home'),true;
   if(p.detail)({readerCount,peek,answerDetail,origOpen,hintOpen}=p.detail);
   if(ui.screen==='session'){sessionKey=ui.rKey;runVisible=Date.now()}
   draw(p.y);return true;
 }
 if(ui.screen!=='home'){mainTab('home');return true}
 return false;
}
window.psBack=goBack;
window.addEventListener('popstate',()=>{popActive=false;if(nativeBack())track()});
function dialog(title,body,key='',extra='',suffix=''){
 if(!layer){dialogFocus=document.activeElement;document.body.classList.add('locked')}
 layer=key||'dialog';track();
 modal.innerHTML=`<div class="scrim" data-act="dismiss"><section class="dialog ${extra}" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><header><h2>${title}</h2>${suffix}${ib('close','关闭','x')}</header><div class="dialog-content">${body}</div></section></div>`;
 hydrate(modal);const target=$('#modal .dialog');target.focus({preventScroll:true});
}
function closeModal(){
 if(!layer)return;
 if(layer==='sketch')finishSketch();
 layer='';modal.innerHTML='';document.body.classList.remove('locked');
 if(dialogFocus&&dialogFocus.isConnected)dialogFocus.focus({preventScroll:true});dialogFocus=null;
}
function blank(icon,title,text,cta=''){return `<div class="empty"><span class="bigicon">${I(icon,32)}</span><h3>${title}</h3><p>${text}</p>${cta}</div>`}
function paneTitle(text,trail='',sub=''){return `<div class="pane-title"><div><h1>${text}</h1>${sub?'<p>'+sub+'</p>':''}</div>${trail}</div>`}
function sectionTitle(t,right=''){return `<div class="sec-title"><h2>${t}</h2>${right}</div>`}
function seg(items,key,value,cls=''){
 return `<div class="segment ${cls}">${items.map(([v,lab])=>btn(key,lab,'',String(value)===String(v)?'sel':'',v,'aria-pressed="'+(String(value)===String(v))+'"')).join('')}</div>`;
}
function styleToggle(){return seg([['fast','小问速练'],['orig','原题自测']],'style',S.pref.style)}
function badge(k){return (quick(k)?U[k].star:Q[k].star)?tag(I('star',12)+' 加星','gold'):''}
function markBtn(k){
 const on=rec(k).mark;
 return ib('mark',on?'取消收藏':'收藏','bookmark',k,on?'marked':'');
}
function noteBtn(k){return ib('note',rec(k).note?'编辑笔记':'写笔记','notebook-pen',k,rec(k).note?'noted':'')}
function backHead(label,extra=''){return `<div class="backhead">${btn('back',label,'arrow-left','backlink')}<div class="row">${extra}</div></div>`}
function current(){return S.sessions.find(a=>a.key===ui.rKey)}
function inExam(){const a=current();return ui.screen==='session'&&a&&a.mode==='exam'}
function lockExam(){return S.sessions.find(a=>a.mode==='exam')}
function fontAction(){return ib('size','调整字号','type')}
