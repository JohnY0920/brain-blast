/* Piano masters (src/piano.js): every piece has a melody and a known composer, every fact has 3 distinct wrong answers in both
   languages, and thousands of generated questions at levels 1-5 are well formed in English and Chinese. Run: node tests/check_piano.cjs */
const fs=require('fs'),path=require('path'),os=require('os');let code='';
for(const f of ['core.js','banks.js','music.js','piano.js'])code+=fs.readFileSync(path.join(__dirname,'..','src',f),'utf8')+'\n';
code+='\nmodule.exports={genPiano,PIANO_CLIP,PP,PC,PF,PIANO_MEL,PERA,setL:l=>{QLANG=l}}';fs.writeFileSync(os.tmpdir()+'/bb_piano_check.cjs',code);
global.window={};global.document={createElement:()=>({})};
const m=require(os.tmpdir()+'/bb_piano_check.cjs');let fails=0;const bad=(...a)=>{fails++;if(fails<30)console.log('bad',...a)};
for(const id in m.PP){const p=m.PP[id];if(!m.PIANO_MEL[id])bad('no melody',id);if(p[2]!=='anon'&&!m.PC[p[2]])bad('unknown composer',id);
  if(!(p[3]>=1&&p[3]<=10))bad('level',id);if(p[4]!==null&&!(p[4]>=1&&p[4]<=10))bad('rcm',id);if(!p[5]||!p[6])bad('note',id);}
for(const id in m.PP){if(!m.PIANO_CLIP[id])bad('no clip length',id);if(!fs.existsSync(path.join(__dirname,'..','public','piano',id+'.mp3')))bad('no clip file',id);}
for(const id in m.PIANO_MEL){const [beat,notes]=m.PIANO_MEL[id];if(!m.PP[id])bad('melody without piece',id);
  const len=notes.reduce((t,n)=>t+n[1]*beat,0);if(notes.length<4||len<1.5||len>13)bad('melody length',id,notes.length,len.toFixed(1));
  if(notes.some(n=>!(n[0]>=24&&n[0]<=100)||!(n[1]>0)))bad('note range',id);}
for(const f of m.PF){if(f.length!==7||f[4].length!==3)bad('fact shape',f[1]);const en=[f[3][0],...f[4].map(w=>w[0])],zh=[f[3][1],...f[4].map(w=>w[1])];
  if(new Set(en).size!==4||new Set(zh).size!==4)bad('fact choices repeat',f[1]);if(!/[一-鿿]/.test(f[2]))bad('fact zh',f[1]);}
for(const lang of ['en','zh']){m.setL(lang);for(let lv=1;lv<=10;lv++)for(let i=0;i<600;i++){let q;try{q=m.genPiano(lv)}catch(e){bad('crash',lv,lang,e.message);continue}
  if(!q||q.ans<0||!q.choices||q.choices.length!==4||new Set(q.choices.map(c=>c.t)).size!==4||q.choices.some(c=>!c.t))bad('question',lv,lang,q&&q.q,q&&q.choices.map(c=>c.t).join(' / '));
  if(lang==='zh'&&!/[一-鿿]/.test(q.q))bad('zh prompt',lv,q.q);
  if(q.pid&&m.PP[q.pid][3]>lv)bad('piece above level',lv,q.pid);}}
console.log(`check_piano: ${Object.keys(m.PP).length} pieces, ${Object.keys(m.PC).length} composers, ${m.PF.length} facts`,fails?`${fails} problems`:'all passed');if(fails)process.exitCode=1;
