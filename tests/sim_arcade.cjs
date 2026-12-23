// Coin balance for the portal games (src/arcade.js): Stone Hop, the lane games (Lane Runner, Sky Gates) and Tower Defense.
// Prints the average payout per player type and game, and fails if a limit is broken.
const fs=require('fs'),vm=require('vm'),path=require('path');const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','arcade.js'),'utf8')+';this.X={ARC,TD,arcNew,arcAnswer,arcTick,arcPayout,arcRead,arcSlow,laneTime,tdNew,tdTick,tdBuild}',ctx);
const {ARC,TD,arcNew,arcAnswer,arcTick,arcPayout,arcRead,arcSlow,laneTime,tdNew,tdTick,tdBuild}=ctx.X;
const N=6000,LEN_Q=40,R=()=>Math.random();
const think=t=>Math.max(1.5,t*(0.6+R()*0.8));
function hop(p,t,g){const st=arcNew(arcSlow(g));let secs=0;while(!st.over){const tt=think(t),read=arcRead(LEN_Q);for(let s=0;s<tt&&!st.over;s+=.25)arcTick(st,.25,read-s);secs+=tt;if(st.over)break;arcAnswer(st,R()<p);secs+=1.2}return{st,secs}}
function lane(p,t,g){const st=arcNew(arcSlow(g));let secs=0;while(!st.over){const tt=think(t),T=laneTime(st,LEN_Q);const ok=tt<=T?R()<p:R()<1/3;secs+=Math.min(tt,T)+1;arcAnswer(st,ok)}return{st,secs}}
function td(p,t,g){const st=arcNew(arcSlow(g)),d=tdNew(arcSlow(g));let next=think(t);
  while(!st.over&&d.t<600){tdTick(d,st,.1);next-=.1;if(next<=0&&!st.over){const r=arcAnswer(st,R()<p,true);if(r.ok){d.energy+=1+(r.bonus?1:0)}next=think(t)+1;
    for(let k=0;k<4;k++){const lv=Math.min(...d.towers),i=[1,2,0,3].find(j=>d.towers[j]===lv);if(!tdBuild(d,i))break}}}
  return{st,secs:d.t}}
const kinds=[['grade 2, slow',.7,10,2],['grade 2, ok',.8,8,2],['average',.8,7,5],['good',.9,5,5],['top, fast',.97,3.5,7],['guessing',.34,2,7]];
let bad=[];
for(const [gname,fn] of [['Stone Hop',hop],['Lane games',lane],['Tower Defense',td]]){
  console.log(`\n${gname}\nplayer          | gross run1 | net run1 | net run3+ | finish % | minutes`);
  for(const [name,p,t,gr] of kinds){let g=0,g3=0,esc=0,sec=0;for(let i=0;i<N;i++){const {st,secs}=fn(p,t,gr);g+=arcPayout(st,0);g3+=arcPayout(st,2);esc+=st.escaped;sec+=secs}
    const G=g/N,G3=g3/N;console.log(`${name.padEnd(15)} | ${G.toFixed(0).padStart(10)} | ${(G-ARC.ENTRY).toFixed(0).padStart(8)} | ${(G3-ARC.ENTRY).toFixed(0).padStart(9)} | ${(100*esc/N).toFixed(0).padStart(8)} | ${(sec/N/60).toFixed(1)}`);
    if(name==='top, fast'&&G3-ARC.ENTRY>0)bad.push(gname+': top still gains after 2 runs');if(name==='guessing'&&G-ARC.ENTRY>-50)bad.push(gname+': guessing pays');
    if(name==='good'&&G-ARC.ENTRY<0)bad.push(gname+': good players lose');if(name==='average'&&G-ARC.ENTRY<-40)bad.push(gname+': average players lose too much')}}
console.log(bad.length?'\nFAIL '+bad.join('; '):'\nok');process.exit(bad.length?1:0)
