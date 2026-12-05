import fs from "node:fs";
import assert from "node:assert/strict";
const worker=fs.readFileSync("worker.js","utf8");
const orderInsert=worker.match(/const insertResult=await env\.DB\.prepare\("([^"]*INSERT INTO orders[^"]*)"\)\s*\.bind\(([^;]+)\)\.run\(\);/);
assert.ok(orderInsert,"Checkout must use the guarded atomic order insert.");
const placeholders=(orderInsert[1].match(/\?/g)||[]).length;
function countTopLevelArguments(source){
 let depth=0,quote="",escaped=false,count=1;
 for(const char of source){
  if(quote){if(escaped)escaped=false;else if(char==="\\")escaped=true;else if(char===quote)quote="";continue;}
  if(char==="'"||char==='"'||char==="\x60"){quote=char;continue;}
  if(char==="("||char==="["||char==="{")depth++;
  else if(char===")"||char==="]"||char==="}")depth--;
  else if(char===","&&depth===0)count++;
 }
 return source.trim()?count:0;
}
const bindArgs=countTopLevelArguments(orderInsert[2]);
assert.equal(placeholders,bindArgs,"Checkout SQL placeholders must match bound values.");
assert.match(worker,/const chosenPrice=variant&&Number\(variant\.price\)>0\?Number\(variant\.price\):Number\(p\.price\)/,"Checkout must calculate product prices from the server catalog.");
assert.match(worker,/if\(Number\(insertResult\.meta\?\.changes\|\|0\)!==1\)return json\(\{error:"Termin je upravo popunjen/,"Delivery capacity must be checked when the order is inserted.");

assert.match(worker,/const SECURITY_HEADERS = \{/,"Responses must define shared security headers.");
assert.match(worker,/\.\.\.SECURITY_HEADERS/,"API JSON responses must include security headers.");
assert.match(worker,/for\(const \[name,value\] of Object\.entries\(SECURITY_HEADERS\)\)headers\.set\(name,value\)/,"Static storefront and admin responses must include security headers.");
assert.doesNotMatch(worker,/detail:String\(error\?\.name\|\|"Error"\)/,"Setup errors must not expose internal exception details to visitors.");
console.log("Magnolija checkout and security invariants passed.");
