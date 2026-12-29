import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import worker from "../worker.js";

const shop="https://cvjecaramagnolija.com";
const products=[
 {id:"1",name:"Ruže & ljiljani",description:"Cvjetni poklon",longDescription:"Pravi opis </script><script>alert(1)</script>",category:"Buketi",price:55,available:true,image:"/api/media?id=0123456789",imageAlt:"Ruže & ljiljani",costPrice:13,internalNote:"PRIVATE-TEST",details:["Crvena"],careInstructions:"Svježa voda"},
 {id:"B27",name:"Cijena na upit",description:"Stvarni opis proizvoda",price:0,available:true,category:"Buketi",image:"javascript:alert(1)"},
 {id:"variants",name:"Varijante",available:true,price:0,variants:[{name:"Mala",price:30},{name:"Velika",price:50},{name:"Inactive",price:1,active:false}]},
 {id:"partial",name:"Djelimična cijena",available:true,price:0,variants:[{name:"Mala",price:30},{name:"Velika",price:0}]},
 {id:"order",name:"Po narudžbi",price:80,available:true,availabilityStatus:"made-to-order"},
 {id:"sold",name:"Nedostupan",price:40,available:true,availabilityStatus:"unavailable"},
 {id:"hidden",name:"Privatno",available:false,price:10},
 {id:"../bad",name:"Bad ID",available:true},
 {id:"1",name:"Duplicate",available:true}
];
const content={seoTitle:"Cvjećara Tuzla $1 & Magnolija",seoDescription:"Opis 'test' & ponuda"};
function envWith(list=products,override=null){
 return {DB:{prepare(sql){return {bind(...keys){return {first:async()=>{assert.equal(keys[0],"products");return {value:JSON.stringify(list)};},all:async()=>({results:[{key:"content",value:JSON.stringify(content)},...(override?[{key:"seo",value:JSON.stringify(override)}]:[])]})}}}}}};
}
const req=(path,env=envWith(),method="GET")=>worker.fetch(new Request(shop+path,{method}),env,{});
const read=async(path,env)=>{const res=await req(path,env);assert.equal(res.status,200,path);return res.text();};
const schema=html=>JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const productSchema=html=>schema(html)["@graph"].find(x=>x["@type"]==="Product");

const catalog=await read("/ponuda/");
assert.match(catalog,/<h1>Ponuda cvijeća i poklona<\/h1>/);
assert.match(catalog,/href="\/proizvod\/1"/);
assert.match(catalog,/href="\/proizvod\/B27"/);
assert.doesNotMatch(catalog,/Privatno|Duplicate|javascript:|PRIVATE-TEST/);
assert.equal((await req("/ponuda")).status,301);
assert.equal((await req("/proizvod/1",envWith(),"HEAD")).status,200);
assert.equal(await (await req("/proizvod/1",envWith(),"HEAD")).text(),"");
assert.equal((await req("/proizvod/1",envWith(),"POST")).status,405);
const page=await read("/proizvod/1");
assert.match(page,/<h1>Ruže &amp; ljiljani<\/h1>/);
assert.match(page,/<link rel="canonical" href="https:\/\/cvjecaramagnolija\.com\/proizvod\/1">/);
assert.match(page,/href="\/\?product=1#ponuda"/);
assert.match(page,/55 KM/);
assert.doesNotMatch(page,/<script>alert\(1\)<\/script>|PRIVATE-TEST|costPrice/);
assert.equal(productSchema(page).offers.price,"55.00");
assert.equal(productSchema(page).offers.priceCurrency,"BAM");
const verifyLocalShipping=offer=>{
 assert.equal(offer.shippingDetails.length,2);
 assert.deepEqual(offer.shippingDetails.map(s=>[s.shippingDestination.addressCountry,s.shippingDestination.postalCode]),[["BA","75000"],["BA","75260"]]);
 for(const shipping of offer.shippingDetails){
  assert.deepEqual(shipping.shippingRate,{"@type":"MonetaryAmount",value:7,currency:"BAM"});
  assert.deepEqual(shipping.deliveryTime,{"@type":"ShippingDeliveryTime",handlingTime:{"@type":"QuantitativeValue",minValue:0,maxValue:1,unitCode:"DAY"},transitTime:{"@type":"QuantitativeValue",minValue:0,maxValue:0,unitCode:"DAY"}});
 }
};
verifyLocalShipping(productSchema(page).offers);
assert.match(page,/isti ili naredni radni dan ako je termin slobodan/);
assert.equal(productSchema(page).image[0],shop+"/api/media?id=0123456789");
assert.match(await read("/proizvod/B27"),/Cijena na upit/);
assert.equal(productSchema(await read("/proizvod/B27")),undefined);
assert.ok(schema(await read("/proizvod/B27"))["@graph"].some(x=>x["@type"]==="WebPage"));
const variant=productSchema(await read("/proizvod/variants")).offers;
assert.deepEqual(variant.map(x=>[x["@type"],x.name,x.price]),[["Offer","Mala","30.00"],["Offer","Velika","50.00"]]);
variant.forEach(verifyLocalShipping);
assert.equal(productSchema(await read("/proizvod/partial")),undefined);
assert.equal(productSchema(await read("/proizvod/order")).offers.price,"80.00");
assert.equal(productSchema(await read("/proizvod/order")).offers.availability,"https://schema.org/InStock");
const sold=await read("/proizvod/sold");
assert.equal(productSchema(sold).offers.availability,"https://schema.org/OutOfStock");
assert.doesNotMatch(sold,/Odaberi i naruči/);
for(const path of ["/proizvod/unknown","/proizvod/hidden","/proizvod/%3Cscript%3E","/proizvod/1/"])assert.equal((await req(path)).status,404,path);
const xml=await read("/sitemap.xml");
assert.match(xml,/<loc>https:\/\/cvjecaramagnolija\.com\/ponuda\/<\/loc>/);
assert.match(xml,/<loc>https:\/\/cvjecaramagnolija\.com\/proizvod\/B27<\/loc>/);
assert.doesNotMatch(xml,/proizvod\/hidden|proizvod\/\.\.\/|proizvod\/variants/);
assert.match(await read("/proizvod/variants"),/<meta name="robots" content="noindex,follow">/);
assert.doesNotMatch(page,/<meta name="robots" content="noindex,follow">/);
const withDescription=envWith(products.map(p=>p.id==="variants"?{...p,description:"Stvarni opis cvjetnog aranžmana."}:p));
assert.match(await read("/proizvod/variants",withDescription),/<meta name="robots" content="index,follow,max-image-preview:large">/);
assert.match(await read("/sitemap.xml",withDescription),/<loc>https:\/\/cvjecaramagnolija\.com\/proizvod\/variants<\/loc>/);
const paymentPage=await req("/potvrda-uplate/");
assert.equal(paymentPage.headers.get("x-robots-tag"),"noindex, nofollow");
assert.match(await paymentPage.text(),/<meta name="robots" content="noindex,nofollow">/);
assert.match(page,/<meta name="robots" content="index,follow,max-image-preview:large">/);
assert.match(page,/<meta property="og:image:alt" content="Ruže &amp; ljiljani">/);
assert.match(page,/<meta name="twitter:image:alt" content="Ruže &amp; ljiljani">/);
const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);assert.equal(urls.length,new Set(urls).size);
assert.match(xml,/xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
assert.match(xml,/<image:image><image:loc>https:\/\/cvjecaramagnolija\.com\/api\/media\?id=0123456789<\/image:loc><\/image:image>/);
assert.doesNotMatch(xml,/javascript:/);
const keyPath="/0d56f1bc11774b4082dcf65caae59d68.txt";
assert.equal(await read(keyPath),keyPath.slice(1,-4));
assert.equal(await (await req(keyPath,envWith(),"HEAD")).text(),"");
assert.equal((await req(keyPath,envWith(),"POST")).status,405);
const robots=await read("/robots.txt");assert.match(robots,/Disallow: \/api\//);assert.match(robots,/Allow: \/api\/media\?id=/);
const failEnv={DB:{prepare(){throw new Error("offline")}}};
assert.equal((await req("/proizvod/1",failEnv)).status,503);
assert.equal((await req("/sitemap.xml",failEnv)).status,503);
// Same live database edit changes product page and sitemap without code re-deploy.
const edited=products.map(p=>p.id==="1"?{...p,price:90}:p);
assert.equal(productSchema(await read("/proizvod/1",envWith(edited))).offers.price,"90.00");
assert.doesNotMatch(await read("/sitemap.xml",envWith([])),/proizvod\//);
// Actual homepage fixture: verify metadata override does not remove ID or interpret $1.
const originalFetch=globalThis.fetch;
globalThis.fetch=async()=>new Response(readFileSync(new URL("../index.html",import.meta.url),"utf8"),{headers:{"content-type":"text/html"}});
try {
 const home=await read("/");
 assert.match(home,/<title id="seoTitle">Cvjećara Tuzla \$1 &amp; Magnolija<\/title>/);
 assert.match(home,/<meta name="description" id="seoDescription" content="Opis &#39;test&#39; &amp; ponuda">/);
 assert.match(home,/<meta property="og:title" id="ogTitle" content="Cvjećara Tuzla \$1 &amp; Magnolija">/);
 assert.match(home,/href="\/ponuda\/">/);
 const explicit=await read("/",envWith(products,{"/":{title:"Admin SEO title",description:"Admin SEO description"}}));
 assert.match(explicit,/<title id="seoTitle">Admin SEO title<\/title>/);
 assert.match(explicit,/<meta name="twitter:title" id="twitterTitle" content="Admin SEO title">/);
}finally{globalThis.fetch=originalFetch;}
// Primary images, page identity, real payment data and above-the-fold priority.
const graph=schema(page)["@graph"];
const web=graph.find(x=>x["@type"]==="WebPage"),img=graph.find(x=>x["@type"]==="ImageObject"),biz=graph.find(x=>x["@type"]==="Florist");
assert.equal(web["@id"],shop+"/proizvod/1#webpage");
assert.equal(web.mainEntity["@id"],productSchema(page)["@id"]);
assert.equal(productSchema(page).mainEntityOfPage["@id"],web["@id"]);
assert.equal(web.primaryImageOfPage["@id"],img["@id"]);
assert.equal(img.contentUrl,productSchema(page).image[0]);
assert.equal(img.caption,"Ruže & ljiljani");
assert.equal(biz.paymentAccepted,"Cash, Bank transfer");
assert.equal(biz.logo,shop+"/uploads/magnolija-logo.jpg");
assert.match(catalog,/<img[^>]+loading="eager" fetchpriority="high"/);
assert.equal((catalog.match(/fetchpriority="high"/g)||[]).length,1);
assert.equal((page.match(/fetchpriority="high"/g)||[]).length,1);
const long=await read("/proizvod/1",envWith(products.map(p=>p.id==="1"?{...p,longDescription:"Cvjetni aranžman za posebne prilike. ".repeat(8)}:p)));
const meta=long.match(/<meta name="description" content="([^"]+)"/)[1];
assert.ok(meta.length<=155&&meta.endsWith("…"));
assert.ok("Cvjetni aranžman za posebne prilike. ".repeat(8).startsWith(meta.slice(0,-1)+" "));
const feed=await read("/feeds/products.xml");
assert.match(feed,/<g:id>1<\/g:id>/);
assert.match(feed,/<g:price>55.00 BAM<\/g:price>/);
assert.doesNotMatch(feed,/<g:id>(B27|partial|variants|sold|hidden)<\/g:id>/);
assert.equal(await (await req("/feeds/products.xml",envWith(),"HEAD")).text(),"");
assert.equal((await req("/feeds/products.xml",envWith(),"POST")).status,405);
const onRequest=await read("/proizvod/B27",envWith(products.map(p=>p.id==="B27"?{...p,image:"/uploads/example.jpg"}:p)));
assert.equal(productSchema(onRequest),undefined);
assert.ok(schema(onRequest)["@graph"].some(x=>x["@type"]==="ImageObject"&&x.contentUrl===shop+"/uploads/example.jpg"));
console.log("Catalog SEO integration tests passed.");
