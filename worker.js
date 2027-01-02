import { deliveryCampaign, validateDeliveryCampaign, campaignCopy, DELIVERY_PROMO_DEFAULTS } from "./assets/delivery-campaign.js";
import { registerMobile, mobileEvents, queueMobileEvent } from "./mobile-push.js";
import { safeHours, validateHours, businessStatus, processingMessage, eligibleSlots, slotRange, localClock, addDays } from "./assets/business-hours.js";
import { DEFAULT_SEASONAL, validTheme, validateSeasonal, safeSeasonal, resolveSeasonal, seasonalHTML } from "./assets/seasonal-themes.js";
const SECURITY_HEADERS = { "x-content-type-options":"nosniff", "x-frame-options":"SAMEORIGIN", "content-security-policy":"frame-ancestors 'self'", "x-permitted-cross-domain-policies":"none", "referrer-policy":"strict-origin-when-cross-origin", "permissions-policy":"camera=(), microphone=(), geolocation=()", "strict-transport-security":"max-age=31536000; includeSubDomains" };
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SECURITY_HEADERS };
const EDITABLE = new Set(["products","settings","content","pages","gallery","categories","layout","commerce","coupons","collections","reviews","marketingLeads","financeExpenses","utmCampaigns","seo","pageContent","seasonal"]);
const BANK_METHOD="Virman";
const BANK_ACCOUNT="1320202030188708";
const BANK_BENEFICIARY="TRGOVINSKA RADNJA CVJEĆARA MAGNOLIJA, VL. IMAMOVIĆ SEDINA, TUZLA";
const BANK_ADDRESS="Ismeta Mujezinovića 39, Tuzla";
const BANK_NAME="NLB Banka";
const bankReference=id=>id.replace(/-/g,"").slice(0,12).toUpperCase();
const bankToken=(id,checkoutId)=>sha256("magnolija-payment-proof-v1:"+id+":"+checkoutId);
async function bankDetails(id,total,customer){
 if(!customer.checkoutRequestId)return null;
 return {bank:BANK_NAME,beneficiary:BANK_BENEFICIARY,address:BANK_ADDRESS,account:BANK_ACCOUNT,reference:bankReference(id),amount:total,currency:"BAM",proofUrl:"https://cvjecaramagnolija.com/potvrda-uplate/#"+id+"."+await bankToken(id,customer.checkoutRequestId)};
}
async function bankOrderFields(id,total,customer){
 return customer.paymentStatus?{paymentMethod:BANK_METHOD,paymentStatus:customer.paymentStatus,bank:await bankDetails(id,total,customer)}:{paymentMethod:"Pouzećem"};
}
async function ensurePaymentProofs(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS payment_proofs (order_id TEXT PRIMARY KEY, content_type TEXT NOT NULL, base64 TEXT NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY(order_id) REFERENCES orders(id))").run();
}
const STATUSES = new Set(["Novo","Potvrđeno","U pripremi","Poslano","Završeno","Otkazano"]);
const json = (data,status=200,extraHeaders={})=>new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...extraHeaders}});

const clean=(v,n=500)=>String(v??"").trim().slice(0,n);
function validRasterImage(base64,contentType,maxBytes){
 if(typeof base64!=="string"||!base64.length||base64.length>Math.ceil(maxBytes/3)*4+8||base64.length%4!==0||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64))return false;
 let bytes;try{bytes=Uint8Array.from(atob(base64),char=>char.charCodeAt(0));}catch{return false;}
 if(!bytes.length||bytes.length>maxBytes)return false;
 const starts=(signature)=>signature.every((value,index)=>bytes[index]===value);
 if(contentType==="image/jpeg")return starts([0xff,0xd8,0xff]);
 if(contentType==="image/png")return starts([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
 if(contentType==="image/gif")return starts([0x47,0x49,0x46,0x38])&&(bytes[4]===0x37||bytes[4]===0x39)&&bytes[5]===0x61;
 if(contentType==="image/webp")return starts([0x52,0x49,0x46,0x46])&&bytes[8]===0x57&&bytes[9]===0x45&&bytes[10]===0x42&&bytes[11]===0x50;
 return false;
}
const isDateKey=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||"")))return false;const date=new Date(String(value)+"T00:00:00.000Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;};
const isBouquetProduct = product => { const category=String(product?.category||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs"); const name=String(product?.name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs"); return category==="buketi"||category==="ruze"||category.includes("buket za")||category.includes("vjencani buket")||name.includes("buket"); };
const htmlSafe=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
async function sendTransactionalEmail(env,{to,subject,text,html,idempotencyKey}){
 if(!env.RESEND_API_KEY||!env.EMAIL_FROM||!to)return false;
 try{
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json",...(idempotencyKey?{"Idempotency-Key":idempotencyKey}:{})},body:JSON.stringify({from:env.EMAIL_FROM,to:Array.isArray(to)?to:[to],subject,text,html})});
  if(!response.ok)console.error("Magnolija email provider returned",response.status);
  return response.ok;
 }catch{console.error("Magnolija email notification failed");return false;}
}
// Only new orders with a recorded, explicit opt-in can enter this queue.
const REVIEW_CRON="15 * * * *";
const GOOGLE_REVIEW_URL="https://search.google.com/local/writereview?placeid=ChIJ-X_VwWBTWUcR8UHmAUYq3iI";
const REVIEW_PENDING="json_type(customer_json,'$.reviewConsent')='true' AND json_extract(customer_json,'$.reviewConsentAt') IS NOT NULL AND json_extract(customer_json,'$.reviewCancelledAt') IS NULL AND json_extract(customer_json,'$.reviewAttemptedAt') IS NULL AND json_extract(customer_json,'$.reviewSentAt') IS NULL";
const REVIEW_ELIGIBLE="status='Završeno' AND "+REVIEW_PENDING+" AND json_extract(customer_json,'$.reviewDueAt')<=?";
function reviewConsentFields(body,email,now){return email&&body.reviewConsent===true?{reviewConsent:true,reviewConsentAt:now,reviewConsentVersion:1}:{reviewConsent:false};}
function reviewStatusStatement(env,id,previous,status,now){
 const due=status==="Završeno"?new Date(Date.parse(now)+86400000).toISOString():null;
 return env.DB.prepare("UPDATE orders SET status=?, customer_json=CASE WHEN "+REVIEW_PENDING+" THEN json_set(customer_json,'$.reviewDueAt',?) ELSE customer_json END WHERE id=? AND status=?").bind(status,due,id,previous);
}
async function runScheduledReviewEmails(env,now=new Date().toISOString()){
 if(!env.RESEND_API_KEY||!env.EMAIL_FROM)return;
 const {results=[]}=await env.DB.prepare("SELECT id,customer_json FROM orders WHERE "+REVIEW_ELIGIBLE+" ORDER BY json_extract(customer_json,'$.reviewDueAt') LIMIT 10").bind(now).all();
 for(const row of results){
  const customer=JSON.parse(row.customer_json),email=clean(customer.email,160);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))continue;
  // Durable claim before contacting Resend. Never retry an ambiguous delivery.
  const claim=await env.DB.prepare("UPDATE orders SET customer_json=json_set(customer_json,'$.reviewAttemptedAt',?) WHERE id=? AND "+REVIEW_ELIGIBLE+" AND customer_json=?").bind(now,row.id,now,row.customer_json).run();
  if(!claim.meta?.changes)continue;
  const sent=await sendTransactionalEmail(env,{to:email,idempotencyKey:"google-review/"+row.id,subject:"Podijelite svoje iskustvo | Cvjećara Magnolija",text:"Hvala što ste naručili cvijeće kod nas. Ako želite, podijelite svoje iskreno iskustvo na Googleu: "+GOOGLE_REVIEW_URL+"\n\nRecenzija je potpuno dobrovoljna; svako mišljenje je dobrodošlo. Ovo je jednokratna poruka za koju ste dali pristanak prilikom naručivanja. Za pitanja ili povlačenje pristanka kontaktirajte nas na 062 149 150.\n\nCvjećara Magnolija",html:"<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#302c27;line-height:1.6'><h2>Hvala na povjerenju!</h2><p>Ako želite, podijelite svoje iskreno iskustvo s Cvjećarom Magnolija na Googleu.</p><p><a href='"+GOOGLE_REVIEW_URL+"' style='display:inline-block;background:#29392e;color:white;padding:12px 18px;border-radius:6px;text-decoration:none'>Ostavite Google recenziju</a></p><p>Recenzija je potpuno dobrovoljna; svako mišljenje je dobrodošlo.</p><p>Ovo je jednokratna poruka za koju ste dali pristanak prilikom naručivanja. Za pitanja ili povlačenje pristanka kontaktirajte nas na 062 149 150.</p><p>Cvjećara Magnolija</p></div>"});
  const field=sent?"$.reviewSentAt":"$.reviewFailedAt";
  await env.DB.prepare("UPDATE orders SET customer_json=json_set(customer_json,?,?) WHERE id=? AND json_extract(customer_json,'$.reviewAttemptedAt')=?").bind(field,new Date().toISOString(),row.id,now).run();
 }
}
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll("=","").replaceAll("+","-").replaceAll("/","_");
const unb64url = value => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
async function sign(value,secret){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return b64url(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(value)));
}
async function tokenFor(secret,remember=false){
 const lifetime=remember?30*24*60*60*1000:12*60*60*1000;
 const payload=b64url(new TextEncoder().encode(JSON.stringify({exp:Date.now()+lifetime,scope:"admin",jti:crypto.randomUUID()})));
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
 const parts=token.split(".");
 if(parts.length!==2||token.length>2048)return false;
 const [payload,signature]=parts;
 if(!/^[A-Za-z0-9_-]+$/.test(payload)||!/^[A-Za-z0-9_-]{43}$/.test(signature))return false;
 try{
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(auth.password_hash),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  if(!await crypto.subtle.verify("HMAC",key,unb64url(signature),new TextEncoder().encode(payload)))return false;
  const data=JSON.parse(new TextDecoder().decode(unb64url(payload)));
  return data.scope==="admin"&&Number.isFinite(data.exp)&&data.exp>Date.now()&&data.exp<=Date.now()+30*86400000;
 }catch{return false;}
}
const DEFAULT_RESOURCES={
 commerce:{deliveryEnabled:true,slots:[{id:"09-12",label:"09:00–12:00"},{id:"12-15",label:"12:00–15:00"},{id:"15-18",label:"15:00–18:00"}],maxOrdersPerSlot:4,maxAdvanceDays:45,loyaltyPointsPer10:1,cards:{provider:"Monri WSPay",enabled:false}},
 coupons:[],collections:[],reviews:[],marketingLeads:[],financeExpenses:[],utmCampaigns:[],pageContent:{},seo:{"/":{title:"Cvjećara Tuzla | Cvjećara Magnolija – Buketi i ruže",description:"Tražite cvjećaru u Tuzli? Cvjećara Magnolija nudi bukete, ruže i cvjetne aranžmane uz online narudžbu i dostavu."},"/cvjecara-tuzla.html":{title:"Cvjećara Magnolija u Tuzli – Lokacija, buketi i dostava",description:"Upoznajte Cvjećaru Magnolija u Tuzli: lokacija, radno vrijeme, buketi, ruže i dostava. Pregledajte ponudu i naručite online."},"/buketi-tuzla.html":{title:"Buketi Tuzla – Cvjećara Magnolija | Naručite online",description:"Tražite buket u Tuzli? Cvjećara Magnolija priprema bukete za rođendane, godišnjice i posebne prilike. Pregledajte ponudu i dogovorite dostavu."},"/ruze-tuzla.html":{title:"Ruže Tuzla – Buketi od ruža | Cvjećara Magnolija",description:"Naručite ruže u Tuzli iz Cvjećare Magnolija. Pronađite buket ruža za rođendan, godišnjicu ili znak pažnje i dogovorite dostavu."},"/cvijece-za-rodjendan-tuzla.html":{title:"Cvijeće za rođendan Tuzla | Rođendanski buketi – Magnolija",description:"Tražite cvijeće za rođendan u Tuzli? Odaberite buket ili cvjetni poklon iz ponude Cvjećare Magnolija i naručite online uz dogovor dostave."},"/about.html":{title:"Cvjećara Magnolija Tuzla | O nama",description:"Cvjećara Magnolija iz Tuzle – upoznajte našu cvjećaru, način izrade buketa i cvjetnih aranžmana za rođendane, godišnjice i posebne trenutke."},"/delivery.html":{title:"Dostava cvijeća Tuzla i Kalesija | Magnolija",description:"Naručite bukete i cvjetne aranžmane iz Cvjećare Magnolija. Dostava je dostupna samo u Tuzli i Kalesiji. Cijena dostave iznosi 7 KM."},"/gallery.html":{title:"Galerija buketa i cvijeća | Magnolija Tuzla",description:"Pogledajte fotografije buketa, cvjetnih aranžmana i poklon ideja Cvjećare Magnolija iz Tuzle. Inspiracija za posebne trenutke."},"/services.html":{title:"Cvjetne dekoracije događaja | Magnolija Tuzla",description:"Cvjećara Magnolija Tuzla izrađuje cvjetne dekoracije za vjenčanja, rođendane, porodične proslave i poslovne događaje."},"/terms.html":{title:"Uslovi kupovine i dostave | Magnolija",description:"Informacije o naručivanju, plaćanju pouzećem i lokalnoj dostavi Cvjećare Magnolija: dostava je dostupna samo u Tuzli i Kalesiji i iznosi 7 KM."}}
};
const activeDeliverySlots = commerce => {
 const configured=Array.isArray(commerce?.slots)?commerce.slots.filter(slot=>slot&&slot.active!==false&&clean(slot.id,40)&&clean(slot.label,60)):[];
 return Array.isArray(commerce?.slots)?configured:DEFAULT_RESOURCES.commerce.slots;
};
// Both manual and scheduled backups use the same concurrency guard and size limits.
async function createContentBackup(env,label){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_backups (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, label TEXT NOT NULL, resource_count INTEGER NOT NULL, size_bytes INTEGER NOT NULL)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_backup_items (backup_id TEXT NOT NULL, resource TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(backup_id,resource), FOREIGN KEY(backup_id) REFERENCES admin_backups(id) ON DELETE CASCADE)").run();
 const backupResources=[...EDITABLE].filter(key=>key!=="marketingLeads");
    const id=crypto.randomUUID(),createdAt=new Date().toISOString();
    // Capture a coherent snapshot: reject the backup if any editable resource changes while it is read.
    const readRawRows=()=>env.DB.prepare("SELECT key,value FROM content WHERE key IN ("+backupResources.map(()=>"?").join(",")+")").bind(...backupResources).all();
    const rawBefore=await readRawRows();
    const values=await Promise.all(backupResources.map(async resource=>({resource,value:await readResource(env,resource)})));
    const prepared=values.map(item=>({resource:item.resource,value:JSON.stringify(item.value)}));
    const rawAfter=await readRawRows();
    const beforeByKey=new Map((rawBefore.results||[]).map(row=>[row.key,row.value]));
    const afterByKey=new Map((rawAfter.results||[]).map(row=>[row.key,row.value]));
    if(backupResources.some(key=>beforeByKey.has(key)!==afterByKey.has(key)||beforeByKey.get(key)!==afterByKey.get(key)))return json({error:"Podaci su se promijenili tokom pripreme sigurnosne kopije. Kopija nije napravljena; osvježite administraciju i pokušajte ponovo."},409);
    const sizeBytes=prepared.reduce((sum,item)=>sum+new TextEncoder().encode(item.value).byteLength,0);
    if(prepared.some(item=>new TextEncoder().encode(item.value).byteLength>1500000)||sizeBytes>12000000)return json({error:"Sigurnosna kopija je prevelika. Provjerite veličinu sadržaja i pokušajte ponovo."},413);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_restore_guard (id TEXT PRIMARY KEY, ok INTEGER NOT NULL, created_at TEXT NOT NULL)").run();
    const guardId=crypto.randomUUID(),predicates=[],guardBindings=[guardId];
    for(const key of backupResources){
     if(afterByKey.has(key)){predicates.push("EXISTS(SELECT 1 FROM content WHERE key=? AND value=?)");guardBindings.push(key,afterByKey.get(key));}
     else{predicates.push("NOT EXISTS(SELECT 1 FROM content WHERE key=?)");guardBindings.push(key);}
    }
    const guardStatement=env.DB.prepare("INSERT INTO admin_restore_guard(id,ok,created_at) VALUES(?,CASE WHEN "+predicates.join(" AND ")+" THEN 1 ELSE 0 END,?)").bind(...guardBindings,createdAt);
    const guardExists="EXISTS(SELECT 1 FROM admin_restore_guard WHERE id=? AND ok=1)";
    const batchResults=await env.DB.batch([
     guardStatement,
     env.DB.prepare("INSERT INTO admin_backups(id,created_at,label,resource_count,size_bytes) SELECT ?,?,?,?,? WHERE "+guardExists).bind(id,createdAt,label,prepared.length,sizeBytes,guardId),
     ...prepared.map(item=>env.DB.prepare("INSERT INTO admin_backup_items(backup_id,resource,value) SELECT ?,?,? WHERE "+guardExists).bind(id,item.resource,item.value,guardId)),
     env.DB.prepare("SELECT ok FROM admin_restore_guard WHERE id=?").bind(guardId),
     env.DB.prepare("DELETE FROM admin_restore_guard WHERE id=?").bind(guardId)
    ]);
    const guardResult=batchResults[batchResults.length-2]?.results?.[0];
    if(Number(guardResult?.ok)!==1)return json({error:"Podaci su se promijenili tokom pravljenja kopije. Kopija nije sačuvana; osvježite i pokušajte ponovo."},409);
    await env.DB.prepare("DELETE FROM admin_backups WHERE id NOT IN (SELECT id FROM admin_backups ORDER BY created_at DESC LIMIT 20)").run();
    await env.DB.prepare("DELETE FROM admin_backup_items WHERE backup_id NOT IN (SELECT id FROM admin_backups)").run();
    return json({ok:true,id,createdAt,label,resourceCount:prepared.length,sizeBytes});
}
async function scheduledContentBackup(env){
 const result=await createContentBackup(env,"Automatska dnevna kopija sadržaja");
 if(!result.ok)console.error("Magnolija scheduled backup failed",result.status);
}
async function readResource(env,resource,savedRow){
 const saved=savedRow===undefined?await env.DB.prepare("SELECT value FROM content WHERE key=?").bind(resource).first():savedRow;
 if(saved?.value){try{
  const parsed=JSON.parse(saved.value);
  if(resource==="seasonal")return safeSeasonal(parsed);
  if(resource==="commerce")return {...DEFAULT_RESOURCES.commerce,...parsed,businessHours:safeHours(parsed.businessHours)};
  if(resource==="settings"){
   const defaultsResponse=await fetch("https://raw.githubusercontent.com/edddiiinnn-ux/magnolija-shop/main/data/settings.json",{cf:{cacheTtl:60,cacheEverything:true}});
   const defaults=defaultsResponse.ok?await defaultsResponse.json():{};
   const merged={...DELIVERY_PROMO_DEFAULTS,...defaults,...parsed};
   if(!merged.email)merged.email=defaults.email||"";
   if(!merged.notificationEmail)merged.notificationEmail=defaults.notificationEmail||"";
   if(!merged.businessJib)merged.businessJib=defaults.businessJib||"";
   return merged;
  }
  return parsed;
 }catch{}}
 const file={products:"products.json",settings:"settings.json",content:"content.json",pages:"pages.json",gallery:"gallery.json",categories:"categories.json",layout:"layout.json"}[resource];
 if(resource==="seasonal")return structuredClone(DEFAULT_SEASONAL);
 if(resource==="commerce")return {...structuredClone(DEFAULT_RESOURCES.commerce),businessHours:safeHours()};
 if(!file)return structuredClone(DEFAULT_RESOURCES[resource]??{});
 const response=await fetch("https://raw.githubusercontent.com/edddiiinnn-ux/magnolija-shop/main/data/"+file,{cf:{cacheTtl:60,cacheEverything:true}});
 if(!response.ok)return ["gallery","pages","content","categories"].includes(resource)?[]:{};
 return response.json();
}
function publicStorefrontValue(resource,value){
 if(resource==="products")return (Array.isArray(value)?value:[]).map(({costPrice,internalNote,stockQty,lowStockThreshold,studioCutout,studioSource,studioTransform,...publicProduct})=>({...publicProduct,seoImage:productImageUrl(publicProduct)||publicProduct.image}));
 if(resource==="settings"){
  const publicKeys=["dailyBouquetId","shopName","tagline","logo","phone","whatsapp","email","address","businessHours","delivery","deliveryPriceTuzla","facebook","instagram","tiktok","mapsUrl","registeredBusinessName","businessAddress","companyProfileUrl","googleAnalyticsId","googleSiteVerification"];
  const campaign=deliveryCampaign(value);
  return {...Object.fromEntries(publicKeys.filter(key=>Object.prototype.hasOwnProperty.call(value||{},key)).map(key=>[key,value[key]])),deliveryPriceTuzla:campaign.price,deliveryCampaign:campaign,delivery:campaign.active?campaignCopy(campaign).title+". "+campaignCopy(campaign).detail:"Dostava samo u Tuzli i Kalesiji · "+campaign.price+" KM."};
 }
 if(resource==="reviews")return (Array.isArray(value)?value:[]).filter(review=>review.approved===true);
 if(resource==="commerce")return {deliveryEnabled:value.deliveryEnabled!==false,slots:activeDeliverySlots(value),businessHours:safeHours(value.businessHours),businessStatus:businessStatus(safeHours(value.businessHours)),maxAdvanceDays:Number(value.maxAdvanceDays)||45,loyaltyPointsPer10:Number(value.loyaltyPointsPer10)||1,cards:{provider:clean(value.cards?.provider||"Monri WSPay",40),enabled:false}};
 if(resource==="collections")return (Array.isArray(value)?value:[]).filter(item=>item.active!==false);
 return value;
}
async function readPageOverrides(env){
 const {results=[]}=await env.DB.prepare("SELECT key,value FROM content WHERE key IN (?,?,?,?)").bind("seo","pageContent","content","seasonal").all();
 const saved=new Map(results.map(row=>[row.key,row.value]));
 const read=(key)=>{
  const raw=saved.get(key);
  if(raw){try{return JSON.parse(raw)}catch{}}
  return structuredClone(DEFAULT_RESOURCES[key]??{});
 };
 const seo=read("seo"),content=read("content");
 if(!saved.has("seo")||(!seo["/"]&&!seo["/index.html"])){
  seo["/"]={...DEFAULT_RESOURCES.seo["/"],...(content.seoTitle?{title:content.seoTitle}:{}),...(content.seoDescription?{description:content.seoDescription}:{})};
 }
 return {seo,pageContent:read("pageContent"),seasonal:safeSeasonal(read("seasonal"))};
}
async function writeResource(env,resource,value){
 await env.DB.prepare("INSERT INTO content(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(resource,JSON.stringify(value),new Date().toISOString()).run();
}
function appendResourceStatement(env,resource,item,limit,updatedAt=new Date().toISOString()){
 return env.DB.prepare("INSERT INTO content(key,value,updated_at) VALUES(?,json_array(json(?)),?) ON CONFLICT(key) DO UPDATE SET value=(SELECT json_group_array(json(item)) FROM (SELECT item FROM (SELECT json_extract(excluded.value,'$[0]') AS item,0 AS pos UNION ALL SELECT value AS item,CAST(key AS INTEGER)+1 AS pos FROM json_each(CASE WHEN json_valid(content.value) AND json_type(content.value)='array' THEN content.value ELSE '[]' END)) ORDER BY pos LIMIT ?)),updated_at=excluded.updated_at").bind(resource,JSON.stringify(item),updatedAt,limit);
}
function markMarketingReminderStatement(env,id,year,sentAt){
 return env.DB.prepare("UPDATE content SET value=(SELECT json_group_array(json(item)) FROM (SELECT CASE WHEN json_extract(value,'$.id')=? THEN json_set(value,'$.reminderSentYear',?,'$.lastReminderSentAt',?) ELSE value END AS item FROM json_each(content.value) ORDER BY CAST(key AS INTEGER))),updated_at=? WHERE key='marketingLeads' AND json_valid(value) AND json_type(value)='array' AND EXISTS(SELECT 1 FROM json_each(content.value) WHERE json_extract(value,'$.id')=?)").bind(id,year,sentAt,sentAt,id);
}
async function readJsonObject(request,maxBytes=16384){
 const declaredLength=Number(request.headers.get("content-length")||0);
 if(declaredLength>maxBytes)return {ok:false,status:413,error:"Zahtjev je prevelik."};
 let raw;
 try{raw=await request.text();}catch{return {ok:false,status:400,error:"Neispravan zahtjev."};}
 if(new TextEncoder().encode(raw).byteLength>maxBytes)return {ok:false,status:413,error:"Zahtjev je prevelik."};
 let value;
 try{value=JSON.parse(raw);}catch{return {ok:false,status:400,error:"Neispravan JSON zahtjev."};}
 if(!value||typeof value!=="object"||Array.isArray(value))return {ok:false,status:400,error:"Neispravan zahtjev."};
 return {ok:true,value};
}
async function ensureChatTables(env){
 await env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_conversations (id TEXT PRIMARY KEY, access_hash TEXT NOT NULL, visitor_name TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, last_message_at TEXT NOT NULL, last_sender TEXT NOT NULL DEFAULT 'customer', unread_admin INTEGER NOT NULL DEFAULT 1, unread_customer INTEGER NOT NULL DEFAULT 0)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_messages (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY(conversation_id) REFERENCES chat_conversations(id))"),
  env.DB.prepare("CREATE INDEX IF NOT EXISTS chat_messages_conversation_idx ON chat_messages(conversation_id,created_at)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_rate_limits (ip_hash TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL DEFAULT 0)")
 ]);
}
async function checkChatRateLimit(request,env,limit){
 const ip=request.headers.get("CF-Connecting-IP")||"unknown";
 const hash=await sha256(ip),now=Date.now(),windowStart=Math.floor(now/60000)*60000;
 await env.DB.prepare("INSERT INTO chat_rate_limits(ip_hash,window_start,count) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET count=CASE WHEN chat_rate_limits.window_start<? THEN 1 ELSE chat_rate_limits.count+1 END,window_start=CASE WHEN chat_rate_limits.window_start<? THEN excluded.window_start ELSE chat_rate_limits.window_start END").bind(hash,windowStart,windowStart,windowStart).run();
 const row=await env.DB.prepare("SELECT count FROM chat_rate_limits WHERE ip_hash=?").bind(hash).first();
 if(Number(row?.count||0)>limit)return false;
 return true;
}

async function api(request,env,url,ctx){
 if(url.pathname==="/api/mobile-admin/events"&&["GET","DELETE","POST"].includes(request.method))return mobileEvents(request,env,url);
 if(url.pathname==="/api/chat"&&request.method==="POST"){
  const parsed=await readJsonObject(request,8192);if(!parsed.ok)return json({error:parsed.error},parsed.status);
  const body=parsed.value,action=clean(body.action,20),message=clean(body.message,2000),now=new Date().toISOString();
  if(clean(body.website,120))return json({ok:true});
  if(!message)return json({error:"Napišite poruku prije slanja."},400);
  if(message.length<2)return json({error:"Poruka je prekratka."},400);
  await ensureChatTables(env);
  if(!await checkChatRateLimit(request,env,12))return json({error:"Poslali ste više poruka u kratkom vremenu. Pokušajte ponovo za minutu."},429);
  if(action==="start"){
   const name=clean(body.name,80),id=crypto.randomUUID(),accessToken=b64url(crypto.getRandomValues(new Uint8Array(32))),accessHash=await sha256(accessToken);
   await env.DB.batch([
    env.DB.prepare("INSERT INTO chat_conversations(id,access_hash,visitor_name,status,created_at,updated_at,last_message_at,last_sender,unread_admin,unread_customer) VALUES(?,?,?,'open',?,?,?,'customer',1,0)").bind(id,accessHash,name,now,now,now),
    env.DB.prepare("INSERT INTO chat_messages(id,conversation_id,sender,body,created_at) VALUES(?,?,'customer',?,?)").bind(crypto.randomUUID(),id,message,now)
   ]);
   ctx.waitUntil(queueMobileEvent(env,"chat"));
   return json({ok:true,id,accessToken,visitorName:name,messages:[{sender:"customer",body:message,createdAt:now}],status:"open"});
  }
  if(action==="message"){
   const id=clean(body.id,40),accessToken=clean(body.accessToken,100);
   if(!/^[a-f0-9-]{36}$/i.test(id)||accessToken.length<30)return json({error:"Razgovor nije pronađen. Pokrenite novi razgovor."},404);
   const conversation=await env.DB.prepare("SELECT access_hash,status FROM chat_conversations WHERE id=?").bind(id).first();
   if(!conversation||await sha256(accessToken)!==conversation.access_hash)return json({error:"Pristup razgovoru nije važeći."},403);
   if(conversation.status!=="open")return json({error:"Ovaj razgovor je zatvoren. Pokrenite novi razgovor ako vam je potrebna pomoć."},409);
   const recent=await env.DB.prepare("SELECT COUNT(*) AS total FROM chat_messages WHERE conversation_id=? AND sender='customer' AND julianday(created_at)>=julianday('now','-1 minute')").bind(id).first();
   if(Number(recent?.total||0)>=8)return json({error:"Sačekajte kratko prije slanja nove poruke."},429);
   await env.DB.batch([
    env.DB.prepare("INSERT INTO chat_messages(id,conversation_id,sender,body,created_at) VALUES(?,?,'customer',?,?)").bind(crypto.randomUUID(),id,message,now),
    env.DB.prepare("UPDATE chat_conversations SET updated_at=?,last_message_at=?,last_sender='customer',unread_admin=unread_admin+1 WHERE id=? AND status='open'").bind(now,now,id)
   ]);
   ctx.waitUntil(queueMobileEvent(env,"chat"));
   return json({ok:true,createdAt:now});
  }
  return json({error:"Nepoznata radnja chata."},400);
 }
 if(url.pathname==="/api/chat"&&request.method==="GET"){
  await ensureChatTables(env);
  const id=clean(url.searchParams.get("id"),40),accessToken=clean(url.searchParams.get("token"),100);
  if(!/^[a-f0-9-]{36}$/i.test(id)||accessToken.length<30)return json({error:"Razgovor nije pronađen."},404);
  const conversation=await env.DB.prepare("SELECT id,visitor_name,status,created_at,updated_at,last_message_at FROM chat_conversations WHERE id=? AND access_hash=?").bind(id,await sha256(accessToken)).first();
  if(!conversation)return json({error:"Pristup razgovoru nije važeći."},403);
  const {results=[]}=await env.DB.prepare("SELECT sender,body,created_at FROM chat_messages WHERE conversation_id=? ORDER BY created_at ASC LIMIT 150").bind(id).all();
  await env.DB.prepare("UPDATE chat_conversations SET unread_customer=0 WHERE id=?").bind(id).run();
  return json({conversation,messages:results.map(m=>({sender:m.sender,body:m.body,createdAt:m.created_at}))});
 }

 if(url.pathname==="/api/analytics"&&request.method==="POST"){
  try{
   const parsed=await readJsonObject(request,8192);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;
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
  const publicResources=new Set(["products","settings","content","pages","gallery","categories","layout","commerce","collections","reviews"]);
  if(resource==="bootstrap"){
   const resourceNames=["products","settings","content","categories","layout","commerce","collections","reviews"];
   const {results=[]}=await env.DB.prepare("SELECT key,value FROM content WHERE key IN ("+resourceNames.map(()=>"?").join(",")+")").bind(...resourceNames).all();
   const storedByKey=new Map(results.map(row=>[row.key,row.value]));
   const values=await Promise.all(resourceNames.map(key=>readResource(env,key,storedByKey.has(key)?{value:storedByKey.get(key)}:null)));
   return json(Object.fromEntries(resourceNames.map((key,index)=>[key,publicStorefrontValue(key,values[index])])));
  }
  if(!publicResources.has(resource))return json({error:"Nepoznat sadržaj."},400);
  const value=await readResource(env,resource);
  return json(publicStorefrontValue(resource,value));
 }
 if(url.pathname==="/api/media")return mediaResponse(request,env,url.searchParams.get("id")||"");
 if(url.pathname==="/api/delivery/availability"&&request.method==="GET"){
  const date=clean(url.searchParams.get("date"),10),valid=isDateKey(date);
  if(!valid)return json({error:"Odaberite ispravan datum."},400);
  const commerce=await readResource(env,"commerce"),now=new Date(),today=localClock(now).date,maxDays=Math.max(1,Math.min(90,Number(commerce.maxAdvanceDays)||45)),latest=addDays(today,maxDays);
  if(date<today||date>latest)return json({error:"Datum nije u dozvoljenom periodu."},400);
  const hours=safeHours(commerce.businessHours),slots=commerce.deliveryEnabled===false?[]:eligibleSlots(hours,activeDeliverySlots(commerce),date,now),capacity=Math.max(1,Math.min(100,Number(commerce.maxOrdersPerSlot)||4));
  const availability=await Promise.all(slots.map(async slot=>{
   const row=await env.DB.prepare("SELECT COUNT(*) AS count FROM orders WHERE status<>'Otkazano' AND json_extract(customer_json,'$.delivery.date')=? AND json_extract(customer_json,'$.delivery.slotId')=?").bind(date,clean(slot.id,40)).first();
   const booked=Number(row?.count||0),remaining=Math.max(0,capacity-booked);
   return {id:clean(slot.id,40),label:clean(slot.label,60),capacity,booked,remaining,available:remaining>0};
  }));
  return json({date,slots:availability,businessStatus:businessStatus(hours,now)});
 }
 if(url.pathname==="/api/coupons/validate"&&request.method==="POST"){
  const parsed=await readJsonObject(request,8192);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value,code=clean(body.code,40).toUpperCase(),subtotal=Math.max(0,Number(body.subtotal)||0),eligibleSubtotal=Math.max(0,Number(body.eligibleSubtotal)||0);
  if(!code)return json({error:"Unesite promotivni kod."},400);
  const coupons=await readResource(env,"coupons"),now=new Date().toISOString();
  const coupon=(Array.isArray(coupons)?coupons:[]).find(x=>String(x.code||"").toUpperCase()===code&&x.active!==false);
  if(!coupon)return json({error:"Promotivni kod nije važeći."},404);
  if(coupon.startsAt&&now<coupon.startsAt)return json({error:"Promotivni kod još nije aktivan."},400);
  if(coupon.endsAt&&now>coupon.endsAt)return json({error:"Promotivni kod je istekao."},400);
  if(Number(coupon.usageLimit)>0&&Number(coupon.usedCount||0)>=Number(coupon.usageLimit))return json({error:"Promotivni kod je dostigao maksimalan broj korištenja."},400);
  const discountBase=coupon.type==="bouquet_percent"?eligibleSubtotal:subtotal;
  if(coupon.type==="bouquet_percent"&&eligibleSubtotal<=0)return json({error:"Promotivni kod važi samo za bukete."},400);
  if(discountBase<Number(coupon.minSubtotal||0))return json({error:"Minimalni iznos za ovaj kod je "+Number(coupon.minSubtotal||0)+" KM."},400);
  const discount=coupon.type==="fixed"?Math.min(discountBase,Math.max(0,Number(coupon.value)||0)):Math.min(discountBase,discountBase*Math.min(100,Math.max(0,Number(coupon.value)||0))/100);
    return json({ok:true,code,type:coupon.type,value:Number(coupon.value)||0,discount:Math.round(discount*100)/100});
 }
 if(["/api/payment-proof","/api/payment-report"].includes(url.pathname)&&request.method==="POST"){
  const reportOnly=url.pathname==="/api/payment-report";
  const parsed=await readJsonObject(request,reportOnly?1024:660000);if(!parsed.ok)return json({error:parsed.error},parsed.status);
  const {id,token,contentType,base64}=parsed.value;
  if(typeof id!=="string"||!/^[a-f0-9-]{36}$/.test(id)||typeof token!=="string"||!/^[a-f0-9]{64}$/.test(token))return json({error:"Privatni link nije važeći."},403);
  const order=await env.DB.prepare("SELECT payment_method,customer_json,status,created_at FROM orders WHERE id=?").bind(id).first();
  const c=order?JSON.parse(order.customer_json):{};
  if(!order||order.payment_method!==BANK_METHOD||!c.checkoutRequestId||token!==await bankToken(id,c.checkoutRequestId)||Date.now()-Date.parse(order.created_at)>30*86400000)return json({error:"Privatni link nije važeći ili je istekao."},403);
  if(order.status==="Otkazano"||c.paymentConfirmedAt)return json({error:"Narudžba je otkazana ili je uplata već provjerena."},409);
  const notifyAdmin=async(kind)=>{
   try{
    const settings=await readResource(env,"settings"),reference=c.paymentReference||bankReference(id);
    const text=kind==="proof"?"Kupac je priložio potvrdu uplate.":"Kupac je prijavio da je izvršio uplatu.";
    await sendTransactionalEmail(env,{to:clean(settings.notificationEmail||env.ADMIN_EMAIL,160),idempotencyKey:"bank-"+kind+"/"+id,subject:text+" "+reference,text:text+" Referenca: "+reference+" — provjerite promet na računu i narudžbu u administraciji. Uplata nije potvrđena.",html:"<p>"+htmlSafe(text)+"</p><p>Referenca: <b>"+htmlSafe(reference)+"</b></p><p>Provjerite promet na računu. Uplata nije potvrđena.</p><p><a href='https://cvjecaramagnolija.com/admin'>Otvori administraciju</a></p>"});
   }catch{console.error("Magnolija payment admin notification failed");}
  };
  if(reportOnly){
   const now=new Date().toISOString();
   const updated=await env.DB.prepare("UPDATE orders SET customer_json=json_set(customer_json,'$.paymentReportedAt',?,'$.paymentStatus','Kupac prijavio uplatu – čeka provjeru') WHERE id=? AND payment_method=? AND status<>'Otkazano' AND json_extract(customer_json,'$.paymentConfirmedAt') IS NULL AND json_extract(customer_json,'$.paymentReportedAt') IS NULL AND json_extract(customer_json,'$.paymentProofAt') IS NULL").bind(now,id,BANK_METHOD).run();
   if(updated.meta?.changes){ctx.waitUntil(notifyAdmin("report"));return json({ok:true,message:"Uplata je prijavljena. Čeka ručnu provjeru."});}
   const latest=await env.DB.prepare("SELECT status,customer_json FROM orders WHERE id=?").bind(id).first();
   const lc=JSON.parse(latest?.customer_json||"{}");
   if(!latest||latest.status==="Otkazano"||lc.paymentConfirmedAt)return json({error:"Narudžba je otkazana ili je uplata već provjerena."},409);
   if(lc.paymentReportedAt||lc.paymentProofAt)return json({ok:true,alreadyReported:true,message:"Uplata je već prijavljena i čeka ručnu provjeru."});
   return json({error:"Prijava nije spremljena. Pokušajte ponovo."},409);
  }
  if(!["image/jpeg","image/png"].includes(contentType)||!validRasterImage(base64,contentType,480000))return json({error:"Priložite JPG ili PNG sliku do 480 KB."},400);
  await ensurePaymentProofs(env);
  const now=new Date().toISOString();
  const result=await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO payment_proofs(order_id,content_type,base64,created_at) SELECT id,?,?,? FROM orders WHERE id=? AND payment_method=? AND status<>'Otkazano' AND json_extract(customer_json,'$.paymentConfirmedAt') IS NULL").bind(contentType,base64,now,id,BANK_METHOD),
   env.DB.prepare("UPDATE orders SET customer_json=json_set(customer_json,'$.paymentProofAt',?,'$.paymentReportedAt',COALESCE(json_extract(customer_json,'$.paymentReportedAt'),?),'$.paymentStatus','Potvrda priložena – čeka provjeru') WHERE id=? AND payment_method=? AND status<>'Otkazano' AND json_extract(customer_json,'$.paymentConfirmedAt') IS NULL AND json_extract(customer_json,'$.paymentProofAt') IS NULL AND EXISTS(SELECT 1 FROM payment_proofs WHERE order_id=?)").bind(now,now,id,BANK_METHOD,id)
  ]);
  if(!result[0]?.meta?.changes)return json({error:"Potvrda je već priložena ili je narudžba zatvorena. Kontaktirajte cvjećaru ako je potrebna izmjena."},409);
  ctx.waitUntil(notifyAdmin("proof"));
  return json({ok:true,message:"Potvrda je priložena. Uplata još nije potvrđena."},201);
 }
 if(url.pathname==="/api/orders"&&request.method==="POST"){
  const parsed=await readJsonObject(request,32768);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;
  if(clean(body.website,100))return json({ok:true});
  const checkoutRequestId=clean(body.checkoutRequestId,36);
  let checkoutRequestHash="";
  if(checkoutRequestId){
   if(!/^[a-f0-9-]{36}$/i.test(checkoutRequestId))return json({error:"Neispravna oznaka zahtjeva za narudžbu."},400);
   checkoutRequestHash=await sha256(JSON.stringify(body));
   const previous=await env.DB.prepare("SELECT id,status,customer_json,subtotal,shipping,total FROM orders WHERE json_extract(customer_json,'$.checkoutRequestId')=? LIMIT 1").bind(checkoutRequestId).first();
   if(previous){
    let savedCustomer={};try{savedCustomer=JSON.parse(previous.customer_json||"{}");}catch{}
    if(savedCustomer.checkoutRequestHash!==checkoutRequestHash)return json({error:"Podaci narudžbe su promijenjeni. Ponovo provjerite korpu i pokušajte poslati novu narudžbu."},409);
    return json({ok:true,id:previous.id,status:previous.status,subtotal:previous.subtotal,discount:Number(savedCustomer.discount)||0,shipping:previous.shipping,total:previous.total,delivery:savedCustomer.delivery||{},processing:savedCustomer.processing||null,loyaltyPoints:Number(savedCustomer.loyaltyPointsPending)||0,...await bankOrderFields(previous.id,previous.total,savedCustomer)},200,{"X-Idempotent-Replay":"true"});
   }
  }
  const name=clean(body.name,120),phone=clean(body.phone,40),address=clean(body.address,300),city=clean(body.city,80),dedication=clean(body.dedication,1000);
  if(!name||!phone||!address||!city||!Array.isArray(body.items)||!body.items.length||body.items.length>30)return json({error:"Unesite ime, adresu, grad dostave i telefon te dodajte proizvode."},400);
  const normalizedCity=city.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs");
  if(!["tuzla","kalesija"].includes(normalizedCity))return json({error:"Trenutno dostavljamo isključivo na području Tuzle i Kalesije. Odaberite Tuzlu ili Kalesiju kao grad dostave."},400);
  const [products,settings,commerce,coupons]=await Promise.all(["products","settings","commerce","coupons"].map(key=>readResource(env,key)));
  const requestedPayment=clean(body.paymentMethod||"Pouzećem",40);
  if(!["Pouzećem",BANK_METHOD].includes(requestedPayment))return json({error:"Odaberite pouzeće ili uplatu na račun."},409);
  if(requestedPayment===BANK_METHOD&&!checkoutRequestId)return json({error:"Osvježite stranicu i ponovite narudžbu."},400);
  const items=[];
  for(const entry of body.items){
   const legacyProductIds={"buket-crveni":"10"};
   const requestedProductId=legacyProductIds[clean(entry.id,100)]||clean(entry.id,100);
   const p=products.find(x=>String(x.id)===requestedProductId&&x.available!==false&&x.availabilityStatus!=="unavailable");
   const qty=Math.max(1,Math.min(20,Math.floor(Number(entry.qty)||1)));
   if(!p)return json({error:"Proizvod sa šifrom "+clean(entry.id,100)+" više nije u aktivnoj ponudi ili je označen kao nedostupan. Uklonite taj artikal iz korpe i dodajte ga ponovo iz aktuelne ponude."},400);
   const activeVariants=Array.isArray(p.variants)?p.variants.filter(v=>v.active!==false):[];
   const variant=activeVariants.length?activeVariants.find(v=>v.id===clean(entry.variantId,100)):null;
   if(activeVariants.length&&!variant)return json({error:"Odaberite važeću varijantu proizvoda: "+clean(p.name,120)+"."},400);
   const requestedExtras=Array.isArray(entry.extras)?entry.extras.map(x=>clean(x,100)).slice(0,10):[];
   const activeExtras=Array.isArray(p.extras)?p.extras.filter(x=>x.active!==false):[];
   const extras=[];
   for(const extraId of requestedExtras){
    const extra=activeExtras.find(x=>x.id===extraId);
    if(!extra)return json({error:"Jedan od dodataka više nije dostupan."},400);
    extras.push({id:extra.id,name:clean(extra.name,100),unitPrice:Math.max(0,Number(extra.price)||0),unitCost:extra.costPrice===null||extra.costPrice===undefined?null:Math.max(0,Number(extra.costPrice)||0)});
   }
   const chosenPrice=variant&&Number(variant.price)>0?Number(variant.price):Number(p.price);
   const basePrice=chosenPrice>0?chosenPrice:null;
   const extrasPrice=extras.reduce((sum,x)=>sum+x.unitPrice,0);
   const unitPrice=basePrice===null?null:basePrice+extrasPrice;
   const rawCost=variant&&variant.costPrice!==null&&variant.costPrice!==undefined?variant.costPrice:p.costPrice;const baseCost=rawCost===null||rawCost===undefined||rawCost===""?null:Math.max(0,Number(rawCost)||0);const extrasCostMissing=extras.some(x=>x.unitCost===null);const unitCost=baseCost===null||extrasCostMissing?null:baseCost+extras.reduce((sum,x)=>sum+(Number(x.unitCost)||0),0);
   items.push({id:p.id,name:clean(p.name,160),category:clean(p.category,120),qty,variantId:variant?.id||null,variantName:variant?clean(variant.name,100):"",extras,unitPrice,unitCost,image:clean(p.image,500)});
  }
  const subtotal=items.every(x=>x.unitPrice!==null)?items.reduce((s,x)=>s+x.unitPrice*x.qty,0):null;
  const eligibleSubtotal=items.filter(isBouquetProduct).reduce((sum,item)=>sum+(Number(item.unitPrice)||0)*item.qty,0);
  const couponCode=clean(body.couponCode,40).toUpperCase();
  let appliedCoupon=null,discount=0;
  if(couponCode){
   if(subtotal===null)return json({error:"Promotivni kod može se obračunati tek nakon potvrde cijena proizvoda."},400);
   const now=new Date().toISOString();
   const coupon=(Array.isArray(coupons)?coupons:[]).find(x=>String(x.code||"").toUpperCase()===couponCode&&x.active!==false);
   if(!coupon)return json({error:"Promotivni kod nije važeći."},400);
   if(coupon.startsAt&&now<coupon.startsAt)return json({error:"Promotivni kod još nije aktivan."},400);
   if(coupon.endsAt&&now>coupon.endsAt)return json({error:"Promotivni kod je istekao."},400);
   if(Number(coupon.usageLimit)>0&&Number(coupon.usedCount||0)>=Number(coupon.usageLimit))return json({error:"Promotivni kod je dostigao maksimalan broj korištenja."},400);
   const discountBase=coupon.type==="bouquet_percent"?eligibleSubtotal:subtotal;
   if(coupon.type==="bouquet_percent"&&eligibleSubtotal<=0)return json({error:"Promotivni kod važi samo za bukete."},400);
   if(discountBase<Number(coupon.minSubtotal||0))return json({error:"Minimalni iznos za ovaj kod je "+Number(coupon.minSubtotal||0)+" KM."},400);
   discount=coupon.type==="fixed"?Math.min(discountBase,Math.max(0,Number(coupon.value)||0)):Math.min(discountBase,discountBase*Math.min(100,Math.max(0,Number(coupon.value)||0))/100);
   discount=Math.round(discount*100)/100;
      appliedCoupon={code:couponCode,type:coupon.type,value:Number(coupon.value)||0,discount};
  }
  const deliveryDate=clean(body.deliveryDate,10),slotId=clean(body.deliverySlot,40);
  let delivery={date:deliveryDate,slotId,label:""},deliveryCapacity=0;
  if(commerce.deliveryEnabled!==false){
   if(!isDateKey(deliveryDate))return json({error:"Odaberite ispravan datum dostave."},400);
   const now=new Date(),today=localClock(now).date;
   const maxDays=Math.max(1,Math.min(90,Number(commerce.maxAdvanceDays)||45));
   const latest=addDays(today,maxDays);
   if(deliveryDate<today||deliveryDate>latest)return json({error:"Odabrani datum dostave nije u dozvoljenom periodu."},400);
   const slot=eligibleSlots(safeHours(commerce.businessHours),activeDeliverySlots(commerce),deliveryDate,now).find(x=>x.id===slotId);
   if(!slot)return json({error:body.language==="en"?"This delivery window is no longer available. Choose another date or time.":"Termin nije raspoloživ u radnom vremenu cvjećare. Odaberite drugi datum ili termin.",code:"DELIVERY_HOURS"},409);
   delivery.label=clean(slot.label,60);
   const countRow=await env.DB.prepare("SELECT COUNT(*) AS count FROM orders WHERE status<>'Otkazano' AND json_extract(customer_json,'$.delivery.date')=? AND json_extract(customer_json,'$.delivery.slotId')=?").bind(deliveryDate,slotId).first();
   const capacity=Math.max(1,Math.min(100,Number(commerce.maxOrdersPerSlot)||4));
   deliveryCapacity=capacity;
   if(Number(countRow?.count||0)>=capacity)return json({error:"Termin je popunjen. Odaberite drugi termin dostave."},409);
  }else delivery={date:"",slotId:"",label:"Dogovor s cvjećarom"};
  const deliveryPromo=deliveryCampaign(settings);
  const shipping=deliveryPromo.price;
  if(body.expectedShipping!==undefined&&Number(body.expectedShipping)!==shipping)return json({error:body.language==="en"?"Delivery pricing changed. Review your order and confirm again.":"Cijena dostave se promijenila. Pregledajte novi obračun i ponovite potvrdu.",code:"DELIVERY_PRICE_CHANGED",shipping},409);
  const discountedSubtotal=subtotal===null?null:Math.max(0,subtotal-discount);
  const total=discountedSubtotal===null?null:Math.round((discountedSubtotal+shipping)*100)/100;
  const gift={anonymous:body.senderAnonymous===true,recipientName:clean(body.recipientName,120),recipientPhone:clean(body.recipientPhone,40),message:clean(body.giftMessage,500)};
  const email=clean(body.email,160).toLowerCase();
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Unesite ispravnu e-mail adresu ili ostavite polje prazno."},400);
  const id=crypto.randomUUID(),createdAt=new Date().toISOString();
  const processing=businessStatus(safeHours(commerce.businessHours),new Date(createdAt));
  const customer={processing,language:body.language==="en"?"en":"bs",...reviewConsentFields(body,email,createdAt),name,phone,address,city,shippingZone:normalizedCity==="tuzla"?"Tuzla":"Kalesija",email,displayCurrency:clean(body.displayCurrency,3)==="EUR"?"EUR":"KM",delivery,gift,coupon:appliedCoupon,discount,loyaltyPointsPending:total===null?0:Math.floor(total/10)*Math.max(0,Math.min(100,Number(commerce.loyaltyPointsPer10??1))),...(checkoutRequestId?{checkoutRequestId,checkoutRequestHash}:{}),...(requestedPayment===BANK_METHOD?{paymentStatus:"Čeka uplatu",paymentReference:bankReference(id)}:{})};
  let orderResult;
  if(appliedCoupon){
   const couponStorageRow=await env.DB.prepare("SELECT value FROM content WHERE key='coupons'").first();
   if(!couponStorageRow?.value)return json({error:"Promotivni kod je upravo promijenjen. Provjerite kod i pokušajte ponovo."},409);
   const nextCoupons=(Array.isArray(coupons)?coupons:[]).map(item=>String(item.code||"").toUpperCase()===couponCode?{...item,usedCount:Number(item.usedCount||0)+1}:item);
   const nextCouponsJson=JSON.stringify(nextCoupons);
   const couponUpdate=env.DB.prepare("UPDATE content SET value=?,updated_at=? WHERE key='coupons' AND value=? AND (?=0 OR (SELECT COUNT(*) FROM orders WHERE status<>'Otkazano' AND json_extract(customer_json,'$.delivery.date')=? AND json_extract(customer_json,'$.delivery.slotId')=?) < ?) AND (?='' OR NOT EXISTS(SELECT 1 FROM orders WHERE json_extract(customer_json,'$.checkoutRequestId')=?))")
    .bind(nextCouponsJson,createdAt,couponStorageRow.value,deliveryCapacity?1:0,delivery.date,delivery.slotId,deliveryCapacity,checkoutRequestId,checkoutRequestId);
   const guardedOrderInsert=env.DB.prepare("INSERT INTO orders(id,created_at,status,customer_json,items_json,dedication,payment_method,subtotal,shipping,total,currency) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM content WHERE key='coupons' AND value=?) AND (?=0 OR (SELECT COUNT(*) FROM orders WHERE status<>'Otkazano' AND json_extract(customer_json,'$.delivery.date')=? AND json_extract(customer_json,'$.delivery.slotId')=?) < ?) AND (?='' OR NOT EXISTS(SELECT 1 FROM orders WHERE json_extract(customer_json,'$.checkoutRequestId')=?))")
    .bind(id,createdAt,"Novo",JSON.stringify(customer),JSON.stringify(items),dedication,requestedPayment,subtotal,shipping,total,clean(settings.currency||"KM",8),nextCouponsJson,deliveryCapacity?1:0,delivery.date,delivery.slotId,deliveryCapacity,checkoutRequestId,checkoutRequestId);
   const batchResults=await env.DB.batch([couponUpdate,guardedOrderInsert]);
   if(Number(batchResults[0]?.meta?.changes||0)!==1||Number(batchResults[1]?.meta?.changes||0)!==1){
    if(checkoutRequestId){
     const previous=await env.DB.prepare("SELECT id,status,customer_json,subtotal,shipping,total FROM orders WHERE json_extract(customer_json,'$.checkoutRequestId')=? LIMIT 1").bind(checkoutRequestId).first();
     if(previous){let savedCustomer={};try{savedCustomer=JSON.parse(previous.customer_json||"{}");}catch{}if(savedCustomer.checkoutRequestHash===checkoutRequestHash)return json({ok:true,id:previous.id,status:previous.status,subtotal:previous.subtotal,discount:Number(savedCustomer.discount)||0,shipping:previous.shipping,total:previous.total,delivery:savedCustomer.delivery||{},processing:savedCustomer.processing||null,loyaltyPoints:Number(savedCustomer.loyaltyPointsPending)||0,...await bankOrderFields(previous.id,previous.total,savedCustomer)},200,{"X-Idempotent-Replay":"true"});}
    }
    return json({error:"Promotivni kod ili termin dostave je upravo promijenjen. Provjerite podatke i pokušajte ponovo."},409);
   }
   orderResult=batchResults[1];
  }else{
   orderResult=await env.DB.prepare("INSERT INTO orders(id,created_at,status,customer_json,items_json,dedication,payment_method,subtotal,shipping,total,currency) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (?=0 OR (SELECT COUNT(*) FROM orders WHERE status<>'Otkazano' AND json_extract(customer_json,'$.delivery.date')=? AND json_extract(customer_json,'$.delivery.slotId')=?) < ?) AND (?='' OR NOT EXISTS(SELECT 1 FROM orders WHERE json_extract(customer_json,'$.checkoutRequestId')=?))")
    .bind(id,createdAt,"Novo",JSON.stringify(customer),JSON.stringify(items),dedication,requestedPayment,subtotal,shipping,total,clean(settings.currency||"KM",8),deliveryCapacity?1:0,delivery.date,delivery.slotId,deliveryCapacity,checkoutRequestId,checkoutRequestId).run();
  }
  if(Number(orderResult.meta?.changes||0)!==1){
   if(checkoutRequestId){
    const previous=await env.DB.prepare("SELECT id,status,customer_json,subtotal,shipping,total FROM orders WHERE json_extract(customer_json,'$.checkoutRequestId')=? LIMIT 1").bind(checkoutRequestId).first();
    if(previous){let savedCustomer={};try{savedCustomer=JSON.parse(previous.customer_json||"{}");}catch{}if(savedCustomer.checkoutRequestHash===checkoutRequestHash)return json({ok:true,id:previous.id,status:previous.status,subtotal:previous.subtotal,discount:Number(savedCustomer.discount)||0,shipping:previous.shipping,total:previous.total,delivery:savedCustomer.delivery||{},processing:savedCustomer.processing||null,loyaltyPoints:Number(savedCustomer.loyaltyPointsPending)||0,...await bankOrderFields(previous.id,previous.total,savedCustomer)},200,{"X-Idempotent-Replay":"true"});}
   }
   return json({error:"Termin je upravo popunjen. Odaberite drugi termin dostave."},409);
  }
  ctx.waitUntil(queueMobileEvent(env,"order"));
  const bank=requestedPayment===BANK_METHOD?await bankDetails(id,total,customer):null;
  const paymentText=bank?"Uplata na račun – čeka uplatu (referenca "+bank.reference+")":"Pouzećem";
  const bankInstructions=bank?(total===null?"Cijena je na upit. Ne uplaćujte dok vam cvjećara ne potvrdi konačan iznos.":"Uplatite "+total.toFixed(2)+" KM na poslovni račun.")+"\nPrimalac: "+bank.beneficiary+"\nBanka: "+bank.bank+"\nRačun: "+bank.account+"\nAdresa: "+bank.address+"\nSvrha: Narudžba "+bank.reference+"\nMobilno bankarstvo: u aplikaciji svoje banke odaberite novo domaće plaćanje u KM (BAM), unesite gore navedene podatke i provjerite ih prije potvrde naloga. Ne morate biti klijent NLB banke.\nZa uplatu iz inostranstva prvo zatražite potvrđene devizne instrukcije od cvjećare (062 149 150).\nPrivatni link za prijavu uplate i opcionalno prilaganje potvrde: "+bank.proofUrl+"\nUplata se smatra primljenom tek nakon ručne provjere.":"";
  const bankHtml=bank?"<p>"+htmlSafe(bankInstructions.split("\nPrivatni link")[0]).replaceAll("\n","<br>")+"</p><p><a href='"+htmlSafe(bank.proofUrl)+"'>Prijavite uplatu / priložite potvrdu (opcionalno)</a></p><p>Uplata se smatra primljenom tek nakon ručne provjere.</p>":"";
  const orderLines=items.map(item=>htmlSafe(item.name)+" × "+item.qty).join("<br>");
  const adminRecipient=clean(settings.notificationEmail||env.ADMIN_EMAIL,160);
  const orderText="Nova narudžba "+id+"\nKupac: "+name+"\nTelefon: "+phone+"\nAdresa: "+address+"\nGrad: "+city+"\nTrošak dostave: "+shipping+" KM\nDostava: "+(delivery?.date||"Po dogovoru")+" "+(delivery?.label||"")+"\nUkupno: "+(total===null?"potvrđuje se":total+" KM")+"\nPlaćanje: "+paymentText;
  const notifications=[sendTransactionalEmail(env,{to:adminRecipient,idempotencyKey:"order-admin/"+id,subject:"Nova narudžba #"+id.slice(0,8)+(bank?" – čeka uplatu":"")+" – Cvjećara Magnolija",text:orderText+(gift.anonymous?"\nANONIMNA DOSTAVA – ne otkrivati identitet pošiljaoca primaocu.":"")+"\n"+processingMessage(processing),html:"<h2>Nova narudžba</h2>"+(gift.anonymous?"<p><strong>ANONIMNA DOSTAVA – ne otkrivati identitet pošiljaoca primaocu.</strong></p>":"")+"<p><b>Broj:</b> "+htmlSafe(id)+"</p><p><b>Kupac:</b> "+htmlSafe(name)+"</p><p><b>Telefon:</b> "+htmlSafe(phone)+"</p><p><b>Adresa:</b> "+htmlSafe(address)+"</p><p><b>Grad:</b> "+htmlSafe(city)+"</p><p><b>Trošak dostave:</b> "+shipping+" KM</p><p><b>Dostava:</b> "+htmlSafe((delivery?.date||"Po dogovoru")+" "+(delivery?.label||""))+"</p><p><b>Proizvodi:</b><br>"+orderLines+"</p><p><b>Ukupno:</b> "+htmlSafe(total===null?"Potvrđuje se":total+" KM")+"</p><p>Plaćanje: "+htmlSafe(paymentText)+"</p>"})];
  if(email){const customerText="Poštovani/a "+name+",\n\nZaprimili smo vašu narudžbu #"+id.slice(0,8).toUpperCase()+".\n\n"+items.map(item=>item.name+" × "+item.qty+" — "+(item.unitPrice===null?"cijena se potvrđuje":(item.unitPrice*item.qty).toFixed(2)+" KM")).join("\n")+"\n\nMeđuzbir: "+(subtotal===null?"potvrđuje se":subtotal.toFixed(2)+" KM")+"\nPopust: "+discount.toFixed(2)+" KM\nDostava: "+shipping.toFixed(2)+" KM\nUkupno: "+(total===null?"potvrđuje se":total.toFixed(2)+" KM")+"\nTermin dostave: "+(delivery.date||"Po dogovoru")+" "+(delivery.label||"")+"\nNačin plaćanja: "+paymentText+"\n"+bankInstructions+"\n\nJavit ćemo vam se radi potvrde detalja. Hvala na povjerenju!\nCvjećara Magnolija";const customerHtml="<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#302c27;line-height:1.6'><h2 style='color:#29392e'>Hvala na narudžbi, "+htmlSafe(name)+"!</h2><p>Vaša narudžba je zaprimljena i čeka potvrdu našeg tima.</p><p><b>Broj narudžbe:</b> #"+htmlSafe(id.slice(0,8).toUpperCase())+"</p><table style='width:100%;border-collapse:collapse'><tbody>"+items.map(item=>"<tr><td style='padding:9px 0;border-bottom:1px solid #eee'>"+htmlSafe(item.name)+" × "+item.qty+"</td><td style='text-align:right;border-bottom:1px solid #eee'>"+(item.unitPrice===null?"Na upit":(item.unitPrice*item.qty).toFixed(2)+" KM")+"</td></tr>").join("")+"</tbody></table><p>Međuzbir: "+(subtotal===null?"Potvrđuje se":subtotal.toFixed(2)+" KM")+"<br>Popust: "+discount.toFixed(2)+" KM<br>Dostava: "+shipping.toFixed(2)+" KM<br><b>Ukupno: "+(total===null?"Potvrđuje se":total.toFixed(2)+" KM")+"</b></p><p><b>Dostava:</b> "+htmlSafe((delivery.date||"Po dogovoru")+" "+(delivery.label||""))+"<br><b>Plaćanje:</b> "+htmlSafe(paymentText)+"</p>"+bankHtml+"<p>Javit ćemo vam se radi potvrde detalja i dostave.</p><p>Srdačno,<br><b>Cvjećara Magnolija</b></p></div>";notifications.push(sendTransactionalEmail(env,{to:email,idempotencyKey:"order-customer/"+id,subject:"Potvrda narudžbe #"+id.slice(0,8).toUpperCase()+" – Cvjećara Magnolija",text:customerText+"\n\n"+processingMessage(processing,customer.language),html:customerHtml.replace("</div>","<p>"+htmlSafe(processingMessage(processing,customer.language))+"</p></div>")}));}
  ctx.waitUntil(Promise.all(notifications));
  return json({ok:true,id,status:"Novo",subtotal,discount,shipping,total,delivery,processing,loyaltyPoints:customer.loyaltyPointsPending,...await bankOrderFields(id,total,customer)},201);
 }
 if(url.pathname==="/api/marketing-leads"&&request.method==="POST"){
  const parsed=await readJsonObject(request,16384);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;
  if(clean(body.website,120))return json({ok:true});
  const kind=clean(body.kind,20),name=clean(body.name,100),email=clean(body.email,160).toLowerCase(),phone=clean(body.phone,40);
  if(!["reminder","subscription","event"].includes(kind)||!name||(!email&&!phone)||email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return json({error:"Unesite ime i ispravan e-mail ili broj telefona."},400);
  const lead={id:crypto.randomUUID(),kind,name,email,phone,createdAt:new Date().toISOString(),status:"Novo",consent:body.consent===true};
  if(!lead.consent)return json({error:"Potrebna je saglasnost za obradu podataka radi odgovora na upit."},400);
  if(kind==="reminder"){
   const date=clean(body.date,10),eventType=clean(body.eventType,40);
   if(!isDateKey(date)||date<new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Sarajevo"})||!eventType||!email)return json({error:"Za podsjetnik unesite e-mail, datum i vrstu prilike."},400);
   lead.date=date;lead.eventType=eventType;lead.recurring=body.recurring===true;lead.reminderSentYear=0;
  }else if(kind==="subscription"){
   const frequency=clean(body.frequency,30),budget=Number(body.budget)||0;
   if(!["Sedmično","Dvosedmično","Mjesečno"].includes(frequency))return json({error:"Odaberite učestalost dostave."},400);
   lead.frequency=frequency;lead.budget=budget>0?Math.min(1000,budget):0;lead.note=clean(body.note,500);
  }else{
   const eventDate=clean(body.date,10),eventType=clean(body.eventType,60),guests=Math.max(0,Math.min(5000,Math.floor(Number(body.guests)||0)));
   if(!eventType)return json({error:"Odaberite vrstu događaja."},400);
   if(eventDate&&!isDateKey(eventDate))return json({error:"Unesite ispravan datum događaja."},400);
   lead.date=eventDate;lead.eventType=eventType;lead.guests=guests;lead.note=clean(body.note,700);
  }
  await appendResourceStatement(env,"marketingLeads",lead,3000).run();
  return json({ok:true,message:kind==="reminder"?"Podsjetnik je evidentiran.":"Upit je zaprimljen. Kontaktirat ćemo vas radi dogovora."},201);
 }
 if(url.pathname==="/api/reviews"&&request.method==="POST"){
  const parsed=await readJsonObject(request,700000);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;
  const productId=clean(body.productId,100),name=clean(body.name,80),comment=clean(body.comment,1200),rating=Math.round(Number(body.rating));
  if(!productId||!name||!comment||rating<1||rating>5)return json({error:"Unesite ime, ocjenu od 1 do 5 i komentar."},400);
  const products=await readResource(env,"products");
  if(!products.some(item=>item.id===productId&&item.available!==false))return json({error:"Proizvod nije pronađen."},404);
  let photoUrl="";
  if(body.photo){
   const photo=body.photo;
   if(!["image/jpeg","image/png","image/webp"].includes(photo.contentType)||!validRasterImage(photo.base64,photo.contentType,480000))return json({error:"Fotografija recenzije mora biti ispravan JPG, PNG ili WEBP do 480 KB."},400);
   const imageId=crypto.randomUUID();
   photoUrl="/api/media?id="+imageId;
  }
  const review={id:crypto.randomUUID(),productId,name,rating,comment,photoUrl,createdAt:new Date().toISOString(),approved:false};
  const reviewStatements=[];
  if(body.photo)reviewStatements.push(env.DB.prepare("INSERT INTO media(id,content_type,data_base64,created_at) VALUES(?,?,?,?)").bind(photoUrl.split("=").pop(),body.photo.contentType,body.photo.base64,review.createdAt));
  reviewStatements.push(appendResourceStatement(env,"reviews",review,1000,review.createdAt));
  await env.DB.batch(reviewStatements);
  return json({ok:true,message:"Recenzija je zaprimljena i bit će prikazana nakon pregleda."},201);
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
   return json({error:"Aktivacija nije uspjela. Pokušajte ponovo ili kontaktirajte podršku. Referenca: "+stage+"."},500);
  }
 }
 if(url.pathname==="/api/admin/login"&&request.method==="POST"){
  const auth=await env.DB.prepare("SELECT password_hash,salt FROM admin_auth WHERE id=1").first();
  if(!auth?.password_hash)return json({error:"Prvo postavite administratorsku lozinku na /admin."},503);
  const contentLength=Number(request.headers.get("content-length")||0);
  if(contentLength>8192)return json({error:"Zahtjev je prevelik."},413);
  let body;try{body=await request.json();}catch{return json({error:"Neispravan zahtjev za prijavu."},400);}
  if(!body||typeof body!=="object"||Array.isArray(body))return json({error:"Neispravan zahtjev za prijavu."},400);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_login_attempts (ip_hash TEXT NOT NULL, attempted_at TEXT NOT NULL)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_ip_time ON admin_login_attempts(ip_hash,attempted_at)").run();
  const clientIp=request.headers.get("CF-Connecting-IP")||"unknown";
  const ipHash=await sha256(clientIp+"|"+auth.salt);
  await env.DB.prepare("DELETE FROM admin_login_attempts WHERE julianday(attempted_at)<julianday('now','-1 day')").run();
  const recentAttempts=await env.DB.prepare("SELECT COUNT(*) AS total FROM admin_login_attempts WHERE ip_hash=? AND julianday(attempted_at)>=julianday('now','-15 minutes')").bind(ipHash).first();
  if(Number(recentAttempts?.total||0)>=10)return json({error:"Previše neuspješnih pokušaja. Pokušajte ponovo za 15 minuta."},429);
  const failedLogin=async()=>env.DB.prepare("INSERT INTO admin_login_attempts(ip_hash,attempted_at) VALUES(?,?)").bind(ipHash,new Date().toISOString()).run();
  const supplied=String(body.password||"");
  const savedEmail=await env.DB.prepare("SELECT value FROM content WHERE key='adminAccount'").first();
  let configuredEmail="";try{configuredEmail=JSON.parse(savedEmail?.value||"{}").email||"";}catch{}
  const expectedEmail=clean(configuredEmail||env.ADMIN_EMAIL||"",200).toLowerCase();
  if(expectedEmail&&clean(body.email,200).toLowerCase()!==expectedEmail){await failedLogin();return json({error:"Neispravna e-mail adresa ili lozinka."},401);}
  if(supplied.length<12||supplied.length>128){await failedLogin();return json({error:"Neispravna e-mail adresa ili lozinka."},401);}
  const passwordHash=await derivePassword(supplied,auth.salt);
  if(passwordHash!==auth.password_hash){await failedLogin();return json({error:"Neispravna e-mail adresa ili lozinka."},401);}
  await env.DB.prepare("DELETE FROM admin_login_attempts WHERE ip_hash=?").bind(ipHash).run();
  return json({ok:true,token:await tokenFor(auth.password_hash,body.rememberMe===true)});
 }
 if(url.pathname==="/api/admin/account"&&request.method==="GET"){
  if(!await authorized(request,env))return json({error:"Prijava je istekla. Prijavite se ponovo."},401);
  const row=await env.DB.prepare("SELECT value FROM content WHERE key='adminAccount'").first();
  let saved={};try{saved=JSON.parse(row?.value||"{}");}catch{}
  return json({email:clean(saved.email||env.ADMIN_EMAIL||"",200)});
 }
 if(url.pathname==="/api/admin/account"&&request.method==="PUT"){
  if(!await authorized(request,env))return json({error:"Prijava je istekla. Prijavite se ponovo."},401);
  const body=await request.json(),email=clean(body.email,200).toLowerCase(),currentPassword=String(body.currentPassword||"");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Unesite ispravnu e-mail adresu."},400);
  if(currentPassword.length<12||currentPassword.length>128)return json({error:"Unesite trenutnu administratorsku lozinku."},400);
  const auth=await env.DB.prepare("SELECT password_hash,salt FROM admin_auth WHERE id=1").first();
  if(!auth?.password_hash)return json({error:"Administracija nije aktivirana."},503);
  if(await derivePassword(currentPassword,auth.salt)!==auth.password_hash)return json({error:"Trenutna lozinka nije ispravna."},401);
  await writeResource(env,"adminAccount",{email});
  return json({ok:true,email,message:"E-mail za prijavu je promijenjen."});
 }
 if(url.pathname.startsWith("/api/admin")){
  if(!await authorized(request,env))return json({error:"Prijava je istekla. Prijavite se ponovo."},401);
  if(url.pathname==="/api/admin/marketing-ai"&&request.method==="POST"){
   if(!env.AI&&!env.OPENAI_API_KEY)return json({error:"AI servis nije konfigurisan. Dodajte Workers AI binding (AI) ili OPENAI_API_KEY u Cloudflare Worker secrets."},503);
   const parsed=await readJsonObject(request,12000);if(!parsed.ok)return json({error:parsed.error},parsed.status);
   const body=parsed.value,action=clean(body.action,30),product=clean(body.product,180),occasion=clean(body.occasion,100),tone=clean(body.tone,100),price=clean(body.price,40),flowers=clean(body.flowers,250),colors=clean(body.colors,160),creativeBrief=clean(body.creativeBrief,1200);
   if(!product)return json({error:"Unesite naziv buketa ili proizvoda."},400);
   if(!["copy","video-plan"].includes(action))return json({error:"Nepoznata AI radnja."},400);
   const prompt=action==="copy"
    ?"Ti si premium kreativni direktor, copywriter i florist za Cvjećaru Magnolija (Tuzla; dostava Tuzla i Kalesija). Kreiraj kompletan AI sadržaj koji zvuči toplo, poetično, profinjeno i ljudski, bez klišea i pretjeranih prodajnih fraza. Vrati JSON keys: description (opis web shopa), seoTitle, seoDescription, instagramCaption, facebookCaption, reelText, visualBrief, hashtags (string), photoMessages (array od 5 kratkih originalnih poruka za stavljanje na fotografije), photoTypography (jedna od serif, hand, sans), photoTextPlacement (array pozicija top, center, bottom), photoStyle (kratka preporuka vizualnog stila). Poruke neka budu nježne, emotivne i vezane uz cvijeće, ljubav, zahvalnost, radost, pažnju ili prigodu; različite, bez ponavljanja i prirodne na bosanskom. Svaka foto poruka najviše 8 riječi. Ton "+tone+"; prigoda "+occasion+". Proizvod: "+product+". Cvijeće: "+flowers+". Boje: "+colors+". Cijena: "+(price||"nije navedena")+". Ne izmišljaj cvijeće, cijene ili detalje; cijenu koristi samo ako je unijeta. JSON only."
    :"Ti si svjetski kreativni direktor luksuznih floralnih kampanja, editorial fotograf i filmski montažer za Cvjećaru Magnolija. Režiraj Reel od 15–20 sekundi kao premium beauty/fashion reklamu, nikako generički slideshow. Samo postojeći mediji; ne tvrdi da generiraš nove video kadrove. Vrati JSON keys: headline, ending, templateId, sceneCaptions (jedan jedinstven caption po medijskoj sceni, 3–7 riječi, bosanski, bez klišea), captionPlacement (top/center/bottom), fontStyle (serif/hand/sans), transitionStyle (editorial/cinematic/romantic/soft/dynamic), transitionSequence (valid: soft/fade/slide/wipe-left/iris/dip/cut), motionSequence (in/out/left/right/none), colorMood, pacing (slow/medium/dynamic), sceneDirection (array objekata za svaku medijsku scenu: shotRole (hero/detail/texture/emotion/closing), cameraMove (slow-push-in/slow-pull-back/controlled-pan-left/controlled-pan-right/static), focus (opis fokusa na stvarnom motivu), grade (warm-editorial/neutral-luxury/romantic-blush), durationSeconds (2.5–4.0)). Otvaranje: hero buket u punom sjaju. Sredina: izmjena detalja latica, kompozicije, teksture i širokog aranžmana samo ako postoje na mediju. Emocionalni vrhunac, pa čist, nenatrpan brand end-card. Raznolikost kadrova, vizualna kontinuitet i namjerni ritam; ne ponavljaj isti pokret u susjednim scenama. Pokreti spori, stabilni i fizički uvjerljivi; kamera ne smije odsjeći važne dijelove buketa. slow-push-in i slow-pull-back vrlo su suptilni; kontrolirani panovi mali i glatki; static samo za kadar koji već ima snažnu kompoziciju. Grade označi tačno kao warm-editorial, neutral-luxury ili romantic-blush i prilagodi motivu. Realne boje cvijeća i prirodna tekstura latica su prioritet; suptilni topli highlights, mekane sjene, profinjeni ivory/blush/burgundy. Bez agresivnog saturation, vignette, glow, ukrasa, okvira, umjetnog bokeh ili preset-look. Captions su originalni, kratki i vezani za kontekst prigode; izbjegavaj generičke ponovljene fraze, ne prekrivaj cvjetni hero. Tipografija editorial, minimalna, puno negativnog prostora, ne prekrivaj buket. templateId prefer cinema ili luxury, love samo za izrazito romantičnu prigodu, minimal samo ako se traži. Uključi praktično režijski razrađene captions za svaki medij, bez izmišljanja proizvoda ili scene. Namjena "+occasion+"; ton "+tone+". Postojeći mediji "+product+". Instrukcija korisnika "+(creativeBrief||"Režiraj premium cinematic floral kampanju, kao skupa luksuzna brendirana reklama")+". JSON only.";
   try{
    let output;
    if(env.AI){
     const result=await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast",{max_tokens:3072,temperature:0.35,messages:[{role:"system",content:"Return exactly one complete JSON object. No markdown fences, no commentary, no trailing commas. Keep values concise. Required keys must be present. Ensure valid JSON syntax."},{role:"user",content:prompt}]});
     output=result?.response||result?.result?.response||result;
    }else{
     const response=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:env.OPENAI_MODEL||"gpt-4o-mini",temperature:.7,response_format:{type:"json_object"},messages:[{role:"system",content:"You are a professional florist marketing copywriter and creative video director. Output valid JSON only."},{role:"user",content:prompt}]})});
     if(!response.ok)return json({error:"AI servis je vratio grešku ("+response.status+")."},502);
     const data=await response.json();output=data.choices?.[0]?.message?.content;
    }
    if(typeof output!=="string")output=JSON.stringify(output);
    const cleaned=output.replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"").trim();
    let result=null;let parseError=null;const candidates=[cleaned];const firstBrace=cleaned.indexOf("{"),lastBrace=cleaned.lastIndexOf("}");if(firstBrace>=0&&lastBrace>firstBrace)candidates.push(cleaned.slice(firstBrace,lastBrace+1));for(const candidate of candidates){try{const parsed=JSON.parse(candidate.replace(/,\s*([}\]])/g,"$1"));if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed)){result=parsed;break;}}catch(e){parseError=e;}}if(!result){console.error("Magnolija AI JSON parse failed",String(parseError?.message||"parse error"),"outputLength",cleaned.length);return json({error:"AI odgovor nije bio potpun. Pokušajte ponovo."},502);}return json({ok:true,result});
   }catch(error){console.error("Magnolija AI generation failed",String(error?.message||error));return json({error:"AI generisanje trenutno nije dostupno."},502);}
  }
  if(url.pathname==="/api/admin/mobile-device"&&request.method==="POST")return registerMobile(request,env);
  if(url.pathname==="/api/admin/seo-growth-notes"){
   if(!["GET","PUT"].includes(request.method))return json({error:"Metoda nije podržana."},405);
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS seo_growth_notes (id INTEGER PRIMARY KEY CHECK(id=1), notes TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
   if(request.method==="GET"){
    const row=await env.DB.prepare("SELECT notes,updated_at AS updatedAt FROM seo_growth_notes WHERE id=1").first();
    return json(row||{notes:"",updatedAt:null},200,{"Cache-Control":"no-store"});
   }
   const parsed=await readJsonObject(request,262144);if(!parsed.ok)return json({error:parsed.error},parsed.status);
   const {notes}=parsed.value;
   if(typeof notes!=="string"||notes.length>20000)return json({error:"Evidencija mora imati najviše 20000 znakova."},400);
   const updatedAt=new Date().toISOString();
   await env.DB.prepare("INSERT INTO seo_growth_notes(id,notes,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET notes=excluded.notes,updated_at=excluded.updated_at").bind(notes,updatedAt).run();
   return json({ok:true,updatedAt},200,{"Cache-Control":"no-store"});
  }
  if(url.pathname==="/api/admin/seo-daily"){
   if(request.method!=="GET")return json({error:"Metoda nije podržana."},405);
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS seo_catalogue_daily (day TEXT PRIMARY KEY,total INTEGER NOT NULL,warnings INTEGER NOT NULL,created_at TEXT NOT NULL)").run();
   const {results=[]}=await env.DB.prepare("SELECT day,total,warnings,created_at AS at FROM seo_catalogue_daily ORDER BY day DESC LIMIT 90").all();
   return json(results,200,{"Cache-Control":"no-store"});
  }
  if(url.pathname==="/api/admin/seo-audit-history"){
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS seo_audit_history (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, total INTEGER NOT NULL, warnings INTEGER NOT NULL)").run();
   if(request.method==="GET"){
    const {results=[]}=await env.DB.prepare("SELECT created_at AS at,total,warnings FROM seo_audit_history ORDER BY created_at DESC LIMIT 90").all();
    return json(results,200,{"Cache-Control":"no-store"});
   }
   if(request.method==="POST"){
    const parsed=await readJsonObject(request,2048);if(!parsed.ok)return json({error:parsed.error},parsed.status);
    const {total,warnings}=parsed.value;
    if(!Number.isInteger(total)||total<1||total>10000||!Number.isInteger(warnings)||warnings<0||warnings>total)return json({error:"Neispravan rezultat provjere."},400);
    await env.DB.batch([
     env.DB.prepare("INSERT INTO seo_audit_history(id,created_at,total,warnings) VALUES(?,?,?,?)").bind(crypto.randomUUID(),new Date().toISOString(),total,warnings),
     env.DB.prepare("DELETE FROM seo_audit_history WHERE id NOT IN (SELECT id FROM seo_audit_history ORDER BY created_at DESC,id DESC LIMIT 90)")
    ]);
    return json({ok:true},200,{"Cache-Control":"no-store"});
   }
   return json({error:"Metoda nije podržana."},405);
  }
  if(url.pathname==="/api/admin/chat"){
   await ensureChatTables(env);
   if(request.method==="GET"){
    const id=clean(url.searchParams.get("id"),40);
    if(id){
     const conversation=await env.DB.prepare("SELECT id,visitor_name,status,created_at,updated_at,last_message_at,unread_admin,unread_customer FROM chat_conversations WHERE id=?").bind(id).first();
     if(!conversation)return json({error:"Razgovor nije pronađen."},404);
     const {results=[]}=await env.DB.prepare("SELECT id,sender,body,created_at FROM chat_messages WHERE conversation_id=? ORDER BY created_at ASC LIMIT 250").bind(id).all();
     await env.DB.prepare("UPDATE chat_conversations SET unread_admin=0 WHERE id=?").bind(id).run();
     return json({conversation,messages:results.map(m=>({id:m.id,sender:m.sender,body:m.body,createdAt:m.created_at}))});
    }
    const {results=[]}=await env.DB.prepare("SELECT c.id,c.visitor_name,c.status,c.created_at,c.updated_at,c.last_message_at,c.last_sender,c.unread_admin,c.unread_customer,(SELECT body FROM chat_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message FROM chat_conversations c ORDER BY c.last_message_at DESC LIMIT 100").all();
    return json(results);
   }
   if(request.method==="POST"){
    const parsed=await readJsonObject(request,8192);if(!parsed.ok)return json({error:parsed.error},parsed.status);
    const body=parsed.value,id=clean(body.id,40),message=clean(body.message,2000),now=new Date().toISOString();
    if(!/^[a-f0-9-]{36}$/i.test(id)||!message)return json({error:"Unesite poruku za odgovor."},400);
    const conversation=await env.DB.prepare("SELECT status FROM chat_conversations WHERE id=?").bind(id).first();
    if(!conversation)return json({error:"Razgovor nije pronađen."},404);
    if(conversation.status!=="open")return json({error:"Razgovor je zatvoren. Prvo ga ponovo otvorite."},409);
    await env.DB.batch([
     env.DB.prepare("INSERT INTO chat_messages(id,conversation_id,sender,body,created_at) VALUES(?,?,'admin',?,?)").bind(crypto.randomUUID(),id,message,now),
     env.DB.prepare("UPDATE chat_conversations SET updated_at=?,last_message_at=?,last_sender='admin',unread_customer=unread_customer+1 WHERE id=?").bind(now,now,id)
    ]);
    return json({ok:true,createdAt:now});
   }
   if(request.method==="PATCH"){
    const parsed=await readJsonObject(request,4096);if(!parsed.ok)return json({error:parsed.error},parsed.status);
    const id=clean(parsed.value.id,40),action=clean(parsed.value.action,20);
    if(!/^[a-f0-9-]{36}$/i.test(id)||!["close","reopen","read"].includes(action))return json({error:"Neispravna radnja razgovora."},400);
    const status=action==="close"?"closed":action==="reopen"?"open":null;
    if(status)await env.DB.prepare("UPDATE chat_conversations SET status=?,updated_at=? WHERE id=?").bind(status,new Date().toISOString(),id).run();
    else await env.DB.prepare("UPDATE chat_conversations SET unread_admin=0 WHERE id=?").bind(id).run();
    return json({ok:true});
   }
   return json({error:"Metoda nije podržana."},405);
  }

  if(url.pathname==="/api/admin/studio/remove-background"&&request.method==="POST"){
   if(!env.IMAGES||typeof env.IMAGES.input!=="function")return json({error:"Cloudflare Images AI nije povezan s administracijskim serverom."},503);
   const contentType=(request.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
   if(!["image/png","image/jpeg","image/webp"].includes(contentType))return json({error:"Podržani su PNG, JPG i WEBP formati."},415);
   const declaredLength=Number(request.headers.get("content-length")||0);
   if(declaredLength>12*1024*1024)return json({error:"Fotografija je prevelika. Pokušaj s fotografijom do 12 MB."},413);
   if(!request.body)return json({error:"Fotografija nije primljena."},400);
   try{
    const imageBytes=await request.arrayBuffer();
    if(!imageBytes.byteLength||imageBytes.byteLength>12*1024*1024)return json({error:"Fotografija je prazna ili veća od 12 MB."},413);
    const imageStream=new Response(imageBytes).body;
    const transformed=await env.IMAGES.input(imageStream).transform({segment:"foreground"}).output({format:"image/png"});
    const output=transformed.response({headers:{"Cache-Control":"no-store, max-age=0","X-Content-Type-Options":"nosniff"}});
    if(!output.ok)return json({error:"Cloudflare AI nije uspio izdvojiti buket. Pokušaj s drugom fotografijom."},502);
    return output;
   }catch(error){
    console.error("Magnolija Cloudflare background removal",error);
    return json({error:"Cloudflare AI obrada nije uspjela. Pokušaj ponovo s fotografijom dobre rezolucije."},502);
   }
  }
  if(url.pathname==="/api/admin/media/migrate"&&request.method==="POST"){
   if(!env.MEDIA||typeof env.MEDIA.put!=="function")return json({error:"R2 skladište nije povezano."},503);
   let migrated=0;
   try{
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS media_objects (id TEXT PRIMARY KEY, content_type TEXT NOT NULL, created_at TEXT NOT NULL, byte_size INTEGER NOT NULL DEFAULT 0)").run();
    // Small batches keep each request comfortably within Worker execution limits.
    const limit=2;
    const {results=[]}=await env.DB.prepare("SELECT m.id,m.content_type,m.data_base64,m.created_at FROM media m LEFT JOIN media_objects mo ON mo.id=m.id WHERE mo.id IS NULL ORDER BY m.created_at ASC LIMIT ?").bind(limit).all();
    for(const row of results){
     if(typeof row.data_base64!=="string"||!row.data_base64.length)throw new Error("Fotografija "+row.id+" nema ispravan sadržaj u staroj bazi.");
     const bytes=Uint8Array.from(atob(row.data_base64),c=>c.charCodeAt(0));
     await env.MEDIA.put(row.id,bytes,{httpMetadata:{contentType:row.content_type}});
     await env.DB.prepare("INSERT INTO media_objects(id,content_type,created_at,byte_size) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET content_type=excluded.content_type,created_at=excluded.created_at,byte_size=excluded.byte_size").bind(row.id,row.content_type,row.created_at,bytes.byteLength).run();
     migrated++;
    }
    const remaining=await env.DB.prepare("SELECT COUNT(*) AS total FROM media m LEFT JOIN media_objects mo ON mo.id=m.id WHERE mo.id IS NULL").first();
    return json({ok:true,migrated,remaining:Number(remaining?.total||0)});
   }catch(error){
    console.error("Magnolija R2 media migration failed",error);
    return json({ok:false,error:"Greška pri prebacivanju fotografije: "+clean(error?.message||error,240),migrated},500);
   }
  }
  if(url.pathname==="/api/admin/notification-test"&&request.method==="POST"){
   const sent=await sendTransactionalEmail(env,{to:"cvjecaramagnolija2026@gmail.com",subject:"Magnolija – test e-mail obavijesti",text:"Ovo je probna poruka iz administracije. Nije kreirana narudžba.",html:"<p>Probna poruka Cvjećare Magnolija.</p>"});
   return json({ok:sent,error:sent?undefined:"Resend nije prihvatio poruku."},sent?200:502);
  }
  if(url.pathname==="/api/admin/notification-status"&&request.method==="GET"){
   const settings=await readResource(env,"settings");
   const providerConfigured=Boolean(env.RESEND_API_KEY),senderConfigured=Boolean(env.EMAIL_FROM),recipientConfigured=Boolean(clean(settings.notificationEmail||env.ADMIN_EMAIL,160));
   return json({providerConfigured,senderConfigured,recipientConfigured,ready:providerConfigured&&senderConfigured&&recipientConfigured});
  }
  if(url.pathname==="/api/admin/backups"){
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_backups (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, label TEXT NOT NULL, resource_count INTEGER NOT NULL, size_bytes INTEGER NOT NULL)").run();
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_backup_items (backup_id TEXT NOT NULL, resource TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(backup_id,resource), FOREIGN KEY(backup_id) REFERENCES admin_backups(id) ON DELETE CASCADE)").run();
   const backupResources=[...EDITABLE].filter(key=>key!=="marketingLeads");
   if(request.method==="GET"){
    const {results=[]}=await env.DB.prepare("SELECT id,created_at,label,resource_count,size_bytes FROM admin_backups ORDER BY created_at DESC LIMIT 20").all();
    return json(results);
   }
   if(request.method==="POST"){
    const body=await request.json().catch(()=>({}));
    const label=clean(body.label||"Ručna sigurnosna kopija",100)||"Ručna sigurnosna kopija";
    return createContentBackup(env,label);
   }
   return json({error:"Metoda nije podržana."},405);
  }
  if(url.pathname==="/api/admin/backups/restore"&&request.method==="POST"){
   const body=await request.json().catch(()=>({})),backupId=clean(body.backupId,80);
   if(!/^[a-f0-9-]{36}$/i.test(backupId))return json({error:"Neispravna oznaka sigurnosne kopije."},400);
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_backups (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, label TEXT NOT NULL, resource_count INTEGER NOT NULL, size_bytes INTEGER NOT NULL)").run();
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_backup_items (backup_id TEXT NOT NULL, resource TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(backup_id,resource), FOREIGN KEY(backup_id) REFERENCES admin_backups(id) ON DELETE CASCADE)").run();
   const backup=await env.DB.prepare("SELECT id,label,resource_count FROM admin_backups WHERE id=?").bind(backupId).first();
   if(!backup)return json({error:"Sigurnosna kopija nije pronađena."},404);
   const {results=[]}=await env.DB.prepare("SELECT resource,value FROM admin_backup_items WHERE backup_id=?").bind(backupId).all();
   const allowed=[...EDITABLE].filter(key=>key!=="marketingLeads");
   if(results.length<allowed.length-1||results.length>allowed.length||allowed.some(key=>key!=="seasonal"&&!results.some(row=>row.resource===key)))return json({error:"Kopija je nepotpuna. Trenutni podaci nisu promijenjeni."},409);
   let restored=[];
   try{
    restored=results.map(row=>({resource:row.resource,value:JSON.parse(row.value)}));
    for(const item of restored){
     if(!allowed.includes(item.resource)||!item.value||typeof item.value!=="object")throw new Error("Neispravan sadržaj kopije.");
     if(item.resource==="seasonal")item.value=validateSeasonal(item.value);
     if(item.resource==="commerce"&&item.value.businessHours!==undefined)item.value.businessHours=validateHours(item.value.businessHours);
     const arrayResources=new Set(["products","gallery","categories","coupons","collections","reviews","utmCampaigns"]);
     if(arrayResources.has(item.resource)&&!Array.isArray(item.value))throw new Error("Neispravan format resursa.");
     if(!arrayResources.has(item.resource)&&(Array.isArray(item.value)||typeof item.value!=="object"))throw new Error("Neispravan format resursa.");
    }
   }catch{return json({error:"Sigurnosna kopija sadrži neispravan sadržaj. Trenutni podaci nisu promijenjeni."},409);}
   // Read raw versions on both sides of the safety snapshot so it cannot miss an edit made during capture.
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_restore_guard (id TEXT PRIMARY KEY, ok INTEGER NOT NULL, created_at TEXT NOT NULL)").run();
   const readRawRows=()=>env.DB.prepare("SELECT key,value FROM content WHERE key IN ("+allowed.map(()=>"?").join(",")+")").bind(...allowed).all();
   const rawBefore=await readRawRows();
   const current=await Promise.all(allowed.map(async resource=>({resource,value:JSON.stringify(await readResource(env,resource))})));
   const rawRows=await readRawRows();
   const rawByKey=new Map((rawRows.results||[]).map(row=>[row.key,row.value]));
   const beforeByKey=new Map((rawBefore.results||[]).map(row=>[row.key,row.value]));
   if(allowed.some(key=>beforeByKey.has(key)!==rawByKey.has(key)||beforeByKey.get(key)!==rawByKey.get(key)))return json({error:"Podaci su se promijenili tokom pripreme sigurnosne kopije. Vraćanje je zaustavljeno; osvježite i pokušajte ponovo."},409);
   const currentSize=current.reduce((sum,item)=>sum+new TextEncoder().encode(item.value).byteLength,0);
   if(current.some(item=>new TextEncoder().encode(item.value).byteLength>1500000)||currentSize>12000000)return json({error:"Nije moguće napraviti zaštitnu kopiju trenutnog stanja. Vraćanje je zaustavljeno."},413);
   // The batch below checks these exact raw versions again before writing anything.
   const guardId=crypto.randomUUID(),safetyId=crypto.randomUUID(),now=new Date().toISOString();
   const predicates=[],guardBindings=[guardId];
   for(const key of allowed){
    if(rawByKey.has(key)){predicates.push("EXISTS(SELECT 1 FROM content WHERE key=? AND value=?)");guardBindings.push(key,rawByKey.get(key));}
    else{predicates.push("NOT EXISTS(SELECT 1 FROM content WHERE key=?)");guardBindings.push(key);}
   }
   const guardStatement=env.DB.prepare("INSERT INTO admin_restore_guard(id,ok,created_at) VALUES(?,CASE WHEN "+predicates.join(" AND ")+" THEN 1 ELSE 0 END,?)").bind(...guardBindings,now);
   const guardExists="EXISTS(SELECT 1 FROM admin_restore_guard WHERE id=? AND ok=1)";
   const guardedBackup=[
    env.DB.prepare("INSERT INTO admin_backups(id,created_at,label,resource_count,size_bytes) SELECT ?,?,?,?,? WHERE "+guardExists).bind(safetyId,now,"Automatska kopija prije vraćanja",current.length,currentSize,guardId),
    ...current.map(item=>env.DB.prepare("INSERT INTO admin_backup_items(backup_id,resource,value) SELECT ?,?,? WHERE "+guardExists).bind(safetyId,item.resource,item.value,guardId))
   ];
   const guardedRestore=restored.map(item=>env.DB.prepare("INSERT INTO content(key,value,updated_at) SELECT ?,?,? WHERE "+guardExists+" ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(item.resource,JSON.stringify(item.value),now,guardId));
   const batchResults=await env.DB.batch([guardStatement,...guardedBackup,...guardedRestore,env.DB.prepare("SELECT ok FROM admin_restore_guard WHERE id=?").bind(guardId),env.DB.prepare("DELETE FROM admin_restore_guard WHERE id=?").bind(guardId)]);
   const guardResult=batchResults[batchResults.length-2]?.results?.[0];
   if(Number(guardResult?.ok)!==1)return json({error:"Podaci su u međuvremenu promijenjeni. Vraćanje je zaustavljeno i nijedna izmjena nije prepisana. Osvježite administraciju i pokušajte ponovo."},409);
   await env.DB.prepare("DELETE FROM admin_backups WHERE id NOT IN (SELECT id FROM admin_backups ORDER BY created_at DESC LIMIT 20)").run();
   await env.DB.prepare("DELETE FROM admin_backup_items WHERE backup_id NOT IN (SELECT id FROM admin_backups)").run();
   return json({ok:true,restoredCount:restored.length,safetyBackupId:safetyId,message:"Podaci su vraćeni. Automatska kopija prethodnog stanja je sačuvana."});
  }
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
  if(request.method==="POST"&&resource==="paymentProof"){
   const parsed=await readJsonObject(request,1024);if(!parsed.ok)return json({error:parsed.error},parsed.status);
   const id=clean(parsed.value.id,36);
   if(!/^[a-f0-9-]{36}$/.test(id))return json({error:"Neispravna narudžba."},400);
   await ensurePaymentProofs(env);
   const proof=await env.DB.prepare("SELECT content_type,base64,created_at FROM payment_proofs WHERE order_id=?").bind(id).first();
   if(!proof)return json({error:"Potvrda nije priložena."},404);
   return json({contentType:proof.content_type,base64:proof.base64,createdAt:proof.created_at});
  }
  if(request.method==="GET"&&resource==="bootstrap"){
   const resourceNames=[...EDITABLE];
   const [storedRows,orderRows]=await Promise.all([
    env.DB.prepare("SELECT key,value FROM content WHERE key IN ("+resourceNames.map(()=>"?").join(",")+")").bind(...resourceNames).all(),
    env.DB.prepare("SELECT id,created_at,status,customer_json,items_json,dedication,subtotal,shipping,total,currency,payment_method FROM orders ORDER BY created_at DESC LIMIT 500").all()
   ]);
   const storedByKey=new Map((storedRows.results||[]).map(row=>[row.key,row.value]));
   const [values,versions]=await Promise.all([
    Promise.all(resourceNames.map(key=>readResource(env,key,storedByKey.has(key)?{value:storedByKey.get(key)}:null))),
    Promise.all(resourceNames.map(async key=>[key,storedByKey.has(key)?'"'+await sha256(storedByKey.get(key))+'"':'"missing"']))
   ]);
   const data=Object.fromEntries(resourceNames.map((key,index)=>[key,values[index]]));
   const orders=(orderRows.results||[]).map(o=>({id:o.id,createdAt:o.created_at,status:o.status,customer:JSON.parse(o.customer_json),items:JSON.parse(o.items_json),dedication:o.dedication,subtotal:o.subtotal,shipping:o.shipping,total:o.total,currency:o.currency,paymentMethod:o.payment_method}));
   return json({resources:data,orders},200,{"X-Resource-Versions":JSON.stringify(Object.fromEntries(versions))});
  }
  if(request.method==="GET"&&resource==="recentOrders"){
   const {results=[]}=await env.DB.prepare("SELECT id,created_at,status,customer_json,items_json,dedication,subtotal,shipping,total,currency,payment_method FROM orders WHERE id IN (SELECT id FROM orders ORDER BY created_at DESC LIMIT 50) OR (payment_method='Virman' AND (status<>'Otkazano' AND json_extract(customer_json,'$.paymentConfirmedAt') IS NULL OR json_extract(customer_json,'$.paymentConfirmedAt')>=? OR json_extract(customer_json,'$.paymentReportedAt')>=? OR json_extract(customer_json,'$.paymentProofAt')>=?)) ORDER BY created_at DESC").bind(...Array(3).fill(new Date(Date.now()-30*86400000).toISOString())).all();
   return json(results.map(o=>({id:o.id,createdAt:o.created_at,status:o.status,customer:JSON.parse(o.customer_json),items:JSON.parse(o.items_json),dedication:o.dedication,subtotal:o.subtotal,shipping:o.shipping,total:o.total,currency:o.currency,paymentMethod:o.payment_method})));
  }
  if(request.method==="GET"&&resource==="orders"){
   const {results=[]}=await env.DB.prepare("SELECT id,created_at,status,customer_json,items_json,dedication,subtotal,shipping,total,currency,payment_method FROM orders ORDER BY created_at DESC LIMIT 500").all();
   return json(results.map(o=>({id:o.id,createdAt:o.created_at,status:o.status,customer:JSON.parse(o.customer_json),items:JSON.parse(o.items_json),dedication:o.dedication,subtotal:o.subtotal,shipping:o.shipping,total:o.total,currency:o.currency,paymentMethod:o.payment_method})));
  }
  if(request.method==="GET"&&resource==="media"){
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS media_objects (id TEXT PRIMARY KEY, content_type TEXT NOT NULL, created_at TEXT NOT NULL, byte_size INTEGER NOT NULL DEFAULT 0)").run();
   const {results=[]}=await env.DB.prepare("SELECT id,content_type,created_at,CAST(length(data_base64)*0.75 AS INTEGER) AS bytes FROM media UNION ALL SELECT id,content_type,created_at,byte_size AS bytes FROM media_objects ORDER BY created_at DESC LIMIT 500").all();
   const unique=new Map(results.map(row=>[row.id,row]));
   return json([...unique.values()].map(row=>({id:row.id,contentType:row.content_type,createdAt:row.created_at,bytes:Number(row.bytes||0),url:"/api/media?id="+row.id})));
  }
  if(request.method==="GET"&&EDITABLE.has(resource)){
   const row=await env.DB.prepare("SELECT value FROM content WHERE key=?").bind(resource).first();
   const value=await readResource(env,resource,row||null);
   const etag=row?.value!==undefined?'"'+await sha256(row.value)+'"':'"missing"';
   return json(value,200,{ETag:etag});
  }
  if(request.method==="PUT"&&EDITABLE.has(resource)){
   const expected=request.headers.get("if-match");
   if(!expected)return json({error:"Verzija podataka nije učitana. Osvježite administraciju prije spremanja."},428);
   const current=await env.DB.prepare("SELECT value FROM content WHERE key=?").bind(resource).first();
   const currentEtag=current?.value!==undefined?'"'+await sha256(current.value)+'"':'"missing"';
   if(expected!==currentEtag)return json({error:"Ovaj sadržaj je u međuvremenu promijenjen u drugoj administracijskoj sesiji. Osvježite stranicu prije ponovnog spremanja; postojeće izmjene nisu prepisane."},409);
   const declaredLength=Number(request.headers.get("content-length")||0);if(declaredLength>1100000)return json({error:"Sadržaj je prevelik."},413);
   const raw=await request.text();if(new TextEncoder().encode(raw).byteLength>1000000)return json({error:"Sadržaj je prevelik."},413);
   let data;try{data=JSON.parse(raw)}catch{return json({error:"Neispravan JSON sadržaj."},400)}
   const arrayResources=new Set(["products","gallery","categories","coupons","collections","reviews","marketingLeads","financeExpenses","utmCampaigns"]);
   if(arrayResources.has(resource)&&!Array.isArray(data))return json({error:"Očekuje se lista stavki."},400);
   if(!arrayResources.has(resource)&&(!data||typeof data!=="object"||Array.isArray(data)))return json({error:"Neispravan sadržaj."},400);
   if(resource==="seasonal"){try{data=validateSeasonal(data)}catch(error){return json({error:error.message},400);}}
   if(resource==="settings"){try{validateDeliveryCampaign(data)}catch(error){return json({error:error.message},400);}}
   if(resource==="commerce"){try{
    const prior=current?.value?JSON.parse(current.value):{};
    data.businessHours=validateHours(data.businessHours??prior.businessHours);
    if(Array.isArray(data.slots)&&data.slots.some(slot=>slot?.active!==false&&!slotRange(slot)))throw new Error("Aktivni termini moraju biti u formatu HH:MM–HH:MM.");
   }catch(error){return json({error:error.message},400);}}
   const serialized=JSON.stringify(data),updatedAt=new Date().toISOString();
   const result=current?.value!==undefined
    ?await env.DB.prepare("UPDATE content SET value=?,updated_at=? WHERE key=? AND value=?").bind(serialized,updatedAt,resource,current.value).run()
    :await env.DB.prepare("INSERT INTO content(key,value,updated_at) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM content WHERE key=?)").bind(resource,serialized,updatedAt,resource).run();
   if(Number(result.meta?.changes||0)!==1)return json({error:"Ovaj sadržaj je upravo promijenjen u drugoj administracijskoj sesiji. Osvježite administraciju; vaše izmjene nisu prepisane."},409);
   return json({ok:true},200,{ETag:'"'+await sha256(serialized)+'"'});
  }
  if(request.method==="PATCH"&&["reviews","marketingLeads"].includes(resource)){
   const body=await request.json().catch(()=>({}));
   const id=clean(body.id,80),action=clean(body.action,20);
   const allowed=resource==="reviews"?["approve","delete"]:["toggleStatus","delete"];
   if(!/^[a-zA-Z0-9-]{8,80}$/.test(id)||!allowed.includes(action))return json({error:"Neispravna izmjena stavke."},400);
   const row=await env.DB.prepare("SELECT value FROM content WHERE key=?").bind(resource).first();
   let items=[];try{items=JSON.parse(row?.value||"[]");}catch{return json({error:"Lista je neispravna. Osvježite administraciju."},409);}
   if(!Array.isArray(items))return json({error:"Lista je neispravna. Osvježite administraciju."},409);
   const index=items.findIndex(item=>item.id===id);
   if(index<0)return json({error:"Stavka nije pronađena. Osvježite listu."},404);
   if(action==="delete")items.splice(index,1);
   else if(resource==="reviews")items[index]={...items[index],approved:!items[index].approved};
   else items[index]={...items[index],status:items[index].status==="Obrađeno"?"Novo":"Obrađeno"};
   const result=await env.DB.prepare("UPDATE content SET value=?,updated_at=? WHERE key=? AND value=?").bind(JSON.stringify(items),new Date().toISOString(),resource,row.value).run();
   if(!result.meta?.changes)return json({error:"Lista je u međuvremenu promijenjena. Podaci nisu prepisani; osvježite listu i pokušajte ponovo."},409);
   return json({ok:true,resource:items});
  }
  if(request.method==="PATCH"&&resource==="orders"){
   const body=await request.json();if(!/^[a-zA-Z0-9-]{8,80}$/.test(body.id||""))return json({error:"Neispravna narudžba."},400);
   if(body.confirmPayment===true){
    const existing=await env.DB.prepare("SELECT payment_method,status,total,customer_json FROM orders WHERE id=?").bind(body.id).first();
    if(!existing||existing.payment_method!==BANK_METHOD||existing.status==="Otkazano")return json({error:"Nema aktivne narudžbe za uplatu."},409);
    const amount=body.verifiedAmount;
    if(typeof amount!=="number"||!Number.isFinite(amount)||amount<=0||Math.abs(amount-Math.round(amount*100)/100)>1e-8||(existing.total!==null&&Math.abs(amount-existing.total)>0.001))return json({error:"Unesite stvarni iznos primljen na računu; mora odgovarati ukupnom iznosu narudžbe."},400);
    const confirmedAt=new Date().toISOString();
    const result=await env.DB.prepare("UPDATE orders SET customer_json=json_set(customer_json,'$.paymentStatus','Uplata potvrđena','$.paymentConfirmedAt',?,'$.paymentVerifiedAmount',?) WHERE id=? AND payment_method=? AND status<>'Otkazano' AND json_extract(customer_json,'$.paymentConfirmedAt') IS NULL").bind(confirmedAt,amount,body.id,BANK_METHOD).run();
    if(!result.meta?.changes)return json({error:"Uplata je već potvrđena ili je narudžba zatvorena."},409);
    const updated=await env.DB.prepare("SELECT customer_json FROM orders WHERE id=?").bind(body.id).first();
    const customer=JSON.parse(updated.customer_json),recipient=clean(customer.email,160),reference=customer.paymentReference||bankReference(body.id);
    const emailSent=recipient?await sendTransactionalEmail(env,{to:recipient,idempotencyKey:"bank-confirmed/"+body.id,subject:"Uplata potvrđena – "+reference+" | Cvjećara Magnolija",text:"Potvrdili smo primitak "+amount.toFixed(2)+" KM za narudžbu "+reference+". Hvala na povjerenju! Cvjećara Magnolija",html:"<h2>Uplata potvrđena</h2><p>Potvrdili smo primitak <b>"+amount.toFixed(2)+" KM</b> za narudžbu "+htmlSafe(reference)+".</p><p>Hvala na povjerenju! Cvjećara Magnolija</p>"}):false;
    return json({ok:true,customer,emailSent,emailAvailable:!!recipient});
   }
   if(body.cancelReview===true){
    const cancelledAt=new Date().toISOString();
    const cancelled=await env.DB.prepare("UPDATE orders SET customer_json=json_set(customer_json,'$.reviewCancelledAt',?,'$.reviewDueAt',NULL) WHERE id=? AND "+REVIEW_PENDING).bind(cancelledAt,body.id).run();
    if(!cancelled.meta?.changes)return json({error:"Poziv nije na čekanju ili je već obrađen."},409);
    return json({ok:true,cancelledAt});
   }
   if(!STATUSES.has(body.status))return json({error:"Neispravan status narudžbe."},400);
   const existing=await env.DB.prepare("SELECT customer_json,status,payment_method FROM orders WHERE id=?").bind(body.id).first();
   if(!existing)return json({error:"Narudžba nije pronađena."},404);
   if(existing.status===body.status)return json({ok:true,unchanged:true});
   if(existing.payment_method===BANK_METHOD&&["Poslano","Završeno"].includes(body.status)&&!JSON.parse(existing.customer_json).paymentConfirmedAt)return json({error:"Prvo ručno potvrdite primljenu uplatu na poslovnom računu."},409);
   const result=await reviewStatusStatement(env,body.id,existing.status,body.status,new Date().toISOString()).run();
   if(!result.meta?.changes)return json({error:"Narudžba je u međuvremenu promijenjena. Osvježite listu i pokušajte ponovo."},409);
   {
    try{
     const customer=JSON.parse(existing.customer_json||"{}"),recipient=clean(customer.email,160);
     if(recipient)ctx.waitUntil(sendTransactionalEmail(env,{to:recipient,subject:"Ažuriranje narudžbe – "+body.status+" | Cvjećara Magnolija",text:"Status vaše narudžbe "+body.id+" je promijenjen u: "+body.status+". Za dodatne informacije kontaktirajte Cvjećaru Magnolija na 062 149 150.",html:"<p>Poštovani,</p><p>status vaše narudžbe <b>#"+htmlSafe(body.id.slice(0,8))+"</b> je ažuriran:</p><p style='font-size:18px'><b>"+htmlSafe(body.status)+"</b></p><p>Za dodatne informacije kontaktirajte Cvjećaru Magnolija na 062 149 150.</p><p>Hvala na povjerenju.</p>"}));
    }catch(error){console.error("Magnolija status email failed",error);}
   }
   const updated=await env.DB.prepare("SELECT customer_json FROM orders WHERE id=?").bind(body.id).first();
   return json({ok:true,customer:JSON.parse(updated.customer_json)});
  }
  if(request.method==="POST"&&resource==="image"){
   const body=await request.json();
   if(!["image/jpeg","image/png","image/webp","image/gif"].includes(body.contentType)||!validRasterImage(body.base64,body.contentType,512000))return json({error:"Fotografija mora biti ispravan JPG, PNG, WEBP ili GIF do 500 KB."},400);
   if(!env.MEDIA||typeof env.MEDIA.put!=="function")return json({error:"R2 skladište fotografija nije povezano."},503);
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS media_objects (id TEXT PRIMARY KEY, content_type TEXT NOT NULL, created_at TEXT NOT NULL, byte_size INTEGER NOT NULL DEFAULT 0)").run();
   const id=crypto.randomUUID(),createdAt=new Date().toISOString();
   const bytes=Uint8Array.from(atob(body.base64),c=>c.charCodeAt(0));
   try{
    await env.MEDIA.put(id,bytes,{httpMetadata:{contentType:body.contentType}});
    await env.DB.prepare("INSERT INTO media_objects(id,content_type,created_at,byte_size) VALUES(?,?,?,?)").bind(id,body.contentType,createdAt,bytes.byteLength).run();
   }catch(error){
    try{await env.MEDIA.delete(id);}catch{}
    console.error("Magnolija R2 media upload failed",error);
    return json({error:"Fotografija nije sačuvana. Pokušajte ponovo."},503);
   }
   return json({ok:true,url:"/api/media?id="+id});
  }

  if(request.method==="POST"&&resource==="social-image"){
   const body=await request.json(),id=clean(body.id,80);
   if(!mediaIdPattern.test(id)||!validRasterImage(body.base64,"image/jpeg",512000))return json({error:"Neispravna JPEG fotografija."},400);
   if(typeof env.MEDIA?.head!=="function"||typeof env.MEDIA?.put!=="function")return json({error:"Skladište fotografija nije dostupno."},503);
   const original=await env.MEDIA.head(id);
   if(!original?.httpMetadata?.contentType?.startsWith("image/"))return json({error:"Originalna fotografija ne postoji."},404);
   const bytes=Uint8Array.from(atob(body.base64),c=>c.charCodeAt(0)),dimensions=jpegDimensions(bytes);
   if(!dimensions)return json({error:"Neispravne dimenzije fotografije."},400);
   if(!await env.MEDIA.head("og-"+id))await env.MEDIA.put("og-"+id,bytes,{httpMetadata:{contentType:"image/jpeg"},customMetadata:{width:String(dimensions.width),height:String(dimensions.height)}});
   return json({ok:true});
  }

  if(request.method==="POST"&&resource==="video"){
   const body=await request.json();
   if(!["video/mp4","video/webm"].includes(body.contentType)||typeof body.base64!=="string")return json({error:"Podržani su MP4 i WebM video formati."},400);
   const size=Math.floor(body.base64.length*3/4);
   if(size<64||size>20*1024*1024)return json({error:"Video mora biti manji od 20 MB."},400);
   let bytes;try{bytes=Uint8Array.from(atob(body.base64),c=>c.charCodeAt(0));}catch{return json({error:"Video datoteka nije ispravna."},400);}
   const valid=body.contentType==="video/mp4"?String.fromCharCode(...bytes.slice(4,8))==="ftyp":bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163;
   if(!valid)return json({error:"Datoteka ne izgleda kao ispravan MP4 ili WebM video."},400);
   if(!env.MEDIA||typeof env.MEDIA.put!=="function")return json({error:"R2 skladište nije povezano."},503);
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS media_objects (id TEXT PRIMARY KEY, content_type TEXT NOT NULL, created_at TEXT NOT NULL, byte_size INTEGER NOT NULL DEFAULT 0)").run();
   const id=crypto.randomUUID(),createdAt=new Date().toISOString();
   try{await env.MEDIA.put(id,bytes,{httpMetadata:{contentType:body.contentType}});await env.DB.prepare("INSERT INTO media_objects(id,content_type,created_at,byte_size) VALUES(?,?,?,?)").bind(id,body.contentType,createdAt,bytes.byteLength).run();}
   catch(error){try{await env.MEDIA.delete(id);}catch{}console.error("Magnolija R2 video upload failed",error);return json({error:"Video nije sačuvan. Pokušajte ponovo."},503);}
   return json({ok:true,url:"/api/media?id="+id});
  }
  if(request.method==="DELETE"&&resource==="media"){
   const body=await request.json();
   const id=clean(body.id,80);
   if(!/^[a-f0-9-]{36}$/i.test(id))return json({error:"Neispravan ID fotografije."},400);
   const imageUrl="/api/media?id="+id;
   const references=await Promise.all([...EDITABLE].map(key=>readResource(env,key)));
   const used=references.some(value=>JSON.stringify(value).includes(imageUrl));
   if(used)return json({error:"Ova fotografija se koristi na web-shopu. Prvo je zamijenite ili uklonite iz proizvoda, logotipa, naslovnice ili galerije."},409);
   await env.DB.prepare("DELETE FROM media WHERE id=?").bind(id).run();
   await env.DB.prepare("DELETE FROM media_objects WHERE id=?").bind(id).run();
   if(env.MEDIA)try{await env.MEDIA.delete(id);await env.MEDIA.delete("og-"+id);}catch(error){console.error("Magnolija R2 media delete failed",error);}
   return json({ok:true});
  }

  return json({error:"Nepoznat zahtjev."},400);
 }
 return new Response("Not found",{status:404});
}

// Crawlable product pages are generated from the same D1 catalog as checkout.
// Stable IDs keep URLs valid when a product name, photo or price is edited.
const SHOP_ORIGIN="https://cvjecaramagnolija.com";
const CATALOG_PATH="/ponuda/";
const PRODUCT_PREFIX="/proizvod/";
const validProductId=id=>/^[A-Za-z0-9_-]{1,100}$/.test(String(id??""));
const productPath=product=>PRODUCT_PREFIX+encodeURIComponent(String(product.id));
const publicProductName=product=>clean(product.name,180);
const publicProductDescription=product=>clean(product.longDescription,3000)||clean(product.description,3000);
function productMetaDescription(value){
 const text=String(value||"").trim().replace(/\s+/g," ");
 if(text.length<=155)return text;
 const prefix=text.slice(0,154);const boundary=prefix.lastIndexOf(" ");
 return (boundary>80?prefix.slice(0,boundary):prefix).trimEnd()+"…";
}
const indexableProduct=product=>publicProductDescription(product).length>0;
async function seoCatalog(env){
 // Never advertise stale fallback products during a D1 outage.
 const row=await env.DB.prepare("SELECT value FROM content WHERE key=?").bind("products").first();
 if(!row?.value)throw new Error("Catalog is unavailable");
 const products=JSON.parse(row.value);
 if(!Array.isArray(products))throw new Error("Invalid catalog");
 const seen=new Set();
 return products.filter(p=>{
  if(!p||p.available===false||!validProductId(p.id)||!publicProductName(p)||seen.has(String(p.id)))return false;
  seen.add(String(p.id));return true;
 }).sort((a,b)=>(Number(a.sortOrder)||9999)-(Number(b.sortOrder)||9999)||Number(Boolean(b.featured))-Number(Boolean(a.featured)));
}
const mediaIdPattern=/^[a-zA-Z0-9-]{10,80}$/;
const imageSlug=product=>publicProductName(product).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"dj").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100).replace(/-$/,"")||"cvijece";
function productMediaId(product){
 try{const u=new URL(String(product.image||""),SHOP_ORIGIN);const id=u.searchParams.get("id")||"";return u.origin===SHOP_ORIGIN&&u.pathname==="/api/media"&&mediaIdPattern.test(id)?id:"";}catch{return "";}
}
function productImageUrl(product){
 try{
  const id=productMediaId(product);
  if(id)return SHOP_ORIGIN+"/slike-proizvoda/"+id+"/"+imageSlug(product);
  const url=new URL(String(product.image||""),SHOP_ORIGIN);
  if(url.origin!==SHOP_ORIGIN||(!url.pathname.startsWith("/uploads/")&&!url.pathname.startsWith("/assets/")))return "";
  return url.href;
 }catch{return "";}
}
async function mediaResponse(request,env,id,{imagesOnly=false,social=false}={}){
 if(!mediaIdPattern.test(id))return new Response("Not found",{status:404});
 if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{allow:"GET, HEAD",...SECURITY_HEADERS}});
 const head=request.method==="HEAD",key=social?"og-"+id:id;
 if(env.MEDIA){
  try{
   const object=head&&typeof env.MEDIA.head==="function"?await env.MEDIA.head(key):await env.MEDIA.get(key);
   if(object){
    const type=object.httpMetadata?.contentType||"application/octet-stream";
    if((social&&type!=="image/jpeg")||(imagesOnly&&!type.startsWith("image/")))return new Response("Not found",{status:404});
    return new Response(head?null:object.body,{headers:{"content-type":type,"cache-control":"public, max-age=31536000, immutable",...(Number.isFinite(object.size)?{"content-length":String(object.size)}:{}),...SECURITY_HEADERS}});
   }
  }catch(error){console.error("Magnolija R2 media read failed",error);}
 }
 if(social)return new Response("Not found",{status:404,headers:{"cache-control":"no-store"}});
 const row=await env.DB.prepare("SELECT content_type,data_base64 FROM media WHERE id=?").bind(id).first();
 if(!row||(imagesOnly&&!row.content_type.startsWith("image/")))return new Response("Not found",{status:404});
 const bytes=Uint8Array.from(atob(row.data_base64),c=>c.charCodeAt(0));
 return new Response(head?null:bytes,{headers:{"content-type":row.content_type,"content-length":String(bytes.byteLength),"cache-control":"public, max-age=3600, must-revalidate",...SECURITY_HEADERS}});
}
async function socialProductPhoto(product,env){
 const image=productImageUrl(product),id=productMediaId(product);
 if(!id||typeof env.MEDIA?.head!=="function")return {url:image};
 try{
  const object=await env.MEDIA.head("og-"+id);
  if(object?.httpMetadata?.contentType==="image/jpeg"){
   let width=Number(object.customMetadata?.width),height=Number(object.customMetadata?.height);
   // Older backfilled previews have no custom metadata. Read the JPEG header, never guess dimensions.
   if(!(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0)){
    try{const header=await env.MEDIA.get("og-"+id,{range:{offset:0,length:65536}});const dimensions=header?.body?jpegDimensions(new Uint8Array(await new Response(header.body).arrayBuffer())):null;width=dimensions?.width;height=dimensions?.height;}catch{}
   }
   return {url:SHOP_ORIGIN+"/slike-proizvoda/"+id+"/og/"+imageSlug(product)+".jpg",type:"image/jpeg",...(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0?{width,height}:{})};
  }
 }catch(error){console.error("Magnolija social image metadata",error);}
 return {url:image};
}
function jpegDimensions(bytes){
 let i=2;
 while(i+8<bytes.length){
  if(bytes[i++]!==255)return null;
  while(bytes[i]===255)i++;
  const marker=bytes[i++];if(marker===0xD9||marker===0xDA)return null;
  if(marker===0x01||(marker>=0xD0&&marker<=0xD7))continue;
  const len=(bytes[i]<<8)|bytes[i+1];if(len<2||i+len>bytes.length)return null;
  if([0xC0,0xC1,0xC2,0xC3,0xC5,0xC6,0xC7,0xC9,0xCA,0xCB,0xCD,0xCE,0xCF].includes(marker)&&len>=8){const height=(bytes[i+3]<<8)|bytes[i+4],width=(bytes[i+5]<<8)|bytes[i+6];return width&&height?{width,height}:null;}
  i+=len;
 }
 return null;
}
const positivePrice=value=>Number.isFinite(Number(value))&&Number(value)>0?Number(value):null;
function catalogPrice(product){
 const variants=Array.isArray(product.variants)?product.variants.filter(v=>v&&v.active!==false):[];
 const base=positivePrice(product.price);
 const prices=variants.length?variants.map(v=>positivePrice(v.price)??base):[base];
 const known=prices.filter(p=>p!==null);
 return {variants,prices,low:known.length?Math.min(...known):null,high:known.length?Math.max(...known):null,complete:known.length===prices.length};
}
const catalogMoney=amount=>amount.toLocaleString("bs-BA",{maximumFractionDigits:2})+" KM";
function priceText(pricing){
 if(pricing.low===null)return "Cijena na upit";
 if(!pricing.complete)return "Opcije od "+catalogMoney(pricing.low)+"; ostale na upit";
 return pricing.low===pricing.high?catalogMoney(pricing.low):catalogMoney(pricing.low)+" – "+catalogMoney(pricing.high);
}
function productAvailability(product){
 return product.availabilityStatus==="unavailable"?"Trenutno nedostupno":product.availabilityStatus==="made-to-order"?"Po narudžbi":"Dostupno za narudžbu";
}
const jsonLd=data=>JSON.stringify(data).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
const shopTrustStyle=`
.shop-trust{display:flex;flex-wrap:wrap;gap:8px 24px;margin:10px 0 18px;padding:12px 15px;border:1px solid #dce5d9;border-radius:10px;background:#f5f8f3;color:#304536;font:inherit;font-size:13px;line-height:1.45;text-align:left}.shop-trust-item{flex:1 1 205px;min-width:0;display:flex;align-items:flex-start;gap:9px}.shop-trust-mark{flex:none;width:19px;height:19px;border:1px solid #8ba38a;border-radius:50%;text-align:center;font-size:12px;line-height:17px;color:#37583d}.shop-trust strong{display:block;font-size:13px;font-weight:650}.shop-trust small{display:block;color:#4f6152;font-size:12px;line-height:1.45}.shop-trust a{color:#36573d;text-decoration:underline;text-underline-offset:2px;font-size:12px}.shop-trust [data-trust-lang="en"]{display:none}html[lang="en"] .shop-trust [data-trust-lang="bs"]{display:none}html[lang="en"] .shop-trust [data-trust-lang="en"]{display:inline}.shop-trust--detail{margin:10px 0 0;padding:10px 12px;gap:10px}.shop-trust--detail .shop-trust-item{flex-basis:100%}@media(max-width:540px){.shop-trust{gap:10px;padding:10px 12px}}
`;
const customerTrustStyle=`
[data-trust-lang="en"],[data-trust-lang="de"]{display:none!important}html[lang="en"] [data-trust-lang="bs"],html[lang="de"] [data-trust-lang="bs"]{display:none!important}html[lang="en"] [data-trust-lang="en"],html[lang="de"] [data-trust-lang="de"]{display:inline!important}.shop-trust{background:#f9f6f0;border-color:#e5dbcc}.shop-care,.shop-satisfaction{margin:10px 0;padding:12px;border:1px solid #e5dbcc;border-radius:9px;background:#faf7f1;color:#344438;font-size:13px;line-height:1.55}.shop-care summary{font-weight:650;cursor:pointer}.shop-care ul{padding-left:20px;margin:8px 0 0}.shop-care li{margin:5px 0}.shop-satisfaction strong{font-size:13px}.shop-satisfaction p{margin:4px 0 0;font-size:12px;line-height:1.5}.shop-satisfaction a{color:#36573d;text-decoration:underline}.shop-price-trust,.trust-photo-caption,.anonymous-trust-note{display:block;font-size:12px;color:#536052;line-height:1.45;margin:8px 0}.trust-photo-caption{padding:3px 0}.catalog-photo-frame{min-width:0}.anonymous-trust-note{padding:8px 10px;border-radius:6px;background:#f9f6f0}.anonymous-trust-note[hidden]{display:none}
`;
function trustText(bs,en,de){
 return '<span data-trust-lang="bs">'+bs+'</span><span data-trust-lang="en">'+en+'</span><span data-trust-lang="de">'+de+'</span>';
}
function trustProductText(product){
 return [product?.name,product?.nameEn,product?.description,product?.descriptionEn,product?.longDescription,product?.longDescriptionEn,product?.details,product?.detailsEn].flat().join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}
function isFloralTrustProduct(product){
 const category=String(product?.category||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(),text=trustProductText(product);
 return ["buketi","ruze","aranzmani","cvjetni box"].includes(category)&&!/(umjetn|artificial|fake flower|silk flower|svilen|sapun|soap|susen|suho cvijec|dried flower|preserved|stabilizovan|eternal rose|vjecna ruza|foam flower|saten|satinsk|plastic|bez cvijec|without flowers)/.test(text)&&(/buket|ruz[ae]|cvijec|cvjet|ljiljan|gerber|karanfil|tulipan|gipsofil|hortenz|orhide|bouquet|rose|flower|lilies|carnation/.test(text)||category==="ruze");
}
function hasAuthenticPhoto(p){
 return !!p?.image&&p.authenticPhotoUrl===p.image&&String(p.id)!=="mystery-bouquet"&&!/(primjer|illustrative|example photo|fotografija je primjer)/i.test([p.imageAlt,p.description,p.longDescription,p.badge].join(" "));
}
function authenticPhotoMarkup(p){
 return hasAuthenticPhoto(p)?'<small class="trust-photo-caption" data-authentic-photo>✓ '+trustText('Autentična fotografija iz Magnolije','Original photo from Magnolija','Originalfoto von Magnolija')+'</small>':'';
}
function flowerCareMarkup(p){
 if(!isFloralTrustProduct(p))return "";
 const text=trustProductText(p),box=/cvjetni box|aranzmani/i.test(String(p.category||"").normalize("NFD").replace(/[\u0300-\u036f]/g,""))||/kutij|korp|box|spuzv/.test(String(p.name||"").toLowerCase());
 const tips=[box?trustText('Ako je cvijeće u cvjetnoj spužvi, održavajte je umjereno vlažnom. Ne polijevajte ukrasnu ambalažu.','If the flowers are in floral foam, keep it lightly moist. Keep decorative packaging dry.','Bei Blumen in Steckschaum diesen leicht feucht halten. Die Dekoverpackung trocken halten.'):trustText('Stavite buket u čistu vazu sa svježom vodom, skratite stabljike ukoso i mijenjajte vodu redovno.','Place the bouquet in a clean vase with fresh water, trim stems at an angle and change the water regularly.','Den Strauß in eine saubere Vase mit frischem Wasser stellen, Stiele schräg anschneiden und Wasser regelmäßig wechseln.'),trustText('Držite cvijeće dalje od direktnog sunca, radijatora i zrelog voća.','Keep flowers away from direct sunlight, heaters and ripe fruit.','Blumen vor direkter Sonne, Heizkörpern und reifem Obst schützen.')];
 if(/ljiljan|lilies|lily/.test(text))tips.push(trustText('Ljiljani su vrlo otrovni za mačke. Držite ih potpuno izvan njihovog dosega.','Lilies are highly toxic to cats. Keep them completely out of reach.','Lilien sind für Katzen hochgiftig. Vollständig außer Reichweite halten.'));
 if(/tulipan|tulip/.test(text)&&!box)tips.push(trustText('Tulipanima odgovara hladnija, plitka voda; redovno je dopunjavajte.','Tulips prefer cool, shallow water; top it up regularly.','Tulpen mögen kühles, flaches Wasser; regelmäßig nachfüllen.'));
 if(/ruz[ae]|rose/.test(text)&&!box)tips.push(trustText('Ružama uklonite listove koji bi bili ispod nivoa vode.','Remove rose leaves that would sit below the waterline.','Bei Rosen Blätter unterhalb des Wasserspiegels entfernen.'));
 if(/gerber/.test(text)&&!box)tips.push(trustText('Gerbere držite u čistoj, plićoj vodi i redovno čistite vazu.','Keep gerberas in clean, shallow water and clean the vase regularly.','Gerbera in sauberem, flachem Wasser halten und Vase regelmäßig reinigen.'));
 return '<details class="shop-care" data-flower-care><summary>'+trustText('Kako njegovati cvijeće?','How to care for your flowers?','Wie pflege ich die Blumen?')+'</summary><ul>'+tips.map(t=>'<li>'+t+'</li>').join("")+'</ul></details>';
}
function satisfactionMarkup(){
 return '<div class="shop-satisfaction"><strong>'+trustText('Vaše zadovoljstvo nam je važno','Your satisfaction matters','Ihre Zufriedenheit ist uns wichtig')+'</strong><p>'+trustText('Ako nešto nije u redu s isporučenim proizvodom, javite nam se. Zajedno ćemo dogovoriti odgovarajuće rješenje.','If something is wrong with the delivered product, contact us so we can agree on a solution.','Wenn mit der Lieferung etwas nicht stimmt, kontaktieren Sie uns. Gemeinsam finden wir eine passende Lösung.')+' <a href="https://wa.me/38762149150">'+trustText('Kontaktirajte nas','Contact us','Kontakt')+'</a> · <a href="/terms.html#povrati-reklamacije">'+trustText('Uslovi kupovine','Purchase terms','Kaufbedingungen')+'</a></p></div>';
}
function priceTrustMarkup(){
 return '<p class="shop-price-trust">'+trustText('Transparentne cijene: proizvodi, dodaci, popusti i dostava prikazani su prije slanja narudžbe. Za artikle na upit konačnu cijenu potvrđujemo s vama.','Transparent prices: products, extras, discounts and delivery are shown before ordering. For price-on-request items, we confirm the final price with you.','Transparente Preise: Produkte, Extras, Rabatte und Lieferung werden vor der Bestellung angezeigt. Bei Artikeln auf Anfrage bestätigen wir den Endpreis mit Ihnen.')+'</p>';
}
function shopTrustMarkup(includeFresh=true){
 const dual=trustText;
 return '<aside class="shop-trust" data-magnolija-trust aria-label="Informacije o cvjećari"><div class="shop-trust-item"><span class="shop-trust-mark" aria-hidden="true">✓</span><div><strong>'+dual('Registrovana cvjećara u Tuzli','Registered florist in Tuzla','Registriertes Blumengeschäft in Tuzla')+'</strong><small>Trgovinska radnja Cvjećara Magnolija · Ismeta Mujezinovića 39</small><a href="/cvjecara-tuzla.html">'+dual('Lokacija i kontakt','Location &amp; contact','Standort &amp; Kontakt')+'</a> · <a href="https://www.companywall.ba/firma/trgovinska-radnja-cvjecara-magnolija-vl-imamovic-sedina-tuzla/MMx6Nj05q" target="_blank" rel="noopener noreferrer">'+dual('Poslovni profil','Business profile','Firmenprofil')+'</a></div></div>'+(includeFresh?'<div class="shop-trust-item" data-trust-fresh><span class="shop-trust-mark" aria-hidden="true">✿</span><div><strong>'+dual('Svježe cvijeće','Fresh flowers','Frische Blumen')+'</strong><small>'+dual('U našoj cvjećari ručno izrađujemo bukete od svježeg cvijeća, s posebnom pažnjom.','At our florist, we hand-arrange fresh-flower bouquets with special care.','Wir binden frische Blumensträuße von Hand und mit besonderer Sorgfalt.')+'</small></div></div>':'')+'<div class="shop-trust-item"><span class="shop-trust-mark" aria-hidden="true">♡</span><div><strong>'+dual('Direktno iz naše cvjećare','Direct from our florist','Direkt aus unserem Blumengeschäft')+'</strong><small>'+dual('Naručujete direktno od Magnolije, bez posrednika.','Order directly from Magnolija, without intermediaries.','Sie bestellen direkt bei Magnolija, ohne Zwischenhändler.')+'</small></div></div></aside>';
}
const catalogStyle=`
:root{color-scheme:light;--ink:#302b28;--muted:#6c625d;--rose:#28372c;--paper:#fbf8f5;--line:#e7ded7}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.6}a{color:var(--rose)}.catalog-shell{max-width:1120px;margin:auto;padding:clamp(18px,4vw,40px)}.catalog-header{background:white;border-bottom:1px solid var(--line)}.catalog-nav{display:flex;gap:20px;align-items:center;flex-wrap:wrap;justify-content:space-between}.catalog-brand{font:600 25px Georgia,serif;color:var(--ink);text-decoration:none}.catalog-nav a:not(.catalog-brand){font-size:14px}.catalog-crumb{font-size:14px;color:var(--muted);margin:0 0 24px}.catalog-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:20px}.catalog-card{background:white;border:1px solid var(--line);border-radius:12px;overflow:hidden}.catalog-card img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#eee8e2}.catalog-card-body{padding:16px}.catalog-card h2{font-size:18px;line-height:1.35;margin:5px 0}.catalog-card a{text-decoration:none;color:var(--ink)}.catalog-category{font-size:13px;color:var(--muted)}.catalog-price{font-size:20px;font-weight:650;color:var(--ink)}.catalog-detail{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(24px,5vw,60px);margin-bottom:45px}.catalog-hero{width:100%;height:auto;max-height:650px;object-fit:contain;background:white;border-radius:12px}.catalog-content h1,main>h1{font:500 clamp(28px,4vw,44px)/1.15 Georgia,serif;margin:8px 0 18px}.catalog-cta{display:inline-block;padding:13px 22px;border-radius:7px;background:var(--rose);color:white;font-weight:650;text-decoration:none;margin:10px 0}.catalog-footer{border-top:1px solid var(--line);background:white}.catalog-footer p{margin:5px 0}.catalog-variant-list li{margin:5px 0}.catalog-placeholder{min-height:160px;background:#eee8e2;display:grid;place-items:center;color:var(--muted)}@media(max-width:650px){.catalog-detail{grid-template-columns:1fr}.catalog-nav{gap:12px}.catalog-card h2{font-size:16px}}
`;
function catalogHtml({title,description,path,body,structured,image="",imageAlt="",socialPhoto=null,indexable=true},request){
 const canonical=SHOP_ORIGIN+path,shareImage=socialPhoto?.url||image;
 const socialTags=shareImage?'<meta property="og:image" content="'+htmlSafe(shareImage)+'"><meta property="og:image:secure_url" content="'+htmlSafe(shareImage)+'">'+(socialPhoto?.type?'<meta property="og:image:type" content="'+htmlSafe(socialPhoto.type)+'">':'')+(socialPhoto?.width&&socialPhoto?.height?'<meta property="og:image:width" content="'+socialPhoto.width+'"><meta property="og:image:height" content="'+socialPhoto.height+'">':'')+(imageAlt?'<meta property="og:image:alt" content="'+htmlSafe(imageAlt)+'">':''):'';
 const html='<!doctype html><html lang="bs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+htmlSafe(title)+'</title><meta name="description" content="'+htmlSafe(description)+'"><link rel="canonical" href="'+htmlSafe(canonical)+'">'+(indexable?'<meta name="robots" content="index,follow,max-image-preview:large">':'<meta name="robots" content="noindex,follow">')+'<meta property="og:type" content="website"><meta property="og:site_name" content="Cvjećara Magnolija"><meta property="og:locale" content="bs_BA"><meta property="og:title" content="'+htmlSafe(title)+'"><meta property="og:description" content="'+htmlSafe(description)+'"><meta property="og:url" content="'+htmlSafe(canonical)+'">'+socialTags+'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+htmlSafe(title)+'"><meta name="twitter:description" content="'+htmlSafe(description)+'">'+(image?'<meta name="twitter:image" content="'+htmlSafe(image)+'">'+(imageAlt?'<meta name="twitter:image:alt" content="'+htmlSafe(imageAlt)+'">':''):'')+'<link rel="icon" href="/favicon.ico"><style>'+catalogStyle+shopTrustStyle+customerTrustStyle+'</style><script type="application/ld+json">'+jsonLd({...structured,"@graph":[...(structured["@graph"]||[]),{"@type":"Florist","@id":SHOP_ORIGIN+"/#florist",name:"Cvjećara Magnolija",url:SHOP_ORIGIN+"/",telephone:"+38762149150",logo:SHOP_ORIGIN+"/uploads/magnolija-logo.jpg",currenciesAccepted:"BAM",paymentAccepted:"Cash, Bank transfer",sameAs:["https://maps.google.com/maps?cid=2512492122287260145","https://www.facebook.com/p/Cvjecara-Magnolija-61589730171277/","https://www.instagram.com/cvjecara.magnolija/"],address:{"@type":"PostalAddress",streetAddress:"Ismeta Mujezinovića 39",addressLocality:"Tuzla",postalCode:"75000",addressCountry:"BA"},hasMap:"https://maps.google.com/maps?cid=2512492122287260145",hasMerchantReturnPolicy:{"@type":"MerchantReturnPolicy",merchantReturnLink:SHOP_ORIGIN+"/terms.html#povrati-reklamacije"},areaServed:[{"@type":"City",name:"Tuzla"},{"@type":"City",name:"Kalesija"}]},{"@type":"WebSite","@id":SHOP_ORIGIN+"/#website",url:SHOP_ORIGIN+"/",name:"Cvjećara Magnolija",publisher:{"@id":SHOP_ORIGIN+"/#florist"}}]})+'</script></head><body><header class="catalog-header"><nav class="catalog-shell catalog-nav" aria-label="Glavna navigacija"><a class="catalog-brand" href="/">Cvjećara Magnolija</a><a href="/ponuda/">Ponuda cvijeća</a><a href="/delivery.html">Dostava</a><a href="/cvjecara-tuzla.html">Kontakt i lokacija</a><a href="/#ponuda">Web shop / korpa</a></nav></header><main class="catalog-shell">'+body+'</main><footer class="catalog-footer"><div class="catalog-shell"><p><strong>Cvjećara Magnolija – Tuzla</strong></p><p><a href="/cvjecara-tuzla.html">Lokacija i kontakt</a> · <a href="/delivery.html">Uslovi dostave</a> · <a href="/terms.html">Uslovi kupovine</a></p></div></footer></body></html>';
 return new Response(request.method==="HEAD"?null:html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store",...SECURITY_HEADERS}});
}
function catalogCard(p,priority=false){
 const image=productImageUrl(p),name=publicProductName(p),path=productPath(p);
 return '<article class="catalog-card"><a href="'+htmlSafe(path)+'">'+(image?'<img src="'+htmlSafe(image)+'" alt="'+htmlSafe(clean(p.imageAlt,250)||name)+'" '+(priority===true?'loading="eager" fetchpriority="high"':'loading="lazy"')+' decoding="async">':'<div class="catalog-placeholder">Fotografija nije dostupna</div>')+'<div class="catalog-card-body"><span class="catalog-category">'+htmlSafe(clean(p.category,100))+'</span><h2>'+htmlSafe(name)+'</h2>'+authenticPhotoMarkup(p)+'<p>'+htmlSafe(priceText(catalogPrice(p)))+'</p><small>'+htmlSafe(productAvailability(p))+'</small></div></a></article>';
}
function catalogBreadcrumb(name,path){
 const items=[{"@type":"ListItem",position:1,name:"Cvjećara Magnolija",item:SHOP_ORIGIN+"/"},{"@type":"ListItem",position:2,name:"Ponuda cvijeća",item:SHOP_ORIGIN+CATALOG_PATH}];
 if(path!==CATALOG_PATH)items.push({"@type":"ListItem",position:3,name,item:SHOP_ORIGIN+path});
 return {"@type":"BreadcrumbList",itemListElement:items};
}
// Contextual internal links use the live public catalogue, never fabricated offers.
// Use explicit catalogue categories (and exact words in product names for occasions/roses).
const topicKey=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replaceAll("đ","dj").trim();
const topicWords=p=>new Set(topicKey(publicProductName(p)).split(/[^a-z0-9]+/).filter(Boolean));
const categoryMatches=(p,...names)=>names.includes(topicKey(p.category));
const roseProduct=p=>categoryMatches(p,"ruze")||categoryMatches(p,"buketi","aranzmani","cvjetni box")&&["ruza","ruze","ruzu","ruzi","ruzama"].some(word=>topicWords(p).has(word));
const giftProduct=p=>categoryMatches(p,"cvjetni box","pokloni i gift box","gift box & pokloni","cvijece + poklon","personalizovani pokloni");
const birthdayProduct=p=>categoryMatches(p,"rodjendani")||["rodjendan","rodjendana","rodjendanski","rodjendanska","rodjendansko","rodjendanske"].some(word=>topicWords(p).has(word));
const CATALOG_TOPICS=[
 {path:"/buketi-tuzla.html",title:"Aktuelni buketi",label:"Buketi u Tuzli",match:p=>categoryMatches(p,"buketi")},
 {path:"/ruze-tuzla.html",title:"Ruže i buketi s ružama",label:"Ruže u Tuzli",match:roseProduct},
 {path:"/cvjetni-aranzmani-tuzla.html",title:"Aktuelni cvjetni aranžmani",label:"Cvjetni aranžmani",match:p=>categoryMatches(p,"aranzmani","cvjetni box")},
 {path:"/poklon-boxovi-tuzla.html",title:"Aktuelni cvjetni boxovi i pokloni",label:"Poklon boxovi",match:giftProduct},
 {path:"/cvijece-za-rodjendan-tuzla.html",title:"Aktuelno cvijeće za rođendan",label:"Cvijeće za rođendan",match:birthdayProduct},
 {path:"/cvjecara-tuzla.html",title:"Iz aktuelne ponude cvjećare",label:"Ponuda cvjećare u Tuzli",match:p=>categoryMatches(p,"buketi","ruze","aranzmani","cvjetni box"),diverse:true}
];
const CATALOG_TOPIC_STYLE='<style>.magnolija-topic{margin-top:32px;padding:28px 0;border-top:1px solid #e8dfd6}.magnolija-topic h2{font:500 clamp(24px,3vw,34px)/1.2 "Playfair Display",Georgia,serif;margin:0 0 16px}.magnolija-topic-grid{list-style:none;padding:0;margin:0 0 16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:12px}.magnolija-topic-grid li{min-width:0;border:1px solid #e8dfd6;border-radius:8px;overflow:hidden}.magnolija-topic-grid a{display:flex;align-items:center;gap:12px;padding:12px;color:inherit;text-decoration:none}.magnolija-topic-grid a:hover strong{text-decoration:underline}.magnolija-topic-grid img{display:block;width:84px;height:84px;flex:none;object-fit:contain;border-radius:5px;background:#fff}.magnolija-topic-grid strong{display:block;font-size:14px;line-height:1.4;overflow-wrap:anywhere}.magnolija-topic-grid small{display:block;margin-top:5px;font-size:12px}.magnolija-topic-more{color:inherit;text-decoration:underline;text-underline-offset:3px}</style>';
function catalogTopicProducts(products,topic){
 const eligible=products.filter(p=>p.availabilityStatus!=="unavailable"&&indexableProduct(p)&&productImageUrl(p)&&topic.match(p));
 if(!topic.diverse)return eligible.slice(0,4);
 // Show a variety of flowers rather than four items from the first category.
 const categories=new Set(),first=[],rest=[];
 for(const p of eligible){
  const key=topicKey(p.category);
  if(!categories.has(key)){categories.add(key);first.push(p);}else rest.push(p);
 }
 return first.concat(rest).slice(0,4);
}
function catalogTopicMarkup(topic,products){
 const items=catalogTopicProducts(products,topic);
 if(!items.length)return "";
 const cards=items.map(p=>{
  const name=publicProductName(p),image=productImageUrl(p),alt=clean(p.imageAlt,250)||name;
  return '<li><a href="'+htmlSafe(productPath(p))+'"><img src="'+htmlSafe(image)+'" alt="'+htmlSafe(alt)+'" loading="lazy" decoding="async" width="84" height="84"><span><strong>'+htmlSafe(name)+'</strong><small>'+htmlSafe(priceText(catalogPrice(p)))+'</small></span></a></li>';
 }).join("");
 return '<section class="magnolija-topic" aria-labelledby="magnolija-topic-title"><h2 id="magnolija-topic-title">'+htmlSafe(topic.title)+'</h2><ul class="magnolija-topic-grid">'+cards+'</ul><p><a class="magnolija-topic-more" href="/ponuda/">Pogledajte kompletnu ponudu cvijeća</a></p></section>';
}
function productTopicLinks(product){
 const topics=CATALOG_TOPICS.filter(t=>!t.diverse&&t.match(product));
 return topics.length?'<p>Više iz ponude: '+topics.map(t=>'<a href="'+t.path+'">'+htmlSafe(t.label)+'</a>').join(" · ")+'</p>':"";
}
async function withCatalogTopic(html,path,env){
 const topic=CATALOG_TOPICS.find(t=>t.path===path);
 if(!topic||html.includes('id="magnolija-topic-title"')||!/<\/main>/i.test(html)||!/<\/head>/i.test(html))return html;
 try{
  const markup=catalogTopicMarkup(topic,await seoCatalog(env));
  return markup?html.replace(/<\/head>/i,()=>CATALOG_TOPIC_STYLE+"</head>").replace(/<\/main>/i,()=>markup+"</main>"):html;
 }catch(error){console.error("Magnolija contextual catalogue",error);return html;}
}
const PRICE_COLLECTIONS=[
 {slug:"pokloni-do-50-km",title:"Cvijeće i pokloni do 50 KM u Tuzli",description:"Odaberite cvjetni poklon do 50 KM. Prikazane cijene odnose se na artikle bez dostave i dodataka.",match:p=>p.high<=50},
 {slug:"cvijece-50-100-km",title:"Cvijeće i pokloni od 50 do 100 KM u Tuzli",description:"Pronađite cvjetni poklon u budžetu iznad 50 do 100 KM, bez dostave i dodataka.",match:p=>p.low>50&&p.high<=100}
];
const collectionPath=c=>"/kolekcije/"+c.slug+"/";
function collectionProducts(products,c){return products.filter(p=>{const price=catalogPrice(p);return indexableProduct(p)&&productImageUrl(p)&&p.availabilityStatus!=="unavailable"&&price.complete&&price.low!==null&&c.match(price);});}
function collectionLinks(products){return PRICE_COLLECTIONS.filter(c=>collectionProducts(products,c).length>=3).map(c=>'<a href="'+collectionPath(c)+'">'+htmlSafe(c.title)+'</a>').join(" · ");}
function renderCollection(c,products,request){
 const items=collectionProducts(products,c),path=collectionPath(c);
 const body='<p class="catalog-crumb"><a href="/ponuda/">Ponuda</a> / '+htmlSafe(c.title)+'</p><h1>'+htmlSafe(c.title)+'</h1><p>'+htmlSafe(c.description)+'</p><p><a href="/delivery.html">Uslovi lokalne dostave</a> · <a href="/ponuda/">Svi proizvodi</a></p><div class="catalog-grid">'+items.map((p,i)=>catalogCard(p,i===0)).join("")+'</div>';
 return catalogHtml({title:c.title+" | Magnolija",description:c.description,path,body,indexable:items.length>=3,structured:{"@context":"https://schema.org","@graph":[catalogBreadcrumb(c.title,path),{"@type":"ItemList",itemListElement:items.map((p,i)=>({"@type":"ListItem",position:i+1,url:SHOP_ORIGIN+productPath(p),name:publicProductName(p)}))}]}},request);
}
function renderCatalog(products,request){
 const title="Ponuda cvijeća i poklona u Tuzli | Magnolija",description="Pregledajte aktuelnu ponudu buketa, ruža, cvjetnih aranžmana i poklona Cvjećare Magnolija. Naručite online uz lokalnu dostavu.";
 const body='<p class="catalog-crumb"><a href="/">Početna</a> / Ponuda cvijeća</p><h1>Ponuda cvijeća i poklona</h1><p>Odaberite aranžman iz aktuelne ponude Cvjećare Magnolija u Tuzli. Na stranici proizvoda pronaći ćete cijenu, fotografiju i mogućnosti naručivanja.</p><p><a href="/#ponuda">Otvori web shop i korpu ↗</a> · <a href="/delivery.html">Informacije o dostavi</a></p>'+ (collectionLinks(products)?'<p>'+collectionLinks(products)+'</p>':'') +'<div class="catalog-grid">'+(products.length?products.map((p,i)=>catalogCard(p,i===0)).join(""):"<p>Trenutno nema artikala u ponudi.</p>")+'</div>';
 return catalogHtml({title,description,path:CATALOG_PATH,body,structured:{"@context":"https://schema.org","@graph":[catalogBreadcrumb("Ponuda cvijeća",CATALOG_PATH),{"@type":"ItemList",name:"Ponuda Cvjećare Magnolija",itemListElement:products.map((p,i)=>({"@type":"ListItem",position:i+1,url:SHOP_ORIGIN+productPath(p),name:publicProductName(p)}))}]}},request);
}
function renderProductPage(product,products,request,reviews=[],settings={},socialPhoto=null){
 const approvedReviews=(Array.isArray(reviews)?reviews:[]).filter(r=>r&&r.approved===true&&String(r.productId)===String(product.id)&&Number.isInteger(Number(r.rating))&&Number(r.rating)>=1&&Number(r.rating)<=5&&clean(r.name,80)&&clean(r.comment,1200));
 const averageRating=approvedReviews.length?Math.round(approvedReviews.reduce((sum,r)=>sum+Number(r.rating),0)/approvedReviews.length*100)/100:null;
 const path=productPath(product),name=publicProductName(product),image=productImageUrl(product),category=clean(product.category,100);
 const desc=publicProductDescription(product),care=clean(product.careInstructions,1500);
 const details=Array.isArray(product.details)?product.details.map(x=>clean(x,400)).filter(Boolean):String(product.details||"").split("\n").map(x=>clean(x,400)).filter(Boolean);
 const pricing=catalogPrice(product),availability=productAvailability(product),unavailable=product.availabilityStatus==="unavailable";
 const title=name+" | Magnolija Tuzla",description=productMetaDescription(desc||name+" – aktuelna ponuda Cvjećare Magnolija u Tuzli.");
 const canonical=SHOP_ORIGIN+path,primaryImageId=canonical+"#primaryimage",pageId=canonical+"#webpage",productId=canonical+"#product";
 const productData={"@type":"Product","@id":productId,mainEntityOfPage:{"@id":pageId},name,url:canonical,sku:String(product.id),brand:{"@type":"Brand",name:"Cvjećara Magnolija"},...(category?{category}:{}),...(desc?{description:desc}:{}),...(image?{image:[image]}:{})};
 // Only assert an offer when all selectable options have real prices.
 // Made-to-order items accept orders now; they are not unreleased or backordered.
 const offerAvailability=unavailable?"https://schema.org/OutOfStock":"https://schema.org/InStock";
 if(approvedReviews.length){
  productData.aggregateRating={"@type":"AggregateRating",ratingValue:averageRating,reviewCount:approvedReviews.length,bestRating:5,worstRating:1};
  productData.review=approvedReviews.map(r=>({"@type":"Review",author:{"@type":"Person",name:clean(r.name,80)},reviewBody:clean(r.comment,1200),reviewRating:{"@type":"Rating",ratingValue:Number(r.rating),bestRating:5,worstRating:1},...(/^\d{4}-\d{2}-\d{2}/.test(String(r.createdAt||""))?{datePublished:String(r.createdAt).slice(0,10)}:{})}));
 }
 const promotion=deliveryCampaign(settings),shippingPrice=promotion.price;
 const localCities=[{"@type":"City",name:"Tuzla"},{"@type":"City",name:"Kalesija"}];
 const shippingDetails=[["Tuzla","75000"],["Kalesija","75260"]].map(([city,postalCode])=>({"@type":"OfferShippingDetails",name:"Lokalna dostava – "+city,description:"Dostava isključivo na području Tuzle i Kalesije, isti ili naredni radni dan ako je termin slobodan, prema potvrdi cvjećare.",shippingDestination:{"@type":"DefinedRegion",name:city,addressCountry:"BA",postalCode},shippingRate:{"@type":"MonetaryAmount",value:shippingPrice,currency:"BAM"},deliveryTime:{"@type":"ShippingDeliveryTime",handlingTime:{"@type":"QuantitativeValue",minValue:0,maxValue:1,unitCode:"DAY"},transitTime:{"@type":"QuantitativeValue",minValue:0,maxValue:0,unitCode:"DAY"}}}));
 const deliveryCopy=(promotion.active?campaignCopy(promotion).short+" · ušteda "+catalogMoney(promotion.savings):"Lokalna dostava: "+catalogMoney(shippingPrice))+"; isključivo Tuzla i Kalesija. Dostava je moguća isti ili naredni radni dan ako je termin slobodan. Datum i termin potvrđujemo pri naručivanju.";
 const reviewsHtml=approvedReviews.length?'<section aria-label="Recenzije proizvoda"><h2>Recenzije proizvoda</h2><p>'+htmlSafe(String(averageRating))+' / 5 · '+approvedReviews.length+' recenzija</p>'+approvedReviews.map(r=>'<article class="catalog-card"><div class="catalog-card-body"><strong>'+htmlSafe(clean(r.name,80))+' · '+Number(r.rating)+' / 5</strong><p>'+htmlSafe(clean(r.comment,1200))+'</p></div></article>').join("")+'</section>':"";
 if(pricing.complete&&pricing.low!==null){
  const common={priceCurrency:"BAM",availability:offerAvailability,itemCondition:"https://schema.org/NewCondition",eligibleRegion:localCities,shippingDetails,url:SHOP_ORIGIN+path,seller:{"@id":SHOP_ORIGIN+"/#florist"}};
  // The selectable options are sold by one florist, not multiple merchants. Report each real offer instead of an AggregateOffer.
  productData.offers=pricing.low===pricing.high?{"@type":"Offer",price:pricing.low.toFixed(2),...common}:pricing.prices.map((price,i)=>({"@type":"Offer",name:clean(pricing.variants[i]?.name,150)||name,price:price.toFixed(2),...common}));
 }
 // Rotate related products in stable catalogue order so deeper products receive internal links too.
 const categoryProducts=products.filter(p=>p.category===product.category);
 const currentIndex=categoryProducts.findIndex(p=>String(p.id)===String(product.id));
 const sameCategory=categoryProducts.slice(currentIndex+1).concat(categoryProducts.slice(0,currentIndex)).slice(0,4);
 const otherProducts=products.filter(p=>p.category!==product.category);
 const offset=Math.max(0,products.findIndex(p=>String(p.id)===String(product.id)))%Math.max(1,otherProducts.length);
 const similar=sameCategory.concat(otherProducts.slice(offset).concat(otherProducts.slice(0,offset)).slice(0,2));
 const variantList=pricing.variants.length?'<h2>Varijante</h2><ul class="catalog-variant-list">'+pricing.variants.map((v,i)=>'<li>'+htmlSafe(clean(v.name,150)||"Varijanta "+(i+1))+': '+htmlSafe(pricing.prices[i]===null?"Cijena na upit":catalogMoney(pricing.prices[i]))+'</li>').join("")+'</ul>':"";
 const choiceUrl="/?product="+encodeURIComponent(String(product.id))+"#ponuda";
 const body='<p class="catalog-crumb"><a href="/">Početna</a> / <a href="/ponuda/">Ponuda</a> / '+htmlSafe(name)+'</p><article class="catalog-detail">'+(image?'<img class="catalog-hero" src="'+htmlSafe(image)+'" alt="'+htmlSafe(clean(product.imageAlt,250)||name)+'" fetchpriority="high" decoding="async">':'<div class="catalog-placeholder">Fotografija nije dostupna</div>')+'<div class="catalog-content">'+authenticPhotoMarkup(product)+'<span class="catalog-category">'+htmlSafe(category)+'</span><h1>'+htmlSafe(name)+'</h1><p class="catalog-price">'+htmlSafe(priceText(pricing))+'</p><p>'+htmlSafe(availability)+'</p><p>'+htmlSafe(deliveryCopy)+'</p>'+(desc?'<p>'+htmlSafe(desc)+'</p>':'')+(details.length?'<ul>'+details.map(x=>'<li>'+htmlSafe(x)+'</li>').join("")+'</ul>':"")+variantList+(care?'<h2>Njega i napomene</h2><p>'+htmlSafe(care)+'</p>':"")+(unavailable?'<a class="catalog-cta" href="/ponuda/">Pogledaj ostalu ponudu</a>':'<a class="catalog-cta" href="'+htmlSafe(choiceUrl)+'">Odaberi i naruči ↗</a>')+'<p>Datum i termin birate prilikom naručivanja. <a href="/delivery.html">Detalji lokalne dostave u Tuzli i Kalesiji</a>. Plaćanje je moguće pouzećem ili uplatom na poslovni račun. Za uplatu iz inostranstva <a href="/terms.html">provjerite upute</a>.</p>'+shopTrustMarkup(isFloralTrustProduct(product))+flowerCareMarkup(product)+satisfactionMarkup()+priceTrustMarkup()+productTopicLinks(product)+'</div></article>'+reviewsHtml+(similar.length?'<section><h2>Slični proizvodi</h2><div class="catalog-grid">'+similar.map(catalogCard).join("")+'</div></section>':"");
 const imageAlt=clean(product.imageAlt,250)||name;
 const webPage={"@type":"WebPage","@id":pageId,name,url:canonical,description,isPartOf:{"@id":SHOP_ORIGIN+"/#website"},...(productData.offers?{mainEntity:{"@id":productId}}:{}),...(image?{primaryImageOfPage:{"@id":primaryImageId}}:{})};
 const primaryImage={"@type":"ImageObject","@id":primaryImageId,url:image,contentUrl:image,caption:imageAlt};
 return catalogHtml({title,description,path,body,image,imageAlt,socialPhoto,indexable:indexableProduct(product),structured:{"@context":"https://schema.org","@graph":[webPage,...(productData.offers?[productData]:[]),...(image?[primaryImage]:[]),catalogBreadcrumb(name,path)]}},request);
}

function withDeliveryCampaign(html,campaign,pathname="",staticPage=false){
 if(!campaign.active)return html;
 const language=pathname.startsWith("/de/")?"de":"bs",copy=campaignCopy(campaign,language);
 // These are the fixed delivery-fee references on static information/SEO pages. Dynamic catalogue product prices are not rewritten.
 if(staticPage){html=html.replace(/(?<![\d.,])7\s*(KM|BAM)\b/g,()=>htmlSafe(campaign.price+" KM ("+(language==="de"?"Aktionspreis": "akcijski period")+")"));}
 const style='<style>.magnolija-delivery-promo{display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;padding:11px 18px;background:#26392d;color:#fffdf6;text-align:center;font:600 14px/1.4 system-ui,sans-serif;border-bottom:1px solid #c6ad87}.magnolija-delivery-promo strong{font-size:15px;display:block;letter-spacing:.01em}.magnolija-delivery-promo small{display:block;color:#f4e2ca;font-size:12px;font-weight:500}.magnolija-delivery-promo a{color:#24362a;background:#f5e9d7;border-radius:5px;padding:7px 12px;font-size:12px;text-decoration:none;white-space:nowrap}.magnolija-delivery-promo[hidden]{display:none!important}@media(max-width:600px){.magnolija-delivery-promo{gap:7px;padding:9px 12px}.magnolija-delivery-promo strong{font-size:13px}.magnolija-delivery-promo small{font-size:11px}.magnolija-delivery-promo a{padding:5px 10px;line-height:1.25}}.promo-saving{display:block;color:#326344;font-size:12px;margin-top:3px}.promo-saving[hidden]{display:none!important}.promo-old-fee{opacity:.68;font-size:12px;margin-right:6px}</style>';
 const banner='<aside class="magnolija-delivery-promo" id="magnolijaDeliveryCampaign" role="note"><div><strong id="magnolijaCampaignTitle">'+htmlSafe(copy.title)+'</strong><small id="magnolijaCampaignDetail">'+htmlSafe(copy.detail)+'</small></div><a id="magnolijaCampaignLink" href="/#ponuda">'+(language==="de"?"Blumen ansehen":"Pogledaj ponudu")+' ↗</a></aside>';
 html=html.replace(/<\/head>/i,()=>style+"</head>").replace(/<body\b[^>]*>/i,tag=>tag+banner);
 const copyEn=campaignCopy(campaign,"en"),copyBs=campaignCopy(campaign,"bs");
 const config=JSON.stringify({endDate:campaign.endDate,bs:copyBs,en:copyEn}).replaceAll("<","\\u003c");
 const script='<script>(function(){const c='+config+';function refresh(){const x=document.getElementById("magnolijaDeliveryCampaign");if(!x)return;const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(z=>[z.type,z.value]));if(p.year+"-"+p.month+"-"+p.day>=c.endDate){x.hidden=true;return;}if(document.documentElement.lang==="de")return;const en=window.MagnolijaPrefs?.getLanguage?.()==="en",v=en?c.en:c.bs;document.getElementById("magnolijaCampaignTitle").textContent=v.title;document.getElementById("magnolijaCampaignDetail").textContent=v.detail;document.getElementById("magnolijaCampaignLink").textContent=en?"Browse flowers ↗":"Pogledaj ponudu ↗";}document.addEventListener("magnolija:preferences-change",refresh);document.addEventListener("DOMContentLoaded",refresh);setInterval(refresh,30000);refresh();})();</script>';
 return html.replace(/<\/body>/i,()=>script+"</body>");
}

async function seasonalCatalogResponse(response,env){
 if(!response.ok||!response.body)return response;
 try{
  const [seasonal,settings]=await Promise.all([readResource(env,"seasonal"),readResource(env,"settings")]);
  const cfg=resolveSeasonal(seasonal),campaign=deliveryCampaign(settings);
  if(cfg.theme==="original"&&!campaign.active)return response;
  const html=withDeliveryCampaign(seasonalHTML(await response.clone().text(),cfg),campaign);
  const headers=new Headers(response.headers);headers.delete("content-length");headers.delete("etag");
  return new Response(html,{status:response.status,headers});
 }catch{return response;}
}
async function catalogRoute(request,env,url){
 if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD",...SECURITY_HEADERS}});
 if(url.pathname==="/ponuda")return Response.redirect(SHOP_ORIGIN+CATALOG_PATH,301);
 const id=url.pathname.startsWith(PRODUCT_PREFIX)?url.pathname.slice(PRODUCT_PREFIX.length):null;
 if(id!==null&&!validProductId(id))return new Response("Not found",{status:404,headers:SECURITY_HEADERS});
 try{
  const products=await seoCatalog(env);
  if(id===null)return seasonalCatalogResponse(renderCatalog(products,request),env);
  const product=products.find(p=>String(p.id)===id);
  if(!product)return new Response("Proizvod nije pronađen. Pogledajte aktuelnu ponudu na /ponuda/.",{status:404,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store",...SECURITY_HEADERS}});
  const [reviews,settings,socialPhoto]=await Promise.all([readResource(env,"reviews").catch(()=>[]),readResource(env,"settings").catch(()=>({})),socialProductPhoto(product,env)]);
  return seasonalCatalogResponse(renderProductPage(product,products,request,reviews,settings,socialPhoto),env);
 }catch(error){
  console.error("Magnolija catalog SEO",error);
  return new Response("Ponuda trenutno nije dostupna. Pokušajte ponovo.",{status:503,headers:{"content-type":"text/plain; charset=utf-8","retry-after":"60","cache-control":"no-store",...SECURITY_HEADERS}});
 }
}

const STATIC_PREFIXES=["/uploads/","/admin/","/data/","/assets/"];
const STATIC_FILES=new Set(["/cvijece-iz-dijaspore.html","/de/blumen-liefern-tuzla.html","/de/blumenstraeusse-tuzla.html","/pages.js","/analytics.js","/commerce.js","/preferences.js","/index.html","/style.css","/app.js","/admin.html","/about.html","/delivery.html","/gallery.html","/terms.html","/services.html","/cvjecara-tuzla.html","/buketi-tuzla.html","/ruze-tuzla.html","/services.js","/bouquet-builder.js","/bouquet-builder.css","/chat.js","/chat.css","/kreiraj-buket.html","/cvjetni-aranzmani-tuzla.html","/poklon-boxovi-tuzla.html","/cvijece-za-rodjendan-tuzla.html","/posebne-prilike-tuzla.html","/cvijece-za-godisnjicu-tuzla.html","/cvijece-za-dan-zaljubljenih-tuzla.html","/cvijece-za-8-mart-tuzla.html","/kako-odabrati-buket.html","/favicon.ico","/robots.txt","/sitemap.xml"]);
async function staticFile(path,request,env){
 let cleanPath=decodeURIComponent(path||"/");
 if(cleanPath==="/")cleanPath="/index.html";
 if(cleanPath==="/admin"||cleanPath==="/admin/")cleanPath="/admin.html";
 if(cleanPath.includes("..")||cleanPath.includes("\\\\")||(!STATIC_FILES.has(cleanPath)&&!STATIC_PREFIXES.some(p=>cleanPath.startsWith(p))))return new Response("Not found",{status:404});
 const isCodeAsset=/\.(html|css|js)$/i.test(cleanPath);
 const isAdminAsset=cleanPath.startsWith("/admin/");
  const isDataAsset=cleanPath.startsWith("/data/");
 const assetVersion=isCodeAsset?"20261221-magnolija360-1"+(["/app.js","/admin.html","/admin/admin.js"].includes(cleanPath)?"-seasonal-1":"")+(["/index.html","/app.js","/admin.html","/admin/commerce.js","/assets/business-hours.js"].includes(cleanPath)?"-hours-1":"")+(cleanPath==="/admin/video-studio.js"?"-editorial-transitions-20261226-5":""):"";const deliveryAssetVersion=["/app.js","/pages.js","/admin/admin.js","/assets/delivery-campaign.js","/index.html"].includes(cleanPath)?"-delivery-promo2":"";const seoAssetVersion=["/delivery.html","/buketi-tuzla.html","/admin/seo.js","/cvijece-iz-dijaspore.html","/de/blumen-liefern-tuzla.html","/de/blumenstraeusse-tuzla.html"].includes(cleanPath)?"-seo-max-20261225":"";const visibilityAssetVersion=["/index.html","/app.js","/cvjecara-tuzla.html","/buketi-tuzla.html","/ruze-tuzla.html","/posebne-prilike-tuzla.html","/cvijece-za-godisnjicu-tuzla.html","/cvijece-za-dan-zaljubljenih-tuzla.html","/cvijece-za-8-mart-tuzla.html","/cvijece-za-rodjendan-tuzla.html"].includes(cleanPath)?"-visibility-20261227-delivery-promo2"+(cleanPath==="/index.html"?"-advanced-20261228":""):"";const offerReleaseRef=["/index.html","/app.js","/style.css"].includes(cleanPath)&&Date.now()<Date.parse("2026-12-19T22:45:00Z")?"adba4fd974517e947188719be902823c918e9ad6":"main";const upstreamUrl="https://raw.githubusercontent.com/edddiiinnn-ux/magnolija-shop/"+offerReleaseRef+cleanPath+(assetVersion?"?v="+assetVersion+seoAssetVersion+deliveryAssetVersion+visibilityAssetVersion+(["/app.js","/index.html","/admin.html","/admin/admin.js","/de/blumen-liefern-tuzla.html","/de/blumenstraeusse-tuzla.html"].includes(cleanPath)?"-confidence-20270102-image-social-seo":""):"");const upstream=await fetch(upstreamUrl,{headers:{accept:request.headers.get("accept")||"*/*","cache-control":"no-cache"},cf:isCodeAsset||isAdminAsset||isDataAsset?{cacheTtl:60,cacheEverything:true}:{cacheTtl:86400,cacheEverything:true}});
 if(!upstream.ok)return new Response("Not found",{status:404});
 const headers=new Headers(upstream.headers);
 headers.delete("content-security-policy");headers.delete("content-security-policy-report-only");headers.delete("cross-origin-resource-policy");for(const [name,value] of Object.entries(SECURITY_HEADERS))headers.set(name,value);const ext=cleanPath.split(".").pop().toLowerCase();const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"application/javascript; charset=utf-8",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",svg:"image/svg+xml",json:"application/json; charset=utf-8",ico:"image/x-icon",xml:"application/xml; charset=utf-8"};if(types[ext])headers.set("content-type",types[ext]);headers.set("cache-control",isAdminAsset&&isCodeAsset?"no-store, max-age=0, must-revalidate":(ext==="html"||cleanPath==="/app.js")?"no-store, max-age=0, must-revalidate":isCodeAsset?"public, max-age=300, stale-while-revalidate=86400":isAdminAsset||isDataAsset?"public, max-age=300, stale-while-revalidate=86400":"public, max-age=86400, stale-while-revalidate=604800");headers.set("x-content-type-options","nosniff");
 let output=upstream.body;
 if(ext==="html"&&!cleanPath.startsWith("/admin/")&&cleanPath!=="/admin.html"){
  let html=await upstream.text();
  if(cleanPath==="/index.html"){
   // During rollout, a stale upstream HTML response may still contain the old checkout.
   // Render the preview on the Worker as well, and always point to the current checkout script.
   if(!html.includes('id="bankAccountPreview"')){
    const previewMarkup=`<section class="bank-account-preview" id="bankAccountPreview" hidden aria-labelledby="bankPreviewTitle"><h4 id="bankPreviewTitle">Podaci za domaću uplatu (KM)</h4><p><span id="bankPreviewBankLabel">Banka:</span> <strong id="bankPreviewBank"></strong></p><p><span id="bankPreviewBeneficiaryLabel">Primalac:</span> <span id="bankPreviewBeneficiary"></span></p><p id="bankPreviewAccountLabel">Broj poslovnog računa</p><div class="bank-preview-copy-row"><strong id="bankPreviewAccount"></strong><button type="button" class="checkout-back bank-copy" id="copyBankPreviewAccount">Kopiraj račun</button></div><p id="bankPreviewCopyStatus" role="status" aria-live="polite"></p><small id="bankPreviewNotice">Ne uplaćujte još. Najprije pošaljite narudžbu kako biste dobili konačan iznos u KM i jedinstvenu referencu za uplatu.</small></section>`;
    html=html.replace('<details class="bank-payment-help" id="bankPaymentHelp" open>',()=>previewMarkup+'<details class="bank-payment-help" id="bankPaymentHelp" open>');
    html=html.replace('</head>',()=>'<style>.bank-account-preview[hidden]{display:none!important}.bank-account-preview{margin:8px 0 12px;padding:14px;border:1px solid #ded4c8;border-radius:8px;background:#fffaf5;color:#29392e;font-size:13px;line-height:1.55}.bank-account-preview h4{margin:0 0 8px;font-size:14px}.bank-account-preview p{margin:4px 0;overflow-wrap:anywhere}.bank-preview-copy-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.bank-preview-copy-row strong{font-size:17px;letter-spacing:.025em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.bank-account-preview small{display:block;margin-top:6px;color:#6e5545}.bank-account-preview #bankPreviewCopyStatus:empty{display:none}</style></head>');
   }
   html=html.replace("Priloži potvrdu / Upload receipt","Izvršio/la sam uplatu / Report payment");
   html=html.replace(/src="\/app\.js(?:\?v=[^"]*)?"/, 'src="/app.js?v=20261221-magnolija360-1-seasonal-1-hours-1-visibility-20261227-delivery-promo2-trust-20270102-confidence-20270102-image-social-seo"');
   html=html.replace('<strong id="bankPreviewBank"></strong>',()=>'<strong id="bankPreviewBank">'+htmlSafe(BANK_NAME)+'</strong>')
    .replace('<span id="bankPreviewBeneficiary"></span>',()=>'<span id="bankPreviewBeneficiary">'+htmlSafe(BANK_BENEFICIARY)+'</span>')
    .replace('<strong id="bankPreviewAccount"></strong>',()=>'<strong id="bankPreviewAccount">'+htmlSafe(BANK_ACCOUNT)+'</strong>');
  }
  html=html.replace('<div class="footer-brand"><span id="footerShopName">Cvjećara Magnolija</span></div><p id="footerTagline">Cvijeće koje govori umjesto vas.</p><div class="footer-contact"><span id="footerAddress">Tuzla, Bosna i Hercegovina</span><span id="footerHours">Po dogovoru</span></div>',"");
  const pageData=await readPageOverrides(env).catch(()=>({seo:{},pageContent:{}}));
  const seoSettings=pageData.seo;
  const seoEntry=seoSettings?.[cleanPath]||seoSettings?.[cleanPath==="/index.html"?"/":cleanPath];
  if(seoEntry&&typeof seoEntry==="object"){
   const seoTitle=String(seoEntry.title||"").trim().slice(0,120);
   const seoDescription=String(seoEntry.description||"").trim().slice(0,320);
   const replaceMeta=(attribute,name,value,create=false)=>{
    if(!value)return;
    const pattern=new RegExp('<meta\\b(?=[^>]*\\b'+attribute+'=["\']'+name+'["\'])[^>]*>','i');
    if(pattern.test(html))html=html.replace(pattern,tag=>/\bcontent=["'][^"']*["']/i.test(tag)?tag.replace(/\bcontent=["'][^"']*["']/i,()=> 'content="'+htmlSafe(value)+'"'):tag.slice(0,-1)+' content="'+htmlSafe(value)+'">');
    else if(create)html=html.replace(/<\/head>/i,()=>'<meta '+attribute+'="'+name+'" content="'+htmlSafe(value)+'">\n</head>');
   };
   if(seoTitle)html=html.replace(/(<title[^>]*>)[\s\S]*?(<\/title>)/i,(_,opening,closing)=>opening+htmlSafe(seoTitle)+closing);
   replaceMeta("name","description",seoDescription,true);
   replaceMeta("property","og:description",seoDescription);
   replaceMeta("name","twitter:description",seoDescription);
   replaceMeta("property","og:title",seoTitle);
   replaceMeta("name","twitter:title",seoTitle);
  }
  const pageOverrides=pageData.pageContent?.[cleanPath]||{};
  if(pageOverrides&&typeof pageOverrides==="object"){
   const escapeHtml=value=>String(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
   html=html.replace(/(<([a-z0-9]+)\b[^>]*data-magnolia-content="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/gi,(match,opening,tag,key,closing)=>{
    if(!Object.prototype.hasOwnProperty.call(pageOverrides,key))return match;
    return opening+escapeHtml(String(pageOverrides[key]).slice(0,3000))+closing;
   });
  }
  html=html.replace(/src="\/pages\.js(?:\?v=[^"]*)?"/g,'src="/pages.js?v=20261231-delivery-promo2"');
  const requestUrl=new URL(request.url);
  html=html.replaceAll("https://magnolija-shop.edddiiinnn.workers.dev",requestUrl.origin);
  if(!html.includes('rel="canonical"')){
   const headClose=html.toLowerCase().indexOf("</head>");
   if(headClose>=0)html=html.slice(0,headClose)+'<link rel="canonical" href="'+new URL(cleanPath,requestUrl.origin).href+'">\n'+html.slice(headClose);
  }
  html=html.replace('content="/uploads/buket-crveni.jpg"','content="'+new URL("/uploads/buket-crveni.jpg",requestUrl.origin).href+'"');
  const isVisualPreview=requestUrl.searchParams.has("visualPreview");
  const previewTheme=requestUrl.searchParams.get("seasonalPreview");
  const seasonalPreview=isVisualPreview&&validTheme(previewTheme)&&request.headers.get("sec-fetch-site")==="same-origin"&&request.headers.get("sec-fetch-dest")==="iframe";
  const resolved=seasonalPreview?{theme:previewTheme,animations:requestUrl.searchParams.get("seasonalMotion")==="on"}:resolveSeasonal(pageData.seasonal);
  html=seasonalHTML(html,resolved,seasonalPreview);
  if(seasonalPreview){
   html=html.replace(/<script\b[^>]*src="\/analytics\.js[^"]*"[^>]*>\s*<\/script>/gi,"");
   html=html.replace(/<head>/i,'<head><meta name="robots" content="noindex,nofollow"><script>window.MagnolijaSeasonalPreview=true;</script>');
  }
  if(!isVisualPreview&&!html.includes('src="/chat.js')){
   const headClose=html.toLowerCase().lastIndexOf("</head>");
   if(headClose>=0)html=html.slice(0,headClose)+'<link rel="stylesheet" href="/chat.css?v=20261217-premium-chat-3">\n'+html.slice(headClose);
   const chatBodyClose=html.toLowerCase().lastIndexOf("</body>");
   if(chatBodyClose>=0)html=html.slice(0,chatBodyClose)+'<script defer src="/chat.js?v=20261217-premium-chat-4"></script>\n'+html.slice(chatBodyClose);
  }
  if(!isVisualPreview&&!html.includes("/analytics.js")){
   const bodyClose=html.toLowerCase().lastIndexOf("</body>");
   if(bodyClose>=0)html=html.slice(0,bodyClose)+'<script defer src="/analytics.js?v=1"></script>'+html.slice(bodyClose);
  }
  if(!isVisualPreview&&request.method==="GET")html=await withCatalogTopic(html,cleanPath,env);
  if(!isVisualPreview&&cleanPath==="/index.html"&&!html.includes("data-magnolija-trust")){
   html=html.replace('<div class="product-search-row">',()=>shopTrustMarkup()+'<div class="product-search-row">');
   html=html.replace('</head>',()=>'<style>'+shopTrustStyle+customerTrustStyle+'</style></head>');
   html=html.replace('<p class="checkout-guidance" id="checkoutGuidance"',()=>priceTrustMarkup()+satisfactionMarkup()+'<p class="checkout-guidance" id="checkoutGuidance"');
   html=html.replace('</span></label><label><span id="giftMessageLabel">',()=>'</span></label><p id="anonymousTrustNote" class="anonymous-trust-note" hidden>'+trustText('Identitet pošiljaoca ostaje u internoj evidenciji cvjećare. Ne potpisujte čestitku ako želite ostati anonimni. Za iznenađenje bez naplate primaocu odaberite uplatu na račun.','Sender details stay in the florist’s private order records. Do not sign the gift message if you wish to remain anonymous. Choose bank transfer to avoid collecting payment from the recipient.','Absenderdaten bleiben in der internen Bestellverwaltung. Unterschreiben Sie die Grußkarte nicht, wenn Sie anonym bleiben möchten. Wählen Sie Überweisung, damit beim Empfänger nicht kassiert wird.')+'</p><label><span id="giftMessageLabel">');
  }
  if(!isVisualPreview&&cleanPath.startsWith("/de/")){
   html=html.replace('</head>',()=>'<style>'+shopTrustStyle+customerTrustStyle+'</style></head>');
   html=html.replace('</main>',()=>shopTrustMarkup()+satisfactionMarkup()+priceTrustMarkup()+'</main>');
  }
  if(!isVisualPreview){try{html=withDeliveryCampaign(html,deliveryCampaign(await readResource(env,"settings")),cleanPath,true);}catch(error){console.error("Delivery campaign unavailable",error);}}
  headers.delete("content-length");headers.delete("etag");headers.delete("content-encoding");
  output=html;
 }
 return new Response(output,{status:upstream.status,headers});
}

export default {async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.hostname==="www.cvjecaramagnolija.com"||url.hostname==="magnolija-shop.edddiiinnn.workers.dev")return Response.redirect("https://cvjecaramagnolija.com"+url.pathname+url.search,301);
 if(url.pathname.startsWith("/slike-proizvoda/")){
  const match=url.pathname.match(/^\/slike-proizvoda\/([a-zA-Z0-9-]{10,80})\/(?:([a-z0-9-]{1,100})|og\/([a-z0-9-]{1,100})\.jpg)$/);
  if(!match)return new Response("Not found",{status:404});
  return mediaResponse(request,env,match[1],{imagesOnly:true,social:!!match[3]});
 }
 if(url.pathname==="/ponuda"||url.pathname===CATALOG_PATH||url.pathname.startsWith(PRODUCT_PREFIX))return catalogRoute(request,env,url);
 if(url.pathname==="/feeds/products.xml"){
  if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{allow:"GET, HEAD"}});
  try{
   const products=await seoCatalog(env);
   const xml=value=>String(value??"").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
   const tag=(name,value)=>"<g:"+name+">"+xml(value)+"</g:"+name+">";
   const items=products.flatMap(p=>{
    const pricing=catalogPrice(p),image=productImageUrl(p),description=publicProductDescription(p);
    if(!image||!description||!pricing.complete||pricing.low===null||pricing.low!==pricing.high||p.availabilityStatus==="unavailable")return [];
    return ["<item>"+tag("id",p.id)+tag("title",publicProductName(p).slice(0,150))+tag("description",description)+tag("link",SHOP_ORIGIN+productPath(p))+tag("image_link",image)+tag("price",pricing.low.toFixed(2)+" BAM")+tag("availability","in_stock")+tag("condition","new")+tag("brand","Cvjećara Magnolija")+"</item>"];
   });
   const body='<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Cvjećara Magnolija</title><link>'+SHOP_ORIGIN+'</link><description>Aktuelna ponuda cvijeća u Tuzli</description>'+items.join("")+'</channel></rss>';
   return new Response(request.method==="HEAD"?null:body,{headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=300",...SECURITY_HEADERS}});
  }catch(error){console.error("Magnolija product feed",error);return new Response("Feed temporarily unavailable",{status:503,headers:{"cache-control":"no-store","retry-after":"60"}});}
 }
 if(url.pathname.startsWith("/kolekcije/")){
  if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{allow:"GET, HEAD"}});
  const c=PRICE_COLLECTIONS.find(c=>collectionPath(c)===url.pathname);
  if(!c)return new Response("Not found",{status:404});
  try{return await seasonalCatalogResponse(renderCollection(c,await seoCatalog(env),request),env);}catch{return new Response("Collection temporarily unavailable",{status:503,headers:{"cache-control":"no-store","retry-after":"60"}});}
 }
 // Public ownership proof used by IndexNow for the shop domain.
 if(url.pathname==="/0d56f1bc11774b4082dcf65caae59d68.txt"){
  if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{allow:"GET, HEAD",...SECURITY_HEADERS}});
  return new Response(request.method==="HEAD"?null:"0d56f1bc11774b4082dcf65caae59d68",{headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=3600",...SECURITY_HEADERS}});
 }
 if(url.pathname==="/robots.txt"){
  const body="User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /admin.html\nDisallow: /api/\nAllow: /api/media?id=\nAllow: /slike-proizvoda/\nAllow: /api/storefront?resource=\nSitemap: https://cvjecaramagnolija.com/sitemap.xml\n";
  return new Response(body,{headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=3600"}});
 }
 if(url.pathname==="/sitemap.xml"){
  const paths=["/","/cvjecara-tuzla.html","/buketi-tuzla.html","/ruze-tuzla.html","/kreiraj-buket.html","/cvjetni-aranzmani-tuzla.html","/poklon-boxovi-tuzla.html","/cvijece-za-rodjendan-tuzla.html","/posebne-prilike-tuzla.html","/cvijece-za-godisnjicu-tuzla.html","/cvijece-za-dan-zaljubljenih-tuzla.html","/cvijece-za-8-mart-tuzla.html","/kako-odabrati-buket.html","/about.html","/delivery.html","/gallery.html","/services.html","/terms.html","/cvijece-iz-dijaspore.html","/de/blumen-liefern-tuzla.html","/de/blumenstraeusse-tuzla.html"];
  const lastModified={"/cvijece-iz-dijaspore.html":"2026-12-25","/de/blumen-liefern-tuzla.html":"2026-12-25","/de/blumenstraeusse-tuzla.html":"2026-12-25","/":"2026-12-27","/cvjecara-tuzla.html":"2026-12-27","/buketi-tuzla.html":"2026-12-27","/ruze-tuzla.html":"2026-12-27","/kreiraj-buket.html":"2026-12-05","/cvjetni-aranzmani-tuzla.html":"2026-12-05","/poklon-boxovi-tuzla.html":"2026-12-05","/cvijece-za-rodjendan-tuzla.html":"2026-12-27","/posebne-prilike-tuzla.html":"2026-12-27","/cvijece-za-godisnjicu-tuzla.html":"2026-12-27","/cvijece-za-dan-zaljubljenih-tuzla.html":"2026-12-27","/cvijece-za-8-mart-tuzla.html":"2026-12-27","/kako-odabrati-buket.html":"2026-12-05","/delivery.html":"2026-12-25","/services.html":"2026-12-17","/terms.html":"2026-12-06"};
  let dynamicPaths=[],productImages=new Map();try{const products=await seoCatalog(env);const indexable=products.filter(indexableProduct);dynamicPaths=[CATALOG_PATH,...indexable.map(productPath),...PRICE_COLLECTIONS.filter(c=>collectionProducts(products,c).length>=3).map(collectionPath)];for(const p of indexable){const image=productImageUrl(p);if(image)productImages.set(productPath(p),image);}}catch(error){console.error("Magnolija sitemap catalog",error);return new Response("Sitemap temporarily unavailable",{status:503,headers:{"retry-after":"60","cache-control":"no-store"}});}
  paths.push(...dynamicPaths);
  const body='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'+paths.map((path,index)=>'<url><loc>https://cvjecaramagnolija.com'+path+'</loc>'+(lastModified[path]?'<lastmod>'+lastModified[path]+'</lastmod>':'')+'<changefreq>'+(index===0||index===3?"weekly":"monthly")+'</changefreq><priority>'+(index===0?"1.0":index===2?"0.7":"0.5")+'</priority>'+(productImages.has(path)?'<image:image><image:loc>'+htmlSafe(productImages.get(path))+'</image:loc></image:image>':'')+'</url>').join("")+'</urlset>';
  return new Response(body,{headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=3600"}});
 }
 if(url.pathname==="/potvrda-uplate/"){
  if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{allow:"GET, HEAD"}});
  const page=`<!doctype html><html lang="bs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Potvrda uplate | Cvjećara Magnolija</title><link rel="stylesheet" href="/style.css"><style>main{max-width:520px;margin:35px auto;padding:24px;line-height:1.6}label,input,button{display:block;margin:12px 0}input{max-width:100%}[hidden]{display:none!important}</style></head><body><main><p class="eyebrow">CVJEĆARA MAGNOLIJA</p><h1>Prijavite uplatu</h1><p>Uplatili ste iznos putem mobilnog bankarstva? Kliknite ispod da nas obavijestite. Potvrda uplate je opcionalna.</p><p>Referenca: <strong id="reference"></strong></p><button class="primary" id="report" type="button">Izvršio/la sam uplatu / I have paid</button><h2>Priložite potvrdu (opcionalno)</h2><p>Ovaj privatni link služi samo za jednu narudžbu. Priložite JPG ili PNG do 480 KB. Sakrijte nepotrebne privatne podatke, ali ostavite iznos, datum i svrhu uplate. / Upload a JPG or PNG up to 480 KB. Hide unrelated private data; keep amount, date and payment reference.</p><form id="proof"><label for="file">Potvrda / Receipt</label><input id="file" type="file" accept="image/jpeg,image/png" required><button class="primary" type="submit">Pošalji potvrdu / Send receipt</button></form><p id="result" role="status" aria-live="polite"></p><p>Prilaganje nije potvrda primljene uplate. / Upload does not confirm receipt of funds.</p><a href="/">Cvjećara Magnolija</a></main><script>
  const form=document.getElementById("proof"),result=document.getElementById("result"),button=form.querySelector("button"),report=document.getElementById("report"),[id,token]=location.hash.slice(1).split(".");
  if(!/^[a-f0-9-]{36}$/.test(id||"")||!/^[a-f0-9]{64}$/.test(token||"")){form.hidden=true;report.hidden=true;result.textContent="Privatni link nije važeći / Invalid private link.";}else{document.getElementById("reference").textContent=id.replace(/-/g,"").slice(0,12).toUpperCase();}
  report.addEventListener("click",async()=>{report.disabled=true;try{const response=await fetch("/api/payment-report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,token})});const data=await response.json();if(!response.ok)throw Error(data.error);result.textContent=data.message+" / Reported; funds not yet confirmed.";report.textContent="Uplata prijavljena";}catch(e){result.textContent=e.message||"Prijava nije uspjela.";report.disabled=false;}});
  form.addEventListener("submit",async e=>{e.preventDefault();const f=document.getElementById("file").files[0];if(!f||!["image/jpeg","image/png"].includes(f.type)||f.size>480000){result.textContent="Odaberite JPG ili PNG do 480 KB.";return;}button.disabled=true;try{const base64=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=reject;r.readAsDataURL(f);});const response=await fetch("/api/payment-proof",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,token,contentType:f.type,base64})});const data=await response.json();if(!response.ok)throw Error(data.error);result.textContent=data.message+" / Receipt uploaded; funds not yet confirmed.";form.reset();form.hidden=true;report.disabled=true;report.textContent="Uplata prijavljena";}catch(e){result.textContent=e.message||"Slanje nije uspjelo.";button.disabled=false;}});
  </script></body></html>`;
  return new Response(request.method==="HEAD"?null:page,{headers:{...SECURITY_HEADERS,"content-type":"text/html; charset=utf-8","cache-control":"no-store","referrer-policy":"no-referrer","x-robots-tag":"noindex, nofollow","content-security-policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"}});
 }
 if(url.pathname==="/admin/index.html")return Response.redirect(new URL("/admin",url),301);
 if(url.pathname==="/admin"||url.pathname==="/admin/"){
  return staticFile("/admin.html",request,env);
 }
 if(url.pathname.startsWith("/api/")){try{return await api(request,env,url,ctx)}catch(error){console.error("Magnolija API",error);return json({error:"Greška na serveru. Pokušajte ponovo."},500)}}
 return staticFile(url.pathname,request,env);
 },
 scheduled(controller,env,ctx){
  if(controller.cron===REVIEW_CRON){ctx.waitUntil(runScheduledReviewEmails(env));return;}
  ctx.waitUntil(runScheduledSeoAudit(env).catch(error=>console.error("Magnolija scheduled SEO audit",error)));
  ctx.waitUntil(scheduledContentBackup(env).catch(error=>console.error("Magnolija scheduled backup",error)));
  ctx.waitUntil((async()=>{
   if(!env.RESEND_API_KEY||!env.EMAIL_FROM)return;
   const leads=await readResource(env,"marketingLeads"),items=Array.isArray(leads)?leads:[];
   const tomorrow=new Date(Date.now()+86400000).toLocaleDateString("en-CA",{timeZone:"Europe/Sarajevo"});
   const monthDay=tomorrow.slice(5),year=Number(tomorrow.slice(0,4)),reminderUpdates=[];
   for(const lead of items){
    if(lead.kind!=="reminder"||lead.status==="Obrisano"||!lead.email)continue;
    const matches=lead.recurring?String(lead.date||"").slice(5)===monthDay:lead.date===tomorrow;
    if(!matches||Number(lead.reminderSentYear||0)>=year)continue;
    const sent=await sendTransactionalEmail(env,{to:lead.email,subject:"Podsjetnik za poseban datum | Cvjećara Magnolija",text:"Podsjećamo vas da se približava: "+lead.eventType+". Ako želite cvijeće ili poklon, posjetite naš web-shop ili kontaktirajte Cvjećaru Magnolija.",html:"<p>Poštovani/a "+htmlSafe(lead.name)+",</p><p>Podsjećamo vas da se približava važan datum: <b>"+htmlSafe(lead.eventType)+"</b>.</p><p>Ako želite cvijeće ili poklon, posjetite naš web-shop ili kontaktirajte Cvjećaru Magnolija.</p>"});
    if(sent)reminderUpdates.push({id:clean(lead.id,80),sentAt:new Date().toISOString()});
   }
   for(let offset=0;offset<reminderUpdates.length;offset+=100){
    const statements=reminderUpdates.slice(offset,offset+100).map(item=>markMarketingReminderStatement(env,item.id,year,item.sentAt));
    await env.DB.batch(statements);
   }
  })());
 }
};

async function runScheduledSeoAudit(env){
 const products=await seoCatalog(env);
 const eligible=products.filter(indexableProduct);
 const total=eligible.length;
 if(!total)return;
 const warnings=eligible.filter(p=>!productImageUrl(p)||!String(p.imageAlt??"").trim()||publicProductDescription(p).length<60).length;
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS seo_catalogue_daily (day TEXT PRIMARY KEY,total INTEGER NOT NULL,warnings INTEGER NOT NULL,created_at TEXT NOT NULL)").run();
 const now=new Date().toISOString();
 await env.DB.batch([
  env.DB.prepare("INSERT INTO seo_catalogue_daily(day,total,warnings,created_at) VALUES(?,?,?,?) ON CONFLICT(day) DO UPDATE SET total=excluded.total,warnings=excluded.warnings,created_at=excluded.created_at").bind(now.slice(0,10),total,warnings,now),
  env.DB.prepare("DELETE FROM seo_catalogue_daily WHERE day NOT IN (SELECT day FROM seo_catalogue_daily ORDER BY day DESC LIMIT 90)")
 ]);
}


