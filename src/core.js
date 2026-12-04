/* ---------- Math Quest core: question generators + spoken-answer parser ---------- */
var QLANG='en';const qz=(en,zh)=>QLANG==='zh'?zh:en;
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
const fwz=(n,d)=>`${d}分之${n}`;
function sayExprZh(s){
  return String(s).replace(/(\d),(?=\d{3})/g,'$1')
    .replace(/\((−[\d.\/]+)\)/g,' $1 ')
    .replace(/(\d+)\/(\d+)/g,(m,n,d)=>fwz(+n,+d))
    .replace(/(^|[\s(（])−(?=\d)/g,'$1负')
    .replace(/−/g,' 减 ').replace(/×/g,' 乘 ').replace(/÷/g,' 除以 ')
    .replace(/\+/g,' 加 ').replace(/=/g,' 等于 ').replace(/²/g,' 的平方').replace(/√/g,'根号')
    .replace(/[()]/g,' ').replace(/\s+/g,' ').trim();
}
const sayX=s=>QLANG==='zh'?sayExprZh(s):sayExpr(s);
function placeParts(b){const s=String(Math.abs(b));const out=[];for(let i=0;i<s.length;i++){const v=+s[i]*10**(s.length-1-i);if(v)out.push(v)}return out.length?out:[0]}
function splitSteps(a,b,op){
  const parts=placeParts(b),st=[],sym=op==='+'?'+':'−';let s=a;
  if(parts.length>1)st.push(qz(`Break ${N(b)} into ${parts.map(N).join(' + ')}.`,`把 ${N(b)} 拆成 ${parts.map(N).join(' + ')}。`));
  for(const p of parts){const n=op==='+'?s+p:s-p;st.push(`${N(s)} ${sym} ${N(p)} = ${N(n)}`);s=n}
  st.push(qz(`So ${N(a)} ${sym} ${N(b)} = ${N(s)}.`,`所以 ${N(a)} ${sym} ${N(b)} = ${N(s)}。`));return st;
}
const mk=(q,ans,steps,x={})=>({q,ans:fix(ans),steps,ansText:x.ansText||N(ans),say:x.say||qz(`What is ${sayExpr(q)}?`,`${sayExprZh(q)} 等于多少？`),sayAns:x.sayAns||sayX(x.ansText||N(ans))});
function fracAns(n,d){const[a,b]=simp(n,d);if(b===1)return{t:String(a),s:String(a)};const sf=QLANG==='zh'?fwz(a,b):fw(a,b);
  if(a>b)return{t:qz(`${a}/${b} (or ${Math.floor(a/b)} ${a%b}/${b})`,`${a}/${b}（或 ${Math.floor(a/b)} 又 ${a%b}/${b}）`),s:sf};return{t:`${a}/${b}`,s:sf}}
function simpNote(n,d){const[a,b]=simp(n,d),o=[];
  if(b===1)o.push(qz(`That is a whole number: ${a}.`,`这是一个整数：${a}。`));else if(a!==n)o.push(qz(`Simplify: ${n}/${d} = ${a}/${b}.`,`约分：${n}/${d} = ${a}/${b}。`));
  if(b!==1&&a>b)o.push(qz(`As a mixed number: ${Math.floor(a/b)} and ${a%b}/${b}.`,`写成带分数：${Math.floor(a/b)} 又 ${a%b}/${b}。`));return o}
function mkFrac(q,n,d,steps){const f=fracAns(n,d);return mk(q,n/d,steps,{ansText:f.t,sayAns:f.s})}

function mulSteps(a,b){
  const x=Math.max(a,b),y=Math.min(a,b);
  if(a%10===0&&b%10===0&&a>=10&&b>=10){const p=a/10,q=b/10;return[qz(`Take off the zeros: ${p} × ${q} = ${p*q}.`,`先去掉末尾的 0：${p} × ${q} = ${p*q}。`),qz(`Put both zeros back: ${N(a*b)}.`,`再把两个 0 补回去：${N(a*b)}。`)]}
  if(x<=12){
    if(y===1)return[qz(`Anything times 1 stays the same: ${x}.`,`任何数乘 1 都不变：${x}。`)];
    const has=k=>x===k||y===k,oth=k=>x===k?y:x;
    if(has(10)){const o=oth(10);return[qz(`Times 10: just put a zero on the end of ${o}.`,`乘 10：在 ${o} 后面加一个 0。`),`${o} × 10 = ${o*10}`]}
    if(has(2)){const o=oth(2);return[qz(`Times 2 means double: ${o} + ${o} = ${o*2}.`,`乘 2 就是加倍：${o} + ${o} = ${o*2}。`)]}
    if(has(5)){const o=oth(5);return[...qz([`${o} × 10 = ${o*10}.`,`Times 5 is half of that: ${o*5}.`],[`${o} × 10 = ${o*10}。`,`乘 5 就是它的一半：${o*5}。`])]}
    if(has(9)){const o=oth(9);return qz([`${o} × 10 = ${o*10}.`,`Take away one ${o}: ${o*10} − ${o} = ${o*9}.`],[`${o} × 10 = ${o*10}。`,`再减去一个 ${o}：${o*10} − ${o} = ${o*9}。`])}
    if(has(4)){const o=oth(4);return qz([`Times 4 means double, then double again.`,`${o} doubled is ${o*2}. Doubled again is ${o*4}.`],[`乘 4 就是加倍，再加倍。`,`${o} 加倍是 ${o*2}，再加倍是 ${o*4}。`])}
    if(y===3)return[qz(`3 groups of ${x}: ${x} + ${x} + ${x} = ${x*3}.`,`3 个 ${x}：${x} + ${x} + ${x} = ${x*3}。`)];
    return qz([`Split ${y} into 5 + ${y-5}.`,`${x} × 5 = ${x*5}, and ${x} × ${y-5} = ${x*(y-5)}.`,`${x*5} + ${x*(y-5)} = ${x*y}.`],[`把 ${y} 拆成 5 + ${y-5}。`,`${x} × 5 = ${x*5}，${x} × ${y-5} = ${x*(y-5)}。`,`${x*5} + ${x*(y-5)} = ${x*y}。`]);
  }
  if(y<=9){const parts=placeParts(x);if(parts.length===1)return[`${N(x)} × ${y} = ${N(x*y)}`];
    const pr=parts.map(p=>p*y);
    return[qz(`Break ${N(x)} into ${parts.map(N).join(' + ')}.`,`把 ${N(x)} 拆成 ${parts.map(N).join(' + ')}。`),...parts.map((p,i)=>`${N(p)} × ${y} = ${N(pr[i])}`),qz(`Add them up: ${pr.map(N).join(' + ')} = ${N(x*y)}.`,`加起来：${pr.map(N).join(' + ')} = ${N(x*y)}。`)]}
  const t=Math.floor(y/10)*10,o=y%10,st=[];
  if(o){st.push(qz(`Split ${y} into ${t} + ${o}.`,`把 ${y} 拆成 ${t} + ${o}。`))}
  st.push(`${N(x)} × ${t} = ${N(x*t)}`);
  if(o){st.push(`${N(x)} × ${o} = ${N(x*o)}`);st.push(qz(`Add: ${N(x*t)} + ${N(x*o)} = ${N(x*y)}.`,`相加：${N(x*t)} + ${N(x*o)} = ${N(x*y)}。`))}
  return st;
}
function divSteps(a,d,q){
  if(q<=12)return qz([`Think: ${d} × what = ${N(a)}?`,`${d} × ${q} = ${N(a)}, so the answer is ${q}.`],[`想一想：${d} × 几 = ${N(a)}？`,`${d} × ${q} = ${N(a)}，所以答案是 ${q}。`]);
  const T=Math.floor(q/10)*10,o=q-T;
  if(!o)return qz([`${d} × ${T/10} = ${N(d*T/10)}, so ${d} × ${T} = ${N(a)}.`,`The answer is ${q}.`],[`${d} × ${T/10} = ${N(d*T/10)}，所以 ${d} × ${T} = ${N(a)}。`,`答案是 ${q}。`]);
  return[qz(`Split ${N(a)} into ${N(d*T)} + ${N(d*o)}.`,`把 ${N(a)} 拆成 ${N(d*T)} + ${N(d*o)}。`),`${N(d*T)} ÷ ${d} = ${T}`,`${N(d*o)} ÷ ${d} = ${o}`,`${T} + ${o} = ${q}`];
}

const GEN={
  add(g){let a,b;
    if(g<=1){a=R(1,10);b=R(1,10)}else if(g===2){a=R(10,79);b=R(10,99-a)}
    else if(g===3){a=R(100,499);b=R(100,499)}else if(g===4){a=R(100,999);b=R(100,999)}
    else if(g===5){a=R(1000,4999);b=R(100,999)}else if(g<=8){a=R(1000,9999);b=R(1000,4999)}else{a=R(10000,99999);b=R(1000,9999)}
    const st=g<=1?[qz(`Start at ${Math.max(a,b)} and count up ${Math.min(a,b)} more.`,`从 ${Math.max(a,b)} 开始，再往上数 ${Math.min(a,b)}。`),`${a} + ${b} = ${a+b}`]:splitSteps(a,b,'+');
    return mk(`${N(a)} + ${N(b)}`,a+b,st)},
  sub(g){let a,b;
    if(g<=1){a=R(5,20);b=R(1,a)}else if(g===2){a=R(30,99);b=R(10,a-5)}
    else if(g===3){a=R(300,999);b=R(100,a-50)}else if(g===4){a=R(400,999);b=R(100,a-1)}
    else if(g===5){a=R(1000,9999);b=R(100,999)}else if(g<=8){a=R(2000,9999);b=R(1000,a-1)}else{a=R(10000,99999);b=R(1000,9999)}
    const st=g<=1?[qz(`Start at ${a} and count back ${b}.`,`从 ${a} 开始，往回数 ${b}。`),`${a} − ${b} = ${a-b}`]:splitSteps(a,b,'-');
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
        return mkFrac(`${a}/${d} + ${b}/${d}`,c,d,[qz(`The bottom numbers are the same, so just add the tops: ${a} + ${b} = ${c}.`,`分母相同，只把分子相加：${a} + ${b} = ${c}。`),qz(`That makes ${c}/${d}.`,`结果是 ${c}/${d}。`),...simpNote(c,d)])}
      const a=R(2,d-1),b=R(1,a-1),c=a-b;
      return mkFrac(`${a}/${d} − ${b}/${d}`,c,d,[qz(`The bottom numbers are the same, so just subtract the tops: ${a} − ${b} = ${c}.`,`分母相同，只把分子相减：${a} − ${b} = ${c}。`),qz(`That makes ${c}/${d}.`,`结果是 ${c}/${d}。`),...simpNote(c,d)])}
    if(g<=4){const d=P([2,3,4,5,10]);let n;do{n=g<=3?1:R(1,d-1)}while(gcd(n,d)!==1);const T=d*R(2,10),x=T/d;
      return mk(qz(`${n}/${d} of ${T}`,`${T} 的 ${n}/${d}`),x*n,[qz(`Split ${T} into ${d} equal parts: ${T} ÷ ${d} = ${x}.`,`把 ${T} 平均分成 ${d} 份：${T} ÷ ${d} = ${x}。`),n===1?qz(`Take 1 part: ${x}.`,`取其中 1 份：${x}。`):qz(`Take ${n} of those parts: ${x} × ${n} = ${x*n}.`,`取其中 ${n} 份：${x} × ${n} = ${x*n}。`)],{say:qz(`What is ${fw(n,d)} of ${T}?`,`${T} 的 ${fwz(n,d)} 是多少？`)})}
    if(g===6){const d1=P([2,3,4,5]),k=P([2,3]),d2=d1*k,a=R(1,d1-1);let b=R(1,d2-1),plus=Math.random()<.5||a*k<=b;
      const c=plus?a*k+b:a*k-b,op=plus?'+':'−';
      return mkFrac(`${a}/${d1} ${op} ${b}/${d2}`,c,d2,[qz(`Make the bottoms the same. Multiply the top and bottom of ${a}/${d1} by ${k}: ${a}/${d1} = ${a*k}/${d2}.`,`先通分：${a}/${d1} 的分子分母都乘 ${k}，${a}/${d1} = ${a*k}/${d2}。`),`${a*k}/${d2} ${op} ${b}/${d2} = ${c}/${d2}`,...simpNote(c,d2)])}
    if(g===7){const b=R(2,6),d=R(2,6),a=R(1,b-1),c=R(1,d-1);
      return mkFrac(`${a}/${b} × ${c}/${d}`,a*c,b*d,[qz(`Multiply the tops: ${a} × ${c} = ${a*c}.`,`分子相乘：${a} × ${c} = ${a*c}。`),qz(`Multiply the bottoms: ${b} × ${d} = ${b*d}.`,`分母相乘：${b} × ${d} = ${b*d}。`),qz(`That makes ${a*c}/${b*d}.`,`结果是 ${a*c}/${b*d}。`),...simpNote(a*c,b*d)])}
    if(Math.random()<.5){const b=R(2,6),d=R(2,6),a=R(1,b-1),c=R(1,d-1);
      return mkFrac(`${a}/${b} ÷ ${c}/${d}`,a*d,b*c,[qz(`To divide by a fraction, flip it and multiply. ${c}/${d} flips to ${d}/${c}.`,`除以一个分数，等于乘它的倒数。${c}/${d} 的倒数是 ${d}/${c}。`),`${a}/${b} × ${d}/${c} = ${a*d}/${b*c}`,...simpNote(a*d,b*c)])}
    let d1,d2;do{d1=P([2,3,4,5]);d2=P([3,4,5,6,7])}while(d1===d2||gcd(d1,d2)!==1);
    const a=R(1,d1-1),b=R(1,d2-1),L=d1*d2,c=a*d2+b*d1;
    return mkFrac(`${a}/${d1} + ${b}/${d2}`,c,L,[qz(`Find a common bottom: ${d1} × ${d2} = ${L}.`,`找公分母：${d1} × ${d2} = ${L}。`),qz(`${a}/${d1} = ${a*d2}/${L}, and ${b}/${d2} = ${b*d1}/${L}.`,`${a}/${d1} = ${a*d2}/${L}，${b}/${d2} = ${b*d1}/${L}。`),qz(`${a*d2} + ${b*d1} = ${c}, so ${c}/${L}.`,`${a*d2} + ${b*d1} = ${c}，所以是 ${c}/${L}。`),...simpNote(c,L)])},
  dec(g){
    if(g>=9){const A=R(11,49),B=R(11,29),ans=fix(A*B/100);return mk(`${N(A/10)} \u00d7 ${N(B/10)}`,ans,[qz(`Ignore the points: ${A} \u00d7 ${B} = ${A*B}.`,`先不看小数点：${A} \u00d7 ${B} = ${A*B}。`),qz(`2 digits after the points in total, so ${N(ans)}.`,`两个数一共有 2 位小数，所以是 ${N(ans)}。`)])}
    const lineUp=(a,b,op)=>{const W=Math.trunc(b),F=fix(b-W),sym=op==='+'?'+':'−',st=[qz('Line up the decimal points.','小数点对齐。')];let s=a;
      if(W&&F)st.push(qz(`Break ${N(b)} into ${W} + ${N(F)}.`,`把 ${N(b)} 拆成 ${W} + ${N(F)}。`));
      for(const p of[W,F]){if(!p)continue;const n=fix(op==='+'?s+p:s-p);st.push(`${N(s)} ${sym} ${N(p)} = ${N(n)}`);s=n}
      return st};
    if(g<=5){let a,b;if(g<=4){a=R(11,99)/10;b=R(11,59)/10}else{a=R(101,999)/100;b=Math.random()<.5?R(11,99)/100:fix(R(1,5)+R(1,9)/10)}
      const plus=Math.random()<.5||a<=b,op=plus?'+':'-';
      return mk(`${N(a)} ${plus?'+':'−'} ${N(b)}`,plus?a+b:a-b,lineUp(a,b,op))}
    if(g===6){const A=Math.random()<.6?R(2,9):R(11,35),a=A/10,b=R(2,9),ans=fix(a*b);
      return mk(`${N(a)} × ${b}`,ans,[qz(`Ignore the decimal point: ${A} × ${b} = ${A*b}.`,`先不看小数点：${A} × ${b} = ${A*b}。`),qz(`${N(a)} has 1 digit after the point, so move the point back 1 place: ${N(ans)}.`,`${N(a)} 有 1 位小数，所以把小数点往左移 1 位：${N(ans)}。`)])}
    if(Math.random()<.6){const A=Math.random()<.5?R(2,9):R(11,25),B=R(2,9),ans=fix(A*B/100);
      return mk(`${N(A/10)} × ${N(B/10)}`,ans,[qz(`Ignore the decimal points: ${A} × ${B} = ${A*B}.`,`先不看小数点：${A} × ${B} = ${A*B}。`),qz(`There are 2 digits after the points in total, so move the point back 2 places: ${N(ans)}.`,`一共有 2 位小数，所以把小数点往左移 2 位：${N(ans)}。`)])}
    const n=R(3,20);if(Math.random()<.5)return mk(`${n} ÷ 0.5`,n*2,[qz(`How many halves fit in ${n}? Every whole has 2 halves.`,`${n} 里面有几个 0.5？每个 1 里有 2 个 0.5。`),`${n} × 2 = ${n*2}`]);
    return mk(`${n} ÷ 0.1`,n*10,[qz(`How many tenths fit in ${n}? Every whole has 10 tenths.`,`${n} 里面有几个 0.1？每个 1 里有 10 个 0.1。`),`${n} × 10 = ${n*10}`])},
  ooo(g){
    if(g<=5){if(Math.random()<.5){const a=R(2,20),b=R(2,9),c=R(2,9);
        return mk(`${a} + ${b} × ${c}`,a+b*c,[qz(`Multiply before you add: ${b} × ${c} = ${b*c}.`,`先乘后加：${b} × ${c} = ${b*c}。`),qz(`Then ${a} + ${b*c} = ${a+b*c}.`,`然后 ${a} + ${b*c} = ${a+b*c}。`)])}
      const a=R(2,9),b=R(2,9),c=a*b+R(1,20);
      return mk(`${c} − ${a} × ${b}`,c-a*b,[qz(`Multiply before you subtract: ${a} × ${b} = ${a*b}.`,`先乘后减：${a} × ${b} = ${a*b}。`),qz(`Then ${c} − ${a*b} = ${c-a*b}.`,`然后 ${c} − ${a*b} = ${c-a*b}。`)])}
    if(g===6){const a=R(2,9),b=R(2,9),c=R(2,5),d=R(1,10),m=(a+b)*c;
      return mk(`(${a} + ${b}) × ${c} − ${d}`,m-d,[qz(`Brackets first: ${a} + ${b} = ${a+b}.`,`先算括号：${a} + ${b} = ${a+b}。`),qz(`Then multiply: ${a+b} × ${c} = ${m}.`,`再乘：${a+b} × ${c} = ${m}。`),qz(`Then subtract: ${m} − ${d} = ${m-d}.`,`再减：${m} − ${d} = ${m-d}。`)])}
    if(g===7){let a,b,c,d;do{a=R(2,9);b=R(2,9);d=R(2,6);c=d*R(2,9)}while(a*b<c/d);
      return mk(`${a} × ${b} − ${c} ÷ ${d}`,a*b-c/d,[qz(`Do times and divide first, left to right.`,`先算乘除，从左到右。`),qz(`${a} × ${b} = ${a*b}, and ${c} ÷ ${d} = ${c/d}.`,`${a} × ${b} = ${a*b}，${c} ÷ ${d} = ${c/d}。`),qz(`Then ${a*b} − ${c/d} = ${a*b-c/d}.`,`然后 ${a*b} − ${c/d} = ${a*b-c/d}。`)])}
    if(Math.random()<.5){const a=R(1,20),b=R(2,6),c=R(2,4),s=b*b;
      return mk(`${a} + ${b}² × ${c}`,a+s*c,[qz(`Powers first: ${b}² = ${b} × ${b} = ${s}.`,`先算乘方：${b}² = ${b} × ${b} = ${s}。`),qz(`Then multiply: ${s} × ${c} = ${s*c}.`,`再乘：${s} × ${c} = ${s*c}。`),qz(`Then add: ${a} + ${s*c} = ${a+s*c}.`,`再加：${a} + ${s*c} = ${a+s*c}。`)])}
    const a=R(6,15),b=R(1,a-2),c=R(1,20),m=a-b;
    return mk(`(${a} − ${b})² + ${c}`,m*m+c,[qz(`Brackets first: ${a} − ${b} = ${m}.`,`先算括号：${a} − ${b} = ${m}。`),qz(`Then the power: ${m}² = ${m} × ${m} = ${m*m}.`,`再算乘方：${m}² = ${m} × ${m} = ${m*m}。`),qz(`Then add: ${m*m} + ${c} = ${m*m+c}.`,`再加：${m*m} + ${c} = ${m*m+c}。`)])},
  pct(g){
    if(g>=9){const p=P([12.5,15,35,45,75,120]),T=40*R(2,25),ans=T*p/100;return mk(qz(`${p}% of ${T}`,`${T} 的 ${p}%`),ans,[`${p}% = ${p/100}.`,`${T} \u00d7 ${p/100} = ${N(ans)}`,...(p===12.5?[qz('Shortcut: 12.5% is one eighth.','小窍门：12.5% 就是八分之一。')]:p===75?[qz('Shortcut: 75% is three quarters.','小窍门：75% 就是四分之三。')]:[])],{say:qz(`What is ${p} percent of ${T}?`,`${T} 的百分之 ${p} 是多少？`)})}
    if(g<=6){const p=P([10,25,50]);const T=p===10?R(2,20)*10:p===25?R(2,12)*4:R(2,25)*2,ans=T*p/100;
      const st=p===10?[qz(`10% means divide by 10.`,`10% 就是除以 10。`),`${T} ÷ 10 = ${ans}`]:p===25?qz([`25% is one quarter. Halve it, then halve again.`,`Half of ${T} is ${T/2}. Half of ${T/2} is ${ans}.`],[`25% 就是四分之一：先取一半，再取一半。`,`${T} 的一半是 ${T/2}，${T/2} 的一半是 ${ans}。`]):qz([`50% is one half.`,`Half of ${T} is ${ans}.`],[`50% 就是一半。`,`${T} 的一半是 ${ans}。`]);
      return mk(qz(`${p}% of ${T}`,`${T} 的 ${p}%`),ans,st,{say:qz(`What is ${p} percent of ${T}?`,`${T} 的百分之 ${p} 是多少？`)})}
    if(g===7){const p=5*R(1,19),T=20*R(1,10),ten=T/10,tens=Math.floor(p/10),five=p%10===5,ans=T*p/100,st=[qz(`10% of ${T} is ${ten}.`,`${T} 的 10% 是 ${ten}。`)];
      if(five)st.push(qz(`5% is half of that: ${N(ten/2)}.`,`5% 是它的一半：${N(ten/2)}。`));
      st.push(`${p}% = ${tens?`${tens} × 10%`:''}${tens&&five?' + ':''}${five?'5%':''}${qz(', so ','，所以 ')}${tens?`${tens} × ${ten}`:''}${tens&&five?' + ':''}${five?N(ten/2):''} = ${N(ans)}${qz('.','。')}`);
      return mk(qz(`${p}% of ${T}`,`${T} 的 ${p}%`),ans,st,{say:qz(`What is ${p} percent of ${T}?`,`${T} 的百分之 ${p} 是多少？`)})}
    const p=P([10,20,25,50]),T=20*R(2,10),x=T*p/100,up=Math.random()<.4,ans=up?T+x:T-x;
    const q=up?qz(`A $${T} bike goes up in price by ${p}%. What is the new price?`,`一辆 $${T} 的自行车涨价 ${p}%，新价格是多少？`):qz(`A $${T} game is ${p}% off. What is the sale price?`,`一个 $${T} 的游戏打折，便宜 ${p}%，现在卖多少钱？`);
    return mk(q,ans,[qz(`${p}% of ${T} is ${x}.`,`${T} 的 ${p}% 是 ${x}。`),up?qz(`Add it on: ${T} + ${x} = ${ans}.`,`加上去：${T} + ${x} = ${ans}。`):qz(`Take it off: ${T} − ${x} = ${ans}.`,`减掉：${T} − ${x} = ${ans}。`)],{say:q,ansText:`$${ans}`,sayAns:qz(`${ans} dollars`,`${ans} 元`)})},
  pow(g){const big=g>=9,a=big?R(26,99):R(11,25),sq=a*a;
    if(Math.random()<.5){const t=Math.floor(a/10)*10,o=a%10;return mk(`${a}\u00b2`,sq,o?[`${a}\u00b2 = (${t} + ${o})\u00b2.`,`${t}\u00b2 = ${N(t*t)}, 2 \u00d7 ${t} \u00d7 ${o} = ${2*t*o}, ${o}\u00b2 = ${o*o}.`,`${N(t*t)} + ${2*t*o} + ${o*o} = ${N(sq)}.`]:[qz(`${a/10}\u00b2 = ${(a/10)**2}, add two zeros: ${N(sq)}.`,`${a/10}\u00b2 = ${(a/10)**2}，后面加两个 0：${N(sq)}。`)],{say:qz(`What is ${a} squared?`,`${a} 的平方是多少？`)})}
    return mk(`\u221a${N(sq)}`,a,[qz(`Which number times itself makes ${N(sq)}?`,`哪个数乘它自己等于 ${N(sq)}？`),qz(`It ends in ${sq%10}, and ${Math.floor(a/10)*10}\u00b2 = ${N((Math.floor(a/10)*10)**2)} is close, so try ${a}: ${a} \u00d7 ${a} = ${N(sq)}.`,`个位是 ${sq%10}，而 ${Math.floor(a/10)*10}\u00b2 = ${N((Math.floor(a/10)*10)**2)} 很接近，所以试试 ${a}：${a} \u00d7 ${a} = ${N(sq)}。`)],{say:qz(`What is the square root of ${sq}?`,`${sq} 的平方根是多少？`)})},
  int(g){
    if(g>=9){const a=R(3,12),b=R(3,12),c=R(2,20);return mk(`(\u2212${a}) \u00d7 (\u2212${b}) \u2212 (\u2212${c})`,a*b+c,[qz(`Two negatives multiply to a positive: ${a} \u00d7 ${b} = ${a*b}.`,`负负得正：${a} \u00d7 ${b} = ${a*b}。`),qz(`Taking away a negative is adding: ${a*b} + ${c} = ${a*b+c}.`,`减去一个负数等于加上它：${a*b} + ${c} = ${a*b+c}。`)])}
    if(g<=7){if(Math.random()<.5){const a=R(1,12),b=R(1,15),ans=b-a;
        return mk(`−${a} + ${b}`,ans,b>a?qz([`Start at −${a} on the number line. Moving ${a} to the right gets you to 0.`,`You still have ${b-a} more to move, so you land on ${b-a}.`],[`在数轴上从 −${a} 出发，向右走 ${a} 格到 0。`,`还要再走 ${b-a} 格，所以停在 ${b-a}。`]):qz([`Start at −${a} on the number line and move ${b} to the right.`,`You land on ${N(ans)}.`],[`在数轴上从 −${a} 出发，向右走 ${b} 格。`,`停在 ${N(ans)}。`]))}
      const a=R(1,10),b=a+R(1,10);
      return mk(`${a} − ${b}`,a-b,[qz(`You are taking away more than you have, so the answer is below zero.`,`减去的比原来的多，所以答案小于 0。`),qz(`${b} − ${a} = ${b-a}, so the answer is −${b-a}.`,`${b} − ${a} = ${b-a}，所以答案是 −${b-a}。`)])}
    if(Math.random()<.6){const x=R(2,12),y=R(2,12),m=P(['-+','+-','--']),sx=m[0]==='-'?-1:1,sy=m[1]==='-'?-1:1,negs=(sx<0)+(sy<0);
      const rule=negs===1?qz('One negative sign makes the answer negative.','只有一个负号，答案是负数。'):qz('Two negatives make a positive.','负负得正。');
      if(Math.random()<.5){const ans=sx*x*sy*y;return mk(`${N(sx*x)} × ${NP(sy*y)}`,ans,[qz(`Ignore the signs first: ${x} × ${y} = ${x*y}.`,`先不看符号：${x} × ${y} = ${x*y}。`),rule,qz(`Answer: ${N(ans)}`,`答案：${N(ans)}`)])}
      const A=sx*x*y,ans=sx*x*sy;return mk(`${N(A)} ÷ ${NP(sy*y)}`,ans,[qz(`Ignore the signs first: ${x*y} ÷ ${y} = ${x}.`,`先不看符号：${x*y} ÷ ${y} = ${x}。`),rule,qz(`Answer: ${N(ans)}`,`答案：${N(ans)}`)])}
    if(Math.random()<.5){const a=R(1,15)*P([1,-1]),b=R(1,12);
      return mk(`${N(a)} − (−${b})`,a+b,[qz(`Taking away a negative is the same as adding.`,`减去一个负数，等于加上它。`),`${N(a)} + ${b} = ${N(a+b)}`])}
    const a=R(1,12),b=R(1,12);
    return mk(`−${a} − ${b}`,-a-b,[qz(`You start below zero and go even lower.`,`从 0 以下出发，再往下走。`),qz(`${a} + ${b} = ${a+b}, so the answer is −${a+b}.`,`${a} + ${b} = ${a+b}，所以答案是 −${a+b}。`)])}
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
if(typeof module!=='undefined')module.exports={GEN,TYPES,makeRound,parseAnswer,normalizeSpeech,sayExpr,sayExprZh,setQLang:l=>{QLANG=l}};
