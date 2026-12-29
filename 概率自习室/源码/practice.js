let hintOpen=false,runVisible=0,readerCount=0,origOpen=false,peek='';
function resetQuestion(){hintOpen=false;answerDetail=0;origOpen=false;peek=''}
function pulse(){
 const t=Date.now(),r=current();
 if(r&&ui.screen==='session'&&runVisible&&r.key===sessionKey&&r.mode!=='exam'&&!document.hidden)r.spent+=Math.min(Math.max(t-runVisible,0),45000);
 runVisible=t;
}
function newRun(ids,title,minutes=0,index=0){
 if(!ids.length){toast('当前没有可练的题目');return}
 const exam=lockExam();if(exam)return resume(exam.key);
 const mode=minutes>0?'exam':'free';
 if(mode==='exam'&&ids.some(k=>!quick(k)))throw Error('测验仅支持速练');
 if(ui.screen==='session')pulse();
 const a={key:Date.now(),start:Date.now(),ids:ids.slice(),idx:index,a:{},mode,title,limit:minutes*60000,orders:{},flags:{},revealed:{},drafts:{},spent:0,finished:0};
 for(const k of ids)if(quick(k))a.orders[k]=S.pref.shuffle||minutes?shuffled([0,1,2,3]):fixedOrder(k);
 S.sessions.unshift(a);S.sessions=S.sessions.slice(0,10);save();
 jump({screen:'session',rKey:a.key},ui.screen!=='session');
}
function resume(key){
 const ix=S.sessions.findIndex(a=>a.key===+key);
 if(ix<0){toast('这轮练习已结束，请在记录里查看');return}
 const r=S.sessions.splice(ix,1)[0];S.sessions.unshift(r);save();
 jump({screen:'session',rKey:r.key},ui.screen!=='session');tick();
}
const summary=r=>{
 const scores=Object.values(r.a);
 const marked=scores.filter(v=>!v.omit).length,correct=scores.filter(v=>v.ok).length;
 return {marked,correct,miss:marked-correct,blank:r.ids.length-marked};
};
function commit(pick,self=false){
 const r=current(); if(!r)return;
 const k=r.ids[r.idx],exam=r.mode==='exam';
 if(exam&&Date.now()>=r.start+r.limit){finishRun(true);return}
 if(!exam&&r.a[k])return;
 const ok=quick(k)?pick===0:!!self;
 r.a[k]={pick,ok,at:Date.now()};
 if(!exam)grade(k,ok);
 save();draw('stay');
 if(!exam){const el=$('.feedback');if(el&&el.getBoundingClientRect().bottom>window.innerHeight-105)reveal(el,'center')}
}
function pickIndex(index){
 const r=current();if(!r)return;
 const k=r.ids[r.idx];
 if(!quick(k)||!Number.isInteger(index)||index<0||index>3)return;
 commit(r.orders[k][index]);
}
function goIndex(index){
 const r=current();if(!r||index<0||index>=r.ids.length)return;
 if(layer)closeModal();
 pulse();r.idx=index;save();resetQuestion();draw();
}
function finishAsk(){
 const r=current();if(!r)return;
 const exam=r.mode==='exam',n=r.ids.length-Object.keys(r.a).length;
 const head=exam?'确认交卷':'结束本轮练习';
 const message=exam?(n?'还有 '+n+' 题未作答，交卷后这些题记为未答并计入错题本。':'已完成所有题目，交卷后可查看成绩和逐题解析。'):(n?'还有 '+n+' 题未作答。本次报告只统计已作答的题目。':'全部题目已完成，可以查看本次练习报告。');
 if(!n&&!exam){finishRun();return}
 dialog(head,`<p class="dialog-desc">${message}</p><div class="dialog-actions">${btn(n?'first-missing':'close',n?'去未答题':'再检查一下','','btn soft')+btn('confirm-finish',exam?'交卷':'结束练习','','btn primary')}</div>`,'finish','compact');
}
function finishRun(expired=false){
 const r=current();if(!r||r.finished)return;
 pulse();closeModal();const exam=r.mode==='exam',now=Date.now();
 r.finished=exam?Math.min(now,r.start+r.limit):now;
 if(exam){
  for(const k of r.ids){
   if(!r.a[k])r.a[k]={pick:-1,ok:false,at:r.finished,omit:true};
   grade(k,r.a[k].ok,r.finished);
  }
  r.spent=Math.max(0,r.finished-r.start);
 }
 S.sessions=S.sessions.filter(t=>t.key!==r.key);
 S.history.unshift(r);S.history=S.history.slice(0,35);save();
 resetQuestion();Object.assign(ui,{screen:'report',rKey:r.key});draw();
 if(expired)toast('测验时间到，已自动交卷',3500);
}
function leaveRun(){
 if(!inExam()){goBack();return}
 dialog('测验进行中',`<p class="dialog-desc">测验按实际时间倒计时，离开应用后计时仍会继续。到时将自动交卷。</p><div class="dialog-actions">${btn('close','继续答题','','btn soft')+btn('finish','准备交卷','','btn primary')}</div>`,'leave','compact');
}
function tick(){
 const r=lockExam();if(!r)return;
 if(ui.screen!=='session'||ui.rKey!==r.key){
   prev=[];if(layer)closeModal();Object.assign(ui,{screen:'session',rKey:r.key});resetQuestion();draw();
 }
 const remaining=r.start+r.limit-Date.now();
 if(remaining<=0){finishRun(true);return}
 const timer=$('#timeLeft');if(timer){timer.textContent=clock(remaining);timer.parentElement.classList.toggle('urgent',remaining<=60000)}
}
function grid(r,isReport=false){
 const exam=r.mode==='exam'&&!isReport;
 const counts=summary(r);
 const summaryBar=exam?`<span><i class="keydot chosen"></i>已答 ${counts.marked}</span><span><i class="keydot idle"></i>未答 ${counts.blank}</span>`:
 `<span><i class="keydot yes"></i>正确 ${counts.correct}</span><span><i class="keydot no"></i>错题 ${counts.miss}</span><span><i class="keydot idle"></i>未答 ${counts.blank}</span>`;
 return `<div class="grid-legend">${summaryBar}</div><div class="answer-grid ${isReport?'report-grid':''}">${r.ids.map((k,i)=>{
  const a=r.a[k],result=a&&!a.omit?(exam?'chosen':a.ok?'yes':'no'):'idle',flag=r.flags[k];
  return btn(isReport?'review-answer':'goto',i+1,'',result+(i===r.idx&&!isReport?' here':'')+(flag?' flagged':''),i,'aria-label="第 '+(i+1)+' 题，'+(a&&!a.omit?exam?'已答':a.ok?'正确':'错题':'未答')+(flag?'，标记':'')+'"')
 }).join('')}</div>`;
}
function sheet(r){
 const exam=r.mode==='exam';
 return `<div class="sheet">${grid(r)}<div class="sheet-controls">${btn('first-missing','跳至未答题','skip-forward','textbtn','',''+(Object.keys(r.a).length===r.ids.length?'disabled':''))}${btn('first-flag','查看标记','flag','textbtn','',''+(!Object.keys(r.flags).length?'disabled':''))}</div>
 ${btn('finish',exam?'提交测验':'结束练习','check-check','btn '+(exam?'primary':'soft')+' blockbtn')}</div>`;
}
function currentBar(r,k){
 const exam=r.mode==='exam',count=Object.keys(r.a).length;
 return `<div class="session-top">
 <div class="wrap session-head">${ib('leave',exam?'离开测验':'返回并保存','arrow-left','','',22)}
 <div class="run-title"><b>${esc(r.title)}</b><small>第 ${r.idx+1} / ${r.ids.length} 题</small></div>
 <div class="spacer"></div>${exam?`<div class="timer">${I('timer',18)}<b id="timeLeft">${clock(r.limit+r.start-Date.now())}</b></div>`:markBtn(k)+noteBtn(k)}
 ${fontAction()}${ib('sheet','答题卡','layout-grid','','sheet-trigger')}</div>
 ${bar(count,r.ids.length)}</div>`;
}
function stepStack(q,count,k='',reader=false){
 const stepCount=q.steps.length,part=quick(k)?U[k]:null;
 const labels=new Map(q.units.filter(u=>U[u].label).map(u=>[U[u].at,U[u]]));
 const display=count>=stepCount;
 return `<div class="solution">
 ${sectionTitle('分步解析',`<div class="step-actions">${btn(reader?'read-count':'steps',display?'从头逐步看':'全部展开',display?'list-ordered':'chevrons-right','textbtn',display?1:stepCount)}</div>`)}
 ${part&&part.label?btn('unit-jump','定位第（'+part.label+'）问的解析','arrow-down','unit-jump textbtn',k):''}
 <div class="steps">${q.steps.slice(0,count).map((s,i)=>{
 const label=labels.get(i),highlight=part&&part.label&&i>=part.at&&i<part.end;
 return `<section class="step ${highlight?'focus-step':''}" id="step-${i}"><span>${i+1}</span><div class="rich">${label&&highlight?tag('对应小问','iris'):''}${s}</div></section>`
 }).join('')}</div>
 ${!display?btn(reader?'read-count':'steps','下一步　'+count+' / '+stepCount,'chevron-down','btn soft blockbtn',count+1):`<div id="step-${stepCount}" class="finalbox rich"><b>答案</b><div>${q.answer}</div></div><div class="reminder rich"><b>${I('check-check',18)}回头检查</b><div>${q.check}</div></div>`}
 </div>`;
}
function relatedBox(q){
 const pairs=q.related.map(i=>DB.pairs[i]);
 return `<section class="related"><h3>${I('git-compare-arrows',19)}对照练习</h3>${pairs.map(p=>`<div class="pairdesc"><p class="rich">${p.txt}</p>${p.ids.filter(k=>k!==q.id).map(k=>btn('read',k+'　'+esc(Q[k].name)+I('chevron-right',16),'','related-link',k)).join('')}</div>`).join('')}</section>`;
}
function quickOptions(k,r,locked,review=false){
 const a=r.a[k],data=U[k];
 return `<div class="options">${r.orders[k].map((n,i)=>{
   const picked=a&&a.pick===n,correct=locked&&n===0,wrong=locked&&picked&&n!==0;
   const state=correct?'right':wrong?'wrong':picked?'chosen':'';
   const end=correct?I('circle-check',20):wrong?I('circle-x',20):picked?I('circle-dot',20):'';
   return btn('option',`<span class="letter">${'ABCD'[i]}</span><span class="option-text rich">${data.options[n]}</span><span class="choice-state">${end}</span>`,'','choice '+state,i,`aria-pressed="${!!picked}" ${locked||review?'disabled':''}`);
 }).join('')}</div>`
}
function response(r,k,summaryMode=false){
 const a=r.a[k];if(!a)return '';
 const u=U[k],q=qOf(k),fast=!!u;
 const letter=fast?'ABCD'[r.orders[k].indexOf(0)]:'';
 const label=a.omit?'本题未作答':a.ok?fast?'回答正确':'已标为掌握':fast?a.pick===-1?'已加入错题本':'再想一想':'已标为需复习';
 const prefix=fast?'正确答案 '+letter:'';
 return `<section class="feedback ${a.ok?'pass':'fail'}"><h3>${I(a.ok?'circle-check':'circle-alert',20)}${label}<span>${prefix}</span></h3>
 <div class="rich">${fast?u.why:q.answer}</div>${!summaryMode&&a.ok&&rec(k).wrong?'<small>再独立答对一次，即可自动移出错题本。</small>':''}</section>`;
}
function qmeta(k,small=false){
 const q=qOf(k);return `<div class="q-meta">${tag(quick(k)?'单选题':'原题自测','iris')}${badge(k)}<span>${fullLabel(k)}</span>${small?'':`<span class="qcode">${k}</span>`}</div>`
}
function hint(q){
 return `<div class="hintbox rich"><b>${I('lightbulb',18)}先想一想</b><div>${q.hint}</div></div>`;
}
function originalFold(q){
 return `<details class="fold" id="originalFold" ${origOpen?'open':''}><summary>${I('book-open',17)}查看完整原题${I('chevron-down',16)}</summary><div class="rich">${q.prompt}</div></details>`;
}
function questionPanel(r,k){
 const u=U[k],q=qOf(k),fast=!!u,a=r.a[k],exam=r.mode==='exam',show=!exam&&!!(a||r.revealed[k]);
 const tools=`<div class="question-tools">${!exam?btn('hint',hintOpen?'收起提示':'提示','lightbulb','subbtn '+(hintOpen?'is-on':'')):''}${btn('sketch','草稿','pencil-line','subbtn')}${btn('flag',r.flags[k]?'已标记':'标记','flag','subbtn '+(r.flags[k]?'flag-on':''))}
 <span class="spacer"></span>${fast&&!a&&!exam?btn('unknown','暂时不会','','textbtn muted'):''}</div>`;
 const draft=!fast&&!a?`<div class="draft"><label for="draft">我的解答 <span>可选 · 随本轮保存</span></label><textarea id="draft" placeholder="写下思路、算式或结果，也可以在纸上演算…" rows="3" maxlength="3200">${esc(r.drafts[k]||'')}</textarea></div>`:!fast&&r.drafts[k]?`<div class="my-answer"><b>我的解答</b><p>${esc(r.drafts[k])}</p></div>`:'';
 return `<section class="panel qcard">
 ${qmeta(k)}
 <div class="stem rich">${(u||q).prompt}</div>
 ${fast?quickOptions(k,r,show):draft}
 ${tools}
 ${hintOpen&&!exam?hint(q):''}
 ${fast&&!exam?originalFold(q):''}
 ${!fast&&!show?btn('show-self','核对答案与解析','eye','btn primary blockbtn'):''}
 ${!exam&&a?response(r,k):''}
 ${!exam&&!fast&&!a&&show?`<div class="finalbox rich"><b>参考答案</b><div>${q.answer}</div></div>`:''}
 ${show?`<div class="detail-buttons">${answerDetail?btn('steps','收起解析','chevron-up','btn soft small',0):(fast&&u.label&&u.at>0?btn('part-steps','本问推导','list-ordered','btn soft small'):btn('steps','逐步提示','list-ordered','btn soft small',1))+btn('steps','完整解析','book-open','btn soft small',q.steps.length)}</div>`:''}
 ${show&&answerDetail?stepStack(q,answerDetail,k):''}
 ${show&&answerDetail>=q.steps.length?relatedBox(q):''}
 ${!exam&&rec(k).note?`<button data-act="note" data-v="${k}" class="my-note"><b>${I('notebook-pen',16)}我的笔记</b><span>${esc(rec(k).note)}</span></button>`:''}
 </section>`
}
function session(){
 const r=current();if(!r){ui.screen='home';return home()}
 const k=r.ids[r.idx],exam=r.mode==='exam',a=r.a[k],self=!quick(k),needMark=self&&r.revealed[k]&&!a;
 const last=r.idx===r.ids.length-1;
 sessionKey=r.key;runVisible=Date.now();
 return `${currentBar(r,k)}
 <main class="wrap run-body"><div class="question-col">${questionPanel(r,k)}
 <div class="run-buttons ${needMark?'ratebar':''}">${needMark?`<strong>自我评价</strong>${btn('rate-wrong','需复习','rotate-ccw','btn retry')+btn('rate-ok','已掌握','check','btn primary')}`:
 `${btn('prev','上一题','chevron-left','btn plain','',r.idx?'':'disabled')}
 ${btn('sheet',I('layout-grid',17)+' '+(r.idx+1)+' / '+r.ids.length,'','card-btn')}
 ${btn('next',(last?exam?'交卷':'结束练习':a||exam?'下一题':'先跳过')+I(last?'check-check':'chevron-right',18),'','btn primary')}`}</div>
 <div class="keyhelp">${I('keyboard',15)} ${quick(k)?'A–D 选择 · ':''}← → 切题 · ${exam?'F 标记':'H 提示 · B 收藏'}</div>
 </div><aside class="panel question-side">
 ${sectionTitle('答题卡',tag('共 '+r.ids.length+' 题'))}
 ${sheet(r)}${!exam?`<div class="topic-mini">${I('library-big',16)}${G[qOf(k).i-1].name}</div>`:''}</aside></main>`;
}
function report(){
 const r=S.history.find(a=>a.key===ui.rKey);
 if(!r)return `<main class="wrap narrow">${backHead('返回')}${blank('history','未找到这份报告','请到学习记录中选择最近完成的练习。')}</main>`;
 const s=summary(r),exam=r.mode==='exam',lab=exam?'测验得分':r.ids.every(quick)?'答题正确率':r.ids.every(k=>!quick(k))?'自评掌握率':'本轮通过率';
 const score=exam?pc(s.correct,r.ids.length)+' 分':pct(s.correct,s.marked);
 const missed=r.ids.filter(k=>r.a[k]&&!r.a[k].ok).length;
 const first=peek&&r.ids.includes(peek)?peek:'';
 return `<main class="wrap narrow report-page">${backHead('返回',btn('tab','回首页','house','textbtn','home'))}
 <section class="panel report-card"><div class="report-name">${I('award',30)}<h1>${esc(r.title)}</h1></div>
 <div class="report-score"><b>${score}</b><span>${lab}</span></div>
 <div class="report-values">${[['正确',s.correct],['错误',s.miss],['未答',s.blank],['用时',clock(r.spent)]].map(([v,n])=>`<div><b>${n}</b><span>${v}</span></div>`).join('')}</div>
 <div class="report-actions">${btn('again','再练一次','refresh-cw','btn soft')}${missed?btn('redo','重练错题 '+missed,'rotate-ccw','btn primary'):s.blank?btn('remaining','练未答题 '+s.blank,'arrow-right','btn primary'):btn('today','新一组练习','arrow-right','btn primary')}</div>
 </section>
 <section class="panel utility report-details">${sectionTitle('逐题回顾')}<p class="subnote">点击题号，查看作答和详细推导。</p>${grid(r,true)}</section>
 ${first?`<article class="panel qcard" id="reviewAnswer">
 ${qmeta(first)}<div class="stem rich">${(U[first]||Q[first]).prompt}</div>
 ${quick(first)?quickOptions(first,r,true,true):''}
 ${r.drafts[first]?'<div class="my-answer"><b>我的解答</b><p>'+esc(r.drafts[first])+'</p></div>':''}
 ${r.a[first]?response(r,first,true):'本题未答'}
 <div class="detail-buttons">${btn('read','原题与解析','book-open','btn soft',first)}${markBtn(first)+noteBtn(first)}</div></article>`:''}
 </main>`;
}
function read(k){
 if(!valid(k))return;jump({screen:'read',readId:k});
}
function reader(){
 const k=ui.readId,q=qOf(k);
 const n=readerCount&&readerCount<=q.steps.length?readerCount:q.steps.length;
 return `<main class="wrap narrow read-page">${backHead('返回',markBtn(k)+noteBtn(k)+fontAction())}
 <article class="panel qcard">
 <div class="q-meta">${tag('原题 '+q.id,'iris')}${badge(q.id)}<span>${fullLabel(q.id)} · PDF 第 ${q.p+1} 页</span></div>
 <h1>${q.name}</h1><div class="subline">${q.tags.join('　·　')}</div>
 <div class="stem rich">${q.prompt}</div>
 <div class="detail-buttons">${btn('single','原题自测','pencil-line','btn soft small',q.id)+btn('quick-start','小问速练 '+q.units.length,'zap','btn primary small',q.id)}</div>
 ${hint(q)}${stepStack(q,n,k,true)}${relatedBox(q)}
 <div class="read-nav">${navRead(q.id,-1)}${navRead(q.id,1)}</div>
 </article></main>`
}
function navRead(k,dir){
 const id=qids[qids.indexOf(k)+dir];
 if(!id)return '<span></span>';
 return btn('read-sibling',dir===1?'下一题'+I('chevron-right',17):I('chevron-left',17)+'上一题','','textbtn',id);
}
function reveal(el,block='start'){
 if(!el)return;
 el.scrollIntoView({block,behavior:'auto'});
}
function showSteps(n,reading){
 const r=current(),k=reading?ui.readId:r.ids[r.idx],q=qOf(k),old=reading?readerCount:answerDetail;
 n=clamp(+n,0,q.steps.length);
 if(reading)readerCount=n;else answerDetail=n;
 draw('stay');
 if(n===0||n===1||old<=0||n>old+1)reveal(n?$('.solution'):$('.detail-buttons'));
 else reveal($('#step-'+Math.max(0,old)));
}
