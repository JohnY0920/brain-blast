/* ===== Brain Blast dungeon engine (pure logic, no DOM; needs battle.js) =====
   A team of 1 to 5 fights one boss. Every round each member answers their own question (own subject level),
   then the round is resolved here. See docs/dungeon.md for the rules and numbers. */
const DG={COMBO:.2,CROWD:.05,TIERS:5,ROUNDS:15,TSEC:15,RUSH_SEC:10,WRONG:5,REVIVE_HP:30,REVIVE_STREAK:2,MAX:5,SHIELD_PER:15,SMASH:1.2,FOCUS:2.6,DRAIN_HEAL:2,CURSE:[6,3],REGEN:.15,ENRAGE:1.5,DEF:.25,ATK:.25,SUBJ_BOTH:.2};
const DG_SUBJ=['math','zh','spell','fr','jp','sci','geo','biz','theory','ear','sight','piano'];
/* each subject's bosses have an element (see BT_ELEM in battle.js) */
const DG_BOSS_EL={math:'thunder',zh:'dark',spell:'water',fr:'water',jp:'wood',sci:'fire',geo:'wood',biz:'thunder',theory:'fire',ear:'dark',sight:'thunder',piano:'water'};
/* phase 2 (difficulty 2+): when the boss first drops to half HP it shakes off its weaken, burn and freeze, hits 2 harder,
   and calls a Question Storm for the next round: half the time to answer, team hits ×1.5 */
const DG_PHASE={tier:3,heal:.15,atk:3,stormHit:1.5,stormSec:8};
/* team combo skills: two members unleash a skill or ultimate in the same round and both answer right */
const DG_TCOMBO={'fire+thunder':{gl:'🌩️',en:'Thunder Blaze',zh:'雷火爆',dmg:18},'water+wood':{gl:'🌸',en:'Bloom Tide',zh:'花开潮涌',heal:12},
  'fire+wood':{gl:'🔥',en:'Wildfire',zh:'燎原之火',dot:[6,3]},'thunder+water':{gl:'🌀',en:'Storm Surge',zh:'风暴巨浪',freeze:1,dmg:6},
  'fire+water':{gl:'♨️',en:'Steam Burst',zh:'蒸汽爆发',dmg:12,cleanse:1},'thunder+wood':{gl:'🌳',en:'Lightning Grove',zh:'雷电森林',shield:1},
  dark:{gl:'🌑',en:'Shadow Pact',zh:'暗影契约',weak:[4,2],dmg:8},twin:{gl:'✨',en:'Twin Power',zh:'双子之力',dmg:15}};
const DG_FUSION=20;/* both used ultimates: +20 more damage ("Ultimate Fusion") */
function dgComboKey(a,b){if(a===b)return'twin';if(a==='dark'||b==='dark')return'dark';return[a,b].sort().join('+')}
/* hp is per team member; atk is the boss's normal hit; every: a special move every N rounds, in cycle order;
   twin: normal attacks hit 2 different members (teams of 3 or more);
   fury: the boss hits harder as it loses HP: hit × (1 + fury × share of HP lost), so at the end it hits up to (1 + fury) times as hard */
/* fewer boss moves, but each one hits hard; difficulty 3+ bosses have a phase 2 (DG_PHASE) */
const DG_TIERS=[
  {tier:1,hp:140,atk:8,every:4,fury:.3,cycle:['smash','focus']},
  {tier:2,hp:190,atk:9,every:3,fury:.4,cycle:['smash','drain','curse']},
  {tier:3,hp:140,atk:11,every:3,fury:.5,cycle:['curse','smash','shield','focus'],twin:true},
  {tier:4,hp:158,atk:12,every:3,fury:.6,cycle:['smash','curse','focus','drain','silence'],twin:true},
  {tier:5,hp:162,atk:13,every:3,fury:.7,cycle:['smash','focus','curse','drain','silence','smash'],twin:true}];
/* bosses for difficulties 4 and 5 are darker versions of the difficulty-3 boss */
const DG_TIER_PREFIX=[null,null,null,['Shadow ','暗影'],['Legendary ','传说']];
/* past Legend the difficulties go on forever as Mythic 1, 2, 3...: each step +3% boss HP, +1 attack every 3 steps, a bit more fury */
const DG_MYTHIC={HP:.03,ATK_EVERY:3,FURY:.02};
function dgT(t){if(t<=DG_TIERS.length)return DG_TIERS[t-1];const L=DG_TIERS[DG_TIERS.length-1],m=t-DG_TIERS.length;
  return{tier:t,hp:Math.round(L.hp*(1+DG_MYTHIC.HP*m)),atk:L.atk+Math.ceil(m/DG_MYTHIC.ATK_EVERY),every:3,fury:Math.min(.95,L.fury+DG_MYTHIC.FURY*m),cycle:L.cycle,twin:true}}
const DG_BOSSES={
  math:[['slime','Number Slime','数字史莱姆'],['golem','Fraction Golem','分数石巨人'],['drake','Equation Dragon','方程巨龙']],
  zh:[['slime','Ink Slime','墨水史莱姆'],['golem','Stroke Golem','笔画石巨人'],['drake','Brush Dragon','毛笔巨龙']],
  spell:[['slime','Letter Slime','字母史莱姆'],['golem','Word Golem','单词石巨人'],['drake','Grammar Dragon','语法巨龙']],
  fr:[['slime','Croissant Slime','可颂史莱姆'],['golem','Accent Golem','重音石巨人'],['drake','Verb Dragon','动词巨龙']],
  jp:[['slime','Kana Slime','假名史莱姆'],['golem','Kanji Golem','汉字石巨人'],['drake','Sakura Dragon','樱花巨龙']],
  sci:[['slime','Goo Slime','黏液史莱姆'],['golem','Crystal Golem','水晶石巨人'],['drake','Volcano Dragon','火山巨龙']],
  geo:[['slime','Map Slime','地图史莱姆'],['golem','Mountain Golem','高山石巨人'],['drake','Globe Dragon','地球巨龙']],
  biz:[['slime','Coin Slime','金币史莱姆'],['golem','Market Golem','市场石巨人'],['drake','Startup Dragon','创业巨龙']],
  theory:[['slime','Note Slime','音符史莱姆'],['golem','Chord Golem','和弦石巨人'],['drake','Symphony Dragon','交响巨龙']],
  ear:[['slime','Echo Slime','回声史莱姆'],['golem','Drum Golem','鼓声石巨人'],['drake','Thunder Dragon','雷鸣巨龙']],
  sight:[['slime','Staff Slime','五线谱史莱姆'],['golem','Tempo Golem','节拍石巨人'],['drake','Clef Dragon','谱号巨龙']],
  piano:[['slime','Key Slime','琴键史莱姆'],['golem','Metronome Golem','节拍器石巨人'],['drake','Grand Piano Dragon','三角钢琴巨龙']]};
const DG_SPECIALS={
  smash:{gl:'💥',en:'Ground Smash',zh:'震地猛击',desc:{en:'Hits every team member at once.',zh:'同时攻击所有队员。'}},
  focus:{gl:'🎯',en:'Crushing Blow',zh:'重击弱者',desc:{en:`A huge hit (×${DG.FOCUS}) on the member with the least HP.`,zh:`对血量最少的队员造成重击（×${DG.FOCUS}）。`}},
  drain:{gl:'🩸',en:'Life Drain',zh:'生命吸取',desc:{en:`Hits one member and heals the boss by ${DG.DRAIN_HEAL} times that much.`,zh:`攻击一名队员，并给自己回复 ${DG.DRAIN_HEAL} 倍的血。`}},
  curse:{gl:'☠️',en:'Curse',zh:'诅咒',desc:{en:`Everyone loses ${DG.CURSE[0]} HP a round for ${DG.CURSE[1]} rounds (a cleanse removes it).`,zh:`全队每回合 −${DG.CURSE[0]} 血，持续 ${DG.CURSE[1]} 回合（净化技能可以解除）。`}},
  shield:{gl:'🛡️',en:'Rock Shield',zh:'岩石护盾',desc:{en:'Blocks the next 10 damage per team member.',zh:'挡住接下来的伤害（每个队员 10 点）。'}},
  regen:{gl:'💚',en:'Regenerate',zh:'再生',desc:{en:'The boss heals 10% of its HP.',zh:'Boss 回复 10% 的血。'}},
  rush:{gl:'⏱️',en:'Hurry Up',zh:'催促',desc:{en:'Next round everyone gets only 10 seconds.',zh:'下一回合每人只有 10 秒。'}},
  silence:{gl:'🤐',en:'Silence',zh:'沉默',desc:{en:'Next round no skills can fire.',zh:'下一回合不能发动技能。'}},
  twin:{gl:'⚔️',en:'Twin Strike',zh:'双重攻击',desc:{en:'Normal attacks hit 2 members (teams of 3 or more).',zh:'普通攻击同时打 2 名队员（3 人以上的队伍）。'}},
  enrage:{gl:'😡',en:'Fury',zh:'越战越猛',desc:{en:'The boss hits harder as it loses HP.',zh:'Boss 血越少，攻击越高。'}}};
/* passives: subject characters work only in their own subject's dungeons; aura characters help the whole team */
const DG_PASSIVE={
  pi:{subj:'math',atk:DG.ATK},abacus:{subj:'math',def:DG.DEF},
  quill:{subj:'spell',atk:DG.ATK},owl:{subj:'spell',def:DG.DEF},
  scout:{subj:'geo',atk:DG.ATK},turtle:{subj:'geo',def:DG.DEF},
  brush:{subj:'zh',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},chef:{subj:'fr',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},samurai:{subj:'jp',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},
  chemist:{subj:'sci',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},tycoon:{subj:'biz',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},maestro:{subj:'theory',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},
  drummer:{subj:'ear',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},pianist:{subj:'sight',atk:DG.SUBJ_BOTH,def:DG.SUBJ_BOTH},
  bard:{aura:'might',n:2},cleric:{aura:'regen',n:3},sage:{aura:'ward',n:3},captain:{aura:'combo',n:.15}};
/* how each dungeon character is unlocked: [kind, subject or count, tier] */
const DG_UNLOCK={pi:['tier','math',2],abacus:['tier','math',3],quill:['tier','spell',2],owl:['tier','spell',3],scout:['tier','geo',2],turtle:['tier','geo',3],
  brush:['tier','zh',3],chef:['tier','fr',3],samurai:['tier','jp',3],chemist:['tier','sci',3],tycoon:['tier','biz',3],maestro:['tier','theory',3],drummer:['tier','ear',3],pianist:['tier','sight',3],
  bard:['clears',3],cleric:['clears',8],sage:['clears',15],captain:['team',1]};
/* skills: only these reach the whole team. Heals, shields and cleanses of every other skill go to ONE member the
   caster picks (themselves included). SELF skills always help only the caster. */
const DG_TEAM_SKILLS=['anthem','blessing','starfall'];
const DG_SELF_SKILLS=['soulsteal','rebirth','meteor','magic','powerup','magma'];

function dgMember(id,char,name,bot,lv){return Object.assign(btLevel(btSide(char),lv||1),{id,name,bot:!!bot,down:false,up:0})}
function dgBoss(subj,tier){const b=DG_BOSSES[subj][Math.min(tier,3)-1],p=tier>DG_TIERS.length?[`Mythic ${tier-DG_TIERS.length} `,`神话 ${tier-DG_TIERS.length} `]:DG_TIER_PREFIX[tier-1];return p?[b[0],p[0]+b[1],p[1]+b[2]]:b}
/* boss HP: per-member HP × team size, plus 5% for every member beyond 3 (bigger teams share hits and heal each other) */
const dgBossHp=(tier,n)=>Math.round(dgT(tier).hp*n*(1+DG.CROWD*Math.max(0,n-3)));
function dgStart(subj,tier,members){const T=dgT(tier),n=members.length,[key,en,zh]=dgBoss(subj,tier),hp=dgBossHp(tier,n);
  return{subj,tier,round:0,rushAt:0,silenceAt:0,team:members,
    boss:{key,en,zh,hp,max:hp,atk:T.atk,shield:0,dot:null,weak:null,frozen:0,fury:0,el:DG_BOSS_EL[subj]||'thunder',phase:1}}}
/* the boss's current hit, before weaken and auras */
const dgBossAtk=(st)=>{const B=st.boss,T=dgT(st.tier);return Math.round(B.atk*(1+T.fury*(1-Math.max(0,B.hp)/B.max)))};
/* the boss's special move in a given round (1-based), or null */
function dgSpecialAt(st,round){const T=dgT(st.tier);if(round%T.every)return null;return T.cycle[(round/T.every-1)%T.cycle.length]}
/* what the boss does next: {k, in} (in = rounds from now, 1 = this coming round) */
function dgNext(st){for(let r=st.round+1;r<=(st.rounds||DG.ROUNDS);r++){const k=dgSpecialAt(st,r);if(k)return{k,in:r-st.round}}return null}
const dgAlive=st=>st.team.filter(m=>!m.down);
function dgAura(st,kind){let n=0;for(const m of dgAlive(st)){const p=DG_PASSIVE[m.char];if(p&&p.aura===kind)n=Math.max(n,p.n)}return n}
const dgPass=(st,m)=>{const p=DG_PASSIVE[m.char];return p&&p.subj===st.subj?p:null};
/* this round's limits, for the UI and the bots */
const dgRush=st=>st.rushAt===st.round+1;
const dgSilenced=st=>st.silenceAt===st.round+1;
const dgStorm=st=>st.stormAt===st.round+1;
/* what a skill does, measured on a test copy: {heal, shield, cleanse} */
function dgSkillKind(skill){const me=btSide('dino'),foe=btSide('dino');me.skill=skill;me.hp=0;me.max=999;me.dot={n:1,t:1};const m0=btSnap(me),f0=btSnap(foe);
  BT_SKILLS[skill].fx(me,foe,{rng:()=>0,spell:null});const e=btDiff(m0,btSnap(me),f0,btSnap(foe));
  return{heal:me.hp,shield:e.some(x=>x.k==='shield'),cleanse:e.some(x=>x.k==='cleanse')}}
/* does this skill ask the caster to pick a teammate? */
function dgNeedsTarget(skill){if(DG_TEAM_SKILLS.includes(skill)||DG_SELF_SKILLS.includes(skill))return false;const k=dgSkillKind(skill);return k.heal>0||k.shield||k.cleanse}
/* default pick (computer teammates, or nobody picked in time): the standing member with the lowest share of HP */
function dgAutoTarget(st,m){const up=dgAlive(st).filter(x=>x.hp>0);if(!up.length)return m.id;return up.slice().sort((a,b)=>a.hp/a.max-b.hp/b.max||(b.dot?1:0)-(a.dot?1:0))[0].id}

/* resolve one round. ans: {memberId:{ok,ch,fast,use,tgt}} (missing = wrong). Returns {ev,over,result:'win'|'lose'|null,special}.
   Order: 0) armed skills and ultimates fire (unless silenced), 1) the team hits the boss, 2) wrong answers cost HP,
   3) energy and streaks, 4) the boss acts (normal hit and/or its special move), 5) ongoing effects tick, 6) knock-outs and the result. */
function dgResolve(st,ans,rng=Math.random){
  st.round++;const ev=[],B=st.boss,T=dgT(st.tier),silenced=st.silenceAt===st.round,storm=st.stormAt===st.round,cast=[],might=dgAura(st,'might'),ward=dgAura(st,'ward');
  /* team combo: 2+ standing members and every one of them answered right this round */
  const standing=st.team.filter(m=>!m.down),combo=standing.length>=2&&standing.every(m=>(ans[m.id]||{}).ok),cboost=combo?DG.COMBO+dgAura(st,'combo'):0;
  if(combo)ev.push({t:'combo',n:Math.round(cboost*100)});
  /* armed skills and ultimates fire first (answer right), so heals, shields and freezes work before the boss acts;
     a wrong answer loses half the energy; Silence stops them without cost */
  const extra={};
  for(const m of st.team){const r=ans[m.id]||{};if(r.item&&btUseItem(m,r.item))ev.push({t:'item',who:m.id,item:r.item})}
  for(const m of st.team){const r=ans[m.id]||{},use=r.use==='ult'||r.use==='skill'?r.use:null;if(!use||m.down||m.hp<=0)continue;const cost=btCost(use);if(m.en<cost)continue;
    if(silenced){ev.push({t:'silenced',who:m.id});continue}
    if(!r.ok){const lost=Math.ceil(cost/2);m.en-=lost;ev.push({t:'fizzle',who:m.id,use,n:lost});continue}
    m.en-=cost;extra[m.id]=use==='ult'?dgUlt(st,m,rng,ev):dgSkill(st,m,r.tgt,rng,ev);cast.push([m,use])}
  if(cast.length>=2)dgTeamCombo(st,cast,ev);
  for(const m of st.team){const r=ans[m.id]||{ok:false,ch:false};m.answered++;
    if(m.down){if(r.ok){m.up++;if(m.up>=DG.REVIVE_STREAK){m.down=false;m.up=0;m.hp=DG.REVIVE_HP;ev.push({t:'up',who:m.id})}else ev.push({t:'climb',who:m.id,n:m.up})}else m.up=0;continue}
    if(!r.ok)continue;m.correct++;
    let d=r.ch?BT.CH_HIT-2+Math.floor(rng()*5):BT_TYPES[m.type].hit(rng)+(m.hitPlus||0),crit=false;
    if(m.crit&&rng()<m.crit){d*=2;crit=true}
    d+=extra[m.id]||0;
    if(m.double){d*=2;m.double=false;ev.push({t:'double',who:m.id})}
    const p=dgPass(st,m);if(p&&p.atk)d=Math.round(d*(1+p.atk));if(cboost)d=Math.round(d*(1+cboost));d+=might;
    const rel=btElemRel(m.el,B.el);d=Math.round(d*btElemMul(m.el,B.el));if(storm)d=Math.round(d*DG_PHASE.stormHit);
    let ab=0;if(B.shield>0&&B.hp>0){ab=Math.min(B.shield,d);B.shield-=ab;d-=ab}
    B.hp-=d;ev.push({t:'hit',who:m.id,n:d,crit,ch:!!r.ch,ab,big:!!extra[m.id],rel,storm})}
  if(st.tier>=DG_PHASE.tier&&B.phase===1&&B.hp>0&&B.hp<=B.max/2){B.phase=2;B.atk+=DG_PHASE.atk;B.dot=null;B.weak=null;B.frozen=0;B.shield=0;const g=Math.round(B.max*DG_PHASE.heal);B.hp=Math.min(B.max,B.hp+g);st.stormAt=st.round+1;ev.push({t:'phase',heal:g})}
  for(const m of st.team){const r=ans[m.id]||{};if(!m.down&&!r.ok){m.hp-=DG.WRONG;ev.push({t:'wrong',who:m.id,n:DG.WRONG})}}
  for(const m of st.team){const r=ans[m.id]||{};if(m.down)continue;
    if(r.ok){const g=Math.min(BT.EN_MAX-m.en,btGain(r));if(g>0){m.en+=g;ev.push({t:'energy',who:m.id,n:g,fast:!!r.fast})}}
    if(!r.ok||r.ch){m.streak=0;m.chNext=false}else{m.streak++;if(m.streak>=BT.STREAK_FOR_CH)m.chNext=true}}
  const special=dgSpecialAt(st,st.round);
  if(B.hp>0){
    const f=Math.floor((1-B.hp/B.max)*4);if(f>B.fury&&f>=2){B.fury=f;ev.push({t:'enrage',n:dgBossAtk(st)})}
    let atk=dgBossAtk(st);if(B.weak&&B.weak.t>0)atk=Math.max(1,atk-B.weak.n);atk=Math.max(1,atk-ward);
    if(B.frozen>0){B.frozen--;ev.push({t:'bfrozen'})}
    else{const up=()=>dgAlive(st).filter(m=>m.hp>0);
      if(special)ev.push({t:'special',k:special});
      if(special==='smash')for(const m of up())dgHurt(st,m,Math.round(atk*DG.SMASH),ev,true);
      else if(special==='focus'){const u=up();if(u.length){const m=u.slice().sort((a,b)=>a.hp-b.hp)[0];dgHurt(st,m,Math.round(atk*DG.FOCUS),ev,true)}}
      else if(special==='drain'){const u=up();if(u.length){const m=u[Math.floor(rng()*u.length)],h0=m.hp;dgHurt(st,m,atk,ev,false);
        const took=Math.max(0,h0-m.hp);if(took){const g=Math.round(took*DG.DRAIN_HEAL);B.hp=Math.min(B.max,B.hp+g);ev.push({t:'bheal',n:g})}}}
      else{const u=up();const n=Math.min(T.twin&&st.team.length>=3?2:1,u.length);
        for(let i=0;i<n;i++){const j=Math.floor(rng()*u.length);dgHurt(st,u[j],atk,ev,false);u.splice(j,1)}}
      if(special==='shield'){B.shield=DG.SHIELD_PER*st.team.length;ev.push({t:'bshield',n:B.shield})}
      if(special==='curse')for(const m of dgAlive(st)){m.dot={n:DG.CURSE[0],t:DG.CURSE[1]};ev.push({t:'cursed',who:m.id})}
      if(special==='regen'){const g=Math.round(B.max*DG.REGEN);B.hp=Math.min(B.max,B.hp+g);ev.push({t:'bheal',n:g})}
      if(special==='rush')st.rushAt=st.round+1;
      if(special==='silence')st.silenceAt=st.round+1}}
  if(B.dot&&B.dot.t>0&&B.hp>0){B.hp-=B.dot.n;ev.push({t:'bdot',n:B.dot.n});B.dot.t--;if(!B.dot.t)B.dot=null}
  if(B.weak){B.weak.t--;if(B.weak.t<=0)B.weak=null}
  for(const m of dgAlive(st))if(m.dot&&m.dot.t>0&&!ev.some(e=>e.t==='cursed'&&e.who===m.id)){m.hp-=m.dot.n;ev.push({t:'dot',who:m.id,n:m.dot.n});m.dot.t--;if(!m.dot.t)m.dot=null}
  const regen=dgAura(st,'regen');if(regen&&B.hp>0)for(const m of dgAlive(st))if(m.hp>0&&m.hp<m.max){m.hp=Math.min(m.max,m.hp+regen);ev.push({t:'regen',who:m.id,n:regen})}
  for(const m of st.team)if(!m.down&&m.hp<=0){
    if(m.skill==='rebirth'&&!m.revived){m.revived=true;m.hp=20;ev.push({t:'revive',who:m.id})}
    else{m.down=true;m.hp=0;m.up=0;m.streak=0;m.chNext=false;m.shield=0;m.double=false;m.reflect=false;m.dot=null;ev.push({t:'down',who:m.id})}}
  B.hp=Math.max(0,B.hp);
  const result=B.hp<=0?'win':!dgAlive(st).length?'lose':st.round>=(st.rounds||DG.ROUNDS)?'lose':null;
  return{ev,over:!!result,result,special}}

function dgHurt(st,m,d,ev,aoe){const p=dgPass(st,m);d=Math.max(1,Math.round(d*btElemMul(st.boss.el,m.el)));if(p&&p.def)d=Math.max(1,Math.round(d*(1-p.def)));
  if(m.shield>0){m.shield--;ev.push({t:'block',who:m.id,n:d});return}
  if(m.reflect){m.reflect=false;st.boss.hp-=d;ev.push({t:'reflect',who:m.id,n:d});return}
  m.hp-=d;ev.push({t:'bhit',who:m.id,n:d,aoe})}

/* A battle skill in a dungeon. Heals, shields and cleanses go to the picked teammate (tgt), or to everyone for the
   team skills; boss debuffs land on the boss (freeze = it skips its next attack; "only 10 seconds" = its shield breaks). */
function dgSkill(st,m,tgt,rng,ev){const sk=BT_SKILLS[m.skill],me=btSide(m.char),foe=btSide('dino');me.hp=0;me.max=999;me.dot={n:1,t:1};
  const ctx={rng,spell:null,dmg:0},m0=btSnap(me),f0=btSnap(foe);sk.fx(me,foe,ctx);
  const heal=me.hp,eff=btDiff(m0,btSnap(me),f0,btSnap(foe)),B=st.boss,out=[],team=DG_TEAM_SKILLS.includes(m.skill);
  const self=DG_SELF_SKILLS.includes(m.skill),up=dgAlive(st).filter(x=>x.hp>0);
  let to=self?m:(st.team.find(x=>x.id===tgt&&!x.down&&x.hp>0)||st.team.find(x=>x.id===dgAutoTarget(st,m)));if(!to)to=m;
  const who=team?up:[to];
  if(heal>0)for(const o of who)o.hp=Math.min(o.max,o.hp+heal);
  for(const x of eff){
    if(x.k==='shield'){for(const o of who)o.shield=Math.max(o.shield,x.n);out.push(x)}
    else if(x.k==='cleanse'){for(const o of who)o.dot=null;out.push(x)}
    else if(x.k==='double'){m.double=true;out.push(x)}
    else if(x.k==='reflect'){m.reflect=true;out.push(x)}
    else if(x.k==='dot'){B.dot={n:Math.max(x.n,B.dot?B.dot.n:0),t:Math.max(x.t,B.dot?B.dot.t:0)};out.push(x)}
    else if(x.k==='weak'){B.weak={n:Math.max(x.n,B.weak?B.weak.n:0),t:Math.max(x.t,B.weak?B.weak.t:0)};out.push(x)}
    else if(x.k==='frozen'){B.frozen=Math.max(B.frozen,1);out.push(x)}
    else if(x.k==='squeeze'){if(B.shield>0){B.shield=0;out.push({k:'break'})}}}
  ev.push({t:'skill',who:m.id,skill:m.skill,spell:ctx.spell,bonus:(sk.bonus||0)+(ctx.dmg||0),heal,team,to:team?null:to.id,eff:out});return(sk.bonus||0)+(ctx.dmg||0)}
/* ultimates in a dungeon: Steady and Tank ultimates help the whole team; Burst and Critical ones hit the boss hard */
function dgUlt(st,m,rng,ev){const B=st.boss,up=dgAlive(st).filter(x=>x.hp>0),ctx={rng,dmg:0};let dmg=0,heal=0;
  if(m.type==='steady'){heal=20;for(const o of up){o.hp=Math.min(o.max,o.hp+heal);o.dot=null}m.double=true}
  else if(m.type==='tank'){heal=10;for(const o of up){o.hp=Math.min(o.max,o.hp+heal);o.shield=Math.max(o.shield,o===m?2:1)}}
  else{BT_ULTS[m.type].fx(m,B,ctx);dmg=(BT_ULTS[m.type].dmg||0)+ctx.dmg;if(m.type==='burst'&&B.shield>0)B.shield=0}
  /* the element's extra: fire burns the boss, water heals the team 8 more, wood gives the caster thorns, thunder may stun the boss, dark weakens it */
  const el=m.el||'wood';
  if(el==='fire')B.dot={n:Math.max(4,B.dot?B.dot.n:0),t:Math.max(3,B.dot?B.dot.t:0)};
  else if(el==='water'){for(const o of up)o.hp=Math.min(o.max,o.hp+8);heal+=8}
  else if(el==='wood')m.reflect=true;
  else if(el==='thunder'){if(rng()<.5)B.frozen=Math.max(B.frozen,1)}
  else if(el==='dark')B.weak={n:Math.max(3,B.weak?B.weak.n:0),t:Math.max(2,B.weak?B.weak.t:0)};
  ev.push({t:'ult',who:m.id,ult:m.type,char:m.char,el,dmg,heal,team:m.type==='steady'||m.type==='tank'});return dmg}

/* two or more members unleashed a skill or ultimate this round (and answered right): a combo by the first two casters' elements;
   every extra caster adds 5 damage; two ultimates add Ultimate Fusion */
function dgTeamCombo(st,cast,ev){const B=st.boss,[a,b]=cast,key=dgComboKey(a[0].el,b[0].el),C=DG_TCOMBO[key],up=dgAlive(st).filter(x=>x.hp>0);
  const fusion=cast.filter(c=>c[1]==='ult').length>=2;let dmg=(C.dmg||0)+5*(cast.length-2)+(fusion?DG_FUSION:0);
  if(C.heal)for(const o of up)o.hp=Math.min(o.max,o.hp+C.heal);
  if(C.shield)for(const o of up)o.shield=Math.max(o.shield,C.shield);
  if(C.cleanse)for(const o of up)o.dot=null;
  if(C.dot)B.dot={n:Math.max(C.dot[0],B.dot?B.dot.n:0),t:Math.max(C.dot[1],B.dot?B.dot.t:0)};
  if(C.weak)B.weak={n:Math.max(C.weak[0],B.weak?B.weak.n:0),t:Math.max(C.weak[1],B.weak?B.weak.t:0)};
  if(C.freeze)B.frozen=Math.max(B.frozen,C.freeze);
  let ab=0;if(dmg&&B.shield>0){ab=Math.min(B.shield,dmg);B.shield-=ab;dmg-=ab}
  if(dmg)B.hp-=dmg;
  ev.push({t:'tcombo',key,who:cast.map(c=>c[0].id),n:dmg,ab,heal:C.heal||0,fusion})}

/* which dungeon characters a player has now earned. clears: [{sid,tier,team}] (team = cleared online with real teammates) (wins only, any number of repeats) */
function dgEarned(clears){const best={},seen=new Set();let team=0;for(const c of clears){best[c.sid]=Math.max(best[c.sid]||0,c.tier);seen.add(c.sid+':'+c.tier);if(c.team)team++}
  return Object.keys(DG_UNLOCK).filter(id=>{const u=DG_UNLOCK[id];return u[0]==='tier'?(best[u[1]]||0)>=u[2]:u[0]==='team'?team>=u[1]:seen.size>=u[1]})}
/* highest tier a player may enter for a subject: 1 + best cleared tier */
function dgOpenTier(clears,sid){let b=0;for(const c of clears)if(c.sid===sid)b=Math.max(b,c.tier);return b+1}

if(typeof module!=='undefined')module.exports={dgT,DG_MYTHIC,DG_BOSS_EL,DG_PHASE,DG_TCOMBO,DG_FUSION,dgComboKey,dgStorm,dgTeamCombo,DG,DG_SUBJ,DG_TIERS,DG_BOSSES,DG_SPECIALS,DG_PASSIVE,DG_UNLOCK,DG_TEAM_SKILLS,DG_SELF_SKILLS,dgMember,dgStart,dgBossHp,dgBoss,dgBossAtk,dgSpecialAt,dgNext,dgResolve,dgEarned,dgOpenTier,dgRush,dgSilenced,dgNeedsTarget,dgAutoTarget};
