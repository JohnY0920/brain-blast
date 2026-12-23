/* Portal game rules (no DOM, so the balance can be simulated in Node: node tests/sim_arcade.cjs).
   Free to enter. A run is a normal round: ARC.LEN questions at the kid's own level, ARC.HEARTS hearts. The reward is a
   normal round's coins (1 per right answer, +10 for a perfect run) plus a bonus for finishing: coins and an item
   (2 items for a perfect run). Stone Hop has a chaser that closes in (slower for younger kids: arcSlow) while the kid
   thinks (paused for a reading time that grows with the question length); right answers push it back; if it catches
   up the kid loses a heart and it drops back. */
const ARC={LEN:10,HEARTS:3,PERFECT:10,FINISH:10,BOOST:3,
  GAP0:100,GAP_MAX:100,HIT:22,MISS:12,CATCH_BACK:60,DECAY0:4,DECAY_STEP:.3,DECAY_MAX:6,READ0:1.5,READ_PER_CHAR:.04,READ_MAX:5.5};
const arcSlow=grade=>!grade?1:grade<=2?.6:grade<=4?.8:1;
const arcNew=(slow=1)=>({slow,step:0,n:0,hearts:ARC.HEARTS,gap:ARC.GAP0,streak:0,best:0,correct:0,wrong:0,caught:0,over:false,escaped:false});
const arcRate=st=>Math.min(ARC.DECAY_MAX,ARC.DECAY0+ARC.DECAY_STEP*st.step)*(st.slow||1);
const arcRead=len=>Math.min(ARC.READ_MAX,ARC.READ0+ARC.READ_PER_CHAR*(len||0));
/* answer: returns what happened so the UI can animate it. noEnd: the run does not end on the last question (Tower Defense
   ends with its last wave) */
function arcAnswer(st,ok,noEnd){if(st.over)return{};const r={ok};st.n++;
  if(ok){st.correct++;st.step++;st.streak++;st.best=Math.max(st.best,st.streak);st.gap=Math.min(ARC.GAP_MAX,st.gap+ARC.HIT)}
  else{st.wrong++;st.streak=0;st.hearts--;st.gap=Math.max(1,st.gap-ARC.MISS);if(st.hearts<=0)st.over=true}
  if(!st.over&&!noEnd&&st.n>=ARC.LEN){st.escaped=true;st.over=true}
  return r}
/* time passes while a question is up; dt in seconds, read = seconds of reading time left */
function arcTick(st,dt,read){if(st.over)return{};let t=dt;if(read>0)t=Math.max(0,dt-read);if(!t)return{};
  st.gap-=arcRate(st)*t;if(st.gap>0)return{};
  st.caught++;st.hearts--;st.streak=0;st.gap=ARC.CATCH_BACK;if(st.hearts<=0)st.over=true;return{caught:true}}
const arcPerfect=st=>st.escaped&&!st.wrong&&!st.caught;
/* the reward at the end: {coins, items (count), perfect} */
function arcReward(st){const perfect=arcPerfect(st);return{coins:st.correct+(perfect?ARC.PERFECT:0)+(st.escaped?ARC.FINISH:0),items:st.escaped?(perfect?2:1):0,perfect}}
/* 3 answer stones: the right one plus up to 2 wrong ones. Math questions (typed answers) get nearby numbers. */
function arcChoices(q,rnd=Math.random){
  if(q.kind==='choice'){const right=q.choices[q.ans],wrong=q.choices.filter((_,i)=>i!==q.ans).sort(()=>rnd()-.5).slice(0,2);
    const all=[right,...wrong].sort(()=>rnd()-.5);return{choices:all.map(c=>c.t),ans:all.indexOf(right)}}
  const a=Number(q.ans);if(!Number.isFinite(a)||String(q.ansText)!==String(q.ans))return null;
  const step=Math.abs(a)>=20?10:1,c=[a+1,a-1,a+2,a-2,a+step,a-step,a+3].filter((x,i,s)=>x>=0&&x!==a&&s.indexOf(x)===i).sort(()=>rnd()-.5).slice(0,2);
  if(c.length<2)return null;const all=[a,...c].sort(()=>rnd()-.5);return{choices:all.map(String),ans:all.indexOf(a)}}

/* ---- lane games (Lane Runner, Sky Gates): a row of 3 answer gates comes at the kid; the lane they are in when it
   arrives is their answer (they can also tap a lane to go at once, or hold the screen to speed up: ARC.BOOST).
   Time to arrive = base + reading time, a bit faster every gate, slower for younger kids. */
const LANE={BASE:6,FASTER:.015,MIN:.8};
const laneTime=(st,len)=>(LANE.BASE+arcRead(len))*Math.max(LANE.MIN,1-LANE.FASTER*st.step)/(st.slow||1);
/* ---- Tower Defense: monsters walk a path of length 100 in waves; 4 tower spots. A right answer gives energy
   (+1, +1 more on a 5-in-a-row); energy builds or upgrades towers; a tower hits the monster furthest along within
   its range. A monster that gets through costs a heart (counted in st.caught); so does a wrong answer. Questions stop
   after ARC.LEN; the game ends with the last wave (arcAnswer(..., true)); surviving all waves = finishing. */
const TD={SLOTS:[16,38,60,82],RANGE:15,DPS:[0,2.6,4.4,6.4],COST:[2,3,4],WAVES:4,START:3,FIRST:5,GAP:2.6,BREAK:5,
  N:w=>3+w,HP:w=>6+3.2*w,SPEED:w=>6.5+.8*w};
const tdNew=(slow=1)=>({t:0,wave:0,left:TD.N(0),next:TD.FIRST,mons:[],towers:[0,0,0,0],aim:[0,0,0,0],energy:TD.START,leaks:0,id:0,slow});
function tdBuild(td,i){const lv=td.towers[i];if(lv>=TD.COST.length)return false;const c=TD.COST[lv];if(td.energy<c)return false;td.energy-=c;td.towers[i]=lv+1;return true}
/* one simulation step; returns {leak, kill, spawn} counts for the UI */
function tdTick(td,st,dt){const ev={leak:0,kill:0,spawn:0};if(st.over)return ev;td.t+=dt;td.next-=dt;
  if(td.next<=0&&td.wave<TD.WAVES){if(td.left>0){td.mons.push({id:++td.id,x:0,hp:TD.HP(td.wave),max:TD.HP(td.wave),w:td.wave});td.left--;ev.spawn++;td.next=TD.GAP}
    if(td.left<=0){td.wave++;if(td.wave<TD.WAVES){td.left=TD.N(td.wave);td.next=TD.BREAK}}}
  for(const m of td.mons)m.x+=TD.SPEED(m.w)*(td.slow||1)*dt;
  td.towers.forEach((lv,i)=>{if(!lv)return;const p=TD.SLOTS[i];let tgt=null;for(const m of td.mons)if(m.hp>0&&Math.abs(m.x-p)<=TD.RANGE&&(!tgt||m.x>tgt.x))tgt=m;td.aim[i]=tgt?tgt.id:0;if(tgt){tgt.hp-=TD.DPS[lv]*dt;tgt.hit=lv}});
  for(const m of td.mons){if(m.hp<=0&&!m.dead){m.dead=1;ev.kill++}else if(m.x>=100&&!m.dead){m.dead=1;ev.leak++;td.leaks++;st.caught++;st.hearts--;st.streak=0}}
  td.mons=td.mons.filter(m=>!m.dead);if(st.hearts<=0)st.over=true;
  else if(td.wave>=TD.WAVES&&!td.mons.length){st.escaped=true;st.over=true}return ev}
