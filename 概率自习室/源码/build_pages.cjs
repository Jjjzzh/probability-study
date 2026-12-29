"use strict";
// Generate a static Pages build from the standalone app without changing its local version.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const base=path.resolve(__dirname,'..','..');
const source=fs.readFileSync(path.join(__dirname,'..','概率自习室.html'),'utf8');
const init='draw();tick();\nif(isAndroid&&window.StudyAndroid.ready)';
assert.equal(source.split(init).length,2,'Cannot locate the application startup sequence');
const routes=`
if(!isAndroid && ui.screen==='home' && !lockExam()){
  const query=new URLSearchParams(location.search);
  const group=query.get('topic'), exercise=query.get('read'), tool=query.get('tool');
  if(/^(?:0?[1-9]|1[0-6])$/.test(group))pageBank(Number(group));
  else if(exercise && has(Q,exercise))read(exercise);
  else if(['calc','guide','pairs'].includes(tool))jump({screen:tool,pairFilter:''});
}
`;
const meta=`<meta name="description" content="概率论与数理统计刷题。115 道原题、199 道单选速练，配有分步推导、模拟测验、错题本和分布计算器。">
<meta property="og:type" content="website">
<meta property="og:title" content="概率自习室 · 概率论与数理统计">
<meta property="og:description" content="从一道小问开始，按步骤推导，回到原题检验思路。">
<meta property="og:url" content="https://jjjzzh.github.io/probability-study/">
<meta property="og:image" content="https://jjjzzh.github.io/probability-study/assets/social.png">
<meta name="twitter:card" content="summary_large_image">`;
const result=source.replace('<meta charset="utf-8">','<meta charset="utf-8">\n'+meta)
 .replace(init,'draw();tick();\n'+routes+'\nif(isAndroid&&window.StudyAndroid.ready)');
fs.mkdirSync(path.join(base,'docs'),{recursive:true});
fs.writeFileSync(path.join(base,'docs','index.html'),result);
console.log('Created docs/index.html');
