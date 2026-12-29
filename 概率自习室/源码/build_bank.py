"""Rebuild the Markdown library and its SQLite copy using Python 3.10+."""
import sqlite3, tempfile, argparse
from pathlib import Path
import json, re, collections, shutil
work=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('--out',type=Path,default=work.parents[1])
base=parser.parse_args().out.resolve()
root=base/'题库'/'概率论与数理统计-2026春'
cards=root/'题目'
cards.mkdir(parents=True,exist_ok=True)
figures_root=work.parents[1]/'题库'/root.name/'图'
assert len(list(figures_root.glob('*.png')))==20
if figures_root.resolve()!=(root/'图').resolve():
 (root/'图').mkdir(exist_ok=True)
 for img in figures_root.glob('*.png'):shutil.copyfile(img,root/'图'/img.name)
parts=[
('1.1–1.3','随机事件及其概率、概率的性质','按试验记录列样本空间，再用交、并、补和容斥公式求概率。'),
('1.3、2.2','古典概型、条件概率与乘法定理','分清有序和无序、放回和不放回。若条件改变了可选范围，先更新分母。'),
('2.2–2.3','独立性、全概率公式与贝叶斯公式','先画出可能的原因，再区分从原因推结果和从结果反推原因。'),
('3.1–3.3','一维离散型随机变量','先列可能取值，再辨认固定次数、等到首次成功、稀少事件计数三种模型。'),
('4.1、4.4','一维分布函数与连续型随机变量','从跳跃量读点概率，从密度面积读区间概率。正态题先认清标准差。'),
('4.1 补充','随机变量函数的分布','先写新变量的值域，再找每个值对应的原像。平方变换尤其要检查正负两支。'),
('5.1–5.2','二维随机变量的分布与边缘分布','联合表按行列求和，联合密度按区域积分。先画区域，再定上下限。'),
('5.2–5.3','条件分布与独立性','给定一个变量后，把剩余的一行、一列或一个截面重新归一化。'),
('5.4','二维随机变量函数的分布','求和时用直线截取区域，求比值时留意分母符号，求极值时先写事件。'),
('3.4、4.2、5.5（1）','随机变量的数学期望','给每个取值配上概率。求函数的期望时可以直接使用原变量的分布。'),
('3.4、4.2、5.5（2）','随机变量的方差','区分二阶矩与均值的平方。线性组合先判断协方差项能否消去。'),
('5.5（3）','协方差与相关系数','从混合矩得到协方差，再用标准差归一化。检查独立与不相关的区别。'),
('4.3、4.5、5.6','大数定律与中心极限定理','区分依概率收敛、给定精度的概率保证和有限样本的正态近似。'),
('6.1–6.4','数理统计的基本概念','把统计量整理成标准正态、卡方或 t 分布的定义形式，单独核对自由度。'),
('7.1–7.3','参数估计','点估计先辨明参数范围。区间估计先构造分布已知的量，再把参数解出来。'),
('8.1–8.2','假设检验','先按问题确定原假设和检验方向，再比较统计量与临界值，最后解释证据。')]
def marked(q):
 sol=q['sol']
 for a in reversed(q['units']):
  if a['label']:
   i=a['start'];sol=sol[:i]+f'<a id="{q["id"].lower()}-p{a["num"]}"></a>\n\n'+sol[i:]
 return sol
def tasks(q):
 out=[]
 for row in q['units']:
  if row['label']:
   out.append(f'- [ ] （{row["label"]}）[{"★ " if row["star"] else ""}{row["name"]}]({link(q)}#{anchor(q)}-p{row["num"]})')
  else:out.append(f'- [ ] 独立完成本题　[查看解析]({link(q)})')
 return '\n'.join(out)

allq=json.loads((work/'questions.json').read_text(encoding='utf8'))
assert len(allq)==115
groups=[[q for q in allq if q['i']==i] for i in range(1,17)]
for q in allq:
 assert (q['section'],q['topic'])==parts[q['i']-1][:2]
 starts=[u['start'] for u in q['units']]+[len(q['sol'])]
 assert all(a<b for a,b in zip(starts,starts[1:]))
 for u,left,right in zip(q['units'],starts,starts[1:]):u['content']=q['sol'][left:right].strip()
def out(filename,body):
 body=body.strip()+'\n'
 body=re.sub(r'(?m)^\$\$([^\n])',r'$$'+'\n'+r'\1',body)
 body=re.sub(r'(?m)([^\n])\$\$$',r'\1'+'\n$$',body)
 (root/filename).write_text(body,encoding='utf8',newline='\n')
def link(q):
 return '题目/'+q['id']+'.md'
def anchor(q):
 return q['id'].lower()
def lab(q):
 return f"{q['id']}　{q['name']}"
def group(i):
 return f'{i:02}　{parts[i-1][1]}'
def sect(s):
 if s=="4.1 补充":return "第 4.1 节补充"
 pos=s.find("（")
 if pos>=0:return "第 "+s[:pos]+" 节"+s[pos:]
 return "第 "+s+" 节"
def ref(q):
 return f"原书第 {q['p']} 页 · PDF 第 {q['p']+1} 页 · {sect(q['section'])} · 原题 {q['no']}"
by_id={q['id'][5:]:q for q in allq}
peer=collections.defaultdict(list)
comparisons=[]
for line in (work/'compare.txt').read_text(encoding='utf8').splitlines():
 ids,clue=line.split(' | ')
 keys=ids.split()
 assert 2<=len(keys)<=3 and len(set(keys))==len(keys)
 assert all(k in by_id for k in keys)
 if not all(k in by_id for k in keys):continue
 comparisons.append((keys,clue))
 for k in keys:peer[k].append(([n for n in keys if k!=n],clue))
assert set(peer)==set(by_id)
def compare(q,one):
 k=q['id'][5:]
 if not peer[k]:return ''
 def jump(m):
  dest=by_id[m]['id']+'.md' if one else '#'+anchor(by_id[m])
  return f"[{m}　{by_id[m]['name']}]({dest})"
 return '\n\n'.join('**对照练习**　'+'、'.join(jump(m) for m in others)+'　'+note for others,note in peer[k])
def full(q,level='',one=False):
 prefix='../' if one else ''
 def fig(s):return s.replace('](图/',']('+prefix+'图/')
 return '\n\n'.join([f"**题目**\n\n{fig(q['prompt'])}",'**先想一想**　'+q['hint'],'**分步解析**\n\n'+fig(marked(q)),'**答案**　'+q['ans'],'**回头检查**　'+q['check'],compare(q,one)])
def meta(q):
 return '---\n'+'\n'.join(k+': '+json.dumps(v,ensure_ascii=False) for k,v in [
 ('id',q['id']),('title',q['name']),('course','概率论与数理统计'),('source','2026春概率论与数理统计习题册'),('section',q['section']),('group',q['i']),('topic',q['topic']),('page',q['p']),('pdf_page',q['p']+1),('number',q['no']),('starred',q['star']),('tags',q['tags'])])+'\n---'
def join(lines):return '\n\n'.join(lines)
total=len(allq)
nunits=sum(len(q["units"]) for q in allq)
info=f'{len(groups)} 组 · {total} 道大题 · {nunits} 个练习项 · {sum(q["star"] for q in allq)} 道含星号的大题 · {len(list((root/"图").glob("*.png")))} 张配图'
intro='按汕头大学数学系公共数学教研组编《概率论与数理统计习题册》原序整理。题干保留条件、数据和小问，统一了部分符号与措辞。原书第 1 页对应 PDF 第 2 页。星号沿用原书。'
notation=r'记 $AB=A\cap B$，$\bar A$ 是补事件，$D(X)=\operatorname{Var}(X)$。正态分布 $N(\mu,\sigma^2)$ 的第二个参数为方差。$\Phi$、$\varphi$ 分别是标准正态分布函数和密度。除题内另有说明，分位数按左侧累计概率记，例如 $P(T\le t_{0.975,\nu})=0.975$。近似值在末步取舍。'
guide='每题先读题干和引导，尝试写出第一步，再对照推导。读到“回头检查”时，试着用其中的方法独立核对。练习项按第一层小问划分，未分小问的按整题计。'
def navfor(current):
 items={'题库首页':'README','全册详解':'全册详解','自主练习':'自主练习','小问速练':'小问速练','答案速查':'答案速查','知识点索引':'知识点索引','解题方法与查表':'解题方法与查表'}
 return ' · '.join(f'[{name}]({filename}.md)' for name,filename in items.items() if filename!=current)
entry=navfor('全册详解')
home=['# 概率论与数理统计题库 · 2026 春',info,navfor('README'),intro,guide,'[小问速练](小问速练.md)按 199 个练习项各编写一道单选题，每题可核对理由，再跳到对应的完整推导。原题自测与改编速练分开使用。','想按题号查找时，先看下表的原书页码，再点题号。每道题都是独立的 Markdown 文件，文件头记录了编号、书页、PDF 页、题号、星标和知识点。编号末两段为组号和组内题号。','公式采用 LaTeX 语法，适合用支持数学公式的 Markdown 阅读器查看。移动文件时请保留「图」和「题目」两个目录。自主练习中可以按小问勾选，点击小问名称可直接查看该问的推导。','每题末尾的「对照练习」把条件相近的题放在一起。试着先说出条件哪里变了、哪一步要跟着变，再去看另一题的推导。[解题方法与查表](解题方法与查表.md)列出了全部对照题和常用分布表的读法。','## 按原书查题']
table=['| 组别 | 原节次 | 书页 | 逐题入口 |','|:---|:---|:---:|:---|']
toc=[];summary=[];tags=collections.defaultdict(list)
for i,qs in enumerate(groups,1):
 nums=' · '.join(f"[{'★' if q['star'] else ''}{q['no']}]({link(q)})" for q in qs)
 rng=str(qs[0]['p'])+('–'+str(qs[-1]['p']) if qs[-1]['p']!=qs[0]['p'] else '')
 table.append(f'| [{group(i)}](全册详解.md#g{i:02}) | {parts[i-1][0]} | {rng} | {nums} |')
 toc.append(f'- [{group(i)}](#g{i:02})　书页 {rng}，{len(qs)} 题')
 summary.append(f"**{group(i)}**　{parts[i-1][2]}")
 for q in qs:
  for t in q['tags']:tags[t].append(q)
home+=['\n'.join(table),'## 几处容易读出不同答案的条件','\n'.join(['- [书页 2 · 题 4](题目/PS26-02-04.md)　用交和并区分“不含 0 和 5”与“不含 0 或 5”。','- [书页 3 · 题 7](题目/PS26-02-07.md)　试拨后是否排除已知错号，会改变样本空间。','- [书页 9 · 题 3](题目/PS26-04-03.md)　两只鸟分别试飞时，要说明比较基于哪种联合关系。','- [书页 37 · 题 9](题目/PS26-11-09.md) 和 [书页 43 · 题 3](题目/PS26-13-03.md)　同一硬币题分别求概率下界和近似值，并区分端点。','- [书页 46 · 题 3](题目/PS26-14-03.md)　固定阈值的概率与学生化统计量的尾概率有区别。','- [书页 56 · 题 5](题目/PS26-16-05.md)　按原题的 $s$ 作为标准差计算，另列分母不同的约定。']),'## 符号约定',notation,'## 每组先想什么']+summary+['## 本地题库','配套数据库为 [概率论与数理统计.sqlite3](../../data/概率论与数理统计.sqlite3)。可按编号、书页、原题号和知识点查找。表 questions 保存题干和答案，steps 保存推导，topics 保存知识点，subquestions 保存每个练习项及其链接。quick_quiz 保存改编题干、选项、正确字母和理由，可通过 unit_id 关联原题小问。视图 bank 提供完整题目和解析，library 还含提示与单题路径。']
out('README.md',join(home))
entire=['# 概率论与数理统计 · 全册逐题详解',info,entry,intro,guide,notation,'## 目录','\n'.join(toc)]
ex=['# 概率论与数理统计 · 自主练习',info,navfor('自主练习'),'按原题第一层小问设置勾选框，未分小问的按整题计。独立完成后将对应的方框标记为已完成。卡住时点“提示”，只看一个引导问题。点击小问名称可跳到该问的推导，完整解析还包含本题的共同条件与前置步骤。','\n'.join(toc)]
answers=['# 概率论与数理统计 · 答案速查',info,navfor('答案速查'),'点击题名可以查看题干、每一步推导及适用条件。',notation,'\n'.join(toc)]
hints=['## 分题提示']
for i,qs in enumerate(groups,1):
 for batch in [entire,ex,answers]:
  batch.extend([f'<a id="g{i:02}"></a>',f'## {group(i)}',f'原书{sect(parts[i-1][0])} · {parts[i-1][2]}'])
 for q in qs:
  sid=q['id'];anc=anchor(q)
  head=[f'<a id="{anc}"></a>','### '+lab(q),ref(q)+'　｜　'+' · '.join(q['tags'])]
  entire+=head+[full(q),f'[回到本组](#g{i:02}) · [返回目录](#目录)','---']
  ex+=head[:2]+[ref(q),q['prompt'],tasks(q),f"[提示](#h-{anc}) · [完整解析]({link(q)}) · [回到本组](#g{i:02})",'---']
  hints+=[f'<a id="h-{anc}"></a>',f"**[{sid}](#{anc})**　{q['hint']}　[详解]({link(q)})"]
  answers+=[f"**[{lab(q)}]({link(q)})**　{q['ans']}"]
for k,q in enumerate(allq):
 prev=allq[k-1]['id'] if k>0 else None
 nxt=allq[k+1]['id'] if k+1<total else None
 nav=[f'[上一题]({prev}.md)' if prev else '','[题库首页](../README.md)',f'[自主练习](../自主练习.md#{anchor(q)})',f'[下一题]({nxt}.md)' if nxt else '']
 nav=' · '.join([x for x in nav if x])
 card=[meta(q),'# '+lab(q),ref(q),q['topic']+'　｜　'+' · '.join(q['tags']),nav,'---',full(q,one=True),'---',nav]
 out(link(q),join(card))
out('全册详解.md',join(entire).replace('## 目录\n\n','<a id="index"></a>\n\n## 目录\n\n').replace('](#目录)','](#index)'))
out('自主练习.md',join(ex+hints))
out('答案速查.md',join(answers))
tagout=['# 概率论与数理统计 · 知识点索引',navfor('知识点索引'),'按知识点第一次出现的顺序排列。同一道题可出现在多个知识点下。使用页面查找可以直接定位术语。']
for t,items in tags.items():
 tagout+=['## '+t,'\n'.join(f"- [{lab(q)}]({link(q)})　书页 {q['p']}" for q in items)]
tagout+=['## 原书星号题','\n'.join(f"- [{lab(q)}]({link(q)})　书页 {q['p']}" for q in allq if q['star'])]
out('知识点索引.md',join(tagout))
method=['# 概率论与数理统计 · 解题方法与查表',navfor('解题方法与查表'),(work/'method.txt').read_text(encoding='utf8').strip(),'<a id="contrast"></a>','## 对照练习',f'共 {len(comparisons)} 组，覆盖全册 {total} 道大题。点击题号进入自主练习页，先独立写出思路。想看推导时，再点该题下方的「完整解析」。']
for i,(keys,clue) in enumerate(comparisons,1):
 method.append(f'**{i:02}**　'+' · '.join('['+k+'](自主练习.md#'+anchor(by_id[k])+')' for k in keys)+'　'+clue)
out('解题方法与查表.md',join(method))

# Use the same deterministic choice order as the app's non-shuffled mode.
def choice_order(z):
 seed=(z+23)*11311
 order=list(range(4))
 for m in (3,2,1):
  seed=seed*48271%2147483647
  j=(m+1)*seed//2147483647
  order[m],order[j]=order[j],order[m]
 return order
def quick_items():
 raw={}
 for f in sorted((work/'速练').glob('*.txt')):
  for ln in f.read_text(encoding='utf8').splitlines():
   if not ln.strip():continue
   if ln.startswith('@'):
    key='PS26-'+ln[1:].strip()
    assert key not in raw
    raw[key]=[]
   else:
    a=ln.strip().split(' || ')
    assert len(a)==6 and len(set(a[1:5]))==4 and all(a)
    raw[key].append(a)
 result=[]
 for q in allq:
  sid=q['id']
  assert len(q['units'])==len(raw[sid])
  for u,a in zip(q['units'],raw[sid]):
   stem=a[0]
   for tok,mark in (('@T','|'),('@F','![')):
    if tok in stem:stem=stem.replace(tok,'\n\n'+next(block for block in q['prompt'].split('\n\n') if block.startswith(mark)))
   order=choice_order(len(result))
   choices=[a[v+1] for v in order]
   answer='ABCD'[order.index(0)]
   uid=sid+'-P'+str(u['num'])
   result.append((q,u,uid,stem,choices,answer,a[5]))
 assert len(result)==199 and len(raw)==115
 return result
quick=quick_items()

def quick_markdown():
 questions=['# 概率论与数理统计 · 小问速练',navfor('小问速练'),
   '以下 199 道单选题按习题册的练习项改编。先独立作答，再点「核对答案」查看理由。需要完整推导时，点「对应详解」打开原题的相关步骤。',
   '本页的选项顺序与软件关闭「打乱选项」后新建的普通练习一致。随机顺序下请按选项内容核对。'+notation,
   '<a id="quick-index"></a>','## 目录','\n'.join(f'- [{group(m)}](#g{m:02})　{sum(q["i"]==m for q,*_ in quick)} 题' for m in range(1,17))]
 solutions=['## 答案和理由']
 last=0
 for n,(q,u,uid,stem,choices,correct,why) in enumerate(quick,1):
  if q['i']!=last:
   last=q['i']
   questions.extend([f'<a id="g{last:02}"></a>',f'## {group(last)}'])
   solutions.append(f'### {group(last)}')
  small='（'+u['label']+'）' if u['label'] else ''
  title=f'速练 {n:03}　原书第 {q["p"]} 页 · 题 {q["no"]}{small}'
  frag='#'+uid.lower() if u['label'] else ''
  detail=f'[对应详解]({link(q)}{frag})'
  questions.extend([f'<a id="u{n}"></a>',f'### {"★ " if u["star"] else ""}{title}',stem])
  questions.append('\n'.join(f'- **{c}**　{v}' for c,v in zip('ABCD',choices)))
  questions.append(f'[核对答案](#a{n}) · {detail} · [返回目录](#quick-index)')
  solutions.extend([f'<a id="a{n}"></a>',f'**{n:03}　{correct}**　{why}',f'[回到题目](#u{n}) · {detail}'])
 out('小问速练.md',join(questions+solutions))
quick_markdown()


w=work
data=base/'data'
data.mkdir(exist_ok=True)
target=data/'概率论与数理统计.sqlite3'
src=allq
code=260315
if target.exists():
 with sqlite3.connect(target.as_uri()+'?mode=ro',uri=True) as conn:
  assert conn.execute('pragma application_id').fetchone()[0]==code,'Other database already at destination'
 conn.close()
with tempfile.NamedTemporaryFile(dir=data,prefix='rebuild-prob-',suffix='.db',delete=False) as tmp:db=Path(tmp.name)
c=sqlite3.connect(db)
c.executescript(f'''
PRAGMA application_id={code};
PRAGMA user_version=2;
PRAGMA foreign_keys=ON;
CREATE TABLE sections(section TEXT PRIMARY KEY, chapter INTEGER, title TEXT);
CREATE TABLE questions(id TEXT PRIMARY KEY,chapter INTEGER,section TEXT REFERENCES sections,number TEXT,title TEXT,page INTEGER,pdf_page INTEGER,question TEXT,answer TEXT,note TEXT,figure TEXT,UNIQUE(section,number));
CREATE TABLE steps(id TEXT REFERENCES questions, step INTEGER, explanation TEXT, PRIMARY KEY(id,step));
CREATE INDEX q_page ON questions(page);
CREATE VIEW bank AS SELECT q.*,s.title section_title,(SELECT group_concat(explanation,char(10)||char(10)) FROM (SELECT explanation FROM steps st WHERE st.id=q.id ORDER BY step)) solution FROM questions q JOIN sections s USING(section);
CREATE TABLE study(id TEXT PRIMARY KEY REFERENCES questions, group_no INTEGER, starred INTEGER, hint TEXT, markdown TEXT);
CREATE TABLE topics(id TEXT REFERENCES questions, tag TEXT, PRIMARY KEY(id,tag));
CREATE INDEX ix_tag ON topics(tag);
CREATE VIEW tags AS SELECT id,tag FROM topics;
CREATE TABLE subquestions(unit_id TEXT PRIMARY KEY, id TEXT REFERENCES questions, ordinal INTEGER, label TEXT, title TEXT, starred INTEGER, prelude TEXT, solution TEXT, markdown TEXT, UNIQUE(id,ordinal));
CREATE INDEX ix_parent ON subquestions(id);
CREATE TABLE quick_quiz(
 unit_id TEXT PRIMARY KEY REFERENCES subquestions,
 quiz_no INTEGER UNIQUE NOT NULL, app_id TEXT UNIQUE NOT NULL, prompt TEXT NOT NULL,
 option_a TEXT NOT NULL, option_b TEXT NOT NULL, option_c TEXT NOT NULL, option_d TEXT NOT NULL,
 correct TEXT CHECK(correct IN ('A','B','C','D')) NOT NULL, rationale TEXT NOT NULL
);
CREATE TABLE related(id TEXT REFERENCES questions,other_id TEXT REFERENCES questions,prompt TEXT,PRIMARY KEY(id,other_id),CHECK(id<>other_id));
CREATE VIEW library AS SELECT bank.*,study.group_no,study.starred,study.hint,study.markdown,(SELECT group_concat(tag,'、') FROM tags WHERE tags.id=bank.id) keywords FROM bank JOIN study USING(id);
''')
for q in src:
 sid=q['id']; g=q['i']
 # Primary course chapter, with all original section numbers retained in section.
 ch=[1,1,2,3,4,4,5,5,5,3,3,5,4,6,7,8][g-1]
 s=q['section']
 c.execute('INSERT OR IGNORE INTO sections VALUES (?,?,?)',(s,ch,q['topic']))
 ref='题库/概率论与数理统计-2026春/'
 figures=re.findall(r'!\[.*?\]\((图/[^)]+)\)',q['prompt']+q['sol'])
 def fix(s):return s.replace('](图/',']('+ref+'图/')
 c.execute('INSERT INTO questions VALUES(?,?,?,?,?,?,?,?,?,?,?)',(sid,ch,s,str(q['no']),q['name'],q['p'],q['p']+1,fix(q['prompt']),q['ans'],q['check'],'\n'.join(ref+x for x in figures)))
 c.execute('INSERT INTO study VALUES(?,?,?,?,?)',(sid,g,int(q['star']),q['hint'],ref+'题目/'+sid+'.md'))
 for t in q['tags']:c.execute('INSERT INTO topics VALUES(?,?)',(sid,t))
 prelude=q['sol'][:q['units'][0]['start']].strip()
 for unit in q['units']:
  seq=unit['num']
  frag='#'+sid.lower()+'-p'+str(seq) if unit['label'] else ''
  c.execute('INSERT INTO subquestions VALUES (?,?,?,?,?,?,?,?,?)',(sid+'-P'+str(seq),sid,seq,unit['label'],unit['name'],int(unit['star']),fix(prelude),fix(unit['content']),ref+'题目/'+sid+'.md'+frag))
 steps=[]
 for part in q['sol'].split('\n\n'):
  if steps and (part.startswith(('$$','|','![')) or steps[-1].endswith(('，','得','为','如下','于是','所以','得到','满足'))):steps[-1]+='\n\n'+part
  else:steps.append(part)
 for k,p in enumerate(steps,1):c.execute('INSERT INTO steps VALUES(?,?,?)',(sid,k,fix(p)))
for ln in (w/'compare.txt').read_text(encoding='utf8').splitlines():
 ids,clue=ln.split(' | ')
 for a in ids.split():
  for b in ids.split():
   if a!=b and {'PS26-'+a,'PS26-'+b}<={q['id'] for q in src}:c.execute('INSERT INTO related VALUES (?,?,?)',('PS26-'+a,'PS26-'+b,clue))
for idx,(q,u,uid,stem,choices,answer,why) in enumerate(quick,1):
 app_id=q['id'][5:]+'.'+str(u['num'])
 c.execute('INSERT INTO quick_quiz VALUES (?,?,?,?,?,?,?,?,?,?)',(uid,idx,app_id,fix(stem),*choices,answer,why))
c.commit()
assert c.execute('SELECT count(*) FROM quick_quiz JOIN subquestions USING(unit_id)').fetchone()[0]==199
assert c.execute('PRAGMA integrity_check').fetchone()==('ok',)
assert not c.execute('PRAGMA foreign_key_check').fetchall()
assert c.execute('select count(*) from library where solution is not null').fetchone()[0]==len(src)
print('sections, questions, units, steps, tag links, unique tags', [c.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in ('sections','questions','subquestions','steps','tags','(select distinct tag from tags)')])
c.close()
db.replace(target)
print('Wrote',root,'and',target)
