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
function arcAnswer(st,ok){if(st.over)return{};const r={ok,coins:0,bonus:0};
  if(ok){st.correct++;st.step++;st.streak++;st.best=Math.max(st.best,st.streak);r.coins=ARC.PER;
    if(st.streak%ARC.STREAK_N===0){r.bonus=ARC.STREAK_BONUS;r.streak=st.streak}
    st.coins+=r.coins+r.bonus;st.gap=Math.min(ARC.GAP_MAX,st.gap+ARC.HIT);
    if(st.step>=ARC.LEN){st.escaped=true;st.over=true}}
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

