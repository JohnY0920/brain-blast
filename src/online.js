/* Online battles between real players.
   Transport: Supabase Realtime (broadcast + presence on public channels). No database tables.
   Test transport: add ?bbnet=local to the URL and two tabs of the same browser talk over BroadcastChannel.
   Rounds run in lockstep: both players send {ok, ch} for each round, and both run the same rules engine
   with the same seeded random numbers, so both screens agree without a server. */
const NET_CFG={url:'https://cozyijdtyqnwmeogipys.supabase.co',key:'sb_publishable_wL7K0c9qnGEEnntv88Ot5A_axGZXHqq',lobby:'bb-lobby-v1'};
const netLocal=/[?&]bbnet=local\b/.test(location.search);
let netClient=null;
/* cloud calls give up after NET_TIMEOUT ms, so a slow or blocked connection (e.g. some networks in mainland China) never
   leaves the app waiting; the game itself keeps working from this device */
const NET_TIMEOUT=10000;
function netFetch(u,o={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),NET_TIMEOUT);if(o.signal){if(o.signal.aborted)c.abort();else o.signal.addEventListener('abort',()=>c.abort())}
  return fetch(u,Object.assign({},o,{signal:c.signal})).finally(()=>clearTimeout(t))}
function netLoadLib(){return new Promise((ok,bad)=>{if(window.supabase)return ok();const s=document.createElement('script');s.src='/vendor/supabase.js';s.onload=ok;s.onerror=()=>bad(new Error('load'));document.head.appendChild(s)})}
async function netReady(){if(netLocal)return true;await netLoadLib();
  if(!netClient)netClient=await sbGet();return true}
const netId=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);

/* A channel with presence (who is here) and messages. h.peers(list of presence metas, mine included), h.msg(payload),
   h.state('ok'|'error'|'closed'). The handlers can be swapped later (the battle takes over the room's channel). */
function netChannel(name,meta,h){const onPeers=l=>h.peers&&h.peers(l),onMsg=p=>h.msg&&h.msg(p),onState=s=>h.state&&h.state(s);
  if(netLocal){const bc=new BroadcastChannel('bbnet-'+name),peers=new Map();let alive=true;
    const emit=()=>{const now=Date.now();for(const [k,v] of peers)if(now-v.seen>3500)peers.delete(k);onPeers([meta,...[...peers.values()].map(v=>v.meta)])};
    const hb=()=>{if(alive)bc.postMessage({t:'hb',meta})};
    bc.onmessage=e=>{const d=e.data;if(d.t==='hb'){const had=peers.has(d.meta.id);peers.set(d.meta.id,{meta:d.meta,seen:Date.now()});if(!had){hb();emit()}}
      else if(d.t==='bye'){peers.delete(d.id);emit()}else if(d.t==='m')onMsg(d.p)};
    const iv=setInterval(()=>{hb();emit()},1000);setTimeout(()=>{onState('ok');hb();emit()},50);
    /* tests: ?bbloss=0.3 drops that share of game messages and delays the rest by up to 300 ms, like a bad connection */
    const loss=Number(new URLSearchParams(location.search).get('bbloss'))||0;
    return{send:p=>{if(loss&&Math.random()<loss)return;loss?setTimeout(()=>alive&&bc.postMessage({t:'m',p}),Math.random()*300):bc.postMessage({t:'m',p})},track:m=>{meta=m;hb();emit()},leave:()=>{alive=false;clearInterval(iv);bc.postMessage({t:'bye',id:meta.id});bc.close()}}}
  const ch=netClient.channel(name,{config:{presence:{key:meta.id},broadcast:{self:false}}});let left=false,done=null;
  ch.on('presence',{event:'sync'},()=>{const st=ch.presenceState();onPeers(Object.values(st).map(a=>a[0]).filter(Boolean))});
  ch.on('broadcast',{event:'m'},({payload})=>onMsg(payload));
  ch.subscribe(status=>{if(left)return;if(status==='SUBSCRIBED'){ch.track(meta);onState('ok')}else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')onState('error');else if(status==='CLOSED')onState('closed')});
  const w={send:p=>{if(!left)ch.send({type:'broadcast',event:'m',payload:p})},track:m=>{meta=m;if(!left)ch.track(m)},
    leave:()=>{if(done)return done;left=true;if(netOpen.get(name)===w)netOpen.delete(name);
      done=(async()=>{try{await ch.untrack()}catch(e){}try{await netClient.removeChannel(ch)}catch(e){}})();return done}};
  netOpen.set(name,w);return w}
/* supabase-js hands back the existing channel object when a topic is still registered, so a channel must be fully
   removed before the same topic (the lobby) is joined again; otherwise a late leave() kills the new subscription. */
const netOpen=new Map();
async function netFresh(name){if(netLocal)return;const old=netOpen.get(name);if(old)await old.leave();
  for(const c of netClient.getChannels())if(c.topic==='realtime:'+name){try{await netClient.removeChannel(c)}catch(e){}}}

/* Find an opponent.
   mode 'random': everyone waiting in the lobby is paired in order of arrival.
   mode 'host': make a 4-digit room code; mode 'join': enter one.
   cb.status(key), cb.code(code), cb.matched({room, host, opp}), cb.fail(key). Returns {cancel}. */
function netFind(mode,me,cb,code){let done=false,lobby=null,room=null,waitT=null,pair=null;const id=me.id;
  const stop=()=>{done=true;clearTimeout(waitT);lobby&&lobby.leave();room&&room.leave()};
  /* Random matches stay in the lobby channel (no channel switching): the two players re-mark their presence with a
     shared room id, and their game messages carry that id so other pairs in the lobby ignore them. */
  const joinLobby=()=>{const h={};h.state=st=>{if(st==='error')cb.fail('net')};
    h.peers=list=>{if(done)return;cb.count&&cb.count(list.filter(p=>p.want==='random'||p.want==='pair').length);
      if(pair){const o=list.find(p=>p.id===pair.opp.id&&p.room===pair.room);if(o){done=true;clearTimeout(waitT);
          const lob=lobby,rm=pair.room,hh={};lobby=null;h.peers=l=>hh.peers&&hh.peers(l);h.msg=p=>{if(p&&p.room===rm&&hh.msg)hh.msg(p)};h.state=s=>hh.state&&hh.state(s);
          cb.matched({room:rm,host:pair.host,opp:o,h:hh,chan:{send:p=>lob.send({...p,room:rm}),leave:()=>lob.leave()}})}return}
      const inv=list.find(p=>p.id!==id&&p.want==='pair'&&typeof p.room==='string'&&p.room.split('-').slice(2).includes(id));
      if(inv){pair={opp:inv,host:inv.room.startsWith('bb-r-'+id+'-'),room:inv.room};cb.status('joining');lobby.track({...me,want:'pair',room:pair.room});
        waitT=setTimeout(()=>{if(done||!pair)return;pair=null;cb.status('searching');(me.t=Date.now(),lobby.track({...me,want:'random'}))},10000);return}
      const w=list.filter(p=>p.want==='random').sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1)),i=w.findIndex(p=>p.id===id);if(i<0)return;
      const o=w[i^1];if(!o)return;const host=i%2===0,hs=host?me:o,g=host?o:me;pair={opp:o,host,room:`bb-r-${hs.id}-${g.id}-${hs.t}`};cb.status('joining');
      lobby.track({...me,want:'pair',room:pair.room});
      waitT=setTimeout(()=>{if(done||!pair)return;pair=null;cb.status('searching');(me.t=Date.now(),lobby.track({...me,want:'random'}))},10000)};
    netFresh(NET_CFG.lobby).then(()=>{if(!done)lobby=netChannel(NET_CFG.lobby,{...me,want:'random'},h)})};
  netReady().then(async()=>{if(done)return;
    if(mode==='random'){cb.status('searching');joinLobby();return}
    const c=mode==='host'?String(1000+Math.floor(Math.random()*9000)):String(code||'').trim();if(!/^\d{4}$/.test(c)){cb.fail('code');return}
    if(mode==='host')cb.code(c);cb.status(mode==='host'?'waitingFriend':'joining');
    const name='bb-code-'+c,h={};await netFresh(name);if(done)return;h.peers=list=>{if(done)return;const ps=list.slice().sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));
        if(ps.length>2&&ps.findIndex(p=>p.id===id)>1){stop();cb.fail('full');return}
        if(ps.length>=2){const i=ps.findIndex(p=>p.id===id);if(i>1)return;done=true;clearTimeout(waitT);const r=room;room=null;cb.matched({room:name+'-'+ps[0].id,host:i===0,opp:ps[i===0?1:0],chan:r,h})}};
    h.state=st=>{if(st==='error')cb.fail('net')};room=netChannel(name,me,h);
    if(mode==='join')waitT=setTimeout(()=>{if(!done){stop();cb.fail('nobody')}},12000)}).catch(()=>cb.fail('net'));
  return{cancel:stop}}

/* Seeded random numbers, the same on both screens for a given room and round. */
function netRng(room,round){let h=2166136261;for(const c of room+'#'+round){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}let a=h>>>0;
  return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
