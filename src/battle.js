/* ===== Brain Blast battle engine (pure logic, no DOM) =====
   Synchronous rounds: both sides answer their own question, then the round is resolved here.
   See docs/battle.md for the rules. */
/* energy: right answer +1, fast right answer (under 40% of the time) +1 more, challenge right +2 more; skill costs 3, ultimate 8 */
const BT={LV_MAX:10,EN_MAX:10,SKILL_COST:3,ULT_COST:8,EN_OK:1,EN_FAST:1,EN_CH:2,FAST:.4,HP:100,HIT:10,CH_HIT:20,WRONG:6,TSEC:15,SQUEEZE_SEC:10,STREAK_FOR_CH:3,RECONNECT_S:30,MAX_DROPS:2};

/* character stat types */
const BT_TYPES={
  steady:{en:'Steady',zh:'稳定型',hp:100,hit:r=>9+Math.floor(r()*3),desc:{en:'Hits for 9 to 11.',zh:'每次打 9–11 点，很稳定。'}},
  burst:{en:'Burst',zh:'爆发型',hp:100,hit:r=>6+Math.floor(r()*11),desc:{en:'Hits for 6 to 16: strong but unpredictable.',zh:'每次打 6–16 点，伤害高但不稳定。'}},
  crit:{en:'Critical',zh:'暴击型',hp:100,hit:r=>9+Math.floor(r()*3),crit:.2,desc:{en:'Hits for 9 to 11, with a 20% chance of double damage.',zh:'每次打 9–11 点，20% 机会暴击双倍。'}},
  tank:{en:'Tank',zh:'坦克型',hp:120,hit:r=>7+Math.floor(r()*3),desc:{en:'Extra HP; hits for 7 to 9.',zh:'血更厚，每次打 7–9 点。'}}
};

/* skills: fire when the owner answers a challenge question correctly.
   fx(me,foe,ctx): ctx.bonus adds to this challenge hit; return nothing. */
const BT_SKILLS={
  /* starters: weak */
  stomp:{tier:1,en:'Stomp',zh:'重踏',bonus:6,desc:{en:'Challenge hit +6.',zh:'挑战题伤害 +6。'},fx:()=>{}},
  patch:{tier:1,en:'Quick Fix',zh:'快速修理',desc:{en:'Heal 8 to 12 HP.',zh:'回血 8–12 点。'},fx:(m,f,c)=>btHeal(m,8+Math.floor(c.rng()*5))},
  dazzle:{tier:1,en:'Dazzle',zh:'眼花缭乱',desc:{en:'Foe hits 4 less for 2 rounds.',zh:'对方伤害 −4，持续 2 回合。'},fx:(m,f)=>btWeaken(f,4,2)},
  carrot:{tier:1,en:'Carrot Snack',zh:'胡萝卜点心',desc:{en:'Heal 8 to 12 HP.',zh:'回血 8–12 点。'},fx:(m,f,c)=>btHeal(m,8+Math.floor(c.rng()*5))},
  scratch:{tier:1,en:'Scratch',zh:'猫爪',bonus:6,desc:{en:'Challenge hit +6.',zh:'挑战题伤害 +6。'},fx:()=>{}},
  sip:{tier:1,en:'Sip',zh:'小吸血',desc:{en:'Heal 5 to 7 HP.',zh:'回血 5–7 点。'},fx:(m,f,c)=>btHeal(m,5+Math.floor(c.rng()*3))},
  /* regular: medium */
  bamboo:{tier:2,en:'Bamboo Snack',zh:'竹子能量',desc:{en:'Heal 16 to 24 HP.',zh:'回血 16–24 点。'},fx:(m,f,c)=>btHeal(m,16+Math.floor(c.rng()*9))},
  chill:{tier:2,en:'Chill',zh:'寒风',bonus:4,desc:{en:'Challenge hit +4, and the foe gets only 10 seconds for 2 rounds.',zh:'挑战题伤害 +4，并且对方接下来 2 回合只有 10 秒。'},fx:(m,f)=>{f.squeeze=Math.max(f.squeeze,2)}},
  powerup:{tier:2,en:'Power Up',zh:'蓄力',desc:{en:'Your next hit does double damage.',zh:'下一次攻击双倍伤害。'},fx:m=>{m.double=true}},
  poison:{tier:2,en:'Poison',zh:'中毒',desc:{en:'Foe loses 5 HP each round for 3 rounds.',zh:'对方每回合 −5 血，持续 3 回合。'},fx:(m,f)=>btDot(f,4,3)},
  shield:{tier:2,en:'Shield',zh:'护盾',desc:{en:'Block the next hit and heal 8 HP.',zh:'挡住下一次伤害，并回血 8 点。'},fx:m=>{m.shield=Math.max(m.shield,1);btHeal(m,8)}},
  care:{tier:2,en:'Caring Hug',zh:'温暖拥抱',desc:{en:'Heal 12 HP and remove bad effects.',zh:'回血 12 点，并清除负面效果。'},fx:m=>{btCleanse(m);btHeal(m,12)}},
  /* secret: strong */
  soulsteal:{tier:3,bonus:8,en:'Soul Steal',zh:'灵魂吸取',desc:{en:'Challenge hit +8 and heal 15 HP.',zh:'挑战题伤害 +8，并回血 15 点。'},fx:m=>btHeal(m,15)},
  beam:{tier:3,en:'Shrink Ray',zh:'缩小光线',desc:{en:'Foe hits 5 less for 3 rounds and gets only 10 seconds for 2 rounds.',zh:'对方伤害 −5 持续 3 回合，并且 2 回合只有 10 秒。'},fx:(m,f)=>{btWeaken(f,5,3);f.squeeze=Math.max(f.squeeze,2)}},
  fire:{tier:3,bonus:10,en:'Dragon Fire',zh:'龙焰',desc:{en:'Challenge hit +10, then the foe burns for 6 HP a round for 3 rounds.',zh:'挑战题伤害 +10，并让对方燃烧，每回合 −6 血，持续 3 回合。'},fx:(m,f)=>btDot(f,6,3)},
  shadow:{tier:3,en:'Shadow Clone',zh:'影分身',desc:{en:'Block the next 2 hits.',zh:'挡住接下来 2 次伤害。'},fx:m=>{m.shield=Math.max(m.shield,2)}},
  magma:{tier:3,en:'Magma Armor',zh:'熔岩铠甲',desc:{en:'Bounce the next hit back, and the foe burns for 4 HP a round for 3 rounds.',zh:'把下一次伤害反弹回去，并让对方每回合 −4 血，持续 3 回合。'},fx:(m,f)=>{m.reflect=true;btDot(f,4,3)}},
  rebirth:{tier:3,en:'Rebirth',zh:'浴火重生',desc:{en:'Heal 15 HP. Once per battle, come back with 20 HP instead of being knocked out.',zh:'回血 15 点。每场一次：被打倒时以 20 血复活。'},fx:m=>btHeal(m,15)},
  frost:{tier:3,bonus:6,en:'Frost Bite',zh:'冰霜之牙',desc:{en:'Challenge hit +6 and freeze the foe: their next hit does no damage.',zh:'挑战题伤害 +6，并冰冻对方：下一回合对方打不出伤害。'},fx:(m,f)=>{f.frozen=Math.max(f.frozen,1)}},
  fortress:{tier:3,bonus:10,en:'Fortress',zh:'钢铁堡垒',desc:{en:'Challenge hit +10 and block the next hit.',zh:'挑战题伤害 +10，并挡住下一次伤害。'},fx:m=>{m.shield=Math.max(m.shield,1)}},
  magic:{tier:3,en:'Wild Magic',zh:'随机魔法',desc:{en:'A random strong spell, 25% chance each: double next hit, heal 30, freeze the foe, or poison 6 a round for 3 rounds.',zh:'随机强力魔法，四种各 25% 机会：下次双倍、回血 30、冰冻对方，或让对方每回合 −6 血（3 回合）。'},fx:(m,f,c)=>{const k=Math.floor(c.rng()*4);if(k===0)m.double=true;else if(k===1)btHeal(m,30);else if(k===2)f.frozen=Math.max(f.frozen,1);else btDot(f,6,3);c.spell=k}},
  valor:{tier:2,bonus:4,en:'Valor',zh:'勇气之盾',desc:{en:'Challenge hit +4 and block the next hit.',zh:'挑战题伤害 +4，并挡住下一次伤害。'},fx:m=>{m.shield=Math.max(m.shield,1)}},
  thunder:{tier:3,bonus:8,en:'Thunder Dash',zh:'雷电冲刺',desc:{en:'Challenge hit +8, and the foe gets only 10 seconds for 2 rounds.',zh:'挑战题伤害 +8，并且对方接下来 2 回合只有 10 秒。'},fx:(m,f)=>{f.squeeze=Math.max(f.squeeze,2)}},
  meteor:{tier:3,en:'Meteor Boost',zh:'流星加速',desc:{en:'Your next hit does double damage, and heal 10 HP.',zh:'下一次攻击双倍伤害，并回血 10 点。'},fx:m=>{m.double=true;btHeal(m,10)}},
  /* dungeon reward skills (team effects in dungeons) */
  anthem:{tier:3,bonus:4,en:'Battle Song',zh:'战歌',desc:{en:'Challenge hit +4 and heal 12 HP. In a dungeon the heal reaches the whole team.',zh:'挑战题伤害 +4，并回血 12 点。在地下城里全队都回血。'},fx:m=>btHeal(m,12)},
  blessing:{tier:3,en:'Blessing',zh:'祝福',desc:{en:'Heal 18 HP, remove bad effects and block the next hit. In a dungeon the whole team is healed and shielded.',zh:'回血 18 点，清除负面效果，并挡住下一次伤害。在地下城里全队回血并获得护盾。'},fx:m=>{btCleanse(m);btHeal(m,18);m.shield=Math.max(m.shield,1)}},
  starfall:{tier:3,bonus:10,en:'Starfall',zh:'星辰坠落',desc:{en:'Challenge hit +10; the foe hits 4 less and burns for 5 HP a round, both for 3 rounds.',zh:'挑战题伤害 +10；对方攻击 −4，并每回合 −5 血，都持续 3 回合。'},fx:(m,f)=>{btWeaken(f,4,3);btDot(f,5,3)}},
  rainbow:{tier:3,en:'Rainbow Shine',zh:'彩虹之光',desc:{en:'Heal 24 HP, remove bad effects and block the next hit.',zh:'回血 24 点，清除负面效果，并挡住下一次伤害。'},fx:m=>{btCleanse(m);btHeal(m,24);m.shield=Math.max(m.shield,1)}}
};

/* each character: stat type + skill. Starters are weak, regular medium, secret strong. */
const BT_CHARS={
  dino:['steady','stomp'],robot:['steady','patch'],leo:['steady','dazzle'],bunny:['steady','carrot'],cat:['steady','scratch'],mia:['steady','sip'],
  panda:['tank','bamboo'],penguin:['steady','chill'],max:['steady','powerup'],zoe:['burst','poison'],dad:['tank','shield'],mom:['steady','care'],
  ghost:['burst','soulsteal'],alien:['crit','beam'],dragon:['burst','fire'],ninja:['crit','shadow'],lava:['tank','magma'],
  phoenix:['steady','rebirth'],wolf:['crit','frost'],titan:['tank','fortress'],wizard:['burst','magic'],unicorn:['steady','rainbow'],
  knight:['steady','valor'],fox:['crit','thunder'],comet:['burst','meteor'],
  pi:['burst','powerup'],abacus:['tank','shield'],quill:['crit','chill'],owl:['tank','care'],scout:['crit','valor'],turtle:['tank','bamboo'],
  bard:['steady','anthem'],cleric:['tank','blessing'],sage:['burst','starfall'],
  brush:['steady','care'],chef:['tank','bamboo'],samurai:['crit','frost'],chemist:['burst','poison'],tycoon:['steady','powerup'],maestro:['crit','chill'],drummer:['burst','thunder'],pianist:['steady','shield'],captain:['steady','valor']
};
const BT_STARTERS={boy:['dino','robot','leo'],girl:['bunny','cat','mia'],man:['dad'],woman:['mom']};

/* elements: 🔥 fire beats 🌿 wood, wood beats 💧 water, water beats fire; ⚡ thunder and 🌙 dark beat each other.
   Strong: hits ×1.25, weak: ×0.85 (real-player battles: ×1.12 / ×0.92). */
const BT_ELEM={fire:{gl:'🔥',en:'Fire',zh:'火'},wood:{gl:'🌿',en:'Wood',zh:'木'},water:{gl:'💧',en:'Water',zh:'水'},thunder:{gl:'⚡',en:'Thunder',zh:'雷'},dark:{gl:'🌙',en:'Dark',zh:'暗'}};
const BT_BEATS={fire:'wood',wood:'water',water:'fire',thunder:'dark',dark:'thunder'};
const BT_EL_MUL={strong:1.25,weak:.85,pvpStrong:1.12,pvpWeak:.92};
const BT_CHAR_EL={leo:'fire',dragon:'fire',lava:'fire',phoenix:'fire',comet:'fire',chef:'fire',captain:'fire',
  dino:'wood',bunny:'wood',panda:'wood',mom:'wood',titan:'wood',abacus:'wood',scout:'wood',bard:'wood',
  mia:'water',penguin:'water',dad:'water',wolf:'water',unicorn:'water',quill:'water',turtle:'water',cleric:'water',brush:'water',samurai:'water',maestro:'water',
  robot:'thunder',max:'thunder',alien:'thunder',wizard:'thunder',knight:'thunder',fox:'thunder',pi:'thunder',sage:'thunder',tycoon:'thunder',drummer:'thunder',
  cat:'dark',zoe:'dark',ghost:'dark',ninja:'dark',owl:'dark',chemist:'dark',pianist:'dark'};
function btElemRel(att,def){if(!att||!def)return null;if(BT_BEATS[att]===def)return'strong';if(BT_BEATS[def]===att)return'weak';return null}
function btElemMul(att,def,pvp){const r=btElemRel(att,def);return!r?1:r==='strong'?(pvp?BT_EL_MUL.pvpStrong:BT_EL_MUL.strong):(pvp?BT_EL_MUL.pvpWeak:BT_EL_MUL.weak)}
/* signature ultimates: every character's ultimate has its own name; it does its type's ultimate plus an extra by element */
const BT_SIG={dino:['Jurassic Roar','侏罗纪咆哮'],robot:['Circuit Overload','电路超载'],leo:['Lion Heart','狮王之心'],bunny:['Moon Hop','月光跳跃'],cat:['Nine Lives','九命猫'],mia:['Splash Party','水花派对'],
  panda:['Bamboo Wall','竹林之墙'],penguin:['Iceberg Slide','冰山滑行'],max:['Turbo Mode','涡轮模式'],zoe:['Night Venom','暗夜毒液'],dad:['Dad Shield','老爸护盾'],mom:['Mom Hug','妈妈的拥抱'],
  ghost:['Haunted House','鬼屋惊魂'],alien:['UFO Beam','飞碟光束'],dragon:['Dragon Breath','巨龙吐息'],ninja:['Shadow Clones','影分身'],lava:['Volcano Heart','火山之心'],
  phoenix:['Rising Flame','涅槃之火'],wolf:['Blizzard Howl','暴雪狼嚎'],titan:['Earthquake','大地震'],wizard:['Arcane Storm','奥术风暴'],unicorn:['Rainbow Wave','彩虹浪潮'],
  knight:['Holy Charge','圣光冲锋'],fox:['Thunder Fox','雷霆狐'],comet:['Star Fall','流星雨'],pi:['Infinite Digits','无限小数'],abacus:['Bead Fortress','算珠堡垒'],quill:['Ink Tide','墨水潮'],
  owl:['Midnight Watch','午夜守望'],scout:['Trail Blazer','开路先锋'],turtle:['Shell Tsunami','龟壳海啸'],bard:['Forest Ballad','森林歌谣'],cleric:['Healing Rain','治愈之雨'],sage:['Lightning Scroll','雷电卷轴'],
  brush:['Ink Dragon','墨龙'],chef:['Spicy Feast','麻辣盛宴'],samurai:['Frost Blade','霜之刃'],chemist:['Toxic Brew','剧毒药剂'],tycoon:['Golden Strike','黄金一击'],maestro:['Grand Finale','华丽终章'],
  drummer:['Thunder Drums','雷鸣战鼓'],pianist:['Moonlight Sonata','月光奏鸣曲'],captain:['Team Spirit','团队之魂']};
/* the element's extra on every ultimate */
const BT_RIDER={fire:{en:'Burns the foe: 4 a round for 3 rounds.',zh:'点燃对方：每回合 4 点，持续 3 回合。',fx:(m,f)=>btDot(f,4,3)},
  water:{en:'Heals 12 more HP.',zh:'再回血 12。',fx:m=>btHeal(m,12)},
  wood:{en:'Thorns: the next hit on you bounces back.',zh:'荆棘：下一次打你的攻击会反弹回去。',fx:m=>{m.reflect=true}},
  thunder:{en:'50% chance to stun the foe: their next hit does nothing.',zh:'50% 机会让对方麻痹：下一击打不出伤害。',fx:(m,f,c)=>{if(c.rng()<.5)f.frozen=Math.max(f.frozen,1)}},
  dark:{en:'Weakens the foe: their hits do 4 less for 2 rounds.',zh:'削弱对方：2 回合内对方每击少 4 点。',fx:(m,f)=>btWeaken(f,4,2)}};
const btCharEl=c=>BT_CHAR_EL[c]||'wood';
/* name, icon and description of a character's ultimate */
function btUltInfo(char){const [type]=BT_CHARS[char]||BT_CHARS.dino,U=BT_ULTS[type],R=BT_RIDER[btCharEl(char)],n=BT_SIG[char]||[U.en,U.zh];
  return{gl:U.gl,en:n[0],zh:n[1],base:{en:U.en,zh:U.zh},desc:{en:U.desc.en+' '+R.en,zh:U.desc.zh+R.zh},el:btCharEl(char)}}
function btHeal(s,n){s.hp=Math.min(s.max,s.hp+n)}
function btDot(s,n,t){s.dot={n:Math.max(n,s.dot?s.dot.n:0),t:Math.max(t,s.dot?s.dot.t:0)}}
function btWeaken(s,n,t){s.weak={n:Math.max(n,s.weak?s.weak.n:0),t:Math.max(t,s.weak?s.weak.t:0)}}
function btCleanse(s){s.dot=null;s.weak=null;s.frozen=0;s.squeeze=0}

function btSide(charId,extra={}){
  const [type,skill]=BT_CHARS[charId]||BT_CHARS.dino,T=BT_TYPES[type],hp=charId==='titan'?140:T.hp;
  return Object.assign({char:charId,type,skill,hp,max:hp,streak:0,chNext:false,shield:0,double:false,reflect:false,dot:null,weak:null,frozen:0,squeeze:0,revived:false,
    crit:T.crit||0,correct:0,answered:0,en:0,lv:1,hitPlus:0,el:btCharEl(charId)},extra)}
/* ultimates: one per character type, cost BT.ULT_COST energy */
const BT_ULTS={
  steady:{gl:'🌟',en:'Second Wind',zh:'重整旗鼓',desc:{en:'Heal 25 HP, remove bad effects, and your next hit does double damage.',zh:'回血 25，清除负面效果，下一击伤害翻倍。'},fx:m=>{btCleanse(m);btHeal(m,25);m.double=true}},
  burst:{gl:'💥',en:'Mega Blast',zh:'超级爆破',dmg:30,desc:{en:'A huge blast: 30 extra damage on top of your hit.',zh:'超级大爆炸：在本次攻击上再加 30 点伤害。'},fx:()=>{}},
  crit:{gl:'⚡',en:'Triple Strike',zh:'三连击',desc:{en:'Three extra strikes of 8, each with a 50% chance to do double.',zh:'额外三连击，每击 8 点，每击 50% 机会翻倍。'},fx:(m,f,c)=>{let d=0;for(let i=0;i<3;i++)d+=c.rng()<.5?16:8;c.dmg=(c.dmg||0)+d}},
  tank:{gl:'🏰',en:'Iron Fortress',zh:'钢铁堡垒',desc:{en:'Block the next 2 hits and heal 10 HP.',zh:'挡住接下来 2 次攻击，并回血 10。'},fx:m=>{m.shield=Math.max(m.shield,2);btHeal(m,10)}}};
const btCost=use=>use==='ult'?BT.ULT_COST:BT.SKILL_COST;
/* energy earned by one right answer */
const btGain=r=>BT.EN_OK+(r.fast?BT.EN_FAST:0)+(r.ch?BT.EN_CH:0)+(r.rev?1:0);
/* items: used during a question, one per round. Solo games apply them at once; online games send them with the answer. */
const BT_ITEMS={candy:{gl:'🍬',en:'Candy',zh:'糖果',price:15,desc:{en:'Heal 12 HP right away.',zh:'立刻回血 12。'}},
  battery:{gl:'🔋',en:'Mini Battery',zh:'小电池',price:20,desc:{en:'+1 energy right away.',zh:'立刻 +1 能量。'}},
  potion:{gl:'🧪',en:'Health Potion',zh:'生命药水',price:45,desc:{en:'Heal 30 HP right away.',zh:'立刻回血 30。'}},
  energy:{gl:'🥤',en:'Energy Drink',zh:'能量饮料',price:60,desc:{en:'+3 energy right away.',zh:'立刻 +3 能量。'}},
  shield:{gl:'📜',en:'Shield Scroll',zh:'护盾卷轴',price:60,desc:{en:'Block the next hit.',zh:'挡住下一次攻击。'}},
  feather:{gl:'🪶',en:'Phoenix Feather',zh:'凤凰羽毛',price:90,desc:{en:'Dungeons: get back up at once with 40 HP.',zh:'地下城：立刻站起来，回到 40 血。'}}};
/* can this item be used on this side now? */
function btItemOk(s,item){if(!BT_ITEMS[item])return false;if(item==='feather')return!!s.down;if(s.down)return false;if(item==='potion'||item==='candy')return s.hp<s.max;if(item==='energy'||item==='battery')return s.en<BT.EN_MAX;if(item==='shield')return s.shield<1;return false}
function btUseItem(s,item){if(!btItemOk(s,item))return false;if(item==='potion')btHeal(s,30);else if(item==='candy')btHeal(s,12);else if(item==='energy')s.en=Math.min(BT.EN_MAX,s.en+3);else if(item==='battery')s.en=Math.min(BT.EN_MAX,s.en+1);else if(item==='shield')s.shield=Math.max(s.shield,1);else if(item==='feather'){s.down=false;s.up=0;s.hp=40}return true}
/* character level (1 to BT.LV_MAX, from play): +1 max HP per level above 1; +1 to normal hits from level 6 */
function btLevel(s,lv){lv=Math.max(1,Math.min(BT.LV_MAX,lv|0||1));s.lv=lv;s.max+=lv-1;s.hp=s.max;s.hitPlus=lv>=6?1:0;return s}

/* resolve one round. a,b: sides. ra/rb: {ok:boolean, ch:boolean}. rng: ()=>[0,1). Returns events for the UI.
   Order: 1) damage is worked out from the start-of-round state, 2) damage lands (shields, reflect),
   3) wrong answers cost HP, 4) ongoing effects tick, 5) challenge skills fire (their effects start next round),
   6) rebirth check. Both players are treated the same way, so who is "a" never matters. */
/* r = {ok, ch, fast, use:'skill'|'ult'|null, item, rev}. Order: 0) an item sent with the answer (online) is used, 1) armed skills and ultimates fire (answer right: they work
   this round, before any hit, so shields and freezes count at once; answer wrong: half the energy is lost),
   2) hits, 3) wrong answers cost HP, 4) effects tick, 5) energy and streaks, 6) Rebirth. */
function btResolve(a,b,ra,rb,rng=Math.random){
  const ev=[],S=[[a,b,ra,'a'],[b,a,rb,'b']],extra={a:0,b:0};
  for(const [me,,r,who] of S)if(r.item&&btUseItem(me,r.item))ev.push({t:'item',who,item:r.item});
  for(const [me,foe,r,who] of S){const use=r.use==='ult'||r.use==='skill'?r.use:null;if(!use||me.hp<=0)continue;const cost=btCost(use);if(me.en<cost)continue;
    if(!r.ok){const lost=Math.ceil(cost/2);me.en-=lost;ev.push({t:'fizzle',who,use,n:lost});continue}
    me.en-=cost;const ctx={rng,spell:null,dmg:0},m0=btSnap(me),f0=btSnap(foe);
    if(use==='skill'){const sk=BT_SKILLS[me.skill];sk.fx(me,foe,ctx);extra[who]+=(sk.bonus||0)+ctx.dmg;
      ev.push({t:'skill',who,skill:me.skill,spell:ctx.spell,bonus:(sk.bonus||0)+ctx.dmg,heal:me.hp-m0.hp,eff:btDiff(m0,btSnap(me),f0,btSnap(foe))})}
    else{const U=BT_ULTS[me.type];U.fx(me,foe,ctx);BT_RIDER[me.el||'wood'].fx(me,foe,ctx);const dm=(U.dmg||0)+ctx.dmg;extra[who]+=dm;
      ev.push({t:'ult',who,ult:me.type,char:me.char,el:me.el,dmg:dm,heal:me.hp-m0.hp,eff:btDiff(m0,btSnap(me),f0,btSnap(foe))})}}
  const s0={a:{shield:a.shield,reflect:a.reflect,frozen:a.frozen,weak:a.weak,double:a.double},b:{shield:b.shield,reflect:b.reflect,frozen:b.frozen,weak:b.weak,double:b.double}};
  const dmgOf={};
  for(const [me,,r,who] of S){me.answered++;if(!r.ok){dmgOf[who]=0;continue}
    me.correct++;const st=s0[who];let d=r.ch?BT.CH_HIT-2+Math.floor(rng()*5):BT_TYPES[me.type].hit(rng)+(me.hitPlus||0),crit=false;
    if(me.crit&&rng()<me.crit){d*=2;crit=true}
    d+=extra[who];const rel=btElemRel(me.el,S.find(x=>x[3]===who)[1].el);d=Math.round(d*btElemMul(me.el,S.find(x=>x[3]===who)[1].el,a.pvp||b.pvp));
    if(st.double){d*=2;me.double=false;ev.push({t:'double',who})}
    if(st.weak&&st.weak.t>0)d=Math.max(1,d-st.weak.n);
    if(st.frozen>0){ev.push({t:'frozen',who});d=0}
    dmgOf[who]={d,crit,ch:!!r.ch,big:extra[who]>0,rel}}
  for(const [me,foe,r,who] of S){const x=dmgOf[who];if(!x||!x.d)continue;const fw=btOther(who);
    if(s0[fw].shield>0&&foe.shield>0){foe.shield--;s0[fw].shield--;ev.push({t:'block',who:fw,n:x.d})}
    else if(s0[fw].reflect&&foe.reflect){foe.reflect=false;me.hp-=x.d;ev.push({t:'reflect',who:fw,n:x.d})}
    else{foe.hp-=x.d;ev.push({t:'hit',who,n:x.d,crit:x.crit,ch:x.ch,big:x.big,rel:x.rel})}}
  for(const [me,,r,who] of S)if(!r.ok){me.hp-=BT.WRONG;ev.push({t:'wrong',who,n:BT.WRONG})}
  for(const [s,,,who] of S){
    if(s.dot&&s.dot.t>0){s.hp-=s.dot.n;ev.push({t:'dot',who,n:s.dot.n});s.dot.t--;if(!s.dot.t)s.dot=null}
    if(s.weak){s.weak.t--;if(s.weak.t<=0)s.weak=null}
    if(s.frozen>0)s.frozen--;
    if(s.squeeze>0)s.squeeze--}
  for(const [me,,r,who] of S){
    if(r.ok){const g=Math.min(BT.EN_MAX-me.en,btGain(r));if(g>0){me.en+=g;ev.push({t:'energy',who,n:g,fast:!!r.fast})}}
    if(!r.ok){me.streak=0;me.chNext=false}else if(r.ch){me.streak=0;me.chNext=false}else{me.streak++;if(me.streak>=BT.STREAK_FOR_CH)me.chNext=true}}
  for(const [s,,,who] of S)if(s.hp<=0&&s.skill==='rebirth'&&!s.revived){s.revived=true;s.hp=20;ev.push({t:'revive',who})}
  const over=a.hp<=0||b.hp<=0;
  const winner=!over?null:a.hp<=0&&b.hp<=0?(a.hp===b.hp?'draw':(a.hp>b.hp?'a':'b')):(a.hp<=0?'b':'a');
  a.hp=Math.max(0,a.hp);b.hp=Math.max(0,b.hp);
  return{ev,over,winner}
}
function btOther(w){return w==='a'?'b':'a'}
/* what a skill changed, for the UI: [{k:'shield',n}|{k:'double'}|{k:'reflect'}|{k:'cleanse'}|{k:'dot',n,t}|{k:'weak',n,t}|{k:'frozen'}|{k:'squeeze'}] */
function btSnap(s){return{hp:s.hp,shield:s.shield,double:s.double,reflect:s.reflect,dot:s.dot&&{...s.dot},weak:s.weak&&{...s.weak},frozen:s.frozen,squeeze:s.squeeze}}
function btDiff(m0,m1,f0,f1){const e=[];
  if(m1.shield>m0.shield)e.push({k:'shield',n:m1.shield});if(m1.double&&!m0.double)e.push({k:'double'});if(m1.reflect&&!m0.reflect)e.push({k:'reflect'});
  if((m0.dot&&!m1.dot)||(m0.weak&&!m1.weak)||(m0.frozen&&!m1.frozen)||(m0.squeeze&&!m1.squeeze))e.push({k:'cleanse'});
  if(f1.dot&&(!f0.dot||f1.dot.n!==f0.dot.n||f1.dot.t!==f0.dot.t))e.push({k:'dot',n:f1.dot.n,t:f1.dot.t});
  if(f1.weak&&(!f0.weak||f1.weak.n!==f0.weak.n||f1.weak.t!==f0.weak.t))e.push({k:'weak',n:f1.weak.n,t:f1.weak.t});
  if(f1.frozen>f0.frozen)e.push({k:'frozen'});if(f1.squeeze>f0.squeeze)e.push({k:'squeeze',t:f1.squeeze});return e}

/* bot accuracy: the player's recent accuracy at this subject/level, +/- 5%, default 70% */
function btBotAccuracy(recentScores,rng=Math.random){
  const base=recentScores.length?recentScores.reduce((s,x)=>s+x,0)/(recentScores.length*10):.7;
  return Math.min(.95,Math.max(.35,base+(rng()-.5)*.1))}
/* does a skill heal the caster? (measured on a test copy) */
function btSkillHeals(skill){const me=btSide('dino'),foe=btSide('dino');me.hp=1;BT_SKILLS[skill].fx(me,foe,{rng:()=>0,spell:null,dmg:0});return me.hp>1}
/* the computer decides before answering whether to arm its skill or ultimate */
function btBotUse(s,rng=Math.random){if(s.en>=BT.ULT_COST&&rng()<.7)return'ult';
  if(s.en>=BT.SKILL_COST){if(btSkillHeals(s.skill))return s.hp<s.max*.6?'skill':null;if(rng()<.5)return'skill'}return null}
/* bot answer for one round: correct?, time in seconds (4-12; challenge slower) */
function btBotAnswer(acc,side,ch,rng=Math.random){
  let p=acc-(ch?.1:0)-(side.squeeze>0?.1:0);const tsec=side.squeeze>0?BT.SQUEEZE_SEC:BT.TSEC;
  const time=(ch?6:4)+rng()*8;
  const ok=time<=tsec&&rng()<p;return{ok,time:Math.min(time,tsec),fast:ok&&time<tsec*BT.FAST}}

if(typeof module!=='undefined')module.exports={BT,BT_TYPES,BT_SKILLS,BT_CHARS,BT_STARTERS,btSide,btResolve,btBotAccuracy,btBotAnswer,btSnap,btDiff,BT_ULTS,btBotUse,btSkillHeals,btCost,btGain,BT_ITEMS,btItemOk,btUseItem,btLevel,BT_ELEM,BT_BEATS,BT_CHAR_EL,BT_SIG,BT_RIDER,btElemRel,btElemMul,btCharEl,btUltInfo};
