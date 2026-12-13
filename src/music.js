/* ---------- Math Quest: music (theory, ear training, sight reading), life math, anime trivia ---------- */
const LET='CDEFGAB',SEMI=[0,2,4,5,7,9,11];
const pdia=p=>p.o*7+p.s,pmidi=p=>12*(p.o+1)+SEMI[p.s]+p.a;
const accS=a=>a===1?'♯':a===-1?'♭':a===2?'𝄪':a===-2?'𝄫':'';
const pname=p=>LET[p.s]+accS(p.a);
const fromDia=(d,a=0)=>({s:((d%7)+7)%7,o:Math.floor(d/7),a});
const CLEF={treble:{ref:30,glyph:'𝄞',lines:'E G B D F',spaces:'F A C E'},bass:{ref:18,glyph:'𝄢',lines:'G B D F A',spaces:'A C E G'}};
const SHARP_D=[38,35,39,36,33,37,34],FLAT_D=[34,37,33,36,32,35,31];
/* key: k>0 sharps, k<0 flats. Returns accidental for a step in that key */
const SHARP_ORDER=[3,0,4,1,5,2,6],FLAT_ORDER=[6,2,5,1,4,0,3];
function keyAcc(k,s){if(k>0)return SHARP_ORDER.slice(0,k).includes(s)?1:0;if(k<0)return FLAT_ORDER.slice(0,-k).includes(s)?-1:0;return 0}
const MAJ={0:'C',1:'G',2:'D',3:'A',4:'E',5:'B',6:'F♯',7:'C♯','-1':'F','-2':'B♭','-3':'E♭','-4':'A♭','-5':'D♭','-6':'G♭','-7':'C♭'};
const MIN={0:'A',1:'E',2:'B',3:'F♯',4:'C♯',5:'G♯',6:'D♯',7:'A♯','-1':'D','-2':'G','-3':'C','-4':'F','-5':'B♭','-6':'E♭','-7':'A♭'};
/* ---- staff SVG ---- */
function staffSVG(o){
  const sp=8,clef=o.clef||'treble',C=CLEF[clef],k=o.key||0,top=40,bot=top+4*sp,yD=d=>bot-(d-C.ref)*sp/2;
  const notes=o.notes||[],chord=!!o.chord,ks=Math.abs(k),x0=40+ks*8,gap=o.gap||26;
  const W=o.width||Math.max(120,x0+(chord?1:notes.length)*gap+16),H=o.height||112;
  let g='';for(let i=0;i<5;i++)g+=`<line x1="4" x2="${W-4}" y1="${top+i*sp}" y2="${top+i*sp}" stroke="currentColor" stroke-width="1.1"/>`;
  g+=clef==='treble'?`<text x="7" y="${bot-sp+1}" font-size="${sp*5.6}" font-family="'Noto Music',serif" fill="currentColor">${C.glyph}</text>`
                     :`<text x="7" y="${top+sp*1.05}" font-size="${sp*4.2}" font-family="'Noto Music',serif" fill="currentColor">${C.glyph}</text>`;
  const kd=k>0?SHARP_D:FLAT_D,off=clef==='bass'?-14:0;
  for(let i=0;i<ks;i++){const d=kd[i]+off;g+=`<text x="${36+i*8}" y="${yD(d)+(k>0?4:2)}" font-size="${sp*2.2}" font-family="'Noto Music',serif" fill="currentColor" text-anchor="middle">${k>0?'♯':'♭'}</text>`}
  const ledger=(x,d)=>{let s='';for(let L=C.ref-2;L>=d;L-=2)s+=`<line x1="${x-9}" x2="${x+9}" y1="${yD(L)}" y2="${yD(L)}" stroke="currentColor" stroke-width="1.1"/>`;
    for(let L=C.ref+10;L<=d;L+=2)s+=`<line x1="${x-9}" x2="${x+9}" y1="${yD(L)}" y2="${yD(L)}" stroke="currentColor" stroke-width="1.1"/>`;return s};
  notes.forEach((n,i)=>{const x=chord?x0+18:x0+14+i*gap,d=pdia(n),y=yD(d),dur=n.dur||(o.whole?4:1),hollow=dur>=2;
    g+=ledger(x,d);
    if(n.showAcc)g+=`<text x="${x-14}" y="${y+4}" font-size="${sp*2.2}" font-family="'Noto Music',serif" fill="currentColor" text-anchor="middle">${n.a===1?'♯':n.a===-1?'♭':'♮'}</text>`;
    g+=`<ellipse cx="${x}" cy="${y}" rx="5.4" ry="3.9" transform="rotate(-20 ${x} ${y})" fill="${hollow?'none':'currentColor'}" stroke="currentColor" stroke-width="${hollow?1.8:1}"/>`;
    if(dur<4&&!chord){const up=d<C.ref+4,sx=up?x+5:x-5,sy2=up?y-28:y+28;g+=`<line x1="${sx}" x2="${sx}" y1="${y}" y2="${sy2}" stroke="currentColor" stroke-width="1.3"/>`;
      if(dur<=.5)g+=`<path d="M${sx},${sy2} q${up?9:9},${up?8:-8} ${up?6:6},${up?18:-18}" stroke="currentColor" stroke-width="1.8" fill="none"/>`;
      if(dur===.25)g+=`<path d="M${sx},${sy2+(up?7:-7)} q9,${up?8:-8} 6,${up?16:-16}" stroke="currentColor" stroke-width="1.8" fill="none"/>`;
      if(n.dot)g+=`<circle cx="${x+10}" cy="${y-((d-C.ref)%2?0:3)}" r="1.8" fill="currentColor"/>`}
    else if(n.dot)g+=`<circle cx="${x+10}" cy="${y-3}" r="1.8" fill="currentColor"/>`});
  return`<svg class="staff" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="music staff">${g}</svg>`}
/* ---- intervals ---- */
const IV_BASE={1:0,2:2,3:4,4:5,5:7,6:9,7:11,8:12},PERF=[1,4,5,8];
const ORDN=n=>n===1?'unison':n===8?'octave':n+(n===2?'nd':n===3?'rd':'th');
function ivName(a,b){const n=pdia(b)-pdia(a)+1,semi=pmidi(b)-pmidi(a),diff=semi-IV_BASE[n];let q;
  if(PERF.includes(n))q=diff===0?'perfect':diff===1?'augmented':diff===-1?'diminished':null;
  else q=diff===0?'major':diff===-1?'minor':diff===1?'augmented':diff===-2?'diminished':null;
  return q?{n,q,semi,t:n===8&&q==='perfect'?'perfect octave':`${q} ${ORDN(n)}`}:null}
/* ---- audio (set by app) ---- */
let AU={ctx:null,dest:null,el:null};const setAudio=(ctx,dest,el)=>{AU.ctx=ctx;AU.dest=dest;if(el)AU.el=el};
const mf=m=>440*2**((m-69)/12);
function pluckOn(c,dest,m,t,d=1.1,v=.28){const g=c.createGain();g.connect(dest);
  [[1,'triangle',1],[2,'sine',.35],[3,'sine',.12]].forEach(([h,type,amp])=>{const o=c.createOscillator();o.type=type;o.frequency.value=mf(m)*h;const og=c.createGain();og.gain.value=amp;o.connect(og);og.connect(g);o.start(t);o.stop(t+d+.1)});
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d)}
function schedule(c,dest,ms,step,t0){let t=t0;ms.forEach(m=>{if(Array.isArray(m)){m.forEach(x=>pluckOn(c,dest,x,t,1.6,.2));t+=1.4}else{pluckOn(c,dest,m,t);t+=step}});return t}
function seqLen(ms,step){return ms.reduce((t,m)=>t+(Array.isArray(m)?1.4:step),0)}
function wavBlob(buf){const d=buf.getChannelData(0),n=d.length,ab=new ArrayBuffer(44+n*2),v=new DataView(ab),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  let peak=0;for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(d[i]));const gain=peak>0?.9/peak:1;
  for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]*gain))*32767,true);return new Blob([ab],{type:'audio/wav'})}
const WAVC=new Map();
async function renderSeq(ms,step){const key=JSON.stringify([ms,step]);if(WAVC.has(key))return WAVC.get(key);
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,sr=22050,dur=seqLen(ms,step)+1.9;
  const c=new OAC(1,Math.ceil(sr*dur),sr);schedule(c,c.destination,ms,step,.05);const buf=await c.startRendering();
  const url=URL.createObjectURL(wavBlob(buf));if(WAVC.size>30){const k=WAVC.keys().next().value;URL.revokeObjectURL(WAVC.get(k));WAVC.delete(k)}WAVC.set(key,url);return url}
/* plays through an <audio> element (works with the phone's silent switch and after speech); falls back to live Web Audio */
function playSeq(ms,step=.55){const len=(seqLen(ms,step)+.4)*1000;
  if(AU.el&&(window.OfflineAudioContext||window.webkitOfflineAudioContext)){renderSeq(ms,step).then(url=>{try{AU.el.pause();AU.el.src=url;AU.el.currentTime=0;const p=AU.el.play();if(p&&p.catch)p.catch(()=>live(ms,step))}catch(e){live(ms,step)}}).catch(()=>live(ms,step));return len+300}
  live(ms,step);return len}
function live(ms,step){const c=AU.ctx;if(!c)return;try{if(c.state!=='running')c.resume()}catch(e){}schedule(c,AU.dest||c.destination,ms,step,c.currentTime+.08)}
/* ---- theory ---- */
const TERMS1=[['forte','loud'],['piano','soft'],['mezzo forte','medium loud'],['mezzo piano','medium soft'],['crescendo','gradually louder'],['diminuendo','gradually softer'],['allegro','fast'],['andante','at a walking pace'],['moderato','at a moderate speed'],['adagio','slow'],['largo','very slow and broad'],['presto','very fast'],['legato','smooth and connected'],['staccato','short and detached'],['ritardando','gradually slower'],['a tempo','return to the original speed'],['fermata','hold the note longer'],['accent','stress the note']];
const TERMS2=[['dolce','sweetly'],['cantabile','in a singing style'],['con moto','with movement'],['molto','much, very'],['poco','a little'],['sempre','always'],['accelerando','gradually faster'],['rubato','with flexible tempo'],['sostenuto','sustained'],['sforzando','a sudden strong accent'],['tenuto','hold for full value'],['D.C. al Fine','repeat from the beginning to Fine'],['8va','play one octave higher'],['simile','continue in the same way'],['tempo primo','return to the first tempo'],['leggiero','lightly'],['maestoso','majestic'],['grazioso','gracefully'],['vivace','lively and quick']];
function tTerm(lv){const pool=lv>=4?[...TERMS1,...TERMS2]:TERMS1,it=P(pool);
  const wrong=pickN(pool,3,x=>x[1]===it[1]).map(x=>({t:x[1]}));
  return choiceQ({prompt:`What does "${it[0]}" mean?`,big:it[0],correct:{t:it[1]},wrong,steps:[`"${it[0]}" means ${it[1]}.`],say:[L(`What does ${it[0]} mean?`)],sayAns:[L(`${it[0]} means ${it[1]}`)]})}
function tNote(lv){const clef=P(['treble','bass']),C=CLEF[clef],led=lv<=1?2:lv<=4?3:4,lo=C.ref-2*led,hi=C.ref+8+2*led;
  const d=R(lo,hi),a=Math.random()<(lv<=1?.2:.35)?P([1,-1]):0,p=fromDia(d,a);
  const wrongL=pickN([0,1,2,3,4,5,6],3,s=>s===p.s).map(s=>({t:LET[s]+accS(a)}));
  const pos=d-C.ref,where=pos>=0&&pos<=8?(pos%2===0?`on line ${pos/2+1} (counting from the bottom)`:`in space ${(pos+1)/2}`):(pos<0?'below the staff, on or near a ledger line':'above the staff, on or near a ledger line');
  return choiceQ({prompt:'What is the name of this note?',vis:staffSVG({clef,notes:[{...p,showAcc:!!a}],width:150}),correct:{t:pname(p)},wrong:wrongL,
    steps:[`${clef==='treble'?'Treble':'Bass'} clef lines from the bottom: ${C.lines}. Spaces: ${C.spaces}.`,`This note is ${where}, so it is ${LET[p.s]}.`,...(a?[`The ${a>0?'sharp':'flat'} sign makes it ${pname(p)}.`]:[])],say:[L('What is the name of this note?')],sayAns:[L(pname(p).replace('♯',' sharp').replace('♭',' flat'))]})}
const VALS=[{t:'4',v:4,dur:4,n:'whole note'},{t:'2',v:2,dur:2,n:'half note'},{t:'1',v:1,dur:1,n:'quarter note'},{t:'½',v:.5,dur:.5,n:'eighth note'},{t:'3',v:3,dur:2,dot:true,n:'dotted half note'},{t:'1½',v:1.5,dur:1,dot:true,n:'dotted quarter note'},{t:'¼',v:.25,dur:.25,n:'sixteenth note'}];
function tValue(lv){const pool=lv<=1?VALS.filter(v=>v.v!==1.5&&v.v!==.25):lv===2?VALS.filter(v=>v.v!==.25):VALS,it=P(pool);
  const wrong=pickN(VALS.slice(0,Math.max(4,pool.length)),3,x=>x.t===it.t).map(x=>({t:x.t}));
  return choiceQ({prompt:'In 4/4 time, how many beats does this note get?',vis:staffSVG({notes:[{s:6,o:4,a:0,dur:it.dur,dot:it.dot}],width:130}),correct:{t:it.t},wrong,
    steps:[`This is a ${it.n}.`,`In 4/4 a quarter note gets 1 beat, so a ${it.n} gets ${it.t}.`,...(it.dot?['A dot adds half of the note\'s value again.']:[])],say:[L('In four four time, how many beats does this note get?')],sayAns:[L(`${it.n}, ${String(it.v)} beats`)]})}
const keyRange=lv=>{const n=lv<=2?1:lv===3?2:lv===4?3:lv===5?4:7;const a=[];for(let k=-n;k<=n;k++)a.push(k);return a};
function tKey(lv){const ks=keyRange(lv),k=P(ks),minor=lv>=2&&Math.random()<.4,clef=P(['treble','bass']),T=minor?MIN:MAJ,ans=T[k]+(minor?' minor':' major');
  const wrong=pickN(ks,3,x=>x===k).map(x=>({t:T[x]+(minor?' minor':' major')}));
  const n=Math.abs(k),list=(k>0?SHARP_ORDER:FLAT_ORDER).slice(0,n).map(s=>LET[s]+(k>0?'♯':'♭')).join(' ');
  const how=k===0?'No sharps or flats means C major (or A minor).':k>0?`${n} sharp${n>1?'s':''}: ${list}. The major key is one half step above the last sharp: ${MAJ[k]} major.`:k===-1?'1 flat (B♭) is F major.':`${n} flats: ${list}. The second-last flat names the major key: ${MAJ[k]} major.`;
  return choiceQ({prompt:`Which ${minor?'minor':'major'} key has this key signature?`,vis:staffSVG({clef,key:k,notes:[],width:60+n*8+40}),correct:{t:ans},wrong,
    steps:[how,...(minor?[`The relative minor is a minor 3rd below ${MAJ[k]}: ${MIN[k]} minor.`]:[])],say:[L(`Which ${minor?'minor':'major'} key has this key signature?`)],sayAns:[L(ans.replace('♯',' sharp').replace('♭',' flat'))]})}
function tInterval(lv){let a,b,iv,guard=0;
  do{guard++;
    if(lv<=2||lv>=6){const d1=R(28,36),n=R(2,8);a=fromDia(d1,lv>=6&&Math.random()<.3?P([1,-1]):0);const acc=lv>=6&&Math.random()<.45?P([1,-1]):0;b=fromDia(d1+n-1,acc)}
    else{const k=P(keyRange(lv)),t=MAJ[k],s0=LET.indexOf(t[0]),oct=s0>=5?3:4;a={s:s0,o:oct,a:keyAcc(k,s0)};const n=R(2,8),d2=pdia(a)+n-1,st=((d2%7)+7)%7;
      let acc=keyAcc(k,st);const minorOk=lv>=4?[2,3,6,7].includes(n):n===3;if(minorOk&&Math.random()<.4)acc-=1;b=fromDia(d2,acc)}
    iv=ivName(a,b)}
  while((!iv||Math.abs(b.a)>1||Math.abs(a.a)>1||(lv>=3&&lv<=5&&!['major','perfect','minor'].includes(iv.q)))&&guard<300);
  if(!iv){a={s:0,o:4,a:0};b={s:4,o:4,a:0};iv=ivName(a,b)}
  if(lv<=2){const t=ORDN(iv.n);const wrong=pickN([2,3,4,5,6,7,8].map(ORDN),3,x=>x===t).map(t=>({t}));
    return choiceQ({prompt:'What is the number of this interval?',vis:staffSVG({notes:[a,b],width:150}),correct:{t},wrong,steps:qz([`Count the letter names from ${LET[a.s]} up to ${LET[b.s]}, counting both: ${Array.from({length:iv.n},(_,i)=>LET[(a.s+i)%7]).join('-')}.`,`That is ${iv.n} letters, so it is a ${t}.`],[`从 ${LET[a.s]} 数到 ${LET[b.s]}，两头都算：${Array.from({length:iv.n},(_,i)=>LET[(a.s+i)%7]).join('-')}。`,`一共 ${iv.n} 个字母，所以是 ${ZN[iv.n]}度。`]),say:[L('What is the number of this interval?')],sayAns:[L(t)]})}
  const names=['perfect','major','minor','augmented','diminished'],alts=[];for(const q of names)for(const n of[iv.n,iv.n-1,iv.n+1])if(n>=2&&n<=8){const t=n===8&&q==='perfect'?'perfect octave':`${q} ${ORDN(n)}`;const valid=PERF.includes(n)?['perfect','augmented','diminished'].includes(q):q!=='perfect';if(valid&&t!==iv.t)alts.push(t)}
  return choiceQ({prompt:'Name this interval.',vis:staffSVG({notes:[{...a,showAcc:!!a.a},{...b,showAcc:!!b.a}],width:160}),correct:{t:iv.t},wrong:pickN([...new Set(alts)],3).map(t=>({t})),
    steps:qz([`Number: ${pname(a)} up to ${pname(b)} is ${iv.n} letter names, a ${ORDN(iv.n)}.`,`Size: ${iv.semi} half step${iv.semi===1?'':'s'}. A ${ORDN(iv.n)} with ${iv.semi} half steps is a ${iv.t}.`],[`度数：${pname(a)} 到 ${pname(b)} 是 ${iv.n} 个字母，${ZN[iv.n]}度。`,`大小：${iv.semi} 个半音。有 ${iv.semi} 个半音的${ZN[iv.n]}度是${mzh(iv.t)}。`]),say:[L('Name this interval.')],sayAns:[L(iv.t)]})}
const TRI={major:[4,3],minor:[3,4],diminished:[3,3],augmented:[4,4]};
function spellUp(p,semi){const d=pdia(p)+2;const b=fromDia(d,0);b.a=pmidi(p)+semi-pmidi(b);return b}
function tTriad(lv){const qs=lv<=6?['major','minor']:['major','minor','diminished','augmented'];let r,q,n2,n3,guard=0;
  do{r=fromDia(R(28,33),Math.random()<.25?P([1,-1]):0);q=P(qs);n2=spellUp(r,TRI[q][0]);n3=spellUp(n2,TRI[q][1]);guard++}while((Math.abs(n2.a)>1||Math.abs(n3.a)>1)&&guard<100);
  const ans=`${pname(r)} ${q}`,wrong=SH([...qs.filter(x=>x!==q).map(x=>`${pname(r)} ${x}`),`${pname(n2)} ${q}`,`${pname(n3)} ${q}`]).filter((x,i,a)=>a.indexOf(x)===i).slice(0,3).map(t=>({t}));
  const m3=x=>x===3?'minor 3rd':'major 3rd';
  return choiceQ({prompt:'Name this triad.',vis:staffSVG({notes:[r,n2,n3].map(n=>({...n,showAcc:!!n.a})),chord:true,width:130}),correct:{t:ans},wrong,
    steps:qz([`The bottom note is the root: ${pname(r)}.`,`${pname(r)} to ${pname(n2)} is a ${m3(TRI[q][0])}; ${pname(n2)} to ${pname(n3)} is a ${m3(TRI[q][1])}.`,`${TRI[q][0]===4?'Major':'Minor'} 3rd + ${TRI[q][1]===4?'major':'minor'} 3rd = ${q} triad.`],[`最低的音是根音：${pname(r)}。`,`${pname(r)} 到 ${pname(n2)} 是${TRI[q][0]===4?'大':'小'}三度；${pname(n2)} 到 ${pname(n3)} 是${TRI[q][1]===4?'大':'小'}三度。`,`${TRI[q][0]===4?'大':'小'}三度 + ${TRI[q][1]===4?'大':'小'}三度 = ${ZQ[q]}三和弦。`]),say:[L('Name this triad.')],sayAns:[L(ans.replace('♯',' sharp').replace('♭',' flat'))]})}
const DEG=['tonic','supertonic','mediant','subdominant','dominant','submediant','leading tone'];
function majorScale(k){const t=MAJ[k],s=LET.indexOf(t[0]);return Array.from({length:7},(_,i)=>{const st=(s+i)%7;return LET[st]+accS(keyAcc(k,st))})}
function tScale(lv){const ks=keyRange(lv),k=P(ks),sc=majorScale(k),i=lv<=4?P([0,4]):P([1,2,3,4,5,6]);
  if(lv>=2&&Math.random()<.35){const m=MIN[k],ms=[...sc.slice(5),...sc.slice(0,5)],lt=ms[6],raised=LET[LET.indexOf(lt[0])]+accS(keyAcc(k,LET.indexOf(lt[0]))+1);
    return choiceQ({prompt:`In ${m} harmonic minor, which note is raised?`,correct:{t:raised},wrong:pickN(ms,3,x=>x===lt||x===raised).map(t=>({t})),steps:[`${m} minor uses the key signature of ${MAJ[k]} major.`,`Harmonic minor raises the 7th note: ${lt} becomes ${raised}.`],say:[L(`In ${m.replace('♯',' sharp').replace('♭',' flat')} harmonic minor, which note is raised?`)]})}
  return choiceQ({prompt:`What is the ${DEG[i]} of ${MAJ[k]} major?`,correct:{t:sc[i]},wrong:pickN(sc,3,x=>x===sc[i]).map(t=>({t})),
    steps:[`${MAJ[k]} major scale: ${sc.join(' ')}.`,`The ${DEG[i]} is note ${i+1}: ${sc[i]}.`],say:[L(`What is the ${DEG[i]} of ${MAJ[k].replace('♯',' sharp').replace('♭',' flat')} major?`)]})}
const THADULT=[['Which mode starts on the 2nd note of a major scale?','Dorian','Phrygian','Lydian','Mixolydian','Ionian 1, Dorian 2, Phrygian 3, Lydian 4, Mixolydian 5, Aeolian 6, Locrian 7.'],['Which mode starts on the 4th note of a major scale?','Lydian','Dorian','Mixolydian','Locrian','Lydian has a raised 4th compared with major.'],['Which mode starts on the 5th note of a major scale?','Mixolydian','Lydian','Aeolian','Phrygian','Mixolydian is major with a lowered 7th.'],['Which mode is the same as the natural minor scale?','Aeolian','Dorian','Locrian','Ionian','Aeolian starts on the 6th note of a major scale.'],['Which mode has a diminished triad on its first note?','Locrian','Phrygian','Dorian','Lydian','Locrian starts on the 7th note of a major scale.'],['V to I at the end of a phrase is called a...','perfect (authentic) cadence','plagal cadence','half cadence','deceptive cadence','It sounds finished.'],['IV to I is called a...','plagal cadence','perfect cadence','half cadence','deceptive cadence','It is the "Amen" cadence.'],['A phrase that ends on V is a...','half (imperfect) cadence','plagal cadence','perfect cadence','deceptive cadence','It sounds unfinished.'],['V to vi is called a...','deceptive (interrupted) cadence','perfect cadence','plagal cadence','half cadence','You expect I but hear vi.'],['A 10th is an octave plus a...','3rd','2nd','4th','5th','10 − 7 = 3.'],['A 12th is an octave plus a...','5th','4th','6th','3rd','12 − 7 = 5.'],['How many sharps are in C♯ major?','7','5','6','4','Every note is sharp.'],['The enharmonic equivalent of G♯ is...','A♭','A♯','F♯','G♭','Same key on the piano, different name.'],['The relative minor of E♭ major is...','C minor','G minor','B♭ minor','F minor','It shares 3 flats.'],['Which notes make the dominant 7th chord of C major?','G B D F','C E G B','G B D F♯','F A C E','Built on the 5th note (G) with a minor 7th.'],['The inversion of a major 3rd is a...','minor 6th','major 6th','perfect 5th','minor 3rd','Major becomes minor, and 3 + 6 = 9.'],['The inversion of a perfect 4th is a...','perfect 5th','perfect 4th','major 5th','minor 5th','Perfect stays perfect; 4 + 5 = 9.'],['Which scale has only 5 notes per octave?','pentatonic','chromatic','whole-tone','octatonic','Major pentatonic: 1 2 3 5 6.'],['A whole-tone scale has how many different notes?','6','7','8','12','Every step is a whole step.'],['The melodic minor scale going up raises which notes?','the 6th and 7th','only the 7th','the 3rd and 6th','none','Going down it returns to natural minor.']];
/* more terms and theory questions (duplicates by term or meaning are skipped) */
{const add=(arr,x)=>{const h=new Set([...TERMS1,...TERMS2].flatMap(y=>[y[0].toLowerCase(),y[1].toLowerCase()]));for(const y of x)if(!h.has(y[0].toLowerCase())&&!h.has(y[1].toLowerCase())){h.add(y[0].toLowerCase());h.add(y[1].toLowerCase());arr.push(y)}};
add(TERMS1,[["pianissimo","very soft"],["fortissimo","very loud"],["lento","slow"],["vivo","lively"],["rest","a silence in the music"],["tie","join two notes of the same pitch into one longer note"],["slur","play the notes smoothly"],["repeat sign","play the section again"],["bar line","a line that divides the music into measures"],["double bar line","marks the end of a section or piece"],["treble clef","the G clef, used for higher notes"],["bass clef","the F clef, used for lower notes"],["sharp","raises a note by a half step"],["flat","lowers a note by a half step"],["natural","cancels a sharp or flat"],["time signature","tells how many beats are in each measure"],["key signature","the sharps or flats at the start of each line"],["tempo","the speed of the music"],["dynamics","how loud or soft the music is"],["ledger line","a short extra line above or below the staff"],["crotchet","quarter note"],["minim","half note"],["semibreve","whole note"],["quaver","eighth note"]]);add(TERMS2,[["allegretto","fairly fast"],["andantino","a little faster than andante"],["larghetto","fairly slow"],["prestissimo","as fast as possible"],["rallentando","slowing down"],["morendo","dying away"],["smorzando","fading away"],["calando","getting softer and slower"],["stringendo","pressing forward, getting faster"],["meno mosso","less movement, slower"],["più mosso","more movement, faster"],["assai","very"],["non troppo","not too much"],["con brio","with spirit"],["con fuoco","with fire"],["con espressione","with expression"],["espressivo","expressively"],["agitato","agitated"],["animato","lively, animated"],["giocoso","playfully"],["scherzando","playfully, jokingly"],["tranquillo","calmly"],["pesante","heavily"],["marcato","marked, stressed"],["tutti","everyone plays"],["solo","one performer alone"],["da capo","from the beginning"],["dal segno","from the sign"],["coda","the ending section"],["fine","the end"],["D.S. al Coda","repeat from the sign, then jump to the coda"],["ottava bassa","play one octave lower"],["pizzicato","pluck the strings"],["arco","play with the bow"],["una corda","use the soft pedal"],["tre corde","release the soft pedal"],["ped.","use the damper pedal"],["mano destra","right hand"],["mano sinistra","left hand"],["attacca","go on to the next part without a break"],["loco","play at the written pitch again"],["subito","suddenly"],["sotto voce","in an undertone, very quietly"],["ma non troppo","but not too much"],["l'istesso tempo","the same speed"],["alla breve","two half-note beats per bar (cut time)"],["grave","very slow and solemn"],["ad libitum","freely, at the performer's choice"],["cantando","singing"],["portato","half-detached, between legato and staccato"]]);
const hq=new Set(THADULT.map(y=>y[0]));THADULT.push(...[["Which mode starts on the 3rd note of a major scale?","Phrygian","Dorian","Lydian","Aeolian","Phrygian has a lowered 2nd."],["Which mode is the same as the major scale?","Ionian","Aeolian","Dorian","Lydian","Ionian starts on the 1st note."],["How many flats are in A♭ major?","4","3","5","2","B♭ E♭ A♭ D♭."],["How many sharps are in E major?","4","3","5","2","F♯ C♯ G♯ D♯."],["How many sharps are in B major?","5","4","6","3","F♯ C♯ G♯ D♯ A♯."],["How many flats are in D♭ major?","5","4","6","3","B♭ E♭ A♭ D♭ G♭."],["How many flats are in G♭ major?","6","5","7","4","It is enharmonic with F♯ major."],["The relative minor of A major is...","F♯ minor","C♯ minor","D minor","E minor","It shares 3 sharps."],["The relative major of B minor is...","D major","G major","A major","E major","Both have 2 sharps."],["The relative major of C minor is...","E♭ major","A♭ major","B♭ major","F major","Both have 3 flats."],["The relative minor of F major is...","D minor","A minor","G minor","C minor","It shares 1 flat."],["The dominant of D major is...","A","G","E","B","The dominant is the 5th note."],["The subdominant of A major is...","D","E","B","F♯","The subdominant is the 4th note."],["The leading tone of G major is...","F♯","F","E","C","The leading tone is a half step below the tonic."],["The leading tone of B♭ major is...","A","A♭","G","C","A is a half step below B♭."],["The mediant of E major is...","G♯","G","A","B","The mediant is the 3rd note."],["What is the interval from C up to G?","perfect 5th","perfect 4th","major 6th","major 3rd","C D E F G: 5 letters, 7 half steps."],["What is the interval from E up to C?","minor 6th","major 6th","perfect 5th","minor 7th","8 half steps."],["What is the interval from D up to F?","minor 3rd","major 3rd","perfect 4th","major 2nd","3 half steps."],["What is the interval from F up to B?","augmented 4th","perfect 4th","diminished 5th","perfect 5th","6 half steps over 4 letters: the tritone."],["What is the interval from B up to F?","diminished 5th","perfect 5th","augmented 4th","perfect 4th","6 half steps over 5 letters."],["How many half steps are in a major 3rd?","4","3","5","2","C to E."],["How many half steps are in a perfect 5th?","7","6","8","5","C to G."],["How many half steps are in a minor 7th?","10","11","9","8","C to B♭."],["How many half steps are in an octave?","12","8","10","7","C to the next C."],["A major triad is a major 3rd plus a...","minor 3rd on top","major 3rd on top","perfect 4th on top","major 2nd on top","C E G: 4 + 3 half steps."],["A diminished triad is made of...","two minor 3rds","two major 3rds","a major 3rd and a minor 3rd","a minor 3rd and a perfect 4th","B D F."],["An augmented triad is made of...","two major 3rds","two minor 3rds","a minor 3rd and a major 3rd","a perfect 5th and a 3rd","C E G♯."],["Which triad is built on the 7th note of a major scale?","diminished","major","minor","augmented","In C major: B D F."],["Which triads in a major key are major?","I, IV and V","I, ii and iii","ii, iii and vi","I, V and vi","In C major: C, F and G."],["Which triads in a major key are minor?","ii, iii and vi","I, IV and V","ii, V and vii","iii, IV and vi","In C major: D minor, E minor, A minor."],["A chord in second inversion has which note in the bass?","the 5th","the root","the 3rd","the 7th","Root position has the root; first inversion the 3rd."],["A chord in first inversion has which note in the bass?","the 3rd","the root","the 5th","the 7th","Figured bass 6."],["In 6/8 time, how many dotted quarter beats are in a bar?","2","6","3","4","6/8 is compound duple."],["Which time signature is compound triple?","9/8","3/4","6/8","12/8","Three dotted quarter beats."],["Which time signature is simple triple?","3/4","6/8","9/8","2/4","Three quarter-note beats."],["What does a dot after a note do?","adds half of its value","doubles its value","makes it short","raises it a half step","A dotted half note = 3 beats."],["How many eighth notes equal one whole note?","8","4","6","16","A whole note is 4 beats."],["A triplet fits three notes into the time of...","two","four","one","three","Three eighth-note triplets = one quarter note."],["The circle of fifths going clockwise adds one...","sharp","flat","beat","octave","C, G, D, A, E..."],["The order of sharps begins...","F C G D","B E A D","C G D A","F B E A","Father Charles Goes Down And Ends Battle."],["The order of flats begins...","B E A D","F C G D","E A D G","B F C G","BEAD, then GCF."],["Which composer wrote the \"Moonlight\" Sonata?","Beethoven","Mozart","Chopin","Bach","Piano Sonata No. 14."],["Which composer wrote \"The Four Seasons\"?","Vivaldi","Bach","Handel","Haydn","Four violin concertos."],["Which composer wrote \"Eine kleine Nachtmusik\"?","Mozart","Beethoven","Schubert","Haydn","It means \"a little night music\"."],["Bach lived in which music period?","Baroque","Classical","Romantic","Modern","About 1600 to 1750."],["Chopin is best known for music for which instrument?","piano","violin","organ","flute","He wrote nocturnes, études and waltzes."],["Which period came after the Classical period?","Romantic","Baroque","Renaissance","Medieval","Romantic: about 1820 to 1900."],["How many keys does a standard piano have?","88","76","61","100","52 white and 36 black."],["Which instrument family does the oboe belong to?","woodwind","brass","strings","percussion","It uses a double reed."],["Which brass instrument uses a slide?","trombone","trumpet","French horn","tuba","The slide changes the pitch."]].filter(y=>!hq.has(y[0])))}
function genTheory(lv){if(lv>=9&&Math.random()<.6){const it=P(THADULT);return choiceQ({prompt:it[0],correct:{t:it[1]},wrong:[it[2],it[3],it[4]].map(t=>({t})),steps:[`Answer: ${it[1]}.`,it[5]],say:[L(it[0].replace(/♯/g,' sharp').replace(/♭/g,' flat'))]})}
  if(lv>=9)return P([tKey,tInterval,tInterval,tTriad,tScale,tNote])(8);
  lv=Math.min(8,Math.max(1,lv));
  const mix=lv===1?[tNote,tNote,tValue,tKey,tInterval,tTerm,tScale]:lv===2?[tNote,tValue,tKey,tKey,tInterval,tTerm,tScale]:lv===3?[tNote,tValue,tKey,tKey,tInterval,tInterval,tTriad,tScale,tTerm]:[tNote,tKey,tKey,tInterval,tInterval,tTriad,tScale,tTerm];
  return P(mix)(lv)}
/* ---- ear training ---- */
const EAR_IV={1:[],4:[3,4,7,12],5:[3,4,5,7,8,9,12],6:[1,2,3,4,5,7,8,9,10,11,12],7:[1,2,3,4,5,6,7,8,9,10,11,12],8:[1,2,3,4,5,6,7,8,9,10,11,12]};
const IVT={1:'minor 2nd',2:'major 2nd',3:'minor 3rd',4:'major 3rd',5:'perfect 4th',6:'tritone',7:'perfect 5th',8:'minor 6th',9:'major 6th',10:'minor 7th',11:'major 7th',12:'perfect octave'};
const IVSONG={2:'like "Hap-py BIRTH-day"',3:'like the start of "Greensleeves"',4:'like "Oh when the SAINTS"',5:'like "Here comes the bride"',7:'like "Twinkle twinkle" (twin-kle TWIN-kle)',9:'like "My Bonnie lies over the ocean"',12:'like "Some-WHERE over the rainbow"'};
const CH={major:[0,4,7],minor:[0,3,7],diminished:[0,3,6],augmented:[0,4,8],'dominant 7th':[0,4,7,10]};
function genEar(lv){lv=Math.min(8,Math.max(1,lv));/* adult (9) uses the hardest set */const root=R(55,67);let q;
  const mk=(prompt,seq,correct,wrong,steps,step)=>{const o=choiceQ({prompt,correct:{t:correct},wrong:wrong.map(t=>({t})),steps,say:[L(prompt)],sayAns:[L(correct)]});o.audio=()=>playSeq(seq,step);o.listen=true;return o};
  if(lv<=2){const semis=lv===1?P([4,5,7,9,12]):P([0,2,3,4,5,7]),dir=semis===0?0:P([1,-1]),b=root+dir*semis,ans=dir>0?'Higher':dir<0?'Lower':'The same';
    return mk('Listen. Is the second note higher, lower or the same?',[root,b],ans,['Higher','Lower','The same'].filter(x=>x!==ans).slice(0,lv===1?1:2),[`The second note was ${ans.toLowerCase()}${dir?` by ${semis} half steps`:''}.`])}
  if(lv===3||(lv>=7&&Math.random()<.35)){const types=lv===3?['major','minor']:lv===7?['major','minor','diminished','augmented']:Object.keys(CH),t=P(types),notes=CH[t].map(x=>root+x);
    const feel={major:'bright and happy',minor:'darker and sadder',diminished:'tense and squeezed',augmented:'stretched and dreamy','dominant 7th':'wants to move on to another chord'};
    return mk('Listen. What kind of chord is this?',[...notes,notes],t,types.filter(x=>x!==t).slice(0,3),[`It was a ${t} chord. It sounds ${feel[t]}.`],.4)}
  const set=EAR_IV[Math.min(8,Math.max(4,lv))]||EAR_IV[4],s=P(set),up=lv<6||Math.random()<.7,b=up?root+s:root-s;
  const wrong=pickN(set,3,x=>x===s).map(x=>IVT[x]);
  return mk(`Listen. What interval is this${up?'':' (going down)'}?`,[root,b,[root,b]],IVT[s],wrong,[`It was a ${IVT[s]}: ${s} half step${s>1?'s':''}.`,...(IVSONG[s]&&up?[`Tip: it sounds ${IVSONG[s]}.`]:[])])}
/* ---- sight reading ---- */
function melody(lv){const len=lv<=2?4:lv===3?5:lv<=5?6:lv===6?7:lv<=8?8:10,maxLeap=lv<=1?1:lv<=3?2:lv<=5?4:lv<=6?5:7;
  const clef=lv>=3&&Math.random()<.35?'bass':'treble',C=CLEF[clef],lo=C.ref-2,hi=lv<=1?C.ref+4:lv<=3?C.ref+6:C.ref+9;
  const k=lv<=3?0:P(keyRange(Math.min(lv,8)).filter(x=>Math.abs(x)<=Math.max(1,lv-4)));
  let d=R(lo,Math.min(hi,lo+4));const ds=[d];while(ds.length<len){let nd;do{nd=d+P([1,-1])*R(1,maxLeap)}while(nd<lo||nd>hi||nd===d);ds.push(nd);d=nd}
  return{clef,k,ds}}
const melNotes=m=>m.ds.map(d=>{const p=fromDia(d,0);p.a=keyAcc(m.k,p.s);return p});
function variant(m){const v={...m,ds:m.ds.slice()},C=CLEF[m.clef],changes=R(1,2);
  for(let c=0;c<changes;c++){const i=R(1,v.ds.length-1);let nd;do{nd=v.ds[i]+P([1,-1,2,-2])}while(nd<C.ref-3||nd>C.ref+11);v.ds[i]=nd}return v}
function genSight(lv){lv=Math.min(9,Math.max(1,lv));const m=melody(lv),ns=melNotes(m),play=()=>playSeq(ns.map(pmidi),lv<=4?.5:.4);
  if(lv<=2){const seq=ns.map(pname).join(' '),vars=new Set();let g=0;while(vars.size<3&&g++<60){const v=melNotes(variant(m)).map(pname).join(' ');if(v!==seq)vars.add(v)}
    const o=choiceQ({prompt:'Read these notes in order.',vis:staffSVG({clef:m.clef,key:m.k,notes:ns}),correct:{t:seq},wrong:[...vars].map(t=>({t})),
      steps:qz([`${m.clef==='treble'?'Treble':'Bass'} clef: lines ${CLEF[m.clef].lines}, spaces ${CLEF[m.clef].spaces}.`,`The notes are ${seq}.`],[`${m.clef==='treble'?'高音':'低音'}谱号：线 ${CLEF[m.clef].lines}，间 ${CLEF[m.clef].spaces}。`,`这些音是 ${seq}。`]),say:[L('Read these notes in order.')],sayAns:[L(seq)]});o.after=play;return o}
  const key=ns.map(pmidi).join(','),opts=[{t:'A',vis:staffSVG({clef:m.clef,key:m.k,notes:ns,gap:22}),ok:true}];const seen=new Set([key]);let g=0;
  while(opts.length<4&&g++<80){const v=variant(m),vn=melNotes(v),kk=vn.map(pmidi).join(',');if(seen.has(kk))continue;seen.add(kk);opts.push({t:'',vis:staffSVG({clef:m.clef,key:m.k,notes:vn,gap:22})})}
  const o=choiceQ({prompt:'Listen. Which melody did you hear?',correct:opts[0],wrong:opts.slice(1),steps:qz([`The melody was ${ns.map(pname).join(' ')}.`,'Follow the shape: does each note step up, step down, or skip?'],[`旋律是 ${ns.map(pname).join(' ')}。`,'跟着旋律的走向：每个音是级进向上、级进向下，还是跳进？']),say:[L('Listen. Which melody did you hear?')],sayAns:[L('the notes '+ns.map(pname).join(' ').replace(/♯/g,' sharp').replace(/♭/g,' flat'))]});
  o.choices.forEach((c,i)=>{c.t=qz('Melody ','旋律 ')+(i+1)});o.ansText=qz('Melody ','旋律 ')+(o.ans+1);o.audio=play;o.listen=true;o.wide=true;return o}
/* ---- life math: clock, money, units ---- */
function clockSVG(h,m){const ha=((h%12)+m/60)*30*Math.PI/180,ma=m*6*Math.PI/180,X=(a,r)=>(60+r*Math.sin(a)).toFixed(1),Y=(a,r)=>(60-r*Math.cos(a)).toFixed(1);
  let s=`<circle cx="60" cy="60" r="54" fill="#fff" stroke="#2f9bff" stroke-width="5"/>`;
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180,big=i%5===0;s+=`<line x1="${X(a,big?44:47)}" y1="${Y(a,big?44:47)}" x2="${X(a,50)}" y2="${Y(a,50)}" stroke="#17263a" stroke-width="${big?2.2:.8}"/>`}
  for(let n=1;n<=12;n++){const a=n*30*Math.PI/180;s+=`<text x="${X(a,36)}" y="${(+Y(a,36)+4.5).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" font-family="Fredoka,sans-serif" fill="#17263a">${n}</text>`}
  s+=`<line x1="60" y1="60" x2="${X(ha,25)}" y2="${Y(ha,25)}" stroke="#ff5d5d" stroke-width="5" stroke-linecap="round"/><line x1="60" y1="60" x2="${X(ma,40)}" y2="${Y(ma,40)}" stroke="#17263a" stroke-width="3.2" stroke-linecap="round"/><circle cx="60" cy="60" r="4" fill="#17263a"/>`;
  return`<svg class="clock" viewBox="0 0 120 120" width="170" height="170" role="img" aria-label="clock">${s}</svg>`}
const tfmt=(h,m)=>`${h}:${String(m).padStart(2,'0')}`;
function lifeClock(g){let h=R(1,12),m=g<=1?P([0,30]):g===2?P([0,15,30,45]):g===3?5*R(0,11):R(0,59);
  if(g<=4){const ans=tfmt(h,m),cand=new Set([tfmt(h%12+1,m),tfmt(h,(m+15)%60),tfmt(h===1?12:h-1,m),tfmt(Math.max(1,Math.round(m/5))||12,(h*5)%60),tfmt(h,(m+5)%60),tfmt(h,(60-m)%60)]);cand.delete(ans);
    const mpt=m%5===0?`points at ${m===0?12:m/5}, which means ${m} minutes`:`is ${m} minutes past 12 (count by 5s, then 1s)`;
    return choiceQ({prompt:'What time does the clock show?',vis:clockSVG(h,m),correct:{t:ans},wrong:pickN([...cand],3).map(t=>({t})),
      steps:qz([`The short red hand is the hour hand. It is at or just past ${h}.`,`The long hand is the minute hand. It ${mpt}.`,`So the time is ${ans}.`],[`短的红针是时针，指在 ${h} 或刚过 ${h}。`,`长针是分针，${m%5===0?`指着 ${m===0?12:m/5}，表示 ${m} 分`:`过了 12 一共 ${m} 分（先 5 个 5 个数，再 1 个 1 个数）`}。`,`所以现在是 ${ans}。`]),say:[L('What time does the clock show?')],sayAns:[QLANG==='zh'?L(`${h}点${m?m+'分':'整'}`,'zh-CN'):L(ans.replace(':00'," o'clock"))]})}
  if(g===5){m=5*R(0,11);const add=P([15,20,25,30,35,40,45,50,55]),t=h*60+m+add,h2=((Math.floor(t/60)-1)%12)+1,m2=t%60,ans=tfmt(h2,m2);
    const wrong=[tfmt(h2,(m2+10)%60),tfmt(h2%12+1,m2),tfmt(h,(m+add)%60)].filter(x=>x!==ans);
    return choiceQ({prompt:qz(`The clock shows the time now. What time will it be in ${add} minutes?`,`钟上是现在的时间。再过 ${add} 分钟是几点？`),vis:clockSVG(h,m),correct:{t:ans},wrong:[...new Set(wrong)].map(t=>({t})).concat([{t:tfmt(h2,(m2+50)%60)}]).filter(x=>x.t!==ans).slice(0,3),
      steps:qz([`Now it is ${tfmt(h,m)}.`,`${m} + ${add} = ${m+add} minutes.${m+add>=60?` That is 1 hour and ${m+add-60} minutes, so the hour goes up by 1.`:''}`,`So it will be ${ans}.`],[`现在是 ${tfmt(h,m)}。`,`${m} + ${add} = ${m+add} 分钟。${m+add>=60?`也就是 1 小时 ${m+add-60} 分钟，所以时钟要进 1 小时。`:''}`,`所以会是 ${ans}。`]),say:[qz(L(`What time will it be in ${add} minutes?`),L(`再过 ${add} 分钟是几点？`,'zh-CN'))],long:true})}
  const H=R(0,23),M=5*R(0,11),h12=H%12===0?12:H%12,ap=H<12?'a.m.':'p.m.',ans=`${tfmt(h12,M)} ${ap}`;
  const wrong=[`${tfmt(h12,M)} ${H<12?'p.m.':'a.m.'}`,`${tfmt((h12%12)+1,M)} ${ap}`,`${tfmt(H<=12?H||12:H-10,M)} ${ap}`].filter(x=>x!==ans);
  return choiceQ({prompt:qz(`What is ${String(H).padStart(2,'0')}:${String(M).padStart(2,'0')} on a 12-hour clock?`,`${String(H).padStart(2,'0')}:${String(M).padStart(2,'0')} 用 12 小时制怎么表示？`),big:`${String(H).padStart(2,'0')}:${String(M).padStart(2,'0')}`,correct:{t:ans},wrong:[...new Set(wrong)].map(t=>({t})),
    steps:qz([H===0?'00 hours is 12 midnight, so it is 12 a.m.':H<12?`Hours before 12 are a.m.: ${H} stays ${h12}.`:H===12?'12 is noon, so it is 12 p.m.':`Hours after 12 are p.m.: ${H} − 12 = ${h12}.`,`So ${String(H).padStart(2,'0')}:${String(M).padStart(2,'0')} is ${ans}.`],[H===0?'0 点是半夜 12 点，所以是 12 a.m.（上午）。':H<12?`12 点以前是 a.m.（上午）：${H} 还是 ${h12}。`:H===12?'12 点是中午，所以是 12 p.m.。':`12 点以后是 p.m.（下午）：${H} − 12 = ${h12}。`,`所以 ${String(H).padStart(2,'0')}:${String(M).padStart(2,'0')} 是 ${ans}。`]),say:[qz(L(`What is ${H} ${M?M:'hundred'} on a 12 hour clock?`),L(`${H}点${M?M+'分':'整'}，用 12 小时制怎么表示？`,'zh-CN'))]})}
const COINS=[{v:5,n:'nickel',r:21,c:'#c9ced6'},{v:10,n:'dime',r:18,c:'#d5d9e0'},{v:25,n:'quarter',r:24,c:'#c3c9d2'},{v:100,n:'loonie',r:26,c:'#e2b33c'},{v:200,n:'toonie',r:28,c:'#e2b33c'}];
const money=c=>c<100?`${c}¢`:`$${(c/100).toFixed(2)}`;
function coinsSVG(list){let x=6,s='';const H=64;list.forEach(cn=>{const r=cn.r;s+=`<g><circle cx="${x+r}" cy="${H/2}" r="${r}" fill="${cn.v===200?'#c3c9d2':cn.c}" stroke="#7a8394" stroke-width="1.5"/>${cn.v===200?`<circle cx="${x+r}" cy="${H/2}" r="${r*.62}" fill="#e2b33c"/>`:''}<text x="${x+r}" y="${H/2+5}" text-anchor="middle" font-size="${r>23?13:11}" font-weight="800" font-family="Fredoka,sans-serif" fill="#3a3f4a">${cn.v<100?cn.v+'¢':'$'+cn.v/100}</text></g>`;x+=r*2+6});
  return`<svg class="coins" viewBox="0 0 ${x} ${H}" width="${Math.min(x*1.25,420)}" role="img" aria-label="coins">${s}</svg>`}
function lifeMoney(g){
  if(g<=3){const avail=COINS.filter(c=>g<=1?c.v<=10:g===2?c.v<=25:true),n=g<=1?R(2,5):g===2?R(3,6):R(3,6);let list=[];for(let i=0;i<n;i++)list.push(P(avail));list.sort((a,b)=>b.v-a.v);
    const tot=list.reduce((s,c)=>s+c.v,0),f=g<=2?(c=>c+'¢'):money,ans=f(tot),wrong=[...new Set([tot+5,tot-5,tot+10,tot+25,tot-10].filter(x=>x>0&&x!==tot))].slice(0,6);
    return choiceQ({prompt:'How much money is this?',vis:coinsSVG(list),correct:{t:ans},wrong:pickN(wrong,3).map(x=>({t:f(x)})),
      steps:[qz('Start with the biggest coins and count up.','从最大的硬币开始，一个一个加起来。'),`${list.map(c=>money(c.v)).join(' + ')} = ${money(tot)}.`],say:[L('How much money is this?')],sayAns:[L(money(tot))]})}
  if(g===4){const price=5*R(21,96),paid=price<=500?500:1000,ch=paid-price;const wrong=[ch+10,ch-10,ch+100,ch-5].filter(x=>x>0);
    return choiceQ({prompt:qz(`A snack costs ${money(price)}. You pay with a $${paid/100} bill. How much change do you get?`,`一份零食 ${money(price)}，你付了一张 $${paid/100} 的钞票，应该找回多少钱？`),correct:{t:money(ch)},wrong:pickN(wrong,3).map(x=>({t:money(x)})),
      steps:[qz(`Count up from ${money(price)} to $${paid/100}.`,`从 ${money(price)} 往上数到 $${paid/100}。`),`$${(paid/100).toFixed(2)} − ${money(price)} = ${money(ch)}.`],long:true})}
  if(g===5){const each=5*R(9,39),n=R(3,6),tot=each*n;const wrong=[...new Set([tot+each,tot-each,tot+50,tot-25])].filter(x=>x>0&&x!==tot);
    return choiceQ({prompt:qz(`One pencil costs ${money(each)}. How much do ${n} pencils cost?`,`一支铅笔 ${money(each)}，${n} 支铅笔多少钱？`),correct:{t:money(tot)},wrong:pickN(wrong,3).map(x=>({t:money(x)})),steps:[`${n} × ${money(each)} = ${money(tot)}.`],long:true})}
  const n=R(3,6),each=5*R(8,40),tot=each*n;const wrong=[each+5,each-5,each+10,Math.round(tot/(n+1))].filter(x=>x>0&&x!==each);
  return choiceQ({prompt:qz(`${n} apples cost ${money(tot)}. How much does 1 apple cost?`,`${n} 个苹果一共 ${money(tot)}，1 个苹果多少钱？`),correct:{t:money(each)},wrong:pickN([...new Set(wrong)],3).map(x=>({t:money(x)})),steps:[qz(`Divide the total by ${n}: ${money(tot)} ÷ ${n} = ${money(each)}.`,`总价除以 ${n}：${money(tot)} ÷ ${n} = ${money(each)}。`)],long:true})}
function lifeUnits(g){const U=g<=3?[['m','cm',100],['kg','g',1000]]:g===4?[['L','mL',1000],['km','m',1000],['h','min',60],['m','cm',100]]:g===5?[['cm','mm',10],['m','mm',1000],['kg','g',1000],['min','s',60]]:[['km','m',1000],['L','mL',1000],['kg','g',1000],['m','cm',100]];
  const[u1,u2,f]=P(U),dec=g>=5&&Math.random()<.5,x=dec?R(11,49)/10:R(2,9),ans=+(x*f).toFixed(3),big=Math.random()<.5;
  if(big){const wrong=[ans/10,ans*10,x+f].filter(v=>v!==ans);return choiceQ({prompt:'Fill in the missing number.',big:`${x} ${u1} = ? ${u2}`,correct:{t:`${ans} ${u2}`},wrong:wrong.map(v=>({t:`${+v.toFixed(3)} ${u2}`})),steps:[`1 ${u1} = ${f} ${u2}${qz('.','。')}`,qz(`${x} × ${f} = ${ans}, so ${x} ${u1} = ${ans} ${u2}.`,`${x} × ${f} = ${ans}，所以 ${x} ${u1} = ${ans} ${u2}。`)]})}
  const wrong=[x*10,x/10,ans-f>0?(ans-f)/f+1:x+1].map(v=>+v.toFixed(3)).filter(v=>v!==x);
  return choiceQ({prompt:'Fill in the missing number.',big:`${ans} ${u2} = ? ${u1}`,correct:{t:`${x} ${u1}`},wrong:[...new Set(wrong)].slice(0,3).map(v=>({t:`${v} ${u1}`})),steps:[`1 ${u1} = ${f} ${u2}${qz('.','。')}`,qz(`${ans} ÷ ${f} = ${x}, so ${ans} ${u2} = ${x} ${u1}.`,`${ans} ÷ ${f} = ${x}，所以 ${ans} ${u2} = ${x} ${u1}。`)]})}
function genLife(g){g=Math.min(6,Math.max(1,g));const f=g<=2?P([lifeClock,lifeClock,lifeMoney]):P([lifeClock,lifeMoney,lifeUnits]);return f(g)}
/* ---- anime trivia bonus (text clues only) ---- */
const ANIME=[
['One Piece (航海王): who is the captain with the straw hat and a stretchy rubber body?','Luffy','Zoro','Sanji','Usopp'],
['One Piece: which crew member fights with three swords?','Zoro','Sanji','Luffy','Brook'],
['One Piece: who is the Straw Hats\' cook who fights with kicks?','Sanji','Zoro','Franky','Usopp'],
['One Piece: who is the navigator who loves money and tangerines?','Nami','Robin','Vivi','Yamato'],
['One Piece: which reindeer is the ship\'s doctor?','Chopper','Brook','Franky','Jinbe'],
['One Piece: who is the long-nosed sniper who tells tall tales?','Usopp','Chopper','Sanji','Franky'],
['One Piece: which skeleton musician loves to play the violin?','Brook','Franky','Usopp','Jinbe'],
['One Piece: who gave Luffy his famous straw hat?','Shanks','Garp','Ace','Whitebeard'],
['One Piece: what does Luffy want to become?','King of the Pirates','A Navy admiral','The best cook','A doctor'],
['Mashle (物理魔法使马修): what is the name of the boy who has no magic but super strong muscles?','Mash','Finn','Lance','Dot'],
['Mashle: what is Mash\'s favourite food?','Cream puffs','Ramen','Pizza','Sushi'],
['Mashle: what is the name of the magic school Mash attends?','Easton Magic Academy','Hogwarts','Eden Academy','U.A. High School'],
['Mashle: which shy friend of Mash is good at swapping magic?','Finn','Lance','Dot','Abyss'],
['Mashle: which classmate cares a lot about his little sister Anna?','Lance','Dot','Finn','Mash'],
['Mashle: which girl has a big crush on Mash?','Lemon','Anya','Nezuko','Nami'],
['Spy x Family (间谍过家家): what is the name of the little girl who can read minds?','Anya','Becky','Yor','Nami'],
['Spy x Family: what is Loid Forger\'s secret spy codename?','Twilight','Thorn Princess','Night Owl','Shadow'],
['Spy x Family: Yor is secretly an assassin known as the...?','Thorn Princess','Twilight','Silver Fox','Moon Queen'],
['Spy x Family: what is the name of the big white dog who can see the future?','Bond','Chopper','Jiji','Totoro'],
['Spy x Family: which school does Anya go to?','Eden Academy','Easton Magic Academy','Ouran Academy','Shuchiin Academy'],
['Spy x Family: which snack does Anya love most?','Peanuts','Cream puffs','Ice cream','Cookies'],
['Spy x Family: which boy in Anya\'s class is the son of Donovan Desmond?','Damian','Ewen','Emile','Loid'],
['Demon Slayer (鬼灭之刃): which boy carries his little sister on his back in a wooden box?','Tanjiro','Zenitsu','Inosuke','Giyu'],
['Demon Slayer: what is the name of Tanjiro\'s little sister?','Nezuko','Kanao','Shinobu','Mitsuri'],
['Demon Slayer: which friend wears a boar head mask?','Inosuke','Zenitsu','Tanjiro','Rengoku'],
['Demon Slayer: which yellow-haired friend uses Thunder Breathing?','Zenitsu','Inosuke','Tanjiro','Giyu'],
['Demon Slayer: who is the Flame Hashira?','Rengoku','Giyu','Tengen','Muichiro'],
['Demon Slayer: which Hashira uses Water Breathing and first met Tanjiro?','Giyu','Rengoku','Shinobu','Sanemi'],
['Demon Slayer: what does Nezuko have in her mouth to stop her from biting?','A bamboo muzzle','A candy','A flower','A scarf'],
['Pokémon: what is the name of Ash\'s yellow electric partner?','Pikachu','Jigglypuff','Eevee','Charmander'],
['Pokémon: which orange lizard has a flame on its tail?','Charmander','Squirtle','Bulbasaur','Pikachu'],
['Pokémon: which talking cat is part of Team Rocket?','Meowth','Persian','Jiji','Luna'],
['Doraemon (哆啦A梦): which boy is Doraemon\'s best friend?','Nobita','Gian','Suneo','Conan'],
['My Neighbor Totoro: what is the big fluffy forest spirit called?','Totoro','Jiji','Ponyo','Doraemon'],
['Kiki\'s Delivery Service: what is the name of Kiki\'s black cat?','Jiji','Luna','Meowth','Bond'],
['Detective Conan (名侦探柯南): what is the boy detective\'s name?','Conan','Kogoro','Ran','Ash'],
['Crayon Shin-chan (蜡笔小新): how old is Shin-chan?','5','8','3','10','He is a cheeky 5-year-old.'],['Crayon Shin-chan: what is the name of Shin-chan\'s white dog?','Shiro','Snoopy','Bond','Jiji','Shiro means "white" in Japanese.'],['Crayon Shin-chan: what is the name of his baby sister?','Himawari','Mei','Anya','Nezuko','Himawari means "sunflower".'],['Crayon Shin-chan: which superhero does Shin-chan love?','Action Kamen','All Might','Anpanman','Astro Boy','He copies Action Kamen\'s laugh.'],
['Dragon Ball (龙珠): what is Goku\'s famous energy wave attack?','Kamehameha','Rasengan','Gum-Gum Pistol','Spirit Gun','He learned it from Master Roshi.'],['Dragon Ball: what is the name of Goku\'s flying yellow cloud?','Flying Nimbus','Catbus','Thousand Sunny','Bamboo-copter','Only pure-hearted people can ride it.'],['Dragon Ball: how many Dragon Balls must be gathered to summon the dragon?','7','3','5','9','Shenron grants a wish.'],['Dragon Ball: what is the name of the wish-granting dragon?','Shenron','Kurama','Haku','Calcifer','He appears when all the balls are gathered.'],['Dragon Ball: Goku and Vegeta are from which warrior race?','Saiyans','Namekians','Hashira','Yo-kai','Saiyans can turn Super Saiyan.'],['Dragon Ball: what is the name of Goku\'s bald best friend?','Krillin','Gohan','Piccolo','Yamcha','They trained together with Master Roshi.'],['Dragon Ball: what happens to a Saiyan\'s hair when they go Super Saiyan?','It turns gold and spiky','It turns blue and short','It falls out','It turns into flames','The first transformation is golden.'],
['Jujutsu Kaisen (咒术回战): who is the main character who swallowed a cursed finger?','Yuji Itadori','Megumi Fushiguro','Satoru Gojo','Izuku Midoriya','Now Sukuna lives inside him.'],['Jujutsu Kaisen: which teacher wears a blindfold and is the strongest sorcerer?','Satoru Gojo','Kakashi','All Might','Giyu','His technique is called Infinity.'],['Jujutsu Kaisen: Megumi Fushiguro summons what kind of creatures?','shadow dogs and beasts','fire dragons','paper birds','robots','His technique is the Ten Shadows.'],['Jujutsu Kaisen: what does Nobara Kugisaki fight with?','a hammer and nails','two swords','a bow','a fan','Her technique is Straw Doll.'],
['My Hero Academia (我的英雄学院): what is Izuku Midoriya\'s hero name?','Deku','Shoto','Ground Zero','Uravity','"Deku" started as a mean nickname.'],['My Hero Academia: which hero is called "the Symbol of Peace"?','All Might','Endeavor','Eraser Head','Hawks','He passes his power to Deku.'],['My Hero Academia: Deku\'s power is called...','One For All','All For One','Half-Cold Half-Hot','Explosion','It is passed from one hero to the next.'],['My Hero Academia: which classmate uses explosions?','Bakugo','Todoroki','Iida','Kirishima','His sweat works like nitroglycerin.'],['My Hero Academia: which student can use both ice and fire?','Todoroki','Bakugo','Uraraka','Tokoyami','His quirk is Half-Cold Half-Hot.'],['My Hero Academia: what school do they attend?','U.A. High School','Eden Academy','Tokyo Jujutsu High','Karasuno High','It trains young heroes.'],['My Hero Academia: Ochaco Uraraka can make things...','float with zero gravity','turn invisible','catch fire','grow huge','She touches things with her fingertips.'],
['Naruto: what is Naruto\'s favourite food?','ramen','sushi','dumplings','curry','He loves Ichiraku Ramen.'],['Naruto: what is the name of the nine-tailed fox inside Naruto?','Kurama','Shenron','Jibanyan','Meowth','Later they become friends.'],['Naruto: what is Naruto\'s home village called?','the Hidden Leaf Village','the Hidden Sand Village','Easton','Wano','It is also called Konoha.'],['Naruto: which jutsu lets Naruto make many copies of himself?','Shadow Clone Jutsu','Rasengan','Chidori','Sharingan','He can make hundreds of clones.'],['Naruto: who is the masked teacher of Team 7?','Kakashi','Jiraiya','Iruka','Gojo','He has a Sharingan eye.'],
['Sailor Moon: what is the name of Usagi\'s talking black cat?','Luna','Jiji','Artemis','Meowth','Luna has a crescent moon on her forehead.'],['Sailor Moon: who often appears in a top hat and cape to help?','Tuxedo Mask','Kaito Kid','Kakashi','Loid','His real name is Mamoru.'],
['Haikyu!! (排球少年): which sport is it about?','volleyball','basketball','soccer','baseball','Hinata dreams of becoming a great spiker.'],['Haikyu!!: which short player can jump super high?','Hinata','Kageyama','Sakuragi','Deku','He and setter Kageyama form a famous quick attack.'],['Slam Dunk (灌篮高手): which sport is it about?','basketball','volleyball','tennis','hockey','Sakuragi joins the Shohoku basketball team.'],['Slam Dunk: what colour is Hanamichi Sakuragi\'s hair?','red','blue','green','white','He calls himself a genius.'],
['Frieren (葬送的芙莉莲): what kind of being is Frieren?','an elf mage','a robot','a dragon','a ghost','Elves live for over a thousand years.'],['Frieren: Frieren travelled with which hero in the past?','Himmel','Goku','Luffy','Naruto','After his death she sets off on a new journey.'],
['Doraemon: what is Doraemon\'s favourite snack?','dorayaki','ramen','ice cream','peanuts','Dorayaki are pancakes filled with sweet bean paste.'],['Doraemon: what is Doraemon very scared of?','mice','dogs','water','thunder','A robot mouse chewed off his ears.'],['Doraemon: which gadget lets you go anywhere by opening it?','Anywhere Door','Bamboo-copter','Time Machine','Memory Bread','In Chinese it is 任意门.'],['Doraemon: which gadget sits on your head and lets you fly?','Bamboo-copter','Anywhere Door','Small Light','Translation Jelly','In Chinese it is 竹蜻蜓.'],['Doraemon: what is the name of Doraemon\'s little sister?','Dorami','Shizuka','Himawari','Mei','She is yellow and loves melon bread.'],['Doraemon: which big kid often bullies Nobita and loves to sing badly?','Gian','Suneo','Dekisugi','Shin-chan','His real name is Takeshi.'],
['Pokémon: Pikachu evolves from which baby Pokémon?','Pichu','Raichu','Eevee','Togepi','Pichu is the baby form.'],['Pokémon: Eevee evolves into which Water-type Pokémon?','Vaporeon','Jolteon','Flareon','Squirtle','Eevee has many different evolutions.'],['Pokémon: which Pokémon was created in a lab from Mew?','Mewtwo','Mew','Ditto','Porygon','Mewtwo is a powerful Psychic type.'],['Pokémon: which huge Pokémon sleeps so much it blocks roads?','Snorlax','Onix','Jigglypuff','Psyduck','You need a Poké Flute to wake it.'],['Pokémon: Charmander evolves into Charmeleon and then...','Charizard','Dragonite','Blastoise','Venusaur','Charizard can fly.'],['Pokémon: which professor gives Ash his first Pokémon?','Professor Oak','Professor Elm','Dr. Tenma','Professor Birch','He lives in Pallet Town.'],
['Studio Ghibli: who directed "Spirited Away" and "My Neighbor Totoro"?','Hayao Miyazaki','Osamu Tezuka','Akira Toriyama','Eiichiro Oda','He co-founded Studio Ghibli.'],['"Spirited Away" won which famous award in 2003?','the Oscar for Best Animated Feature','an Olympic gold medal','the Nobel Prize','a Grammy','It was the first anime to win it.'],['"Spirited Away": what is the name of the quiet masked spirit who follows Chihiro?','No-Face','Totoro','Calcifer','Kurama','He gives out gold but cannot speak much.'],['"Spirited Away": Haku is secretly a...','river spirit dragon','fox','cat','robot','He can turn into a white dragon.'],['"My Neighbor Totoro": which creature is a bus shaped like a cat?','Catbus','Jibanyan','Meowth','Luna','It runs through the trees at night.'],['"Ponyo": which food does Ponyo love?','ham','sushi','ramen','cake','She grabs Sosuke\'s ham sandwich.'],['"Howl\'s Moving Castle": what happens to Sophie under a curse?','she becomes an old woman','she turns into a cat','she can fly','she becomes invisible','The curse weakens when she is brave.'],
['Detective Conan: what is Conan\'s real name?','Shinichi Kudo','Kaito Kuroba','Ran Mouri','Kogoro Mouri','A poison shrank him into a child.'],['Detective Conan: what is the name of the gentleman phantom thief?','Kaito Kid','Tuxedo Mask','Lupin','Loid','He wears a white suit and monocle.'],['Detective Conan: which gadget lets Conan speak with someone else\'s voice?','a bow-tie voice changer','glasses','a skateboard','a watch','His watch shoots sleeping darts.'],
['Anpanman (面包超人): what is Anpanman\'s head made of?','bread','rice','ice cream','candy','He gives pieces of his head to hungry people.'],['Anpanman: who is the germ villain who fights Anpanman?','Baikinman','Gian','Meowth','Muzan','He always says "Bye-bye-kiin!" when he loses.'],['Astro Boy (铁臂阿童木): Astro Boy is a...','robot boy','dog','alien','wizard','He was created by Dr. Tenma.'],['Astro Boy was created by which famous manga artist?','Osamu Tezuka','Hayao Miyazaki','Akira Toriyama','Eiichiro Oda','He is called the "God of Manga".'],['Chibi Maruko-chan (樱桃小丸子): what grade is Maruko in?','3rd grade','1st grade','6th grade','kindergarten','She lives with her family in Shizuoka.'],['Yo-kai Watch: what is the name of the red cat yo-kai?','Jibanyan','Meowth','Luna','Jiji','He was hit by a truck and became a yo-kai.'],['Beyblade: what do players shout when they launch their tops?','"Let it rip!"','"Gotta catch \'em all!"','"Kamehameha!"','"Plus Ultra!"','Beyblades are battling spinning tops.'],['Digimon: what is the name of the orange dinosaur Digimon partner of Tai?','Agumon','Gabumon','Charmander','Patamon','Agumon can digivolve into Greymon.'],
['One Piece: what is the name of the devil fruit that made Luffy rubbery?','Gum-Gum Fruit','Flame-Flame Fruit','Chop-Chop Fruit','Ice-Ice Fruit','In Japanese it is Gomu Gomu no Mi.'],['One Piece: what is the name of the Straw Hats\' second ship?','Thousand Sunny','Going Merry','Black Pearl','Moby Dick','Franky built it.'],['One Piece: which crew member is an archaeologist who can sprout extra arms?','Robin','Nami','Vivi','Boa Hancock','She can read ancient Poneglyphs.'],['One Piece: Luffy\'s brother Ace has which power?','fire','ice','lightning','smoke','He ate the Flame-Flame Fruit.'],
['Demon Slayer: Zenitsu becomes super strong when he is...','asleep','angry','hungry','singing','He fights best while sleeping.'],['Demon Slayer: who is the Insect Hashira who uses poison?','Shinobu','Mitsuri','Kanao','Nezuko','She is too small to cut off demon heads, so she uses poison.'],['Demon Slayer: who is the king of all demons?','Muzan','Akaza','Sukuna','Kurama','He turned Nezuko into a demon.'],
['Spy x Family: Loid\'s cover job is a...','psychiatrist','teacher','chef','police officer','He works at a hospital as a cover.'],['Spy x Family: Yor\'s day job is at...','city hall','a bakery','a school','a bank','At night she is an assassin.'],['Spy x Family: what do Eden Academy students earn for doing great things?','Stella stars','gold coins','medals','Tonitrus bolts','Eight Stella make an Imperial Scholar.'],['Spy x Family: Loid\'s mission name for building a fake family is...','Operation Strix','Operation Owl','Operation Star','Operation Twilight','Strix is the Latin word for owl.']];
function genAnime(){const it=zhItem(ANIME_ZH,P(ANIME));return choiceQ({prompt:it[0],correct:{t:it[1]},wrong:[it[2],it[3],it[4]].map(t=>({t})),steps:[qz(`The answer is ${it[1]}.`,`答案是${it[1]}。`),...(it[5]?[it[5]]:[])],say:[L(it[0])],sayAns:[L(it[1])],long:true})}
if(typeof module!=='undefined')module.exports={genTheory,genEar,genSight,genLife,genAnime,staffSVG,ivName,fromDia,pname,majorScale,MAJ,MIN,tKey,tInterval,tTriad,tNote,tValue,tScale,lifeClock,lifeMoney,lifeUnits};
/* ---------- RCM-aligned music (docs/music-rcm.md) ----------
   App levels for theory, ear and sight: 1 = Preparatory, 2-9 = RCM Levels 1-8, 10 = adult.
   Topics follow the RCM Theory Syllabus (2016) level by level; questions are our own, not RCM material. */
const rcmOf=lv=>Math.max(0,Math.min(9,lv-1));
function rcmKeys(r){if(r<=0)return{maj:[0],min:[0]};if(r===1)return{maj:[0,1,-1],min:[0]};if(r===2)return{maj:[0,1,-1],min:[0,1,-1]};
  if(r===3)return{maj:[-2,-1,0,1,2],min:[-2,-1,0,1,2]};const n=r===4?3:r===5?4:r===6?5:7,a=[];for(let k=-n;k<=n;k++)a.push(k);return{maj:a,min:a}}
const ZQ={perfect:'纯',major:'大',minor:'小',augmented:'增',diminished:'减'},ZN=['','一','二','三','四','五','六','七','八','九','十','十一','十二','十三'];
/* "major 3rd" -> "大三度", "perfect octave" -> "纯八度", "C major" -> "C 大调", "A minor" -> "A 小调" (Chinese UI only) */
function mzh(t){if(QLANG!=='zh'||typeof t!=='string')return t;
  let m=t.match(/^(perfect|major|minor|augmented|diminished) (\d+)(st|nd|rd|th)$/);if(m)return ZQ[m[1]]+ZN[+m[2]]+'度';
  if(/^(perfect|augmented|diminished) octave$/.test(t))return ZQ[t.split(' ')[0]]+'八度';if(/^(perfect|augmented|diminished) unison$/.test(t))return ZQ[t.split(' ')[0]]+'一度';
  m=t.match(/^(.+) (major|minor)$/);if(m&&/^[A-G]/.test(m[1]))return`${m[1]} ${m[2]==='major'?'大调':'小调'}`;
  m=t.match(/^(.+) (major|minor|diminished|augmented) triad$/);if(m)return`${m[1]} ${ZQ[m[2]]}三和弦`;
  return t}
const mzhQ=q=>{if(QLANG!=='zh')return q;q.choices.forEach(c=>{c.t=mzh(c.t)});q.ansText=mzh(q.ansText);return q};
const sayZ=(en,zh)=>[{text:qz(en,zh),lang:QLANG==='zh'?'zh-CN':'en'}];
/* a choice question in both languages; correct/wrong are [en, zh] pairs or plain strings */
function rq(prompt,correct,wrong,steps,extra){const T=x=>Array.isArray(x)?qz(x[0],x[1]):x;
  const o=choiceQ(Object.assign({prompt:T(prompt),correct:{t:T(correct)},wrong:wrong.map(w=>({t:T(w)})),steps:(steps||[]).map(T),say:sayZ(...(Array.isArray(prompt)?prompt:[prompt,prompt]))},extra||{}));
  if(QLANG==='zh'){o.sayAns=[{text:o.ansText,lang:'zh-CN'}]}return o}
/* ---- notes on the staff (ledger lines and accidentals by level) ---- */
function rNote(r){const clef=P(['treble','bass']),C=CLEF[clef],led=r<=0?1:r===1?2:3,lo=C.ref-2*led,hi=C.ref+8+2*led;
  const d=R(lo,hi),a=r>=1&&Math.random()<.3?P([1,-1]):0,p=fromDia(d,a);
  const wrongL=pickN([0,1,2,3,4,5,6],3,s=>s===p.s).map(s=>LET[s]+accS(a));
  return rq(['What is the name of this note?','这个音叫什么名字？'],pname(p),wrongL,[[`${clef==='treble'?'Treble':'Bass'} clef lines from the bottom: ${C.lines}. Spaces: ${C.spaces}.`,`${clef==='treble'?'高音':'低音'}谱号从下往上的线：${C.lines}；间：${C.spaces}。`],[`The note is ${pname(p)}.`,`这个音是 ${pname(p)}。`]],{vis:staffSVG({clef,notes:[{...p,showAcc:!!a}],width:150})})}
/* ---- note and rest values ---- */
const RVAL=[{k:'w',en:'whole',zh:'全',b:'4',r:0},{k:'h',en:'half',zh:'二分',b:'2',r:0},{k:'q',en:'quarter',zh:'四分',b:'1',r:0},{k:'e',en:'eighth',zh:'八分',b:'½',r:0},
  {k:'dh',en:'dotted half',zh:'附点二分',b:'3',r:1},{k:'dq',en:'dotted quarter',zh:'附点四分',b:'1½',r:2},{k:'s',en:'sixteenth',zh:'十六分',b:'¼',r:3},{k:'de',en:'dotted eighth',zh:'附点八分',b:'¾',r:3},
  {k:'br',en:'breve (double whole)',zh:'二全',b:'8',r:5},{k:'t',en:'thirty-second',zh:'三十二分',b:'⅛',r:6},{k:'ddh',en:'double-dotted half',zh:'复附点二分',b:'3½',r:7}];
const DUR={w:[4],h:[2],q:[1],e:[.5],s:[.25],dh:[2,1],dq:[1,1],de:[.5,1]};
function restSVG(k){const L=[0,1,2,3,4].map(i=>`<line x1="10" x2="90" y1="${20+i*10}" y2="${20+i*10}" stroke="currentColor" stroke-width="1.1"/>`).join('');
  const g={w:'<rect x="40" y="30" width="20" height="6" fill="currentColor"/>',h:'<rect x="40" y="34" width="20" height="6" fill="currentColor"/>',
    q:'<path d="M46 22l9 10-7 7 9 10q-8-3-10 4l-5-7q4-4 8-3l-9-9 6-6z" fill="currentColor"/>',
    e:'<circle cx="45" cy="34" r="4" fill="currentColor"/><path d="M45 37q8 2 12-5L48 58" stroke="currentColor" stroke-width="2.6" fill="none"/>',
    s:'<circle cx="47" cy="30" r="4" fill="currentColor"/><circle cx="43" cy="40" r="4" fill="currentColor"/><path d="M47 33q8 2 12-5L46 64M43 43q8 2 12-4" stroke="currentColor" stroke-width="2.6" fill="none"/>'}[k];
  return`<svg class="staff" viewBox="0 0 100 80" width="130" height="104" role="img" aria-label="rest">${L}${g}</svg>`}
function rValue(r){const pool=RVAL.filter(v=>v.r<=r),drawable=pool.filter(v=>DUR[v.k]);
  if(r>=5&&Math.random()<.3){const it=P(pool.filter(v=>v.r>=3)||pool);return rq([`In 4/4, how many beats does a ${it.en} note get?`,`在 4/4 拍里，${it.zh}音符是几拍？`],it.b,pickN(RVAL.map(v=>v.b),3,b=>b===it.b),[[`A quarter note gets 1 beat, so a ${it.en} note gets ${it.b}.`,`四分音符是 1 拍，所以${it.zh}音符是 ${it.b} 拍。`]])}
  const it=P(drawable),rest=['w','h','q','e','s'].includes(it.k)&&Math.random()<.4;
  if(rest){const nm=['w','h','q','e','s'].filter(k=>pool.some(v=>v.k===k)),names=nm.map(k=>RVAL.find(v=>v.k===k));
    return rq(['What is this rest called?','这是什么休止符？'],[`${it.en} rest`,`${it.zh}休止符`],pickN(names,3,v=>v.k===it.k).map(v=>[`${v.en} rest`,`${v.zh}休止符`]),
      [[`It is a ${it.en} rest: silence for ${it.b} beat${it.b==='1'?'':'s'} in 4/4.`,`这是${it.zh}休止符：在 4/4 拍里休止 ${it.b} 拍。`],...(it.k==='w'||it.k==='h'?[['Whole rest hangs below a line; half rest sits on top of a line.','全休止符挂在线下面，二分休止符坐在线上面。']]:[])],{vis:restSVG(it.k)})}
  const d=DUR[it.k];
  return rq(['In 4/4 time, how many beats does this note get?','在 4/4 拍里，这个音符是几拍？'],it.b,pickN([...new Set(pool.map(v=>v.b))],3,b=>b===it.b),
    [[`This is a ${it.en} note: ${it.b} beat${it.b==='1'?'':'s'}.`,`这是${it.zh}音符：${it.b} 拍。`],...(d[1]?[['A dot adds half of the note\'s value.','附点增加原来时值的一半。']]:[])],{vis:staffSVG({notes:[{s:6,o:4,a:0,dur:d[0],dot:!!d[1]}],width:130})})}
/* ---- time signatures and meter ---- */
function rMeter(r){const ch=[];
  ch.push(()=>{const ts=P(r>=4?['2/4','3/4','4/4','2/2','3/8']:['2/4','3/4','4/4']),n=+ts.split('/')[0],u=ts.split('/')[1],unit={4:['quarter note','四分音符'],2:['half note','二分音符'],8:['eighth note','八分音符']}[u];
    return Math.random()<.5?rq([`How many beats are in each measure of ${ts} time?`,`${ts} 拍每小节有几拍？`],String(n),pickN(['2','3','4','6'],3,x=>x===String(n)),[[`The top number ${n} tells how many beats in a measure.`,`上面的数字 ${n} 表示每小节几拍。`]],{big:ts})
      :rq([`In ${ts} time, which note gets one beat?`,`在 ${ts} 拍里，哪种音符是一拍？`],unit,[['whole note','全音符'],['half note','二分音符'],['quarter note','四分音符'],['eighth note','八分音符']].filter(x=>x[0]!==unit[0]).slice(0,3),[[`The bottom number ${u} means the ${unit[0]} gets one beat.`,`下面的数字 ${u} 表示${unit[1]}为一拍。`]],{big:ts})});
  if(r>=1)ch.push(()=>rq(['Common time (C) is the same as which time signature?','"C"（普通拍子）等于哪个拍号？'],'4/4',['2/4','3/4','2/2'],[['C stands for common time: 4/4.','C 代表普通拍子，也就是 4/4。']],{big:'𝄴'}));
  if(r>=2)ch.push(()=>{const ts=P(['3/4','4/4']),ans=ts==='3/4'?['strong – weak – weak','强 – 弱 – 弱']:['strong – weak – medium – weak','强 – 弱 – 次强 – 弱'];
    return rq([`What is the beat pattern of ${ts}?`,`${ts} 拍的强弱规律是？`],ans,[['strong – weak – weak','强 – 弱 – 弱'],['strong – weak – medium – weak','强 – 弱 – 次强 – 弱'],['strong – strong – weak','强 – 强 – 弱'],['weak – strong – weak – strong','弱 – 强 – 弱 – 强']].filter(x=>x[0]!==ans[0]).slice(0,3),[[`${ts}: ${ans[0]}.`,`${ts}：${ans[1]}。`]],{big:ts})});
  if(r>=3)ch.push(()=>rq(['A note or notes before the first full measure is called…','第一个完整小节之前的音叫做…'],['an anacrusis (upbeat)','弱起（不完全小节）'],[['a fermata','延长记号'],['a tie','连音线'],['a cadence','终止式']],[['An anacrusis is a pick-up before the first strong beat.','弱起是在第一个强拍之前的音。']]));
  if(r>=4)ch.push(()=>rq(['How many eighth notes are in a triplet that fills one quarter-note beat?','填满一个四分音符拍的三连音里有几个八分音符？'],'3',['2','4','6'],[['A triplet fits 3 notes into the time of 2.','三连音是用 2 个音的时间奏 3 个音。']]));
  if(r>=5)ch.push(()=>rq(['Cut time (₵, alla breve) is the same as…','"₵"（二二拍）等于…'],'2/2',['4/4','2/4','3/2'],[['Cut time is 2/2: two half-note beats.','₵ 就是 2/2：每小节两个二分音符拍。']],{big:'𝄵'}));
  if(r>=6)ch.push(()=>{const ts=P(['6/8','9/8','12/8']),n=+ts[0]/3;return rq([`${ts} is compound time. How many dotted-quarter beats are in each measure?`,`${ts} 是复拍子。每小节有几个附点四分音符拍？`],String(n),pickN(['2','3','4','6','9','12'],3,x=>x===String(n)),[[`Compound time groups eighth notes in threes: ${ts[0]} ÷ 3 = ${n} beats.`,`复拍子把八分音符三个一组：${ts[0]} ÷ 3 = ${n} 拍。`]],{big:ts})});
  if(r>=6)ch.push(()=>{const ts=P(['2/4','3/4','6/8','9/8','4/4','12/8']),comp=['6/8','9/8','12/8'].includes(ts),n=comp?+ts[0]/3:+ts[0],kind=['','','duple','triple','quadruple'][n];
    const ans=[`${comp?'compound':'simple'} ${kind}`,`${comp?'复':'单'}${{duple:'二',triple:'三',quadruple:'四'}[kind]}拍子`];
    const all=['simple duple','simple triple','simple quadruple','compound duple','compound triple','compound quadruple'].map(x=>[x,`${x.startsWith('c')?'复':'单'}${{duple:'二',triple:'三',quadruple:'四'}[x.split(' ')[1]]}拍子`]);
    return rq([`What kind of time is ${ts}?`,`${ts} 是什么拍子？`],ans,pickN(all,3,x=>x[0]===ans[0]),[[`${ts}: ${n} beats, ${comp?'each split in three (compound)':'each split in two (simple)'}.`,`${ts}：${n} 拍，${comp?'每拍分成三份（复拍子）':'每拍分成两份（单拍子）'}。`]],{big:ts})});
  if(r>=8)ch.push(()=>{const ts=P(['5/8','7/8','5/4']);return rq([`${ts} has beats of different lengths. It is called a…`,`${ts} 的拍子长短不一样，叫做…`],['hybrid meter','混合拍子'],[['compound meter','复拍子'],['simple meter','单拍子'],['common time','普通拍子']],[[`${ts} groups beats like 2+3 or 3+2: a hybrid meter.`,`${ts} 的拍子像 2+3 或 3+2 那样组合：混合拍子。`]],{big:ts})});
  return P(ch)()}
/* ---- keys ---- */
const kz=(t,minor)=>[`${t} ${minor?'minor':'major'}`,`${t} ${minor?'小调':'大调'}`];
function rKey(r){const K=rcmKeys(r),minor=r>=1&&Math.random()<.4,ks=minor?K.min:K.maj,k=P(ks),T=minor?MIN:MAJ,clef=P(['treble','bass']),wide=rcmKeys(Math.max(r,4))[minor?'min':'maj'],wk=ks.length>=4?ks:wide;
  if(r>=4&&Math.random()<.35){const n=Math.abs(k),ans=n?`${n} ${k>0?'sharp':'flat'}${n>1?'s':''}`:'none',z=n?`${n} 个${k>0?'升号':'降号'}`:'没有';
    const opts=[...new Set([0,1,2,3,4,5,6,7].map(x=>x===0?'none':`${x} ${k>0||!k?'sharp':'flat'}${x>1?'s':''}`))].filter(x=>x!==ans);
    return rq([`How many ${k>=0?'sharps':'flats'} are in the key of ${kz(T[k],minor)[0]}?`,`${kz(T[k],minor)[1]}有几个${k>=0?'升号':'降号'}？`],[ans,z],pickN(opts,3).map(x=>[x,x==='none'?'没有':`${x.split(' ')[0]} 个${x.includes('sharp')?'升号':'降号'}`]),[[`${kz(T[k],minor)[0]}: ${ans}.`,`${kz(T[k],minor)[1]}：${z}。`]])}
  const n=Math.abs(k),list=(k>0?SHARP_ORDER:FLAT_ORDER).slice(0,n).map(s=>LET[s]+(k>0?'♯':'♭')).join(' ');
  return rq([`Which ${minor?'minor':'major'} key has this key signature?`,`这个调号是哪个${minor?'小调':'大调'}？`],kz(T[k],minor),pickN(wk,3,x=>x===k).map(x=>kz(T[x],minor)),
    [[k===0?'No sharps or flats: C major / A minor.':`${n} ${k>0?'sharp':'flat'}${n>1?'s':''}: ${list}. That is ${MAJ[k]} major${minor?`, and its relative minor ${MIN[k]} minor`:''}.`,k===0?'没有升降号：C 大调 / A 小调。':`${n} 个${k>0?'升号':'降号'}：${list}。是 ${MAJ[k]} 大调${minor?`，关系小调是 ${MIN[k]} 小调`:''}。`]],{vis:staffSVG({clef,key:k,notes:[],width:60+n*8+40})})}
/* ---- scales ---- */
const DEGZ={tonic:'主音',supertonic:'上主音',mediant:'中音',subdominant:'下属音',dominant:'属音',submediant:'下中音','leading tone':'导音',subtonic:'下主音（小调降七级）'};
function rScale(r){const K=rcmKeys(r),ch=[];
  ch.push(()=>{const k=P(K.maj),sc=majorScale(k),idx=r<=1?P([0,4]):r<=4?P([0,3,4,6]):P([1,2,3,4,5,6]);
    return rq([`What is the ${DEG[idx]} of ${MAJ[k]} major?`,`${MAJ[k]} 大调的${DEGZ[DEG[idx]]}是哪个音？`],sc[idx],pickN(sc,3,x=>x===sc[idx]),[[`${MAJ[k]} major: ${sc.join(' ')}. The ${DEG[idx]} is degree ${idx+1}: ${sc[idx]}.`,`${MAJ[k]} 大调：${sc.join(' ')}。${DEGZ[DEG[idx]]}是第 ${idx+1} 级：${sc[idx]}。`]])});
  if(r>=2)ch.push(()=>{const k=P(K.min.filter(x=>K.maj.includes(x))),toMin=Math.random()<.5;
    return toMin?rq([`What is the relative minor of ${MAJ[k]} major?`,`${MAJ[k]} 大调的关系小调是？`],kz(MIN[k],true),pickN(rcmKeys(Math.max(r,4)).min,3,x=>x===k).map(x=>kz(MIN[x],true)),[[`Count down a minor 3rd from ${MAJ[k]}: ${MIN[k]}. They share the same key signature.`,`从 ${MAJ[k]} 往下数小三度：${MIN[k]}。它们的调号相同。`]])
      :rq([`What is the relative major of ${MIN[k]} minor?`,`${MIN[k]} 小调的关系大调是？`],kz(MAJ[k],false),pickN(rcmKeys(Math.max(r,4)).maj,3,x=>x===k).map(x=>kz(MAJ[x],false)),[[`Count up a minor 3rd from ${MIN[k]}: ${MAJ[k]}.`,`从 ${MIN[k]} 往上数小三度：${MAJ[k]}。`]])});
  if(r>=2)ch.push(()=>{const k=P(K.min),sc=majorScale(k),ms=[...sc.slice(5),...sc.slice(0,5)],up=n=>{const s=LET.indexOf(n[0]);return LET[s]+accS(keyAcc(k,s)+1)};
    const mel=r>=3&&Math.random()<.5,ans=mel?`${up(ms[5])} and ${up(ms[6])}`:up(ms[6]),ansZ=mel?`${up(ms[5])} 和 ${up(ms[6])}`:up(ms[6]);
    const wrong=mel?[`${ms[5]} and ${ms[6]}`,`${up(ms[2])} and ${up(ms[6])}`,`${up(ms[6])} only`]:pickN(ms,3,x=>x===ms[6]);
    return rq(mel?[`Going up, which notes are raised in ${MIN[k]} melodic minor?`,`${MIN[k]} 旋律小调上行时，哪两个音要升高？`]:[`Which note is raised in ${MIN[k]} harmonic minor?`,`${MIN[k]} 和声小调要升高哪个音？`],[ans,ansZ],mel?wrong.map(w=>[w,w.replace(' and ',' 和 ').replace(' only',' 一个')]):wrong,
      [[mel?`Melodic minor raises the 6th and 7th going up (and lowers them coming down).`:`Harmonic minor raises the 7th: ${ms[6]} becomes ${up(ms[6])}.`,mel?'旋律小调上行时升高第 6、7 级（下行还原）。':`和声小调升高第 7 级：${ms[6]} 变成 ${up(ms[6])}。`]])});
  if(r>=5)ch.push(()=>{const k=P(K.maj.filter(x=>MIN[x+(-3)]!==undefined||true)),t=MAJ[k],par=Object.entries(MIN).find(([kk,v])=>v===t);if(!par)return rScale(Math.min(r,4));
    return rq([`What is the parallel minor of ${t} major?`,`${t} 大调的同主音小调是？`],kz(t,true),pickN(Object.values(MIN).filter(x=>x!==t),3).map(x=>kz(x,true)),[[`Parallel keys share the same tonic: ${t} major and ${t} minor.`,`同主音调的主音相同：${t} 大调和 ${t} 小调。`]])});
  if(r>=7)ch.push(()=>{const types=[['chromatic','半音阶',[0,1,2,3,4,5,6,7,8,9,10,11,12]],['whole-tone','全音阶',[0,2,4,6,8,10,12]],['major pentatonic','大调五声音阶',[0,2,4,7,9,12]],['blues','布鲁斯音阶',[0,3,5,6,7,10,12]],['octatonic','八声音阶',[0,2,3,5,6,8,9,11,12]]],t=P(types);
    const spell=s=>{const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],b=s%12;return names[b]};
    return rq(['What kind of scale is this?','这是什么音阶？'],[`${t[0]} scale`,t[1]],types.filter(x=>x!==t).slice(0,3).map(x=>[`${x[0]} scale`,x[1]]),[[`Steps from C: ${t[2].map(spell).join(' ')}.`,`从 C 开始：${t[2].map(spell).join(' ')}。`]],{big:t[2].map(spell).join(' ')})});
  if(r>=8)ch.push(()=>{const M=[['Ionian','伊奥尼亚'],['Dorian','多利亚'],['Phrygian','弗里几亚'],['Lydian','利底亚'],['Mixolydian','混合利底亚'],['Aeolian','爱奥利亚'],['Locrian','洛克里亚']],i=R(0,6);
    return rq([`Which mode starts on note ${i+1} of a major scale?`,`从大调音阶第 ${i+1} 个音开始的是哪个调式？`],[`${M[i][0]} mode`,`${M[i][1]}调式`],pickN(M,3,x=>x===M[i]).map(x=>[`${x[0]} mode`,`${x[1]}调式`]),[['Ionian 1, Dorian 2, Phrygian 3, Lydian 4, Mixolydian 5, Aeolian 6, Locrian 7.','伊奥尼亚 1、多利亚 2、弗里几亚 3、利底亚 4、混合利底亚 5、爱奥利亚 6、洛克里亚 7。']])});
  return P(ch)()}
/* ---- intervals ---- */
function rInterval(r){
  if(r>=7&&Math.random()<.4){const q=P(['major','minor','perfect','augmented','diminished']),n=q==='perfect'?P([4,5]):P([2,3,6,7]),inv=9-n,iq={major:'minor',minor:'major',perfect:'perfect',augmented:'diminished',diminished:'augmented'}[q];
    const nm=(qq,nn)=>nn===8?`${qq} octave`:nn===1?`${qq} unison`:`${qq} ${ORDN(nn)}`;const ans=nm(iq,inv),valid=[2,3,4,5,6,7].flatMap(x=>PERF.includes(x)?['perfect','augmented','diminished'].map(y=>nm(y,x)):['major','minor','augmented','diminished'].map(y=>nm(y,x))),opts=[nm(q,inv),nm(iq,n),...pickN(valid.filter(x=>x.endsWith(ORDN(inv))||x.endsWith(ORDN(n))),4)].filter(x=>x!==ans&&valid.includes(x));
    return mzhQ(rq([`What is the inversion of a ${nm(q,n)}?`,`${mzh(nm(q,n))}的转位是？`],ans,[...new Set(opts)].slice(0,3),[['Inverted numbers add up to 9; major ↔ minor, augmented ↔ diminished, perfect stays perfect.','转位后度数相加等于 9；大 ↔ 小，增 ↔ 减，纯音程还是纯音程。']]))}
  if(r>=8&&Math.random()<.35){const n=P([9,10,11,12]),q=n===11||n===12?'perfect':P(['major','minor']),simple=n-7,ans=`${q} ${ORDN(simple)}`;
    return mzhQ(rq([`A ${q} ${n}th is a compound version of which interval?`,`${ZQ[q]}${ZN[n]}度是哪个音程的复音程？`],ans,pickN([2,3,4,5,6,7].flatMap(x=>PERF.includes(x)?[`perfect ${ORDN(x)}`]:[`major ${ORDN(x)}`,`minor ${ORDN(x)}`]).filter(x=>x!==ans),3),[[`Subtract 7: ${n} − 7 = ${simple}, so it is a compound ${ans}.`,`减去 7：${n} − 7 = ${simple}，所以是复${mzh(ans)}。`]]))}
  const lv=r<=2?1:r<=4?4:r===5?5:6,q=tInterval(lv);
  if(r>=3&&r<6){/* before Level 6 only major, minor and perfect intervals are taught, so wrong answers use those too */
    const m=q.ansText.match(/^(\w+) (.+)$/),n=m?(['unison','2nd','3rd','4th','5th','6th','7th','octave'].indexOf(m[2])+1):0;
    if(n>0){const alts=[];for(const nn of[n-1,n,n+1,n-2,n+2])if(nn>=2&&nn<=8)for(const qq of PERF.includes(nn)?['perfect']:['major','minor']){const t=nn===8?'perfect octave':`${qq} ${ORDN(nn)}`;if(t!==q.ansText)alts.push(t)}
      const w=pickN([...new Set(alts)],3);q.choices.forEach((c,i)=>{if(i!==q.ans&&/augmented|diminished/.test(c.t)){const x=w.find(t=>!q.choices.some(cc=>cc.t===t));if(x)c.t=x}})}}
  return mzhQ(q)}
/* ---- triads and chords ---- */
const ROMAN=['I','ii','iii','IV','V','vi','vii°'],ROMAN_MIN=['i','ii°','III','iv','V','VI','vii°'];
function keyTriad(k,minor,deg){/* triad on a degree, spelled from the key signature (harmonic minor raises the 7th) */
  const t=(minor?MIN:MAJ)[k],s0=LET.indexOf(t[0]),base=s0>=4?3:4,lt=(s0+6)%7;
  return[0,2,4].map(i=>{const d=deg+i,st=(s0+d)%7,o=base+Math.floor((s0+d)/7);let a=keyAcc(k,st);if(minor&&st===lt)a+=1;return{s:st,o,a}})}
function rTriad(r){const K=rcmKeys(r),ch=[];
  ch.push(()=>{const minor=r>=1&&Math.random()<.4,k=P(minor?K.min:K.maj),t=(minor?MIN:MAJ)[k],ns=keyTriad(k,minor,0),ans=`${t} ${minor?'minor':'major'} triad`;
    const wrong=[`${t} ${minor?'major':'minor'} triad`,...pickN(rcmKeys(Math.max(r,4))[minor?'min':'maj'].filter(x=>x!==k),2).map(x=>`${(minor?MIN:MAJ)[x]} ${minor?'minor':'major'} triad`)];
    return mzhQ(rq(['This is the tonic triad of which key? Name it.','这是哪个调的主三和弦？'],ans,wrong,[[`Root ${pname(ns[0])}, third ${pname(ns[1])}, fifth ${pname(ns[2])}.`,`根音 ${pname(ns[0])}，三音 ${pname(ns[1])}，五音 ${pname(ns[2])}。`]],{vis:staffSVG({notes:ns.map(n=>({...n,showAcc:!!n.a})),chord:true,width:130})}))});
  if(r>=2)ch.push(()=>{const minor=Math.random()<.4,k=P(minor?K.min:K.maj),t=(minor?MIN:MAJ)[k],sym=minor?t+'m':t;
    return rq([`What is the chord symbol for the ${t} ${minor?'minor':'major'} triad?`,`${t} ${minor?'小':'大'}三和弦的和弦记号是？`],sym,[minor?t:t+'m',t+'7',t+'°'],[['Major triads use the letter alone; minor triads add "m".','大三和弦只写字母；小三和弦后面加 "m"。']])});
  if(r>=3)ch.push(()=>{const minor=r>=4&&Math.random()<.4,k=P(minor?K.min:K.maj),t=(minor?MIN:MAJ)[k],degs=r>=6?[0,1,2,3,4,5]:r>=4?[0,3,4]:[0,4],deg=P(degs),ns=keyTriad(k,minor,deg),R_=(minor?ROMAN_MIN:ROMAN)[deg];
    const opts=[...new Set(degs.concat(r>=6?[]:[1,5]).map(d=>(minor?ROMAN_MIN:ROMAN)[d]))].filter(x=>x!==R_);
    return rq([`In ${t} ${minor?'minor':'major'}, which triad is this?`,`在 ${t} ${minor?'小调':'大调'}里，这是哪个三和弦？`],R_,pickN(opts,3),[[`Its root ${pname(ns[0])} is degree ${deg+1} of the scale: ${R_}.`,`根音 ${pname(ns[0])} 是第 ${deg+1} 级：${R_}。`]],{vis:staffSVG({clef:'treble',key:k,notes:ns,chord:true,width:150+Math.abs(k)*8})})});
  if(r>=5)ch.push(()=>{const k=P(K.maj),t=MAJ[k],ns=keyTriad(k,false,4),st=(LET.indexOf(t[0])+3)%7,sev={s:st,o:ns[2].o+(st<ns[2].s?1:0),a:keyAcc(k,st)};
    return mzhQ(rq(['This dominant 7th chord (V7) belongs to which major key?','这个属七和弦（V7）属于哪个大调？'],`${t} major`,pickN(rcmKeys(Math.max(r,4)).maj,3,x=>x===k).map(x=>`${MAJ[x]} major`),[[`V7 is built on the 5th degree: ${[...ns,sev].map(pname).join(' ')}. The root ${pname(ns[0])} is the dominant of ${t}.`,`V7 建立在第 5 级上：${[...ns,sev].map(pname).join(' ')}。根音 ${pname(ns[0])} 是 ${t} 的属音。`]],{vis:staffSVG({notes:[...ns,sev].map(n=>({...n,showAcc:!!n.a})),chord:true,width:130})}))});
  if(r>=7)ch.push(()=>mzhQ(tTriad(7)));
  if(r>=8)ch.push(()=>{const k=P(K.maj.filter(x=>Math.abs(x)<=3)),ns=keyTriad(k,false,0),inv=R(0,2),o=ns.map(n=>({...n}));for(let i=0;i<inv;i++){const n=o.shift();n.o+=1;o.push(n)}
    const names=[['root position','原位'],['first inversion','第一转位'],['second inversion','第二转位']];
    return rq(['Which position is this triad in?','这个三和弦是什么位置？'],names[inv],names.filter((_,i)=>i!==inv).concat([['third inversion','第三转位']]).slice(0,3),[[`The lowest note is the ${['root','third','fifth'][inv]}: ${names[inv][0]}.`,`最低的音是${['根音','三音','五音'][inv]}：${names[inv][1]}。`]],{vis:staffSVG({clef:'treble',key:k,notes:o,chord:true,width:150+Math.abs(k)*8})})});
  return P(ch)()}
/* ---- cadences, transposition, enharmonics ---- */
function rCadence(r){const all=[['authentic cadence','完全终止（正格终止）','V – I'],['half cadence','半终止','I – V or IV – V'],['plagal cadence','变格终止','IV – I']].filter((_,i)=>r>=8||i<2),c=P(all);
  return Math.random()<.5?rq([`Which cadence is ${c[2]}?`,`${c[2]} 是什么终止式？`],[c[0],c[1]],[...all.filter(x=>x!==c),['deceptive cadence','阻碍终止']].slice(0,3).map(x=>[x[0],x[1]]),[[`${c[0]}: ${c[2]}.`,`${c[1]}：${c[2]}。`]])
    :rq([`Which chords make a ${c[0]}?`,`${c[1]}是哪几个和弦？`],c[2],[...all.filter(x=>x!==c).map(x=>x[2]),'V – vi','ii – I'].slice(0,3),[[`${c[0]}: ${c[2]}.`,`${c[1]}：${c[2]}。`]])}
const ENH=[['C♯','D♭'],['D♯','E♭'],['F♯','G♭'],['G♯','A♭'],['A♯','B♭'],['E♯','F'],['B♯','C'],['C♭','B'],['F♭','E']];
function rEnh(r){const p=P(ENH),i=R(0,1),a=p[i],b=p[1-i],all=ENH.flat().filter(x=>x!==b&&x!==a);
  return rq([`Which note is enharmonic to ${a}? (same key on the piano)`,`哪个音和 ${a} 是等音？（钢琴上同一个键）`],b,pickN(all,3),[[`${a} and ${b} are the same piano key with different names.`,`${a} 和 ${b} 是钢琴上的同一个键，只是名字不同。`]])}
function rTranspose(r){const ivs=[['major 2nd',2,1],['minor 3rd',3,2],['major 3rd',4,2],['perfect 4th',5,3],['perfect 5th',7,4]],iv=P(r>=6?ivs:ivs.slice(0,2)),ks=rcmKeys(r).maj;
  const names=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'],semi=t=>({C:0,'C♯':1,'D♭':1,D:2,'D♯':3,'E♭':3,E:4,F:5,'F♯':6,'G♭':6,G:7,'G♯':8,'A♭':8,A:9,'A♯':10,'B♭':10,B:11,'C♭':11})[t];
  const cand=ks.map(k=>MAJ[k]).filter(t=>semi(t)!==undefined),from=P(cand),toS=(semi(from)+iv[1])%12,lf=LET.indexOf(from[0]),letter=LET[(lf+iv[2])%7];
  const to=[letter,letter+'♯',letter+'♭'].find(x=>semi(x)===toS)||names[toS];
  return mzhQ(rq([`A melody in ${from} major is transposed up a ${iv[0]}. What is the new key?`,`${from} 大调的旋律向上移${mzh(iv[0])}，新调是？`],`${to} major`,pickN(names.filter(n=>n!==to),3).map(n=>`${n} major`),[[`${from} up a ${iv[0]} (${iv[1]} half steps) is ${to}.`,`${from} 向上${mzh(iv[0])}（${iv[1]} 个半音）是 ${to}。`]]))}
/* ---- terms and signs, by RCM level (cumulative) ---- */
const RTERMS=[
 [['accent','stress the note','重音（加重这个音）'],['crescendo','gradually louder','渐强'],['decrescendo','gradually softer','渐弱'],['forte','loud','强'],['legato','smooth and connected','连奏（圆滑连贯）'],['mezzo forte','medium loud','中强'],['mezzo piano','medium soft','中弱'],['piano','soft','弱'],['staccato','short and detached','断奏（短而分开）'],['slur','play the notes smoothly (legato)','圆滑线（连贯地演奏）']],
 [['allegro','fast','快板'],['andante','at a walking pace','行板（像走路的速度）'],['a tempo','return to the original speed','回原速'],['diminuendo','gradually softer','渐弱'],['lento','slow','慢板'],['moderato','at a moderate speed','中板'],['ritardando','gradually slower','渐慢'],['fermata','hold the note longer','延长记号（把音延长）'],['tie','join two notes of the same pitch','连音线（把两个同音连起来）'],['double bar line','marks the end of a piece or section','终止线（曲子或段落结束）']],
 [['allegretto','fairly fast','小快板'],['D.C. al Fine','repeat from the beginning and end at Fine','从头反复到 Fine 结束'],['fine','the end','结束'],['fortissimo','very loud','很强'],['pianissimo','very soft','很弱'],['molto','much, very','很、非常'],['poco','little','一点点'],['presto','very fast','急板'],['rallentando','slowing down','渐慢'],['tenuto','hold the note for its full value','保持音（奏满时值）']],
 [['cantabile','in a singing style','如歌地'],['dal segno (D.S.)','repeat from the sign','从记号处反复'],['dolce','sweetly','柔和甜美地'],['grazioso','gracefully','优雅地'],['maestoso','majestic','庄严地'],['marcato','marked, stressed','加强、强调'],['ottava (8va)','play one octave higher','高八度演奏']],
 [['accelerando','gradually faster','渐快'],['adagio','slow','柔板'],['mano destra (m.d.)','right hand','右手'],['mano sinistra (m.s.)','left hand','左手'],['prestissimo','as fast as possible','最急板'],['Tempo primo (Tempo I)','return to the first tempo','回到最初的速度'],['vivace','lively and quick','活泼的快板']],
 [['andantino','a little faster than andante','小行板（比行板稍快）'],['espressivo','expressive','有表情地'],['larghetto','fairly slow (a little faster than largo)','小广板'],['largo','very slow and broad','广板'],['leggiero','lightly','轻巧地'],['rubato','with flexible tempo','自由速度'],['spiritoso','spirited','有精神地'],['tranquillo','calm','平静地'],['con pedale','with pedal','用踏板']],
 [['ad libitum','at the performer\'s choice','随意（由演奏者决定）'],['con brio','with vigour','有活力地'],['più mosso','more movement, faster','更快一些'],['meno mosso','less movement, slower','稍慢一些'],['sforzando','a sudden strong accent','突强'],['sempre','always','始终'],['simile','continue in the same way','照前样'],['senza','without','不用、没有']],
 [['agitato','agitated','激动地'],['dolente','sorrowful','悲伤地'],['giocoso','playful, humorous','诙谐地'],['sostenuto','sustained','持续地'],['subito','suddenly','突然'],['tutti','all (everyone plays)','全体'],['lunga','long (a long pause)','长（长的停顿）'],['risoluto','resolute','坚决地']],
 [['langsam','slow (German)','慢（德语）'],['schnell','fast (German)','快（德语）'],['lebhaft','lively (German)','活泼（德语）'],['vite','fast (French)','快（法语）'],['lent','slow (French)','慢（法语）'],['très','very (French)','很（法语）'],['mässig','moderate (German)','中速（德语）'],['avec','with (French)','带着、用（法语）']]];
function rTerm(r){const pool=RTERMS.slice(0,Math.min(r,8)+1).flat(),it=P(pool),seen=new Set([it[1],it[2]]),wrong=[];
  for(const x of SH(pool)){if(wrong.length>=3)break;if(seen.has(x[1])||seen.has(x[2]))continue;seen.add(x[1]);seen.add(x[2]);wrong.push(x)}
  return rq([`What does "${it[0]}" mean?`,`"${it[0]}" 是什么意思？`],[it[1],it[2]],wrong.map(x=>[x[1],x[2]]),[[`"${it[0]}" means ${it[1]}.`,`"${it[0]}" 的意思是：${it[2]}。`]],{big:it[0]})}
/* level mix */
function genRcmTheory(lv){const r=rcmOf(lv);
  if(r>=9&&Math.random()<.4){const it=P(THADULT);return rq(it[0],it[1],[it[2],it[3],it[4]],[it[5]])}
  const rr=Math.min(r,8),mix=[rNote,rValue,rMeter,rKey,rKey,rScale,rInterval,rInterval,rTriad,rTerm,rTerm];
  if(rr<=1)mix.push(rNote,rValue);if(rr>=3)mix.push(rEnh);if(rr>=5)mix.push(rTranspose,rTriad);if(rr>=6)mix.push(rCadence);
  return P(mix)(rr)}
/* ---- ear training by RCM level ---- */
const RCM_EAR_IV=[[],[],[4,7],[3,4,7,12],[3,4,5,7,9,12],[2,3,4,5,7,8,9,12],[1,2,3,4,5,7,8,9,10,12],[1,2,3,4,5,6,7,8,9,10,11,12],[1,2,3,4,5,6,7,8,9,10,11,12]];
function genRcmEar(lv){const r=Math.min(rcmOf(lv),8),root=R(55,67);
  const mk=(prompt,seq,correct,wrong,steps,step)=>{const o=rq(prompt,correct,wrong,steps);o.audio=()=>playSeq(seq,step);o.listen=true;return o};
  if(r<=1&&Math.random()<(r===0?1:.5)){const semis=P([2,4,5,7,9,12,0]),dir=semis===0?0:P([1,-1]),b=root+dir*semis,ans=dir>0?['Higher','更高']:dir<0?['Lower','更低']:['The same','一样'];
    return mk(['Listen. Is the second note higher, lower or the same?','听一听：第二个音更高、更低还是一样？'],[root,b],ans,[['Higher','更高'],['Lower','更低'],['The same','一样']].filter(x=>x[0]!==ans[0]),[[`The second note was ${ans[0].toLowerCase()}.`,`第二个音${ans[1]}。`]])}
  if(r>=6&&Math.random()<.3){const C=[60,64,67],F=[60,65,69],G=[59,62,67],G7=[59,62,65,67],cads=[['authentic cadence','完全终止',[F,G7,C]],['half cadence','半终止',[C,F,G]],...(r>=7?[['plagal cadence','变格终止',[G,F,C]]]:[])],c=P(cads);
    return mk(['Listen. Which cadence ends this phrase?','听一听：这个乐句用的是什么终止式？'],c[2],[c[0],c[1]],cads.filter(x=>x!==c).map(x=>[x[0],x[1]]).concat([['deceptive cadence','阻碍终止']]).slice(0,3),[[`It was a ${c[0]}.`,`这是${c[1]}。`]],.9)}
  if(r<=2||Math.random()<.3){const types=r<=4?['major','minor']:r<=6?['major','minor','diminished']:r===7?['major','minor','diminished','augmented']:Object.keys(CH),t=P(types),notes=CH[t].map(x=>root+x);
    const zh={major:'大三和弦',minor:'小三和弦',diminished:'减三和弦',augmented:'增三和弦','dominant 7th':'属七和弦'};
    return mk(['Listen. What kind of chord is this?','听一听：这是什么和弦？'],[...notes,notes],[t,zh[t]],types.filter(x=>x!==t).slice(0,3).map(x=>[x,zh[x]]),[[`It was a ${t} chord.`,`这是${zh[t]}。`]],.4)}
  const set=RCM_EAR_IV[r],s=P(set),up=r<6||Math.random()<.7,b=up?root+s:root-s;
  return mzhQ(mk([`Listen. What interval is this${up?'':' (going down)'}?`,`听一听：这是什么音程${up?'':'（下行）'}？`],[root,b,[root,b]],IVT[s],pickN(set,3,x=>x===s).map(x=>IVT[x]),[[`It was a ${IVT[s]}: ${s} half step${s>1?'s':''}.${IVSONG[s]&&up?` It sounds ${IVSONG[s]}.`:''}`,`这是${mzh(IVT[s])}：${s} 个半音。`]]))}
/* sight reading uses the RCM keys of the level */
function genRcmSight(lv){const r=rcmOf(lv);return genSight(Math.max(1,Math.min(9,r+1)))}
