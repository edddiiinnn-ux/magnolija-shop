import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";

// Test the production SQL in an isolated in-memory SQLite DB, with no real network.
const source=readFileSync(new URL("../worker.js",import.meta.url),"utf8").replace(/(from )"(\.\/[^"]+)"/g,(_,prefix,path)=>prefix+JSON.stringify(new URL("../"+path.slice(2),import.meta.url).href));
const {default:worker,reviewConsentFields,reviewStatusStatement,runScheduledReviewEmails}=await import("data:text/javascript;base64,"+Buffer.from(source+"\nexport {reviewConsentFields,reviewStatusStatement,runScheduledReviewEmails};").toString("base64"));
const db=new DatabaseSync(":memory:");
db.exec("CREATE TABLE orders(id TEXT PRIMARY KEY,status TEXT,customer_json TEXT)");
const D1={prepare(sql){const statement=db.prepare(sql);return {bind(...args){return {all:async()=>({results:statement.all(...args)}),run:async()=>({meta:statement.run(...args)})}}}}};
const env={DB:D1,RESEND_API_KEY:"fake",EMAIL_FROM:"fake@example.invalid"};
const now="2026-12-19T12:00:00.000Z",due="2026-12-20T12:00:00.000Z",email="test@example.invalid";
const opt=reviewConsentFields({reviewConsent:true},email,now);
assert.equal(opt.reviewConsent,true);
assert.equal(reviewConsentFields({reviewConsent:"true"},email,now).reviewConsent,false);
assert.equal(reviewConsentFields({reviewConsent:true},"",now).reviewConsent,false);
assert.equal(reviewConsentFields({},email,now).reviewConsent,false);
function insert(id,status,customer){db.prepare("INSERT INTO orders VALUES(?,?,?)").run(id,status,JSON.stringify({email,...customer}));}
function customer(id){return JSON.parse(db.prepare("SELECT customer_json FROM orders WHERE id=?").get(id).customer_json);}
for(const id of ["eligible","failed","cancelled","reopened","pending"])insert(id,"Novo",opt);
insert("legacy","Novo",{});insert("no","Novo",{reviewConsent:false});insert("invalid","Novo",{reviewConsent:"true",reviewConsentAt:now});
for(const id of ["eligible","failed","cancelled","reopened","legacy","no","invalid"]){
 assert.equal((await reviewStatusStatement(env,id,"Novo","Završeno",now).run()).meta.changes,1);
}
assert.equal(customer("eligible").reviewDueAt,due);assert.equal(customer("legacy").reviewDueAt,undefined);
assert.equal((await reviewStatusStatement(env,"eligible","Novo","Završeno",now).run()).meta.changes,0);
await reviewStatusStatement(env,"reopened","Završeno","U pripremi",now).run();
assert.equal(customer("reopened").reviewDueAt,null);
await reviewStatusStatement(env,"reopened","U pripremi","Završeno","2026-12-20T11:00:00.000Z").run();
assert.equal(customer("reopened").reviewDueAt,"2026-12-21T11:00:00.000Z");
db.prepare("UPDATE orders SET customer_json=json_set(customer_json,'$.reviewCancelledAt',?) WHERE id='cancelled'").run(now);
const originalFetch=globalThis.fetch,calls=[];
globalThis.fetch=async(url,options)=>{
 assert.equal(url,"https://api.resend.com/emails");assert.equal(JSON.parse(options.body).to[0],email);
 assert.match(JSON.parse(options.body).text,/search.google.com\/local\/writereview\?placeid=/);
 const id=options.headers["Idempotency-Key"];calls.push(id);
 return new Response("{}",{status:id==="google-review/failed"?503:200});
};
try{
 await runScheduledReviewEmails(env,"2026-12-20T11:59:59.999Z");assert.equal(calls.length,0);
 await Promise.all([runScheduledReviewEmails(env,due),runScheduledReviewEmails(env,due)]);
 assert.deepEqual(calls.sort(),["google-review/eligible","google-review/failed"]);
 assert.ok(customer("eligible").reviewSentAt);assert.ok(customer("failed").reviewFailedAt);
 assert.equal(customer("cancelled").reviewAttemptedAt,undefined);
 assert.equal(customer("reopened").reviewAttemptedAt,undefined);
 await runScheduledReviewEmails(env,due);assert.equal(calls.length,2);
 await reviewStatusStatement(env,"eligible","Završeno","Poslano",now).run();
 await reviewStatusStatement(env,"eligible","Poslano","Završeno",now).run();
 await runScheduledReviewEmails(env,due);assert.equal(calls.length,2);
 const jobs=[];worker.scheduled({cron:"15 * * * *"},{DB:D1},{waitUntil:p=>jobs.push(p)});
 assert.equal(jobs.length,1);await Promise.all(jobs);assert.equal(calls.length,2);
}finally{globalThis.fetch=originalFetch;db.close();}
console.log("Google review email consent, 24-hour delay, duplicate prevention, cancellation, and failure tests passed.");
