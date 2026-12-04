/* Online battles between real players.
   Transport: Supabase Realtime (broadcast + presence on public channels). No database tables.
   Test transport: add ?bbnet=local to the URL and two tabs of the same browser talk over BroadcastChannel.
   Rounds run in lockstep: both players send {ok, ch} for each round, and both run the same rules engine
   with the same seeded random numbers, so both screens agree without a server. */
const NET_CFG={url:'https://cozyijdtyqnwmeogipys.supabase.co',key:'sb_publishable_wL7K0c9qnGEEnntv88Ot5A_axGZXHqq',lobby:'bb-lobby-v1'};
const netLocal=/[?&]bbnet=local\b/.test(location.search);
let netClient=null;
function netLoadLib(){return new Promise((ok,bad)=>{if(window.supabase)return ok();const s=document.createElement('script');s.src='/vendor/supabase.js';s.onload=ok;s.onerror=()=>bad(new Error('load'));document.head.appendChild(s)})}
async function netReady(){if(netLocal)return true;await netLoadLib();
  if(!netClient)netClient=window.supabase.createClient(NET_CFG.url,NET_CFG.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:20}}});return true}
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
    return{send:p=>bc.postMessage({t:'m',p}),leave:()=>{alive=false;clearInterval(iv);bc.postMessage({t:'bye',id:meta.id});bc.close()}}}
  const ch=netClient.channel(name,{config:{presence:{key:meta.id},broadcast:{self:false}}});let left=false;
  ch.on('presence',{event:'sync'},()=>{const st=ch.presenceState();onPeers(Object.values(st).map(a=>a[0]).filter(Boolean))});
  ch.on('broadcast',{event:'m'},({payload})=>onMsg(payload));
  ch.subscribe(status=>{if(left)return;if(status==='SUBSCRIBED'){ch.track(meta);onState('ok')}else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')onState('error');else if(status==='CLOSED')onState('closed')});
  return{send:p=>ch.send({type:'broadcast',event:'m',payload:p}),leave:()=>{left=true;try{ch.untrack();netClient.removeChannel(ch)}catch(e){}}}}

/* Find an opponent.
   mode 'random': everyone waiting in the lobby is paired in order of arrival.
   mode 'host': make a 4-digit room code; mode 'join': enter one.
   cb.status(key), cb.code(code), cb.matched({room, host, opp}), cb.fail(key). Returns {cancel}. */
function netFind(mode,me,cb,code){let done=false,lobby=null,room=null,waitT=null;const id=me.id;
  const stop=()=>{done=true;clearTimeout(waitT);lobby&&lobby.leave();room&&room.leave()};
  const enterRoom=(name,host,expectId)=>{if(room)return;lobby&&lobby.leave();lobby=null;cb.status('joining');const h={};
    h.peers=list=>{if(done)return;const opp=list.find(p=>p.id!==id&&(!expectId||p.id===expectId));
        if(opp){done=true;clearTimeout(waitT);const r=room;room=null;cb.matched({room:name,host,opp,chan:r,h})}};h.state=st=>{if(st==='error')cb.fail('net')};
    room=netChannel(name,me,h);
    if(expectId)waitT=setTimeout(()=>{if(done)return;room.leave();room=null;cb.status('searching');joinLobby()},8000)};
  const joinLobby=()=>{lobby=netChannel(NET_CFG.lobby,me,{peers:list=>{if(done||room)return;
      const w=list.filter(p=>p.want==='random').sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1)),i=w.findIndex(p=>p.id===id);if(i<0)return;
      const o=w[i^1];if(!o)return;const host=i%2===0,hs=host?me:o,g=host?o:me;enterRoom(`bb-r-${hs.id}-${g.id}`,host,o.id)},state:st=>{if(st==='error')cb.fail('net')}})};
  netReady().then(()=>{if(done)return;
    if(mode==='random'){me.want='random';cb.status('searching');joinLobby();return}
    const c=mode==='host'?String(1000+Math.floor(Math.random()*9000)):String(code||'').trim();if(!/^\d{4}$/.test(c)){cb.fail('code');return}
    if(mode==='host')cb.code(c);cb.status(mode==='host'?'waitingFriend':'joining');
    const name='bb-code-'+c,h={};h.peers=list=>{if(done)return;const ps=list.slice().sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));
        if(ps.length>2&&ps.findIndex(p=>p.id===id)>1){stop();cb.fail('full');return}
        if(ps.length>=2){const i=ps.findIndex(p=>p.id===id);if(i>1)return;done=true;clearTimeout(waitT);const r=room;room=null;cb.matched({room:name+'-'+ps[0].id,host:i===0,opp:ps[i===0?1:0],chan:r,h})}};
    h.state=st=>{if(st==='error')cb.fail('net')};room=netChannel(name,me,h);
    if(mode==='join')waitT=setTimeout(()=>{if(!done){stop();cb.fail('nobody')}},12000)}).catch(()=>cb.fail('net'));
  return{cancel:stop}}

/* Seeded random numbers, the same on both screens for a given room and round. */
function netRng(room,round){let h=2166136261;for(const c of room+'#'+round){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}let a=h>>>0;
  return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
