const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const EDITABLE = new Set(["products","settings","content","pages","gallery","categories","layout"]);
const STATUSES = new Set(["Novo","Potvrđeno","U pripremi","Poslano","Završeno","Otkazano"]);
const json = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:JSON_HEADERS});
const clean=(v,n=500)=>String(v??"").trim().slice(0,n);
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll("=","").replaceAll("+","-").replaceAll("/","_");
const unb64url = value => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
async function sign(value,secret){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return b64url(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(value)));
}
async function tokenFor(secret){
 const payload=b64url(new TextEncoder().encode(JSON.stringify({exp:Date.now()+12*60*60*1000,scope:"admin"})));
 return payload+"."+await sign(payload,secret);
}
async function sha256(value){const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");}
async function derivePassword(password,salt){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(salt.match(/.{2}/g),x=>parseInt(x,16)),iterations:100000,hash:"SHA-256"},key,256);
 return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
async function authorized(request,env){
 const auth=await env.DB.prepare("SELECT password_hash FROM admin_auth WHERE id=1").first();
 if(!auth?.password_hash)return false;
 const h=request.headers.get("authorization")||"";
 const token=h.startsWith("Bearer ")?h.slice(7):"";
 const [payload,signature]=token.split(".");
 if(!payload||!signature)return false;
 try{
  if(await sign(payload,auth.password_hash)!==signature)return false;
  const data=JSON.parse(new TextDecoder().decode(unb64url(payload)));
  return data.scope==="admin"&&data.exp>Date.now();
 }catch{return false;}
}
async function readResource(env,resource){
 const saved=await env.DB.prepare("SELECT value FROM content WHERE key=?").bind(resource).first();
 if(saved?.value){try{return JSON.parse(saved.value)}catch{}}
 const file={products:"products.json",settings:"settings.json",content:"content.json",pages:"pages.json",gallery:"gallery.json",categories:"categories.json",layout:"layout.json"}[resource];
 const response=await fetch("https://raw.githubusercontent.com/edddiiinnn-ux/magnolija-shop/main/data/"+file,{cf:{cacheTtl:60,cacheEverything:true}});
 if(!response.ok)return resource==="gallery"||resource==="pages"||resource==="content"||resource==="categories"?[]:{};
 return response.json();
}
async function writeResource(env,resource,value){
 await env.DB.prepare("INSERT INTO content(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(resource,JSON.stringify(value),new Date().toISOString()).run();
}
async function api(request,env,url){
 if(url.pathname==="/api/analytics"&&request.method==="POST"){
  try{
   const body=await request.json();
   const eventType=clean(body.eventType,30);
   if(!["page_view","product_view","add_to_cart","checkout_start"].includes(eventType))return json({ok:false},400);
   const path=clean(body.path,180).split(/[?#]/)[0];
   if(!path.startsWith("/")||path.startsWith("/admin")||path.startsWith("/api/"))return json({ok:false},400);
   const visitor=clean(body.sessionId,80);
   if(!visitor)return json({ok:false},400);
   const visitorKey=await sha256(visitor);
   const productId=clean(body.productId,100)||null;
   const title=clean(body.title,160);
   let referrer="";
   try{
    const ref=new URL(String(body.referrer||""));
    if(ref.hostname&&ref.hostname!==url.hostname)referrer=ref.hostname.slice(0,120);
   }catch{}
   await env.DB.prepare("INSERT INTO analytics_events(id,created_at,event_type,path,title,product_id,referrer,visitor_key) VALUES(?,?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),new Date().toISOString(),eventType,path,title,productId,referrer,visitorKey).run();
   return json({ok:true});
  }catch(error){
   console.error("Magnolija analytics",error);
   return json({ok:false},200);
  }
 }
 if(url.pathname==="/api/storefront"){
  const resource=url.searchParams.get("resource");
  if(!EDITABLE.has(resource))return json({error:"Nepoznat sadržaj."},400);
  return json(await readResource(env,resource));
 }
 if(url.pathname==="/api/media"){
  const id=url.searchParams.get("id")||"";
  if(!/^[a-zA-Z0-9-]{10,80}$/.test(id))return new Response("Not found",{status:404});
  const row=await env.DB.prepare("SELECT content_type,data_base64 FROM media WHERE id=?").bind(id).first();
  if(!row)return new Response("Not found",{status:404});
  const bytes=Uint8Array.from(atob(row.data_base64),c=>c.charCodeAt(0));
  return new Response(bytes,{headers:{"content-type":row.content_type,"cache-control":"public,max-age=86400","x-content-type-options":"nosniff"}});
 }
 if(url.pathname==="/api/orders"&&request.method==="POST"){
  const body=await request.json();
  if(clean(body.website,100))return json({ok:true});
  const name=clean(body.name,120),phone=clean(body.phone,40),address=clean(body.address,300),dedication=clean(body.dedication,1000);
  if(!name||!phone||!address||!Array.isArray(body.items)||!body.items.length||body.items.length>30)return json({error:"Nedostaju obavezni podaci narudžbe."},400);
  const [products,settings]=await Promise.all([readResource(env,"products"),readResource(env,"settings")]);
  const items=[];
  for(const entry of body.items){
   const p=products.find(x=>x.id===clean(entry.id,100)&&x.available!==false);
   const qty=Math.max(1,Math.min(20,Math.floor(Number(entry.qty)||1)));
   if(!p)return json({error:"Jedan od proizvoda više nije dostupan."},400);
   items.push({id:p.id,name:clean(p.name,160),qty,unitPrice:Number(p.price)>0?Number(p.price):null});
  }
  const subtotal=items.every(x=>x.unitPrice!==null)?items.reduce((s,x)=>s+x.unitPrice*x.qty,0):null;
  const standardShipping=Number(settings.shipping)||10,free=Number(settings.freeShippingFrom)||0;
  const shipping=subtotal!==null&&free>0&&subtotal>=free?0:standardShipping;
  const id=crypto.randomUUID(),createdAt=new Date().toISOString(),total=subtotal===null?null:subtotal+shipping;
  await env.DB.prepare("INSERT INTO orders(id,created_at,status,customer_json,items_json,dedication,payment_method,subtotal,shipping,total,currency) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
   .bind(id,createdAt,"Novo",JSON.stringify({name,phone,address}),JSON.stringify(items),dedication,"Pouzećem",subtotal,shipping,total,clean(settings.currency||"KM",8)).run();
  return json({ok:true,id,status:"Novo" },201);
 }
 if(url.pathname==="/api/admin/status"&&request.method==="GET"){
  const auth=await env.DB.prepare("SELECT password_hash FROM admin_auth WHERE id=1").first();
  return json({initialized:!!auth?.password_hash});
 }
 if(url.pathname==="/api/admin/setup"&&request.method==="POST"){
  let stage="read-request";
  try{
   const body=await request.json();
   stage="read-admin-record";
   const auth=await env.DB.prepare("SELECT password_hash FROM admin_auth WHERE id=1").first();
   if(auth?.password_hash)return json({error:"Početno postavljanje je već iskorišteno."},409);
   const token=clean(body.setupToken,200),password=String(body.password||"");
   stage="validate-activation";
   if(!token||!env.SETUP_TOKEN||token!==env.SETUP_TOKEN)return json({error:"Neispravan jednokratni kod."},403);
   if(password.length<12||password.length>128)return json({error:"Lozinka mora imati najmanje 12 znakova."},400);
   stage="derive-password";
   const salt=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");
   const passwordHash=await derivePassword(password,salt);
   stage="save-password";
   await env.DB.prepare("INSERT INTO admin_auth(id,password_hash,salt,created_at) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash,salt=excluded.salt,created_at=excluded.created_at WHERE admin_auth.password_hash IS NULL").bind(passwordHash,salt,new Date().toISOString()).run();
   return json({ok:true,message:"Administratorska lozinka je postavljena."});
  }catch(error){
   console.error("Magnolija setup failed at "+stage,error);
   return json({error:"Aktivacija nije uspjela. Dijagnostička oznaka: "+stage+".",detail:String(error?.name||"Error")+": "+String(error?.message||error).slice(0,240)},500);
  }
 }
 if(url.pathname==="/api/admin/login"&&request.method==="POST"){
  const auth=await env.DB.prepare("SELECT password_hash,salt FROM admin_auth WHERE id=1").first();
  if(!auth?.password_hash)return json({error:"Prvo postavite administratorsku lozinku na /admin."},503);
  const body=await request.json();
  const supplied=String(body.password||"");
  if(env.ADMIN_EMAIL&&clean(body.email,200).toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())return json({error:"Neispravna e-mail adresa ili lozinka."},401);
  if(supplied.length<12||supplied.length>128)return json({error:"Neispravna lozinka."},401);
  const passwordHash=await derivePassword(supplied,auth.salt);
  if(passwordHash!==auth.password_hash)return json({error:"Neispravna lozinka."},401);
  return json({ok:true,token:await tokenFor(auth.password_hash)});
 }
 if(url.pathname.startsWith("/api/admin")){
  if(!await authorized(request,env))return json({error:"Prijava je istekla. Prijavite se ponovo."},401);
  if(url.pathname==="/api/admin/analytics"&&request.method==="GET"){
   const requested=Number(url.searchParams.get("days")||30);
   const days=[7,30,90].includes(requested)?requested:30;
   const range=String(days);
   const [totals,daily,pages,products,referrers,orders]=await Promise.all([
    env.DB.prepare("SELECT COUNT(CASE WHEN event_type='page_view' THEN 1 END) AS views, COUNT(DISTINCT CASE WHEN event_type='page_view' THEN visitor_key END) AS visitors, COALESCE(SUM(CASE WHEN event_type='product_view' THEN 1 ELSE 0 END),0) AS product_views, COALESCE(SUM(CASE WHEN event_type='add_to_cart' THEN 1 ELSE 0 END),0) AS cart_adds, COALESCE(SUM(CASE WHEN event_type='checkout_start' THEN 1 ELSE 0 END),0) AS checkout_starts FROM analytics_events WHERE julianday(created_at)>=julianday('now','-' || ? || ' days')").bind(range).first(),
    env.DB.prepare("SELECT substr(created_at,1,10) AS day, COUNT(CASE WHEN event_type='page_view' THEN 1 END) AS views, COUNT(DISTINCT CASE WHEN event_type='page_view' THEN visitor_key END) AS visitors, SUM(CASE WHEN event_type='product_view' THEN 1 ELSE 0 END) AS product_views, SUM(CASE WHEN event_type='add_to_cart' THEN 1 ELSE 0 END) AS cart_adds FROM analytics_events WHERE julianday(created_at)>=julianday('now','-' || ? || ' days') GROUP BY substr(created_at,1,10) ORDER BY day").bind(range).all(),
    env.DB.prepare("SELECT path,COUNT(*) AS views FROM analytics_events WHERE event_type='page_view' AND julianday(created_at)>=julianday('now','-' || ? || ' days') GROUP BY path ORDER BY views DESC LIMIT 8").bind(range).all(),
    env.DB.prepare("SELECT product_id,SUM(CASE WHEN event_type='product_view' THEN 1 ELSE 0 END) AS views,SUM(CASE WHEN event_type='add_to_cart' THEN 1 ELSE 0 END) AS cart_adds FROM analytics_events WHERE product_id IS NOT NULL AND julianday(created_at)>=julianday('now','-' || ? || ' days') GROUP BY product_id ORDER BY views DESC,cart_adds DESC LIMIT 8").bind(range).all(),
    env.DB.prepare("SELECT CASE WHEN referrer='' THEN 'Direktan / nepoznat' ELSE referrer END AS source,COUNT(*) AS visits FROM analytics_events WHERE event_type='page_view' AND julianday(created_at)>=julianday('now','-' || ? || ' days') GROUP BY source ORDER BY visits DESC LIMIT 8").bind(range).all(),
    env.DB.prepare("SELECT COUNT(*) AS orders, SUM(CASE WHEN status='Novo' THEN 1 ELSE 0 END) AS new_orders, COALESCE(SUM(CASE WHEN status<>'Otkazano' THEN COALESCE(total,0) ELSE 0 END),0) AS recorded_value FROM orders WHERE julianday(created_at)>=julianday('now','-' || ? || ' days')").bind(range).first()
   ]);
   return json({days,totals:totals||{},daily:daily.results||[],pages:pages.results||[],products:products.results||[],referrers:referrers.results||[],orders:orders||{}});
  }
  const resource=url.searchParams.get("resource");
  if(request.method==="GET"&&resource==="orders"){
   const {results=[]}=await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 500").all();
   return json(results.map(o=>({id:o.id,createdAt:o.created_at,status:o.status,customer:JSON.parse(o.customer_json),items:JSON.parse(o.items_json),dedication:o.dedication,subtotal:o.subtotal,shipping:o.shipping,total:o.total,currency:o.currency,paymentMethod:o.payment_method})));
  }
  if(request.method==="GET"&&resource==="media"){
   const {results=[]}=await env.DB.prepare("SELECT id,content_type,created_at,length(data_base64) AS bytes FROM media ORDER BY created_at DESC LIMIT 500").all();
   return json(results.map(row=>({id:row.id,contentType:row.content_type,createdAt:row.created_at,bytes:Math.round((row.bytes||0)*0.75),url:"/api/media?id="+row.id})));
  }
  if(request.method==="GET"&&EDITABLE.has(resource))return json(await readResource(env,resource));
  if(request.method==="PUT"&&EDITABLE.has(resource)){
   const raw=await request.text();if(raw.length>1000000)return json({error:"Sadržaj je prevelik."},413);
   let data;try{data=JSON.parse(raw)}catch{return json({error:"Neispravan JSON sadržaj."},400)}
   if(["products","gallery"].includes(resource)&&!Array.isArray(data))return json({error:"Očekuje se lista stavki."},400);
   if(!["products","gallery"].includes(resource)&&(!data||typeof data!=="object"||Array.isArray(data)))return json({error:"Neispravan sadržaj."},400);
   await writeResource(env,resource,data);return json({ok:true});
  }
  if(request.method==="PATCH"&&resource==="orders"){
   const body=await request.json();if(!/^[a-zA-Z0-9-]{8,80}$/.test(body.id||"")||!STATUSES.has(body.status))return json({error:"Neispravan status narudžbe."},400);
   const result=await env.DB.prepare("UPDATE orders SET status=? WHERE id=?").bind(body.status,body.id).run();
   if(!result.meta?.changes)return json({error:"Narudžba nije pronađena."},404);
   return json({ok:true});
  }
  if(request.method==="POST"&&resource==="image"){
   const body=await request.json();
   if(!["image/jpeg","image/png","image/webp"].includes(body.contentType)||typeof body.base64!=="string"||body.base64.length>700000)return json({error:"Fotografija mora biti JPG, PNG ili WEBP do 500 KB."},400);
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO media(id,content_type,data_base64,created_at) VALUES(?,?,?,?)").bind(id,body.contentType,body.base64,new Date().toISOString()).run();
   return json({ok:true,url:"/api/media?id="+id});
  }
  if(request.method==="DELETE"&&resource==="media"){
   const body=await request.json();
   const id=clean(body.id,80);
   if(!/^[a-f0-9-]{36}$/i.test(id))return json({error:"Neispravan ID fotografije."},400);
   const imageUrl="/api/media?id="+id;
   const [products,settings,content,pages,gallery]=await Promise.all(["products","settings","content","pages","gallery"].map(key=>readResource(env,key)));
   const used=[products,settings,content,pages,gallery].some(value=>JSON.stringify(value).includes(imageUrl));
   if(used)return json({error:"Ova fotografija se koristi na web-shopu. Prvo je zamijenite ili uklonite iz proizvoda, logotipa, naslovnice ili galerije."},409);
   await env.DB.prepare("DELETE FROM media WHERE id=?").bind(id).run();
   return json({ok:true});
  }

  return json({error:"Nepoznat zahtjev."},400);
 }
 return new Response("Not found",{status:404});
}

const STATIC_PREFIXES=["/uploads/","/admin/"];
const STATIC_FILES=new Set(["/pages.js","/analytics.js","/index.html","/style.css","/app.js","/admin.html","/about.html","/delivery.html","/gallery.html","/terms.html","/favicon.ico","/robots.txt"]);
async function staticFile(path,request){
 let cleanPath=decodeURIComponent(path||"/");
 if(cleanPath==="/")cleanPath="/index.html";
 if(cleanPath==="/admin"||cleanPath==="/admin/")cleanPath="/admin.html";
 if(cleanPath.includes("..")||cleanPath.includes("\\\\")||(!STATIC_FILES.has(cleanPath)&&!STATIC_PREFIXES.some(p=>cleanPath.startsWith(p))))return new Response("Not found",{status:404});
 const isCodeAsset=/\.(html|css|js)$/i.test(cleanPath);
 const upstream=await fetch("https://raw.githubusercontent.com/edddiiinnn-ux/magnolija-shop/main"+cleanPath,{headers:{accept:request.headers.get("accept")||"*/*"},cf:isCodeAsset?{cacheTtl:0}:{cacheTtl:120,cacheEverything:true}});
 if(!upstream.ok)return new Response("Not found",{status:404});
 const headers=new Headers(upstream.headers);
 headers.delete("content-security-policy");headers.delete("content-security-policy-report-only");headers.delete("x-frame-options");headers.delete("cross-origin-resource-policy");const ext=cleanPath.split(".").pop().toLowerCase();const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"application/javascript; charset=utf-8",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",svg:"image/svg+xml",json:"application/json; charset=utf-8",ico:"image/x-icon"};if(types[ext])headers.set("content-type",types[ext]);headers.set("cache-control",isCodeAsset?"no-store":"public, max-age=120");headers.set("x-content-type-options","nosniff");
 let output=upstream.body;
 if(ext==="html"&&!cleanPath.startsWith("/admin/")&&cleanPath!=="/admin.html"){
  let html=await upstream.text();
  const isVisualPreview=new URL(request.url).searchParams.has("visualPreview");
  if(!isVisualPreview&&!html.includes("/analytics.js")){
   const bodyClose=html.toLowerCase().lastIndexOf("</body>");
   if(bodyClose>=0)html=html.slice(0,bodyClose)+'<script defer src="/analytics.js?v=1"></script>'+html.slice(bodyClose);
  }
  headers.delete("content-length");headers.delete("etag");headers.delete("content-encoding");
  output=html;
 }
 return new Response(output,{status:upstream.status,headers});
}

export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname==="/admin"||url.pathname==="/admin/"){
  return staticFile("/admin.html",request);
 }
 if(url.pathname.startsWith("/api/")){try{return await api(request,env,url)}catch(error){console.error("Magnolija API",error);return json({error:"Greška na serveru. Pokušajte ponovo."},500)}}
 return staticFile(url.pathname,request);
}};