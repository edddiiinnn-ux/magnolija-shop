// Android admin-only notifications. Device keys have no access to orders or messages.
const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const digest = async s => b64(await crypto.subtle.digest("SHA-256",enc.encode(s)));
const keyPattern = /^[a-f0-9]{64}$/;
const response = (data,status=200) => new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
async function tables(env){
 await env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS mobile_admin_devices (id TEXT PRIMARY KEY, fcm TEXT NOT NULL DEFAULT '', auth_version TEXT NOT NULL, expires INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS mobile_admin_events (seq INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, created INTEGER NOT NULL)")
 ]);
}
async function authVersion(env){
 const row=await env.DB.prepare("SELECT password_hash FROM admin_auth WHERE id=1").first();
 return row?.password_hash?digest(row.password_hash):"";
}
export async function registerMobile(request,env){
 const raw=await request.text();
 if(raw.length>8192)return response({error:"Zahtjev je prevelik."},413);
 let body;try{body=JSON.parse(raw);}catch{return response({error:"Neispravan zahtjev."},400);}
 if(!body||typeof body!=="object")return response({error:"Neispravan zahtjev."},400);
 if(!keyPattern.test(body.key||"")||typeof body.fcm!=="string"||body.fcm.length>4096)return response({error:"Neispravan uređaj."},400);
 const token=request.headers.get("authorization").slice(7).split(".")[0];
 const payload=JSON.parse(atob(token.replace(/-/g,"+").replace(/_/g,"/")));
 const version=await authVersion(env);
 if(!version)return response({error:"Nema autentifikacije."},401);
 await tables(env);
 const id=await digest(body.key),now=Date.now();
 const old=await env.DB.prepare("SELECT id FROM mobile_admin_devices WHERE id=? AND auth_version=? AND expires>?").bind(id,version,now).first();
 const latest=await env.DB.prepare("SELECT COALESCE(MAX(seq),0) AS seq FROM mobile_admin_events").first();
 await env.DB.batch([
  env.DB.prepare("DELETE FROM mobile_admin_devices WHERE expires<=? OR auth_version<>?").bind(now,version),
  env.DB.prepare("INSERT INTO mobile_admin_devices(id,fcm,auth_version,expires) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET fcm=excluded.fcm,auth_version=excluded.auth_version,expires=excluded.expires").bind(id,body.fcm,version,payload.exp)
 ]);
 return response({ok:true,newDevice:!old,cursor:Number(latest.seq),pushConfigured:!!env.FIREBASE_SERVICE_ACCOUNT_JSON});
}
export async function mobileEvents(request,env,url){
 const key=(request.headers.get("authorization")||"").replace(/^Bearer /,"");
 if(!keyPattern.test(key))return response({error:"Nema pristupa."},401);
 await tables(env);
 const id=await digest(key);
 if(request.method==="DELETE"){await env.DB.prepare("DELETE FROM mobile_admin_devices WHERE id=?").bind(id).run();return response({ok:true});}
 const version=await authVersion(env);
 const device=await env.DB.prepare("SELECT id FROM mobile_admin_devices WHERE id=? AND auth_version=? AND expires>?").bind(id,version,Date.now()).first();
 if(!device)return response({error:"Sesija je istekla."},401);
 const cursor=Number(url.searchParams.get("after")||0);
 if(!Number.isSafeInteger(cursor)||cursor<0)return response({error:"Neispravan redni broj."},400);
 const {results=[]}=await env.DB.prepare("SELECT seq,kind FROM mobile_admin_events WHERE seq>? AND created>? ORDER BY seq LIMIT 100").bind(cursor,Date.now()-7*86400000).all();
 return response({events:results});
}
let cached=null;
async function accessToken(env){
 const sa=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
 if(cached?.project===sa.project_id&&cached.exp>Date.now()+60000)return cached;
 const now=Math.floor(Date.now()/1000);
 const jwt=b64(enc.encode(JSON.stringify({alg:"RS256",typ:"JWT"})))+"."+b64(enc.encode(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600})));
 const pem=sa.private_key.replace(/-----[^-]+-----|\s/g,"");
 const signingKey=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const assertion=jwt+"."+b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",signingKey,enc.encode(jwt)));
 const res=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
 if(!res.ok)throw Error("FCM auth failed");
 const data=await res.json();
 return cached={project:sa.project_id,token:data.access_token,exp:Date.now()+Number(data.expires_in)*1000};
}
export async function queueMobileEvent(env,kind){
 try{
  if(!["order","chat"].includes(kind))return;
  await tables(env);
  const now=Date.now();
  await env.DB.batch([env.DB.prepare("INSERT INTO mobile_admin_events(kind,created) VALUES(?,?)").bind(kind,now),env.DB.prepare("DELETE FROM mobile_admin_events WHERE created<?").bind(now-7*86400000)]);
  if(!env.FIREBASE_SERVICE_ACCOUNT_JSON)return;
  const version=await authVersion(env);
  const {results=[]}=await env.DB.prepare("SELECT id,fcm FROM mobile_admin_devices WHERE auth_version=? AND expires>? AND fcm<>'' LIMIT 100").bind(version,now).all();
  if(!results.length)return;
  const auth=await accessToken(env);
  await Promise.allSettled(results.map(async device=>{
   const res=await fetch("https://fcm.googleapis.com/v1/projects/"+encodeURIComponent(auth.project)+"/messages:send",{method:"POST",headers:{Authorization:"Bearer "+auth.token,"Content-Type":"application/json"},body:JSON.stringify({message:{token:device.fcm,data:{type:"admin_event"},android:{priority:"HIGH",ttl:"86400s"}}})});
   if(res.status===404)await env.DB.prepare("UPDATE mobile_admin_devices SET fcm='' WHERE id=? AND fcm=?").bind(device.id,device.fcm).run();
   if(!res.ok)console.warn("Magnolija FCM",res.status);
  }));
 }catch(e){console.error("Magnolija mobile event failed",e?.name||"Error");}
}
