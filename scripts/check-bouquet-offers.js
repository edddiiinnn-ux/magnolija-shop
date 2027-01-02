import fs from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
const app=fs.readFileSync("app.js","utf8"),html=fs.readFileSync("index.html","utf8");
const block=app.slice(app.indexOf("const MYSTERY_BOUQUET_ID="),app.indexOf("function renderProducts(){"));
const fixture=[
 {id:"1",name:"Buket ruža",category:"Buketi",price:40,image:"/example1",available:true},
 {id:"2",name:"Pastelni buket",category:"Buketi",price:60,image:"/example2",available:true},
 {id:"3",name:"Buket",category:"Buketi",price:80,image:"/example3",availabilityStatus:"unavailable"},
 {id:"4",name:"Buket",category:"Buketi",price:0,image:"/example4"},
 {id:"5",name:"Buket",category:"Buketi",price:50,image:"/example5",available:false},
 {id:"6",name:"Buket s medvjedićem",category:"Buketi",price:90,image:"/example6"},
 {id:"mystery-bouquet",name:"Mystery Bouquet – buket iznenađenja",category:"Buketi",price:40,image:"/example-m",variants:[40,60,90].map(p=>({id:String(p),price:p,active:true}))}
];
let selected=[],buttons=[],heading="",language="bs";
const section={hidden:true},grid={innerHTML:"",querySelectorAll(){buttons=[...this.innerHTML.matchAll(/data-bouquet-offer="([^"]+)"/g)].map(m=>({dataset:{bouquetOffer:m[1]},addEventListener(type,fn){this.click=fn;}}));return buttons;}};
const context=vm.createContext({products:fixture,settings:{dailyBouquetId:"1"},document:{addEventListener(){},getElementById:id=>id==="bouquetSpecials"?section:grid},setText:(_,str)=>heading=str,lang:()=>language,money:n=>n+" KM",esc:s=>String(s??"").replace(/[&<>"']/g,"_"),productName:p=>p.name,catalogProductPath:id=>"/proizvod/"+id,addToCart:id=>selected.push(id)});
vm.runInContext(block,context);const evaluate=src=>vm.runInContext(src,context);
assert.notEqual(evaluate('bouquetDayKey(new Date("2026-12-19T22:59:00Z"))'),evaluate('bouquetDayKey(new Date("2026-12-19T23:01:00Z"))'),"Sarajevo local midnight");
assert.equal(evaluate('selectDailyBouquet(products).id'),"1","Respect the florist’s manually selected bouquet");
assert.equal(evaluate('selectDailyBouquet([...products].reverse()).id'),"1","Independent of catalogue ordering");
evaluate('settings.dailyBouquetId="2"');assert.equal(evaluate('selectDailyBouquet(products).id'),"2");
for(const id of ["","3","5","mystery-bouquet","missing"]){evaluate('settings.dailyBouquetId='+JSON.stringify(id));assert.equal(evaluate('selectDailyBouquet(products)'),null);}
evaluate('settings.dailyBouquetId="1"');
evaluate("renderBouquetSpecials()");
assert.equal(section.hidden,false);assert.match(grid.innerHTML,/40 KM · 60 KM · 90 KM/);assert.match(grid.innerHTML,/Primjer buketa/);assert.match(grid.innerHTML,/Buket dana/);
buttons.forEach(b=>b.click());assert.equal(selected[0],"mystery-bouquet");assert.equal(selected[1],"1");
language="en";evaluate("renderBouquetSpecials()");assert.match(grid.innerHTML,/Bouquet of the day/);assert.match(grid.innerHTML,/Example photo/);
evaluate("products=[];renderBouquetSpecials()");assert.equal(section.hidden,true);assert.equal(grid.innerHTML,"");
assert.match(html,/id="bouquetSpecials"/);assert.match(html,/id="heroImage" src="\/uploads\/magnolija-white-transparent-v3\.webp"/);
console.log("Bouquet offers: manual florist selection, eligibility, prices, cart IDs, translation and empty state OK");
