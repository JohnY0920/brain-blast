/* Old browsers (iOS/iPadOS 12-13 Safari): small polyfills, loaded before every other script. Newer syntax (?. ?? and the
   like) is lowered at build time by esbuild (build.mjs, target safari12); this file only adds missing built-ins.
   If a script still fails, a box shows the error instead of a blank page (see docs/compat.md). */
(function(){
  if(!String.prototype.matchAll)String.prototype.matchAll=function(re){
    var flags=re.flags||((re.global?'g':'')+(re.ignoreCase?'i':'')+(re.multiline?'m':'')+(re.unicode?'u':'')+(re.sticky?'y':'')),r=new RegExp(re.source,flags.indexOf('g')<0?flags+'g':flags),s=String(this),out=[],m;
    while((m=r.exec(s))!==null){out.push(m);if(m[0]==='')r.lastIndex++}return out[Symbol.iterator]()};
  if(!Object.fromEntries)Object.fromEntries=function(it){var o={};Array.from(it).forEach(function(p){o[p[0]]=p[1]});return o};
  if(typeof globalThis==='undefined')window.globalThis=window;
  if(!Array.prototype.flat)Array.prototype.flat=function(d){d=d===undefined?1:d;return this.reduce(function(a,x){return a.concat(Array.isArray(x)&&d>0?x.flat(d-1):x)},[])};
  if(!Array.prototype.flatMap)Array.prototype.flatMap=function(f,t){return this.map(f,t).flat()};
  if(!Promise.allSettled)Promise.allSettled=function(ps){return Promise.all(Array.from(ps).map(function(p){return Promise.resolve(p).then(function(v){return{status:'fulfilled',value:v}},function(e){return{status:'rejected',reason:e}})}))};
  if(!window.ResizeObserver)window.ResizeObserver=function(cb){this.observe=function(){var f=function(){cb([])};window.addEventListener('resize',f);setTimeout(f,0)};this.unobserve=this.disconnect=function(){}};
  /* pointer events (Safari 13+): turn touches into pointerdown/move/up/cancel on the touched element */
  if(!window.PointerEvent){
    var fire=function(type,t,src){var ev=document.createEvent('Event');ev.initEvent(type,true,true);
      ev.clientX=t.clientX;ev.clientY=t.clientY;ev.pageX=t.pageX;ev.pageY=t.pageY;ev.pointerId=t.identifier;ev.pointerType='touch';ev.isPrimary=true;ev.button=0;ev.buttons=type==='pointerup'||type==='pointercancel'?0:1;
      var tgt=t.target&&t.target.nodeType===1?t.target:src.target;if(!tgt.dispatchEvent(ev))src.preventDefault()};
    var map={touchstart:'pointerdown',touchmove:'pointermove',touchend:'pointerup',touchcancel:'pointercancel'};
    Object.keys(map).forEach(function(k){document.addEventListener(k,function(e){for(var i=0;i<e.changedTouches.length;i++)fire(map[k],e.changedTouches[i],e)},{capture:true,passive:k!=='touchmove'})});
    if(window.Element&&!Element.prototype.setPointerCapture){Element.prototype.setPointerCapture=function(){};Element.prototype.releasePointerCapture=function(){}}
  }
  /* blank-page guard: remember script errors; if the home screen did not build, show them (and the browser) */
  var errs=[];window.addEventListener('error',function(e){errs.push((e.message||'error')+(e.filename?' @ '+String(e.filename).split('/').pop().split('?')[0]+':'+e.lineno:''))});
  window.addEventListener('load',function(){setTimeout(function(){
    var s=document.getElementById('subjects');if(!s||s.children.length||!errs.length)return;
    var zh=/^zh/i.test(navigator.language||'')||(function(){try{return localStorage.getItem('mq_lang')==='"zh"'}catch(x){return false}})();
    var d=document.createElement('div');d.id='compatErr';
    d.setAttribute('style','position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;background:#fff3bf;color:#5c3c00;border:2px solid #f08c00;border-radius:14px;padding:14px;font:15px/1.45 system-ui,sans-serif');
    d.textContent=(zh?'这个浏览器没能运行 Brain Blast。请截图发给我们：':'This browser could not run Brain Blast. Please send us a screenshot of this box: ')+errs.slice(0,3).join(' | ')+' — '+navigator.userAgent;
    document.body.appendChild(d)},1500)});
})();
