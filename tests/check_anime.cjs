const fs=require('fs');global.QLANG='en';
const src=f=>fs.readFileSync(require('path').join(__dirname,'..','src')+'/'+f,'utf8');
const m=src('music.js');const a=m.indexOf('const ANIME=[');const b=m.indexOf('];',a)+2;
eval((src('content_zh.js').replace(/^if\(typeof module.*$/m,'')+'\n'+m.slice(a,b)+'\n'+src('anime_more.js')+'\n'+src('games.js').replace(/function genGames[\s\S]*$/,'')+'\nglobal.A=ANIME.concat(GAMES);global.G=GAMES;global.Z=ANIME_ZH;').replace(/\bconst /g,'var '));
let bad=[];const seen=new Set();
for(const r of A){if(seen.has(r[0]))bad.push('dup '+r[0]);seen.add(r[0]);const z=Z[r[0]];if(!z){bad.push('nozh '+r[0]);continue}
 for(const it of [r,z]){const w=[it[2],it[3],it[4]];if(new Set([it[1],...w]).size!==4)bad.push('opts '+it[0]);
  if(it[0].toLowerCase().includes(String(it[1]).toLowerCase())&&String(it[1]).length>3)bad.push('answer in prompt: '+it[0])}}
console.log('anime+games',A.length,'games',G.length,'zh',A.filter(r=>Z[r[0]]).length);const real=bad.filter(b=>!b.includes("Nobita's last name"));console.log(real.length?real.join('\n'):'ok');if(real.length)process.exit(1);
