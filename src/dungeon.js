/* ===== Brain Blast dungeon engine (pure logic, no DOM; needs battle.js) =====
   A team of 1 to 5 fights one boss. Every round each member answers their own question (own subject level),
   then the round is resolved here. See docs/dungeon.md for the rules and numbers. */
const DG={ROUNDS:15,TSEC:15,RUSH_SEC:10,WRONG:5,REVIVE_HP:30,REVIVE_STREAK:2,SPECIAL_EVERY:3,TEAM_HEAL:.6,MAX:5,SHIELD_PER:10,SMASH:.8,ENRAGE:1.5,DEF:.25,ATK:.25};
const DG_SUBJ=['math','spell','geo'];
/* hp is per team member; atk is the boss's normal hit; cycle is the special move order (every 3rd round) */
const DG_TIERS=[
  {tier:1,hp:70,atk:8,cycle:['smash','rush']},
  {tier:2,hp:78,atk:10,cycle:['shield','smash','rush']},
  {tier:3,hp:90,atk:12,cycle:['shield','smash','silence','rush'],enrage:.3}];
const DG_BOSSES={
  math:[['slime','Number Slime','数字史莱姆'],['golem','Fraction Golem','分数石巨人'],['drake','Equation Dragon','方程巨龙']],
  spell:[['slime','Letter Slime','字母史莱姆'],['golem','Word Golem','单词石巨人'],['drake','Grammar Dragon','语法巨龙']],
  geo:[['slime','Map Slime','地图史莱姆'],['golem','Mountain Golem','高山石巨人'],['drake','Globe Dragon','地球巨龙']]};
const DG_SPECIALS={
  smash:{gl:'💥',en:'Ground Smash',zh:'震地猛击',desc:{en:'Hits every team member at once.',zh:'同时攻击所有队员。'}},
  shield:{gl:'🛡️',en:'Rock Shield',zh:'岩石护盾',desc:{en:'Blocks the next 10 damage per team member.',zh:'挡住接下来的伤害（每个队员 10 点）。'}},
  rush:{gl:'⏱️',en:'Hurry Up',zh:'催促',desc:{en:'Next round everyone gets only 10 seconds.',zh:'下一回合每人只有 10 秒。'}},
  silence:{gl:'🤐',en:'Silence',zh:'沉默',desc:{en:'Next round no skills can fire.',zh:'下一回合不能发动技能。'}},
  enrage:{gl:'😡',en:'Enraged',zh:'狂暴',desc:{en:'Below 30% HP the boss hits 50% harder.',zh:'血量低于 30% 后，Boss 伤害 +50%。'}}};
/* passives: subject characters work only in their own subject's dungeons; aura characters help the whole team */
const DG_PASSIVE={
  pi:{subj:'math',atk:DG.ATK},abacus:{subj:'math',def:DG.DEF},
  quill:{subj:'spell',atk:DG.ATK},owl:{subj:'spell',def:DG.DEF},
  scout:{subj:'geo',atk:DG.ATK},turtle:{subj:'geo',def:DG.DEF},
  bard:{aura:'might',n:2},cleric:{aura:'regen',n:3},sage:{aura:'ward',n:3}};
/* how each dungeon character is unlocked: [kind, subject or count, tier] */
const DG_UNLOCK={pi:['tier','math',2],abacus:['tier','math',3],quill:['tier','spell',2],owl:['tier','spell',3],scout:['tier','geo',2],turtle:['tier','geo',3],
  bard:['clears',3],cleric:['clears',6],sage:['clears',9]};

function dgMember(id,char,name,bot){return Object.assign(btSide(char),{id,name,bot:!!bot,down:false,up:0})}
function dgStart(subj,tier,members){const T=DG_TIERS[tier-1],n=members.length,[key,en,zh]=DG_BOSSES[subj][tier-1],hp=T.hp*n;
  return{subj,tier,round:0,rushAt:0,silenceAt:0,team:members,
    boss:{key,en,zh,hp,max:hp,atk:T.atk,shield:0,dot:null,weak:null,frozen:0,enraged:false}}}
/* the boss's special move in a given round (1-based), or null */
function dgSpecialAt(st,round){if(round%DG.SPECIAL_EVERY)return null;const c=DG_TIERS[st.tier-1].cycle;return c[(round/DG.SPECIAL_EVERY-1)%c.length]}
/* what the boss does next: {k, in} (in = rounds from now, 1 = this coming round) */
function dgNext(st){for(let r=st.round+1;r<=DG.ROUNDS;r++){const k=dgSpecialAt(st,r);if(k)return{k,in:r-st.round}}return null}
const dgAlive=st=>st.team.filter(m=>!m.down);
function dgAura(st,kind){let n=0;for(const m of dgAlive(st)){const p=DG_PASSIVE[m.char];if(p&&p.aura===kind)n=Math.max(n,p.n)}return n}
const dgPass=(st,m)=>{const p=DG_PASSIVE[m.char];return p&&p.subj===st.subj?p:null};
/* this round's limits, for the UI and the bots */
const dgRush=st=>st.rushAt===st.round+1;
const dgSilenced=st=>st.silenceAt===st.round+1;

/* resolve one round. ans: {memberId:{ok,ch}} (missing = wrong). Returns {ev,over,result:'win'|'lose'|null,special}.
   Order: 1) the team hits the boss, 2) wrong answers cost HP, 3) skills fire (unless silenced),
   4) the boss acts (normal hit or its special move), 5) ongoing effects tick, 6) knock-outs and the result. */
function dgResolve(st,ans,rng=Math.random){
  st.round++;const ev=[],B=st.boss,T=DG_TIERS[st.tier-1],silenced=st.silenceAt===st.round,might=dgAura(st,'might'),ward=dgAura(st,'ward');
  for(const m of st.team){const r=ans[m.id]||{ok:false,ch:false};m.answered++;
    if(m.down){if(r.ok){m.up++;if(m.up>=DG.REVIVE_STREAK){m.down=false;m.up=0;m.hp=DG.REVIVE_HP;ev.push({t:'up',who:m.id})}else ev.push({t:'climb',who:m.id,n:m.up})}else m.up=0;continue}
    if(!r.ok)continue;m.correct++;
    let d=r.ch?BT.CH_HIT-2+Math.floor(rng()*5)+(BT_SKILLS[m.skill].bonus||0):BT_TYPES[m.type].hit(rng),crit=false;
    if(m.crit&&rng()<m.crit){d*=2;crit=true}
    if(m.double){d*=2;m.double=false;ev.push({t:'double',who:m.id})}
    const p=dgPass(st,m);if(p&&p.atk)d=Math.round(d*(1+p.atk));d+=might;
    let ab=0;if(B.shield>0&&B.hp>0){ab=Math.min(B.shield,d);B.shield-=ab;d-=ab}
    B.hp-=d;ev.push({t:'hit',who:m.id,n:d,crit,ch:!!r.ch,ab})}
  for(const m of st.team){const r=ans[m.id]||{};if(!m.down&&!r.ok){m.hp-=DG.WRONG;ev.push({t:'wrong',who:m.id,n:DG.WRONG})}}
  for(const m of st.team){const r=ans[m.id]||{};if(m.down)continue;
    if(r.ok&&r.ch){if(silenced)ev.push({t:'silenced',who:m.id});else if(m.hp>0)dgSkill(st,m,rng,ev)}
    if(!r.ok||r.ch){m.streak=0;m.chNext=false}else{m.streak++;if(m.streak>=BT.STREAK_FOR_CH)m.chNext=true}}
  const special=dgSpecialAt(st,st.round);
  if(B.hp>0){
    if(T.enrage&&!B.enraged&&B.hp<=B.max*T.enrage){B.enraged=true;ev.push({t:'enrage'})}
    let atk=Math.round(B.atk*(B.enraged?DG.ENRAGE:1));if(B.weak&&B.weak.t>0)atk=Math.max(1,atk-B.weak.n);atk=Math.max(1,atk-ward);
    if(B.frozen>0){B.frozen--;ev.push({t:'bfrozen'})}
    else{const up=dgAlive(st).filter(m=>m.hp>0);
      if(special)ev.push({t:'special',k:special});
      if(special==='smash')for(const m of up)dgHurt(st,m,Math.round(atk*DG.SMASH),ev,true);
      else if(up.length){const m=up[Math.floor(rng()*up.length)];dgHurt(st,m,atk,ev,false)}
      if(special==='shield'){B.shield=DG.SHIELD_PER*st.team.length;ev.push({t:'bshield',n:B.shield})}
      if(special==='rush')st.rushAt=st.round+1;
      if(special==='silence')st.silenceAt=st.round+1}}
  if(B.dot&&B.dot.t>0&&B.hp>0){B.hp-=B.dot.n;ev.push({t:'bdot',n:B.dot.n});B.dot.t--;if(!B.dot.t)B.dot=null}
  if(B.weak){B.weak.t--;if(B.weak.t<=0)B.weak=null}
  const regen=dgAura(st,'regen');if(regen&&B.hp>0)for(const m of dgAlive(st))if(m.hp>0&&m.hp<m.max){m.hp=Math.min(m.max,m.hp+regen);ev.push({t:'regen',who:m.id,n:regen})}
  for(const m of st.team)if(!m.down&&m.hp<=0){
    if(m.skill==='rebirth'&&!m.revived){m.revived=true;m.hp=20;ev.push({t:'revive',who:m.id})}
    else{m.down=true;m.hp=0;m.up=0;m.streak=0;m.chNext=false;m.shield=0;m.double=false;m.reflect=false;ev.push({t:'down',who:m.id})}}
  B.hp=Math.max(0,B.hp);
  const result=B.hp<=0?'win':!dgAlive(st).length?'lose':st.round>=DG.ROUNDS?'lose':null;
  return{ev,over:!!result,result,special}}

function dgHurt(st,m,d,ev,aoe){const p=dgPass(st,m);if(p&&p.def)d=Math.max(1,Math.round(d*(1-p.def)));
  if(m.shield>0){m.shield--;ev.push({t:'block',who:m.id,n:d});return}
  if(m.reflect){m.reflect=false;st.boss.hp-=d;ev.push({t:'reflect',who:m.id,n:d});return}
  m.hp-=d;ev.push({t:'bhit',who:m.id,n:d,aoe})}

/* A battle skill, turned into a team effect: heals reach the whole team (others get 60%), shields cover everyone once,
   debuffs land on the boss (freeze = it skips its next attack; "only 10 seconds" = its shield breaks). */
function dgSkill(st,m,rng,ev){const sk=BT_SKILLS[m.skill],me=btSide(m.char),foe=btSide('dino');me.hp=0;me.max=999;me.dot={n:1,t:1};
  const ctx={rng,spell:null},m0=btSnap(me),f0=btSnap(foe);sk.fx(me,foe,ctx);
  const heal=me.hp,eff=btDiff(m0,btSnap(me),f0,btSnap(foe));
  const B=st.boss,out=[];let team=0;
  if(heal>0){m.hp=Math.min(m.max,m.hp+heal);team=Math.round(heal*DG.TEAM_HEAL);for(const o of dgAlive(st))if(o!==m&&o.hp>0)o.hp=Math.min(o.max,o.hp+team)}
  for(const x of eff){
    if(x.k==='shield'){m.shield=Math.max(m.shield,x.n);for(const o of dgAlive(st))if(o!==m)o.shield=Math.max(o.shield,1);out.push(x)}
    else if(x.k==='double'){m.double=true;out.push(x)}
    else if(x.k==='reflect'){m.reflect=true;out.push(x)}
    else if(x.k==='dot'){B.dot={n:Math.max(x.n,B.dot?B.dot.n:0),t:Math.max(x.t,B.dot?B.dot.t:0)};out.push(x)}
    else if(x.k==='weak'){B.weak={n:Math.max(x.n,B.weak?B.weak.n:0),t:Math.max(x.t,B.weak?B.weak.t:0)};out.push(x)}
    else if(x.k==='frozen'){B.frozen=Math.max(B.frozen,1);out.push(x)}
    else if(x.k==='squeeze'){if(B.shield>0){B.shield=0;out.push({k:'break'})}}
    else if(x.k==='cleanse')out.push(x)}
  ev.push({t:'skill',who:m.id,skill:m.skill,spell:ctx.spell,bonus:sk.bonus||0,heal,team,eff:out})}

/* which dungeon characters a player has now earned. clears: [{sid,tier}] (wins only, any number of repeats) */
function dgEarned(clears){const best={},seen=new Set();for(const c of clears){best[c.sid]=Math.max(best[c.sid]||0,c.tier);seen.add(c.sid+':'+c.tier)}
  return Object.keys(DG_UNLOCK).filter(id=>{const u=DG_UNLOCK[id];return u[0]==='tier'?(best[u[1]]||0)>=u[2]:seen.size>=u[1]})}
/* highest tier a player may enter for a subject: 1 + best cleared tier */
function dgOpenTier(clears,sid){let b=0;for(const c of clears)if(c.sid===sid)b=Math.max(b,c.tier);return Math.min(3,b+1)}

if(typeof module!=='undefined')module.exports={DG,DG_SUBJ,DG_TIERS,DG_BOSSES,DG_SPECIALS,DG_PASSIVE,DG_UNLOCK,dgMember,dgStart,dgSpecialAt,dgNext,dgResolve,dgEarned,dgOpenTier,dgRush,dgSilenced};
