// Balance for the portal games (src/arcade.js): Stone Hop, the lane games (Lane Runner, Sky Gates) and Tower Defense.
// A run is a normal 10-question round; prints the average reward, finish rate and length per player type and game,
// and fails if a limit is broken.
const fs=require('fs'),vm=require('vm'),path=require('path');const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','arcade.js'),'utf8')+';this.X={ARC,TD,arcNew,arcAnswer,arcTick,arcReward,arcRead,arcSlow,laneTime,tdNew,tdTick,tdBuild}',ctx);
const {ARC,TD,arcNew,arcAnswer,arcTick,arcReward,arcRead,arcSlow,laneTime,tdNew,tdTick,tdBuild}=ctx.X;
const N=6000,LEN_Q=40,R=()=>Math.random();
const think=t=>Math.max(1.5,t*(0.6+R()*0.8));
function hop(p,t,g){const st=arcNew(arcSlow(g));let secs=0;while(!st.over){const tt=think(t),read=arcRead(LEN_Q);for(let s=0;s<tt&&!st.over;s+=.25)arcTick(st,.25,read-s);secs+=tt;if(st.over)break;arcAnswer(st,R()<p);secs+=1}return{st,secs}}
function lane(p,t,g){const st=arcNew(arcSlow(g));let secs=0;while(!st.over){const tt=think(t),T=laneTime(st,LEN_Q);const ok=tt<=T?R()<p:R()<1/3;
  secs+=(tt<=T?tt+(T-tt)/ARC.BOOST:T)+.8;arcAnswer(st,ok)}return{st,secs}}// a kid who knows the answer holds to speed up
function td(p,t,g){const st=arcNew(arcSlow(g)),d=tdNew(arcSlow(g));let next=think(t);
  while(!st.over&&d.t<600){const qs=st.n<ARC.LEN;tdTick(d,st,qs?.1:.1*ARC.BOOST);if(!qs)continue;next-=.1;if(next<=0&&!st.over){const ok=R()<p;arcAnswer(st,ok,true);if(ok){d.energy+=1+(st.streak%5===0?1:0)}next=think(t)+1;
    for(let k=0;k<4;k++){const lv=Math.min(...d.towers),i=[1,2,0,3].find(j=>d.towers[j]===lv);if(!tdBuild(d,i))break}}}
  return{st,secs:d.t}}
const kinds=[['grade 2, slow',.7,10,2],['grade 2, ok',.8,8,2],['average',.8,7,5],['good',.9,5,5],['top, fast',.97,3.5,7],['guessing',.34,2,7]];
let bad=[];
for(const [gname,fn] of [['Stone Hop',hop],['Lane games',lane],['Tower Defense',td]]){
  console.log(`\n${gname}\nplayer          | coins | items | finish % | perfect % | minutes`);
  for(const [name,p,t,gr] of kinds){let c=0,it=0,esc=0,pf=0,sec=0;for(let i=0;i<N;i++){const {st,secs}=fn(p,t,gr),w=arcReward(st);c+=w.coins;it+=w.items;esc+=st.escaped;pf+=w.perfect;sec+=secs}
    const F=100*esc/N,M=sec/N/60;console.log(`${name.padEnd(15)} | ${(c/N).toFixed(1).padStart(5)} | ${(it/N).toFixed(2).padStart(5)} | ${F.toFixed(0).padStart(8)} | ${(100*pf/N).toFixed(0).padStart(9)} | ${M.toFixed(1)}`);
    if(name==='guessing'&&F>10)bad.push(gname+': guessing finishes');if(name==='good'&&F<60)bad.push(gname+': good players rarely finish');
    if(name==='average'&&F<35)bad.push(gname+': average players rarely finish');if(M>2.5)bad.push(gname+': '+name+' runs too long')}}
console.log(bad.length?'\nFAIL '+bad.join('; '):'\nok');process.exit(bad.length?1:0)
