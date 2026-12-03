/* ---------- Math Quest core: question generators + spoken-answer parser ---------- */
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const P=a=>a[Math.floor(Math.random()*a.length)];
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const fix=x=>Math.round(x*1e6)/1e6;
const N=x=>{x=fix(x);const s=Math.abs(x).toLocaleString('en-US',{maximumFractionDigits:6});return x<0?'−'+s:s};
const NP=x=>x<0?'('+N(x)+')':N(x);
const simp=(n,d)=>{const g=gcd(n,d)||1;return[n/g,d/g]};
const ORD={2:['half','halves'],3:['third','thirds'],4:['quarter','quarters'],5:['fifth','fifths'],6:['sixth','sixths'],7:['seventh','sevenths'],8:['eighth','eighths'],9:['ninth','ninths'],10:['tenth','tenths'],12:['twelfth','twelfths']};
const fw=(n,d)=>ORD[d]?`${n} ${n===1?ORD[d][0]:ORD[d][1]}`:`${n} over ${d}`;
function sayExpr(s){
  return String(s)
    .replace(/\((−[\d.,\/]+)\)/g,' $1 ')
    .replace(/(\d+)\/(\d+)/g,(m,n,d)=>' '+fw(+n,+d)+' ')
    .replace(/(^|[\s(])−(?=\d)/g,'$1negative ')
    .replace(/−/g,' minus ').replace(/×/g,' times ').replace(/÷/g,' divided by ')
    .replace(/\+/g,' plus ').replace(/=/g,' equals ').replace(/²/g,' squared').replace(/%/g,' percent')
    .replace(/\(/g,' open bracket ').replace(/\)/g,' close bracket ').replace(/\s+/g,' ').trim();
}
function placeParts(b){const s=String(Math.abs(b));const out=[];for(let i=0;i<s.length;i++){const v=+s[i]*10**(s.length-1-i);if(v)out.push(v)}return out.length?out:[0]}
function splitSteps(a,b,op){
  const parts=placeParts(b),st=[],sym=op==='+'?'+':'−';let s=a;
  if(parts.length>1)st.push(`Break ${N(b)} into ${parts.map(N).join(' + ')}.`);
  for(const p of parts){const n=op==='+'?s+p:s-p;st.push(`${N(s)} ${sym} ${N(p)} = ${N(n)}`);s=n}
  st.push(`So ${N(a)} ${sym} ${N(b)} = ${N(s)}.`);return st;
}
const mk=(q,ans,steps,x={})=>({q,ans:fix(ans),steps,ansText:x.ansText||N(ans),say:x.say||`What is ${sayExpr(q)}?`,sayAns:x.sayAns||sayExpr(x.ansText||N(ans))});
function fracAns(n,d){const[a,b]=simp(n,d);if(b===1)return{t:String(a),s:String(a)};
  if(a>b)return{t:`${a}/${b} (or ${Math.floor(a/b)} ${a%b}/${b})`,s:fw(a,b)};return{t:`${a}/${b}`,s:fw(a,b)}}
function simpNote(n,d){const[a,b]=simp(n,d),o=[];
  if(b===1)o.push(`That is a whole number: ${a}.`);else if(a!==n)o.push(`Simplify: ${n}/${d} = ${a}/${b}.`);
  if(b!==1&&a>b)o.push(`As a mixed number: ${Math.floor(a/b)} and ${a%b}/${b}.`);return o}
function mkFrac(q,n,d,steps){const f=fracAns(n,d);return mk(q,n/d,steps,{ansText:f.t,sayAns:f.s})}

function mulSteps(a,b){
  const x=Math.max(a,b),y=Math.min(a,b);
  if(a%10===0&&b%10===0&&a>=10&&b>=10){const p=a/10,q=b/10;return[`Take off the zeros: ${p} × ${q} = ${p*q}.`,`Put both zeros back: ${N(a*b)}.`]}
  if(x<=12){
    if(y===1)return[`Anything times 1 stays the same: ${x}.`];
    const has=k=>x===k||y===k,oth=k=>x===k?y:x;
    if(has(10)){const o=oth(10);return[`Times 10: just put a zero on the end of ${o}.`,`${o} × 10 = ${o*10}`]}
    if(has(2)){const o=oth(2);return[`Times 2 means double: ${o} + ${o} = ${o*2}.`]}
    if(has(5)){const o=oth(5);return[`${o} × 10 = ${o*10}.`,`Times 5 is half of that: ${o*5}.`]}
    if(has(9)){const o=oth(9);return[`${o} × 10 = ${o*10}.`,`Take away one ${o}: ${o*10} − ${o} = ${o*9}.`]}
    if(has(4)){const o=oth(4);return[`Times 4 means double, then double again.`,`${o} doubled is ${o*2}. Doubled again is ${o*4}.`]}
    if(y===3)return[`3 groups of ${x}: ${x} + ${x} + ${x} = ${x*3}.`];
    return[`Split ${y} into 5 + ${y-5}.`,`${x} × 5 = ${x*5}, and ${x} × ${y-5} = ${x*(y-5)}.`,`${x*5} + ${x*(y-5)} = ${x*y}.`];
  }
  if(y<=9){const parts=placeParts(x);if(parts.length===1)return[`${N(x)} × ${y} = ${N(x*y)}`];
    const pr=parts.map(p=>p*y);
    return[`Break ${N(x)} into ${parts.map(N).join(' + ')}.`,...parts.map((p,i)=>`${N(p)} × ${y} = ${N(pr[i])}`),`Add them up: ${pr.map(N).join(' + ')} = ${N(x*y)}.`]}
  const t=Math.floor(y/10)*10,o=y%10,st=[];
  if(o){st.push(`Split ${y} into ${t} + ${o}.`)}
  st.push(`${N(x)} × ${t} = ${N(x*t)}`);
  if(o){st.push(`${N(x)} × ${o} = ${N(x*o)}`);st.push(`Add: ${N(x*t)} + ${N(x*o)} = ${N(x*y)}.`)}
  return st;
}
function divSteps(a,d,q){
  if(q<=12)return[`Think: ${d} × what = ${N(a)}?`,`${d} × ${q} = ${N(a)}, so the answer is ${q}.`];
  const T=Math.floor(q/10)*10,o=q-T;
  if(!o)return[`${d} × ${T/10} = ${N(d*T/10)}, so ${d} × ${T} = ${N(a)}.`,`The answer is ${q}.`];
  return[`Split ${N(a)} into ${N(d*T)} + ${N(d*o)}.`,`${N(d*T)} ÷ ${d} = ${T}`,`${N(d*o)} ÷ ${d} = ${o}`,`${T} + ${o} = ${q}`];
}

const GEN={
  add(g){let a,b;
    if(g<=1){a=R(1,10);b=R(1,10)}else if(g===2){a=R(10,79);b=R(10,99-a)}
    else if(g===3){a=R(100,499);b=R(100,499)}else if(g===4){a=R(100,999);b=R(100,999)}
    else if(g===5){a=R(1000,4999);b=R(100,999)}else if(g<=8){a=R(1000,9999);b=R(1000,4999)}else{a=R(10000,99999);b=R(1000,9999)}
    const st=g<=1?[`Start at ${Math.max(a,b)} and count up ${Math.min(a,b)} more.`,`${a} + ${b} = ${a+b}`]:splitSteps(a,b,'+');
    return mk(`${N(a)} + ${N(b)}`,a+b,st)},
  sub(g){let a,b;
    if(g<=1){a=R(5,20);b=R(1,a)}else if(g===2){a=R(30,99);b=R(10,a-5)}
    else if(g===3){a=R(300,999);b=R(100,a-50)}else if(g===4){a=R(400,999);b=R(100,a-1)}
    else if(g===5){a=R(1000,9999);b=R(100,999)}else if(g<=8){a=R(2000,9999);b=R(1000,a-1)}else{a=R(10000,99999);b=R(1000,9999)}
    const st=g<=1?[`Start at ${a} and count back ${b}.`,`${a} − ${b} = ${a-b}`]:splitSteps(a,b,'-');
    return mk(`${N(a)} − ${N(b)}`,a-b,st)},
  mul(g){let a,b;
    if(g<=2){a=R(1,5);b=R(1,5)}else if(g===3){a=P([2,5,10]);b=R(1,10)}
    else if(g===4){if(Math.random()<.6){a=R(2,10);b=R(2,10)}else{a=R(12,49);b=R(2,9)}}
    else if(g===5){if(Math.random()<.5){a=R(12,99);b=R(2,9)}else{a=R(11,30);b=R(11,15)}}
    else if(g===6){if(Math.random()<.5){a=R(100,499);b=R(2,9)}else{a=R(12,40);b=R(11,25)}}
    else if(g<=8){if(Math.random()<.5){a=R(20,60);b=R(12,30)}else{a=R(2,9)*10;b=R(2,9)*10}}
    else{a=R(23,99);b=R(23,99)}
    return mk(`${N(a)} × ${N(b)}`,a*b,mulSteps(a,b))},
  div(g){let d,q;
    if(g<=3){d=R(2,5);q=R(1,10)}else if(g===4){d=R(2,10);q=R(2,12)}
    else if(g===5){d=R(2,9);q=R(12,60)}
    else if(g===6){if(Math.random()<.5){d=R(11,15);q=R(2,12)}else{d=R(3,9);q=R(20,120)}}
    else if(g<=8){d=R(12,25);q=R(11,30)}else{d=R(13,29);q=R(13,49)}
    const a=d*q;return mk(`${N(a)} ÷ ${d}`,q,divSteps(a,d,q))},
  frac(g){
    if(g===5){const d=R(4,9);if(Math.random()<.5){const a=R(1,d-2),b=R(1,d-1-a),c=a+b;
        return mkFrac(`${a}/${d} + ${b}/${d}`,c,d,[`The bottom numbers are the same, so just add the tops: ${a} + ${b} = ${c}.`,`That makes ${c}/${d}.`,...simpNote(c,d)])}
      const a=R(2,d-1),b=R(1,a-1),c=a-b;
      return mkFrac(`${a}/${d} − ${b}/${d}`,c,d,[`The bottom numbers are the same, so just subtract the tops: ${a} − ${b} = ${c}.`,`That makes ${c}/${d}.`,...simpNote(c,d)])}
    if(g<=4){const d=P([2,3,4,5,10]);let n;do{n=g<=3?1:R(1,d-1)}while(gcd(n,d)!==1);const T=d*R(2,10),x=T/d;
      return mk(`${n}/${d} of ${T}`,x*n,[`Split ${T} into ${d} equal parts: ${T} ÷ ${d} = ${x}.`,n===1?`Take 1 part: ${x}.`:`Take ${n} of those parts: ${x} × ${n} = ${x*n}.`])}
    if(g===6){const d1=P([2,3,4,5]),k=P([2,3]),d2=d1*k,a=R(1,d1-1);let b=R(1,d2-1),plus=Math.random()<.5||a*k<=b;
      const c=plus?a*k+b:a*k-b,op=plus?'+':'−';
      return mkFrac(`${a}/${d1} ${op} ${b}/${d2}`,c,d2,[`Make the bottoms the same. Multiply the top and bottom of ${a}/${d1} by ${k}: ${a}/${d1} = ${a*k}/${d2}.`,`${a*k}/${d2} ${op} ${b}/${d2} = ${c}/${d2}`,...simpNote(c,d2)])}
    if(g===7){const b=R(2,6),d=R(2,6),a=R(1,b-1),c=R(1,d-1);
      return mkFrac(`${a}/${b} × ${c}/${d}`,a*c,b*d,[`Multiply the tops: ${a} × ${c} = ${a*c}.`,`Multiply the bottoms: ${b} × ${d} = ${b*d}.`,`That makes ${a*c}/${b*d}.`,...simpNote(a*c,b*d)])}
    if(Math.random()<.5){const b=R(2,6),d=R(2,6),a=R(1,b-1),c=R(1,d-1);
      return mkFrac(`${a}/${b} ÷ ${c}/${d}`,a*d,b*c,[`To divide by a fraction, flip it and multiply. ${c}/${d} flips to ${d}/${c}.`,`${a}/${b} × ${d}/${c} = ${a*d}/${b*c}`,...simpNote(a*d,b*c)])}
    let d1,d2;do{d1=P([2,3,4,5]);d2=P([3,4,5,6,7])}while(d1===d2||gcd(d1,d2)!==1);
    const a=R(1,d1-1),b=R(1,d2-1),L=d1*d2,c=a*d2+b*d1;
    return mkFrac(`${a}/${d1} + ${b}/${d2}`,c,L,[`Find a common bottom: ${d1} × ${d2} = ${L}.`,`${a}/${d1} = ${a*d2}/${L}, and ${b}/${d2} = ${b*d1}/${L}.`,`${a*d2} + ${b*d1} = ${c}, so ${c}/${L}.`,...simpNote(c,L)])},
  dec(g){
    if(g>=9){const A=R(11,49),B=R(11,29),ans=fix(A*B/100);return mk(`${N(A/10)} \u00d7 ${N(B/10)}`,ans,[`Ignore the points: ${A} \u00d7 ${B} = ${A*B}.`,`2 digits after the points in total, so ${N(ans)}.`])}
    const lineUp=(a,b,op)=>{const W=Math.trunc(b),F=fix(b-W),sym=op==='+'?'+':'−',st=['Line up the decimal points.'];let s=a;
      if(W&&F)st.push(`Break ${N(b)} into ${W} + ${N(F)}.`);
      for(const p of[W,F]){if(!p)continue;const n=fix(op==='+'?s+p:s-p);st.push(`${N(s)} ${sym} ${N(p)} = ${N(n)}`);s=n}
      return st};
    if(g<=5){let a,b;if(g<=4){a=R(11,99)/10;b=R(11,59)/10}else{a=R(101,999)/100;b=Math.random()<.5?R(11,99)/100:fix(R(1,5)+R(1,9)/10)}
      const plus=Math.random()<.5||a<=b,op=plus?'+':'-';
      return mk(`${N(a)} ${plus?'+':'−'} ${N(b)}`,plus?a+b:a-b,lineUp(a,b,op))}
    if(g===6){const A=Math.random()<.6?R(2,9):R(11,35),a=A/10,b=R(2,9),ans=fix(a*b);
      return mk(`${N(a)} × ${b}`,ans,[`Ignore the decimal point: ${A} × ${b} = ${A*b}.`,`${N(a)} has 1 digit after the point, so move the point back 1 place: ${N(ans)}.`])}
    if(Math.random()<.6){const A=Math.random()<.5?R(2,9):R(11,25),B=R(2,9),ans=fix(A*B/100);
      return mk(`${N(A/10)} × ${N(B/10)}`,ans,[`Ignore the decimal points: ${A} × ${B} = ${A*B}.`,`There are 2 digits after the points in total, so move the point back 2 places: ${N(ans)}.`])}
    const n=R(3,20);if(Math.random()<.5)return mk(`${n} ÷ 0.5`,n*2,[`How many halves fit in ${n}? Every whole has 2 halves.`,`${n} × 2 = ${n*2}`]);
    return mk(`${n} ÷ 0.1`,n*10,[`How many tenths fit in ${n}? Every whole has 10 tenths.`,`${n} × 10 = ${n*10}`])},
  ooo(g){
    if(g<=5){if(Math.random()<.5){const a=R(2,20),b=R(2,9),c=R(2,9);
        return mk(`${a} + ${b} × ${c}`,a+b*c,[`Multiply before you add: ${b} × ${c} = ${b*c}.`,`Then ${a} + ${b*c} = ${a+b*c}.`])}
      const a=R(2,9),b=R(2,9),c=a*b+R(1,20);
      return mk(`${c} − ${a} × ${b}`,c-a*b,[`Multiply before you subtract: ${a} × ${b} = ${a*b}.`,`Then ${c} − ${a*b} = ${c-a*b}.`])}
    if(g===6){const a=R(2,9),b=R(2,9),c=R(2,5),d=R(1,10),m=(a+b)*c;
      return mk(`(${a} + ${b}) × ${c} − ${d}`,m-d,[`Brackets first: ${a} + ${b} = ${a+b}.`,`Then multiply: ${a+b} × ${c} = ${m}.`,`Then subtract: ${m} − ${d} = ${m-d}.`])}
    if(g===7){let a,b,c,d;do{a=R(2,9);b=R(2,9);d=R(2,6);c=d*R(2,9)}while(a*b<c/d);
      return mk(`${a} × ${b} − ${c} ÷ ${d}`,a*b-c/d,[`Do times and divide first, left to right.`,`${a} × ${b} = ${a*b}, and ${c} ÷ ${d} = ${c/d}.`,`Then ${a*b} − ${c/d} = ${a*b-c/d}.`])}
    if(Math.random()<.5){const a=R(1,20),b=R(2,6),c=R(2,4),s=b*b;
      return mk(`${a} + ${b}² × ${c}`,a+s*c,[`Powers first: ${b}² = ${b} × ${b} = ${s}.`,`Then multiply: ${s} × ${c} = ${s*c}.`,`Then add: ${a} + ${s*c} = ${a+s*c}.`])}
    const a=R(6,15),b=R(1,a-2),c=R(1,20),m=a-b;
    return mk(`(${a} − ${b})² + ${c}`,m*m+c,[`Brackets first: ${a} − ${b} = ${m}.`,`Then the power: ${m}² = ${m} × ${m} = ${m*m}.`,`Then add: ${m*m} + ${c} = ${m*m+c}.`])},
  pct(g){
    if(g>=9){const p=P([12.5,15,35,45,75,120]),T=40*R(2,25),ans=T*p/100;return mk(`${p}% of ${T}`,ans,[`${p}% = ${p/100}.`,`${T} \u00d7 ${p/100} = ${N(ans)}`,...(p===12.5?['Shortcut: 12.5% is one eighth.']:p===75?['Shortcut: 75% is three quarters.']:[])])}
    if(g<=6){const p=P([10,25,50]);const T=p===10?R(2,20)*10:p===25?R(2,12)*4:R(2,25)*2,ans=T*p/100;
      const st=p===10?[`10% means divide by 10.`,`${T} ÷ 10 = ${ans}`]:p===25?[`25% is one quarter. Halve it, then halve again.`,`Half of ${T} is ${T/2}. Half of ${T/2} is ${ans}.`]:[`50% is one half.`,`Half of ${T} is ${ans}.`];
      return mk(`${p}% of ${T}`,ans,st)}
    if(g===7){const p=5*R(1,19),T=20*R(1,10),ten=T/10,tens=Math.floor(p/10),five=p%10===5,ans=T*p/100,st=[`10% of ${T} is ${ten}.`];
      if(five)st.push(`5% is half of that: ${N(ten/2)}.`);
      st.push(`${p}% = ${tens?`${tens} × 10%`:''}${tens&&five?' + ':''}${five?'5%':''}, so ${tens?`${tens} × ${ten}`:''}${tens&&five?' + ':''}${five?N(ten/2):''} = ${N(ans)}.`);
      return mk(`${p}% of ${T}`,ans,st)}
    const p=P([10,20,25,50]),T=20*R(2,10),x=T*p/100,up=Math.random()<.4,ans=up?T+x:T-x;
    const q=up?`A $${T} bike goes up in price by ${p}%. What is the new price?`:`A $${T} game is ${p}% off. What is the sale price?`;
    return mk(q,ans,[`${p}% of ${T} is ${x}.`,up?`Add it on: ${T} + ${x} = ${ans}.`:`Take it off: ${T} − ${x} = ${ans}.`],{say:q,ansText:`$${ans}`,sayAns:`${ans} dollars`})},
  pow(g){const big=g>=9,a=big?R(26,99):R(11,25),sq=a*a;
    if(Math.random()<.5){const t=Math.floor(a/10)*10,o=a%10;return mk(`${a}\u00b2`,sq,o?[`${a}\u00b2 = (${t} + ${o})\u00b2.`,`${t}\u00b2 = ${N(t*t)}, 2 \u00d7 ${t} \u00d7 ${o} = ${2*t*o}, ${o}\u00b2 = ${o*o}.`,`${N(t*t)} + ${2*t*o} + ${o*o} = ${N(sq)}.`]:[`${a/10}\u00b2 = ${(a/10)**2}, add two zeros: ${N(sq)}.`],{say:`What is ${a} squared?`})}
    return mk(`\u221a${N(sq)}`,a,[`Which number times itself makes ${N(sq)}?`,`It ends in ${sq%10}, and ${Math.floor(a/10)*10}\u00b2 = ${N((Math.floor(a/10)*10)**2)} is close, so try ${a}: ${a} \u00d7 ${a} = ${N(sq)}.`],{say:`What is the square root of ${sq}?`})},
  int(g){
    if(g>=9){const a=R(3,12),b=R(3,12),c=R(2,20);return mk(`(\u2212${a}) \u00d7 (\u2212${b}) \u2212 (\u2212${c})`,a*b+c,[`Two negatives multiply to a positive: ${a} \u00d7 ${b} = ${a*b}.`,`Taking away a negative is adding: ${a*b} + ${c} = ${a*b+c}.`])}
    if(g<=7){if(Math.random()<.5){const a=R(1,12),b=R(1,15),ans=b-a;
        return mk(`−${a} + ${b}`,ans,b>a?[`Start at −${a} on the number line. Moving ${a} to the right gets you to 0.`,`You still have ${b-a} more to move, so you land on ${b-a}.`]:[`Start at −${a} on the number line and move ${b} to the right.`,`You land on ${N(ans)}.`])}
      const a=R(1,10),b=a+R(1,10);
      return mk(`${a} − ${b}`,a-b,[`You are taking away more than you have, so the answer is below zero.`,`${b} − ${a} = ${b-a}, so the answer is −${b-a}.`])}
    if(Math.random()<.6){const x=R(2,12),y=R(2,12),m=P(['-+','+-','--']),sx=m[0]==='-'?-1:1,sy=m[1]==='-'?-1:1,negs=(sx<0)+(sy<0);
      const rule=negs===1?'One negative sign makes the answer negative.':'Two negatives make a positive.';
      if(Math.random()<.5){const ans=sx*x*sy*y;return mk(`${N(sx*x)} × ${NP(sy*y)}`,ans,[`Ignore the signs first: ${x} × ${y} = ${x*y}.`,rule,`Answer: ${N(ans)}`])}
      const A=sx*x*y,ans=sx*x*sy;return mk(`${N(A)} ÷ ${NP(sy*y)}`,ans,[`Ignore the signs first: ${x*y} ÷ ${y} = ${x}.`,rule,`Answer: ${N(ans)}`])}
    if(Math.random()<.5){const a=R(1,15)*P([1,-1]),b=R(1,12);
      return mk(`${N(a)} − (−${b})`,a+b,[`Taking away a negative is the same as adding.`,`${N(a)} + ${b} = ${N(a+b)}`])}
    const a=R(1,12),b=R(1,12);
    return mk(`−${a} − ${b}`,-a-b,[`You start below zero and go even lower.`,`${a} + ${b} = ${a+b}, so the answer is −${a+b}.`])}
};
const TYPES=[{id:'mix',name:'Mix it up',from:1},{id:'add',name:'Adding',from:1},{id:'sub',name:'Subtracting',from:1},{id:'mul',name:'Times tables',from:2},{id:'div',name:'Dividing',from:3},{id:'frac',name:'Fractions',from:3},{id:'dec',name:'Decimals',from:4},{id:'ooo',name:'Order of operations',from:5},{id:'pct',name:'Percent',from:6},{id:'int',name:'Negative numbers',from:7},{id:'pow',name:'Squares & roots',from:8}];
function makeRound(type,g,n=10){
  const pool=TYPES.filter(t=>t.id!=='mix'&&t.from<=g).map(t=>t.id),qs=[],seen=new Set();
  let guard=0;while(qs.length<n&&guard++<400){const t=type==='mix'?P(pool):type;const q=GEN[t](g);if(seen.has(q.q))continue;seen.add(q.q);q.type=t;qs.push(q)}
  return qs;
}

/* ---------- spoken answer -> number ---------- */
const U={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19};
const TN={twenty:20,thirty:30,forty:40,fourty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
const DEN={half:2,halves:2,third:3,thirds:3,quarter:4,quarters:4,fourth:4,fourths:4,fifth:5,fifths:5,sixth:6,sixths:6,seventh:7,sevenths:7,eighth:8,eighths:8,ninth:9,ninths:9,tenth:10,tenths:10,twelfth:12,twelfths:12};
const SOLO={to:'2',too:'2',for:'4',fore:'4',won:'1',ate:'8',tree:'3',free:'3',sicks:'6',nein:'9'};
function normalizeSpeech(raw){
  let s=String(raw).toLowerCase().replace(/½/g,' 1/2 ').replace(/¼/g,' 1/4 ').replace(/¾/g,' 3/4 ')
    .replace(/(\d),(?=\d{3})/g,'$1').replace(/[−–—]/g,'-');
  let toks=s.match(/\d+(?:\.\d+)?|[a-z]+|[\/+*÷×=-]/g)||[];
  if(toks.length===1&&SOLO[toks[0]])toks=[SOLO[toks[0]]];
  const out=[],isNum=t=>/^-?\d/.test(t);let cur=null,total=0,last=null,neg=false,pend=false;
  const flush=()=>{if(cur!==null){out.push(String((neg?-1:1)*(total+cur)));cur=null;total=0;neg=false;last=null}};
  const begin=()=>{if(cur===null){cur=0;neg=pend;pend=false}};
  for(let i=0;i<toks.length;i++){const w=toks[i];
    if(w in U){const v=U[w];if(cur!==null&&(last==='u'||(last==='t'&&(v>=10||cur%10!==0))))flush();begin();cur+=v;last='u';continue}
    if(w in TN){if(cur!==null&&(last==='u'||last==='t'))flush();begin();cur+=TN[w];last='t';continue}
    if(w==='hundred'){begin();cur=(cur||1)*100;last='h';continue}
    if(w==='thousand'){begin();total+=(cur||1)*1000;cur=0;last='h';continue}
    if(w==='and'&&cur!==null&&last==='h')continue;
    if(w==='point'){flush();let dig='',j=i+1;while(j<toks.length&&((toks[j] in U&&U[toks[j]]<10)||/^\d+$/.test(toks[j]))){dig+=toks[j] in U?U[toks[j]]:toks[j];j++}
      if(dig){const prev=out[out.length-1];if(prev!==undefined&&/^-?\d+$/.test(prev))out[out.length-1]=prev+'.'+dig;else out.push((pend?'-':'')+'0.'+dig);pend=false;i=j-1}continue}
    if(w==='negative'||w==='minus'||w==='-'){flush();const prev=out[out.length-1];if(prev!==undefined&&isNum(prev))out.push('op');else pend=true;continue}
    if(w in DEN){flush();const prev=out[out.length-1];
      if(prev==='a'){out[out.length-1]='1';out.push('/',String(DEN[w]));continue}
      if(prev!==undefined&&isNum(prev)&&out[out.length-2]!=='/'){out.push('/',String(DEN[w]));continue}
      out.push(w);continue}
    if(w==='over'||w==='/'){flush();out.push('/');continue}
    if(w==='out'&&toks[i+1]==='of'){flush();out.push('/');i++;continue}
    if(/^\d/.test(w)){flush();out.push((pend?'-':'')+w);pend=false;continue}
    flush();out.push(w);
  }
  flush();return out.join(' ');
}
function parseAnswer(raw){
  const s=normalizeSpeech(raw);
  const re=/(-?\d+) and (\d+) \/ (\d+)|(-?\d+(?:\.\d+)?) \/ (\d+(?:\.\d+)?)|(-?\d+(?:\.\d+)?)/g;let m,last=null;
  while((m=re.exec(s)))last=m;if(!last)return null;
  if(last[1]!==undefined){const w=+last[1],n=+last[2],d=+last[3];if(!d)return null;const v=Math.sign(w||1)*(Math.abs(w)+n/d);return{v,n:Math.abs(w)*d+n,d,text:`${w} ${n}/${d}`}}
  if(last[4]!==undefined){const n=+last[4],d=+last[5];if(!d)return null;return{v:n/d,n,d,text:`${n}/${d}`}}
  return{v:+last[6],text:last[6]};
}
if(typeof module!=='undefined')module.exports={GEN,TYPES,makeRound,parseAnswer,normalizeSpeech,sayExpr};
