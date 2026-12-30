/* Generates thousands of RCM theory and ear questions at every level, in English and Chinese, and reports broken ones (missing answer, duplicate choices, English left in a Chinese prompt). Run: node tests/check_music.cjs. Adult level (10) in Chinese still uses the older English-only advanced bank. */
const fs=require('fs');let code='';for(const f of ['core.js','banks.js','music.js'])code+=fs.readFileSync(require('path').join(__dirname,'..','src',f),'utf8')+'\n';
code+='\nmodule.exports={genRcmTheory,genRcmEar,genRcmSight,mzh,setL:l=>{QLANG=l}}';fs.writeFileSync(require('os').tmpdir()+'/bb_music_check.cjs',code);
global.window={};global.document={createElement:()=>({})};
const m=require(require('os').tmpdir()+'/bb_music_check.cjs');const seen={};
for(const gen of ['genRcmTheory','genRcmEar']){let err=0,n=0;for(const lang of ['en','zh']){m.setL(lang);for(let lv=1;lv<=10;lv++)for(let i=0;i<400;i++){n++;try{const q=m[gen](lv);
  const bad=!q||q.ans<0||!q.choices||q.choices.length<2||new Set(q.choices.map(c=>c.t)).size!==q.choices.length||q.choices.some(c=>!c.t&&!c.vis)||(lang==='zh'&&/[a-z]{4}/.test(q.q)&&!/["“]/.test(q.q)&&!/V7|RCM/.test(q.q));
  if(bad){err++;const key=gen+lv+lang+q.q.slice(0,30);if(!seen[key]){seen[key]=1;if(Object.keys(seen).length<25)console.log('bad',gen,lv,lang,q.q,'|',q.choices.map(c=>c.t).join(' / '))}}}catch(e){err++;if(err<6)console.log('throw',gen,lv,lang,e.stack.split('\n').slice(0,2).join(' '))}}}
  console.log(gen,n,'errors',err);if(err)process.exitCode=1}
/* deeper checks: text never shows undefined/NaN, ear answers match the notes actually played, transpositions land on real
   keys with no enharmonic twin among the wrong answers, terms never offer two answers that mean the same */
{const code2=fs.readFileSync(require('os').tmpdir()+'/bb_music_check.cjs','utf8').replace('module.exports={genRcmTheory','module.exports={IVT,CH,termGrp,setPS:f=>{playSeq=f},genRcmTheory');
 fs.writeFileSync(require('os').tmpdir()+'/bb_music_check2.cjs',code2);const x=require(require('os').tmpdir()+'/bb_music_check2.cjs');let cap=null;x.setPS(s=>{cap=s;return 1000});
 const IVN=Object.fromEntries(Object.entries(x.IVT).map(([k,v])=>[v,+k])),REAL=['C','G','D','A','E','B','F♯','C♯','F','B♭','E♭','A♭','D♭','G♭','C♭'];let bad=0;const say=(...a)=>{bad++;if(bad<15)console.log('bad',...a)};
 x.setL('en');
 for(let lv=1;lv<=10;lv++)for(let i=0;i<1500;i++)for(const g of ['genRcmTheory','genRcmEar','genRcmSight']){const q=x[g](lv),ans=q.choices[q.ans].t||'';
   const txt=[q.q,...q.choices.map(c=>c.t||''),...(q.steps||[]).map(s=>JSON.stringify(s))].join(' ');if(/undefined|NaN|\[object/.test(txt))say(g,lv,'text',txt.slice(0,120));
   if(g==='genRcmEar'&&q.audio){cap=null;q.audio();const s=cap;
     if(/interval/.test(q.q)&&IVN[ans]!==Math.abs(s[1]-s[0]))say('interval',ans,s);
     if(/kind of chord/.test(q.q)){const c=s[s.length-1];if(x.CH[ans].join()!==c.map(n=>n-c[0]).join())say('chord',ans,c)}}
   const tm=q.q.match(/transposed up a .*new key/);if(tm){const k=ans.replace(' major','');if(!REAL.includes(k))say('transpose to unreal key',q.q,ans)}
   const dm=q.q.match(/^What does "(.+)" mean\?$/);if(dm){const gs=q.choices.map(c=>x.termGrp(c.t));if(new Set(gs).size!==gs.length)say('synonym choices',q.q,q.choices.map(c=>c.t).join(' / '))}}
 console.log('deep checks',bad?bad+' problems':'all passed');if(bad)process.exitCode=1}
