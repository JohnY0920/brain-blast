// Coin balance for the Game Hall (src/arcade.js). Prints the average payout per player type and checks the limits.
const fs=require('fs'),vm=require('vm'),path=require('path');const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','arcade.js'),'utf8')+';this.X={ARC,arcNew,arcAnswer,arcTick,arcPayout,arcRead,arcChoices}',ctx);
const {ARC,arcNew,arcAnswer,arcTick,arcPayout,arcRead}=ctx.X;const arcSlow=g=>vm.runInContext(`arcSlow(${g})`,ctx);
const N=20000,LEN_Q=40; // typical question length in characters
function run(p,tMean,grade){const st=arcNew(arcSlow(grade));let secs=0;
  while(!st.over){const t=Math.max(1.5,tMean*(0.6+Math.random()*0.8)),read=arcRead(LEN_Q);
    for(let s=0;s<t&&!st.over;s+=.25)arcTick(st,.25,read-s);secs+=t;if(st.over)break;arcAnswer(st,Math.random()<p);secs+=1.2}
  return{st,secs}}
const kinds=[['grade 2, slow',.7,10,2],['grade 2, ok',.8,8,2],['average',.8,7,5],['good',.9,5,5],['top, fast',.97,3.5,7],['guessing',.34,2,7]];
let bad=[];console.log('player          | gross run1 | net run1 | net run3+ | escape % | caught/run | minutes');
for(const [name,p,t,gr] of kinds){let g=0,g3=0,esc=0,c=0,sec=0;for(let i=0;i<N;i++){const {st,secs}=run(p,t,gr);g+=arcPayout(st,0);g3+=arcPayout(st,2);esc+=st.escaped;c+=st.caught;sec+=secs}
  const G=g/N,G3=g3/N;console.log(`${name.padEnd(15)} | ${G.toFixed(0).padStart(10)} | ${(G-ARC.ENTRY).toFixed(0).padStart(8)} | ${(G3-ARC.ENTRY).toFixed(0).padStart(9)} | ${(100*esc/N).toFixed(0).padStart(8)} | ${(c/N).toFixed(2).padStart(10)} | ${(sec/N/60).toFixed(1)}`);
  if(name==='top, fast'&&G-ARC.ENTRY>ARC.CAP-ARC.ENTRY)bad.push('top over cap');if(name==='top, fast'&&G3-ARC.ENTRY>0)bad.push('top still gains after 2 runs');if(name==='guessing'&&G-ARC.ENTRY>-50)bad.push('guessing pays');}
console.log(bad.length?'FAIL '+bad.join('; '):'ok');process.exit(bad.length?1:0)
