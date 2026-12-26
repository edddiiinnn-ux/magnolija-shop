import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import worker from "../worker.js";
import {THEMES,THEME_IDS,DEFAULT_SEASONAL,validateSeasonal,resolveSeasonal,sarajevoDay,seasonalHTML,themeCopy} from "../assets/seasonal-themes.js";
const home=readFileSync(new URL("../index.html",import.meta.url),"utf8");
assert.equal(THEME_IDS.length,11);
assert.equal(themeCopy("original"),null);
assert.equal(THEMES.original.copy,null);
assert.equal(seasonalHTML(home,resolveSeasonal(DEFAULT_SEASONAL)),home);
const colors=new Set();
for(const id of THEME_IDS){
 const theme=THEMES[id];assert.equal(theme.colors.length,4);assert.ok(theme.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c)));
 colors.add(theme.colors.join(","));
 if(id==="original")continue;
 const copy=themeCopy(id);for(const lang of ["bs","en"])assert.ok(Object.values(copy[lang]).every(text=>typeof text==="string"&&text.length>2));
 const html=seasonalHTML(home,{theme:id,animations:false});
 assert.ok(html.includes('data-seasonal="'+id+'"'));assert.ok(html.includes('data-seasonal-motion="off"'));
 assert.ok(html.includes('id="heroTitleFirst">'+copy.bs.heroTitleFirst));
 assert.ok(html.includes('id="heroTitleSecond">'+copy.bs.heroTitleSecond));
 assert.ok(html.includes("seasonal-ornaments"));assert.ok(html.includes('id="openCart"'));assert.ok(html.includes('id="products"'));
 assert.ok(html.includes('window.MagnolijaSeasonalCopy='));
}
assert.equal(colors.size,11);
const schedule={activeTheme:"original",mode:"schedule",animations:false,schedules:[{theme:"eid",start:"2027-03-09",end:"2027-03-11"},{theme:"prom",start:"2027-06-01",end:"2027-06-02"}]};
assert.equal(sarajevoDay(new Date("2027-03-08T23:00:00Z")),"2027-03-09");
assert.deepEqual(resolveSeasonal(schedule,new Date("2027-03-08T22:59:59Z")),{theme:"original",animations:false});
assert.equal(resolveSeasonal(schedule,new Date("2027-03-08T23:00:00Z")).theme,"eid");
assert.equal(resolveSeasonal(schedule,new Date("2027-03-11T22:59:59Z")).theme,"eid");
assert.equal(resolveSeasonal(schedule,new Date("2027-03-11T23:00:00Z")).theme,"original");
assert.equal(resolveSeasonal({...schedule,mode:"manual",activeTheme:"valentine"},new Date("2027-03-09")).theme,"valentine");
assert.throws(()=>validateSeasonal({...schedule,schedules:[...schedule.schedules,{theme:"mother",start:"2027-03-11",end:"2027-03-15"}]}),/preklapati/);
assert.throws(()=>validateSeasonal({...schedule,schedules:[{theme:"eid",start:"2027-02-30",end:"2027-03-03"}]}));
assert.throws(()=>validateSeasonal({...schedule,activeTheme:'"><script>alert(1)</script>'}));
assert.deepEqual(resolveSeasonal({bad:true}),{theme:"original",animations:true});
const db=new DatabaseSync(":memory:");
db.exec("CREATE TABLE content(key TEXT PRIMARY KEY,value TEXT,updated_at TEXT); CREATE TABLE admin_auth(id INTEGER PRIMARY KEY,password_hash TEXT); INSERT INTO admin_auth VALUES(1,'seasonal-test');");
function wrap(sql,args=[]){return {bind(...next){return wrap(sql,next)},first:async()=>db.prepare(sql).get(...args),all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:db.prepare(sql).run(...args)})};}
const env={DB:{prepare:sql=>wrap(sql)}},origFetch=globalThis.fetch;
const key=await crypto.subtle.importKey("raw",new TextEncoder().encode("seasonal-test"),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
const payload=Buffer.from(JSON.stringify({exp:Date.now()+3600000,scope:"admin",jti:"seasonal-test"})).toString("base64url");
const token=payload+"."+Buffer.from(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(payload))).toString("base64url");
const path="/api/admin?resource=seasonal";
const req=(path,method="GET",body,headers={})=>worker.fetch(new Request("https://cvjecaramagnolija.com"+path,{method,headers:{...headers,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined}),env,{});
const auth={Authorization:"Bearer "+token};
try{
 globalThis.fetch=async url=>new Response(String(url).includes("/index.html")?home:"{}",{headers:{"content-type":"text/html"}});
 assert.equal((await req(path)).status,401);
 let response=await req(path,"GET",undefined,auth);assert.equal(response.status,200);assert.deepEqual(await response.json(),DEFAULT_SEASONAL);
 let etag=response.headers.get("ETag");assert.equal(etag,'"missing"');
 assert.equal((await req(path,"PUT",DEFAULT_SEASONAL,auth)).status,428);
 assert.equal((await req(path,"PUT",{...DEFAULT_SEASONAL,activeTheme:"unknown"},{...auth,"If-Match":etag})).status,400);
 for(const id of THEME_IDS){
  response=await req(path,"PUT",{...DEFAULT_SEASONAL,activeTheme:id,animations:false},{...auth,"If-Match":etag});assert.equal(response.status,200,id);
  const old=etag;etag=response.headers.get("ETag");
  assert.equal((await req(path,"PUT",DEFAULT_SEASONAL,{...auth,"If-Match":old})).status,409);
  const html=await (await req("/")).text();
  if(id==="original")assert.ok(html.includes('data-seasonal="original"'));else assert.ok(html.includes('data-seasonal="'+id+'"'));
 }
 const preview=await(await req("/?visualPreview=1&seasonalPreview=christmas&seasonalMotion=off","GET",undefined,{"Sec-Fetch-Site":"same-origin","Sec-Fetch-Dest":"iframe"})).text();
 assert.ok(preview.includes('data-seasonal="christmas"'));assert.ok(preview.includes("MagnolijaSeasonalPreview=true"));assert.ok(!preview.includes('src="/analytics.js'));
 const normal=await(await req("/?visualPreview=1&seasonalPreview=christmas")).text();
 assert.ok(normal.includes('data-seasonal="mother"'));assert.ok(!normal.includes('data-seasonal="christmas"'));
 assert.deepEqual(await(await req(path,"GET",undefined,auth)).json(),{...DEFAULT_SEASONAL,activeTheme:"mother",animations:false});
 response=await req(path,"PUT",DEFAULT_SEASONAL,{...auth,"If-Match":etag});assert.equal(response.status,200);
 assert.ok((await(await req("/")).text()).includes('data-seasonal="original"'));
}finally{globalThis.fetch=origFetch;db.close();}
console.log("Seasonal Studio: 11 unique themes, EN/BS copy, D1 persistence, authenticated ETag writes, schedule boundaries, reduced/disabled motion markup, preview isolation and original reset passed.");
