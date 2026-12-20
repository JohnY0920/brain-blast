// Science bank check: every question unique across grades, 4 distinct options, a Chinese twin with 4 distinct options.
const fs=require('fs'),path=require('path');global.QLANG='en';const src=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const s=src('banks.js'),a=s.indexOf('const SCI={'),b=s.indexOf('};',a)+2;
eval(s.slice(a,b).replace('const SCI','global.SCI'));eval(s.slice(s.indexOf('SCI[10]='),s.indexOf('\n',s.indexOf('SCI[10]='))));
const z=src('content_zh.js');eval(z.slice(z.indexOf('const SCI_ZH'),z.indexOf('};',z.indexOf('const SCI_ZH'))+2).replace('const SCI_ZH','global.SCI_ZH'));
eval(src('science_more.js'));
const seen=new Map(),bad=[];let n=0;
for(const k in SCI)for(const r of SCI[k]){n++;if(seen.has(r[0]))bad.push('dup '+r[0]);seen.set(r[0],k);if(new Set(r.slice(1,5)).size!==4)bad.push('opts '+r[0]);
  const t=SCI_ZH[r[0]];if(!t)bad.push('nozh '+r[0]);else if(new Set(t.slice(1,5)).size!==4)bad.push('zh opts '+r[0])}
console.log('science',n,'questions;',Object.keys(SCI).map(k=>k+':'+SCI[k].length).join(' '));console.log(bad.length?bad.join('\n'):'ok');if(bad.length)process.exit(1);
