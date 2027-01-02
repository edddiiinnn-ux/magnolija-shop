import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import worker from "../worker.js";

const shop="https://cvjecaramagnolija.com";
const realFetch=globalThis.fetch;
globalThis.fetch=async url=>{
 if(new URL(url).pathname.endsWith("/data/settings.json"))return new Response("{}",{headers:{"content-type":"application/json"}});
 throw new Error("Unexpected network in isolated SEO test");
};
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
 return {DB:{prepare(sql){return {bind(...keys){return {first:async()=>{const [key]=keys;assert.ok(["products","settings","seasonal","reviews"].includes(key));return {value:JSON.stringify(key==="products"?list:key==="reviews"?[]:{})};},all:async()=>({results:[{key:"content",value:JSON.stringify(content)},...(override?[{key:"seo",value:JSON.stringify(override)}]:[])]})}}}}}};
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
assert.match(page,/data-magnolija-trust/);
assert.match(page,/Registrovana cvjećara u Tuzli/);
assert.match(page,/data-trust-fresh/);
assert.match(page,/companywall\.ba/);
assert.match(page,/data-flower-care/);
assert.match(page,/ručno izrađujemo bukete/);
assert.match(page,/Vaše zadovoljstvo nam je važno/);
assert.match(page,/Transparentne cijene/);
assert.match(page,/Direktno iz naše cvjećare/);
assert.doesNotMatch(page,/data-authentic-photo>/);
const confirmed={...products[0],authenticPhotoUrl:products[0].image};
assert.match(await read("/proizvod/1",envWith([confirmed])),/data-authentic-photo>/);
assert.match(await read("/ponuda/",envWith([confirmed])),/data-authentic-photo>/);
assert.doesNotMatch(await read("/proizvod/1",envWith([{...confirmed,image:"/uploads/replacement.jpg"}])),/data-authentic-photo>/);
assert.doesNotMatch(await read("/proizvod/1",envWith([{...confirmed,description:"Fotografija je primjer"}])),/data-authentic-photo>/);
const tulips=await read("/proizvod/1",envWith([{...products[0],name:"Buket tulipana",description:"Tulipani",longDescription:"Svježi tulipani"}]));
assert.match(tulips,/Tulipanima odgovara hladnija/);
const boxed=await read("/proizvod/1",envWith([{...products[0],category:"Cvjetni box",name:"Ruže u kutiji"}]));
assert.match(boxed,/cvjetnoj spužvi/);
const adminSrc=readFileSync(new URL("../admin/admin.js",import.meta.url),"utf8");
const slip=adminSrc.slice(adminSrc.indexOf("function recipientDeliveryMarkup("),adminSrc.indexOf("function printRecipientDelivery("));
const recipientMarkup=runInNewContext(slip+";recipientDeliveryMarkup(order)",{esc:v=>String(v).replaceAll("<","&lt;").replaceAll(">","&gt;"),order:{id:"private-order-id",customer:{name:"SECRET_SENDER",phone:"SECRET_PHONE",email:"SECRET_EMAIL",address:"SECRET_ADDRESS",gift:{anonymous:true,recipientName:"PRIMALAC <test>",recipientPhone:"PRIVATE_RECIPIENT_PHONE",message:"SECRET_MESSAGE"},delivery:{date:"2027-01-02",label:"10:00–11:00"}},dedication:"SECRET_INTERNAL",total:123}});
assert.match(recipientMarkup,/PRIMALAC &lt;test&gt;/);
assert.doesNotMatch(recipientMarkup,/SECRET_|PRIVATE_|private-order-id|123/);
assert.match(adminSrc,/authenticPhotoUrl=fd.get\("authenticPhoto"\)/);
assert.match(adminSrc,/data-recipient-print/);

const nonFreshProducts=envWith([{...products[0],id:"gift",category:"Pokloni i gift box"},{...products[0],id:"artificial",name:"Umjetni buket"}]);
for(const id of ["gift","artificial"]){const detail=await read("/proizvod/"+id,nonFreshProducts);assert.match(detail,/data-magnolija-trust/);assert.doesNotMatch(detail,/data-trust-fresh|data-flower-care>/);}
const modalSource=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const workerSource=readFileSync(new URL("../worker.js",import.meta.url),"utf8");
const floralRule=source=>source.slice(source.indexOf("function isFloralTrustProduct("),source.indexOf("\n}",source.indexOf("function isFloralTrustProduct("))+2);
assert.equal(floralRule(modalSource),floralRule(workerSource));
assert.match(modalSource,/detailTrust\.querySelector\("\[data-trust-fresh\]"\)\?\.remove/);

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
assert.equal(productSchema(page).image[0],shop+"/slike-proizvoda/0123456789/ruze-ljiljani");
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
assert.match(xml,/<image:image><image:loc>https:\/\/cvjecaramagnolija\.com\/slike-proizvoda\/0123456789\/ruze-ljiljani<\/image:loc><\/image:image>/);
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
globalThis.fetch=async url=>new URL(url).pathname.endsWith("/data/settings.json")?originalFetch(url):new Response(readFileSync(new URL(new URL(url).pathname.includes("/de/")?".."+new URL(url).pathname.slice(new URL(url).pathname.indexOf("/de/")):"../index.html",import.meta.url),"utf8"),{headers:{"content-type":"text/html"}});
try {
 const home=await read("/");
 assert.match(home,/<title id="seoTitle">Cvjećara Tuzla \$1 &amp; Magnolija<\/title>/);
 assert.match(home,/<meta name="description" id="seoDescription" content="Opis &#39;test&#39; &amp; ponuda">/);
 assert.match(home,/<meta property="og:title" id="ogTitle" content="Cvjećara Tuzla \$1 &amp; Magnolija">/);
 assert.match(home,/href="\/ponuda\/">/);
 assert.equal((home.match(/data-magnolija-trust/g)||[]).length,1);
 assert.match(home,/Registrovana cvjećara u Tuzli/);
 assert.match(home,/data-trust-fresh/);
 assert.match(home,/trust-20270102/);
 assert.match(home,/id="anonymousTrustNote"/);
 assert.match(home,/class="shop-price-trust"/);
 assert.match(home,/Vaše zadovoljstvo nam je važno/);
 assert.match(home,/data-trust-lang="de"/);
 const german=await read("/de/blumen-liefern-tuzla.html");
 assert.match(german,/Direkt aus unserem Blumengeschäft/);
 assert.match(german,/Ihre Zufriedenheit ist uns wichtig/);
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
// Facebook and Google receive crawlable HTML without JavaScript and never share a query-string variant.
const mediaEnv=envWith();
const mediaOriginal=new Uint8Array([82,73,70,70,1,2,3]);
const socialJpeg=new Uint8Array([255,216,255,217]);
const mediaMap=new Map([["0123456789",{body:mediaOriginal,size:mediaOriginal.length,httpMetadata:{contentType:"image/webp"}}],["og-0123456789",{body:socialJpeg,size:socialJpeg.length,httpMetadata:{contentType:"image/jpeg"},customMetadata:{width:"960",height:"1200"}}],["video-test-id",{body:new Uint8Array([1]),size:1,httpMetadata:{contentType:"video/mp4"}}]]);
mediaEnv.MEDIA={get:async id=>mediaMap.get(id),head:async id=>mediaMap.get(id)};
const seoPath="/slike-proizvoda/0123456789/ruze-ljiljani";
const socialPath="/slike-proizvoda/0123456789/og/ruze-ljiljani.jpg";
const facebookResponse=await worker.fetch(new Request(shop+"/proizvod/1?utm_source=facebook",{headers:{"User-Agent":"facebookexternalhit/1.1"}}),mediaEnv,{});
assert.equal(facebookResponse.status,200);
const facebookPage=await facebookResponse.text();
assert.match(facebookPage,/<meta property="og:site_name" content="Cvjećara Magnolija">/);
assert.match(facebookPage,/<meta property="og:locale" content="bs_BA">/);
assert.ok(facebookPage.includes('property="og:url" content="'+shop+'/proizvod/1"'));
assert.ok(facebookPage.includes('property="og:image" content="'+shop+socialPath+'"'));
assert.ok(facebookPage.includes('property="og:image:secure_url" content="'+shop+socialPath+'"'));
assert.match(facebookPage,/property="og:image:type" content="image\/jpeg"/);
assert.match(facebookPage,/property="og:image:width" content="960"/);
assert.match(facebookPage,/property="og:image:height" content="1200"/);
assert.equal(productSchema(facebookPage).image[0],shop+seoPath);
assert.ok(facebookPage.includes('src="'+shop+seoPath+'"'));
const originalImage=await req(seoPath,mediaEnv);
assert.equal(originalImage.headers.get("content-type"),"image/webp");
assert.deepEqual(new Uint8Array(await originalImage.arrayBuffer()),mediaOriginal);
const legacyImage=await req("/api/media?id=0123456789",mediaEnv);
assert.deepEqual(new Uint8Array(await legacyImage.arrayBuffer()),mediaOriginal);
const shareImage=await req(socialPath,mediaEnv);
assert.equal(shareImage.headers.get("content-type"),"image/jpeg");
assert.deepEqual(new Uint8Array(await shareImage.arrayBuffer()),socialJpeg);
assert.equal((await req(socialPath,mediaEnv,"HEAD")).headers.get("content-length"),String(socialJpeg.length));
assert.equal(await (await req(socialPath,mediaEnv,"HEAD")).text(),"");
assert.equal((await req("/slike-proizvoda/video-test-id/video",mediaEnv)).status,404);
assert.equal((await req("/slike-proizvoda/0123456789/og/../invalid.jpg",mediaEnv)).status,404);
assert.equal((await req(socialPath,mediaEnv,"POST")).status,405);
// A backfilled JPEG without R2 dimensions is measured from the actual header.
const measuredJpeg=new Uint8Array([255,216,255,192,0,11,8,2,88,3,32,1,1,17,0,255,217]);
mediaMap.set("og-0123456789",{body:measuredJpeg,size:measuredJpeg.length,httpMetadata:{contentType:"image/jpeg"}});
const measured=await read("/proizvod/1",mediaEnv);
assert.match(measured,/property="og:image:width" content="800"/);
assert.match(measured,/property="og:image:height" content="600"/);
mediaMap.delete("og-0123456789");
const fallback=await read("/proizvod/1",mediaEnv);
assert.ok(fallback.includes('property="og:image" content="'+shop+seoPath+'"'));
assert.doesNotMatch(fallback,/property="og:image:width"/);
assert.equal((await req(socialPath,mediaEnv)).status,404);
assert.match(adminSrc,/ensureProductSocialImage\(item.image\)/);
assert.match(adminSrc,/resource=social-image/);
console.log("Catalog SEO integration tests passed.");

// Topic links are rendered server-side for everyone, from current catalogue data only.
const topicalProducts=[
 {id:"rose",sortOrder:1,name:"Buket crvenih ruža & <test>",description:"Opis buketa",category:"Buketi",price:51,available:true,image:"/uploads/rose.webp",imageAlt:"Crvene ruže"},
 {id:"pink",sortOrder:2,name:"Ružičasta nježnost",description:"Gerberi",category:"Buketi",price:35,image:"/uploads/pink.webp"},
 {id:"birthday",sortOrder:3,name:"Rođendanska radost",description:"Opis",category:"Buketi",price:0,image:"/api/media?id=0123456789",availabilityStatus:"made-to-order"},
 {id:"arrangement",sortOrder:4,name:"Aranžman",description:"Opis",category:"Aranžmani",price:70,image:"/uploads/arrangement.webp"},
 {id:"gift",sortOrder:5,name:"Poklon box",description:"Opis",category:"Gift box & pokloni",price:45,image:"/uploads/gift.webp"},
 {id:"single",sortOrder:6,name:"Ruža",description:"Opis",category:"Ruže",price:15,image:"/uploads/single.webp"},
 {id:"hidden-rose",name:"Skrivena ruža",description:"Opis",category:"Ruže",available:false,price:1,image:"/uploads/hidden.webp"},
 {id:"sold-rose",name:"Nedostupna ruža",description:"Opis",category:"Ruže",availabilityStatus:"unavailable",price:10,image:"/uploads/sold.webp"},
 {id:"unsafe-image",name:"Ruže",description:"Opis",category:"Ruže",price:10,image:"https://example.com/rose.webp"},
 {id:"no-description",name:"Ruže bez opisa",category:"Ruže",price:10,image:"/uploads/empty.webp"},
 {id:"bad-image",name:"Ruže",description:"Opis",category:"Ruže",price:10,image:"javascript:alert(1)"},
 {id:"bad-id/1",name:"Ruže",description:"Opis",category:"Ruže",price:10,image:"/uploads/rose.webp"},
 ...Array.from({length:6},(_,i)=>({id:"other-"+i,name:"Buket "+i,description:"Opis",category:"Buketi",price:30,image:"/uploads/example.webp",sortOrder:20+i}))
];
const topicEnv=(list=topicalProducts,fail=false)=>({DB:{prepare(){return {bind(...keys){return {first:async()=>{
 if(keys[0]==="products"){if(fail)throw new Error("Test catalogue unavailable");return {value:JSON.stringify(list)};}
 return {value:"{}"};
 },all:async()=>({results:[]})};}};}}});
const topicFetch=globalThis.fetch;
globalThis.fetch=async (input)=>{
 const path=new URL(input).pathname;
 if(path.endsWith("/data/settings.json"))return new Response("{}",{headers:{"content-type":"application/json"}});
 const filename=path.split("/").pop();
 return new Response(readFileSync(new URL("../"+filename,import.meta.url),"utf8"),{headers:{"content-type":"text/html"}});
};
const section=html=>html.match(/<section class="magnolija-topic"[\s\S]*?<\/section>/)?.[0]||"";
const topicPage=async(path,list=topicalProducts)=>read(path,topicEnv(list));
try{
 const routes=[
  ["/cvjecara-tuzla.html",["rose","arrangement","single"],["gift"]],
  ["/buketi-tuzla.html",["rose","pink","birthday"],["single","arrangement","gift"]],
  ["/ruze-tuzla.html",["rose","single"],["pink","birthday","arrangement","gift"]],
  ["/cvjetni-aranzmani-tuzla.html",["arrangement"],["rose","gift"]],
  ["/poklon-boxovi-tuzla.html",["gift"],["rose","arrangement"]],
  ["/cvijece-za-rodjendan-tuzla.html",["birthday"],["rose","pink"]]
 ];
 for(const [path,expected,excluded] of routes){
  const html=await topicPage(path),block=section(html);
  assert.ok(block,path+" must show matching catalogue products");
  assert.ok((block.match(/href="\/proizvod\//g)||[]).length<=4);
  for(const id of expected)assert.ok(block.includes('href="/proizvod/'+id+'"'),path+" missing "+id);
  for(const id of [...excluded,"hidden-rose","sold-rose","unsafe-image","no-description","bad-image","bad-id"])assert.ok(!block.includes('href="/proizvod/'+id),path+" unexpectedly displays "+id);
  assert.match(block,/loading="lazy" decoding="async" width="84" height="84"/);
  assert.match(block,/href="\/ponuda\/"/);
  assert.doesNotMatch(block,/<test>|javascript:|example\.com\/rose/);
  assert.equal((html.match(/id="magnolija-topic-title"/g)||[]).length,1);
 }
 const roses=section(await topicPage("/ruze-tuzla.html"));
 assert.match(roses,/Buket crvenih ruža &amp; &lt;test&gt;/);
 assert.match(roses,/51 KM/);
 assert.match(section(await topicPage("/cvijece-za-rodjendan-tuzla.html")),/Cijena na upit/);
 const updated=topicalProducts.map(p=>p.id==="rose"?{...p,price:65}:p);
 assert.match(section(await topicPage("/ruze-tuzla.html",updated)),/65 KM/);
 assert.doesNotMatch(section(await topicPage("/ruze-tuzla.html",updated)),/51 KM/);
 assert.equal(section(await topicPage("/ruze-tuzla.html",[])),"");
 assert.equal(section(await read("/ruze-tuzla.html",topicEnv(topicalProducts,true))),"");
 assert.equal(section(await topicPage("/ruze-tuzla.html?visualPreview=1")),"");
 assert.equal(section(await topicPage("/about.html")),"");
 assert.equal(section(await topicPage("/")),"");
 assert.match(await read("/proizvod/rose",topicEnv()),/href="\/ruze-tuzla.html">Ruže u Tuzli/);
 assert.match(await read("/proizvod/birthday",topicEnv()),/href="\/cvijece-za-rodjendan-tuzla.html">Cvijeće za rođendan/);
}finally{globalThis.fetch=topicFetch;}
console.log("Contextual live catalogue link tests passed.");

globalThis.fetch=realFetch;
