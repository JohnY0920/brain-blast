/* Generates thousands of RCM theory and ear questions at every level, in English and Chinese, and reports broken ones (missing answer, duplicate choices, English left in a Chinese prompt). Run: node tests/check_music.cjs. Adult level (10) in Chinese still uses the older English-only advanced bank. */
const fs=require('fs');let code='';for(const f of ['core.js','banks.js','music.js'])code+=fs.readFileSync(require('path').join(__dirname,'..','src',f),'utf8')+'\n';
code+='\nmodule.exports={genRcmTheory,genRcmEar,genRcmSight,mzh,setL:l=>{QLANG=l}}';fs.writeFileSync(require('os').tmpdir()+'/bb_music_check.cjs',code);
global.window={};global.document={createElement:()=>({})};
const m=require(require('os').tmpdir()+'/bb_music_check.cjs');const seen={};
for(const gen of ['genRcmTheory','genRcmEar']){let err=0,n=0;for(const lang of ['en','zh']){m.setL(lang);for(let lv=1;lv<=10;lv++)for(let i=0;i<400;i++){n++;try{const q=m[gen](lv);
  const bad=!q||q.ans<0||!q.choices||q.choices.length<2||new Set(q.choices.map(c=>c.t)).size!==q.choices.length||q.choices.some(c=>!c.t&&!c.vis)||(lang==='zh'&&/[a-z]{4}/.test(q.q)&&!/["“]/.test(q.q)&&!/V7|RCM/.test(q.q));
  if(bad){err++;const key=gen+lv+lang+q.q.slice(0,30);if(!seen[key]){seen[key]=1;if(Object.keys(seen).length<25)console.log('bad',gen,lv,lang,q.q,'|',q.choices.map(c=>c.t).join(' / '))}}}catch(e){err++;if(err<6)console.log('throw',gen,lv,lang,e.stack.split('\n').slice(0,2).join(' '))}}}
  console.log(gen,n,'errors',err);if(err)process.exitCode=1}
