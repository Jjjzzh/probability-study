function toolsPage(){
 return `<main class="wrap narrow">${backHead('返回')}${paneTitle('学习工具')}<section class="panel utility">${toolList()}</section></main>`;
}
function guidePage(){
 return `<main class="wrap narrow read-page">${backHead('返回',fontAction())}<article class="panel article rich"><h1>解题方法与查表</h1>
 <div class="row">${btn('calc','分布计算器','calculator','btn soft small')+btn('pairs','对照练习','git-compare-arrows','btn soft small')}</div>
 ${DB.guide}</article></main>`;
}
function pairsPage(){
 const f=ui.pairFilter,sets=DB.pairs.map((p,i)=>Object.assign({i},p)).filter(p=>!f||p.ids.some(k=>Q[k].i===+f));
 return `<main class="wrap narrow list-page">${backHead('返回')}${paneTitle('对照练习',choiceSelect('pairFilter',[['','全部专题'],...G.map(g=>[g.id,num(g.id)+' '+g.name])],f,'筛选对照练习'),'选两道条件相近的题，想想哪些步骤需要跟着改变。')}
 <p class="subnote">共 ${sets.length} 组 · 可先独立作答，再展开解析</p>
 <section class="pair-list">${sets.map(p=>`<article class="panel utility"><div class="item-meta">${tag('对照 '+num(p.i+1),'iris')}<span class="spacer"></span>${btn('start-pair','练这一组'+I('arrow-right',16),'','textbtn',p.i)}</div>
 <h3 class="rich">${p.txt}</h3>
 ${p.ids.map(k=>btn('read',k+'　'+Q[k].name+I('chevron-right',16),'','related-link',k)).join('')}</article>`).join('')}</section></main>`;
}
// Regularized incomplete gamma and beta. Use the shorter tail directly.
function logGamma(z){
 const c=[.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
 if(z<.5)return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-logGamma(1-z);
 z--;let x=c[0];for(let i=1;i<c.length;i++)x+=c[i]/(z+i);
 return .9189385332046727+(z+.5)*Math.log(z+7.5)-(z+7.5)+Math.log(x);
}
const guard=x=>Math.abs(x)<1e-280?(x<0?-1e-280:1e-280):x;
function gammaP(a,x,upper=false){
 if(x<=0)return upper?1:0;
 if(!Number.isFinite(x))return upper?0:1;
 const lead=Math.exp(a*Math.log(x)-x-logGamma(a));
 if(x<a+1){
  let u=1/a,s=u;
  for(let i=1;i<=6000;i++){u*=x/(a+i);s+=u;if(Math.abs(u)<Math.abs(s)*2e-15)break}
  const p=s*lead;return upper?1-p:p;
 }
 let b=x+1-a,c=1e280,d=1/b,h=d;
 for(let i=1;i<=6000;i++){
  const an=-i*(i-a);b+=2;d=1/guard(an*d+b);c=guard(b+an/c);
  const delta=d*c;h*=delta;if(Math.abs(delta-1)<2e-15)break;
 }
 const q=lead*h;return upper?q:1-q;
}
function betaFrac(a,b,x){
 const ab=a+b;let c=1,d=1/guard(1-ab*x/(a+1)),h=d;
 for(let m=1;m<5000;m++){
  const m2=2*m;
  let z=m*(b-m)*x/((a+m2-1)*(a+m2));
  d=1/guard(1+z*d);c=guard(1+z/c);h*=d*c;
  z=-(a+m)*(ab+m)*x/((a+m2)*(a+m2+1));
  d=1/guard(1+z*d);c=guard(1+z/c);const delta=d*c;h*=delta;
  if(Math.abs(delta-1)<2e-15)break;
 }
 return h;
}
function betaReg(x,a,b){
 if(x<=0)return 0;if(x>=1)return 1;
 const lead=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log1p(-x));
 return x<(a+1)/(a+b+2)?lead*betaFrac(a,b,x)/a:1-lead*betaFrac(b,a,1-x)/b;
}
function probability(d,p,x,upper=false){
 const z=(x-p.mu)/p.sigma;
 if(d==='normal')return z===0 ? .5 : .5*gammaP(.5,z*z/2,true)*((z>0)===upper?1:-1)+((z>0)===upper?0:1);
 if(d==='chi')return gammaP(p.df/2,x/2,upper);
 if(d==='t'){
   // Near the median, df/(df+x²) rounds to 1. Use the complementary beta identity.
   if(Math.abs(x)<=1){
     const u=x*x/(p.df+x*x),offset=.5*betaReg(u,.5,p.df/2);
     return .5+((x>0)===upper?-offset:offset);
   }
   const tail=.5*betaReg(p.df/(p.df+x*x),p.df/2,.5);
   return (x>0)===upper?tail:1-tail;
 }
 const k=Math.floor(x);if(k<0)return upper?1:0;
 if(d==='poisson')return p.lambda===0?(upper?0:1):gammaP(k+1,p.lambda,!upper);
 if(k>=p.n)return upper?0:1;
 if(p.p===.5&&2*k+1===p.n)return .5;
 if(p.n===1)return upper?p.p:1-p.p;
 if(k===0)return upper?-Math.expm1(p.n*Math.log1p(-p.p)):Math.exp(p.n*Math.log1p(-p.p));
 if(k===p.n-1)return upper?Math.pow(p.p,p.n):-Math.expm1(p.n*Math.log(p.p));
 return upper?betaReg(p.p,k+1,p.n-k):betaReg(1-p.p,p.n-k,k+1);
}
function inverse(d,p,level){
 if(d==='normal'&&level===.5)return p.mu;
 if(d==='normal'&&(p.mu!==0||p.sigma!==1))return p.mu+p.sigma*inverse('normal',{mu:0,sigma:1},level);
 if(d==='t'&&level===.5)return 0;
 if(d==='bin'&&p.p===.5&&level===.5)return Math.floor(p.n/2);
 const discrete=d==='poisson'||d==='bin',pos=d==='chi'||discrete,upper=level>.5;
 const left=x=>{
   const value=probability(d,p,x,upper),target=upper?1-level:level;
   // Quantiles of discrete laws include an exact CDF boundary.
   if(discrete&&(upper&&1-value===level||Math.abs(value-target)<=32*Number.EPSILON*target))return false;
   return upper?value>target:value<target;
 };
 let l=pos?discrete?-1:0:-1,h=1;
 if(d==='normal'){l=p.mu-p.sigma;h=p.mu+p.sigma}
 for(let i=0;i<65&&!pos&&!left(l);i++)l-=Math.max(1,Math.abs(l));
 for(let i=0;i<65&&left(h);i++)h+=Math.max(1,Math.abs(h));
 if(!left(l)||left(h))throw Error('数值超过计算范围');
 for(let i=0;i<155;i++){
  let m=(l+h)*.5;if(discrete){m=Math.floor(m);if(m===l)break}
  if(m===l||m===h)break;
  if(left(m))l=m;else h=m;
 }
 return Math.abs(h)<2e-15&&d!=='chi'?0:h;
}
let calc={type:'normal',what:'left',mu:'0',sigma:'1',df:'9',n:'20',p:'0.5',lambda:'2',x:'1.96',lo:'-1.96',prob:'0.975'};
const dnames={normal:'正态分布',t:'t 分布',chi:'卡方分布',bin:'二项分布',poisson:'泊松分布'};
function calcFields(){
 const d=calc.type,w=calc.what;
 const input=(id,l)=>`<label class="calc-entry">${l}<input type="text" autocomplete="off" inputmode="${isAndroid?'text':'decimal'}" data-calc="${id}" value="${esc(calc[id])}"></label>`;
 const p=d==='normal'?input('mu','均值 μ')+input('sigma','标准差 σ'):d==='t'||d==='chi'?input('df','自由度 ν'):d==='bin'?input('n','试验次数 n')+input('p','成功概率 p'):input('lambda','参数 λ');
 return `<div class="calc-fields">${p}${w==='inv'?input('prob','左侧累计概率 p'):(w==='range'?input('lo','下限 a'):'')+input('x',w==='range'?'上限 b':'阈值 x')}</div>`;
}
function calculator(){
 return `<main class="wrap narrow">${backHead('返回')}${paneTitle('分布计算器','','离线计算近似值。分位数统一按左侧累计概率输入。')}
 <section class="panel utility calculator">
 ${sectionTitle('选择分布',choiceSelect('distribution',Object.entries(dnames),calc.type,'分布'))}
 ${seg([['left','左尾概率'],['right','右尾概率'],['range','区间概率'],['inv','分位数']],'calc-what',calc.what,'calcmode')}
 <div id="calcBody">${calcFields()}</div>
 <div class="calc-acts">${btn('calc-reset','重置','rotate-ccw','btn soft')+btn('calc-eval','计算结果','equal','btn primary')}</div>
 <div id="computed" aria-live="polite"></div></section>
 <section class="panel utility example-box"><h2>用书中例题试一试</h2>
 ${[['normal','血压低于阈值','左尾概率，均值 110，标准差 12'],['t','清漆干燥时间','自由度 8，双侧 95% 区间的右端临界值'],['chi','小麦株高是否更整齐','自由度 9，左侧 1% 分位数'],['bin','正面次数在 90 至 110 之间','200 次抛掷，包含两个端点'],['poisson','寿险赔付不超过 30 万元','参数 7.5，最多 10 次赔付']].map(([v,n,t])=>btn('calc-eg',`<span>${n}<small>${t}</small></span>${I('arrow-up-right',17)}`,'','toolrow',v)).join('')}</section></main>`
}
function evalCalc(){
 const out=$('#computed');if(!out)return;
 const p={},d=calc.type,w=calc.what;
 try{
  for(const el of $$('[data-calc]')){
    const v=el.value.trim().replace(/−/g,'-').replace(/。/g,'.');
    if(!v||!Number.isFinite(+v)||Math.abs(+v)>1e7)throw Error('请在每一栏输入有效数值，绝对值不超过一千万。');
    p[el.dataset.calc]=+v;calc[el.dataset.calc]=v;
  }
  if(d==='normal'&&p.sigma<=0)throw Error('标准差必须大于 0。');
  if(['t','chi'].includes(d)&&!(p.df>0&&p.df<=100000&&Number.isInteger(p.df)))throw Error('本工具支持 1 至 100000 的整数自由度。');
  if(d==='bin'&&(!Number.isInteger(p.n)||p.n<1||p.n>100000||p.p<0||p.p>1))throw Error('次数须为 1 至 100000 的整数，成功概率须在 0 和 1 之间。');
  if(d==='poisson'&&(p.lambda<0||p.lambda>100000))throw Error('泊松参数须在 0 至 100000 之间。');
  if(w==='range'&&p.lo>=p.x)throw Error('区间下限要小于上限。');
  if(w==='inv'&&!(p.prob>=1e-12&&p.prob<=1-1e-12))throw Error('请给出 0 到 1 内的左侧概率，两端至少保留 10⁻¹²。');
  const F=(x,h=false)=>probability(d,p,x,h);
  const val=w==='inv'?inverse(d,p,p.prob):clamp(w==='left'?F(p.x):w==='right'?F(p.x,true):F(p.lo)>.5?F(p.lo,true)-F(p.x,true):F(p.x)-F(p.lo),0,1);
  if(!Number.isFinite(val))throw Error('此参数组合超出了计算范围。');
  const label=w==='inv'?dnames[d]+'的 '+p.prob+' 分位数':w==='left'?'P(X ≤ '+p.x+')':w==='right'?'P(X > '+p.x+')':'P('+p.lo+' < X ≤ '+p.x+')';
  const desc=w==='inv'?['bin','poisson'].includes(d)?'取累计概率达到要求的最小整数。':'左侧累计概率为 '+p.prob+'。':w==='range'?'从上限的累计概率中减去下限的累计概率。下限不计，上限计入。':w==='right'?'右尾计算严格大于阈值的概率。':'左尾累计至阈值，包含等于阈值的情况。';
  const text=val!==0&&(Math.abs(val)<1e-7||Math.abs(val)>=1e7)?val.toExponential(8):String(Number(val.toPrecision(10)));
  out.innerHTML=`<div class="calc-out"><span>${esc(label)}</span><strong>${text}</strong><small>${desc}</small></div>`;
 }catch(e){out.innerHTML='<div class="calc-error">'+esc(e.message)+'</div>'}
}
function setCalc(d,example=false){
 const ex={normal:{mu:'110',sigma:'12',what:'left',x:'105'},t:{df:'8',what:'inv',prob:'0.975'},chi:{df:'9',what:'inv',prob:'0.01'},bin:{n:'200',p:'0.5',what:'range',lo:'89',x:'110'},poisson:{lambda:'7.5',what:'left',x:'10'}};
 Object.assign(calc,{type:d,what:'left',mu:'0',sigma:'1',df:'9',n:'20',p:'0.5',lambda:'2',x:({normal:'1.96',t:'1.8',chi:'10',bin:'10',poisson:'2'})[d],lo:'0',prob:'0.975'},example?ex[d]:{});
 draw(example?0:'stay');
}
let customStyle='fast',customMode='shuffle',customFilter='all',customGroup=0,customTime='20',customN='10',configExam=false;
function customIds(){
 let sel=customGroup?groupIds(G[customGroup-1],customStyle):(customStyle==='fast'?uids:qids);
 if(customFilter==='wrong')sel=sel.filter(k=>rec(k).wrong);
 if(customFilter==='new')sel=sel.filter(k=>!rec(k).tries);
 if(customFilter==='mark')sel=sel.filter(k=>rec(k).mark);
 if(customFilter==='star')sel=sel.filter(k=>quick(k)?U[k].star:Q[k].star);
 return sel;
}
function custom(exam=false,init=true){
 if(init){
  configExam=exam;customStyle=exam?'fast':S.pref.style;customGroup=ui.group||0;customFilter='all';
  customMode='shuffle';customN=exam?'20':'10';customTime='20';
 }
 const ids=customIds(),form=(l,t)=>'<div class="prefrow"><b>'+l+'</b>'+t+'</div>';
 const field=(id,val,max,lab)=>`<div class="numberbox"><input id="${id}" aria-label="${lab}" type="number" inputmode="numeric" min="1" max="${max}" value="${esc(val)}"><span>${lab}</span></div>`;
 dialog(configExam?'模拟测验':'自选练习',
 `<p class="dialog-desc">${configExam?'限时完成单选速练，交卷后统一判分。未答题按错误计入得分。':'按专题、掌握情况和题量组合一轮练习。'}</p>
 ${!configExam?form('练习形式',seg([['fast','小问速练'],['orig','原题自测']],'custom-style',customStyle)):''}
 ${form('专题',choiceSelect('customGroup',[[0,'全部专题'],...G.map(g=>[g.id,num(g.id)+' '+g.name])],customGroup,'专题'))}
 ${form('范围',choiceSelect('customFilter',[['all','全部题目'],['new','未练习'],['wrong','错题本'],['mark','收藏题'],['star','星号难题']],customFilter,'题目范围'))}
 ${configExam?'':form('出题顺序',seg([['shuffle','随机'],['order','顺序']],'custom-mode',customMode))}
 ${form('题量',field('customN',customN,ids.length,'题'))}
 ${configExam?form('限时',field('customTime',customTime,180,'分钟')):''}
 <p class="subnote" id="available">当前可选 ${ids.length} 题。题量超出时取全部可选题。</p>
 ${btn('start-custom',configExam?'开始测验':'开始练习','play','btn primary blockbtn','',ids.length?'':'disabled')}`,'custom');
}
function launchCustom(){
 const pool=customIds(),count=+customN,t=+customTime;
 if(!Number.isInteger(count)||count<1){toast('请输入大于 0 的整数题量');return}
 if(configExam&&(!Number.isInteger(t)||t<1||t>180)){toast('限时请填 1 到 180 之间的整数');return}
 const ids=(customMode==='shuffle'?shuffled(pool):pool).slice(0,count);
 const name=configExam?'模拟测验':customGroup?G[customGroup-1].name:'自选练习';
 newRun(ids,name,configExam?t:0);
}
function showSettings(){
 const p=S.pref,form=(l,t)=>'<div class="prefrow"><b>'+l+'</b>'+t+'</div>';
 dialog('设置与备份',`<h3 class="settings-caption">练习偏好</h3>
 ${form('每日目标',seg([[5,'5 题'],[10,'10 题'],[20,'20 题'],[30,'30 题']],'goal',p.goal))}
 ${form('外观',seg([['auto','自动'],['light','浅色'],['dark','深色']],'theme',p.theme))}
 ${form('题目字号',seg([[0,'小'],[1,'标准'],[2,'大']],'font',p.size))}
 ${form('打乱选项',btn('toggle-shuffle','<i></i>','','switch '+(p.shuffle?'on':''),'','role="switch" aria-label="打乱选项" aria-checked="'+p.shuffle+'"'))}
 <p class="subnote">设置对新练习生效。模拟测验始终打乱选项。今日练习会优先安排到期复习和未练习的题。</p>
 <h3 class="settings-caption">学习记录</h3>
 <p class="subnote">${offlineReadError||noStore?'本机存储不可用，请及时导出当前记录。':'记录保存在当前设备。'}更换设备或版本时，先导出 JSON 备份，再在另一端导入。导入前可预览，不会自动同步。</p>
 <div class="backup-actions">${btn('export','导出记录','download','btn soft')+btn('import','导入记录','upload','btn soft')}</div>
 <div class="prefs-bottom">${btn('about','关于与使用说明','info','textbtn')+btn('reset-ask','清空记录','','textbtn danger')}</div>`,'settings');
}
function about(){
 dialog('关于概率自习室',`<div class="about rich">
 <div class="about-brand">${$('#brand').innerHTML}<div><h3>概率自习室</h3><span>离线版 1.0 · 2026 春</span></div></div>
 <p>题库取自汕头大学数学系公共数学教研组《概率论与数理统计习题册》。沿用原书页码与星号，统一部分符号。书页第 1 页对应 PDF 第 2 页。</p>
 <p><b>小问速练</b>　按 199 个练习项各编写一道单选，检查关键结论或解题步骤。错题会自动加入复习清单。</p>
 <p><b>原题自测</b>　115 道原题保留完整条件和各小问。先自行推导，再对照解析，按实际掌握情况自评。与选择题分开统计。</p>
 <p><b>快捷操作</b>　A 至 D 选答案，方向键切题，H 看提示，B 收藏，F 标记。查题可用 Ctrl K。长公式与大表格可左右滑动，配图可点开放大。</p>
 <p><b>记录管理</b>　保留最近 10 轮未完成的练习与 35 份报告。累计统计、收藏和笔记单独保存。临时画板只在本次打开期间保留，不随备份导出。</p>
 <p>使用 KaTeX 排版，图标来自 Lucide。</p>
 ${DB.licenses.map(([n,txt])=>`<details><summary>${esc(n)} 授权</summary><pre>${esc(txt)}</pre></details>`).join('')}
 </div>${btn('settings','返回设置','arrow-left','textbtn')}`,'about');
}
let pendingData=null;
function exportState(){
 pulse();save();
 const json=JSON.stringify(S),name='概率自习室-'+dateKey()+'.json';
 if(isAndroid){window.StudyAndroid.backup(json);return}
 const url=URL.createObjectURL(new Blob([json],{type:'application/json;charset=UTF-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 toast('已生成备份文件');
}
function incoming(raw){
 try{
  pendingData=checkedState(JSON.parse(raw.replace(/^\uFEFF/,'')));
  const arr=Object.values(pendingData.rec);
  dialog('确认导入记录',`<div class="dialog-desc">已读取备份，包含 ${arr.filter(v=>v.tries).length} 道已练题、${arr.filter(v=>v.mark).length} 个收藏和 ${arr.filter(v=>v.note).length} 条笔记。<p>确认后会替换本机的学习记录和设置。建议先导出本机记录。</p></div>
   <div class="dialog-actions">${btn('settings','取消','','btn soft')+btn('import-confirm','替换并导入','','btn primary')}</div>`,'import');
 }catch(e){pendingData=null;toast('无法读取备份，请选择本软件导出的完整 JSON 文件',4500)}
}
function replaceState(data){
 const old=S,wasUnreadable=offlineReadError;S=data;offlineReadError=false;
 if(!save()){S=old;offlineReadError=wasUnreadable;toast('未能保存，已保留当前记录');return false}
 if(typeof sketches!=='undefined')sketches.clear();pendingData=null;theme();mainTab('home');tick();return true;
}
function noteModal(k){
 dialog('我的笔记',`<div class="note-topic">${esc(fullLabel(k))} · ${quick(k)?'速练':'原题'}</div><h3>${esc(titleOf(k))}</h3>
 <textarea id="note-text" maxlength="5000" rows="7" placeholder="记下卡住的步骤、错因或下次要尝试的方法…">${esc(rec(k).note)}</textarea>
 <div class="dialog-actions">${btn('close','取消','','btn soft')+btn('save-note','保存笔记','check','btn primary',k)}</div>`,'note');
 if(!mobile())$('#note-text').focus();
}
function selectTags(){
 const tags=Array.from(new Set(Object.values(Q).reduce((a,q)=>a.concat(q.tags),[]))).sort((a,b)=>a.localeCompare(b,'zh-CN'));
 dialog('按知识点筛选',`<input type="search" aria-label="查找知识点" id="tagSearch" placeholder="查找 ${tags.length} 个知识点"><div class="tag-choices">${['',...tags].map(t=>btn('pick-tag',esc(t||'全部知识点'),'','tag '+(t===ui.topicTag?'iris':''),t)).join('')}</div>`,'tags');
}

const sketches=new Map();
function openSketch(){
 const r=current(),k=r.ids[r.idx],u=U[k]||Q[k],key=r.key+'-'+k;
 if(!sketches.has(key))sketches.set(key,[]);
 if(sketches.size>40)sketches.delete(sketches.keys().next().value);
 const lines=sketches.get(key);
 dialog('草稿纸',`<details class="fold" id="sketchQ"><summary>${I('book-open',18)}查看题目${I('chevron-down',15)}</summary><div class="rich">${u.prompt}</div></details>
 <div class="sketch-tools">${['#232947','#5356d9','#df364d','#038572'].map((c,i)=>btn('pen','<span style="background:'+c+'"></span>','','pen '+(i===0?'sel':''),c,'aria-label="'+['黑笔','蓝笔','红笔','绿笔'][i]+'"')).join('')}
 ${ib('pen','橡皮','eraser','erase','pen eraser')}<span class="spacer"></span>${ib('undo','撤销','undo-2')+ib('clear-sketch','清空画板','trash-2')}</div>
 <canvas id="paper" aria-label="手写草稿纸"></canvas><div class="sketch-tip">临时草稿 · 重要思路请记在笔记中</div>`,'sketch','sketch-dialog');
 const canvas=$('#paper'),ctx=canvas.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1);
 let w=1,h=1,live=null,pen='#232947';
 function paint(line){
  if(!line.points.length)return;
  ctx.lineWidth=line.c==='erase'?19:2.2;
  ctx.globalCompositeOperation=line.c==='erase'?'destination-out':'source-over';
  ctx.strokeStyle=line.c==='erase'?'#fff':line.c;
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();const p=line.points[0];ctx.moveTo(p[0]*w,p[1]*h);
  if(line.points.length===1)ctx.lineTo(p[0]*w+.1,p[1]*h+.1);
  else for(let i=1;i<line.points.length;i++)ctx.lineTo(line.points[i][0]*w,line.points[i][1]*h);
  ctx.stroke();
 }
 function refresh(){
  if(!canvas.isConnected)return;
  w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  for(const l of lines)paint(l);
 }
 function push(e){
  const rect=canvas.getBoundingClientRect(),pt=[clamp((e.clientX-rect.left)/w,0,1),clamp((e.clientY-rect.top)/h,0,1)];
  const last=live.points[live.points.length-1];live.points.push(pt);paint({c:live.c,points:last?[last,pt]:[pt]});
 }
 canvas.onpointerdown=e=>{if(live||!e.isPrimary)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);live={c:pen,points:[],pid:e.pointerId};lines.push(live);push(e)};
 canvas.onpointermove=e=>{if(!live||e.pointerId!==live.pid)return;e.preventDefault();push(e)};
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(live&&e.pointerId===live.pid)live=null};
 const obs=window.ResizeObserver?new ResizeObserver(refresh):null;
 if(obs)obs.observe(canvas);
 drawing={refresh,set(c){pen=c},undo(){if(this.buffer){lines.push(...this.buffer);this.buffer=null}else lines.pop();refresh()},clear(){if(lines.length){this.buffer=lines.splice(0);refresh();toast('已清空，可点撤销恢复')}},end(){if(obs)obs.disconnect()}};
 refresh();
}
function finishSketch(){if(drawing)drawing.end();drawing=null}
function showFigure(name){
 if(!has(DB.img,name))return;
 dialog('配图',`<div class="zoomport"><img id="zoom-img" src="${DB.img[name]}" alt="题目配图"></div><div class="zoom-tools">${ib('zoom','缩小','zoom-out','-1')}${btn('zoom','100%','','textbtn','0','id="zoom-num"')}${ib('zoom','放大','zoom-in','1')}</div>`,'figure','figure-dialog');
}
function zoomBy(action){
 const im=$('#zoom-img');if(!im)return;
 let previous=Number(im.dataset.scale||100),next=action===0?100:clamp(previous+action*40,100,380);
 const p=im.parentElement,x=(p.scrollLeft+p.clientWidth/2)/previous,y=(p.scrollTop+p.clientHeight/2)/previous;
 im.style.width=next+'%';im.dataset.scale=next;$('#zoom-num').textContent=next+'%';
 p.scrollLeft=x*next-p.clientWidth/2;p.scrollTop=y*next-p.clientHeight/2;
}
