const pages=[['home','首页','house'],['bank','题库','library-big'],['review','复习','book-marked'],['stats','记录','chart-no-axes-column']];
const reviewLabels={wrong:'错题本',due:'到期复习',mark:'我的收藏',note:'我的笔记',recent:'最近练习',star:'星号难题'};
const mobile=()=>window.innerWidth<=720;
function navigation(bottom=false){
 const active=['read','calc','guide','pairs','tools'].includes(ui.screen)?(prev.length?prev[prev.length-1].ui.screen:'home'):ui.screen;
 const nav=pages.map(([v,label,icon])=>btn('tab',label,icon,'navitem '+(v===active?'sel':''),v,v===active?'aria-current="page"':'')).join('');
 if(bottom)return '<nav class="bottom-nav" aria-label="主导航">'+nav+'</nav>';
 return `<header class="top"><div class="wrap top-inner">
  <button class="brand" data-act="tab" data-v="home">${$('#brand').innerHTML}<span>概率自习室</span></button>
  <nav aria-label="主导航">${nav}</nav>
  <div class="head-actions">${btn('search','<span>搜索题目</span><kbd>Ctrl K</kbd>','search','search-trigger','','aria-label="搜索题目"')}
  ${ib('tools','学习工具','calculator','','phone-only') + ib('settings','设置与备份','settings')}</div>
 </div></header>`;
}
function ring(x,y,caption='已练习'){
 const p=y?x/y:0;
 return `<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="track"/><circle cx="60" cy="60" r="52" stroke-dasharray="${p*326.72564} 327" stroke-linecap="${p?'round':'butt'}" transform="rotate(-90 60 60)" class="fill"/></svg><div><b>${pc(x,y)}<small>%</small></b><span>${caption}</span></div></div>`;
}
function statBlock(){
 const fast=S.pref.style==='fast',ids=units(),done=practiced(ids),n=ids.length,t=totalStats(),d=day(),today=d.n+d.orig;
 const rate=fast?pct(t.hit,t.n):pct(t.master,t.orig),lbl=fast?'速练正确率':'自评掌握率';
 return `<section class="panel progress-panel">
 ${sectionTitle('学习进度',btn('tab','查看记录'+I('chevron-right',15),'','textbtn','stats'))}
 <div class="ring-info">${ring(done,n,fast?'速练进度':'原题进度')}<div class="progress-facts">
 <div><span>${fast?'已练小问':'已练原题'}</span><strong>${done}<small> / ${n}</small></strong></div>
 <div><span>${lbl}</span><strong>${rate}</strong></div></div></div>
 <button class="goal" data-act="settings"><span>${I('target',17)}今日目标</span><b>${today}<em> / ${S.pref.goal} 题</em></b>${bar(Math.min(today,S.pref.goal),S.pref.goal,'goldbar')}</button>
 <div class="phone-data"><button data-act="settings"><b>${today}<em> / ${S.pref.goal}</em></b><span>今日已练</span></button>
 <button data-act="tab" data-v="stats"><b>${done}<em> / ${n}</em></b><span>${fast?'已练小问':'已练原题'}</span></button>
 <button data-act="tab" data-v="stats"><b>${rate}</b><span>${lbl}</span></button></div>
 </section>`;
}
function toolList(){
 return `<div class="toolrows">${[
 ['calc','calculator','分布计算器','ice','含正态、二项等 5 种分布'],
 ['guide','book-open-text','解题方法与查表','iris','从条件判断解法'],
 ['pairs','git-compare-arrows','对照练习','aqua','60 组关联例题']].map(([v,i,l,t,desc])=>
 btn(v,`<span class="tile ${t}">${I(i,19)}</span><span>${l}<small>${desc}</small></span>${I('chevron-right',16)}`,'','toolrow')).join('')}</div>`
}
function home(){
 const resumed=lockExam()||S.sessions.find(r=>r.ids.some(id=>quick(id)===(S.pref.style==='fast'))),done=resumed?Object.keys(resumed.a).length:0;
 const heroText=resumed?esc(resumed.title)+'　'+done+' / '+resumed.ids.length+' 题':'16 个专题 <i></i> 115 道原题 <i></i> 199 道速练';
 const launch=resumed?(resumed.mode==='exam'?'继续测验':'继续练习'):'开始今日练习';
 const modeButtons=[['order','book-open','顺序练习','按原书顺序','iris'],['random','shuffle','随机练习','随机抽 10 题','aqua'],['exam','timer','模拟测验','限时交卷','amber']];
 return `<main class="wrap home">
 <section class="hero">
 <div class="hero-art">${$('#hero').innerHTML}</div>
 <div class="hero-copy">
 <div class="semester">${I('graduation-cap',19)}2026 春季习题册</div>
 <h1>概率论与数理统计</h1><div class="hero-meta">${heroText}</div>
 <div class="hero-actions">${btn(resumed?'resume':'today',launch+I('arrow-right',18),'','btn white',resumed?resumed.key:'')}
 ${btn('custom','自选练习','sliders-horizontal','btn glass')}</div></div>
 </section>
 ${statBlock()}
 <div class="leftcol">
 <section class="modes">${modeButtons.map(([key,i,label,desc,c])=>
 btn(key,`<span class="mode-icon ${c}">${I(i,24)}</span><span>${label}<small>${desc}</small></span>${I('chevron-right',17)}`,'','mode panel')).join('')}</section>
 <section class="topic-area">
 ${sectionTitle('专题练习',styleToggle())}
 <div class="topic-grid">${G.map(g=>{
  const ids=groupIds(g),n=practiced(ids),total=ids.length;
  return btn('topic',`<div class="topic-index t${Math.floor((g.id-1)/4)}">${num(g.id)}</div><div class="topic-content"><h3>${g.name}</h3><div class="topic-data">${bar(n,total)}<span>${n} / ${total}</span></div></div>${I('chevron-right',17)}`,'','topic panel',g.id,'aria-label="'+num(g.id)+' '+g.name+'，已练'+n+'题，共'+total+'题"')
 }).join('')}</div>
 </section></div>
 <aside class="rightcol">
 <section class="panel utility review-panel">
 ${sectionTitle('复习清单',btn('tab','全部'+I('chevron-right',15),'','textbtn','review'))}
 <div>${[['wrong','circle-x','rose'],['due','calendar-check-2','iris'],['mark','bookmark','amber'],['note','notebook-pen','aqua']].map(([v,ic,c])=>{
  const n=listFor(v).length;
  return btn('review',`<span class="tile ${c}">${I(ic,19)}</span>${reviewLabels[v]}<b>${n}</b>${I('chevron-right',16)}`,'','review-row',v)
 }).join('')}</div></section>
 <section class="panel utility">${sectionTitle('学习工具')}${toolList()}</section>
 ${S.sessions.length>(resumed?1:0)?sessionList(true):''}
 </aside>
 <div class="home-foot">${I('hard-drive',15)}${noStore||offlineReadError?'当前环境无法保存记录，请从设置导出备份':'离线题库 · 学习记录保存在本机'} </div>
 </main>`
}
const textOf=html=>html.replace(/<[^>]+>/g,' ').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const clean=s=>s.toLowerCase().replace(/\s/g,'').replace(/\\/g,'');
const searchData={};allids.forEach(id=>{
 const q=qOf(id);searchData[id]=clean([id,q.id,'PS26-'+id,'第'+q.p+'页','p'+q.p,'第'+q.i+'组',q.topic,q.name,titleOf(id),...q.tags,textOf(q.prompt),quick(id)?textOf(U[id].prompt):''].join(' '));
});
function matching(){
 let ids=ui.screen==='review'?listFor(ui.review):ui.group?groupIds(G[ui.group-1]):units();
 if(ui.topicTag)ids=ids.filter(k=>qOf(k).tags.includes(ui.topicTag));
 if(ui.filter==='new')ids=ids.filter(k=>!rec(k).tries);
 if(ui.filter==='miss')ids=ids.filter(k=>rec(k).wrong);
 if(ui.filter==='done')ids=ids.filter(k=>rec(k).tries&&!rec(k).wrong);
 if(ui.filter==='star')ids=ids.filter(k=>quick(k)?U[k].star:Q[k].star);
 if(ui.filter==='orig')ids=ids.filter(k=>!quick(k));
 if(ui.filter==='fast')ids=ids.filter(quick);
 const term=clean(ui.text);
 if(term){
   const p=term.match(/^(?:p|第)?(\d{1,2})(?:页)$/)||term.match(/^p(\d{1,2})$/),g=term.match(/^第?(\d{1,2})组$/);
   ids=ids.filter(k=>p?qOf(k).p===+p[1]:g?qOf(k).i===+g[1]:searchData[k].includes(term));
 }
 return ids;
}
function choiceSelect(id,options,v,title,cls=''){return `<label class="select-wrap ${cls}"><select id="${id}" aria-label="${title}">${options.map(([t,s])=>`<option value="${esc(t)}" ${String(v)===String(t)?'selected':''}>${esc(s)}</option>`).join('')}</select>${I('chevron-down',15)}</label>`}
function searchInput(){return `<div class="field search-field">${I('search',18)}<input type="search" id="find" value="${esc(ui.text)}" placeholder="搜题目、知识点、P11 或第 11 组" aria-label="搜索题目"></div>`}
function item(k){
 const r=rec(k),q=qOf(k),status=r.wrong?tag('需复习','rose'):r.tries?tag('已练','aqua'):'';
 const desc=quick(k)&&U[k].label?q.name+' · '+U[k].name:q.name;
 const meta=`<span class="idtag">${k}</span><span>第 ${q.p} 页</span>${ui.screen==='review'?tag(quick(k)?'速练':'原题'):''}${badge(k)}${status}`;
 return `<article class="bank-row"><button class="item-main" data-act="pick" data-v="${k}"><span class="item-meta">${meta}</span><strong>${esc(desc)}</strong><span class="subline">${q.tags.join(' · ')}</span>
 ${r.note&&ui.screen==='review'&&ui.review==='note'?'<span class="note-tease">'+esc(r.note)+'</span>':''}</button>
 <div class="item-actions">${markBtn(k)}${r.note?noteBtn(k):''}${ib('read','原题详解','book-open',k)}${ib('pick','开始做题','chevron-right',k,'forward')}</div></article>`;
}
function results(){
 const ids=matching(),review=ui.screen==='review',action=btn('filtered',review?'全部重练':'开始练习','play','btn primary small','',ids.length?'':'disabled');
 const noMatch=ui.text||ui.topicTag||ui.filter!=='all';
 const prompts={wrong:['还没有错题','速练答错或原题自评需要复习后，题目会自动收进来。'],due:['暂无到期的题目','做完题后会按掌握情况安排复习。'],mark:['还没有收藏','在题库或答题时点书签图标，题目就会出现在这里。'],note:['还没有笔记','边练边记下容易出错的步骤，回到这里集中查看。'],recent:['还没有练习记录','第一次答题后，就能快速找到最近练过的题。']};
 const empty=review&&!noMatch&&prompts[ui.review]?prompts[ui.review]:['没找到匹配的题目','试试更短的关键词，或清除当前筛选。'];
 return `<div class="results-top"><b>共 ${ids.length} 题</b>${ui.topicTag?btn('clear',esc(ui.topicTag)+I('x',13),'','tag iris'):''}
 <div class="spacer"></div>${ids.length?btn('shuffle-filter','打乱','shuffle','textbtn')+action:''}</div>
 <div class="panel items">${ids.length?ids.slice(0,ui.count).map(item).join(''):blank('search',empty[0],empty[1],btn(noMatch?'clear':'tab',noMatch?'清除筛选':'去题库练习','','btn soft',noMatch?'':'bank'))}</div>
 ${ids.length>ui.count?btn('more','加载更多（剩余 '+(ids.length-ui.count)+' 题）','chevron-down','btn soft more'):''}`
}
function bank(){
 const g=ui.group?G[ui.group-1]:null,top=g?backHead('返回'):'';
 const label=g?num(g.id)+'　'+g.name:'全部题库';
 const info=g?'原书第 '+g.range+' 页 · '+g.qs.length+' 道原题，'+g.us.length+' 道小问速练':'按原书页码、题号或知识点定位，点击题名从该题往后练。';
 const gs=choiceSelect('groupSelect',[[0,'全部专题'],...G.map(c=>[c.id,num(c.id)+' '+c.name])],ui.group,'筛选专题','group-select');
 const view=choiceSelect('statusSelect',[['all','全部状态'],['new','未练习'],['miss','需复习'],['done','已练习'],['star','星号题']],ui.filter,'筛选状态');
 return `<main class="wrap narrow list-page">${top}${paneTitle(label,styleToggle(),info)}
 <div class="filters">${searchInput()}${gs}${view}${ib('tags','按知识点筛选','list-filter','','filterbtn'+(ui.topicTag?' marked':''))}</div>
 <div id="results">${results()}</div></main>`;
}
function review(){
 const labels=Object.entries(reviewLabels).map(([k,v])=>[k,v+' <small>'+listFor(k).length+'</small>']);
 const blurbs={wrong:'选错或自评需复习的题会自动加入。连续答对两次或连续两次自评掌握后移出。',due:'答错的题当天复习。连续答对后，复习间隔逐渐延长为 1、3、7、14、30 天。',mark:'试题旁的书签可随时添加或取消收藏。',note:'笔记只保存在本机。点笔记图标可以修改。',recent:'按最近作答的顺序列出，最多显示 100 道。',star:'沿用原书星号。可切换查看整道原题或对应小问。'};
 return `<main class="wrap narrow list-page">${paneTitle('复习清单',ui.review==='star'?styleToggle():'')}
 ${seg(labels,'review-switch',ui.review,'tabs')}<p class="subnote">${blurbs[ui.review]}</p>
 <div class="filters">${searchInput()}${choiceSelect('statusSelect',[['all','全部类型'],['fast','小问速练'],['orig','原题自测']],ui.filter,'题目类型')}</div>
 <div id="results">${results()}</div></main>`;
}
function sessionList(tiny=false){
 if(!S.sessions.length)return '';
 return `<section class="panel utility continue-list">${sectionTitle(tiny?'未完成的练习':'继续练习')}${S.sessions.map(r=>btn('resume',`<span>${esc(r.title)}<small>${Object.keys(r.a).length} / ${r.ids.length} 题 · ${shortTime(r.start)}</small></span>${I('chevron-right',17)}`,'','toolrow',r.key)).join('')}</section>`;
}
function stats(){
 const t=totalStats(),seven=Array.from({length:7},(_,i)=>shiftDay(i-6)),top=Math.max(...seven.map(k=>day(k).n+day(k).orig),1);
 const archived=S.history.map(r=>{
 const c=summary(r);return btn('report',`<span class="tile ${r.mode==='exam'?'amber':'iris'}">${I(r.mode==='exam'?'timer':'book-open',20)}</span><span>${esc(r.title)}<small>${shortTime(r.finished)} · ${c.marked} / ${r.ids.length} 题</small></span><b>${r.mode==='exam'?pc(c.correct,r.ids.length)+' 分':pct(c.correct,c.marked)}</b>${I('chevron-right',16)}`,'','toolrow',r.key);
 }).join('');
 return `<main class="wrap narrow stats-page">${paneTitle('学习记录',btn('settings','备份与设置','settings','btn soft small'),'速练以提交结果统计，原题按你的自评单独记录。')}
 <div class="stat-cards">${[['速练答题次数',t.n],['速练正确率',pct(t.hit,t.n)],['原题自测次数',t.orig],['自评掌握率',pct(t.master,t.orig)]].map(([k,n])=>`<div class="panel"><span>${k}</span><b>${n}</b></div>`).join('')}</div>
 <div class="stats-columns"><div><section class="panel utility">${sectionTitle('近 7 天练习',tag('单位 · 题次'))}
 <div class="week">${seven.map((k,i)=>{const d=day(k),n=d.n+d.orig;return `<div class="weekbar"><b>${n}</b><div><i style="height:${100*n/top}%"></i></div><small>${i===6?'今天':k.slice(5).replace('-','/')}</small></div>`}).join('')}</div></section>
 ${sessionList()}
 <section class="panel utility">${sectionTitle('练习报告')}${archived||blank('chart-column','还没有报告','完成一轮练习或测验后，可在这里回顾。',btn('today','开始今日练习','','btn primary small'))}</section>
 </div><section class="panel utility analysis">${sectionTitle('专题掌握情况',styleToggle())}
 <p class="subnote">${S.pref.style==='fast'?'按每道小问最近一次作答统计。':'按每道原题最近一次自评统计。'}</p>
 ${G.map(g=>{const ids=groupIds(g),ok=ids.filter(k=>rec(k).last).length;return btn('topic',`<span>${num(g.id)}　${g.name}</span><b>${ok} / ${ids.length}</b>${bar(ok,ids.length)}`,'','analysis-item',g.id)}).join('')}</section></div></main>`
}
