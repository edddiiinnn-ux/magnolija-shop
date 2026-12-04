

const $ = (id) => document.getElementById(id);
const resources = ["products","settings","content","pages","gallery","categories","layout","commerce","coupons","collections","reviews","marketingLeads","utmCampaigns","seo","pageContent"];
const state = { data:{}, orders:[], tab:"products", search:"", filter:"all" };
let knownOrderIds=null,orderNotificationCount=0,orderPollTimer=null;
const DEFAULT_SETTINGS={googleAnalyticsId:"",googleSiteVerification:"",email:"cvjecaramagnolija2026@gmail.com",notificationEmail:"cvjecaramagnolija2026@gmail.com",registeredBusinessName:"Trgovinska radnja Cvjećara \"Magnolija\"",businessOwner:"Imamović Sedina",businessAddress:"Ismeta Mujezinovića 39, Tuzla",businessJib:"4312136900001",companyProfileUrl:"https://www.companywall.ba/firma/trgovinska-radnja-cvjecara-magnolija-vl-imamovic-sedina-tuzla/MMx6Nj05q",mapsUrl:"https://www.google.com/maps/place/Cvjecara+Magnolija/@44.5325081,18.7043986,17z/",deliveryPriceTuzla:7,deliveryPriceOther:15};

const labels = {
 shopName:"Naziv trgovine",tagline:"Slogan",logo:"Logo trgovine",phone:"Telefon",whatsapp:"WhatsApp broj",email:"Javna kontakt e-mail adresa",notificationEmail:"E-mail za obavijesti o narudžbama",address:"Adresa poslovnice",businessHours:"Radno vrijeme",registeredBusinessName:"Registrovani naziv poslovanja",businessOwner:"Vlasnik / nosilac djelatnosti",businessAddress:"Adresa poslovanja / sjedište",businessJib:"ID / JIB",companyProfileUrl:"Companywall profil poslovanja",mapsUrl:"Google Maps lokacija",shipping:"Stara cijena dostave (ne koristi se)",deliveryPriceTuzla:"Dostava Tuzla i Kalesija (KM)",deliveryPriceOther:"Dostava ostali gradovi (KM)",freeShippingFrom:"Besplatna dostava od (KM)",delivery:"Područje dostave",facebook:"Facebook",instagram:"Instagram",tiktok:"TikTok",googleAnalyticsId:"Google Analytics 4 ID (G-…)",googleSiteVerification:"Google Search Console verifikacijski kod",
 announcement:"Gornja traka",heroEyebrow:"Mali naslov naslovnice",heroTitleFirst:"Glavni naslov – prvi red",heroTitleSecond:"Glavni naslov – drugi red",heroDescription:"Opis naslovnice",heroButton:"Tekst glavnog dugmeta",heroNote:"Napomena ispod dugmeta",heroImage:"Glavna fotografija",heroImageAlt:"Opis glavne fotografije",heroPhotoTag:"Natpis na fotografiji",introEyebrow:"O nama – mali naslov",introTitleFirst:"O nama – prvi red",introTitleSecond:"O nama – drugi red",introText:"O nama – tekst",productsEyebrow:"Ponuda – mali naslov",productsTitle:"Naslov ponude",productsSideText:"Dodatni tekst ponude",deliveryEyebrow:"Dostava – mali naslov",deliveryTitleFirst:"Dostava – prvi red",deliveryTitleSecond:"Dostava – drugi red",deliveryText:"Tekst o dostavi",deliveryButton:"Dugme dostave",footerTagline:"Slogan u podnožju",seoTitle:"SEO naslov",seoDescription:"SEO opis",aboutTitle:"O nama – naslov",aboutLead:"O nama – uvod",aboutStory:"Naša priča",aboutPromiseTitle:"Naše obećanje – naslov",aboutPromise:"Naše obećanje",aboutValuesTitle:"Naše vrijednosti – naslov",aboutValues:"Naše vrijednosti",deliveryTitle:"Dostava – naslov",deliveryLead:"Dostava – uvod",deliveryPriceTitle:"Cijena dostave – naslov",deliveryPriceText:"Cijena dostave – tekst",deliveryAreaTitle:"Područje dostave – naslov",deliveryAreaText:"Područje dostave – tekst",deliveryStepsTitle:"Kako naručiti – naslov",deliveryStepsText:"Kako naručiti – koraci",deliveryNote:"Napomena o dostavi",termsTitle:"Uslovi kupovine – naslov",termsLead:"Uslovi – uvod",termsOrdersTitle:"Narudžbe – naslov",termsOrdersText:"Narudžbe – tekst",termsPaymentTitle:"Plaćanje – naslov",termsPaymentText:"Plaćanje – tekst",termsDeliveryTitle:"Dostava – naslov",termsDeliveryText:"Dostava – tekst",termsChangesTitle:"Izmjene i otkazivanje – naslov",termsChangesText:"Izmjene i otkazivanje – tekst",termsContactTitle:"Kontakt – naslov",termsContactText:"Kontakt – tekst",galleryTitle:"Galerija – naslov",galleryLead:"Galerija – uvod",taglineEn:"Store tagline (English)",announcementEn:"Top announcement (English)",navProductsEn:"Navigation – shop (English)",navAboutEn:"Navigation – our story (English)",navDeliveryEn:"Navigation – delivery (English)",heroEyebrowEn:"Hero eyebrow (English)",heroTitleFirstEn:"Hero title – line 1 (English)",heroTitleSecondEn:"Hero title – line 2 (English)",heroDescriptionEn:"Hero description (English)",heroButtonEn:"Hero button (English)",heroNoteEn:"Hero note (English)",heroPhotoTagEn:"Hero image caption (English)",introEyebrowEn:"Intro eyebrow (English)",introTitleFirstEn:"Intro title – line 1 (English)",introTitleSecondEn:"Intro title – line 2 (English)",introTextEn:"Intro text (English)",productsEyebrowEn:"Products eyebrow (English)",productsTitleEn:"Products title (English)",productsSideTextEn:"Products intro text (English)",deliveryEyebrowEn:"Delivery eyebrow (English)",deliveryTitleFirstEn:"Delivery title – line 1 (English)",deliveryTitleSecondEn:"Delivery title – line 2 (English)",deliveryTextEn:"Delivery text (English)",deliveryButtonEn:"Delivery button (English)",footerTaglineEn:"Footer tagline (English)",seoTitleEn:"SEO title (English)",seoDescriptionEn:"SEO description (English)",aboutTitleEn:"About – title (English)",aboutLeadEn:"About – lead (English)",aboutStoryEn:"About – story (English)",aboutPromiseTitleEn:"About – promise title (English)",aboutPromiseEn:"About – promise (English)",aboutValuesTitleEn:"About – values title (English)",aboutValuesEn:"About – values (English)",deliveryTitleEn:"Delivery – title (English)",deliveryLeadEn:"Delivery – lead (English)",deliveryPriceTitleEn:"Delivery – price heading (English)",deliveryPriceTextEn:"Delivery – price text (English)",deliveryAreaTitleEn:"Delivery – area heading (English)",deliveryAreaTextEn:"Delivery – area text (English)",deliveryStepsTitleEn:"Delivery – steps heading (English)",deliveryStepsTextEn:"Delivery – steps text (English)",deliveryNoteEn:"Delivery – note (English)",termsTitleEn:"Terms – title (English)",termsLeadEn:"Terms – lead (English)",termsOrdersTitleEn:"Terms – orders heading (English)",termsOrdersTextEn:"Terms – orders text (English)",termsPaymentTitleEn:"Terms – payment heading (English)",termsPaymentTextEn:"Terms – payment text (English)",termsDeliveryTitleEn:"Terms – delivery heading (English)",termsDeliveryTextEn:"Terms – delivery text (English)",termsChangesTitleEn:"Terms – changes heading (English)",termsChangesTextEn:"Terms – changes text (English)",termsContactTitleEn:"Terms – contact heading (English)",termsContactTextEn:"Terms – contact text (English)",galleryTitleEn:"Gallery – title (English)",galleryLeadEn:"Gallery – introduction (English)"
};

function showStatus(message, error=false){ $("status").textContent=message; $("status").className="status show"+(error?" error":""); window.scrollTo({top:0,behavior:"smooth"}); }
function authHeaders(){const token=sessionStorage.getItem("magnolija-admin-token");return token?{Authorization:"Bearer "+token}:{};}
async function api(resource, method="GET", body=null){
 const response=await fetch("/api/admin?resource="+encodeURIComponent(resource),{method,headers:{"Content-Type":"application/json",...authHeaders()},body:body===null?undefined:JSON.stringify(body),credentials:"include"});
 const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
 if(!response.ok) throw new Error(data.error||"Greška "+response.status);
 return data;
}

const DEFAULT_CONTENT_EN={
 announcementEn:"Carefully selected flowers · Delivery across Bosnia and Herzegovina",navProductsEn:"Shop",navAboutEn:"Our story",navDeliveryEn:"Delivery",
 heroEyebrowEn:"FLOWERS FOR EVERY STORY",heroTitleFirstEn:"Small gestures.",heroTitleSecondEn:"Big emotions.",heroDescriptionEn:"A bouquet that brings a smile, an arrangement to remember, and details that make every moment special.",
 heroButtonEn:"Explore our collection",heroNoteEn:"Every arrangement is prepared with special care.",heroPhotoTagEn:"With love, Magnolija",
 introEyebrowEn:"WELCOME TO MAGNOLIJA",introTitleFirstEn:"Beauty is in",introTitleSecondEn:"the little details.",introTextEn:"From everyday gestures to life's most important moments — find a floral gift that says exactly what you want.",
 productsEyebrowEn:"SELECTED FOR YOU",productsTitleEn:"Our collection",productsSideTextEn:"Find your inspiration. We'll take care of the rest.",
 deliveryEyebrowEn:"A SMALL GESTURE, A BIG JOY",deliveryTitleFirstEn:"Send flowers",deliveryTitleSecondEn:"wherever love may be.",
 deliveryTextEn:"Delivery throughout Bosnia and Herzegovina. The delivery price is shown before the order is submitted.",deliveryButtonEn:"Contact us",
 footerTaglineEn:"Flowers that speak for you.",seoTitleEn:"Cvjećara Magnolija | Flowers for special moments",seoDescriptionEn:"Carefully prepared bouquets, flower boxes and arrangements. Delivery throughout Bosnia and Herzegovina."
};
const DEFAULT_PAGES_EN={
 aboutTitleEn:"The Magnolija Story",aboutLeadEn:"Flowers are our way of turning care, love and warm wishes into something beautiful you can give.",
 aboutStoryEn:"At Cvjećara Magnolija, we believe every flower carries a story. That is why we prepare every bouquet and arrangement with care, attention to detail and the wish to make your gift bring a genuine smile.",
 aboutPromiseTitleEn:"Our promise",aboutPromiseEn:"We carefully select our flowers, pay attention to every detail and strive to make each arrangement special. Have something particular in mind? Get in touch and we will be happy to create a gift together.",
 aboutValuesTitleEn:"What guides us",aboutValuesEn:"Attention to detail · Friendly service · Flowers for every meaningful moment",
 deliveryTitleEn:"Flower delivery",deliveryLeadEn:"Surprise someone special, even when you are not in the same city.",
 deliveryPriceTitleEn:"Delivery price",deliveryPriceTextEn:"Standard delivery costs 10 KM. Any special conditions or different prices for a particular location are confirmed before the order is finalised.",
 deliveryAreaTitleEn:"Delivery area",deliveryAreaTextEn:"Delivery throughout Bosnia and Herzegovina, subject to confirmation of availability and the preferred delivery time.",
 deliveryStepsTitleEn:"How to order",deliveryStepsTextEn:"1. Choose your bouquet or arrangement. 2. Add it to your bag and enter the recipient's details. 3. Add a personal message if you wish. 4. Send your order via WhatsApp and wait for our confirmation.",
 deliveryNoteEn:"Delivery is arranged after the order is confirmed. For urgent orders and special time requests, please contact us first.",
 termsTitleEn:"Terms of purchase",termsLeadEn:"Important information before placing your order.",
 termsOrdersTitleEn:"Orders and confirmation",termsOrdersTextEn:"An order submitted through the website is prepared as a WhatsApp message. It is considered accepted only after Cvjećara Magnolija confirms product availability, price and delivery time.",
 termsPaymentTitleEn:"Payment",termsPaymentTextEn:"Payment is cash on delivery. Online card payments are not currently available.",
 termsDeliveryTitleEn:"Delivery and prices",termsDeliveryTextEn:"Standard delivery costs 10 KM. The final amount and delivery time are confirmed before fulfilment. Photos are illustrative; due to seasonal flower availability, colours and some details may vary while we aim to maintain the overall look and value of each arrangement.",
 termsChangesTitleEn:"Changes and special requests",termsChangesTextEn:"To change or cancel an order, please contact us by phone or WhatsApp as soon as possible. Changes depend on whether preparation or delivery has already begun.",
 termsContactTitleEn:"Contact",termsContactTextEn:"For questions about orders, delivery or special requests, contact us on 062 149 150 or via WhatsApp.",
 galleryTitleEn:"Gallery",galleryLeadEn:"A little inspiration from our floral world."
};

async function loadAll(){
 for(const resource of resources) state.data[resource]=await api(resource);
 state.data.settings={...DEFAULT_SETTINGS,taglineEn:"",...(state.data.settings||{})};
 if(!state.data.settings.email)state.data.settings.email=DEFAULT_SETTINGS.email;
 if(!state.data.settings.notificationEmail)state.data.settings.notificationEmail=DEFAULT_SETTINGS.notificationEmail;
 if(!state.data.settings.email)state.data.settings.email=DEFAULT_SETTINGS.email;
 if(!state.data.settings.notificationEmail)state.data.settings.notificationEmail=DEFAULT_SETTINGS.notificationEmail;
 state.data.content={...DEFAULT_CONTENT_EN,...(state.data.content||{})};
 state.data.pages={...DEFAULT_PAGES_EN,...(state.data.pages||{})};
 renderProducts(); renderCatalogFeaturedManager(); renderJsonForm("settings"); renderJsonForm("settings","integrationsForm",["notificationEmail","googleAnalyticsId","googleSiteVerification","facebook","instagram","tiktok"]); renderJsonForm("content"); renderJsonForm("pages"); renderGallery();
 await loadOrders();
 renderDashboard();
}
function switchTab(tab){
 state.tab=tab;
 if(tab==="orders")clearOrderNotification();
 document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
 document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id==="panel-"+tab));
 if(tab==="orders") loadOrders().catch(e=>showStatus(e.message,true));
  if(tab==="dashboard") renderDashboard();
 if(tab==="business") renderBusinessCenter();
 if(tab==="preview") loadVisualPreview().catch(e=>{visualMessage("Greška pri učitavanju web-shopa: "+e.message);});
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
$("businessRefresh")?.addEventListener("click",()=>loadOrders().then(renderBusinessCenter).catch(e=>showStatus(e.message,true)));

const adminNavSearch=$("adminNavSearch");
function filterAdminNavigation(){
 const query=(adminNavSearch?.value||"").trim().toLocaleLowerCase("bs");
 document.querySelectorAll(".tab-group").forEach(group=>{
  let visible=0;
  group.querySelectorAll(".tab").forEach(button=>{
   const haystack=(button.textContent+" "+(button.dataset.search||"")).toLocaleLowerCase("bs");
   const match=!query||haystack.includes(query);
   button.hidden=!match;if(match)visible++;
  });
  group.hidden=visible===0;
 });
}
if(adminNavSearch){
 adminNavSearch.addEventListener("input",filterAdminNavigation);
 adminNavSearch.addEventListener("keydown",event=>{
  if(event.key==="Enter"){
   const first=[...document.querySelectorAll(".tab:not([hidden])")][0];
   if(first){switchTab(first.dataset.tab);adminNavSearch.value="";filterAdminNavigation();adminNavSearch.blur();}
  }else if(event.key==="Escape"){adminNavSearch.value="";filterAdminNavigation();adminNavSearch.blur();}
 });
 document.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){
   event.preventDefault();adminNavSearch.focus();adminNavSearch.select();
  }
 });
}

function renderDashboard(){
 const products=state.data.products||[],orders=state.orders||[];
 const todayKey=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo"}).format(new Date()),monthKey=todayKey.slice(0,7);
 const todayOrders=orders.filter(o=>String(o.createdAt||"").slice(0,10)===todayKey);
 const monthOrders=orders.filter(o=>String(o.createdAt||"").slice(0,7)===monthKey&&o.status!=="Otkazano");
 const revenue=monthOrders.reduce((sum,o)=>sum+(Number(o.total)||0),0);
 const pending=orders.filter(o=>["Novo","Potvrđeno","U pripremi"].includes(o.status)).length;
 const low=products.filter(p=>p.available!==false&&p.stockQty!==null&&p.stockQty!==undefined&&Number(p.stockQty)<=Number(p.lowStockThreshold??2));
 const moneyValue=value=>Number(value||0).toLocaleString("bs-BA",{maximumFractionDigits:2})+" KM";
 const kpis=$("dashboardKpis");
 if(kpis)kpis.innerHTML=[["Danas",todayOrders.length,"narudžbi"],["Čeka obradu",pending,"aktivnih narudžbi"],["Promet ovog mjeseca",moneyValue(revenue),"bez otkazanih narudžbi"],["Niska zaliha",low.length,"proizvoda za provjeru"]].map(([label,value,note])=>'<article class="dashboard-kpi"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong><small>'+esc(note)+'</small></article>').join("");
 const recent=$("dashboardRecentOrders");
 if(recent)recent.innerHTML=orders.slice(0,6).length?orders.slice(0,6).map(o=>'<div class="dashboard-order"><div><strong>#'+esc(String(o.id||"").slice(0,8).toUpperCase())+'</strong><span>'+esc(o.customer?.name||"Kupac")+'</span><small>'+esc(o.createdAt?new Date(o.createdAt).toLocaleString("bs-BA"):"")+'</small></div><div><b>'+esc(o.total===null?"Na upit":moneyValue(o.total))+'</b><small class="order-status-pill">'+esc(o.status||"Novo")+'</small></div></div>').join(""):'<p class="dashboard-empty">Još nema evidentiranih narudžbi.</p>';
 const stock=$("dashboardLowStock");
 if(stock)stock.innerHTML=low.length?low.slice(0,7).map(p=>'<div class="dashboard-stock"><span>'+esc(p.name||"Proizvod")+'</span><strong>'+esc(Number(p.stockQty)||0)+' kom.</strong></div>').join(""):'<p class="dashboard-empty">Nema proizvoda ispod zadanog praga zalihe.</p>';
}
function renderBusinessCenter(){
 const orders=state.orders||[],products=state.data.products||[];
 const todayKey=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo"}).format(new Date());
 const pending=orders.filter(o=>["Novo","Potvrđeno"].includes(o.status));
 const preparing=orders.filter(o=>o.status==="U pripremi");
 const dispatched=orders.filter(o=>o.status==="Poslano");
 const todayDeliveries=orders.filter(o=>String(o.customer?.delivery?.date||"").slice(0,10)===todayKey&&o.status!=="Otkazano"&&o.status!=="Završeno");
 const low=products.filter(p=>p.available!==false&&p.stockQty!==null&&p.stockQty!==undefined&&Number(p.stockQty)<=Number(p.lowStockThreshold??2));
 const fmt=v=>Number(v||0).toLocaleString("bs-BA",{maximumFractionDigits:2})+" KM";
 const k=$("businessKpis");
 if(k)k.innerHTML=[["Nove / potvrđene",pending.length,"čekaju odluku"],["U pripremi",preparing.length,"za pripremu"],["Poslane",dispatched.length,"u dostavi"],["Dostave danas",todayDeliveries.length,"prema unesenom datumu"],["Niska zaliha",low.length,"proizvoda za provjeru"]].map(([a,b,c])=>'<article class="business-kpi"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong><small>'+esc(c)+'</small></article>').join("");
 const priority=$("businessPriorities");
 const queue=[...pending,...preparing].slice(0,8);
 if(priority)priority.innerHTML=queue.length?queue.map(o=>'<div class="business-list-row"><div><strong>#'+esc(String(o.id||"").slice(0,8).toUpperCase())+' · '+esc(o.customer?.name||"Kupac")+'</strong><small>'+esc(o.customer?.city||"Grad nije naveden")+' · '+esc(o.createdAt?new Date(o.createdAt).toLocaleString("bs-BA"):"")+'</small></div><span class="business-status">'+esc(o.status||"Novo")+'</span></div>').join(""):'<p class="dashboard-empty">Nema narudžbi koje čekaju obradu.</p>';
 const deliveries=$("businessDeliveries");
 if(deliveries)deliveries.innerHTML=todayDeliveries.length?todayDeliveries.map(o=>'<div class="business-list-row"><div><strong>'+esc(o.customer?.delivery?.label||"Termin po dogovoru")+' · '+esc(o.customer?.name||"Kupac")+'</strong><small>'+esc(o.customer?.city||"")+' · '+esc(o.customer?.address||"Adresa nije navedena")+'</small></div><span class="business-status">'+esc(o.status||"")+'</span></div>').join(""):'<p class="dashboard-empty">Nema evidentiranih dostava za danas.</p>';
 const stock=$("businessStock");
 if(stock)stock.innerHTML=low.length?low.slice(0,8).map(p=>'<div class="business-list-row"><div><strong>'+esc(p.name||"Proizvod")+'</strong><small>Prag: '+esc(p.lowStockThreshold??2)+' kom.</small></div><span class="business-status">'+esc(Number(p.stockQty)||0)+' kom.</span></div>').join(""):'<p class="dashboard-empty">Nema proizvoda ispod zadanog praga zalihe.</p>';
}
function updateStats(){
 $("statProducts").textContent=state.data.products?.length||0;
 $("statOrders").textContent=state.orders.length;
 $("statNew").textContent=state.orders.filter(o=>o.status==="Novo").length;
 if($("statLowStock"))$("statLowStock").textContent=(state.data.products||[]).filter(p=>p.stockQty!==null&&p.stockQty!==undefined&&Number(p.stockQty)<=Number(p.lowStockThreshold??2)).length;
 if($("statCategories"))$("statCategories").textContent=(state.data.categories||[]).filter(c=>c.active!==false).length;
  renderDashboard();
}
function renderProducts(){
 const list=$("productList");
 const all=state.data.products||[];
 const query=state.search.toLocaleLowerCase("bs");
 const products=all.filter(p=>(!query||[p.name,p.category,p.id,p.sku,p.occasion,...(Array.isArray(p.tags)?p.tags:[])].some(v=>String(v||"").toLocaleLowerCase("bs").includes(query)))&&(state.filter==="all"||(state.filter==="active"&&p.available!==false)||(state.filter==="hidden"&&p.available===false)||(state.filter==="featured"&&p.featured)||(state.filter==="lowstock"&&p.stockQty!==null&&p.stockQty!==undefined&&Number(p.stockQty)<=Number(p.lowStockThreshold??2))||(state.filter==="untracked"&&(p.stockQty===null||p.stockQty===undefined))));
 if(!products.length){list.innerHTML='<div class="empty">Još nema proizvoda. Dodajte prvi proizvod.</div>';return;}
 list.innerHTML=products.map(p=>{
  const stock=p.stockQty===null||p.stockQty===undefined?"Zaliha nije praćena":Number(p.stockQty)===0?"Nema na zalihi":Number(p.stockQty)<=Number(p.lowStockThreshold??2)?"Niska zaliha: "+p.stockQty:"Zaliha: "+p.stockQty;
  return `<article class="product-row"><img src="${esc(p.image||"")}" alt=""><div><h3>${esc(p.name)}</h3><p>${esc(p.category||"Bez kategorije")} · ${Number(p.price)>0?money(p.price):"Cijena na upit"} · ${p.available===false?"Skriven":"Aktivan"} ${p.featured?" · Izdvojeno":""}</p><small class="product-meta">${p.sku?"Šifra: "+esc(p.sku)+" · ":""}${esc(stock)}</small></div><div class="row-actions"><button class="small-btn" data-preview="${esc(p.id)}">Pregled</button><button class="small-btn" data-duplicate="${esc(p.id)}">Kopiraj</button><button class="small-btn" data-edit="${esc(p.id)}">Uredi</button><button class="small-btn danger" data-delete="${esc(p.id)}">Obriši</button></div></article>`;
 }).join("");
 list.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>productForm(b.dataset.edit));
 list.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteProduct(b.dataset.delete));
 list.querySelectorAll("[data-duplicate]").forEach(b=>b.onclick=()=>duplicateProduct(b.dataset.duplicate));
 list.querySelectorAll("[data-preview]").forEach(b=>b.onclick=()=>previewProduct(b.dataset.preview));
}

function catalogCategoryMatches(productCategory,selectedName){
 const categoryList=state.data.categories||[];
 const selected=categoryList.find(item=>item.name===selectedName);
 if(!selected)return String(productCategory||"")===selectedName;
 const byId=new Map(categoryList.map(item=>[item.id,item]));
 let current=categoryList.find(item=>item.name===productCategory),guard=0;
 if(!current)return String(productCategory||"")===selectedName;
 while(current&&guard++<30){if(current.id===selected.id)return true;current=byId.get(current.parentId);}
 return false;
}
function catalogFeaturedOrderFor(product,category){
 return Number(product.catalogFeaturedByCategory?.[category])||0;
}
function catalogProductsForCategory(category){
 return (state.data.products||[]).filter(product=>catalogCategoryMatches(product.category,category));
}
function renderCatalogFeaturedManager(){
 const select=$("catalogFeaturedCategory"),list=$("catalogFeaturedList");
 if(!select||!list)return;
 const current=select.value;
 const categoryNames=[...(state.data.categories||[]).filter(item=>item.active!==false).map(item=>item.name),...(state.data.products||[]).map(item=>item.category)].filter(Boolean);
 const unique=[...new Set(categoryNames)].sort((a,b)=>a.localeCompare(b,"bs"));
 select.innerHTML=unique.map(name=>'<option value="'+esc(name)+'">'+esc(name)+'</option>').join("");
 if(unique.includes(current))select.value=current;else if(unique.length)select.value=unique[0];
 const category=select.value;
 if(!category){list.innerHTML='<p class="catalog-featured-empty">Prvo dodajte kategoriju ili proizvod.</p>';return;}
 const products=catalogProductsForCategory(category).sort((a,b)=>{
  const orderA=catalogFeaturedOrderFor(a,category),orderB=catalogFeaturedOrderFor(b,category);
  if(Boolean(orderA)!==Boolean(orderB))return orderA? -1:1;
  if(orderA&&orderB&&orderA!==orderB)return orderA-orderB;
  return (Number(a.sortOrder)||9999)-(Number(b.sortOrder)||9999)||String(a.name||"").localeCompare(String(b.name||""),"bs");
 });
 if(!products.length){list.innerHTML='<p class="catalog-featured-empty">U ovoj kategoriji još nema proizvoda.</p>';return;}
 list.innerHTML=products.map(product=>{
  const order=catalogFeaturedOrderFor(product,category);
  const featured=order>0;
  const total=products.filter(item=>catalogFeaturedOrderFor(item,category)>0).length;
  return '<article class="catalog-featured-row" data-featured-product="'+esc(product.id)+'"><img src="'+esc(product.image||"")+'" alt=""><div class="catalog-featured-info"><strong>'+esc(product.name||"Proizvod")+'</strong><small>'+esc(product.category||"")+' · '+(Number(product.price)>0?money(product.price):"Cijena na upit")+'</small></div><label class="catalog-featured-check"><input type="checkbox" data-featured-toggle="'+esc(product.id)+'" '+(featured?"checked":"")+'> Izdvoji</label><span class="catalog-featured-position">'+(featured?"Pozicija "+order:"Redovni prikaz")+'</span><div class="catalog-featured-actions"><button type="button" class="small-btn" data-featured-up="'+esc(product.id)+'" '+(!featured||order<=1?"disabled":"")+'>↑</button><button type="button" class="small-btn" data-featured-down="'+esc(product.id)+'" '+(!featured||order>=total?"disabled":"")+'>↓</button></div></article>';
 }).join("");
}
async function saveCatalogFeatured(){
 const category=$("catalogFeaturedCategory")?.value;
 if(!category)return;
 try{
  await api("products","PUT",state.data.products||[]);
  renderProducts();renderCatalogFeaturedManager();
  showStatus("Izdvojeni proizvodi i njihov redoslijed za kategoriju „"+category+"” su sačuvani.");
 }catch(error){showStatus(error.message,true);}
}
function money(n){return Number(n||0).toLocaleString("bs-BA")+" KM";}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("newProduct").onclick=()=>productForm(null);
function productForm(id,seed=null){
 const p=seed||(state.data.products||[]).find(x=>x.id===id)||{id:"",sku:"",name:"",category:"Buketi",description:"",price:0,image:"",featured:false,available:true,sortOrder:99,stockQty:null,lowStockThreshold:2};
 const old=$("productEditor");if(old)old.remove();
 const categories=Array.isArray(state.data.categories)?state.data.categories:[];
 const categoryOptions=categories.map(item=>'<option value="'+esc(item.name)+'"></option>').join("");
 const stockValue=p.stockQty===null||p.stockQty===undefined?"":Number(p.stockQty);
 const form=document.createElement("form");form.id="productEditor";form.className="product-form";
 form.innerHTML=`<h3>${id?"Uredi proizvod":"Novi proizvod"}</h3>
 <div class="product-image-preview wide" ${p.image?"":"hidden"}><img id="productImagePreview" src="${esc(p.image||"")}" alt="Trenutna fotografija proizvoda"></div>
 <label>Naziv proizvoda<input name="name" required value="${esc(p.name)}" placeholder="Npr. Buket 25 crvenih ruža"></label>
 <label>Product name (English)<input name="nameEn" value="${esc(p.nameEn||"")}" placeholder="E.g. Red rose bouquet"></label>
 <label>Interni ID<input name="id" required pattern="[a-zA-Z0-9-]+" value="${esc(p.id)}" ${id?"readonly":""}><span class="hint">Jedinstvena oznaka za sistem i korpu.</span></label>
 <label>Šifra artikla / SKU<input name="sku" value="${esc(p.sku||"")}" placeholder="Npr. MAG-001"></label>
 <label>Kategorija<input name="category" list="productCategories" required value="${esc(p.category)}" placeholder="Odaberite ili upišite novu"><datalist id="productCategories">${categoryOptions}</datalist></label>
 <label>Redovna cijena (KM)<input name="price" type="number" min="0" step="0.01" value="${Number(p.price)||0}"></label>
  <label>Nabavna cijena po komadu (KM)<input name="costPrice" type="number" min="0" step="0.01" value="${p.costPrice===null||p.costPrice===undefined?"":Number(p.costPrice)}" placeholder="Unesite trošak"><span class="hint">Interni podatak – nikada se ne prikazuje kupcima.</span></label>
 <label>Prilika / namjena<input name="occasion" value="${esc(p.occasion||"")}" placeholder="Rođendan, godišnjica, vjenčanje..."></label>
 <label class="wide">Opis za kupce<textarea name="description" rows="3" placeholder="Opišite cvijeće, boje i detalje aranžmana.">${esc(p.description)}</textarea></label>
 <label class="wide">Product description (English)<textarea name="descriptionEn" rows="3" placeholder="Describe the flowers, colours and arrangement details.">${esc(p.descriptionEn||"")}</textarea></label>
 <label class="wide">Detaljniji opis proizvoda (prikazuje se nakon klika na „Detaljnije“)<textarea name="longDescription" rows="4" placeholder="Detaljnije opišite cvijeće, kombinaciju, boje i posebnosti aranžmana.">${esc(p.longDescription||"")}</textarea></label>
 <label class="wide">Detailed product description (English)<textarea name="longDescriptionEn" rows="4" placeholder="Add a fuller product description in English.">${esc(p.longDescriptionEn||"")}</textarea></label>
 <label class="wide">Šta proizvod sadrži / posebne karakteristike (svaka stavka u novom redu)<textarea name="details" rows="3" placeholder="Pažljivo odabrano svježe cvijeće
Ručno složen aranžman
Pripremljeno za poklon">${esc(Array.isArray(p.details)?p.details.join("\n"):(p.details||""))}</textarea></label>
 <label class="wide">Product details (English, one item per line)<textarea name="detailsEn" rows="3" placeholder="Carefully selected fresh flowers
Hand-arranged design
Gift-ready presentation">${esc(Array.isArray(p.detailsEn)?p.detailsEn.join("\n"):(p.detailsEn||""))}</textarea></label>
 <label class="wide">Napomena / savjet za kupca<textarea name="careInstructions" rows="2" placeholder="Kratka korisna napomena o aranžmanu ili održavanju.">${esc(p.careInstructions||"")}</textarea></label>
 <label class="wide">Customer note / care instructions (English)<textarea name="careInstructionsEn" rows="2" placeholder="A short useful note about the arrangement or care.">${esc(p.careInstructionsEn||"")}</textarea></label>
 <label>Fotografija proizvoda<input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><span class="hint">Slika se automatski prilagođava veličini za web.</span></label>
 <label>URL / putanja fotografije<input name="image" value="${esc(p.image)}" placeholder="/api/media?id=..."></label>
 <label class="wide">Alternativni tekst fotografije<input name="imageAlt" value="${esc(p.imageAlt||p.name||"")}" placeholder="Kratak opis fotografije radi pristupačnosti"></label>
 <label>Oznaka na kartici<input name="badge" list="productBadgeOptions" value="${esc(p.badge||"")}" placeholder="Bestseller, Novo, Preporuka cvjećara..."><datalist id="productBadgeOptions"><option value="Bestseller"><option value="Novo"><option value="Preporuka cvjećara"><option value="Sezonski izbor"><option value="Poklon favorit"></datalist><span class="hint">Oznaka se prikazuje na fotografiji proizvoda.</span></label>
 <label>Ključne riječi<input name="tags" value="${esc(Array.isArray(p.tags)?p.tags.join(", "):(p.tags||""))}" placeholder="ruže, roze, poklon"></label>
 <label class="wide">Veličine / cjenovne varijante istog proizvoda (Naziv|cijena|English name|nabavna cijena KM)<textarea name="variants" rows="4" placeholder="Manji buket|45|Small bouquet|18\nBogati buket|65|Deluxe bouquet|27\nPremium buket|85|Premium bouquet|36">${esc((p.variants||[]).map(x=>x.name+"|"+(x.price||0)+"|"+(x.nameEn||"")+"|"+(x.costPrice??"")).join("\n"))}</textarea><span class="hint">Jedan red = jedna opcija. Npr. Manji / Standard / Bogatiji / Premium. Kupac bira varijantu na istom proizvodu. Četvrta kolona je interna nabavna cijena (KM).</span></label>
 <label class="wide">Dodaci uz proizvod (Naziv|doplata|English name|nabavna cijena KM)<textarea name="extras" rows="3" placeholder="Čestitka|3|Greeting card|1\nČokolada|8|Chocolate|5\nPlišana igračka|15|Teddy bear|9">${esc((p.extras||[]).map(x=>x.name+"|"+(x.price||0)+"|"+(x.nameEn||"")+"|"+(x.costPrice??"")).join("\n"))}</textarea><span class="hint">Kupac može izabrati više dodataka; treća kolona je engleski naziv, četvrta interna nabavna cijena (KM).</span></label>
 <label>Stanje / zaliha<input name="stockQty" type="number" min="0" step="1" value="${stockValue}" placeholder="Prazno = ne prati se"><span class="hint">Interna evidencija, nije automatsko skidanje zaliha.</span></label>
 <label>Upozori kada zaliha padne na<input name="lowStockThreshold" type="number" min="0" step="1" value="${p.lowStockThreshold??2}"></label>
  <label>Status dostupnosti<select name="availabilityStatus"><option value="available" ${(p.availabilityStatus||"available")==="available"?"selected":""}>Dostupno</option><option value="made-to-order" ${p.availabilityStatus==="made-to-order"?"selected":""}>Po narudžbi</option><option value="unavailable" ${p.availabilityStatus==="unavailable"?"selected":""}>Trenutno nedostupno</option></select><span class="hint">Kupac vidi status na kartici proizvoda.</span></label>
 <label>Redoslijed prikaza<input name="sortOrder" type="number" value="${Number(p.sortOrder)||99}"></label>
 <label class="wide">Interna napomena (ne prikazuje se kupcima)<textarea name="internalNote" rows="2" placeholder="Dobavljač, sezonska napomena, detalji izrade...">${esc(p.internalNote||"")}</textarea></label>
 <div><label class="checkline"><input type="checkbox" name="featured" ${p.featured?"checked":""}> Izdvojen proizvod na početnoj</label><label class="checkline"><input type="checkbox" name="available" ${p.available!==false?"checked":""}> Prikazuj na web-shopu</label></div>
 <div class="form-actions"><button type="button" class="secondary" id="cancelProduct">Odustani</button><button class="primary" type="submit">Sačuvaj proizvod</button></div>`;
 $("productList").prepend(form);$("cancelProduct").onclick=()=>form.remove();
 const imageInput=form.querySelector('[name="imageFile"]');
 imageInput.onchange=()=>{const file=imageInput.files?.[0];if(!file)return;const preview=form.querySelector(".product-image-preview");let img=preview.querySelector("img");if(!img){img=document.createElement("img");img.id="productImagePreview";img.alt="Nova fotografija proizvoda";preview.append(img);}img.src=URL.createObjectURL(file);preview.hidden=false;};
 form.onsubmit=async e=>{
  e.preventDefault();
  const fd=new FormData(form);
  try{
  const stockRaw=String(fd.get("stockQty")??"").trim();
  const thresholdRaw=String(fd.get("lowStockThreshold")??"").trim();
  const readNonNegative=(raw,label,{optional=false,integer=false}={})=>{
   const value=String(raw??"").trim();
   if(optional&&!value)return null;
   if(!/^(?:\d+)(?:[.,]\d{1,2})?$/.test(value))throw new Error(label+": unesite ispravan broj nula ili veći.");
   const number=Number(value.replace(",","."));
   if(!Number.isFinite(number)||number<0||(integer&&!Number.isInteger(number)))throw new Error(label+(integer?" mora biti cijeli broj nula ili veći.":" mora biti nula ili veći."));
   return number;
  };
  const parseOptionLines=(raw,kind)=>{
   const rows=String(raw||"").split(/\r?\n/).map((line,index)=>{
    if(!line.trim())return null;
    const parts=line.split("|"),name=String(parts[0]||"").trim();
    if(!name)throw new Error("Red "+(index+1)+" u "+kind+": nedostaje naziv.");
    const amount=readNonNegative(parts[1]??"","Cijena opcije „"+name+"“");
    const rawCost=String(parts[3]??"").trim();
    const slug=name.toLocaleLowerCase("bs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||kind+"-"+index;
    return {id:slug,name,nameEn:String(parts[2]||"").trim(),price:amount,costPrice:rawCost===""?null:readNonNegative(rawCost,"Nabavna cijena opcije „"+name+"“"),active:true};
   }).filter(Boolean);
   const seen=new Set();
   for(const row of rows){const key=row.name.toLocaleLowerCase("bs");if(seen.has(key))throw new Error("U "+kind+" postoji dupliran naziv: "+row.name+".");seen.add(key);}
   return rows;
  };
  const variants=parseOptionLines(fd.get("variants"),"varijantama"),extras=parseOptionLines(fd.get("extras"),"dodacima");
  const productPrice=readNonNegative(fd.get("price"),"Prodajna cijena");
  const productCost=readNonNegative(fd.get("costPrice"),"Nabavna cijena",{optional:true});
  const stockQty=readNonNegative(stockRaw,"Količina na zalihi",{optional:true,integer:true});
  const lowStockThreshold=thresholdRaw===""?2:readNonNegative(thresholdRaw,"Prag niske zalihe",{integer:true});
  const item={...p,variants,extras,longDescription:String(fd.get("longDescription")||"").trim(),longDescriptionEn:String(fd.get("longDescriptionEn")||"").trim(),details:String(fd.get("details")||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean),detailsEn:String(fd.get("detailsEn")||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean),careInstructions:String(fd.get("careInstructions")||"").trim(),careInstructionsEn:String(fd.get("careInstructionsEn")||"").trim(),id:String(fd.get("id")).trim(),nameEn:String(fd.get("nameEn")||"").trim(),descriptionEn:String(fd.get("descriptionEn")||"").trim(),sku:String(fd.get("sku")||"").trim(),name:String(fd.get("name")).trim(),category:String(fd.get("category")).trim(),description:String(fd.get("description")).trim(),price:productPrice,image:String(fd.get("image")||"").trim(),imageAlt:String(fd.get("imageAlt")||"").trim(),badge:String(fd.get("badge")||"").trim(),occasion:String(fd.get("occasion")||"").trim(),tags:String(fd.get("tags")||"").split(",").map(x=>x.trim()).filter(Boolean),stockQty,lowStockThreshold,costPrice:productCost,availabilityStatus:["available","made-to-order","unavailable"].includes(String(fd.get("availabilityStatus")||""))?String(fd.get("availabilityStatus")):"available",sortOrder:Number(fd.get("sortOrder"))||99,internalNote:String(fd.get("internalNote")||"").trim(),featured:fd.has("featured"),available:fd.has("available")};
   const file=fd.get("imageFile");if(file&&file.size)item.image=await uploadImage(file);
   const list=[...(state.data.products||[])];const index=list.findIndex(x=>x.id===item.id);if(index>=0&&(!id||item.id!==id))throw new Error("Ovaj interni ID već koristi drugi proizvod. Unesite jedinstvenu oznaku.");if(index>=0)list[index]=item;else list.push(item);
   await api("products","PUT",list);state.data.products=list;
   const categoriesNext=[...(state.data.categories||[])];
   if(item.category&&!categoriesNext.some(x=>String(x.name).toLocaleLowerCase("bs")===item.category.toLocaleLowerCase("bs"))){
    const slug=item.category.toLocaleLowerCase("bs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    categoriesNext.push({id:slug||"kategorija-"+Date.now(),name:item.category,sortOrder:categoriesNext.length+1,active:true});
    await api("categories","PUT",categoriesNext);state.data.categories=categoriesNext;
   }
   renderProducts();updateStats();form.remove();showStatus("Proizvod je sačuvan. Nabavna cijena i interna evidencija ostaju skriveni od kupaca.");
  }catch(err){showStatus(err.message,true);}
 };
}
async function deleteProduct(id){const product=(state.data.products||[]).find(p=>p.id===id);if(!product)return;const name=String(product.name||"ovaj proizvod");if(!confirm("Da li sigurno želiš obrisati proizvod „"+name+"“?\n\nProizvod će biti uklonjen iz kataloga. Već zaprimljene narudžbe i njihove historijske stavke ostaju sačuvane. Ovu radnju nije moguće automatski poništiti."))return;const list=state.data.products.filter(p=>p.id!==id);try{await api("products","PUT",list);state.data.products=list;renderProducts();updateStats();showStatus("Proizvod „"+name+"“ je obrisan iz kataloga. Historija narudžbi je sačuvana.");}catch(e){showStatus(e.message,true);}}
async function optimizeImage(file){
 if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type))throw new Error("Odaberite JPG, PNG, WEBP ili animirani GIF.");
 if(file.type==="image/gif"){if(file.size>480*1024)throw new Error("Animirani GIF mora biti manji od 480 KB kako bi se sačuvala animacija.");return file;}
 if(file.size<=480*1024)return file;
 if(typeof createImageBitmap!=="function")throw new Error("Fotografija je veća od 480 KB. Sačuvajte manju JPG ili WEBP verziju.");
 const bitmap=await createImageBitmap(file);
 try{
  let scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
  for(let resize=0;resize<5;resize++){
   const width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
   const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
   const context=canvas.getContext("2d",{alpha:true});
   if(!context)throw new Error("Preglednik ne može pripremiti fotografiju.");
   context.drawImage(bitmap,0,0,width,height);
   for(const quality of [.86,.78,.70,.62,.54]){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",quality));
    if(blob&&blob.size<=480*1024)return new File([blob],(file.name||"magnolija").replace(/\.[^.]+$/,"")+".webp",{type:"image/webp",lastModified:Date.now()});
   }
   scale*=.82;
  }
  throw new Error("Fotografiju nije moguće smanjiti na dozvoljenu veličinu. Odaberite manju sliku.");
 }finally{bitmap.close?.();}
}
async function uploadImage(file){
 const optimized=await optimizeImage(file);
 if(optimized.size>500*1024)throw new Error("Fotografija je veća od dozvoljene veličine od 500 KB.");
 const base64=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=reject;r.readAsDataURL(optimized);});
 const response=await fetch("/api/admin?resource=image",{method:"POST",headers:{"Content-Type":"application/json",...authHeaders()},credentials:"include",body:JSON.stringify({contentType:optimized.type,base64})});
 const data=await response.json();if(!response.ok)throw new Error(data.error||"Fotografija nije sačuvana.");return data.url;
}
function renderJsonForm(resource,targetId=null,onlyKeys=null){
 const box=$(targetId||resource+"Form"),data=state.data[resource]||{};
 const integrationKeys=["notificationEmail","googleAnalyticsId","googleSiteVerification","facebook","instagram","tiktok"];
 const fieldMarkup=([key,value])=>{
  const label=labels[key]||key;
  if(typeof value==="boolean")return `<div class="field"><label class="checkline"><input type="checkbox" data-key="${esc(key)}" ${value?"checked":""}> ${esc(label)}</label></div>`;
  const isImage=["logo","heroImage"].includes(key),isLong=typeof value==="string"&&(value.length>90||/Text|Description|Story|Promise|Values|Lead|delivery|terms/i.test(key));
  return `<div class="field ${isLong?"wide":""}"><label>${esc(label)}${isImage?'<span class="hint"> · putanja ili URL fotografije</span>':""}${isLong?'<textarea data-key="'+esc(key)+'" rows="3">'+esc(value)+'</textarea>':'<input data-key="'+esc(key)+'" value="'+esc(value)+'" '+(typeof value==="number"?'type="number" step="any"':(["email","notificationEmail"].includes(key)?'type="email"':(["companyProfileUrl","mapsUrl","facebook","instagram","tiktok"].includes(key)?'type="url"':'')) )+'>'}</label></div>`;
 };
 let entries=Object.entries(data).filter(([key])=>(!onlyKeys||onlyKeys.includes(key))&&!key.endsWith("En")&&!(resource==="settings"&&(["shipping","freeShippingFrom"].includes(key)||(!targetId&&integrationKeys.includes(key)))));
 if(resource==="settings"&&!targetId){
  const groups=[
   ["KONTAKT I PODACI TRGOVINE",["shopName","tagline","logo","phone","whatsapp","email","address","businessHours","delivery"]],
   ["REGISTROVANO POSLOVANJE",["registeredBusinessName","businessOwner","businessAddress","businessJib","companyProfileUrl","mapsUrl"]],
   ["CIJENE I PODRUČJE DOSTAVE",["deliveryPriceTuzla","deliveryPriceOther"]]
  ];
  const used=new Set();
  box.innerHTML=groups.map(([title,keys])=>{
   const selected=entries.filter(([key])=>keys.includes(key));selected.forEach(([key])=>used.add(key));
   return selected.length?`<section class="settings-group"><h3>${title}</h3><div class="settings-group-fields">${selected.map(fieldMarkup).join("")}</div></section>`:"";
  }).join("");
  const other=entries.filter(([key])=>!used.has(key));
  if(other.length)box.innerHTML+=`<section class="settings-group"><h3>OSTALE POSTAVKE</h3><div class="settings-group-fields">${other.map(fieldMarkup).join("")}</div></section>`;
  return;
 }
 box.innerHTML=entries.map(fieldMarkup).join("");
}
document.querySelectorAll(".save-json").forEach(btn=>btn.onclick=async()=>{
 const resource=btn.dataset.resource,data={...state.data[resource]};
 $(btn.dataset.form||resource+"Form").querySelectorAll("[data-key]").forEach(el=>{const key=el.dataset.key;if(typeof data[key]==="boolean")data[key]=el.checked;else if(typeof data[key]==="number")data[key]=Number(el.value)||0;else data[key]=el.value;});
 try{await api(resource,"PUT",data);state.data[resource]=data;showStatus("Izmjene su sačuvane.");}catch(e){showStatus(e.message,true);}
});
function clearOrderNotification(){
 orderNotificationCount=0;
 const badge=document.querySelector('[data-tab="orders"] .order-notification-count');
 if(badge){badge.textContent="";badge.hidden=true;}
 const alert=$("orderNotification");if(alert)alert.hidden=true;
 document.title="Administracija | Cvjećara Magnolija";
}
function notifyNewOrders(incoming){
 orderNotificationCount+=incoming.length;
 const badge=document.querySelector('[data-tab="orders"]');
 if(badge){
  let count=badge.querySelector(".order-notification-count");
  if(!count){count=document.createElement("span");count.className="order-notification-count";badge.append(count);}
  count.textContent=String(orderNotificationCount);count.hidden=false;
 }
 document.title="("+orderNotificationCount+") Nova narudžba | Magnolija";
 const alert=$("orderNotification");if(!alert)return;
 const names=incoming.slice(0,3).map(o=>(o.customer?.name||"Kupac")+" · #"+String(o.id||"").slice(0,8).toUpperCase());
 const more=incoming.length>3?" i još "+(incoming.length-3):"";
 alert.innerHTML='<div class="order-notification-copy"><strong>Nova narudžba je zaprimljena</strong><span>'+incoming.length+' nova narudžba'+(incoming.length===1?"":"")+' · '+names.map(esc).join(" / ")+more+'</span></div><div class="order-notification-actions"><button type="button" class="primary" data-open-new-orders>Otvori narudžbe</button><button type="button" class="ghost" data-dismiss-order-notice aria-label="Zatvori obavijest">×</button></div>';
 alert.hidden=false;
 alert.querySelector("[data-open-new-orders]")?.addEventListener("click",()=>{switchTab("orders");clearOrderNotification();});
 alert.querySelector("[data-dismiss-order-notice]")?.addEventListener("click",()=>{alert.hidden=true;});
 if("Notification" in window&&Notification.permission==="granted"){
  try{new Notification("Nova narudžba – Cvjećara Magnolija",{body:names.join("\n")+more,tag:"magnolija-new-order"});}catch{}
 }
}
async function loadOrders(){
 const fresh=await api("orders");
 const incoming=knownOrderIds===null?[]:fresh.filter(o=>!knownOrderIds.has(o.id));
 knownOrderIds=new Set(fresh.map(o=>o.id));
 state.orders=fresh;renderOrders();updateStats();
 if(state.tab==="dashboard")renderDashboard();
 if(state.tab==="business")renderBusinessCenter();
 if(incoming.length)notifyNewOrders(incoming);
}
function startOrderPolling(){
 if(orderPollTimer)clearInterval(orderPollTimer);
 orderPollTimer=setInterval(()=>{if(!document.hidden)loadOrders().catch(()=>{});},20000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)loadOrders().catch(()=>{});});
}
function printOrder(id){
 const o=(state.orders||[]).find(item=>item.id===id);if(!o)return;
 const c=o.customer||{},delivery=c.delivery||{},gift=c.gift||{};
 const rows=(o.items||[]).map(item=>"<tr><td>"+esc(item.name)+(item.variantName?" · "+esc(item.variantName):"")+"</td><td>"+esc(item.qty)+"</td><td>"+(item.unitPrice===null?"Na upit":money(item.unitPrice*item.qty))+"</td></tr>").join("");
 const w=window.open("","_blank","width=820,height=900");
 if(!w){showStatus("Pregled štampe je blokiran. Dozvolite iskačuće prozore za administraciju.",true);return;}
 const page=`<!doctype html><html lang="bs"><head><meta charset="utf-8"><title>Narudžba ${esc(o.id.slice(0,8))} | Magnolija</title><style>body{font:14px Arial,sans-serif;color:#292929;max-width:760px;margin:35px auto;padding:0 20px}h1{font:26px Georgia,serif;color:#29392e;margin-bottom:4px}.muted{color:#777;font-size:12px}.head{display:flex;justify-content:space-between;border-bottom:2px solid #29392e;padding-bottom:18px}.block{margin:22px 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}h2{font-size:15px;margin:0 0 8px}p{line-height:1.55;margin:3px 0}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #ddd;font-size:12px}th{background:#f5f1ec}.total{text-align:right;font-weight:bold;font-size:18px;margin-top:18px}.note{padding:12px;background:#f7f3ee;margin-top:14px;white-space:pre-wrap}@media print{body{margin:0 auto}}</style></head><body><div class="head"><div><h1>Cvjećara Magnolija</h1><div class="muted">Narudžba za pripremu i dostavu</div></div><div style="text-align:right"><strong>#${esc(o.id.slice(0,8).toUpperCase())}</strong><p>${esc(new Date(o.createdAt).toLocaleString("bs-BA"))}</p><p>Status: ${esc(o.status||"Novo")}</p></div></div><div class="grid block"><div><h2>Podaci kupca</h2><p>${esc(c.name||"")}</p><p>${esc(c.phone||"")}</p><p>${esc(c.email||"")}</p><p>${esc(c.address||"")}</p><p>Grad: ${esc(c.city||"")}</p></div><div><h2>Dostava i primalac</h2><p>${esc(delivery.date||"Po dogovoru")} ${esc(delivery.label||"")}</p><p>Primalac: ${esc(gift.recipientName||c.recipientName||"Nije naveden")}</p><p>Telefon: ${esc(gift.recipientPhone||c.recipientPhone||"Nije naveden")}</p><p>${(gift.anonymous||c.senderAnonymous)?"Anonimni pošiljalac":""}</p></div></div><div class="block"><h2>Proizvodi</h2><table><thead><tr><th>Proizvod</th><th>Količina</th><th>Iznos</th></tr></thead><tbody>${rows}</tbody></table><p class="muted">Plaćanje: ${esc(o.paymentMethod||"Pouzećem")}</p><p class="muted">Dostava: ${money(o.shipping)} · Popust: ${money(c.discount||0)}</p><div class="total">Ukupno: ${o.total===null?"Potvrđuje se":money(o.total)}</div></div>${gift.message?`<div class="note"><strong>Poruka za čestitku:</strong><br>${esc(gift.message)}</div>`:""}${o.dedication?`<div class="note"><strong>Napomena:</strong><br>${esc(o.dedication)}</div>`:""}<p class="muted" style="margin-top:28px">Hvala što ste odabrali Cvjećaru Magnolija.</p><script>window.onload=()=>window.print();</script></body></html>`;
 w.document.open();w.document.write(page);w.document.close();
}
function openOrderDetails(id){
 const o=(state.orders||[]).find(item=>item.id===id);if(!o)return;
 const c=o.customer||{},delivery=c.delivery||{},gift=c.gift||{};
 const rows=(o.items||[]).map(item=>{const extras=(item.extras||[]).map(x=>esc(x.name)).filter(Boolean);return '<tr><td><strong>'+esc(item.name||"Proizvod")+'</strong>'+(item.variantName?'<small>'+esc(item.variantName)+'</small>':"")+(extras.length?'<small>Dodaci: '+extras.join(", ")+'</small>':"")+'</td><td>'+esc(item.qty||1)+'</td><td>'+(item.unitPrice===null?"Na upit":money(item.unitPrice))+'</td><td>'+(item.unitPrice===null?"Na upit":money(Number(item.unitPrice||0)*Number(item.qty||0)))+'</td></tr>';}).join("");
 const section=(title,body)=>'<section class="order-modal-section"><h3>'+title+'</h3>'+body+'</section>';
 const field=(label,value)=>'<div class="order-modal-field"><span>'+label+'</span><strong>'+esc(value||"—")+'</strong></div>';
 const modal=document.createElement("div");modal.className="order-modal-backdrop";modal.id="orderDetailsModal";
 modal.innerHTML='<article class="order-modal" role="dialog" aria-modal="true" aria-labelledby="orderModalTitle"><header class="order-modal-head"><div><p class="eyebrow">DETALJI NARUDŽBE</p><h2 id="orderModalTitle">#'+esc(o.id.slice(0,8).toUpperCase())+'</h2><p>'+esc(new Date(o.createdAt).toLocaleString("bs-BA"))+' · <span class="order-modal-status">'+esc(o.status||"Novo")+'</span></p></div><button type="button" class="order-modal-close" aria-label="Zatvori">×</button></header><div class="order-modal-body">'+
 section("Kupac",'<div class="order-modal-grid">'+field("Ime i prezime",c.name)+field("Telefon",c.phone)+field("E-mail",c.email)+field("Grad",c.city)+field("Adresa",c.address)+field("Način plaćanja",o.paymentMethod||"Pouzećem")+'</div>')+
 section("Dostava i primalac",'<div class="order-modal-grid">'+field("Datum dostave",delivery.date)+field("Termin",delivery.label)+field("Primalac",gift.recipientName||c.recipientName)+field("Telefon primaoca",gift.recipientPhone||c.recipientPhone)+field("Pošiljalac",gift.anonymous||c.senderAnonymous?"Anoniman":"Naveden")+'</div>')+
 section("Naručeni proizvodi",'<div class="order-modal-table-wrap"><table class="order-modal-table"><thead><tr><th>Proizvod</th><th>Količina</th><th>Cijena/kom.</th><th>Iznos</th></tr></thead><tbody>'+(rows||'<tr><td colspan="4">Nema stavki.</td></tr>')+'</tbody></table></div>')+
 '<div class="order-modal-total"><div><span>Dostava</span><strong>'+money(o.shipping)+'</strong></div><div><span>Popust</span><strong>'+money(c.discount||0)+'</strong></div><div class="grand"><span>Ukupno za naplatu</span><strong>'+(o.total===null?"Potvrđuje se":money(o.total))+'</strong></div></div>'+
 ((gift.message||o.dedication)?section("Poruke i napomene",(gift.message?'<div class="order-modal-note"><span>Poruka za čestitku</span><p>'+esc(gift.message)+'</p></div>':"")+(o.dedication?'<div class="order-modal-note"><span>Napomena uz narudžbu</span><p>'+esc(o.dedication)+'</p></div>':"")):"")+
 (c.coupon?.code?section("Promotivni kod",'<p>'+esc(c.coupon.code)+'</p>'):"")+
 '</div><footer class="order-modal-footer"><button type="button" class="secondary" data-modal-print>Štampaj narudžbu</button><button type="button" class="primary" data-modal-close>Zatvori pregled</button></footer></article>';
 const close=()=>modal.remove();modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest("[data-modal-close],.order-modal-close"))close();});
 modal.querySelector("[data-modal-print]").addEventListener("click",()=>printOrder(id));
 document.addEventListener("keydown",function escClose(e){if(e.key==="Escape"&&document.body.contains(modal)){close();document.removeEventListener("keydown",escClose);}});
 document.body.appendChild(modal);modal.querySelector(".order-modal-close").focus();
}
function renderOrders(){
 const box=$("orderList"),query=($("orderSearch")?.value||"").trim().toLocaleLowerCase("bs");
 const statusFilter=$("orderStatusFilter")?.value||"all",cityFilter=$("orderCityFilter")?.value||"all";
 const dateFrom=$("orderDateFrom")?.value||"",dateTo=$("orderDateTo")?.value||"",sort=$("orderSort")?.value||"newest";
 const all=state.orders||[];
 const citySelect=$("orderCityFilter");
 if(citySelect){const selected=citySelect.value||"all",cities=[...new Set(all.map(o=>String(o.customer?.city||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"bs"));citySelect.innerHTML='<option value="all">Svi gradovi</option>'+cities.map(city=>'<option value="'+esc(city)+'">'+esc(city)+'</option>').join("");citySelect.value=cities.includes(selected)?selected:"all";}
 const filtered=all.filter(o=>{
  const c=o.customer||{},d=c.delivery||{},g=c.gift||{},created=String(o.createdAt||"").slice(0,10);
  if(statusFilter!=="all"&&o.status!==statusFilter)return false;
  if(cityFilter!=="all"&&String(c.city||"").trim()!==cityFilter)return false;
  if(dateFrom&&created<dateFrom)return false;
  if(dateTo&&created>dateTo)return false;
  if(!query)return true;
  const haystack=[o.id,o.createdAt,o.status,c.name,c.phone,c.email,c.address,c.city,d.date,d.label,g.recipientName,g.recipientPhone,g.message,o.dedication,...(o.items||[]).flatMap(i=>[i.name,i.variantName,...(i.extras||[]).map(x=>x.name)])].join(" ").toLocaleLowerCase("bs");
  return haystack.includes(query);
 });
 filtered.sort((a,b)=>{if(sort==="oldest")return new Date(a.createdAt)-new Date(b.createdAt);if(sort==="delivery")return String(a.customer?.delivery?.date||"9999-99-99").localeCompare(String(b.customer?.delivery?.date||"9999-99-99"))||new Date(b.createdAt)-new Date(a.createdAt);if(sort==="amount")return Number(b.total||0)-Number(a.total||0);return new Date(b.createdAt)-new Date(a.createdAt);});
 const summary=$("orderSummary");
 if(summary)summary.innerHTML='<span>Prikazano <strong>'+filtered.length+'</strong> od <strong>'+all.length+'</strong> narudžbi</span><span>Nove: <strong>'+all.filter(o=>o.status==="Novo").length+'</strong></span><span>Na obradi: <strong>'+all.filter(o=>["Potvrđeno","U pripremi","Poslano"].includes(o.status)).length+'</strong></span><span>Završene: <strong>'+all.filter(o=>o.status==="Završeno").length+'</strong></span><span>Otkazane: <strong>'+all.filter(o=>o.status==="Otkazano").length+'</strong></span><span>E-mail adrese: <strong>'+all.filter(o=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(o.customer?.email||""))).length+' / '+all.length+'</strong></span>';
 if(!filtered.length){box.innerHTML='<div class="empty">'+(all.length?'Nema narudžbi koje odgovaraju odabranom pretraživanju ili statusu.':'Još nema evidentiranih narudžbi. Nove narudžbe će se prikazati ovdje.')+'</div>';return;}
 box.innerHTML=filtered.map(o=>{
  const delivery=o.customer?.delivery||{},gift=o.customer?.gift||{};
  const itemLines=(o.items||[]).map(i=>{
   const extras=(i.extras||[]).map(x=>x.name).filter(Boolean);
   return esc(i.name)+(i.variantName?" · "+esc(i.variantName):"")+" × "+i.qty+(extras.length?" · Dodaci: "+esc(extras.join(", ")):"")+" — "+(i.unitPrice===null?"cijena na upit":money(i.unitPrice*i.qty));
  }).join("<br>");
  const details=[
   itemLines,
   "Dostava: "+esc(delivery.date||"Po dogovoru")+" "+esc(delivery.label||""),
   "Dostava: "+money(o.shipping)+" · Popust: "+money(o.customer?.discount||0)+" · Ukupno: "+(o.total===null?"potvrđuje se":money(o.total)),
   "Plaćanje: "+esc(o.paymentMethod||"Pouzećem"),
   o.customer?.recipientName?"Primalac: "+esc(o.customer.recipientName):"",
   o.customer?.recipientPhone?"Telefon primaoca: "+esc(o.customer.recipientPhone):"",
   gift.anonymous?"Anonimni pošiljalac":"",
   gift.message?"Tekst čestitke: "+esc(gift.message):"",
   o.customer?.coupon?.code?"Promotivni kod: "+esc(o.customer.coupon.code):"",
   o.customer?.email?"E-mail: "+esc(o.customer.email):"E-mail nije unesen",
   o.dedication?"Napomena: "+esc(o.dedication):""
  ].filter(Boolean).join("<br>");
  return '<article class="order-card"><div><span class="order-meta">'+new Date(o.createdAt).toLocaleString("bs-BA")+' · #'+esc(o.id.slice(0,8))+'</span><h3>'+esc(o.customer?.name)+' · '+esc(o.customer?.phone)+'</h3><p>'+esc(o.customer?.address)+'</p><div class="order-details">'+details+'</div></div><div class="order-actions"><button type="button" class="small-btn" data-detail-order="'+esc(o.id)+'">Detalji</button>'+(o.customer?.email?'<a class="small-btn" href="mailto:'+esc(o.customer.email)+'">E-mail kupcu</a>':"")+'<button type="button" class="small-btn" data-print-order="'+esc(o.id)+'">Štampaj</button><select aria-label="Status narudžbe" data-order="'+esc(o.id)+'">'+["Novo","Potvrđeno","U pripremi","Poslano","Završeno","Otkazano"].map(s=>'<option '+(s===o.status?"selected":"")+'>'+s+'</option>').join("")+'</select></div></article>';
 }).join("");
 box.querySelectorAll("[data-detail-order]").forEach(button=>button.addEventListener("click",()=>openOrderDetails(button.dataset.detailOrder)));
  box.querySelectorAll("[data-print-order]").forEach(button=>button.addEventListener("click",()=>printOrder(button.dataset.printOrder)));
 box.querySelectorAll("[data-order]").forEach(sel=>sel.onchange=async()=>{
  const previous=state.orders.find(o=>o.id===sel.dataset.order)?.status;
  sel.disabled=true;
  try{
   await api("orders","PATCH",{id:sel.dataset.order,status:sel.value});
   const order=state.orders.find(o=>o.id===sel.dataset.order);if(order)order.status=sel.value;
   updateStats();renderOrders();showStatus("Status narudžbe je promijenjen.");
  }catch(e){sel.value=previous||"Novo";showStatus(e.message,true);}
  finally{sel.disabled=false;}
 });
}

$("refreshOrders").onclick=()=>loadOrders().then(()=>showStatus("Narudžbe su osvježene.")).catch(e=>showStatus(e.message,true));
$("orderSearch")?.addEventListener("input",renderOrders);
$("orderStatusFilter")?.addEventListener("change",renderOrders);
$("orderCityFilter")?.addEventListener("change",renderOrders);
$("orderSort")?.addEventListener("change",renderOrders);
$("orderDateFrom")?.addEventListener("change",renderOrders);
$("orderDateTo")?.addEventListener("change",renderOrders);

function duplicateProduct(id){
 const original=(state.data.products||[]).find(p=>p.id===id);if(!original)return;
 const copy={...original,id:original.id+"-kopija",name:original.name+" – kopija",available:false,featured:false};
 let n=2;while(state.data.products.some(p=>p.id===copy.id)){copy.id=original.id+"-kopija-"+n++;}
 productForm(null,copy);showStatus("Kopija je pripremljena. Uredi je i sačuvaj da bi se pojavila u katalogu.");
}
function previewProduct(id){
 const p=state.data.products.find(x=>x.id===id);if(!p)return;
 const modal=document.createElement("div");modal.className="preview-modal";
 modal.innerHTML=`<div class="preview-dialog"><button class="modal-close" aria-label="Zatvori">×</button><img src="${esc(p.image||"")}" alt="${esc(p.name)}"><div class="preview-product-copy"><span>${esc(p.category||"Cvjetni aranžman")}</span><h2>${esc(p.name)}</h2><p>${esc(p.description||"Opis proizvoda nije unesen.")}</p><strong>${Number(p.price)>0?money(p.price):"Cijena na upit"}</strong><p class="preview-note">Ovo je brzi pregled proizvoda. Za konačan izgled pogledajte web shop.</p><button class="primary" id="modalEdit">Uredi proizvod</button></div></div>`;
 document.body.append(modal);modal.querySelector(".modal-close").onclick=()=>modal.remove();modal.onclick=e=>{if(e.target===modal)modal.remove();};modal.querySelector("#modalEdit").onclick=()=>{modal.remove();productForm(id);};
}
function downloadFile(name,content,type){
 const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
function csv(rows){
 const quote=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 return "\uFEFF"+rows.map(row=>row.map(quote).join(";")).join("\r\n");
}
function exportProducts(){
 const rows=[["ID","Naziv","Naziv EN","Kategorija","Kategorija EN","Cijena KM","Nabavna cijena KM","Status dostupnosti","Dostupan","Izdvojen","Fotografija","Opis","Opis EN","SKU","Zaliha","Prag upozorenja","Prilika","Tagovi","Alt fotografije","Interna napomena","Redoslijed","Varijante JSON","Dodaci JSON"],...(state.data.products||[]).map(p=>[p.id,p.name,p.nameEn,p.category,p.categoryEn,p.price,p.costPrice??"",p.availabilityStatus||"available",p.available!==false?"Da":"Ne",p.featured?"Da":"Ne",p.image,p.description,p.descriptionEn,p.sku,p.stockQty,p.lowStockThreshold,p.occasion,Array.isArray(p.tags)?p.tags.join(" | "):p.tags,p.imageAlt,p.internalNote,p.sortOrder,JSON.stringify(p.variants||[]),JSON.stringify(p.extras||[])])];
 downloadFile("magnolija-proizvodi.csv",csv(rows),"text/csv;charset=utf-8");
}
function exportOrders(){
 const rows=[["Broj","Datum narudžbe","Status","Ime kupca","Telefon","E-mail","Adresa","Datum dostave","Termin","Primalac","Telefon primaoca","Anonimni pošiljalac","Proizvodi / varijante / dodaci","Promotivni kod","Popust KM","Dostava KM","Ukupno KM","Plaćanje","Napomena"],...state.orders.map(o=>{const d=o.customer?.delivery||{},g=o.customer?.gift||{};return [o.id,o.createdAt,o.status,o.customer?.name,o.customer?.phone,o.customer?.email,o.customer?.address,d.date,d.label,g.recipientName,g.recipientPhone,g.anonymous?"Da":"Ne",(o.items||[]).map(i=>i.name+(i.variantName?" / "+i.variantName:"")+(Array.isArray(i.extras)&&i.extras.length?" / "+i.extras.map(x=>x.name).join(", "):"")+" x "+i.qty).join("; "),o.customer?.coupon?.code,o.customer?.discount,o.shipping,o.total,o.paymentMethod,o.dedication||g.message];})];
 downloadFile("magnolija-narudzbe.csv",csv(rows),"text/csv;charset=utf-8");
}
async function backupAll(){
  try{
   await loadOrders();
   const backup={app:"Magnolija CMS",version:2,createdAt:new Date().toISOString(),data:{...state.data},orderArchive:state.orders||[],notes:["Kopija sadrži sve uređive CMS podatke, uključujući katalog, postavke, kategorije, izgled, prodajne postavke, promocije, kolekcije, recenzije i upite kupaca, kao i arhivu narudžbi.","Fotografije iz biblioteke medija ostaju na serverskoj pohrani; u kopiji su sačuvane njihove putanje.","Vraćanje kopije obnavlja uređive CMS podatke. Historija narudžbi se ne prepisuje; arhiva narudžbi u kopiji služi za pregled i čuvanje."]};
   downloadFile("magnolija-sigurnosna-kopija.json",JSON.stringify(backup,null,2),"application/json");
   showStatus("Sigurnosna kopija preuzeta je zajedno s arhivom narudžbi.");
  }catch(e){showStatus(e.message,true);}
}

async function restoreBackup(file){
 if(!file)return;
 if(!confirm("Uvoz će zamijeniti sve uređive CMS podatke: proizvode, postavke, kategorije, izgled, prodajne postavke, promocije, kolekcije, recenzije i upite kupaca. Historija narudžbi neće biti izmijenjena. Nastaviti?"))return;
 try{const parsed=JSON.parse(await file.text()),data=parsed.data||parsed;
  for(const resource of resources){if(data[resource]===undefined)continue;await api(resource,"PUT",data[resource]);state.data[resource]=data[resource];}
  renderProducts();renderJsonForm("settings");renderJsonForm("content");renderJsonForm("pages");renderGallery();updateStats();showStatus("Sigurnosna kopija je vraćena. Osvježavam administraciju…");setTimeout(()=>location.reload(),700);
 }catch(e){showStatus("Uvoz nije uspio: "+e.message,true);}
}

function renderGallery(){
 const box=$("galleryList"),items=state.data.gallery||[];
 box.innerHTML=items.length?items.map((g,i)=>`<div class="gallery-card"><img src="${esc(g.image)}" alt=""><input data-caption="${i}" value="${esc(g.caption||"")}" placeholder="Natpis fotografije"><button class="small-btn danger" data-remove-gallery="${i}">Ukloni</button></div>`).join(""):'<div class="empty">Galerija je prazna. Dodajte fotografiju.</div>';
 box.querySelectorAll("[data-remove-gallery]").forEach(b=>b.onclick=async()=>{const next=state.data.gallery.filter((_,i)=>i!==Number(b.dataset.removeGallery));try{await api("gallery","PUT",next);state.data.gallery=next;renderGallery();showStatus("Fotografija je uklonjena iz galerije.");}catch(e){showStatus(e.message,true);}});
 box.querySelectorAll("[data-caption]").forEach(inp=>inp.onchange=async()=>{const next=[...state.data.gallery];next[Number(inp.dataset.caption)].caption=inp.value;try{await api("gallery","PUT",next);state.data.gallery=next;showStatus("Natpis je sačuvan.");}catch(e){showStatus(e.message,true);}});
}
$("newGallery").onclick=async()=>{
 const fileInput=document.createElement("input");fileInput.type="file";fileInput.accept="image/jpeg,image/png,image/webp";fileInput.onchange=async()=>{const file=fileInput.files[0];if(!file)return;try{const url=await uploadImage(file);const next=[...(state.data.gallery||[]),{id:crypto.randomUUID(),image:url,alt:file.name,caption:"",sortOrder:state.data.gallery.length+1,available:true}];await api("gallery","PUT",next);state.data.gallery=next;renderGallery();showStatus("Fotografija je dodana u galeriju.");}catch(e){showStatus(e.message,true);}};fileInput.click();
};
async function start(){
 if(sessionStorage.getItem("magnolija-admin-token")){await enterApp();return;}
 try{const response=await fetch("/api/admin/status");const data=await response.json();$("loginForm").classList.toggle("hidden",!data.initialized);$("setupForm").classList.toggle("hidden",data.initialized);}
 catch(e){$("loginMessage").textContent="Server trenutno nije dostupan. Osvježite stranicu.";}
}
$("setupForm").onsubmit=async e=>{
 e.preventDefault();$("setupMessage").textContent="Postavljanje lozinke…";
 try{const response=await fetch("/api/admin/setup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({setupToken:$("setupToken").value,password:$("setupPassword").value})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Postavljanje nije uspjelo.");$("setupForm").classList.add("hidden");$("loginForm").classList.remove("hidden");$("loginMessage").textContent="Lozinka je postavljena. Sada se prijavite.";}
 catch(err){$("setupMessage").textContent=err.message;}
};
async function loadAdminAccount(){
 const response=await fetch("/api/admin/account",{headers:authHeaders(),credentials:"include"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||"Nije moguće učitati podatke prijave.");
 $("adminAccountEmail").value=data.email||"";
}
async function enterApp(){
 $("loginView").classList.add("hidden");$("appView").classList.remove("hidden");$("logout").classList.remove("hidden");
 try{await loadAll();await loadAdminAccount();startOrderPolling();}catch(e){showStatus(e.message,true);}
}
$("loginForm").onsubmit=async e=>{
 e.preventDefault();$("loginMessage").textContent="Prijavljivanje…";
 try{const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:$("email").value.trim(),password:$("password").value})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Prijava nije uspjela.");sessionStorage.setItem("magnolija-admin-token",data.token);await enterApp();}
 catch(err){$("loginMessage").textContent=err.message||"Prijava nije uspjela.";}
};
$("adminAccountForm")?.addEventListener("submit",async event=>{
 event.preventDefault();
 const status=$("adminAccountStatus"),button=$("adminAccountForm").querySelector('button[type="submit"]');
 status.textContent="Čuvanje…";button.disabled=true;
 try{
  const response=await fetch("/api/admin/account",{method:"PUT",headers:{"Content-Type":"application/json",...authHeaders()},credentials:"include",body:JSON.stringify({email:$("adminAccountEmail").value.trim(),currentPassword:$("adminAccountCurrentPassword").value})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||"Promjena e-maila nije uspjela.");
  status.textContent="E-mail za prijavu je promijenjen. Sljedeći put koristi novu adresu.";
  $("adminAccountCurrentPassword").value="";
 }catch(error){status.textContent=error.message||"Greška pri promjeni e-maila.";}
 finally{button.disabled=false;}
});
$("logout").onclick=()=>{sessionStorage.removeItem("magnolija-admin-token");location.reload();};
start();

$("catalogFeaturedCategory")?.addEventListener("change",renderCatalogFeaturedManager);
$("catalogFeaturedList")?.addEventListener("change",event=>{
 const input=event.target.closest("[data-featured-toggle]");if(!input)return;
 const category=$("catalogFeaturedCategory")?.value;if(!category)return;
 const product=(state.data.products||[]).find(item=>item.id===input.dataset.featuredToggle);if(!product)return;
 const featuredMap={...(product.catalogFeaturedByCategory||{})};
 if(input.checked){
  const max=Math.max(0,...catalogProductsForCategory(category).filter(item=>item.id!==product.id).map(item=>catalogFeaturedOrderFor(item,category)));
  featuredMap[category]=max+1;
 }else delete featuredMap[category];
 product.catalogFeaturedByCategory=featuredMap;
 renderCatalogFeaturedManager();
});
$("catalogFeaturedList")?.addEventListener("click",event=>{
 const up=event.target.closest("[data-featured-up]"),down=event.target.closest("[data-featured-down]");if(!up&&!down)return;
 const category=$("catalogFeaturedCategory")?.value;if(!category)return;
 const id=(up||down).dataset.featuredUp||(up||down).dataset.featuredDown;
 const ordered=catalogProductsForCategory(category).filter(product=>catalogFeaturedOrderFor(product,category)>0).sort((a,b)=>catalogFeaturedOrderFor(a,category)-catalogFeaturedOrderFor(b,category));
 const index=ordered.findIndex(product=>product.id===id),next=index+(up?-1:1);if(next<0||next>=ordered.length)return;
 [ordered[index],ordered[next]]=[ordered[next],ordered[index]];
 ordered.forEach((product,position)=>{
  product.catalogFeaturedByCategory={...(product.catalogFeaturedByCategory||{}),[category]:position+1};
 });
 renderCatalogFeaturedManager();
});
$("saveCatalogFeatured")?.addEventListener("click",saveCatalogFeatured);

const productSearch=$("productSearch"),productFilter=$("productFilter");
if(productSearch)productSearch.addEventListener("input",()=>{state.search=productSearch.value;renderProducts();});
if(productFilter)productFilter.addEventListener("change",()=>{state.filter=productFilter.value;renderProducts();});
$("exportProducts")?.addEventListener("click",exportProducts);
$("exportOrders")?.addEventListener("click",exportOrders);
$("backupAll")?.addEventListener("click",backupAll);
$("restoreBackup")?.addEventListener("change",e=>restoreBackup(e.target.files?.[0]));
$("refreshPreview")?.addEventListener("click",()=>loadVisualPreview().catch(e=>visualMessage("Greška: "+e.message)));
 $("refreshDashboard")?.addEventListener("click",async()=>{try{await loadOrders();renderDashboard();showStatus("Pregled poslovanja je osvježen.");}catch(e){showStatus(e.message,true);}});
 document.querySelectorAll("[data-go-tab]").forEach(button=>button.addEventListener("click",()=>{
 const target=button.dataset.goTab;
 switchTab(target);
 if(button.dataset.goAction==="new-product") requestAnimationFrame(()=>productForm(null));
}));
$("applyPriceAdjustment")?.addEventListener("click",async()=>{
 const percent=Number($("priceAdjustment").value);
 if(!Number.isFinite(percent)||percent===0||percent<=-100||percent>500){showStatus("Unesite procenat između -99 i 500.",true);return;}
 if(!confirm((percent>0?"Povećati":"Smanjiti")+" sve definisane cijene za "+Math.abs(percent)+"%?"))return;
 const next=(state.data.products||[]).map(p=>({...p,price:Number(p.price)>0?Math.round(Number(p.price)*(1+percent/100)*100)/100:p.price}));
 try{await api("products","PUT",next);state.data.products=next;renderProducts();updateStats();$("priceAdjustment").value="";showStatus("Cijene su ažurirane.");}catch(e){showStatus(e.message,true);}
});


// VISUAL CMS: select editable storefront elements directly inside the preview.
let visualEditEnabled=false, visualCurrent=null, visualPreviewLoading=false;
const visualFrame=$("storePreview");
let visualDevice="desktop", visualDraggedSection=null;
function visualMessage(message){$("visualHint").textContent=message;}
async function loadVisualPreview(){
 if(visualPreviewLoading)return;
 visualPreviewLoading=true;
 const pagePath=$("previewPage")?.value||"/";
 visualMessage("Učitavam: "+( $("previewPage")?.selectedOptions?.[0]?.textContent||"web-stranicu" )+"…");
 try{
  const separator=pagePath.includes("?")?"&":"?";
  const response=await fetch(pagePath+separator+"visualPreview="+Date.now(),{cache:"no-store",credentials:"same-origin"});
  if(!response.ok)throw new Error("Web-stranica nije dostupna (HTTP "+response.status+").");
  let page=await response.text();
  if(!page.includes("<html"))throw new Error("Server nije vratio HTML web-stranice.");
  page=page.replace(/<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/ig,"");
  page=page.replace(/<head([^>]*)>/i,'<head$1><base href="/">');
  visualFrame.srcdoc=page;
  visualMessage("Prikaz: "+($("previewPage")?.selectedOptions?.[0]?.textContent||"Početna")+". Uključi uređivanje i klikni na tekst ili sekciju.");
 }finally{visualPreviewLoading=false;}
}
$("previewPage")?.addEventListener("change",()=>{visualPanelEmpty();loadVisualPreview().catch(e=>visualMessage("Greška: "+e.message));});
function setVisualDevice(device){
 visualDevice=device;
 const widths={desktop:"100%",tablet:"768px",mobile:"390px"};
 visualFrame.style.width=widths[device]||"100%";
 visualFrame.style.maxWidth="100%";
 document.querySelectorAll(".device-btn").forEach(b=>b.classList.toggle("active",b.dataset.device===device));
 visualMessage("Prikaz: "+({desktop:"desktop",tablet:"tablet",mobile:"mobitel"}[device]||"desktop")+".");
}
document.querySelectorAll(".device-btn").forEach(b=>b.addEventListener("click",()=>setVisualDevice(b.dataset.device)));

function visualPanelEmpty(){
 $("visualSelection").classList.add("hidden");
 $("visualSidebar").querySelector(".visual-empty").classList.remove("hidden");
 $("visualSectionControls")?.classList.add("hidden");
 visualCurrent=null;
}
function visualPanelShow({kind,label,resource,key,productId=null,text="",previewElement=null,sectionKey=null}){
 visualCurrent={kind,resource,key,productId,previewElement,sectionKey};
 $("visualSidebar").querySelector(".visual-empty").classList.add("hidden");
 $("visualSelection").classList.remove("hidden");
 $("visualElementName").textContent=label;
 $("visualTextWrap").classList.toggle("hidden",kind!=="text");
 $("saveVisualText").classList.toggle("hidden",kind!=="text");
 $("visualImageWrap").classList.toggle("hidden",kind!=="image");
 $("editVisualProduct").classList.toggle("hidden",kind!=="product");
 $("visualSectionControls")?.classList.toggle("hidden",kind!=="section");
 $("visualText").value=text;
 $("visualImageFile").value="";
 const imageUrlField=$("visualImageUrl");if(imageUrlField)imageUrlField.value="";
 if(kind==="section")loadVisualSectionControls(sectionKey);
 $("visualHelp").textContent=kind==="text"?"Možeš mijenjati tekst direktno u pregledu ili u polju ovdje, zatim pritisni Sačuvaj tekst.":kind==="image"?"Odaberi novu fotografiju. Nakon učitavanja automatski će se sačuvati.":kind==="section"?"Promijeni izgled, vidljivost ili redoslijed odabrane sekcije i sačuvaj.":"Ovaj proizvod možeš urediti kroz obrazac za naziv, opis, cijenu, fotografiju i vidljivost.";
}
const DEFAULT_VISUAL_LAYOUT={
 order:["hero","intro","localSeoCopy","products","giftHighlights","banner","collections","reviews"],
 sections:{
  hero:{label:"Glavna naslovnica",visible:true,background:"#f8f3ee",paddingTop:30,paddingBottom:30,align:"left",template:"split"},
  intro:{label:"Uvodni tekst",visible:true,background:"#f8f3ee",paddingTop:65,paddingBottom:65,align:"center",template:"centered"},
  localSeoCopy:{label:"Lokalni SEO tekst",visible:true,background:"#f8f3ee",paddingTop:35,paddingBottom:35,align:"left",template:"wide"},
  products:{label:"Ponuda proizvoda",visible:true,background:"#f8f3ee",paddingTop:70,paddingBottom:80,align:"left",template:"grid-2"},
  giftHighlights:{label:"Pokloni za posebne trenutke",visible:true,background:"#f8f3ee",paddingTop:55,paddingBottom:55,align:"left",template:"grid-3"},
  banner:{label:"Dostava / poziv na kontakt",visible:true,background:"#eae0d7",paddingTop:55,paddingBottom:55,align:"left",template:"split"},
  collections:{label:"Sezonske kolekcije",visible:true,background:"#f8f3ee",paddingTop:70,paddingBottom:70,align:"left",template:"grid-3"},
  reviews:{label:"Recenzije kupaca",visible:true,background:"#f8f3ee",paddingTop:70,paddingBottom:70,align:"left",template:"grid-3"}
 }
};
const VISUAL_SECTION_NAMES={hero:"Glavna naslovnica",intro:"Uvodni tekst",localSeoCopy:"Lokalni SEO tekst",products:"Ponuda proizvoda",giftHighlights:"Pokloni za posebne trenutke",banner:"Dostava / poziv na kontakt",collections:"Sezonske kolekcije",reviews:"Recenzije kupaca"};
function visualLayoutCopy(){
 const saved=JSON.parse(JSON.stringify(state.data.layout||{}));
 saved.order=Array.isArray(saved.order)?saved.order.filter((key,index,array)=>DEFAULT_VISUAL_LAYOUT.order.includes(key)&&array.indexOf(key)===index):[];
 saved.order=[...saved.order,...DEFAULT_VISUAL_LAYOUT.order.filter(key=>!saved.order.includes(key))];
 saved.sections={...DEFAULT_VISUAL_LAYOUT.sections,...(saved.sections||{})};
 return saved;
}
function loadVisualSectionControls(key){
 const layout=visualLayoutCopy(),config=layout.sections?.[key]||DEFAULT_VISUAL_LAYOUT.sections[key]||{};
 $("visualSectionVisible").checked=config.visible!==false;
 $("visualSectionColor").value=/^#[0-9a-f]{6}$/i.test(config.background||"")?config.background:"#f8f3ee";
 $("visualSectionTop").value=Number(config.paddingTop??0);
 $("visualSectionBottom").value=Number(config.paddingBottom??0);
 $("visualSectionAlign").value=["left","center","right"].includes(config.align)?config.align:"left";
 $("visualSectionTextColor").value=/^#[0-9a-f]{6}$/i.test(config.textColor||"")?config.textColor:"#5f574f";
 $("visualSectionHeadingColor").value=/^#[0-9a-f]{6}$/i.test(config.headingColor||"")?config.headingColor:"#29392e";
 $("visualSectionBodyFont").value=["DM Sans","Playfair Display","Georgia","Arial"].includes(config.bodyFont)?config.bodyFont:"DM Sans";
 $("visualSectionHeadingFont").value=["DM Sans","Playfair Display","Georgia","Arial"].includes(config.headingFont)?config.headingFont:"Playfair Display";
 $("visualSectionHeadingSize").value=Number(config.headingSize)>=24&&Number(config.headingSize)<=72?Number(config.headingSize):44;
 $("visualSectionButtonRadius").value=Number(config.buttonRadius)>=0&&Number(config.buttonRadius)<=40?Number(config.buttonRadius):0;
 const templateOptions={
  collections:[["grid-3","Kolekcije – 3 kolone"],["grid-2","Kolekcije – 2 kolone"]],
  reviews:[["grid-3","Recenzije – 3 kolone"],["grid-2","Recenzije – 2 kolone"]],
  hero:[["split","Tekst i fotografija – uporedo"],["centered","Centralni naslov i fotografija ispod"],["image-left","Fotografija lijevo, tekst desno"]],
  intro:[["centered","Uvod – centrirano"],["wide","Širi tekst"]],
  products:[["grid-4","Katalog – 4 kolone"],["grid-3","Katalog – 3 kolone"],["grid-2","Katalog – 2 kolone"]],
  banner:[["split","Tekst i dugme – uporedo"],["centered","Centrirani poziv na kontakt"]]
 };
 const options=templateOptions[key]||[];
 $("visualSectionTemplate").innerHTML=options.map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join("");
 $("visualSectionTemplate").value=options.some(option=>option[0]===config.template)?config.template:(options[0]?.[0]||"");

 const index=(layout.order||DEFAULT_VISUAL_LAYOUT.order).indexOf(key);
 $("visualSectionUp").disabled=index<=0;
 $("visualSectionDown").disabled=index<0||index>=(layout.order||DEFAULT_VISUAL_LAYOUT.order).length-1;
}
async function saveVisualLayout(layout,message="Izgled sekcije je sačuvan."){
 await api("layout","PUT",layout);
 state.data.layout=layout;
 showStatus(message);
 await loadVisualPreview();
 if(visualEditEnabled)visualMessage("Izmjene su sačuvane i prikazane u pregledu.");
}
$("saveVisualSection")?.addEventListener("click",async()=>{
 if(!visualCurrent||visualCurrent.kind!=="section")return;
 const key=visualCurrent.sectionKey,layout=visualLayoutCopy();
 const top=Math.max(0,Math.min(200,Number($("visualSectionTop").value)||0));
 const bottom=Math.max(0,Math.min(220,Number($("visualSectionBottom").value)||0));
 layout.sections=layout.sections||{};
 layout.sections[key]={
  ...(layout.sections[key]||DEFAULT_VISUAL_LAYOUT.sections[key]),
  label:VISUAL_SECTION_NAMES[key]||key,
  visible:$("visualSectionVisible").checked,
  background:$("visualSectionColor").value,
  paddingTop:top,paddingBottom:bottom,
  align:$("visualSectionAlign").value,
  textColor:$("visualSectionTextColor").value,
  headingColor:$("visualSectionHeadingColor").value,
  bodyFont:$("visualSectionBodyFont").value,
  headingFont:$("visualSectionHeadingFont").value,
  headingSize:Math.max(24,Math.min(72,Number($("visualSectionHeadingSize").value)||44)),
  buttonRadius:Math.max(0,Math.min(40,Number($("visualSectionButtonRadius").value)||0)),
  template:$("visualSectionTemplate").value
 };
 try{await saveVisualLayout(layout,"Izgled sekcije je sačuvan.");}
 catch(error){showStatus(error.message,true);}
});
async function moveVisualSection(direction){
 if(!visualCurrent||visualCurrent.kind!=="section")return;
 const layout=visualLayoutCopy(),order=[...(layout.order||DEFAULT_VISUAL_LAYOUT.order)];
 const index=order.indexOf(visualCurrent.sectionKey),next=index+direction;
 if(index<0||next<0||next>=order.length)return;
 [order[index],order[next]]=[order[next],order[index]];
 layout.order=order;
 try{await saveVisualLayout(layout,"Redoslijed sekcija je promijenjen.");loadVisualSectionControls(visualCurrent.sectionKey);}
 catch(error){showStatus(error.message,true);}
}
$("visualSectionUp")?.addEventListener("click",()=>moveVisualSection(-1));
$("visualSectionDown")?.addEventListener("click",()=>moveVisualSection(1));
$("resetVisualLayout")?.addEventListener("click",async()=>{
 if(!confirm("Vratiti početni raspored, pozadine i razmake svih sekcija?"))return;
 try{await saveVisualLayout(JSON.parse(JSON.stringify(DEFAULT_VISUAL_LAYOUT)),"Početni izgled stranice je vraćen.");if(visualCurrent?.sectionKey)loadVisualSectionControls(visualCurrent.sectionKey);}
 catch(error){showStatus(error.message,true);}
});
$("visualText")?.addEventListener("input",()=>{
 if(visualCurrent?.kind==="text"&&visualCurrent.previewElement)visualCurrent.previewElement.textContent=$("visualText").value;
});
async function reorderVisualSections(fromKey,toKey,after){
 if(!fromKey||!toKey||fromKey===toKey)return;
 const layout=visualLayoutCopy(),order=[...(layout.order||DEFAULT_VISUAL_LAYOUT.order)];
 if(!order.includes(fromKey)||!order.includes(toKey))return;
 order.splice(order.indexOf(fromKey),1);
 const targetIndex=order.indexOf(toKey)+(after?1:0);
 order.splice(targetIndex,0,fromKey);
 layout.order=order;
 try{
  await saveVisualLayout(layout,"Redoslijed sekcija je promijenjen.");
  visualPanelShow({kind:"section",label:VISUAL_SECTION_NAMES[fromKey]||fromKey,sectionKey:fromKey});
  visualMessage("Sekcija je premještena. Novi raspored je sačuvan.");
 }catch(error){showStatus(error.message,true);}
}
function syncVisualSectionHandles(doc){
 const visualSections={hero:".hero",intro:".intro",localSeoCopy:".local-seo-copy",products:".products-section",giftHighlights:".gift-highlights-section",banner:".banner",collections:".collections-section",reviews:".reviews-section"};
 for(const [key,selector] of Object.entries(visualSections)){
  const section=doc.querySelector(selector);
  if(!section)continue;
  section.dataset.magnoliaSection=key;
  let handle=section.querySelector(":scope > .magnolia-section-handle");
  if(!visualEditEnabled){
   handle?.remove();
   section.classList.remove("magnolia-drop-before","magnolia-drop-after");
   continue;
  }
  if(!handle){
   handle=doc.createElement("button");
   handle.type="button";
   handle.className="magnolia-section-handle";
   handle.textContent="↕ POMJERI";
   handle.title="Povuci ovu sekciju na novo mjesto";
   handle.setAttribute("aria-label","Povuci sekciju "+(VISUAL_SECTION_NAMES[key]||key));
   handle.draggable=true;
   handle.addEventListener("dragstart",event=>{
    if(!visualEditEnabled){event.preventDefault();return;}
    visualDraggedSection=key;
    event.dataTransfer?.setData("text/plain",key);
    if(event.dataTransfer)event.dataTransfer.effectAllowed="move";
    section.classList.add("magnolia-dragging");
    visualPanelShow({kind:"section",label:VISUAL_SECTION_NAMES[key]||key,sectionKey:key});
    visualMessage("Povuci sekciju na željeno mjesto i pusti je iznad ili ispod druge sekcije.");
   });
   handle.addEventListener("dragend",()=>{
    doc.querySelectorAll(".magnolia-dragging,.magnolia-drop-before,.magnolia-drop-after").forEach(el=>el.classList.remove("magnolia-dragging","magnolia-drop-before","magnolia-drop-after"));
    visualDraggedSection=null;
   });
   section.prepend(handle);
  }
  if(section.dataset.magnoliaDragBound!=="1"){
   section.dataset.magnoliaDragBound="1";
   section.addEventListener("dragover",event=>{
    if(!visualEditEnabled)return;
    const fromKey=visualDraggedSection;
    if(!fromKey||fromKey===key)return;
    event.preventDefault();
    if(event.dataTransfer)event.dataTransfer.dropEffect="move";
    doc.querySelectorAll(".magnolia-drop-before,.magnolia-drop-after").forEach(el=>el.classList.remove("magnolia-drop-before","magnolia-drop-after"));
    const rect=section.getBoundingClientRect(),after=event.clientY>rect.top+rect.height/2;
    section.dataset.magnoliaDropSide=after?"after":"before";
    section.classList.add(after?"magnolia-drop-after":"magnolia-drop-before");
   });
   section.addEventListener("dragleave",event=>{
    if(section.contains(event.relatedTarget))return;
    section.classList.remove("magnolia-drop-before","magnolia-drop-after");
   });
   section.addEventListener("drop",event=>{
    if(!visualEditEnabled)return;
    const fromKey=visualDraggedSection||event.dataTransfer?.getData("text/plain");
    if(!fromKey||fromKey===key)return;
    event.preventDefault();
    const after=section.dataset.magnoliaDropSide==="after";
    doc.querySelectorAll(".magnolia-dragging,.magnolia-drop-before,.magnolia-drop-after").forEach(el=>el.classList.remove("magnolia-dragging","magnolia-drop-before","magnolia-drop-after"));
    reorderVisualSections(fromKey,key,after);
   });
  }
 }
}
function applyVisualMode(){
 const doc=visualFrame?.contentDocument;
 if(!doc?.body)return;
 doc.body.classList.toggle("magnolija-edit-mode",visualEditEnabled);
 if(!visualEditEnabled)doc.querySelectorAll("[contenteditable=true]").forEach(el=>el.removeAttribute("contenteditable"));
 syncVisualSectionHandles(doc);
 let banner=doc.getElementById("magnolija-edit-banner");
 if(visualEditEnabled&&!banner){
  banner=doc.createElement("div");banner.id="magnolija-edit-banner";
  banner.textContent="REŽIM UREĐIVANJA AKTIVAN  ·  Klikni na tekst, fotografiju ili karticu proizvoda";
  doc.body.prepend(banner);
 }
 if(banner)banner.hidden=!visualEditEnabled;
}
function installVisualEditor(){
 try{
  const doc=visualFrame.contentDocument;
  if(!doc||!doc.body)return;
  let style=doc.getElementById("magnolija-visual-editor-style");
  if(!style){
   style=doc.createElement("style");style.id="magnolija-visual-editor-style";
   style.textContent=`
    #magnolija-edit-banner{position:fixed!important;z-index:2147483647!important;top:0!important;left:0!important;right:0!important;padding:12px 18px!important;background:#29392e!important;color:#fff!important;text-align:center!important;font:700 12px/1.4 Arial,sans-serif!important;letter-spacing:.08em!important;box-shadow:0 3px 14px #0003!important;pointer-events:none!important}
    body.magnolija-edit-mode{padding-top:42px!important}
    body.magnolija-edit-mode [id],body.magnolija-edit-mode .product-card,body.magnolija-edit-mode img{cursor:crosshair!important;outline:2px dashed #d49aa0!important;outline-offset:2px!important;transition:outline .12s,box-shadow .12s,background-color .12s!important}
    body.magnolija-edit-mode [id]:hover,body.magnolija-edit-mode .product-card:hover,body.magnolija-edit-mode img:hover{outline:3px solid #d05c70!important;outline-offset:2px!important;box-shadow:0 0 0 5px #d05c7033!important;background-color:#fff4f5!important}
    body.magnolija-edit-mode .magnolija-edit-selected{outline:4px solid #d05c70!important;outline-offset:3px!important;box-shadow:0 0 0 7px #d05c7044!important}
    body.magnolija-edit-mode .product-card{cursor:pointer!important}
    body.magnolija-edit-mode [data-magnolia-section]{outline:2px dashed #b4a58f!important;outline-offset:-3px!important;cursor:crosshair!important}
    body.magnolija-edit-mode [data-magnolia-section]:hover{outline:3px solid #c78c8c!important;outline-offset:-4px!important}
    body.magnolija-edit-mode [contenteditable="true"]{outline:3px solid #b76f78!important;outline-offset:3px!important;cursor:text!important}
    body.magnolija-edit-mode [data-magnolia-section]{position:relative!important}
    body.magnolija-edit-mode .magnolia-section-handle{position:absolute!important;z-index:2147483000!important;top:12px!important;right:12px!important;border:1px solid #b9a99a!important;border-radius:3px!important;background:#29392e!important;color:#fff!important;padding:9px 12px!important;font:700 10px/1 Arial,sans-serif!important;letter-spacing:.08em!important;cursor:grab!important;box-shadow:0 2px 9px #0002!important;outline:none!important}
    body.magnolija-edit-mode .magnolia-section-handle:active{cursor:grabbing!important}
    body.magnolija-edit-mode .magnolia-dragging{opacity:.55!important}
    body.magnolija-edit-mode .magnolia-drop-before{box-shadow:inset 0 7px 0 #bd7880!important}
    body.magnolija-edit-mode .magnolia-drop-after{box-shadow:inset 0 -7px 0 #bd7880!important}
   `;
   doc.head.append(style);
  }
  const visualSections={hero:".hero",intro:".intro",localSeoCopy:".local-seo-copy",products:".products-section",giftHighlights:".gift-highlights-section",banner:".banner",collections:".collections-section",reviews:".reviews-section"};
  for(const [key,selector] of Object.entries(visualSections)){
   const section=doc.querySelector(selector);
   if(section)section.dataset.magnoliaSection=key;
  }
  applyVisualMode();
  if(doc.body.dataset.visualBound==="1")return;
  doc.body.dataset.visualBound="1";
  doc.addEventListener("click",event=>{
   if(!visualEditEnabled)return;
   const target=event.target;
   const product=target.closest("[data-product-id]");
   event.preventDefault();event.stopPropagation();
   doc.querySelectorAll(".magnolija-edit-selected").forEach(el=>el.classList.remove("magnolija-edit-selected"));
   if(product){
    product.classList.add("magnolija-edit-selected");
    const id=product.dataset.productId,p=(state.data.products||[]).find(x=>x.id===id);
    if(p){visualPanelShow({kind:"product",label:"Proizvod: "+p.name,productId:id});visualMessage("Odabran proizvod: "+p.name);}
    return;
   }
   const image=target.closest("img");
   if(image){
    image.classList.add("magnolija-edit-selected");
    if(image.id==="heroImage"&&state.data.content){visualPanelShow({kind:"image",label:"Glavna animirana fotografija naslovnice (GIF)",resource:"content",key:"heroImage"});return;}
    if(image.closest(".brand")&&state.data.settings){visualPanelShow({kind:"image",label:"Logo trgovine",resource:"settings",key:"logo"});return;}
    const collectionCard=image.closest("[data-collection-card]");
    if(collectionCard&&Array.isArray(state.data.collections)){
     const collectionIndex=state.data.collections.findIndex(item=>item.id===collectionCard.dataset.collectionCard);
     if(collectionIndex>=0){visualPanelShow({kind:"image",label:"Fotografija kolekcije: "+(state.data.collections[collectionIndex].title||"Kolekcija"),resource:"collections",key:collectionIndex});return;}
    }
    const galleryCard=image.closest(".gallery-card");
    if(galleryCard&&Array.isArray(state.data.gallery)){
     const displayedUrl=image.currentSrc||image.src;
     const index=state.data.gallery.findIndex(item=>{try{return new URL(item.image,location.origin).href===displayedUrl;}catch{return item.image===image.getAttribute("src");}});
     if(index>=0&&state.data.gallery[index]){visualPanelShow({kind:"image",label:"Fotografija galerije "+(index+1),resource:"gallery",key:index});return;}
    }
    visualPanelEmpty();visualMessage("Fotografije proizvoda mijenjaju se klikom na karticu proizvoda. Ostale fotografije uređuju se kroz biblioteku medija.");return;
   }
   const editable=target.closest("[data-magnolia-content]");
   if(editable){
    const key=editable.dataset.magnoliaContent;
    const pagePath=$("previewPage")?.value||"/";
    editable.classList.add("magnolija-edit-selected");
    editable.contentEditable="true";
    try{editable.focus({preventScroll:true});}catch{editable.focus();}
    visualPanelShow({kind:"text",label:"Sadržaj stranice: "+key,resource:"pageContent",key,text:editable.textContent.trim(),previewElement:editable});
    visualCurrent.pagePath=pagePath;
    visualMessage("Odabran sadržaj stranice. Izmjene će se sačuvati samo za ovu stranicu.");
    return;
   }
   const el=target.closest("[id]");
   if(el){
    const key=el.id;
    let resource=null;
    if(Object.prototype.hasOwnProperty.call(state.data.content||{},key))resource="content";
    else if(Object.prototype.hasOwnProperty.call(state.data.settings||{},key))resource="settings";
    else if(Object.prototype.hasOwnProperty.call(state.data.pages||{},key))resource="pages";
    if(resource){
     el.classList.add("magnolija-edit-selected");
     el.contentEditable="true";
     try{el.focus({preventScroll:true});}catch{el.focus();}
     visualPanelShow({kind:"text",label:labels[key]||key,resource,key,text:el.textContent.trim(),previewElement:el});
     visualMessage("Odabran tekst: "+(labels[key]||key)+" — možeš pisa­ti direktno u pregledu.");
     return;
    }
   }
   const section=target.closest("[data-magnolia-section]");
   if(section){
    section.classList.add("magnolija-edit-selected");
    const key=section.dataset.magnoliaSection;
    visualPanelShow({kind:"section",label:VISUAL_SECTION_NAMES[key]||key,sectionKey:key});
    visualMessage("Odabrana sekcija: "+(VISUAL_SECTION_NAMES[key]||key)+".");
    return;
   }
   visualPanelEmpty();
  },true);
  doc.addEventListener("input",event=>{
   if(!visualEditEnabled||!visualCurrent||visualCurrent.kind!=="text")return;
   if(event.target===visualCurrent.previewElement)$("visualText").value=event.target.textContent||"";
  },true);
 }catch(error){visualMessage("Pregled nije dostupan za vizuelno uređivanje. Osvježi prikaz.");}
}
visualFrame?.addEventListener("load",installVisualEditor);
$("toggleVisualEdit")?.addEventListener("click",()=>{
 visualEditEnabled=!visualEditEnabled;
 $("toggleVisualEdit").textContent=visualEditEnabled?"Završi uređivanje":"Uključi uređivanje";
 $("toggleVisualEdit").classList.toggle("secondary",visualEditEnabled);
 applyVisualMode();
 visualMessage(visualEditEnabled?"Režim uključen — klikni na element koji želiš urediti.":"Režim uređivanja je isključen.");
 if(!visualEditEnabled)visualPanelEmpty();
});
$("saveVisualText")?.addEventListener("click",async()=>{
 if(!visualCurrent||visualCurrent.kind!=="text")return;
 const {resource,key}=visualCurrent;
 const value=visualCurrent.previewElement?(visualCurrent.previewElement.textContent||"").trim():$("visualText").value;
 const next=resource==="pageContent"?{...(state.data.pageContent||{}),[visualCurrent.pagePath||"/"]:{...((state.data.pageContent||{})[visualCurrent.pagePath||"/"]||{}),[key]:value}}:{...state.data[resource],[key]:value};
 try{await api(resource,"PUT",next);state.data[resource]=next;visualMessage("Tekst je sačuvan.");showStatus("Tekst je uspješno ažuriran.");await loadVisualPreview();}
 catch(error){showStatus(error.message,true);}
});
$("visualImageFile")?.addEventListener("change",async event=>{
 const file=event.target.files?.[0];if(!file||!visualCurrent||visualCurrent.kind!=="image")return;
 try{
  const url=await uploadImage(file),{resource,key}=visualCurrent;
  let next;
  if(resource==="gallery"||resource==="collections"){
   next=[...(state.data[resource]||[])];
   next[Number(key)]={...next[Number(key)],image:url};
  }else next={...state.data[resource],[key]:url};
  await api(resource,"PUT",next);state.data[resource]=next;visualMessage("Fotografija je sačuvana.");showStatus("Fotografija je uspješno promijenjena.");await loadVisualPreview();
 }
 catch(error){showStatus(error.message,true);}
});
$("saveVisualImageUrl")?.addEventListener("click",async()=>{
 if(!visualCurrent||visualCurrent.kind!=="image")return;
 const raw=$("visualImageUrl")?.value.trim()||"";
 let parsed;
 try{parsed=new URL(raw,location.origin);}catch{showStatus("Unesite ispravan link fotografije.",true);return;}
 if(!["https:","http:"].includes(parsed.protocol)){showStatus("Link mora počinjati sa HTTPS ili HTTP.",true);return;}
 const url=raw.startsWith("/")?raw:parsed.href,{resource,key}=visualCurrent;
 let next;
 if(resource==="gallery"||resource==="collections"){
  next=[...(state.data[resource]||[])];
  next[Number(key)]={...next[Number(key)],image:url};
 }else next={...state.data[resource],[key]:url};
 try{await api(resource,"PUT",next);state.data[resource]=next;showStatus("Link fotografije je sačuvan.");visualMessage("Fotografija / animacija je ažurirana.");await loadVisualPreview();}
 catch(error){showStatus(error.message,true);}
});
$("editVisualProduct")?.addEventListener("click",()=>{
 if(!visualCurrent?.productId)return;
 const id=visualCurrent.productId;switchTab("products");productForm(id);
});



/* MAGNOLIJA PHOTO STUDIO — browser-side cutout + reusable studio scene */
(()=>{
 const canvas=$("studioCanvas"),fileInput=$("studioFile"),cameraInput=$("studioCamera");
 if(!canvas||!fileInput||!cameraInput)return;
 const ctx=canvas.getContext("2d",{alpha:false});
 const state={image:null,file:null,cutout:null,scale:100,x:0,y:0,shadow:55,background:"sand",busy:false,segmenter:null};
 const status=$("studioStatus"),modelStatus=$("studioModelStatus"),removeBtn=$("studioRemoveBg"),restoreBtn=$("studioRestoreOriginal"),save=$("studioSaveMedia"),create=$("studioCreateProduct");
 const setStatus=(el,message,error=false)=>{if(!el)return;el.textContent=message;el.classList.toggle("error",error);};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function drawScene(){
  const w=canvas.width,h=canvas.height,tableY=1030;
  const palettes={
   sand:{top:"#eee4da",mid:"#e8d9cc",bottom:"#cbb8a7",table:"#d4c2b1",edge:"#bda894",light:"#fffaf3",grain:"stone"},
   ivory:{top:"#f6f1e9",mid:"#eee8de",bottom:"#ddd2c4",table:"#e4d9cc",edge:"#cbbdac",light:"#ffffff",grain:"stone"},
   rose:{top:"#f3e5e2",mid:"#ead8d4",bottom:"#d7bdb8",table:"#ddc9c2",edge:"#c5aaa2",light:"#fff7f3",grain:"stone"},
   sage:{top:"#e4e9df",mid:"#d4ddcf",bottom:"#b8c5b3",table:"#c9d0c2",edge:"#aab5a2",light:"#f8fff5",grain:"stone"},
   mocha:{top:"#d8c8b8",mid:"#c5b09d",bottom:"#9d8775",table:"#b59c88",edge:"#8f7765",light:"#f8eee2",grain:"stone"},
   charcoal:{top:"#555750",mid:"#41443f",bottom:"#292d29",table:"#343a35",edge:"#202622",light:"#b9c0b3",grain:"dark"},
   marble:{top:"#f1f0ec",mid:"#e6e4df",bottom:"#d4d1ca",table:"#e9e7e1",edge:"#c8c5bd",light:"#ffffff",grain:"marble"},
   lilac:{top:"#eee8f1",mid:"#e1d7e8",bottom:"#cbbbd5",table:"#d8ccdf",edge:"#bbaac7",light:"#fffaff",grain:"stone"}
  };
  const p=palettes[state.background]||palettes.sand;
  const wall=ctx.createLinearGradient(0,0,0,tableY);
  wall.addColorStop(0,p.top);wall.addColorStop(.68,p.mid);wall.addColorStop(1,p.bottom);
  ctx.fillStyle=wall;ctx.fillRect(0,0,w,h);
  const glow=ctx.createRadialGradient(w*.5,h*.34,30,w*.5,h*.34,850);
  glow.addColorStop(0,p.light+"cc");glow.addColorStop(1,p.light+"00");
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,tableY);
  // Fine, restrained plaster texture.
  for(let i=0;i<150;i++){
   const x=(i*197+31)%w,y=(i*311+71)%tableY;
   ctx.fillStyle=i%2?"rgba(255,255,255,.055)":"rgba(108,83,66,.025)";
   ctx.fillRect(x,y,1+(i%3),1);
  }
  // Wall/table transition and tabletop.
  ctx.fillStyle="rgba(85,65,52,.10)";ctx.fillRect(0,tableY-4,w,5);
  const table=ctx.createLinearGradient(0,tableY,0,h);
  table.addColorStop(0,p.table);table.addColorStop(1,p.edge);
  ctx.fillStyle=table;ctx.fillRect(0,tableY,w,h-tableY);
  ctx.strokeStyle="rgba(255,255,255,.22)";ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(0,tableY+8);ctx.lineTo(w,tableY+8);ctx.stroke();
  // Subtle surface finish varies by selected studio scene.
  if(p.grain==="marble"){
   for(let i=0;i<24;i++){
    const x=(i*181+37)%w,y=tableY+24+((i*83)%420);
    ctx.strokeStyle=i%3?"rgba(120,119,112,.10)":"rgba(255,255,255,.42)";
    ctx.lineWidth=i%4===0?2:1;ctx.beginPath();ctx.moveTo(x,y);
    ctx.bezierCurveTo(x+55,y-18,x+85,y+22,x+150,y-4);ctx.stroke();
   }
  }else{
   for(let i=0;i<38;i++){
    const x=(i*173+22)%w,y=tableY+30+((i*97)%420);
    ctx.strokeStyle=p.grain==="dark"?(i%2?"rgba(255,255,255,.07)":"rgba(0,0,0,.10)"):(i%2?"rgba(255,255,255,.10)":"rgba(107,83,67,.055)");
    ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+45,y-5,x+80,y+8,x+125,y+2);ctx.stroke();
   }
  }
  // Small, restrained Magnolija wall mark.
  ctx.save();ctx.globalAlpha=.82;ctx.fillStyle="rgba(41,57,46,.90)";
  ctx.beginPath();ctx.arc(w/2,190,39,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#f8f3ee";ctx.font='italic 48px "Playfair Display",Georgia,serif';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("M",w/2,188);
  ctx.restore();
 }
 function draw(){
  const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);drawScene();
  const subject=state.cutout||state.image;
  if(subject){
   const iw=subject.width,ih=subject.height;
   const fit=Math.min((w*.84)/iw,(h*.72)/ih)*(state.scale/100);
   const dw=iw*fit,dh=ih*fit;
   const dx=(w-dw)/2+(state.x/100)*w,dy=800-dh*.48+(state.y/100)*h;
   // Natural tabletop contact shadow, then soft cutout shadow.
   ctx.save();ctx.globalAlpha=.18+(state.shadow/100)*.18;ctx.fillStyle="#554238";
   ctx.filter="blur("+(12+state.shadow*.42)+"px)";
   ctx.beginPath();ctx.ellipse(w/2+state.x*w/100,1085,Math.max(95,dw*.31),Math.max(18,dw*.055),0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();
   if(state.cutout&&state.shadow>0){ctx.shadowColor="rgba(58,43,34,"+(state.shadow/100*.34)+")";ctx.shadowBlur=10+state.shadow*.42;ctx.shadowOffsetY=12;}
   ctx.drawImage(subject,dx,dy,dw,dh);ctx.restore();
  }
  const hasImage=!!state.image,hasCutout=!!state.cutout,canProcess=hasImage&&!state.busy;
  if(removeBtn)removeBtn.disabled=!canProcess||hasCutout;
  if(restoreBtn)restoreBtn.disabled=!canProcess||!hasCutout;
  if(save)save.disabled=!hasCutout||state.busy;
  if(create)create.disabled=!hasCutout||state.busy;
 }
 function setImage(file){
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){setStatus(status,"Odaberi JPG, PNG ili WEBP fotografiju.",true);return;}
  if(state.image?.src)URL.revokeObjectURL(state.image.src);
  state.cutout=null;state.file=file;
  const img=new Image();
  img.onload=()=>{state.image=img;$("studioEmpty").hidden=true;if(removeBtn)removeBtn.disabled=false;setStatus(status,"Fotografija je spremna. Klikni na „Automatski izdvoji buket“.");setStatus(modelStatus,"Model će se preuzeti pri prvom pokretanju.");draw();};
  img.onerror=()=>setStatus(status,"Fotografiju nije moguće otvoriti.",true);
  img.src=URL.createObjectURL(file);
 }
 fileInput.addEventListener("change",()=>{setImage(fileInput.files?.[0]);fileInput.value="";});
 cameraInput.addEventListener("change",()=>{setImage(cameraInput.files?.[0]);cameraInput.value="";});
 async function loadSegmenter(){
  if(state.segmenter)return state.segmenter;
  setStatus(modelStatus,"Preuzimam model za izdvajanje buketa. Prvo preuzimanje je veće i može potrajati…");
  const module=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2");
  module.env.allowLocalModels=false;
  module.env.useBrowserCache=true;
  const progress_callback=event=>{
   if(event.status==="progress"&&Number.isFinite(event.progress)){
    const pct=Math.round(event.progress);
    setStatus(modelStatus,"Preuzimanje modela: "+pct+"%");
    const bar=$("studioProgressBar");if(bar)bar.style.width=pct+"%";
    $("studioProgress").hidden=false;
   }else if(event.status==="done"){
    const bar=$("studioProgressBar");if(bar)bar.style.width="100%";
   }
  };
  state.segmenter=await module.pipeline("image-segmentation","onnx-community/BiRefNet_lite-ONNX",{
   progress_callback,
   device:"wasm"
  });
  $("studioProgress").hidden=true;
  setStatus(modelStatus,"Model je spreman. Obrada se izvršava lokalno u pregledniku.");
  return state.segmenter;
 }
 async function makeTransparentCutout(mask){
  const w=state.image.naturalWidth||state.image.width,h=state.image.naturalHeight||state.image.height;
  if(!mask?.data||!mask.width||!mask.height)throw new Error("Model nije vratio ispravnu masku fotografije.");
  const maskCanvas=document.createElement("canvas");maskCanvas.width=mask.width;maskCanvas.height=mask.height;
  const mc=maskCanvas.getContext("2d");
  const pixels=mc.createImageData(mask.width,mask.height),src=mask.data,channels=mask.channels||1;
  if(src.length!==mask.width*mask.height*channels)throw new Error("Maska fotografije ima neočekivan format.");
  for(let i=0,p=0;i<src.length;i+=channels,p+=4){
   let raw=channels===1?src[i]:Math.max(src[i],src[i+1],src[i+2]);
   if(!Number.isFinite(raw))raw=0;
   const alpha=raw<=1?Math.round(raw*255):Math.round(raw);
   pixels.data[p]=255;pixels.data[p+1]=255;pixels.data[p+2]=255;pixels.data[p+3]=clamp(alpha,0,255);
  }
  mc.putImageData(pixels,0,0);
  const cut=document.createElement("canvas");cut.width=w;cut.height=h;
  const cc=cut.getContext("2d",{willReadFrequently:false});
  cc.drawImage(state.image,0,0,w,h);
  cc.globalCompositeOperation="destination-in";
  cc.drawImage(maskCanvas,0,0,w,h);
  cc.globalCompositeOperation="source-over";
  return cut;
 }
 removeBtn?.addEventListener("click",async()=>{
  if(!state.image||state.busy)return;
  state.busy=true;draw();removeBtn.disabled=true;
  try{
   setStatus(status,"Pripremam fotografiju za izdvajanje…");
   const segmenter=await loadSegmenter();
   const module=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2");
   const source=await module.RawImage.fromURL(state.image.src);
   setStatus(status,"AI prepoznaje buket i odvaja ga od pozadine…");
   const result=await segmenter(source,{threshold:0.15,mask_threshold:0.5});
   const candidates=(Array.isArray(result)?result:[result]).flat().filter(item=>item?.mask?.data);
   if(!candidates.length)throw new Error("Model nije pronašao objekat za izdvajanje. Probaj fotografiju na kojoj se buket jasno razlikuje od pozadine.");
   const best=candidates.sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0))[0];
   state.cutout=await makeTransparentCutout(best.mask);
   setStatus(status,"Buket je izdvojen. Sada možeš promijeniti pozadinu, veličinu i položaj.");
  }catch(error){
   console.error("Magnolija background removal",error);
   const message=error?.message||String(error)||"nepoznata greška";
   setStatus(status,"Izdvajanje nije uspjelo: "+message,true);
   setStatus(modelStatus,"Ako se model ne može preuzeti, provjeri internet i ponovi pokušaj. Model se čuva u pregledniku nakon prvog preuzimanja.",true);
  }finally{
   state.busy=false;$("studioProgress").hidden=true;draw();
  }
 });
 restoreBtn?.addEventListener("click",()=>{state.cutout=null;draw();setStatus(status,"Vraćena je originalna fotografija.");});
 $("studioBackground")?.addEventListener("change",e=>{state.background=e.target.value;draw();});
 const bind=(id,key,out,suffix)=>$(id)?.addEventListener("input",e=>{state[key]=Number(e.target.value);$(out).textContent=e.target.value+suffix;draw();});
 bind("studioScale","scale","studioScaleValue","%");
 bind("studioX","x","studioXValue","%");
 bind("studioY","y","studioYValue","%");
 bind("studioShadow","shadow","studioShadowValue","%");
 $("studioReset")?.addEventListener("click",()=>{
  Object.assign(state,{scale:100,x:0,y:0,shadow:55,background:"sand"});
  for(const [id,value] of [["studioScale",100],["studioX",0],["studioY",0],["studioShadow",55]])$(id).value=value;
  $("studioScaleValue").textContent="100%";$("studioXValue").textContent="0%";$("studioYValue").textContent="0%";$("studioShadowValue").textContent="55%";$("studioBackground").value="sand";draw();
 });
 function outputFile(){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(new File([blob],"magnolija-"+Date.now()+".webp",{type:"image/webp",lastModified:Date.now()})):reject(new Error("Nije moguće pripremiti fotografiju.")),"image/webp",.92));
 }
 async function upload(){
  if(!state.image||!state.file)throw new Error("Prvo odaberite fotografiju.");
  if(!state.cutout)throw new Error("Prvo klikni na „Automatski izdvoji buket“ i sačekaj da se ukloni pozadina.");
  state.busy=true;draw();setStatus(status,"Pripremam i spremam fotografiju…");
  try{const file=await outputFile();if(file.size>500*1024)throw new Error("Gotova fotografija je veća od 500 KB. Smanji veličinu buketa ili probaj ponovo.");const url=await uploadImage(file);setStatus(status,"Fotografija je uspješno spremljena u biblioteku.");return url;}
  finally{state.busy=false;draw();}
 }
 save?.addEventListener("click",async()=>{try{await upload();}catch(e){setStatus(status,e.message,true);}});
 create?.addEventListener("click",async()=>{
  try{
   const url=await upload();
   const seed={id:"",sku:"",name:"",category:"Buketi",description:"",price:0,image:url,imageAlt:state.file?.name||"Cvjetni aranžman",featured:false,available:true,sortOrder:99,stockQty:null,lowStockThreshold:2};
   switchTab("products");requestAnimationFrame(()=>productForm(null,seed));setStatus(status,"Fotografija je prenesena u novi artikal. Dopuni podatke i sačuvaj proizvod.");
  }catch(e){setStatus(status,e.message,true);}
 });
 draw();
})();
