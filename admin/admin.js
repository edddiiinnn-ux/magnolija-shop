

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
 return "\uFEFF"+rows.map(row=>row.map(quote).join(";")).join("\r\ function drawScene(){
  const w=canvas.width,h=canvas.height,tableY=1030;
  const palettes={
   sand:{top:"#eee5d9",mid:"#e5d7c8",bottom:"#cbb8a5",table:"#d6c3b0",edge:"#b9a38e",light:"#fffaf1",grain:"stone",arch:"rgba(255,250,241,.24)",ink:"#405044"},
   ivory:{top:"#f8f5ee",mid:"#eee9df",bottom:"#ddd3c5",table:"#e7ddcf",edge:"#c9bca9",light:"#ffffff",grain:"stone",arch:"rgba(255,255,255,.42)",ink:"#526052"},
   rose:{top:"#f3e7e3",mid:"#ead9d4",bottom:"#d7beb8",table:"#dfcbc5",edge:"#c4aaa2",light:"#fff8f5",grain:"stone",arch:"rgba(255,248,245,.30)",ink:"#75565a"},
   sage:{top:"#e8ece3",mid:"#d6dfd1",bottom:"#b8c6b5",table:"#cbd4c5",edge:"#aab7a3",light:"#fafff6",grain:"stone",arch:"rgba(250,255,246,.30)",ink:"#405548"},
   mocha:{top:"#ded0c1",mid:"#c9b6a4",bottom:"#9f8977",table:"#b9a18c",edge:"#8d7664",light:"#f9eee2",grain:"stone",arch:"rgba(255,245,231,.20)",ink:"#473b32"},
   charcoal:{top:"#555b53",mid:"#414840",bottom:"#292f2b",table:"#394039",edge:"#202823",light:"#c4cbbd",grain:"dark",arch:"rgba(238,232,215,.15)",ink:"#f0e6d4"},
   marble:{top:"#f4f3ef",mid:"#e8e6e0",bottom:"#d3d0c8",table:"#ebe9e3",edge:"#c7c3ba",light:"#ffffff",grain:"marble",arch:"rgba(255,255,255,.52)",ink:"#586257"},
   lilac:{top:"#f0ebf2",mid:"#e3dbe9",bottom:"#cbbdd5",table:"#d9cfe0",edge:"#b9a9c6",light:"#fffaff",grain:"stone",arch:"rgba(255,250,255,.34)",ink:"#5c4e65"},
   linen:{top:"#e9e2d6",mid:"#ded4c5",bottom:"#c7b9a5",table:"#d7c9b6",edge:"#b5a58f",light:"#fff9ed",grain:"linen",arch:"rgba(255,249,237,.26)",ink:"#4e5145"},
   champagne:{top:"#f0e5d2",mid:"#e5d5bb",bottom:"#cbb48f",table:"#d9c7a7",edge:"#b9a17d",light:"#fff8e9",grain:"stone",arch:"rgba(255,250,235,.36)",ink:"#65533a"},
   forest:{top:"#526457",mid:"#3e5145",bottom:"#293b31",table:"#3d4c40",edge:"#26352b",light:"#b8c6b4",grain:"dark",arch:"rgba(244,237,217,.14)",ink:"#f3ead8"},
   terracotta:{top:"#eadbd0",mid:"#d9c2b1",bottom:"#b98e78",table:"#c9a58f",edge:"#a77d68",light:"#fff4e9",grain:"stone",arch:"rgba(255,246,236,.25)",ink:"#62483d"}
  };
  const p=palettes[state.background]||palettes.sand;
  const wall=ctx.createLinearGradient(0,0,0,tableY);
  wall.addColorStop(0,p.top);wall.addColorStop(.68,p.mid);wall.addColorStop(1,p.bottom);
  ctx.fillStyle=wall;ctx.fillRect(0,0,w,h);
  const glow=ctx.createRadialGradient(w*.5,h*.34,25,w*.5,h*.34,900);
  glow.addColorStop(0,p.light+"cc");glow.addColorStop(1,p.light+"00");
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,tableY);
  // Architectural wall panel adds depth without distracting from the bouquet.
  ctx.save();ctx.strokeStyle=p.arch;ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(205,tableY-10);ctx.lineTo(205,500);ctx.quadraticCurveTo(205,280,600,280);ctx.quadraticCurveTo(995,280,995,500);ctx.lineTo(995,tableY-10);ctx.stroke();
  ctx.strokeStyle=p.arch;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(225,tableY-12);ctx.lineTo(225,510);ctx.quadraticCurveTo(225,305,600,305);ctx.quadraticCurveTo(975,305,975,510);ctx.lineTo(975,tableY-12);ctx.stroke();ctx.restore();
  for(let i=0;i<180;i++){const x=(i*197+31)%w,y=(i*311+71)%tableY;ctx.fillStyle=i%2?"rgba(255,255,255,.055)":"rgba(88,70,54,.026)";ctx.fillRect(x,y,1+(i%3),1);}
  ctx.fillStyle="rgba(74,58,45,.12)";ctx.fillRect(0,tableY-4,w,5);
  const table=ctx.createLinearGradient(0,tableY,0,h);table.addColorStop(0,p.table);table.addColorStop(1,p.edge);ctx.fillStyle=table;ctx.fillRect(0,tableY,w,h-tableY);
  ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,tableY+8);ctx.lineTo(w,tableY+8);ctx.stroke();
  for(let i=0;i<34;i++){const x=(i*181+37)%w,y=tableY+24+((i*83)%420);ctx.strokeStyle=p.grain==="marble"?"rgba(120,119,112,.10)":p.grain==="linen"?"rgba(255,255,255,.12)":p.grain==="dark"?"rgba(255,255,255,.055)":"rgba(107,83,67,.055)";ctx.lineWidth=i%4===0?2:1;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+55,y-18,x+85,y+22,x+150,y-4);ctx.stroke();}
  function flower(cx,cy,r,color,alpha=1){
   ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=Math.max(1.8,r*.035);ctx.lineCap="round";ctx.lineJoin="round";
   for(let k=0;k<8;k++){ctx.save();ctx.rotate(k*Math.PI/4);ctx.beginPath();ctx.moveTo(0,-r*.12);ctx.bezierCurveTo(-r*.43,-r*.40,-r*.36,-r*.94,0,-r);ctx.bezierCurveTo(r*.36,-r*.94,r*.43,-r*.40,0,-r*.12);ctx.stroke();ctx.restore();}
   ctx.beginPath();ctx.arc(0,0,r*.10,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.save();flower(w/2,145,34,p.ink,.84);ctx.fillStyle=p.ink;ctx.textAlign="center";ctx.textBaseline="middle";ctx.font='600 27px "Playfair Display",Georgia,serif';ctx.fillText("CVJEĆARA MAGNOLIJA",w/2,220);ctx.globalAlpha=.62;ctx.font='500 10px "DM Sans",sans-serif';ctx.fillText("FLOWER ATELIER  ·  TUZLA",w/2,248);ctx.restore();
 }
 function drawFrame(){
  const w=canvas.width,h=canvas.height,dark=["charcoal","forest"].includes(state.background);
  const ink=dark?"rgba(246,235,215,.76)":"rgba(91,75,58,.58)",accent=dark?"rgba(246,235,215,.36)":"rgba(160,127,91,.40)";
  ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(28,28,w-56,h-56);ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.strokeRect(39,39,w-78,h-78);
  const corners=[[52,52,1,1],[w-52,52,-1,1],[52,h-52,1,-1],[w-52,h-52,-1,-1]];
  for(const [x,y,sx,sy] of corners){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+sy*58);ctx.lineTo(x,y);ctx.lineTo(x+sx*58,y);ctx.stroke();ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+sx*9,y+sy*40);ctx.quadraticCurveTo(x+sx*22,y+sy*22,x+sx*40,y+sy*9);ctx.stroke();}
  function smallFlower(cx,cy){ctx.save();ctx.translate(cx,cy);ctx.strokeStyle=ink;ctx.lineWidth=1.3;for(let k=0;k<8;k++){ctx.save();ctx.rotate(k*Math.PI/4);ctx.beginPath();ctx.ellipse(0,-5,2.3,5,0,0,Math.PI*2);ctx.stroke();ctx.restore();}ctx.restore();}
  smallFlower(w/2,43);smallFlower(w/2,h-43);ctx.restore();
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
  drawFrame();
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


// Administratorska prijava i obnova sesije.
(()=>{
 const loginForm=$("loginForm"),setupForm=$("setupForm"),loginView=$("loginView"),appView=$("appView");
 const loginMessage=$("loginMessage"),setupMessage=$("setupMessage"),logout=$("logout");
 const emailInput=$("email"),passwordInput=$("password");
 const setMessage=(node,message,isError=false)=>{if(node){node.textContent=message;node.classList.toggle("error",!!isError);}};
 const showLogin=()=>{
  if(loginView)loginView.hidden=false;
  if(appView)appView.classList.add("hidden");
  if(logout)logout.classList.add("hidden");
 };
 const showApp=()=>{
  if(loginView)loginView.hidden=true;
  if(appView)appView.classList.remove("hidden");
  if(logout)logout.classList.remove("hidden");
 };
 async function loadAdminState(){
  try{
   const statusResponse=await fetch("/api/admin/status",{cache:"no-store",credentials:"same-origin"});
   const status=await statusResponse.json();
   if(!statusResponse.ok)throw new Error(status.error||"Nije moguće provjeriti status administracije.");
   const initialized=!!status.initialized;
   if(setupForm)setupForm.classList.toggle("hidden",initialized);
   if(loginForm)loginForm.classList.toggle("hidden",!initialized);
   if(!initialized){
    showLogin();
    setMessage(setupMessage,"Postavite administratorsku lozinku koristeći jednokratni aktivacijski kod.");
    return;
   }
   const token=sessionStorage.getItem("magnolija-admin-token");
   if(token){
    const verify=await fetch("/api/admin/account",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
    if(verify.ok){
     showApp();
     await loadAll();
     return;
    }
    sessionStorage.removeItem("magnolija-admin-token");
   }
   showLogin();
  }catch(error){
   showLogin();
   setMessage(loginMessage,"Greška pri povezivanju s administracijom: "+(error.message||error),true);
  }
 }
 loginForm?.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=loginForm.querySelector('button[type="submit"]');
  const email=String(emailInput?.value||"").trim();
  const password=String(passwordInput?.value||"");
  if(button)button.disabled=true;
  setMessage(loginMessage,"Provjeravam podatke za prijavu…");
  try{
   const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({email,password})});
   const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
   if(!response.ok)throw new Error(data.error||"Prijava nije uspjela ("+response.status+").");
   if(!data.token)throw new Error("Server nije izdao sigurnosnu sesiju.");
   sessionStorage.setItem("magnolija-admin-token",data.token);
   showApp();
   setMessage(loginMessage,"Prijava je uspješna.");
   await loadAll();
  }catch(error){
   sessionStorage.removeItem("magnolija-admin-token");
   showLogin();
   setMessage(loginMessage,error.message||"Prijava nije uspjela.",true);
  }finally{
   if(button)button.disabled=false;
  }
 });
 setupForm?.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=setupForm.querySelector('button[type="submit"]');
  const setupToken=String($("setupToken")?.value||"");
  const password=String($("setupPassword")?.value||"");
  if(button)button.disabled=true;
  setMessage(setupMessage,"Postavljam administratorsku lozinku…");
  try{
   const response=await fetch("/api/admin/setup",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({setupToken,password})});
   const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
   if(!response.ok)throw new Error(data.error||"Aktivacija nije uspjela ("+response.status+").");
   setupForm.reset();
   setupForm.classList.add("hidden");
   loginForm?.classList.remove("hidden");
   setMessage(loginMessage,"Lozinka je postavljena. Sada se prijavite.");
   if(emailInput)emailInput.focus();
  }catch(error){
   setMessage(setupMessage,error.message||"Aktivacija nije uspjela.",true);
  }finally{
   if(button)button.disabled=false;
  }
 });
 logout?.addEventListener("click",()=>{
  sessionStorage.removeItem("magnolija-admin-token");
  showLogin();
  if(passwordInput)passwordInput.value="";
  setMessage(loginMessage,"Uspješno ste se odjavili.");
 });
 loadAdminState();
})();
