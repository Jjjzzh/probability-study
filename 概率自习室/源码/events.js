function draw(y=0){
 const oldY=window.scrollY,view=ui.screen;
 let body;
 switch(view){
 case 'home':body=home();break;
 case 'bank':body=bank();break;
 case 'review':body=review();break;
 case 'stats':body=stats();break;
 case 'session':body=session();break;
 case 'report':body=report();break;
 case 'read':body=reader();break;
 case 'guide':body=guidePage();break;
 case 'pairs':body=pairsPage();break;
 case 'calc':body=calculator();break;
 case 'tools':body=toolsPage();break;
 default:ui.screen='home';body=home();
 }
 document.body.classList.toggle('in-session',ui.screen==='session');
 root.innerHTML=ui.screen==='session'?body:navigation()+body+navigation(true);
 hydrate(root);
 if(ui.screen==='calc')evalCalc();
 window.scrollTo(0,y==='stay'?oldY:y);
 if(ui.screen==='session'){
   const r=current(),a=$('.question-side .here');
   if(a){const container=a.closest('.answer-grid');if(container)container.scrollTop=Math.max(0,a.offsetTop-container.clientHeight/2)}
   if(r&&r.a[r.ids[r.idx]])$('#root').classList.add('answered');else $('#root').classList.remove('answered');
 }
}
function refreshList(){
 const el=$('#results');if(el){el.innerHTML=results();hydrate(el)}
}
function pageBank(group,opts={}){
 jump(Object.assign({screen:'bank',group:+group||0,filter:'all',topicTag:'',count:36,text:''},opts));
}
function openSearch(){
 if(ui.screen!=='bank')pageBank(0);else{Object.assign(ui,{group:0,filter:'all',topicTag:'',text:'',count:36});draw()}
 $('#find').focus();$('#find').select();
}
function flag(){
 const r=current(),k=r.ids[r.idx];if(r.flags[k])delete r.flags[k];else r.flags[k]=true;
 save();draw('stay');
}
function onAction(a,v,el){
 const r=current(),k=r&&r.ids[r.idx],view=ui.screen;
 switch(a){
 case 'tab':if(pages.some(t=>t[0]===v))mainTab(v);break;
 case 'back':goBack();break;
 case 'search':openSearch();break;
 case 'dismiss':case 'close':closeModal();break;
 case 'settings':showSettings();break;
 case 'about':about();break;
 case 'size':
 dialog('题目字号',seg([[0,'小'],[1,'标准'],[2,'大']],'font',S.pref.size,'full')+'<p class="subnote">应用于题干、选项与解析中的文字和公式。</p>','font','compact');break;
 case 'font':case 'theme':case 'goal':case 'toggle-shuffle':{
   const sm=layer==='settings',old=$('#modal .dialog-content').scrollTop;
   if(a==='goal')S.pref.goal=+v;if(a==='font')S.pref.size=+v;if(a==='theme')S.pref.theme=v;if(a==='toggle-shuffle')S.pref.shuffle=!S.pref.shuffle;
   save();theme();if(view!=='session')draw('stay');else measureMath();
   if(sm){showSettings();$('#modal .dialog-content').scrollTop=old}else closeModal();break;
 }
 case 'style':S.pref.style=v;save();ui.count=36;ui.filter='all';draw('stay');break;
 case 'tags':selectTags();break;
 case 'pick-tag':closeModal();ui.topicTag=v;ui.count=36;draw();break;
 case 'topic':pageBank(v);break;
 case 'review':mainTab('review',{review:v});break;
 case 'review-switch':Object.assign(ui,{review:v,text:'',filter:'all',count:36,topicTag:''});draw('stay');break;
 case 'more':ui.count+=36;refreshList();break;
 case 'clear':ui.filter='all';ui.topicTag='';ui.text='';ui.count=36;draw();break;
 case 'read':read(v);break;
 case 'read-sibling':readerCount=Q[v].steps.length;ui.readId=v;draw();break;
 case 'single':newRun([v],quick(v)?'小问速练':'原题自测');break;
 case 'quick-start':newRun(Q[v].units,'小问速练');break;
 case 'pick':{
  const arr=matching(),ix=arr.indexOf(v);
  if(ix>=0)newRun(arr.slice(ix),view==='review'?reviewLabels[ui.review]:ui.group?G[ui.group-1].name:'题库练习');
  break;
 }
 case 'order':newRun(units(),'顺序练习');break;
 case 'random':newRun(shuffled(units()).slice(0,10),'随机练习');break;
 case 'today':newRun(todaySet(),'今日练习');break;
 case 'resume':resume(v);break;
 case 'filtered':case 'shuffle-filter':{
  const ids=matching(),title=view==='review'?reviewLabels[ui.review]:ui.group?G[ui.group-1].name:ui.topicTag||'题库练习';
  newRun(a==='filtered'?ids:shuffled(ids),title);break;
 }
 case 'custom':case 'exam':custom(a==='exam');break;
 case 'custom-style':customStyle=v;custom(false,false);break;
 case 'custom-mode':customMode=v;custom(false,false);break;
 case 'start-custom':launchCustom();break;
 case 'tools':case 'guide':case 'calc':case 'pairs':jump({screen:a,pairFilter:''});break;
 case 'calc-what':calc.what=v;draw('stay');break;
 case 'calc-eg':setCalc(v,true);break;
 case 'calc-reset':setCalc(calc.type);break;
 case 'calc-eval':evalCalc();break;
 case 'start-pair':newRun(DB.pairs[+v].ids,'对照练习 '+num(+v+1));break;
 case 'leave':leaveRun();break;
 case 'option':pickIndex(+v);break;
 case 'unknown':commit(-1);break;
 case 'hint':hintOpen=!hintOpen;draw('stay');if(hintOpen)reveal($('.hintbox'),'nearest');break;
 case 'flag':flag();break;
 case 'sketch':openSketch();break;
 case 'pen':drawing.set(v);$$('.pen',modal).forEach(b=>b.classList.toggle('sel',b===el));break;
 case 'undo':drawing.undo();break;
 case 'clear-sketch':drawing.clear();break;
 case 'figure':showFigure(v);break;
 case 'zoom':zoomBy(+v);break;
 case 'show-self':r.revealed[k]=true;answerDetail=1;save();draw('stay');reveal($('.finalbox'));break;
 case 'rate-wrong':case 'rate-ok':commit(a==='rate-ok'?0:-1,a==='rate-ok');break;
 case 'read-count':case 'steps':showSteps(+v,a==='read-count');break;
 case 'part-steps':{
  const u=U[k];if(!u)break;
  answerDetail=u.at+1;draw('stay');
  reveal($('#step-'+u.at));break;
 }
 case 'unit-jump':{
  const u=U[v],m=Q[u.q].steps.length;
  if(view==='read')readerCount=m;else answerDetail=m;
  draw('stay');reveal($('#step-'+u.at));break;
 }
 case 'sheet':dialog('答题卡',sheet(r),'sheet');{
   const cell=$('#modal .here');if(cell){const container=cell.closest('.answer-grid');container.scrollTop=Math.max(0,cell.offsetTop-container.clientHeight/2)}
 }break;
 case 'goto':goIndex(+v);break;
 case 'first-missing':case 'first-flag':{
  const test=id=>a==='first-missing'?!r.a[id]:r.flags[id];
  let index=r.ids.findIndex((id,i)=>i>r.idx&&test(id));
  if(index<0)index=r.ids.findIndex(test);
  if(index>=0)goIndex(index);break;
 }
 case 'next':if(r.idx===r.ids.length-1)finishAsk();else goIndex(r.idx+1);break;
 case 'prev':goIndex(r.idx-1);break;
 case 'finish':finishAsk();break;
 case 'confirm-finish':finishRun();break;
 case 'mark':{
  const ref=mutable(v);ref.mark=!ref.mark;save();draw('stay');toast(ref.mark?'已收藏':'已取消收藏');break;
 }
 case 'note':noteModal(v);break;
 case 'save-note':{
  const ref=mutable(v);ref.note=$('#note-text').value.trim();
  closeModal();save();draw('stay');toast(ref.note?'已保存笔记':'已清除笔记');break;
 }
 case 'report':peek='';jump({screen:'report',rKey:+v});break;
 case 'review-answer':{
 const reportRun=S.history.find(h=>h.key===ui.rKey);peek=reportRun.ids[+v];draw('stay');reveal($('#reviewAnswer'));break;
 }
 case 'again':case 'redo':case 'remaining':{
 const prevRun=S.history.find(h=>h.key===ui.rKey);
 if(!prevRun)break;
 const list=prevRun.ids.filter(id=>a==='again'||(a==='redo'?prevRun.a[id]&&!prevRun.a[id].ok:!prevRun.a[id]));
 newRun(list,a==='again'?prevRun.title:a==='redo'?'错题重练':'未答题练习',a==='again'?prevRun.limit/60000:0);break;
 }
 case 'export':exportState();break;
 case 'import':if(isAndroid)window.StudyAndroid.restore();else{$('#backup-file').value='';$('#backup-file').click()}break;
 case 'import-confirm':if(pendingData&&replaceState(pendingData))toast('已导入学习记录');break;
 case 'reset-ask':
 dialog('清空本机记录',`<p class="dialog-desc">清空后将移除本机的答题记录、收藏、笔记和未完成的练习。建议先导出备份。此操作无法撤销。</p><div class="dialog-actions">${btn('settings','取消','','btn soft')+btn('reset-confirm','确定清空','','btn destructive')}</div>`,'reset','compact');break;
 case 'reset-confirm':if(replaceState(defaults()))toast('本机记录已清空');break;
 default:throw new Error('未识别的操作 '+a);
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest&&e.target.closest('[data-act]');
 if(!el||el.disabled)return;
 if(el.dataset.act==='dismiss'&&e.target!==el)return;
 if(layer&&!modal.contains(el))return;
 e.preventDefault();onAction(el.dataset.act,el.dataset.v||'',el);
});
document.addEventListener('focusout',e=>{if(e.target.id==='draft')save()});
document.addEventListener('toggle',e=>{if(e.target.id==='originalFold'&&e.target.isConnected)origOpen=e.target.open;if(e.target.open)measureMath(e.target)},true);
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='find'){ui.text=el.value;ui.count=36;refreshList()}
 if(el.id==='tagSearch')$$('[data-act="pick-tag"]',modal).forEach(b=>b.hidden=!!b.dataset.v&&!b.dataset.v.includes(el.value.trim()));
 if(el.id==='draft'){const r=current();r.drafts[r.ids[r.idx]]=el.value;saveDraft()}
 if(el.id==='customN')customN=el.value;
 if(el.id==='customTime')customTime=el.value;
 if(el.hasAttribute('data-calc')){calc[el.dataset.calc]=el.value;evalCalc()}
});
document.addEventListener('change',e=>{
 const v=e.target.value;
 switch(e.target.id){
 case 'statusSelect':ui.filter=v;ui.count=36;refreshList();break;
 case 'groupSelect':ui.group=+v;ui.count=36;draw();break;
 case 'pairFilter':ui.pairFilter=v;draw();break;
 case 'customGroup':customGroup=+v;custom(false,false);break;
 case 'customFilter':customFilter=v;custom(false,false);break;
 case 'distribution':setCalc(v);break;
 }
});
$('#backup-file').addEventListener('change',e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(file.size>8*1024*1024){toast('请选择 8 MB 以内的备份文件');return}
 const reader=new FileReader();reader.onload=()=>incoming(String(reader.result));reader.onerror=()=>toast('读取文件失败，请重试');reader.readAsText(file,'utf-8');
});
document.addEventListener('keydown',e=>{
 if(e.isComposing)return;
 if(e.key==='Escape'){
   if(layer){e.preventDefault();closeModal()}
   else if(ui.screen==='session'){e.preventDefault();leaveRun()}
   else if(!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))goBack();
   return;
 }
 if(layer){
  if(e.key==='Tab'){
   const focus=$$('button:not([disabled]):not([hidden]),input:not([hidden]),select,textarea,summary',modal).filter(b=>b.offsetHeight);
   if(focus.length){const first=focus[0],last=focus[focus.length-1];
    if(e.shiftKey&&(document.activeElement===first||document.activeElement.classList.contains('dialog'))){last.focus();e.preventDefault()}
    else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}
   }
  }
  return;
 }
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!inExam()){e.preventDefault();openSearch();return}
 if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey||e.repeat||ui.screen!=='session')return;
 const r=current(),k=r.ids[r.idx],c=e.key.toLowerCase();
 if(c==='arrowright'||c==='arrowleft'){if(e.target.closest('.tablewrap,.tex.wide'))return;e.preventDefault();goIndex(r.idx+(c==='arrowright'?1:-1));return}
 if(/^[abcd1-4]$/.test(c)&&quick(k)){e.preventDefault();pickIndex('abcd1234'.indexOf(c)%4);return}
 if(c==='h'&&!inExam())onAction('hint','',null);
 if(c==='f')flag();
 if(c==='b'&&!inExam())onAction('mark',k,null);
});
function nativeBack(){if(layer){closeModal();return true}if(inExam()){leaveRun();return true}return goBack()}
window.psBack=nativeBack;
window.psRefreshTheme=theme;
window.psSave=()=>{pulse();save()};
window.psWake=()=>{runVisible=Date.now();theme();tick()};
window.psImport=incoming;window.psMessage=msg=>toast(String(msg),4000);
window.addEventListener('pagehide',()=>{pulse();save()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pulse();save()}
 else{runVisible=Date.now();tick();if(ui.screen==='home')draw('stay')}
});
window.addEventListener('resize',()=>{measureMath();if(layer)measureMath(modal)});
if(document.fonts)document.fonts.ready.then(()=>measureMath());
let lastRefresh=dateKey(),ticks=0;
setInterval(()=>{
 if(document.hidden)return;
 tick();
 if(++ticks%10===0&&ui.screen==='session'){pulse();save()}
 if(lastRefresh!==dateKey()){lastRefresh=dateKey();if(['home','review','stats'].includes(ui.screen))draw('stay')}
},1000);
const gapProbe=document.createElement('div');
gapProbe.style.cssText='display:flex;flex-direction:column;gap:1px;position:absolute;left:-1000px;top:0';
gapProbe.appendChild(document.createElement('span'));gapProbe.appendChild(document.createElement('span'));
document.body.appendChild(gapProbe);
if(gapProbe.scrollHeight!==1)document.body.classList.add('no-gap');
gapProbe.remove();
theme();
if(!offlineReadError)save();
draw();tick();
if(isAndroid&&window.StudyAndroid.ready)window.StudyAndroid.ready();
if(offlineReadError)toast('未能读取本机记录，当前为临时模式。可从设置中导入备份。',6500);
