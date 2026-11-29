// Bernio Teacher privacy v3 — D1 binding DB and Cron Trigger * * * * *.
// Per-room capability tokens, no global password; no names or device metadata stored.
const ORIGINS=new Set(["https://bernio.cz","https://www.bernio.cz","https://berniocal.github.io"]);
const MAX_MINUTES=180;
const now=()=>Math.floor(Date.now()/1000);
const dayCZ=(t=Date.now())=>new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Prague",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(t));
const validCode=x=>typeof x==="string"&&/^[A-Z0-9]{3}$/.test(x);
const validAlias=x=>typeof x==="string"&&/^(?:[1-9]|[1-9][0-9])$/.test(x);
const validToken=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
async function hash(x){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(x))),b=>b.toString(16).padStart(2,"0")).join("");}
function bearer(req){const h=req.headers.get("Authorization")||"";return h.startsWith("Bearer ")&&validToken(h.slice(7))?h.slice(7):null;}
const reason=x=>["hidden","pagehide","offline","fullscreen","viewport","locked"].includes(x)?x:null;
const validPid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const prep=(db,sql,...args)=>db.prepare(sql).bind(...args);
const changes=r=>Number(r?.meta?.changes||0);
const SCHEMA=[
 "CREATE TABLE IF NOT EXISTS private3_codes (day TEXT NOT NULL,code TEXT NOT NULL,PRIMARY KEY(day,code))",
 "CREATE TABLE IF NOT EXISTS private3_rooms (day TEXT NOT NULL,code TEXT NOT NULL,created INTEGER NOT NULL,from_ts INTEGER NOT NULL,to_ts INTEGER NOT NULL,expires INTEGER NOT NULL,owner_hash TEXT NOT NULL,view_hash TEXT NOT NULL,join_hash TEXT NOT NULL,share_key TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(day,code))",
 "CREATE TABLE IF NOT EXISTS private3_aliases (day TEXT NOT NULL,code TEXT NOT NULL,alias TEXT NOT NULL,PRIMARY KEY(day,code,alias))",
 "CREATE TABLE IF NOT EXISTS private3_participants (pid TEXT PRIMARY KEY,day TEXT NOT NULL,code TEXT NOT NULL,alias TEXT NOT NULL,since_ts INTEGER NOT NULL,last_seen INTEGER NOT NULL,visible INTEGER NOT NULL DEFAULT 1,online INTEGER NOT NULL DEFAULT 1,locked INTEGER NOT NULL DEFAULT 0,violations INTEGER NOT NULL DEFAULT 0,last_reason TEXT,UNIQUE(day,code,alias))",
 "CREATE INDEX IF NOT EXISTS private3_part_room ON private3_participants(day,code)",
 "CREATE INDEX IF NOT EXISTS private3_room_exp ON private3_rooms(expires)"
];
async function initialize(db){await db.batch(SCHEMA.map(q=>db.prepare(q)));}
async function cleanup(db,t=now()){
 // D1 batch is transactional. Remove expired rooms and their participant/alias rows.
 await db.batch([
  prep(db,"DELETE FROM private3_participants WHERE NOT EXISTS (SELECT 1 FROM private3_rooms r WHERE r.day=private3_participants.day AND r.code=private3_participants.code AND r.expires>?)",t),
  prep(db,"DELETE FROM private3_aliases WHERE NOT EXISTS (SELECT 1 FROM private3_rooms r WHERE r.day=private3_aliases.day AND r.code=private3_aliases.code AND r.expires>?)",t),
  prep(db,"DELETE FROM private3_rooms WHERE expires<=?",t),
  prep(db,"DELETE FROM private3_codes WHERE day<?",dayCZ(t*1000))
 ]);
}
export default {
 async scheduled(controller,env,ctx){ctx.waitUntil((async()=>{await initialize(env.DB);await cleanup(env.DB);})());},
 async fetch(req,env){
  const u=new URL(req.url),path=u.pathname,method=req.method,origin=req.headers.get("Origin");
  const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Vary":"Origin","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"600"};
  if(ORIGINS.has(origin))headers["Access-Control-Allow-Origin"]=origin;
  const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers});
  const bad=(error,status=400)=>json({ok:false,error},status);
  if(origin&&!ORIGINS.has(origin))return bad("Origin not allowed",403);
  if(method==="OPTIONS")return new Response(null,{status:204,headers});
  if(path==="/api/health"&&method==="GET")return json({ok:true,privacyVersion:3,features:{addStudent:true}});

  if(!env.DB)return bad("Database unavailable",503);
  const db=env.DB,t=now(),today=dayCZ(t*1000);
  try{
   if(path==="/api/qr"&&method==="POST"){
    const b=await req.json().catch(()=>({})),code=b.code,day=b.day,from=b.fromTs,to=b.toTs;
    if(!validCode(code)||day!==today||b.type!=="START"||!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||to<=t||from<t-60||to<=from||to-from>300||dayCZ(from*1000)!==day||dayCZ(to*1000)!==day)return bad("Invalid START window (today, max 5 min)");
    const minutes=b.examMinutes;
    if(!Number.isInteger(minutes)||minutes<1||minutes>MAX_MINUTES||dayCZ((to+minutes*60)*1000)!==day)return bad("Invalid exam duration (1–180 min, same day)");
    const aliases=b.aliases;
    if(!Array.isArray(aliases)||aliases.length<1||aliases.length>99||aliases.some(x=>!validAlias(x))||new Set(aliases).size!==aliases.length)return bad("Invalid assigned student codes");
    const {ownerToken,viewToken,joinToken,shareKey}=b;
    if(![ownerToken,viewToken,joinToken,shareKey].every(validToken)||new Set([ownerToken,viewToken,joinToken,shareKey]).size!==4)return bad("Invalid room keys");
    const [ownerHash,viewHash,joinHash]=await Promise.all([ownerToken,viewToken,joinToken].map(hash));
    await initialize(db);
    try{
     const statements=[prep(db,"INSERT INTO private3_codes(day,code) VALUES (?,?)",day,code),prep(db,"INSERT INTO private3_rooms(day,code,created,from_ts,to_ts,expires,owner_hash,view_hash,join_hash,share_key) VALUES (?,?,?,?,?,?,?,?,?,?)",day,code,t,from,to,to+minutes*60,ownerHash,viewHash,joinHash,shareKey)];
     // 33 aliases per statement keeps D1 bound params <= 100.
     for(let i=0;i<aliases.length;i+=33){const chunk=aliases.slice(i,i+33);statements.push(prep(db,"INSERT INTO private3_aliases(day,code,alias) VALUES "+chunk.map(()=>"(?,?,?)").join(","),...chunk.flatMap(a=>[day,code,a])));}
     await db.batch(statements);
    }catch(e){if(/unique|constraint/i.test(String(e?.message||e)))return bad("Code already used today",409);throw e;}
    const inner={type:"START",code,day,ts:t,expSec:to-from,fromTs:from,toTs:to,privacyVersion:3,joinToken};
    return json({inner,expires:to+minutes*60,wrapped:{payload:JSON.stringify(inner)}});
   }
   if(path==="/api/aliases"&&method==="POST"){
    const b=await req.json().catch(()=>({})),code=b.code,alias=b.alias;
    if(!validCode(code)||b.day!==today||!validAlias(alias))return bad("Bad room or student number");
    const token=bearer(req);if(!token)return bad("Room owner key required",401);
    const keyHash=await hash(token);
    // Single SQL statement: authorize, enforce join window and avoid reopening closed rooms.
    const result=await prep(db,`INSERT OR IGNORE INTO private3_aliases(day,code,alias)
      SELECT day,code,? FROM private3_rooms WHERE day=? AND code=? AND owner_hash=? AND to_ts>=? AND expires>?`,alias,today,code,keyHash,t,t).run();
    if(!changes(result))return bad("Číslo již existuje, místnost není dostupná nebo platnost QR skončila.",409);
    return json({ok:true,alias});
   }
   if(path==="/api/join"&&method==="POST"){
    const b=await req.json().catch(()=>({})),code=b.code,alias=b.name??b.ident??b.nickname;
    if(!validCode(code)||!validAlias(alias)||!validToken(b.joinToken))return bad("Zadej přidělené číslo žáka 1–99.");
    const joinHash=await hash(b.joinToken);
    // Bound attempts per room, including rejected numbers; never log raw names or IP addresses.
    const attempt=await prep(db,"UPDATE private3_rooms SET attempts=attempts+1 WHERE day=? AND code=? AND join_hash=? AND from_ts<=? AND to_ts>=? AND expires>? AND attempts<300",today,code,joinHash,t,t,t).run();
    if(!changes(attempt))return bad("QR expired, invalid or join limit reached",403);
    const pid=crypto.randomUUID();
    try{
     const result=await prep(db,`INSERT INTO private3_participants(pid,day,code,alias,since_ts,last_seen)
       SELECT ?,r.day,r.code,a.alias,?,? FROM private3_rooms r JOIN private3_aliases a ON a.day=r.day AND a.code=r.code
       WHERE r.day=? AND r.code=? AND a.alias=? AND r.join_hash=? AND r.from_ts<=? AND r.to_ts>=? AND r.expires>?`,pid,t,t,today,code,alias,joinHash,t,t,t).run();
     if(!changes(result))return bad("Kód žáka nebo QR není platný",403);
    }catch(e){if(/unique|constraint/i.test(String(e?.message||e)))return bad("Kód žáka již byl použit",409);throw e;}
    return json({ok:true,pid});
   }
   if((path==="/api/event"||path==="/api/beat")&&method==="POST"){
    const b=await req.json().catch(()=>({})),code=b.code,pid=b.pid;
    if(!validCode(code)||!validPid(pid))return bad("Bad input");
    const isEvent=path==="/api/event",why=reason(b.reason)||reason(b.type);
    if(isEvent&&!why)return bad("Bad event");
    const visible=isEvent?!["hidden","pagehide"].includes(why):b.visible===true;
    const online=isEvent?why!=="offline":b.online===true;
    const locked=isEvent?["hidden","pagehide","offline","fullscreen","viewport","locked"].includes(why):b.locked===true;
    const result=await prep(db,`UPDATE private3_participants SET last_seen=?,visible=MIN(visible,?),online=MIN(online,?),locked=MAX(locked,?),violations=violations+?,last_reason=COALESCE(?,last_reason)
     WHERE pid=? AND code=? AND day=? AND EXISTS(SELECT 1 FROM private3_rooms r WHERE r.day=private3_participants.day AND r.code=private3_participants.code AND r.expires>?)`,t,+visible,+online,+locked,+(isEvent||locked||!visible||!online),why,pid,code,today,t).run();
    return changes(result)?json({ok:true}):bad("Participant not found or room closed",404);
   }
   if(path.startsWith("/api/room/")&&method==="GET"){
    const code=path.split("/").pop();if(!validCode(code))return bad("Bad code");
    const token=bearer(req);if(!token)return bad("Room key required",401);
    const keyHash=await hash(token);
    const room=await prep(db,"SELECT expires,share_key FROM private3_rooms WHERE day=? AND code=? AND expires>? AND (owner_hash=? OR view_hash=?)",today,code,t,keyHash,keyHash).first();
    if(!room)return bad("Room closed or not found",404);
    const {results}=await prep(db,`SELECT p.alias,p.since_ts,p.last_seen,p.visible,p.online,p.locked,p.violations,p.last_reason FROM private3_participants p JOIN private3_rooms r ON p.day=r.day AND p.code=r.code
     WHERE p.day=? AND p.code=? AND r.expires>? ORDER BY p.since_ts`,today,code,t).all();
    const assigned=await prep(db,"SELECT a.alias FROM private3_aliases a JOIN private3_rooms r ON a.day=r.day AND a.code=r.code WHERE a.day=? AND a.code=? AND r.expires>? ORDER BY CAST(a.alias AS INTEGER)",today,code,t).all();
    return json({ok:true,code,day:today,now:t,expires:room.expires,shareKey:room.share_key,aliases:assigned.results.map(a=>a.alias),participants:results.map(p=>({name:p.alias,since:p.since_ts,lastSeen:p.last_seen,visible:!!p.visible,online:!!p.online,locked:!!p.locked,violations:p.violations,lastReason:p.last_reason}))});
   }
   if(path==="/api/close"&&method==="POST"){
    const b=await req.json().catch(()=>({}));if(!validCode(b.code)||b.day!==today)return bad("Bad room");
    const token=bearer(req);if(!token)return bad("Room owner key required",401);
    const keyHash=await hash(token);
    const room=await prep(db,"SELECT code FROM private3_rooms WHERE day=? AND code=? AND owner_hash=?",today,b.code,keyHash).first();
    if(!room)return bad("Room closed or not found",404);
    // Code tombstone remains until next day; old QR cannot reopen the room.
    await db.batch([prep(db,"DELETE FROM private3_participants WHERE day=? AND code=?",today,b.code),prep(db,"DELETE FROM private3_aliases WHERE day=? AND code=?",today,b.code),prep(db,"DELETE FROM private3_rooms WHERE day=? AND code=? AND owner_hash=?",today,b.code,keyHash)]);
    return json({ok:true,closed:true});
   }
   return bad("Not found",404);
  }catch(_){return bad("Server error",500);}
 }
};
