/* Game Hall rules (no DOM, so the coin balance can be simulated in Node: node tests/sim_arcade.cjs).
   A run costs ARC.ENTRY coins. Each right answer earns coins, 5 in a row adds a streak bonus, reaching the end
   ("escaping") adds a bonus. The gross payout is capped, and from the third run of a game on the same day
   it is halved, so older kids who answer fast cannot farm coins all day. Questions come at the kid's own
   level, so the same accuracy is the same challenge at every grade.
   A chaser closes in (slower for younger kids: arcSlow) while the kid thinks (paused for a reading time that grows with the question length);
   right answers push it back. If it catches up the kid loses a heart and it drops back. 5 hearts. */
const ARC={ENTRY:100,HEARTS:5,LEN:30,PER:5,STREAK_N:5,STREAK_BONUS:5,ESCAPE:30,CAP:160,FULL_RUNS:2,LATE_X:.5,
  GAP0:100,GAP_MAX:100,HIT:22,MISS:12,CATCH_BACK:60,DECAY0:3.5,DECAY_STEP:.1,DECAY_MAX:6,READ0:1.5,READ_PER_CHAR:.04,READ_MAX:5.5};
const arcSlow=grade=>!grade?1:grade<=2?.6:grade<=4?.8:1;
const arcNew=(slow=1)=>({slow,step:0,hearts:ARC.HEARTS,gap:ARC.GAP0,streak:0,best:0,correct:0,wrong:0,coins:0,caught:0,over:false,escaped:false});
const arcRate=st=>Math.min(ARC.DECAY_MAX,ARC.DECAY0+ARC.DECAY_STEP*st.step)*(st.slow||1);
const arcRead=len=>Math.min(ARC.READ_MAX,ARC.READ0+ARC.READ_PER_CHAR*(len||0));
/* answer: returns what happened so the UI can animate it */
function arcAnswer(st,ok,noEnd){if(st.over)return{};const r={ok,coins:0,bonus:0};
  if(ok){st.correct++;st.step++;st.streak++;st.best=Math.max(st.best,st.streak);r.coins=ARC.PER;
    if(st.streak%ARC.STREAK_N===0){r.bonus=ARC.STREAK_BONUS;r.streak=st.streak}
    st.coins+=r.coins+r.bonus;st.gap=Math.min(ARC.GAP_MAX,st.gap+ARC.HIT);
    if(!noEnd&&st.step>=ARC.LEN){st.escaped=true;st.over=true}}
  else{st.wrong++;st.streak=0;st.hearts--;st.gap=Math.max(1,st.gap-ARC.MISS);if(st.hearts<=0)st.over=true}
  return r}
/* time passes while a question is up; dt in seconds, read = seconds of reading time left */
function arcTick(st,dt,read){if(st.over)return{};let t=dt;if(read>0)t=Math.max(0,dt-read);if(!t)return{};
  st.gap-=arcRate(st)*t;if(st.gap>0)return{};
  st.caught++;st.hearts--;st.streak=0;st.gap=ARC.CATCH_BACK;if(st.hearts<=0)st.over=true;return{caught:true}}
/* runIdx: how many runs of this game the kid already finished today (0 for the first) */
function arcPayout(st,runIdx){let g=Math.min(ARC.CAP,st.coins+(st.escaped?ARC.ESCAPE:0));if(runIdx>=ARC.FULL_RUNS)g=Math.round(g*ARC.LATE_X);return g}
/* 3 answer stones: the right one plus up to 2 wrong ones. Math questions (typed answers) get nearby numbers. */
function arcChoices(q,rnd=Math.random){
  if(q.kind==='choice'){const right=q.choices[q.ans],wrong=q.choices.filter((_,i)=>i!==q.ans).sort(()=>rnd()-.5).slice(0,2);
    const all=[right,...wrong].sort(()=>rnd()-.5);return{choices:all.map(c=>c.t),ans:all.indexOf(right)}}
  const a=Number(q.ans);if(!Number.isFinite(a)||String(q.ansText)!==String(q.ans))return null;
  const step=Math.abs(a)>=20?10:1,c=[a+1,a-1,a+2,a-2,a+step,a-step,a+3].filter((x,i,s)=>x>=0&&x!==a&&s.indexOf(x)===i).sort(()=>rnd()-.5).slice(0,2);
  if(c.length<2)return null;const all=[a,...c].sort(()=>rnd()-.5);return{choices:all.map(String),ans:all.indexOf(a)}}

/* ---- lane games (Lane Runner, Sky Gates): a row of 3 answer gates comes at the kid; the lane they are in when it
   arrives is their answer (they can also tap a lane to go at once). Time to arrive = base + reading time, a bit faster
   every gate, slower for younger kids. Same hearts, coins and 30-gate finish as Stone Hop (arcAnswer). */
const LANE={BASE:8,FASTER:.005,MIN:.6};
const laneTime=(st,len)=>(LANE.BASE+arcRead(len))*Math.max(LANE.MIN,1-LANE.FASTER*st.step)/(st.slow||1);
/* ---- Tower Defense: monsters walk a path of length 100 in waves; 4 tower spots. A right answer gives energy
   (+1, +1 more on a 5-in-a-row); energy builds or upgrades towers; a tower hits the monster furthest along within
   its range. A monster that gets through costs a heart; so does a wrong answer. Surviving all waves = escape bonus.
   The game ends with the last wave, not after 30 answers (arcAnswer(..., true)). */
const TD={SLOTS:[16,38,60,82],RANGE:14,DPS:[0,2.2,3.8,5.6],COST:[2,3,4],WAVES:7,START:3,FIRST:6,GAP:3.2,BREAK:7,
  N:w=>3+w,HP:w=>6+2.8*w,SPEED:w=>6+.6*w};
const tdNew=(slow=1)=>({t:0,wave:0,left:TD.N(0),next:TD.FIRST,mons:[],towers:[0,0,0,0],energy:TD.START,leaks:0,id:0,slow});
function tdBuild(td,i){const lv=td.towers[i];if(lv>=TD.COST.length)return false;const c=TD.COST[lv];if(td.energy<c)return false;td.energy-=c;td.towers[i]=lv+1;return true}
/* one simulation step; returns {leak, kill, spawn} counts for the UI */
function tdTick(td,st,dt){const ev={leak:0,kill:0,spawn:0};if(st.over)return ev;td.t+=dt;td.next-=dt;
  if(td.next<=0&&td.wave<TD.WAVES){if(td.left>0){td.mons.push({id:++td.id,x:0,hp:TD.HP(td.wave),max:TD.HP(td.wave),w:td.wave});td.left--;ev.spawn++;td.next=TD.GAP}
    if(td.left<=0){td.wave++;if(td.wave<TD.WAVES){td.left=TD.N(td.wave);td.next=TD.BREAK}}}
  for(const m of td.mons)m.x+=TD.SPEED(m.w)*(td.slow||1)*dt;
  td.towers.forEach((lv,i)=>{if(!lv)return;const p=TD.SLOTS[i];let tgt=null;for(const m of td.mons)if(m.hp>0&&Math.abs(m.x-p)<=TD.RANGE&&(!tgt||m.x>tgt.x))tgt=m;if(tgt){tgt.hp-=TD.DPS[lv]*dt;tgt.hit=lv}});
  for(const m of td.mons){if(m.hp<=0&&!m.dead){m.dead=1;ev.kill++}else if(m.x>=100&&!m.dead){m.dead=1;ev.leak++;td.leaks++;st.hearts--;st.streak=0}}
  td.mons=td.mons.filter(m=>!m.dead);if(st.hearts<=0)st.over=true;
  else if(td.wave>=TD.WAVES&&!td.mons.length){st.escaped=true;st.over=true}return ev}
