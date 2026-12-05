import fs from "node:fs";
import assert from "node:assert/strict";

const worker=fs.readFileSync("worker.js","utf8");
const orderInsert=worker.match(/const insertResult=await env\.DB\.prepare\("([^"]*INSERT INTO orders[^"]*)"\)\s*\.bind\(([^;]+)\)\.run\(\);/);
assert.ok(orderInsert,"Checkout must use the guarded atomic order insert.");
const placeholders=(orderInsert[1].match(/\?/g)||[]).length;
const bindArgs=orderInsert[2].split(",").length;
assert.equal(placeholders,bindArgs,"Checkout SQL placeholders must match bound values.");
assert.match(worker,/const chosenPrice=variant&&Number\(variant\.price\)>0\?Number\(variant\.price\):Number\(p\.price\)/,"Checkout must calculate product prices from the server catalog.");
assert.match(worker,/if\(Number\(insertResult\.meta\?\.changes\|\|0\)!==1\)return json\(\{error:"Termin je upravo popunjen/,"Delivery capacity must be checked when the order is inserted.");
console.log("Magnolija checkout invariants passed.");
