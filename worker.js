const EDITABLE = new Set(["products","settings","content","pages","gallery"]);
const FILES = {products:"products.json",settings:"settings.json",content:"content.json",pages:"pages.json",gallery:"gallery.json"};
const STATUSES = new Set(["Novo","Potvrđeno","U pripremi","Poslano","Završeno","Otkazano"]);
const json = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const clean=(v,n=500)=>String(v??"").trim().slice(0,n);
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64url = value => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
async function hmacKey(secret){return crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);}
async function issueToken(email,secret){
 const payload=b64url(new TextEncoder().encode(JSON.stringify({email,exp:Math.floor(Date.now()/1000)+43200})));
 const sig=await crypto.subtle.sign("HMAC",await hmacKey(secret),new TextEncoder().encode(payload));
 return payload+"."+b64url(sig);
}
async function verifyToken(request,env){
 const value=request.headers.get("authorization")||"";
 if(!value.startsWith("Bearer ")||!env.SESSION_SECRET)return null;
 const parts=value.slice(7).split(".");
 if(parts.length!==2)return null;
 try{
  const valid=await crypto.subtle.verify("HMAC",await hmacKey(env.SESSION_SECRET),fromB64url(parts[1]),new TextEncoder().encode(parts[0]));
  if(!valid)return null;
  const payload=JSON.parse(new TextDecoder().decode(fromB64url(parts[0])));
  return payload.exp>Date.now()/1000&&payload.email===env.ADMIN_EMAIL?payload:null;
 }catch{return null;}
}
async function readSiteData(env,key,request){
 const row=await env.DB.prepare("SELECT value FROM site_data WHERE key=?").bind(key).first();
 if(row)return JSON.parse(row.value);
 const asset=await env.ASSETS.fetch(new Request(new URL("/data/"+FILES[key],request.url)));
 if(!asset.ok)throw new Error("Sadržaj nije pronađen.");
 return asset.json();
}
async function adminApi(request,env,url){
 const user=await verifyToken(request,env);
 if(!user)return json({error:"Sesija je istekla ili nemate administratorski pristup."},401);
 const resource=url.searchParams.get("resource")||"";
 if(request.method==="GET"){
  if(resource==="orders"){
   const rows=await env.DB.prepare("SELECT payload FROM orders ORDER BY created_at DESC").all();
   return json((rows.results||[]).map(r=>JSON.parse(r.payload)));
  }
  if(!EDITABLE.has(resource))return json({error:"Nepoznata sekcija."},400);
  return json(await readSiteData(env,resource,request));
 }
 if(request.method==="PUT"){
  if(!EDITABLE.has(resource))return json({error:"Ova sekcija se ne može uređivati."},400);
  const raw=await request.text();if(raw.length>1000000)return json({error:"Datoteka je prevelika."},413);
  let data;try{data=JSON.parse(raw);}catch{return json({error:"Neispravan sadržaj."},400);}
  if(["products","gallery"].includes(resource)?!Array.isArray(data):(!data||typeof data!=="object"||Array.isArray(data)))return json({error:"Neispravan format podataka."},400);
  await env.DB.prepare("INSERT INTO site_data(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(resource,JSON.stringify(data),new Date().toISOString()).run();
  return json({ok:true,message:"Izmjene su sačuvane."});
 }
 if(request.method==="PATCH"&&resource==="orders"){
  const body=await request.json();
  if(!/^[a-zA-Z0-9-]{8,80}$/.test(body.id||"")||!STATUSES.has(body.status))return json({error:"Neispravna narudžba ili status."},400);
  const row=await env.DB.prepare("SELECT payload FROM orders WHERE id=?").bind(body.id).first();
  if(!row)return json({error:"Narudžba nije pronađena."},404);
  const order=JSON.parse(row.payload);order.status=body.status;order.updatedAt=new Date().toISOString();
  await env.DB.prepare("UPDATE orders SET status=?,payload=? WHERE id=?").bind(order.status,JSON.stringify(order),body.id).run();
  return json({ok:true,order});
 }
 if(request.method==="POST"&&resource==="image"){
  const body=await request.json();
  if(!/^image\/(jpeg|png|webp)$/.test(body.contentType||"")||typeof body.base64!=="string"||body.base64.length>7000000)return json({error:"Fotografija mora biti JPG, PNG ili WEBP i manja od 5 MB."},400);
  let bytes;try{const binary=atob(body.base64);bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));}catch{return json({error:"Fotografija nije ispravna."},400);}
  if(bytes.byteLength>5*1024*1024)return json({error:"Fotografija je veća od 5 MB."},413);
  const ext=body.contentType.split("/")[1].replace("jpeg","jpg"),key="images/"+crypto.randomUUID()+"."+ext;
  await env.MEDIA.put(key,bytes,{httpMetadata:{contentType:body.contentType}});
  return json({ok:true,url:"/api/media?key="+encodeURIComponent(key)});
 }
 return json({error:"Zahtjev nije podržan."},405);
}
async function createOrder(request,env){
 if(request.method!=="POST")return json({error:"Metoda nije podržana."},405);
 try{
  const body=await request.json();if(clean(body.website,100))return json({ok:true});
  const name=clean(body.name,120),phone=clean(body.phone,40),address=clean(body.address,300),dedication=clean(body.dedication,1000);
  if(!name||!phone||!address||!Array.isArray(body.items)||body.items.length<1||body.items.length>30)return json({error:"Nedostaju obavezni podaci narudžbe."},400);
  const [products,settings]=await Promise.all([readSiteData(env,"products",request),readSiteData(env,"settings",request)]);
  const items=[];
  for(const item of body.items){
   const product=products.find(p=>p.id===clean(item.id,100)&&p.available!==false);
   const qty=Math.max(1,Math.min(20,Math.floor(Number(item.qty)||1)));
   if(!product)return json({error:"Jedan od proizvoda više nije dostupan."},400);
   items.push({id:product.id,name:clean(product.name,160),qty,unitPrice:Number(product.price)>0?Number(product.price):null});
  }
  const subtotal=items.every(i=>i.unitPrice!==null)?items.reduce((sum,i)=>sum+i.unitPrice*i.qty,0):null;
  const shipping=Number(settings.shipping)||10,free=Number(settings.freeShippingFrom)||0,delivery=subtotal!==null&&free>0&&subtotal>=free?0:shipping;
  const order={id:crypto.randomUUID(),createdAt:new Date().toISOString(),status:"Novo",customer:{name,phone,address},items,dedication,paymentMethod:"Pouzećem",subtotal,shipping:delivery,total:subtotal===null?null:subtotal+delivery,currency:clean(settings.currency||"KM",8)};
  await env.DB.prepare("INSERT INTO orders(id,created_at,status,payload) VALUES(?,?,?,?)").bind(order.id,order.createdAt,order.status,JSON.stringify(order)).run();
  return json({ok:true,id:order.id,status:order.status},201);
 }catch(error){console.error("order",error);return json({error:"Narudžbu trenutno nije moguće evidentirati."},500);}
}
async function media(request,env,url){
 const key=url.searchParams.get("key")||"";
 if(!/^images\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(key))return new Response("Not found",{status:404});
 const object=await env.MEDIA.get(key);if(!object)return new Response("Not found",{status:404});
 return new Response(object.body,{headers:{"Content-Type":object.httpMetadata?.contentType||"application/octet-stream","Cache-Control":"public, max-age=31536000, immutable","X-Content-Type-Options":"nosniff"}});
}
export default {
 async fetch(request,env){
  const url=new URL(request.url),path=url.pathname;
  try{
   if(path==="/admin"||path==="/admin/")return Response.redirect(new URL("/admin.html",url),302);
   if(path==="/api/admin/login"){
    if(request.method!=="POST")return json({error:"Metoda nije podržana."},405);
    const body=await request.json(),email=clean(body.email,254).toLowerCase(),password=String(body.password||"");
    if(!env.ADMIN_EMAIL||!env.ADMIN_PASSWORD||!env.SESSION_SECRET)return json({error:"Administratorska prijava još nije podešena."},503);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown";
    const ipHash=b64url(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip)));
    const now=Date.now(),windowStart=new Date(now-15*60*1000).toISOString();
    const attempts=await env.DB.prepare("SELECT attempts,window_start FROM login_attempts WHERE ip_hash=?").bind(ipHash).first();
    if(attempts&&attempts.window_start>windowStart&&Number(attempts.attempts)>=10)return json({error:"Previše pokušaja prijave. Pokušajte ponovo za 15 minuta."},429);
    if(email!==String(env.ADMIN_EMAIL).toLowerCase()||password!==env.ADMIN_PASSWORD){
      const count=attempts&&attempts.window_start>windowStart?Number(attempts.attempts)+1:1;
      await env.DB.prepare("INSERT INTO login_attempts(ip_hash,attempts,window_start) VALUES(?,?,?) ON CONFLICT(ip_hash) DO UPDATE SET attempts=excluded.attempts,window_start=excluded.window_start").bind(ipHash,count,new Date(now).toISOString()).run();
      return json({error:"Pogrešan e-mail ili lozinka."},401);
    }
    await env.DB.prepare("DELETE FROM login_attempts WHERE ip_hash=?").bind(ipHash).run();
    return json({ok:true,token:await issueToken(email,env.SESSION_SECRET)});
   }
   if(path==="/api/admin")return await adminApi(request,env,url);
   if(path==="/api/storefront"){
    const resource=url.searchParams.get("resource");if(!EDITABLE.has(resource))return json({error:"Nepoznat sadržaj."},400);
    return json(await readSiteData(env,resource,request));
   }
   if(path==="/api/orders")return await createOrder(request,env);
   if(path==="/api/media")return await media(request,env,url);
   return env.ASSETS.fetch(request);
  }catch(error){console.error("worker",error);return json({error:"Došlo je do greške na serveru."},500);}
 }
};