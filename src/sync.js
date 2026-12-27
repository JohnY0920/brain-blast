/* Cloud save. A parent signs in with an email code (Supabase Auth, no password). All progress for that
   account is one JSON row in table bb_progress (row-level security: each account can read and write only its
   own row). Device-only settings (volume, language, mute, voice speed) stay on the device.
   Merging never loses records: rounds, battles and dungeon runs are joined by id, players by id (removed players are
   remembered so they do not come back), unlocked buddies are joined, the newer setting wins otherwise.
   Loaded after online.js (uses NET_CFG, netLoadLib). The app sets window.bbReloadData. */
const SYNC_KEYS=['mq_settings','mq_rounds','mq_battles','mq_dungeons','mq_prefs','mq_kid','mq_parent','mq_usage','mq_inv','mq_wrong','mq_adv','mq_wb','mq_custom'];
const SYNC_AUTH_KEY='bb-auth';
/* whose cloud data is on this device; data from another account is replaced, not merged, when someone signs in */
const SYNC_OWNER='bb_owner';
const syncOwner=()=>{try{return localStorage.getItem(SYNC_OWNER)||''}catch(e){return''}};
let sbc=null,syncUser=null,syncT=null,syncBusy=false,syncAgain=false,syncLast=0,syncErr='';
async function sbGet(){if(sbc)return sbc;await netLoadLib();
  sbc=window.supabase.createClient(NET_CFG.url,NET_CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:SYNC_AUTH_KEY},realtime:{params:{eventsPerSecond:20}},global:{fetch:netFetch}});
  sbc.auth.onAuthStateChange((ev,session)=>{const u=session&&session.user||null;const was=syncUser&&syncUser.id;syncUser=u;
    if(u&&u.id!==was)syncNow();syncUI()});
  return sbc}
const syncRead=k=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):undefined}catch(e){return undefined}};
const syncWrite=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const byId=(a,b,keep)=>{const m=new Map();for(const r of[...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])])if(r&&r.id!=null)m.set(String(r.id),r);return[...m.values()].sort((x,y)=>(Number(x.ts)||0)-(Number(y.ts)||0)).slice(-keep)};
/* remote first, local second: local wins where both have a value */
function syncMergeSettings(r,l){r=r&&typeof r==='object'?r:{};l=l&&typeof l==='object'?l:{};const o=Object.assign({},r,l);
  const removed=[...new Set([...(Array.isArray(r.removed)?r.removed:[]),...(Array.isArray(l.removed)?l.removed:[])])].slice(-50);o.removed=removed;
  const gm=new Map();for(const g of[...(Array.isArray(r.guests)?r.guests:[]),...(Array.isArray(l.guests)?l.guests:[])])if(g&&g.id&&!removed.includes(g.id))gm.set(g.id,g);o.guests=[...gm.values()].slice(0,8);
  const av={};for(const src of[r.avatars||{},l.avatars||{}])for(const k in src)if(Array.isArray(src[k]))av[k]=[...new Set([...(av[k]||[]),...src[k]])];o.avatars=av;
  o.reward=Object.assign({},r.reward||{},l.reward||{});const bt={};for(const src of[r.bonusTs||{},l.bonusTs||{}])for(const k in src)bt[k]=Math.max(Number(bt[k])||0,Number(src[k])||0);o.bonusTs=bt;return o}
function syncMergePrefs(r,l){r=r&&typeof r==='object'?r:{};l=l&&typeof l==='object'?l:{};const o={};for(const k of new Set([...Object.keys(r),...Object.keys(l)]))o[k]=Object.assign({},r[k]||{},l[k]||{});return o}
/* parent settings: the newer copy wins, extra time granted on either side is kept */
function syncMergeParent(r,l){r=r&&typeof r==='object'?r:{};l=l&&typeof l==='object'?l:{};const o=Object.assign({},(Number(r.ts)||0)>(Number(l.ts)||0)?r:l);
  const ex={};for(const src of[r.extra||{},l.extra||{}])for(const k in src){ex[k]=ex[k]||{};for(const d in src[k])ex[k][d]=Math.max(ex[k][d]||0,Number(src[k][d])||0)}o.extra=ex;return o}
/* play time: one bucket per device, per child, per day; the bigger copy of a day wins (each device only adds to its own) */
function syncMergeUsage(r,l){r=r&&typeof r==='object'?r:{};l=l&&typeof l==='object'?l:{};const o={};
  for(const src of[r,l])for(const dv in src){if(!src[dv]||typeof src[dv]!=='object')continue;o[dv]=o[dv]||{};
    for(const kid in src[dv]){o[dv][kid]=o[dv][kid]||{};for(const d in src[dv][kid]){const e=src[dv][kid][d],c=o[dv][kid][d];if(e&&(!c||(e.s||0)>(c.s||0)))o[dv][kid][d]=e}}}
  return o}
/* coins/items/xp and old mistakes: one record per child, the newer one wins */
function syncMergeKid(r,l){r=r&&typeof r==='object'?r:{};l=l&&typeof l==='object'?l:{};const o={};for(const src of[r,l])for(const k in src){const e=src[k];if(e&&typeof e==='object'&&(!o[k]||(Number(e.ts)||0)>(Number(o[k].ts)||0)))o[k]=e}return o}
function syncMerge(remote,local){remote=remote||{};local=local||{};return{
  mq_settings:syncMergeSettings(remote.mq_settings,local.mq_settings),
  mq_rounds:byId(remote.mq_rounds,local.mq_rounds,3000),mq_battles:byId(remote.mq_battles,local.mq_battles,2000),mq_dungeons:byId(remote.mq_dungeons,local.mq_dungeons,2000),
  mq_prefs:syncMergePrefs(remote.mq_prefs,local.mq_prefs),mq_kid:local.mq_kid||remote.mq_kid||'',
  mq_parent:syncMergeParent(remote.mq_parent,local.mq_parent),mq_usage:syncMergeUsage(remote.mq_usage,local.mq_usage),
  mq_inv:syncMergeKid(remote.mq_inv,local.mq_inv),mq_wrong:syncMergeKid(remote.mq_wrong,local.mq_wrong),mq_adv:syncMergeKid(remote.mq_adv,local.mq_adv),mq_wb:syncMergeKid(remote.mq_wb,local.mq_wb),mq_custom:syncMergeKid(remote.mq_custom,local.mq_custom)}}
const syncLocal=()=>{const o={};for(const k of SYNC_KEYS)o[k]=syncRead(k);return o};
/* pull the account's row, merge with this device, write both sides */
async function syncNow(){if(!syncUser)return;if(syncBusy){syncAgain=true;return}syncBusy=true;syncErr='';syncUI();
  try{const c=await sbGet();const {data,error}=await c.from('bb_progress').select('data').eq('user_id',syncUser.id).maybeSingle();if(error)throw error;
    const owner=syncOwner(),foreign=owner&&owner!==syncUser.id,remote=data&&data.data&&data.data.keys;
    const local=foreign?{}:syncLocal(),merged=foreign?Object.assign({},remote||{}):syncMerge(remote,local),cur=syncLocal();
    if(foreign)for(const k of SYNC_KEYS)if(!(k in merged))merged[k]=undefined;
    let changed=false;for(const k of SYNC_KEYS)if(JSON.stringify(merged[k])!==JSON.stringify(cur[k])){if(merged[k]===undefined){try{localStorage.removeItem(k)}catch(e){}}else syncWrite(k,merged[k]);changed=true}
    for(const k of SYNC_KEYS)if(merged[k]===undefined)delete merged[k];
    try{localStorage.setItem(SYNC_OWNER,syncUser.id)}catch(e){}
    if(changed&&foreign){syncBusy=false;await c.from('bb_progress').upsert({user_id:syncUser.id,data:{v:1,keys:merged},updated_at:new Date().toISOString()});location.reload();return}
    if(changed&&typeof window.bbReloadData==='function')window.bbReloadData();
    const up=await c.from('bb_progress').upsert({user_id:syncUser.id,data:{v:1,keys:merged},updated_at:new Date().toISOString()});if(up.error)throw up.error;
    try{localStorage.setItem(SYNC_OWNER,syncUser.id)}catch(e){}
    syncLast=Date.now()}catch(e){syncErr=String(e&&e.message||e).slice(0,140)}
  syncBusy=false;syncUI();if(syncAgain){syncAgain=false;syncSoon(500)}}
function syncSoon(ms=4000){if(!syncUser)return;clearTimeout(syncT);syncT=setTimeout(syncNow,ms)}
/* called by the app whenever it saves one of SYNC_KEYS */
window.bbSyncDirty=k=>{if(SYNC_KEYS.includes(k))syncSoon()};
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&syncUser&&syncT){clearTimeout(syncT);syncNow()}});
async function syncSendCode(email){const c=await sbGet();const {error}=await c.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(error)throw error}
async function syncVerify(email,token){const c=await sbGet();const {data,error}=await c.auth.verifyOtp({email,token,type:'email'});if(error)throw error;syncUser=data.user;await syncNow();return data.user}
/* sign out: save first, then remove this family's data from the device (it stays in the cloud and comes back on sign-in).
   If the save fails, stay signed in so nothing is lost. */
async function syncSignOut(){const c=await sbGet();await syncNow();if(syncErr)throw new Error(syncErr);await c.auth.signOut();syncUser=null;
  try{for(const k of SYNC_KEYS)localStorage.removeItem(k);localStorage.removeItem(SYNC_OWNER);localStorage.removeItem('bb_wb_live')}catch(e){}
  syncUI();location.reload()}
/* delete the family's data (parent area, behind the PIN). Signed in: delete the cloud account with bb_delete_me()
   (docs/supabase.sql; its row in bb_progress goes with it). If that function is not installed yet, delete the saved
   progress row instead and say so. Then sign out and wipe Brain Blast's data from this device (keys mq_*, bb_*).
   Returns 'account', 'data' (row only) or 'device' (was not signed in). */
function syncWipeDevice(){try{for(const k of Object.keys(localStorage))if(/^(mq_|bb_|bb-)/.test(k))localStorage.removeItem(k);localStorage.removeItem(SYNC_AUTH_KEY)}catch(e){}}
async function syncDeleteAccount(){clearTimeout(syncT);let how='device';
  if(syncUser){const c=await sbGet(),uid=syncUser.id;const r=await c.rpc('bb_delete_me');
    if(r&&!r.error)how='account';else{const d=await c.from('bb_progress').delete().eq('user_id',uid);if(d&&d.error)throw d.error;how='data'}
    syncUser=null;try{await c.auth.signOut()}catch(e){}}
  syncWipeDevice();return how}
/* the signed-in parent's session token, for /api/gen (AI practice topics); null when signed out */
window.bbAuthToken=async()=>{if(!syncUser)return null;try{const c=await sbGet();const {data}=await c.auth.getSession();return data&&data.session&&data.session.access_token||null}catch(e){return null}};
/* this family's membership row (docs/membership.sql), null if none, undefined while sign-in is still loading; throws when the cloud can't be reached */
window.bbRpc=async(fn,args)=>{if(!syncUser)throw new Error('sign_in');const c=await sbGet();const r=await c.rpc(fn,args||{});if(r.error)throw r.error;return r.data};
window.bbMembership=async()=>{if(!syncUser)return undefined;const c=await sbGet();const r=await c.rpc('bb_my_membership');if(r.error)throw r.error;const d=r.data;return Array.isArray(d)?d[0]||null:d||null};
/* on start: only load the library when this device has signed in before */
(async()=>{try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
  if(netLocal&&!window.supabase)return;let has=false;try{has=!!localStorage.getItem(SYNC_AUTH_KEY)}catch(e){}if(!has)return;
  try{const c=await sbGet();const {data}=await c.auth.getSession();syncUser=data&&data.session&&data.session.user||null;syncUI();if(syncUser)syncNow()}catch(e){}})();
window.bbSyncState=()=>({user:syncUser,busy:syncBusy,last:syncLast,err:syncErr});
function syncUI(){if(typeof window.bbSyncUI==='function')window.bbSyncUI(window.bbSyncState())}
