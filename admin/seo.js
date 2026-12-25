const SEO_PAGES=[
{path:"/",label:"Početna stranica"},
{path:"/cvjecara-tuzla.html",label:"Cvjećara Tuzla"},
{path:"/buketi-tuzla.html",label:"Buketi Tuzla"},
{path:"/ruze-tuzla.html",label:"Ruže Tuzla"},
{path:"/about.html",label:"O nama"},
{path:"/delivery.html",label:"Dostava"},
{path:"/gallery.html",label:"Galerija"},
{path:"/services.html",label:"Usluge i dekoracije"},
{path:"/terms.html",label:"Uslovi kupovine"},
{path:"/cvijece-za-rodjendan-tuzla.html",label:"Cvijeće za rođendan"},
{path:"/cvijece-za-godisnjicu-tuzla.html",label:"Cvijeće za godišnjicu"},
{path:"/cvijece-za-dan-zaljubljenih-tuzla.html",label:"Dan zaljubljenih"},
{path:"/cvijece-za-8-mart-tuzla.html",label:"Cvijeće za 8. mart"},
{path:"/posebne-prilike-tuzla.html",label:"Posebne prilike"},
{path:"/kako-odabrati-buket.html",label:"Kako odabrati buket"}
];
const SEO_DEFAULTS={
"/":{title:"Cvjećara Magnolija Tuzla | Buketi i dostava cvijeća",description:"Cvjećara Magnolija u Tuzli – naručite ruže, bukete i cvjetne aranžmane online. Lokalna dostava dostupna je samo u Tuzli i Kalesiji, po cijeni od 7 KM."},
"/cvjecara-tuzla.html":{title:"Cvjećara Tuzla – Buketi i dostava cvijeća | Magnolija",description:"Tražite cvjećaru u Tuzli? Cvjećara Magnolija priprema bukete ruža, cvjetne aranžmane i poklon-boxeve. Naručite online i dogovorite dostavu u Tuzli."},
"/buketi-tuzla.html":{title:"Buketi Tuzla – Cvjećara Magnolija | Naručite online",description:"Tražite buket u Tuzli? Cvjećara Magnolija priprema bukete za rođendane, godišnjice i posebne prilike. Pregledajte ponudu i dogovorite dostavu."},
"/ruze-tuzla.html":{title:"Ruže Tuzla – Buketi od ruža | Cvjećara Magnolija",description:"Naručite ruže u Tuzli iz Cvjećare Magnolija. Pronađite buket ruža za rođendan, godišnjicu ili znak pažnje i dogovorite dostavu."},
"/about.html":{title:"Cvjećara Magnolija Tuzla | O nama",description:"Cvjećara Magnolija iz Tuzle – upoznajte našu cvjećaru, način izrade buketa i cvjetnih aranžmana za rođendane, godišnjice i posebne trenutke."},
"/delivery.html":{title:"Dostava cvijeća Tuzla i Kalesija | Magnolija",description:"Naručite bukete i cvjetne aranžmane iz Cvjećare Magnolija. Dostava je dostupna samo u Tuzli i Kalesiji i iznosi 7 KM."},
"/gallery.html":{title:"Galerija buketa i cvijeća | Magnolija Tuzla",description:"Pogledajte fotografije buketa, cvjetnih aranžmana i poklon ideja Cvjećare Magnolija iz Tuzle. Inspiracija za posebne trenutke."},
"/services.html":{title:"Cvjetne dekoracije događaja | Magnolija Tuzla",description:"Cvjećara Magnolija Tuzla izrađuje cvjetne dekoracije za vjenčanja, rođendane, porodične proslave i poslovne događaje."},
"/terms.html":{title:"Uslovi kupovine i dostave | Magnolija",description:"Informacije o naručivanju, plaćanju pouzećem i lokalnoj dostavi Cvjećare Magnolija: dostava je dostupna samo u Tuzli i Kalesiji i iznosi 7 KM."},
"/cvijece-za-rodjendan-tuzla.html":{title:"Cvijeće za rođendan Tuzla | Rođendanski buketi – Magnolija",description:"Odaberite rođendanski buket ili cvjetni poklon iz ponude Cvjećare Magnolija u Tuzli i dogovorite dostavu."},
"/cvijece-za-godisnjicu-tuzla.html":{title:"Cvijeće za godišnjicu Tuzla | Buketi – Magnolija",description:"Pronađite cvijeće i buket za godišnjicu u Cvjećari Magnolija Tuzla. Pregledajte ponudu i dogovorite dostavu."},
"/cvijece-za-dan-zaljubljenih-tuzla.html":{title:"Valentinovo Tuzla – Cvijeće i buketi | Magnolija",description:"Izaberite cvijeće i buket za Dan zaljubljenih u Cvjećari Magnolija Tuzla. Naručite online i dogovorite dostavu."},
"/cvijece-za-8-mart-tuzla.html":{title:"Buketi za 8. mart Tuzla | Cvjećara Magnolija",description:"Pronađite cvijeće, ruže i poklon za 8. mart u Cvjećari Magnolija Tuzla. Pregledajte ponudu i dogovorite dostavu."},
"/posebne-prilike-tuzla.html":{title:"Cvijeće za posebne prilike Tuzla | Magnolija",description:"Buket za rođendan, godišnjicu, zahvalnicu ili posebnu priliku. Pogledajte ponudu Cvjećare Magnolija Tuzla."},
"/kako-odabrati-buket.html":{title:"Kako odabrati buket cvijeća | Savjeti – Magnolija",description:"Saznajte kako odabrati buket prema prilici, bojama i poruci koju želite prenijeti uz cvijeće."}
};
const $seo=id=>document.getElementById(id);
async function seoApi(method="GET",body){const response=await fetch("/api/admin?resource=seo",{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+((localStorage.getItem("magnolija-admin-token")||sessionStorage.getItem("magnolija-admin-token"))||"")},credentials:"include",body:body?JSON.stringify(body):undefined});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"SEO postavke nisu dostupne.");return data;}
function seoEscape(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderSeoEditor(data){const root=$seo("seoEditor");if(!root)return;root.innerHTML=SEO_PAGES.map(page=>{const value={...SEO_DEFAULTS[page.path],...(data[page.path]||{})};return '<article class="seo-page-card" data-seo-path="'+page.path+'"><span class="seo-page-label">'+page.label+'</span><h3>'+page.label+'</h3><p class="seo-url">https://cvjecaramagnolija.com'+(page.path==="/"?"":page.path)+'</p><label>SEO naslov</label><input data-seo-title maxlength="120" value="'+seoEscape(value.title)+'" placeholder="Naslov stranice"><div class="seo-count"><span>Preporuka: približno 50–60 znakova</span><span data-title-count></span></div><label>SEO opis</label><textarea data-seo-description maxlength="320" placeholder="Kratak opis stranice">'+seoEscape(value.description)+'</textarea><div class="seo-count"><span>Preporuka: približno 140–160 znakova</span><span data-description-count></span></div><div class="seo-preview"><strong data-preview-title>'+seoEscape(value.title)+'</strong><span data-preview-description>'+seoEscape(value.description)+'</span></div></article>';}).join("");root.querySelectorAll(".seo-page-card").forEach(card=>{const title=card.querySelector("[data-seo-title]"),description=card.querySelector("[data-seo-description]");const update=()=>{card.querySelector("[data-title-count]").textContent=title.value.length+" znakova";card.querySelector("[data-description-count]").textContent=description.value.length+" znakova";card.querySelector("[data-preview-title]").textContent=title.value||"Naslov stranice";card.querySelector("[data-preview-description]").textContent=description.value||"Opis stranice";};title.addEventListener("input",update);description.addEventListener("input",update);update();});}
async function loadSeo(){try{const data=await seoApi();renderSeoEditor(data||{});$seo("seoStatus").textContent="SEO postavke su učitane. Možete urediti dostupne stranice."; }catch(error){$seo("seoStatus").textContent=error.message;}}
$seo("seoSave")?.addEventListener("click",async()=>{const data={};document.querySelectorAll("#seoEditor [data-seo-path]").forEach(card=>{data[card.dataset.seoPath]={title:card.querySelector("[data-seo-title]").value.trim(),description:card.querySelector("[data-seo-description]").value.trim()};});if(Object.values(data).some(x=>!x.title||!x.description)){ $seo("seoStatus").textContent="Svaka stranica mora imati naslov i opis.";return;}try{await seoApi("PUT",data);$seo("seoStatus").textContent="SEO postavke su sačuvane i odmah se primjenjuju na javnim stranicama."; }catch(error){$seo("seoStatus").textContent=error.message;}});
document.querySelector('[data-tab="seo"]')?.addEventListener("click",loadSeo);
window.MagnoliaLoadSeo=()=>{loadSeo();loadServerSeoHistory();loadSeoDailyDashboard();};

/* Read-only catalogue SEO audit; no automatic catalogue mutations. */
function auditCatalogueSeo(products){
 const normalize=v=>String(v??"").normalize("NFKC").trim().toLocaleLowerCase("bs").replace(/\s+/g," ");
 const counts=key=>{const m=new Map();for(const p of products){const v=normalize(key==="description"?(p.longDescription||p.description):p[key]);if(v)m.set(v,(m.get(v)||0)+1);}return m;};
 const names=counts("name"),descriptions=counts("description"),ids=counts("id");
 return products.map(p=>{
  const issues=[],name=String(p.name??"").trim(),desc=String(p.longDescription||p.description||"").trim();
  if(!name)issues.push("Nedostaje naziv");
  else if(names.get(normalize(name))>1)issues.push("Dupliran naziv");
  if(!desc)issues.push("Nedostaje opis");
  else {if(desc.length<60)issues.push("Kratak opis – provjeriti korisnost");if(descriptions.get(normalize(desc))>1)issues.push("Dupliran opis");}
  if(!String(p.image??"").trim())issues.push("Nedostaje fotografija");
  if(!String(p.imageAlt??"").trim())issues.push("Nedostaje ALT opis");
  if(!String(p.id??"").trim())issues.push("Nedostaje ID proizvoda");
  if(p.id&&ids.get(normalize(p.id))>1)issues.push("Dupliran ID proizvoda");
  return {id:String(p.id??""),name:name||"Bez naziva",issues,score:Math.max(0,100-issues.length*15)};
 });
}
async function runCatalogueSeoAudit(){
 const output=$seo("catalogueSeoResults"),button=$seo("catalogueSeoRun");if(!output||!button)return;
 button.disabled=true;output.textContent="Provjeravam katalog…";
 try{
  const response=await fetch("/api/storefront?resource=products",{cache:"no-store"});
  if(!response.ok)throw new Error("Katalog nije dostupan.");
  const data=await response.json();if(!Array.isArray(data))throw new Error("Neočekivan format kataloga.");
  const rows=auditCatalogueSeo(data.filter(p=>p&&typeof p==="object"));
  const flagged=rows.filter(p=>p.issues.length);
  renderSeoRecommendations(rows);
  const average=rows.length?Math.round(rows.reduce((sum,p)=>sum+p.score,0)/rows.length):null;
  output.innerHTML="<p>Interna ocjena sadržaja: "+(average===null?"Nema proizvoda":average+"/100")+"</p><p><strong>"+rows.length+"</strong> proizvoda pregledano · <strong>"+flagged.length+"</strong> za ručnu provjeru.</p><p>Ovo je provjera sadržaja, ne Google rangiranja ili indeksiranja.</p>"+rows.map(p=>'<article class="seo-page-card"><h3>'+seoEscape(p.name)+'</h3><p>'+seoEscape(p.score+"/100 · "+(p.issues.join(" · ")||"Bez upozorenja"))+'</p>'+(p.id?'<a href="/proizvod/'+encodeURIComponent(p.id)+'" target="_blank" rel="noopener">Provjeri javnu stranicu ↗</a>':"")+'</article>').join("");
 }catch(error){output.textContent=error.message;}finally{button.disabled=false;}
}
$seo("catalogueSeoRun")?.addEventListener("click",runCatalogueSeoAudit);

async function auditCatalogueSitemap(){
 const output=$seo("catalogueSitemapCompareResults"),button=$seo("catalogueSitemapCompare");if(!output||!button)return;
 button.disabled=true;output.textContent="Provjeravam sitemap…";
 try{
  const [sitemap,catalogue]=await Promise.all([fetch("/sitemap.xml",{cache:"no-store"}),fetch("/api/storefront?resource=products",{cache:"no-store"})]);
  if(!sitemap.ok||!catalogue.ok)throw new Error("Sitemap ili katalog nije dostupan.");
  const xml=new DOMParser().parseFromString(await sitemap.text(),"application/xml");
  if(xml.querySelector("parsererror")||xml.documentElement.localName!=="urlset")throw new Error("Neispravan XML sitemap.");
  const urls=Array.from(xml.getElementsByTagNameNS("http://www.sitemaps.org/schemas/sitemap/0.9","loc"),n=>n.textContent.trim());
  const imageCount=xml.getElementsByTagNameNS("http://www.google.com/schemas/sitemap-image/1.1","loc").length;
  const unique=new Set(urls),base="https://cvjecaramagnolija.com";
  const products=await catalogue.json();if(!Array.isArray(products))throw new Error("Neočekivan format kataloga.");
  const missing=products.filter(p=>p&&p.available!==false&&/^[A-Za-z0-9_-]{1,100}$/.test(String(p.id??""))&&String(p.name??"").trim()&&String(p.longDescription||p.description||"").trim()&&!unique.has(base+"/proizvod/"+encodeURIComponent(String(p.id))));
  output.innerHTML="<p>URL-ova: "+urls.length+" · Fotografije u sitemapu: "+imageCount+" · Duplikati: "+(urls.length-unique.size)+" · Katalog: "+(unique.has(base+"/ponuda/")?"prisutan":"nedostaje")+"</p><p>Proizvodi izvan sitemapa: "+missing.length+" (mogu biti namjerno isključeni; provjerite pojedinačno).</p>"+missing.map(p=>"<p>"+seoEscape(p.name||p.id)+"</p>").join("")+"<p>Ova provjera ne potvrđuje Google indeksiranje ni HTTP status pojedinačnih stranica.</p>";
 }catch(error){output.textContent=error.message;}finally{button.disabled=false;}
}
$seo("catalogueSitemapRun")?.addEventListener("click",auditPublicSeoUrls);

async function auditPublicSeoUrls(){
 const output=$seo("catalogueSitemapResults"),button=$seo("catalogueSitemapRun");if(!output||!button)return;
 button.disabled=true;output.textContent="Provjeravam javne URL-ove…";
 try{
  const response=await fetch("/sitemap.xml",{cache:"no-store"});if(!response.ok)throw Error("Sitemap nije dostupan.");
  const xml=new DOMParser().parseFromString(await response.text(),"application/xml");
  if(xml.querySelector("parsererror"))throw Error("Neispravan sitemap.");
  const urls=[...new Set(Array.from(xml.getElementsByTagNameNS("http://www.sitemaps.org/schemas/sitemap/0.9","loc"),n=>n.textContent.trim()))].filter(v=>{try{return new URL(v).origin===location.origin;}catch{return false;}});
  const results=[];let cursor=0;
  async function scan(){while(cursor<urls.length){const url=urls[cursor++],issues=[];try{
   const res=await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(15000)});
   if(!res.ok)issues.push("HTTP "+res.status);
   else {const doc=new DOMParser().parseFromString(await res.text(),"text/html");
    const canonical=doc.querySelector('link[rel="canonical"]')?.getAttribute("href");
    if(!canonical)issues.push("Nedostaje canonical");else if(new URL(canonical,url).href!==url)issues.push("Canonical se razlikuje");
    if(/noindex/i.test((doc.querySelector('meta[name="robots"]')?.content||"")+" "+(res.headers.get("X-Robots-Tag")||"")))issues.push("Noindex");
    if(res.redirected)issues.push("Preusmjerenje");
    if(!doc.title.trim())issues.push("Nedostaje naslov");
    /* SEO MAX: additional technical checks */
    if(!doc.querySelector('meta[name="description"]')?.content?.trim())issues.push("Nedostaje meta opis");
    if(!doc.querySelector("h1")?.textContent?.trim())issues.push("Nedostaje H1");
    if(!doc.documentElement.lang)issues.push("Nedostaje jezik stranice");
    const missingAlt=[...doc.querySelectorAll("img")].filter(img=>!img.hasAttribute("alt")).length;
    if(missingAlt)issues.push("Fotografije bez ALT atributa: "+missingAlt);
    for(const script of doc.querySelectorAll('script[type="application/ld+json"]')){try{JSON.parse(script.textContent);}catch{issues.push("Neispravan JSON-LD");break;}}
   }
  }catch{issues.push("Dohvat nije uspio");}results.push({url,issues});output.textContent="Provjereno "+results.length+"/"+urls.length;}}
  await Promise.all(Array.from({length:Math.min(3,urls.length)},scan));
  const bad=results.filter(x=>x.issues.length);
  await saveSeoAuditHistory({at:new Date().toISOString(),total:results.length,warnings:bad.length});
  output.innerHTML="<p>Tehnička provjera: "+results.length+" URL-ova · "+bad.length+" upozorenja · "+seoEscape(new Date().toLocaleString("bs-BA"))+"</p>"+bad.map(x=>"<p>"+seoEscape(x.url)+" — "+seoEscape(x.issues.join(", "))+"</p>").join("")+"<p>Provjera javnih stranica; ne potvrđuje Google indeksiranje.</p>";
 }catch(e){output.textContent=e.message;}finally{button.disabled=false;}
}


async function saveSeoAuditHistory(entry){
 try{await seoHistoryApi("POST",{total:entry.total,warnings:entry.warnings});await loadServerSeoHistory();return;}catch{}
 try{
  const key="magnolija-seo-audit-history-v1";
  const old=JSON.parse(localStorage.getItem(key)||"[]");
  const history=[entry,...(Array.isArray(old)?old:[])].slice(0,90);
  localStorage.setItem(key,JSON.stringify(history));
  renderSeoAuditHistory();
 }catch{const root=$seo("seoAuditHistory");if(root)root.textContent="Lokalna historija nije dostupna.";}
}
function renderSeoAuditHistory(){
 const root=$seo("seoAuditHistory");if(!root)return;
 try{
  const data=JSON.parse(localStorage.getItem("magnolija-seo-audit-history-v1")||"[]");
  root.innerHTML="<h3>Historija tehničkih provjera</h3><p>Sačuvano u ovom pregledniku, ne u D1 bazi.</p>"+(Array.isArray(data)&&data.length?data.map(x=>"<p>"+seoEscape(new Date(x.at).toLocaleString("bs-BA"))+" — "+seoEscape(x.total)+" URL-ova, "+seoEscape(x.warnings)+" upozorenja</p>").join(""):"<p>Još nema skeniranja.</p>");
 }catch{root.textContent="Historija nije dostupna.";}
}
renderSeoAuditHistory();

async function seoHistoryApi(method="GET",body){
 const response=await fetch("/api/admin/seo-audit-history",{method,cache:"no-store",credentials:"include",headers:{"Content-Type":"application/json",Authorization:"Bearer "+((localStorage.getItem("magnolija-admin-token")||sessionStorage.getItem("magnolija-admin-token"))||"")},body:body?JSON.stringify(body):undefined});
 if(!response.ok)throw Error("Serverska historija nije dostupna.");
 return response.json();
}
async function loadServerSeoHistory(){
 const root=$seo("seoAuditHistory");if(!root)return;
 try{
  const data=await seoHistoryApi();if(!Array.isArray(data))throw Error("Neispravan format.");
  root.innerHTML="<h3>Historija tehničkih provjera</h3><p>Izvor: D1 baza</p>"+(data.length?data.map(x=>"<p>"+seoEscape(new Date(x.at).toLocaleString("bs-BA"))+" — "+seoEscape(x.total)+" URL-ova, "+seoEscape(x.warnings)+" upozorenja</p>").join(""):"<p>Još nema serverskih skeniranja.</p>");
 }catch{renderSeoAuditHistory();}
}
document.querySelector('[data-tab="seo"]')?.addEventListener("click",loadServerSeoHistory);

async function loadSeoDailyDashboard(){
 const root=$seo("seoDailyDashboard");if(!root)return;
 try{
  const res=await fetch("/api/admin/seo-daily",{cache:"no-store",credentials:"include",headers:{Authorization:"Bearer "+((localStorage.getItem("magnolija-admin-token")||sessionStorage.getItem("magnolija-admin-token"))||"")}});
  if(!res.ok)throw Error("Dnevna statistika nije dostupna.");
  const rows=await res.json();if(!Array.isArray(rows))throw Error("Neispravan format.");
  root.innerHTML="<h3>Dnevni SEO rezultati</h3><p>Izvor: D1 · kontrola sadržaja, ne Google rangiranje.</p>"+(rows.length?rows.map(x=>"<p>"+seoEscape(x.day)+" — "+seoEscape(x.total)+" proizvoda, "+seoEscape(x.warnings)+" upozorenja</p>").join(""):"<p>Čeka se prvo dnevno skeniranje.</p>");
 }catch(e){root.textContent=e.message;}
}
document.querySelector('[data-tab="seo"]')?.addEventListener("click",loadSeoDailyDashboard);
$seo("catalogueSitemapCompare")?.addEventListener("click",auditCatalogueSitemap);

function renderSeoRecommendations(rows){
 const root=$seo("seoRecommendations");if(!root)return;
 const counts=new Map();for(const row of rows)for(const issue of row.issues)counts.set(issue,(counts.get(issue)||0)+1);
 const sorted=[...counts].sort((a,b)=>b[1]-a[1]);
 root.innerHTML="<h3>Prioritetne SEO preporuke</h3><p>Automatske preporuke na osnovu pravila, bez AI servisa. Ne mijenjaju proizvode.</p>"+(sorted.length?sorted.map(([issue,count])=>"<p>"+seoEscape(issue)+" — "+count+" proizvoda. Pregledajte označene proizvode prije izmjena.</p>").join(""):"<p>Nema upozorenja prema trenutnim pravilima.</p>");
}

/* Central SEO notes; preserve local draft until explicitly saved. */
(function initSeoGrowth(){
 const field=$seo("seoGrowthNotes"),button=$seo("seoGrowthSave"),status=$seo("seoGrowthStatus");
 if(!field||!button||!status)return;
 const key="magnolija-seo-growth-notes-v1";
 let loaded=false;
 button.disabled=true;
 async function api(method="GET",body){
  const res=await fetch("/api/admin/seo-growth-notes",{method,cache:"no-store",credentials:"include",headers:{"Content-Type":"application/json",Authorization:"Bearer "+(localStorage.getItem("magnolija-admin-token")||sessionStorage.getItem("magnolija-admin-token")||"")},body:body?JSON.stringify(body):undefined});
  if(!res.ok)throw Error("Centralna evidencija nije dostupna.");
  return res.json();
 }
 async function load(){
  if(loaded)return;
  field.readOnly=true;
  try{const data=await api();field.value=data.updatedAt?data.notes:(localStorage.getItem(key)||"");loaded=true;button.disabled=false;field.readOnly=false;status.textContent=data.updatedAt?"Učitano iz D1: "+data.updatedAt:"Nova evidencija. Lokalni nacrt, ako postoji, spremite ručno.";}
  catch(e){status.textContent=e.message+" Ponovo otvorite SEO sekciju.";}
 }
 document.querySelector('[data-tab="seo"]')?.addEventListener("click",load);
 const previous=window.MagnoliaLoadSeo;
 window.MagnoliaLoadSeo=()=>{previous?.();load();};
 button.addEventListener("click",async()=>{if(!loaded)return;button.disabled=true;try{await api("PUT",{notes:field.value});status.textContent="Evidencija sačuvana u D1 bazi.";}catch(e){status.textContent=e.message;}finally{button.disabled=false;}});
})();
