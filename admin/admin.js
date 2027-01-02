import { resourceVersionHeaders, captureResourceVersions } from "./resource-versions.js?v=20261206-resource-cas-40";


const $ = (id) => document.getElementById(id);
const ADMIN_TOKEN_KEY = "magnolija-admin-token";
const readAdminToken = () => window.MagnoliaNative ? localStorage.getItem(ADMIN_TOKEN_KEY) : (localStorage.getItem(ADMIN_TOKEN_KEY) || sessionStorage.getItem(ADMIN_TOKEN_KEY));
const saveAdminToken = (token,remember=false) => { if(window.MagnoliaNative || remember){localStorage.setItem(ADMIN_TOKEN_KEY,token);sessionStorage.removeItem(ADMIN_TOKEN_KEY);}else{sessionStorage.setItem(ADMIN_TOKEN_KEY,token);localStorage.removeItem(ADMIN_TOKEN_KEY);} };
const clearAdminToken = () => { try{window.MagnoliaNative?.postMessage?.(JSON.stringify({type:"logout"}));}catch{} localStorage.removeItem(ADMIN_TOKEN_KEY); sessionStorage.removeItem(ADMIN_TOKEN_KEY); };
const resources = ["products","settings","content","pages","gallery","categories","layout","commerce","coupons","collections","reviews","marketingLeads","financeExpenses","utmCampaigns","seo","pageContent","seasonal"];
const state = { data:{}, orders:[], tab:"dashboard", search:"", filter:"all" };
window.MagnoliaAdminGetSnapshot = () => ({ resources: state.data, orders: state.orders });
window.MagnoliaAdminUpdateResource = (name,value) => { if(resources.includes(name))state.data[name]=value; };
window.MagnoliaAdminRefreshProducts = () => { renderProducts(); updateStats(); };
window.MagnoliaAdminDataReady = false;
window.MagnoliaStudioUpdateProductImage = async (productId,imageUrl,studioCutout=null,studioTransform=null,studioSource=null) => {
 const current=Array.isArray(state.data.products)?state.data.products:[];
 const index=current.findIndex(item=>String(item.id)===String(productId));
 if(index<0)throw new Error("Artikal više nije pronađen u katalogu. Osvježi administraciju i pokušaj ponovo.");
 if(!imageUrl||typeof imageUrl!=="string")throw new Error("Nova fotografija nije ispravno sačuvana.");
 const next=current.map((item,i)=>i===index?{...item,image:imageUrl,studioCutout:studioCutout||item.studioCutout||null,studioTransform:studioTransform||item.studioTransform||null,studioSource:studioSource||item.studioSource||null}:item);
 await api("products","PUT",next);
 state.data.products=next;
 renderProducts();
 updateStats();
 showStatus("Fotografija artikla „"+(next[index].name||productId)+"” uspješno je zamijenjena. Ostali podaci artikla su sačuvani.");
 return true;
};

let knownOrderIds=null,orderNotificationCount=0,orderPollTimer=null,visibilityPollBound=false,renderedAdminSections=new Set(),orderLoadPromise=null,orderSearchTimer=null,orderRenderLimit=50;
const newOrderIds=new Set();
let orderSoundEnabled=localStorage.getItem("magnolija-order-sound")==="on",orderSoundContext=null;
const DEFAULT_SETTINGS={googleAnalyticsId:"",googleSiteVerification:"",email:"cvjecaramagnolija2026@gmail.com",notificationEmail:"cvjecaramagnolija2026@gmail.com",registeredBusinessName:"Trgovinska radnja Cvjećara \"Magnolija\"",businessOwner:"Imamović Sedina",businessAddress:"Ismeta Mujezinovića 39, Tuzla",businessJib:"4312136900001",companyProfileUrl:"https://www.companywall.ba/firma/trgovinska-radnja-cvjecara-magnolija-vl-imamovic-sedina-tuzla/MMx6Nj05q",mapsUrl:"https://www.google.com/maps/place/Cvjecara+Magnolija/@44.5325081,18.7043986,17z/",deliveryPriceTuzla:7};

const labels = {
 shopName:"Naziv trgovine",tagline:"Slogan",logo:"Logo trgovine",phone:"Telefon",whatsapp:"WhatsApp broj",email:"Javna kontakt e-mail adresa",notificationEmail:"E-mail za obavijesti o narudžbama",address:"Adresa poslovnice",businessHours:"Radno vrijeme",registeredBusinessName:"Registrovani naziv poslovanja",businessOwner:"Vlasnik / nosilac djelatnosti",businessAddress:"Adresa poslovanja / sjedište",businessJib:"ID / JIB",companyProfileUrl:"Companywall profil poslovanja",mapsUrl:"Google Maps lokacija",shipping:"Stara cijena dostave (ne koristi se)",deliveryPriceTuzla:"Dostava Tuzla i Kalesija (KM)",freeShippingFrom:"Besplatna dostava od (KM)",delivery:"Područje dostave",facebook:"Facebook",instagram:"Instagram",tiktok:"TikTok",googleAnalyticsId:"Google Analytics 4 ID (G-…)",googleSiteVerification:"Google Search Console verifikacijski kod",
 announcement:"Gornja traka",heroEyebrow:"Mali naslov naslovnice",heroTitleFirst:"Glavni naslov – prvi red",heroTitleSecond:"Glavni naslov – drugi red",heroDescription:"Opis naslovnice",heroButton:"Tekst glavnog dugmeta",heroNote:"Napomena ispod dugmeta",heroImage:"Glavna fotografija",heroImageAlt:"Opis glavne fotografije",heroPhotoTag:"Natpis na fotografiji",introEyebrow:"O nama – mali naslov",introTitleFirst:"O nama – prvi red",introTitleSecond:"O nama – drugi red",introText:"O nama – tekst",productsEyebrow:"Ponuda – mali naslov",productsTitle:"Naslov ponude",productsSideText:"Dodatni tekst ponude",deliveryEyebrow:"Dostava – mali naslov",deliveryTitleFirst:"Dostava – prvi red",deliveryTitleSecond:"Dostava – drugi red",deliveryText:"Tekst o dostavi",deliveryButton:"Dugme dostave",footerTagline:"Slogan u podnožju",seoTitle:"SEO naslov",seoDescription:"SEO opis",aboutTitle:"O nama – naslov",aboutLead:"O nama – uvod",aboutStory:"Naša priča",aboutPromiseTitle:"Naše obećanje – naslov",aboutPromise:"Naše obećanje",aboutValuesTitle:"Naše vrijednosti – naslov",aboutValues:"Naše vrijednosti",deliveryTitle:"Dostava – naslov",deliveryLead:"Dostava – uvod",deliveryPriceTitle:"Cijena dostave – naslov",deliveryPriceText:"Cijena dostave – tekst",deliveryAreaTitle:"Područje dostave – naslov",deliveryAreaText:"Područje dostave – tekst",deliveryStepsTitle:"Kako naručiti – naslov",deliveryStepsText:"Kako naručiti – koraci",deliveryNote:"Napomena o dostavi",termsTitle:"Uslovi kupovine – naslov",termsLead:"Uslovi – uvod",termsOrdersTitle:"Narudžbe – naslov",termsOrdersText:"Narudžbe – tekst",termsPaymentTitle:"Plaćanje – naslov",termsPaymentText:"Plaćanje – tekst",termsDeliveryTitle:"Dostava – naslov",termsDeliveryText:"Dostava – tekst",termsChangesTitle:"Izmjene i otkazivanje – naslov",termsChangesText:"Izmjene i otkazivanje – tekst",termsContactTitle:"Kontakt – naslov",termsContactText:"Kontakt – tekst",galleryTitle:"Galerija – naslov",galleryLead:"Galerija – uvod",taglineEn:"Store tagline (English)",announcementEn:"Top announcement (English)",navProductsEn:"Navigation – shop (English)",navAboutEn:"Navigation – our story (English)",navDeliveryEn:"Navigation – delivery (English)",heroEyebrowEn:"Hero eyebrow (English)",heroTitleFirstEn:"Hero title – line 1 (English)",heroTitleSecondEn:"Hero title – line 2 (English)",heroDescriptionEn:"Hero description (English)",heroButtonEn:"Hero button (English)",heroNoteEn:"Hero note (English)",heroPhotoTagEn:"Hero image caption (English)",introEyebrowEn:"Intro eyebrow (English)",introTitleFirstEn:"Intro title – line 1 (English)",introTitleSecondEn:"Intro title – line 2 (English)",introTextEn:"Intro text (English)",productsEyebrowEn:"Products eyebrow (English)",productsTitleEn:"Products title (English)",productsSideTextEn:"Products intro text (English)",deliveryEyebrowEn:"Delivery eyebrow (English)",deliveryTitleFirstEn:"Delivery title – line 1 (English)",deliveryTitleSecondEn:"Delivery title – line 2 (English)",deliveryTextEn:"Delivery text (English)",deliveryButtonEn:"Delivery button (English)",footerTaglineEn:"Footer tagline (English)",seoTitleEn:"SEO title (English)",seoDescriptionEn:"SEO description (English)",aboutTitleEn:"About – title (English)",aboutLeadEn:"About – lead (English)",aboutStoryEn:"About – story (English)",aboutPromiseTitleEn:"About – promise title (English)",aboutPromiseEn:"About – promise (English)",aboutValuesTitleEn:"About – values title (English)",aboutValuesEn:"About – values (English)",deliveryTitleEn:"Delivery – title (English)",deliveryLeadEn:"Delivery – lead (English)",deliveryPriceTitleEn:"Delivery – price heading (English)",deliveryPriceTextEn:"Delivery – price text (English)",deliveryAreaTitleEn:"Delivery – area heading (English)",deliveryAreaTextEn:"Delivery – area text (English)",deliveryStepsTitleEn:"Delivery – steps heading (English)",deliveryStepsTextEn:"Delivery – steps text (English)",deliveryNoteEn:"Delivery – note (English)",termsTitleEn:"Terms – title (English)",termsLeadEn:"Terms – lead (English)",termsOrdersTitleEn:"Terms – orders heading (English)",termsOrdersTextEn:"Terms – orders text (English)",termsPaymentTitleEn:"Terms – payment heading (English)",termsPaymentTextEn:"Terms – payment text (English)",termsDeliveryTitleEn:"Terms – delivery heading (English)",termsDeliveryTextEn:"Terms – delivery text (English)",termsChangesTitleEn:"Terms – changes heading (English)",termsChangesTextEn:"Terms – changes text (English)",termsContactTitleEn:"Terms – contact heading (English)",termsContactTextEn:"Terms – contact text (English)",galleryTitleEn:"Gallery – title (English)",galleryLeadEn:"Gallery – introduction (English)"
};

function showStatus(message, error=false){ $("status").textContent=message; $("status").className="status show"+(error?" error":""); window.scrollTo({top:0,behavior:"smooth"}); }
function authHeaders(){const token=readAdminToken();return token?{Authorization:"Bearer "+token}:{};}
async function api(resource, method="GET", body=null){
 const response=await fetch("/api/admin?resource="+encodeURIComponent(resource),{method,headers:{"Content-Type":"application/json",...authHeaders(),...resourceVersionHeaders(resource,method,"admin")},body:body===null?undefined:JSON.stringify(body),credentials:"include"});
 captureResourceVersions(resource,response,method,"admin",resources);
 const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
 if(!response.ok) throw new Error(data.error||"Greška "+response.status);
 return data;
}

const DEFAULT_CONTENT_EN={
 announcementEn:"Carefully selected flowers · Delivery in Tuzla and Kalesija",navProductsEn:"Shop",navAboutEn:"Our story",navDeliveryEn:"Delivery",
 heroEyebrowEn:"FLOWERS FOR EVERY STORY",heroTitleFirstEn:"Small gestures.",heroTitleSecondEn:"Big emotions.",heroDescriptionEn:"A bouquet that brings a smile, an arrangement to remember, and details that make every moment special.",
 heroButtonEn:"Explore our collection",heroNoteEn:"Every arrangement is prepared with special care.",heroPhotoTagEn:"With love, Magnolija",
 introEyebrowEn:"WELCOME TO MAGNOLIJA",introTitleFirstEn:"Beauty is in",introTitleSecondEn:"the little details.",introTextEn:"From everyday gestures to life's most important moments — find a floral gift that says exactly what you want.",
 productsEyebrowEn:"SELECTED FOR YOU",productsTitleEn:"Our collection",productsSideTextEn:"Find your inspiration. We'll take care of the rest.",
 deliveryEyebrowEn:"A SMALL GESTURE, A BIG JOY",deliveryTitleFirstEn:"Send flowers",deliveryTitleSecondEn:"in Tuzla and Kalesija.",
 deliveryTextEn:"We currently deliver only in Tuzla and Kalesija. The delivery fee is 7 KM.",deliveryButtonEn:"Contact us",
 footerTaglineEn:"Flowers that speak for you.",seoTitleEn:"Cvjećara Magnolija | Flowers for special moments",seoDescriptionEn:"Carefully prepared bouquets, flower boxes and arrangements, with local delivery in Tuzla and Kalesija only."
};
const DEFAULT_PAGES_EN={
 aboutTitleEn:"The Magnolija Story",aboutLeadEn:"Flowers are our way of turning care, love and warm wishes into something beautiful you can give.",
 aboutStoryEn:"At Cvjećara Magnolija, we believe every flower carries a story. That is why we prepare every bouquet and arrangement with care, attention to detail and the wish to make your gift bring a genuine smile.",
 aboutPromiseTitleEn:"Our promise",aboutPromiseEn:"We carefully select our flowers, pay attention to every detail and strive to make each arrangement special. Have something particular in mind? Get in touch and we will be happy to create a gift together.",
 aboutValuesTitleEn:"What guides us",aboutValuesEn:"Attention to detail · Friendly service · Flowers for every meaningful moment",
 deliveryTitleEn:"Flower delivery",deliveryLeadEn:"Send flowers to someone special in Tuzla or Kalesija. Our delivery service is currently limited to these two areas.",
 deliveryPriceTitleEn:"Delivery price",deliveryPriceTextEn:"Delivery is currently available only in Tuzla and Kalesija. The delivery fee is 7 KM. We confirm the address and delivery time before fulfilment.",
 deliveryAreaTitleEn:"Delivery area",deliveryAreaTextEn:"We currently deliver only within Tuzla and Kalesija. Delivery to other cities and municipalities in Bosnia and Herzegovina is not available at this time.",
 deliveryStepsTitleEn:"How to order",deliveryStepsTextEn:"1. Choose your bouquet or arrangement. 2. Add it to your bag and enter the recipient's details. 3. Add a personal message if you wish. 4. Send your order via WhatsApp and wait for our confirmation.",
 deliveryNoteEn:"Delivery is arranged only within Tuzla and Kalesija after the order is confirmed. For urgent orders and special time requests, please contact us first.",
 termsTitleEn:"Terms of purchase",termsLeadEn:"Important information before placing your order.",
 termsOrdersTitleEn:"Orders and confirmation",termsOrdersTextEn:"An order submitted through the website is prepared as a WhatsApp message. It is considered accepted only after Cvjećara Magnolija confirms product availability, price and delivery time.",
 termsPaymentTitleEn:"Payment",termsPaymentTextEn:"Payment is cash on delivery or by bank transfer; transfers require manual verification. Card payments are unavailable.",
 termsDeliveryTitleEn:"Delivery and prices",termsDeliveryTextEn:"Delivery is currently available only in Tuzla and Kalesija and costs 7 KM. Delivery to other cities and municipalities is not available at this time. The delivery time is confirmed before fulfilment.",
 termsChangesTitleEn:"Changes and special requests",termsChangesTextEn:"To change or cancel an order, please contact us by phone or WhatsApp as soon as possible. Changes depend on whether preparation or delivery has already begun.",
 termsContactTitleEn:"Contact",termsContactTextEn:"For questions about orders, delivery or special requests, contact us on 062 149 150 or via WhatsApp.",
 galleryTitleEn:"Gallery",galleryLeadEn:"A little inspiration from our floral world."
};

window.renderGallery = function(){
 const box=$("galleryList");
 if(!box)return;
 const items=Array.isArray(state.data.gallery)?state.data.gallery:[];
 if(!items.length){
  box.innerHTML='<div class="empty">Galerija je trenutno prazna. Kliknite „Dodaj fotografiju“ da unesete prvu fotografiju.</div>';
 }else{
  box.innerHTML=items.map((item,index)=>{
   const src=String(item.image||item.url||item.src||"");
   const title=String(item.title||item.caption||item.alt||"Fotografija "+(index+1));
   return '<article class="gallery-admin-card" data-gallery-index="'+index+'">'+
    (src?'<img src="'+esc(src)+'" alt="'+esc(title)+'" loading="lazy">':'<div class="empty">Nema fotografije</div>')+
    '<div><strong>'+esc(title)+'</strong><p class="hint">'+(item.active===false?'Sakriveno sa web-stranice':'Prikazano na web-stranici')+'</p>'+
    '<button type="button" class="small-btn danger" data-gallery-delete="'+index+'">Ukloni</button></div></article>';
  }).join("");
 }
 box.querySelectorAll("[data-gallery-delete]").forEach(button=>button.addEventListener("click",async()=>{
  const index=Number(button.dataset.galleryDelete);
  const next=[...items];
  if(!Number.isInteger(index)||index<0||index>=next.length)return;
  if(!confirm("Ukloniti ovu fotografiju iz galerije?"))return;
  next.splice(index,1);
  button.disabled=true;
  try{await api("gallery","PUT",next);state.data.gallery=next;window.renderGallery();showStatus("Fotografija je uklonjena iz galerije.");}
  catch(error){button.disabled=false;showStatus(error.message,true);}
 }));
}
// renderGallery je već izložen kao window.renderGallery iznad.
$("newGallery")?.addEventListener("click",()=>{
 const button=$("newGallery");
 if(button?.disabled)return;
 const input=document.createElement("input");
 input.type="file";input.accept="image/jpeg,image/png,image/webp";
 input.onchange=async()=>{
  const file=input.files?.[0];if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){
   showStatus("Odaberite fotografiju u JPG, PNG ili WebP formatu.",true);return;
  }
  if(file.size>25*1024*1024){
   showStatus("Odabrana fotografija je veća od 25 MB. Odaberite manju fotografiju.",true);return;
  }
  const title=prompt("Unesite kratak naziv ili opis fotografije:","Naša cvjetna kreacija");
  if(title===null)return;
  if(button) {button.disabled=true;button.textContent="Obrada fotografije…";}
  let uploadedImage=null;
  try{
   showStatus("Optimiziram i učitavam fotografiju. Molimo sačekajte…");
   uploadedImage=await uploadImage(file);
   const current=Array.isArray(state.data.gallery)?state.data.gallery:[];
   const caption=title.trim()||"Cvjetni aranžman";
   const next=[...current,{id:"gallery-"+Date.now(),image:uploadedImage,alt:caption,title:caption,active:true,sortOrder:current.length+1}];
   await api("gallery","PUT",next);
   state.data.gallery=next;window.renderGallery();showStatus("Fotografija je uspješno dodana u galeriju.");
  }catch(error){
   showStatus((uploadedImage?"Fotografija je prenesena u biblioteku, ali nije dodana u galeriju. ":"")+ (error.message||"Fotografija nije sačuvana."),true);
  }finally{
   if(button){button.disabled=false;button.textContent="+ Dodaj fotografiju";}
  }
 };
 input.click();
});
 
async function loadAll(){
 // One authenticated bootstrap request replaces 16 separate API round-trips.
 // The Worker reads the independent D1 resources concurrently and returns the
 // same data shape used by the existing admin modules.
 const bootstrap=await api("bootstrap");
 const loadedResources=bootstrap.resources||{};
 const freshOrders=bootstrap.orders||[];
 resources.forEach(resource=>{state.data[resource]=loadedResources[resource];});
 state.data.settings={...DEFAULT_SETTINGS,taglineEn:"",...(state.data.settings||{})};
 if(!state.data.settings.email)state.data.settings.email=DEFAULT_SETTINGS.email;
 if(!state.data.settings.notificationEmail)state.data.settings.notificationEmail=DEFAULT_SETTINGS.notificationEmail;
 state.data.content={...DEFAULT_CONTENT_EN,...(state.data.content||{})};
 state.data.pages={...DEFAULT_PAGES_EN,...(state.data.pages||{})};
 state.orders=Array.isArray(freshOrders)?freshOrders:[];
 knownOrderIds=new Set(state.orders.map(order=>order.id));
 // Defer the full product-card list and featured-product manager until
 // the Products tab is opened. The dashboard needs only the compact KPI data.
 renderedAdminSections=new Set();
 updateStats();
 startOrderPolling();
 const photoApk=!!window.MagnoliaNative&&Number(new URLSearchParams(location.search).get("app")||0)>=51;
 switchTab(photoApk?"studio":"dashboard");
 window.MagnoliaAdminDataReady = true;
 window.dispatchEvent(new Event("magnolia-admin-data-ready"));
 if(!window.MagnoliaMediaMigrationStarted){
  window.MagnoliaMediaMigrationStarted=true;
  (async()=>{
   let migrated=0,remaining=1;
   while(remaining>0){
    const response=await fetch("/api/admin/media/migrate",{method:"POST",headers:authHeaders(),credentials:"same-origin",cache:"no-store"});
    const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
    if(!response.ok||!data.ok)throw new Error(data.error||"Migracija fotografija nije uspjela.");
    migrated+=Number(data.migrated||0);
    remaining=Number(data.remaining||0);
   }
   if(migrated)showStatus("Sigurno je prebačeno "+migrated+" fotografija u R2 skladište. Originali su sačuvani u staroj bazi.");
  })().catch(error=>{
   window.MagnoliaMediaMigrationStarted=false;
   console.error("Magnolija R2 media migration",error);
   showStatus("Migracija fotografija je privremeno zaustavljena: "+(error.message||error)+". Postojeće fotografije i dalje rade.",true);
  });
 }
}
function renderFinance(){
 const monthInput=$("financeMonth");
 if(monthInput&&!monthInput.value)monthInput.value=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit"}).format(new Date()).slice(0,7);
 const month=monthInput?.value||"",orders=(state.orders||[]).filter(o=>o.status!=="Otkazano"&&String(o.createdAt||"").slice(0,7)===month),expenses=(state.data.financeExpenses||[]).filter(x=>String(x.date||"").slice(0,7)===month);
 const revenue=orders.reduce((s,o)=>s+Math.max(0,Number(o.total)||0),0);
 let costKnown=0,unknownLines=0,units=0;
 orders.forEach(o=>(o.items||[]).forEach(item=>{const qty=Math.max(0,Number(item.qty)||0);units+=qty;if(item.unitCost===null||item.unitCost===undefined){unknownLines++;return;}costKnown+=Math.max(0,Number(item.unitCost)||0)*qty;}));
 const expenseTotal=expenses.reduce((s,x)=>s+Math.max(0,Number(x.amount)||0),0),estimated=revenue-costKnown-expenseTotal;
 const moneyFmt=n=>Number(n||0).toLocaleString("bs-BA",{minimumFractionDigits:2,maximumFractionDigits:2})+" KM";
 const k=$("financeKpis");
 if(k)k.innerHTML=[["Evidentirani prihod",moneyFmt(revenue),"narudžbe koje nisu otkazane"],["Nabavna vrijednost",moneyFmt(costKnown),unknownLines+" stavki bez nabavne cijene"],["Poslovni rashodi",moneyFmt(expenseTotal),expenses.length+" evidentiranih troškova"],["Okvirni rezultat",moneyFmt(estimated),"prije poreza i drugih neevidentiranih troškova"]].map(([a,b,c])=>'<article class="dashboard-kpi"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong><small>'+esc(c)+'</small></article>').join("");
 const breakdown=$("financeBreakdown");
 if(breakdown)breakdown.innerHTML='<div class="finance-line"><span>Prihod od narudžbi</span><strong>'+moneyFmt(revenue)+'</strong></div><div class="finance-line"><span>Nabavna vrijednost artikala</span><strong>− '+moneyFmt(costKnown)+'</strong></div><div class="finance-line"><span>Ostali rashodi</span><strong>− '+moneyFmt(expenseTotal)+'</strong></div><div class="finance-line finance-total"><span>Okvirni rezultat</span><strong>'+moneyFmt(estimated)+'</strong></div><p class="dashboard-empty">Obuhvaćeno '+orders.length+' narudžbi i '+units+' komada. '+(unknownLines?"Nedostaje nabavna cijena za "+unknownLines+" stavki.":"Sve stavke imaju evidentiranu nabavnu cijenu.")+'</p>';
 const list=$("expenseList");
 if(list)list.innerHTML=expenses.length?[...expenses].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(x=>'<article class="manager-row"><div class="manager-main"><strong>'+esc(x.description||"Trošak")+'</strong><small>'+esc(x.date||"")+' · '+esc(x.category||"Ostalo")+'</small></div><span class="manager-status">'+moneyFmt(x.amount)+'</span><div class="manager-actions"><button type="button" class="small-btn danger" data-expense-delete="'+esc(x.id)+'">Ukloni</button></div></article>').join(""):'<p class="dashboard-empty">Nema evidentiranih rashoda za odabrani mjesec.</p>';
 list?.querySelectorAll("[data-expense-delete]").forEach(b=>b.addEventListener("click",async()=>{
  const id=b.dataset.expenseDelete;if(!confirm("Ukloniti ovaj evidentirani trošak?"))return;
  const next=(state.data.financeExpenses||[]).filter(x=>x.id!==id);
  try{await api("financeExpenses","PUT",next);state.data.financeExpenses=next;renderFinance();showStatus("Trošak je uklonjen.");}catch(e){showStatus(e.message,true);}
 }));
}
function expenseForm(){
 const box=$("expenseEditor");if(!box)return;box.hidden=false;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo"}).format(new Date());
 box.innerHTML='<h3>Novi poslovni trošak</h3><form id="expenseForm" class="manager-form"><label>Datum<input name="date" type="date" required value="'+today+'"></label><label>Kategorija<select name="category"><option>Materijal i cvijeće</option><option>Ambalaža</option><option>Dostava i gorivo</option><option>Režije</option><option>Marketing</option><option>Oprema</option><option>Ostalo</option></select></label><label class="wide">Opis troška<input name="description" maxlength="160" required placeholder="Npr. nabavka ruža"></label><label>Iznos (KM)<input name="amount" type="number" min="0.01" max="1000000" step="0.01" required></label><div class="form-actions"><button type="button" class="secondary" id="cancelExpense">Odustani</button><button class="primary" type="submit">Sačuvaj trošak</button></div></form>';
 $("cancelExpense").onclick=()=>{box.hidden=true;box.innerHTML="";};
 $("expenseForm").onsubmit=async event=>{
  event.preventDefault();const fd=new FormData(event.currentTarget),amount=Number(fd.get("amount")),date=String(fd.get("date")||"");
  if(!Number.isFinite(amount)||amount<=0||amount>1000000||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)){showStatus("Provjeri datum i iznos troška.",true);return;}
  const next=[...(state.data.financeExpenses||[]),{id:"expense-"+crypto.randomUUID(),date,category:String(fd.get("category")),description:String(fd.get("description")||"").trim(),amount,createdAt:new Date().toISOString()}];
  try{await api("financeExpenses","PUT",next);state.data.financeExpenses=next;box.hidden=true;box.innerHTML="";if($("financeMonth"))$("financeMonth").value=date.slice(0,7);renderFinance();showStatus("Trošak je evidentiran.");}catch(e){showStatus(e.message,true);}
 };
}
function renderCategories(){
 const box=$("categoryList");if(!box)return;
 const categories=Array.isArray(state.data.categories)?state.data.categories:[];
 const byId=new Map(categories.map(c=>[c.id,c]));
 const ordered=[...categories].sort((a,b)=>(Number(a.sortOrder)||999)-(Number(b.sortOrder)||999)||String(a.name||"").localeCompare(String(b.name||""),"bs"));
 if(!ordered.length){box.innerHTML='<p class="dashboard-empty">Nema kategorija. Dodaj prvu kategoriju.</p>';return;}
 box.innerHTML=ordered.map(c=>{
  const parent=byId.get(c.parentId),children=categories.filter(x=>x.parentId===c.id).length;
  const productCount=(state.data.products||[]).filter(p=>p.category===c.name).length;
  return '<article class="manager-row"><div class="manager-main"><strong>'+esc(c.name)+'</strong><small>'+esc(parent?parent.name:"Glavna kategorija")+' · '+productCount+' proizvoda · '+children+' podkategorija</small><small>'+esc(c.nameEn||"Engleski naziv nije unesen")+'</small></div><span class="manager-status">'+(c.active===false?"Sakrivena":"Aktivna")+'</span><div class="manager-actions"><button type="button" class="small-btn" data-category-edit="'+esc(c.id)+'">Uredi</button><button type="button" class="small-btn" data-category-toggle="'+esc(c.id)+'">'+(c.active===false?"Aktiviraj":"Sakrij")+'</button><button type="button" class="small-btn danger" data-category-delete="'+esc(c.id)+'">Ukloni</button></div></article>';
 }).join("");
 box.querySelectorAll("[data-category-edit]").forEach(b=>b.addEventListener("click",()=>categoryForm(b.dataset.categoryEdit)));
 box.querySelectorAll("[data-category-toggle]").forEach(b=>b.addEventListener("click",async()=>{
  const next=categories.map(c=>c.id===b.dataset.categoryToggle?{...c,active:c.active===false}:c);
  try{await api("categories","PUT",next);state.data.categories=next;renderCategories();renderCatalogFeaturedManager();showStatus("Vidljivost kategorije je ažurirana.");}catch(e){showStatus(e.message,true);}
 }));
 box.querySelectorAll("[data-category-delete]").forEach(b=>b.addEventListener("click",async()=>{
  const item=categories.find(c=>c.id===b.dataset.categoryDelete);if(!item)return;
  const hasChildren=categories.some(c=>c.parentId===item.id),hasProducts=(state.data.products||[]).some(p=>p.category===item.name);
  if(hasChildren||hasProducts){showStatus("Kategorija se ne može ukloniti dok ima podkategorije ili proizvode. Sakrij je ili prvo premjesti sadržaj.",true);return;}
  if(!confirm("Trajno ukloniti kategoriju „"+item.name+"”?"))return;
  const next=categories.filter(c=>c.id!==item.id);
  try{await api("categories","PUT",next);state.data.categories=next;renderCategories();renderCatalogFeaturedManager();showStatus("Kategorija je uklonjena.");}catch(e){showStatus(e.message,true);}
 }));
}
function categoryForm(id=null){
 const box=$("categoryEditor");if(!box)return;
 const list=state.data.categories||[],item=list.find(c=>c.id===id)||{id:"",name:"",nameEn:"",parentId:"",sortOrder:list.length+1,active:true};
 const parentOptions=list.filter(c=>!c.parentId&&c.id!==item.id).map(c=>'<option value="'+esc(c.id)+'" '+(item.parentId===c.id?"selected":"")+'>'+esc(c.name)+'</option>').join("");
 box.hidden=false;
 box.innerHTML='<h3>'+(id?"Uredi kategoriju":"Nova kategorija")+'</h3><form id="categoryForm" class="manager-form"><label>Interni ID<input name="id" required pattern="[a-zA-Z0-9-]+" value="'+esc(item.id)+'" '+(id?"readonly":"")+' placeholder="npr. cvjetni-box"></label><label>Naziv kategorije<input name="name" required maxlength="100" value="'+esc(item.name)+'"></label><label>English name<input name="nameEn" maxlength="100" value="'+esc(item.nameEn||"")+'"></label><label>Nadređena kategorija<select name="parentId"><option value="">Glavna kategorija</option>'+parentOptions+'</select></label><label>Redoslijed<input name="sortOrder" type="number" min="0" step="1" value="'+(Number(item.sortOrder)||1)+'"></label><label class="manager-check"><input name="active" type="checkbox" '+(item.active!==false?"checked":"")+'> Prikaži kategoriju</label><div class="form-actions"><button type="button" class="secondary" id="cancelCategory">Odustani</button><button class="primary" type="submit">Sačuvaj kategoriju</button></div></form>';
 $("cancelCategory").onclick=()=>{box.hidden=true;box.innerHTML="";};
 $("categoryForm").onsubmit=async event=>{
  event.preventDefault();const form=event.currentTarget,fd=new FormData(form),nextId=String(fd.get("id")||"").trim(),name=String(fd.get("name")||"").trim(),parentId=String(fd.get("parentId")||"");
  if(!nextId||!name)return;
  if(list.some(c=>c.id===nextId&&c.id!==id)){showStatus("Interni ID kategorije već postoji.",true);return;}
  if(parentId&&list.some(c=>c.id===parentId&&c.parentId)){showStatus("Podkategorije mogu biti najviše na jednom nivou ispod glavne kategorije.",true);return;}
  if(parentId&&list.some(c=>c.id===parentId&&c.name===name)){showStatus("Naziv se već koristi u ovoj kategoriji.",true);return;}
  const nextItem={id:nextId,name,nameEn:String(fd.get("nameEn")||"").trim(),parentId,sortOrder:Math.max(0,Number(fd.get("sortOrder"))||0),active:fd.has("active")};
  const next=id?list.map(c=>c.id===id?nextItem:c):[...list,nextItem];
  try{await api("categories","PUT",next);state.data.categories=next;box.hidden=true;box.innerHTML="";renderCategories();renderCatalogFeaturedManager();showStatus("Kategorija je sačuvana.");}catch(e){showStatus(e.message,true);}
 };
}
function renderCoupons(){
 const box=$("couponList");if(!box)return;
 const coupons=Array.isArray(state.data.coupons)?state.data.coupons:[];
 if(!coupons.length){box.innerHTML='<p class="dashboard-empty">Još nema kupona. Kreiraj prvi promotivni kod.</p>';return;}
 box.innerHTML=[...coupons].sort((a,b)=>String(a.code||"").localeCompare(String(b.code||""))).map(c=>{
  const type=c.type==="fixed"?"Fiksni popust":c.type==="bouquet_percent"?"Popust na bukete":"Procentualni popust";
  const value=c.type==="fixed"?money(c.value):Number(c.value||0)+"%";
  const dates=[c.startsAt?new Date(c.startsAt).toLocaleDateString("bs-BA"):"Odmah",c.endsAt?new Date(c.endsAt).toLocaleDateString("bs-BA"):"Bez isteka"].join(" – ");
  const usage=(Number(c.usedCount)||0)+" / "+(Number(c.usageLimit)>0?Number(c.usageLimit):"∞");
  return '<article class="manager-row"><div class="manager-main"><strong class="coupon-code">'+esc(c.code)+'</strong><small>'+esc(type)+' · '+esc(value)+' · minimalno '+money(c.minSubtotal||0)+'</small><small>'+esc(dates)+' · korištenja '+esc(usage)+'</small></div><span class="manager-status">'+(c.active===false?"Isključen":"Aktivan")+'</span><div class="manager-actions"><button type="button" class="small-btn" data-coupon-edit="'+esc(c.code)+'">Uredi</button><button type="button" class="small-btn" data-coupon-toggle="'+esc(c.code)+'">'+(c.active===false?"Aktiviraj":"Isključi")+'</button><button type="button" class="small-btn danger" data-coupon-delete="'+esc(c.code)+'">Ukloni</button></div></article>';
 }).join("");
 box.querySelectorAll("[data-coupon-edit]").forEach(b=>b.addEventListener("click",()=>couponForm(b.dataset.couponEdit)));
 box.querySelectorAll("[data-coupon-toggle]").forEach(b=>b.addEventListener("click",async()=>{
  const next=coupons.map(c=>c.code===b.dataset.couponToggle?{...c,active:c.active===false}:c);
  try{await api("coupons","PUT",next);state.data.coupons=next;renderCoupons();showStatus("Status kupona je ažuriran.");}catch(e){showStatus(e.message,true);}
 }));
 box.querySelectorAll("[data-coupon-delete]").forEach(b=>b.addEventListener("click",async()=>{
  const code=b.dataset.couponDelete;if(!confirm("Ukloniti kupon "+code+"?"))return;
  try{const next=coupons.filter(c=>c.code!==code);await api("coupons","PUT",next);state.data.coupons=next;renderCoupons();showStatus("Kupon je uklonjen.");}catch(e){showStatus(e.message,true);}
 }));
}
function couponForm(code=null){
 const box=$("couponEditor");if(!box)return;
 const list=state.data.coupons||[],item=list.find(c=>c.code===code)||{code:"",type:"percent",value:10,minSubtotal:0,startsAt:"",endsAt:"",usageLimit:0,usedCount:0,active:true};
 const dateValue=value=>value?new Date(value).toISOString().slice(0,16):"";
 box.hidden=false;
 box.innerHTML='<h3>'+(code?"Uredi kupon":"Novi kupon")+'</h3><form id="couponForm" class="manager-form"><label>Promotivni kod<input name="code" required maxlength="40" pattern="[A-Za-z0-9_-]+" value="'+esc(item.code)+'" placeholder="MAGNOLIJA10" '+(code?"readonly":"")+'></label><label>Vrsta popusta<select name="type"><option value="percent" '+(item.type==="percent"?"selected":"")+'>Procenat na cijelu narudžbu</option><option value="fixed" '+(item.type==="fixed"?"selected":"")+'>Fiksni iznos (KM)</option><option value="bouquet_percent" '+(item.type==="bouquet_percent"?"selected":"")+'>Procenat samo na bukete</option></select></label><label>Vrijednost popusta<input name="value" type="number" min="0.01" step="0.01" required value="'+Number(item.value||0)+'"></label><label>Minimalna vrijednost narudžbe (KM)<input name="minSubtotal" type="number" min="0" step="0.01" value="'+Number(item.minSubtotal||0)+'"></label><label>Početak važenja<input name="startsAt" type="datetime-local" value="'+dateValue(item.startsAt)+'"></label><label>Kraj važenja<input name="endsAt" type="datetime-local" value="'+dateValue(item.endsAt)+'"></label><label>Najveći broj korištenja<input name="usageLimit" type="number" min="0" step="1" value="'+Number(item.usageLimit||0)+'"><small>0 = bez ograničenja.</small></label><label class="manager-check"><input name="active" type="checkbox" '+(item.active!==false?"checked":"")+'> Kupon je aktivan</label><div class="form-actions"><button type="button" class="secondary" id="cancelCoupon">Odustani</button><button class="primary" type="submit">Sačuvaj kupon</button></div></form>';
 $("cancelCoupon").onclick=()=>{box.hidden=true;box.innerHTML="";};
 $("couponForm").onsubmit=async event=>{
  event.preventDefault();const fd=new FormData(event.currentTarget),nextCode=String(fd.get("code")||"").trim().toUpperCase(),type=String(fd.get("type")),value=Number(fd.get("value")),minSubtotal=Number(fd.get("minSubtotal"))||0,usageLimit=Math.max(0,Math.floor(Number(fd.get("usageLimit"))||0)),startsRaw=String(fd.get("startsAt")||""),endsRaw=String(fd.get("endsAt")||"");
  if(!nextCode||!Number.isFinite(value)||value<=0||minSubtotal<0||(type!=="fixed"&&value>100)||type==="fixed"&&value>10000){showStatus("Provjeri vrijednost i vrstu popusta. Procenat mora biti do 100%, a fiksni popust do 10.000 KM.",true);return;}
  const startsAt=startsRaw?new Date(startsRaw).toISOString():"",endsAt=endsRaw?new Date(endsRaw).toISOString():"";
  if(startsAt&&endsAt&&endsAt<=startsAt){showStatus("Datum završetka mora biti nakon početka.",true);return;}
  const previous=list.find(c=>c.code===code);
  const nextItem={code:nextCode,type,value,minSubtotal,startsAt,endsAt,usageLimit,usedCount:Number(previous?.usedCount??item.usedCount??0),active:fd.has("active")};
  const next=code?list.map(c=>c.code===code?nextItem:c):[...list,nextItem];
  try{await api("coupons","PUT",next);state.data.coupons=next;box.hidden=true;box.innerHTML="";renderCoupons();showStatus("Kupon je sačuvan.");}catch(e){showStatus(e.message,true);}
 };
}
async function loadNotificationStatus(){
 const node=$("emailNotificationStatus");if(!node)return;
 node.className="integration-status";node.textContent="Provjeravam podešavanja e-mail obavijesti…";
 try{
  const response=await fetch("/api/admin/notification-status",{headers:authHeaders(),credentials:"same-origin",cache:"no-store"});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||"Status e-mail obavijesti nije dostupan.");
  if(data.ready){
   node.classList.add("is-ready");
   node.textContent="E-mail obavijesti su konfigurirane. Testirajte stvarno slanje.";
   const button=document.createElement("button");button.type="button";button.textContent="Pošalji testni e-mail";
   button.onclick=async()=>{button.disabled=true;try{const r=await fetch("/api/admin/notification-test",{method:"POST",headers:authHeaders(),credentials:"same-origin"});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Test nije uspio.");showStatus("Resend je prihvatio testnu poruku. Provjerite poslovni Gmail.");}catch(e){showStatus(e.message,true);}finally{button.disabled=false;}};
   node.append(document.createElement("br"),button);
  }else{
   node.classList.add("is-warning");
   const missing=[];
   if(!data.providerConfigured)missing.push("servis za slanje e-maila");
   if(!data.senderConfigured)missing.push("verifikovana adresa pošiljaoca");
   if(!data.recipientConfigured)missing.push("adresa primaoca");
   node.textContent="E-mail obavijesti još nisu aktivne. Nedostaje: "+missing.join(", ")+". Nove narudžbe i dalje ostaju sačuvane u administraciji.";
  }
 }catch(error){
  node.classList.add("is-warning");node.textContent=error.message||"Nije moguće provjeriti e-mail obavijesti.";
 }
}
function renderAdminSection(tab){
 if(renderedAdminSections.has(tab))return;
 if(tab==="products"){
  renderProducts();
  renderCatalogFeaturedManager();
 }else if(tab==="settings"){
  renderJsonForm("settings");
 }else if(tab==="integrations"){
  renderJsonForm("settings","integrationsForm",["notificationEmail","googleAnalyticsId","googleSiteVerification","facebook","instagram","tiktok"]);
 }else if(tab==="content")renderJsonForm("content");
 else if(tab==="pages")renderJsonForm("pages");
 else if(tab==="gallery")window.renderGallery();
 else if(tab==="orders")renderOrders();
 else if(tab==="dashboard")renderDashboard();
 else if(tab==="business")renderBusinessCenter();
 else if(tab==="analytics"&&$("analyticsKpis"))loadAnalytics();
 else if(tab==="categories")renderCategories();
 else if(tab==="coupons")renderCoupons();
 else if(tab==="finance"&&$("financeMonth"))renderFinance();
 else if(tab==="site-editor")loadSitePreview();
 else if(tab==="seo")window.MagnoliaLoadSeo?.();
 else if(tab==="backups")loadBackups().catch(error=>backupStatus(error.message,true));
 renderedAdminSections.add(tab);
}
let studioModulePromise=null;
let seasonalModulePromise=null;
let videoStudioModulePromise=null;
function switchTab(tab){
 if(state.tab==="video-studio"&&tab!=="video-studio"&&videoStudioModulePromise)videoStudioModulePromise.then(m=>m.closeVideoStudio()).catch(()=>{});
 state.tab=tab;
 if(tab==="orders")clearOrderNotification();
 document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
 document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id==="panel-"+tab));
 renderAdminSection(tab);
 if(tab==="integrations")loadNotificationStatus();
 if(tab==="video-studio"){
  if(!videoStudioModulePromise)videoStudioModulePromise=import("./video-studio.js?v=20261226-editorial-transitions-4").catch(error=>{videoStudioModulePromise=null;throw error;});
  videoStudioModulePromise.then(module=>{if(state.tab==="video-studio")module.openVideoStudio();}).catch(error=>showStatus("Video Studio: "+error.message,true));
 }
 if(tab==="seasonal"){
  if(!seasonalModulePromise)seasonalModulePromise=import("./seasonal-studio.js?v=1").catch(error=>{seasonalModulePromise=null;throw error;});
  seasonalModulePromise.then(module=>module.openSeasonalStudio()).catch(error=>showStatus("Seasonal Studio: "+error.message,true));
 }
 if(tab==="studio"&&!studioModulePromise){
  studioModulePromise=import("./studio.js?v=20261217-restore-brush-139").catch(error=>{
   studioModulePromise=null;
   showStatus("Foto Studio nije moguće učitati: "+(error.message||error),true);
  });
 }
 if(tab==="orders") loadOrders().catch(e=>showStatus(e.message,true));
 if(tab==="dashboard") renderDashboard();
 if(tab==="business") renderBusinessCenter();
 if(tab==="preview") loadVisualPreview().catch(e=>{visualMessage("Greška pri učitavanju web-shopa: "+e.message);});
}
// Expose one stable navigation entry point for the Android WebView click bridge.
window.MagnoliaSwitchAdminTab = switchTab;
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
const bulkCreamButton=$("bulkCreamPhotos");
bulkCreamButton?.addEventListener("click",async()=>{
 const status=$("bulkCreamStatus");
 const products=(state.data.products||[]).filter(item=>item.image);
 if(!products.length){if(status)status.textContent="Nema artikala sa fotografijama.";return;}
 if(bulkCreamButton.disabled)return;
 bulkCreamButton.disabled=true;
 if(status)status.textContent="Pokrećem AI obradu "+products.length+" artikala. Obrada se izvodi jedan po jedan.";
 try{
  switchTab("studio");
  if(studioModulePromise)await studioModulePromise;
  if(typeof window.MagnoliaStudioBatchRebuild!=="function")throw new Error("Grupni Foto Studio nije učitan. Osvježi administraciju.");
  const result=await window.MagnoliaStudioBatchRebuild(products,progress=>{
   if(!status)return;
   const label=progress.status==="success"?"— sačuvano":progress.status==="failed"?"— preskočeno: "+(progress.error||"greška"):"— AI obrada";
   status.textContent=progress.index+"/"+progress.total+" · "+progress.name+" "+label;
  });
  renderProducts();
  if(status)status.textContent="Završeno: "+result.success+" od "+result.total+" fotografija ažurirano; "+result.failed.length+" preskočeno. "+(result.failed.length?"Neuspjeli artikli ostali su nepromijenjeni.":"");
  if(result.failed.length){console.group("Magnolija bulk photo failures");result.failed.forEach(item=>console.warn(item.name+": "+item.error));console.groupEnd();}
 }catch(error){if(status)status.textContent="Obrada nije završena: "+(error.message||error);}
 finally{bulkCreamButton.disabled=false;}
});

function backupStatus(message,error=false){const node=$("backupStatus");if(node){node.textContent=message;node.classList.toggle("error",error);}}
async function backupRequest(path,method="GET",body){
 const response=await fetch(path,{method,headers:{"Content-Type":"application/json",...authHeaders()},credentials:"include",body:body===undefined?undefined:JSON.stringify(body)});
 const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
 if(!response.ok)throw new Error(data.error||"Greška "+response.status);return data;
}
function formatBackupSize(bytes){const n=Number(bytes)||0;return n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(2)+" MB";}
function formatBackupDate(value){const date=new Date(value);return Number.isNaN(date.getTime())?String(value||""):date.toLocaleString("bs-BA",{dateStyle:"medium",timeStyle:"short"});}
async function loadBackups(){
 backupStatus("Učitavanje sigurnosnih kopija…");
 const list=await backupRequest("/api/admin/backups"),container=$("backupList");
 if(!container)return;
 if(!list.length){container.innerHTML='<div class="empty-state">Još nema sigurnosnih kopija. Napravi prvu kopiju prije većih izmjena.</div>';backupStatus("Nema sačuvanih kopija.");return;}
 container.innerHTML=list.map(item=>'<article class="backup-card"><div><span class="backup-label">SIGURNOSNA KOPIJA</span><h3>'+esc(item.label)+'</h3><p>'+esc(formatBackupDate(item.created_at))+' · '+esc(String(item.resource_count))+' grupa podataka · '+esc(formatBackupSize(item.size_bytes))+'</p></div><button type="button" class="secondary" data-restore-backup="'+esc(item.id)+'">Vrati ovu verziju</button></article>').join("");
 container.querySelectorAll("[data-restore-backup]").forEach(button=>button.addEventListener("click",async()=>{
  const chosen=list.find(item=>item.id===button.dataset.restoreBackup);if(!chosen)return;
  if(!confirm("Vratiti kopiju od "+formatBackupDate(chosen.created_at)+"? Trenutni sadržaj će biti zamijenjen. Prije toga automatski ćemo sačuvati trenutno stanje."))return;
  button.disabled=true;backupStatus("Vraćanje podataka i pravljenje zaštitne kopije…");
  try{const result=await backupRequest("/api/admin/backups/restore","POST",{backupId:chosen.id});backupStatus(result.message||"Podaci su vraćeni.");await loadBackups();showStatus("Podaci su vraćeni. Osvježite administraciju da se svi prikazi ponovo učitaju.");}
  catch(error){backupStatus(error.message,true);button.disabled=false;}
 }));
 backupStatus("Prikazano "+list.length+" sigurnosnih kopija.");
}
$("createBackup")?.addEventListener("click",async()=>{
 const button=$("createBackup");if(!button)return;button.disabled=true;backupStatus("Pravim sigurnosnu kopiju svih uređivih podataka…");
 try{const result=await backupRequest("/api/admin/backups","POST",{label:"Ručna kopija · "+formatBackupDate(new Date().toISOString())});backupStatus("Kopija je sačuvana · "+formatBackupSize(result.sizeBytes));await loadBackups();}
 catch(error){backupStatus(error.message,true);}finally{button.disabled=false;}
});
$("refreshBackups")?.addEventListener("click",()=>loadBackups().catch(error=>backupStatus(error.message,true)));
$("newExpense")?.addEventListener("click",expenseForm);
$("refreshFinance")?.addEventListener("click",renderFinance);
$("financeMonth")?.addEventListener("change",renderFinance);
$("newCategory")?.addEventListener("click",()=>categoryForm());
$("newCoupon")?.addEventListener("click",()=>couponForm());
function loadSitePreview(){
 const frame=$("siteVisualPreview"),select=$("sitePreviewPage"),status=$("sitePreviewStatus");
 if(!frame||!select)return;
 if(!frame.dataset.loaded){frame.src=select.value;frame.dataset.loaded="1";}
}
$("refreshSitePreview")?.addEventListener("click",()=>{
 const frame=$("siteVisualPreview"),status=$("sitePreviewStatus");if(!frame)return;
 const url=new URL($("sitePreviewPage")?.value||"/",location.origin);
 url.searchParams.set("adminPreview",String(Date.now()));
 frame.src=url.pathname+url.search; if(status)status.textContent="Pregled je ponovo učitan.";
});
$("sitePreviewPage")?.addEventListener("change",event=>{
 const frame=$("siteVisualPreview"),status=$("sitePreviewStatus");if(!frame)return;
 frame.src=event.target.value;if(status)status.textContent="Učitava se odabrana stranica…";
});
$("siteVisualPreview")?.addEventListener("load",()=>{const status=$("sitePreviewStatus");if(status)status.textContent="Prikazana je trenutno objavljena verzija stranice.";});
document.querySelectorAll("[data-open-editor]").forEach(button=>button.addEventListener("click",()=>switchTab(button.dataset.openEditor)));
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
async function loadAnalytics(){
 const status=$("analyticsStatus"),button=$("refreshAnalytics"),days=Number($("analyticsDays")?.value||30);
 if(button)button.disabled=true;
 if(status)status.textContent="Učitavam podatke…";
 try{
  const response=await fetch("/api/admin/analytics?days="+([7,30,90].includes(days)?days:30),{headers:authHeaders(),credentials:"same-origin",cache:"no-store"});
  const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
  if(!response.ok)throw new Error(data.error||"Analitika trenutno nije dostupna.");
  const totals=data.totals||{},orders=data.orders||{};
  const fmt=n=>Number(n||0).toLocaleString("bs-BA");
  const kpis=$("analyticsKpis");
  if(kpis)kpis.innerHTML=[["Posjete",fmt(totals.views),"pregledi stranica"],["Posjetioci",fmt(totals.visitors),"različiti preglednici / sesije"],["Pregledi proizvoda",fmt(totals.product_views),"otvoreni detalji proizvoda"],["Dodavanja u korpu",fmt(totals.cart_adds),"zabilježene aktivnosti"],["Početak narudžbe",fmt(totals.checkout_starts),"zabilježeni checkout događaji"],["Narudžbe",fmt(orders.orders),"evidentirane narudžbe"]].map(([a,b,c])=>'<article class="dashboard-kpi"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong><small>'+esc(c)+'</small></article>').join("");
  const rows=(items,render,empty)=>items?.length?items.map(render).join(""):'<p class="dashboard-empty">'+empty+'</p>';
  const daily=[...(data.daily||[])].slice(-14),maxViews=Math.max(1,...daily.map(x=>Number(x.views)||0));
  const dailyBox=$("analyticsDaily");
  if(dailyBox)dailyBox.innerHTML=rows(daily,x=>'<div class="analytics-row"><span>'+esc(x.day)+'</span><div class="analytics-bar"><i style="width:'+Math.max(2,Math.round((Number(x.views)||0)/maxViews*100))+'%"></i></div><strong>'+fmt(x.views)+'</strong></div>',"Nema zabilježenih posjeta u ovom periodu.");
  const pageBox=$("analyticsPages");
  if(pageBox)pageBox.innerHTML=rows(data.pages,x=>'<div class="analytics-list-row"><span>'+esc(x.path)+'</span><strong>'+fmt(x.views)+'</strong></div>',"Nema podataka o stranicama.");
  const productNames=new Map((state.data.products||[]).map(p=>[String(p.id),p.name]));
  const productBox=$("analyticsProducts");
  if(productBox)productBox.innerHTML=rows(data.products,x=>'<div class="analytics-list-row"><span>'+esc(productNames.get(String(x.product_id))||x.product_id||"Proizvod")+'<small>'+fmt(x.cart_adds)+' dodavanja u korpu</small></span><strong>'+fmt(x.views)+'</strong></div>',"Nema podataka o proizvodima.");
  const sourceBox=$("analyticsSources");
  if(sourceBox)sourceBox.innerHTML=rows(data.referrers,x=>'<div class="analytics-list-row"><span>'+esc(x.source)+'</span><strong>'+fmt(x.visits)+'</strong></div>',"Nema podataka o izvorima posjeta.");
  if(status)status.textContent="Podaci za posljednjih "+days+" dana. Vrijednosti zavise od događaja koje postojeća analitika može zabilježiti; nisu procjena ukupnog tržišnog prometa.";
 }catch(error){if(status)status.textContent="Analitika nije učitana: "+(error.message||error);}
 finally{if(button)button.disabled=false;}
}
const awaitingPayment=o=>o.paymentMethod==="Virman"&&o.status!=="Otkazano"&&!o.customer?.paymentConfirmedAt;
const reportedPayment=o=>awaitingPayment(o)&&!!(o.customer?.paymentReportedAt||o.customer?.paymentProofAt);
function updatePaymentCounter(){
 const rows=state.orders||[],pending=rows.filter(awaitingPayment).length,reported=rows.filter(reportedPayment).length;
 const tab=document.querySelector('[data-tab="orders"]');
 if(tab){let badge=tab.querySelector(".payment-pending-count");if(!badge){badge=document.createElement("span");badge.className="payment-pending-count order-notification-count";tab.append(badge);}badge.hidden=!pending;badge.textContent=pending?"Uplate: "+pending:"";badge.title=reported+" prijavljenih čeka provjeru";}
}
function updateStats(){
 updatePaymentCounter();
 $("statProducts").textContent=state.data.products?.length||0;
 $("statOrders").textContent=state.orders.length;
 $("statNew").textContent=state.orders.filter(o=>o.status==="Novo").length;
 if($("statLowStock"))$("statLowStock").textContent=(state.data.products||[]).filter(p=>p.stockQty!==null&&p.stockQty!==undefined&&Number(p.stockQty)<=Number(p.lowStockThreshold??2)).length;
 if($("statCategories"))$("statCategories").textContent=(state.data.categories||[]).filter(c=>c.active!==false).length;
 // Dashboard cards are refreshed only when that panel is visible.
 // Avoid rebuilding its charts and summaries during background order polling.
}
function renderProducts(){
 const list=$("productList");
 if(!list)return;
 const all=Array.isArray(state.data.products)?state.data.products:[];
 const query=String(state.search||"").toLocaleLowerCase("bs");
 const products=all.filter(p=>(!query||[p.name,p.category,p.id,p.sku,p.occasion,...(Array.isArray(p.tags)?p.tags:[])].some(v=>String(v||"").toLocaleLowerCase("bs").includes(query)))&&(state.filter==="all"||(state.filter==="active"&&p.available!==false)||(state.filter==="hidden"&&p.available===false)||(state.filter==="featured"&&p.featured)||(state.filter==="lowstock"&&p.stockQty!==null&&p.stockQty!==undefined&&Number(p.stockQty)<=Number(p.lowStockThreshold??2))||(state.filter==="untracked"&&(p.stockQty===null||p.stockQty===undefined))));
 if(!products.length){list.innerHTML='<div class="empty">Još nema proizvoda. Dodajte prvi proizvod.</div>';return;}
 list.innerHTML=products.map(p=>{
  const stock=p.stockQty===null||p.stockQty===undefined?"Zaliha nije praćena":Number(p.stockQty)===0?"Nema na zalihi":Number(p.stockQty)<=Number(p.lowStockThreshold??2)?"Niska zaliha: "+p.stockQty:"Zaliha: "+p.stockQty;
  return `<article class="product-row"><img src="${esc(p.image||"")}" alt="" loading="lazy" decoding="async"><div><h3>${esc(p.name)}</h3><p>${esc(p.category||"Bez kategorije")} · ${Number(p.price)>0?money(p.price):"Cijena na upit"} · ${p.available===false?"Skriven":"Aktivan"} ${p.featured?" · Izdvojeno":""}</p><small class="product-meta">${p.sku?"Šifra: "+esc(p.sku)+" · ":""}${esc(stock)}</small></div><div class="row-actions"><button type="button" class="small-btn" data-preview="${esc(p.id)}">Pregled</button><button type="button" class="small-btn" data-studio-image="${esc(p.id)}" ${p.image?"":"disabled"}>Uredi sliku u Studiju</button><button type="button" class="small-btn" data-duplicate="${esc(p.id)}">Kopiraj</button><button type="button" class="small-btn" data-edit="${esc(p.id)}">Uredi</button><button type="button" class="small-btn danger" data-delete="${esc(p.id)}">Obriši</button></div></article>`;
 }).join("");
 // Attach each action directly to its own button. This avoids depending on
 // bubbling/delegation through a long catalogue or browser-specific hit testing.
 list.querySelectorAll("button[data-edit]").forEach(button=>button.addEventListener("click",event=>{
  event.preventDefault();event.stopPropagation();
  const id=button.dataset.edit;
  const product=all.find(item=>String(item.id)===String(id));
  if(!product){showStatus("Artikal nije pronađen u učitanom katalogu. Osvježi listu proizvoda.",true);return;}
  try{productForm(product.id);}catch(error){console.error(error);showStatus("Uređivač artikla nije mogao biti otvoren: "+(error.message||error),true);}
 }));
 list.querySelectorAll("button[data-studio-image]").forEach(button=>button.addEventListener("click",async event=>{
  event.preventDefault();event.stopPropagation();
  const product=all.find(item=>String(item.id)===String(button.dataset.studioImage));
  if(!product||!product.image){showStatus("Ovaj artikal nema fotografiju za uređivanje.",true);return;}
  const detail={id:product.id,name:product.name||"Artikal",image:product.image,studioCutout:product.studioCutout||null,studioTransform:product.studioTransform||null,studioSource:product.studioSource||null};
  try{sessionStorage.removeItem("magnolija-studio-edit-product");switchTab("studio");const moduleLoad=studioModulePromise;if(moduleLoad)await moduleLoad;if(typeof window.MagnoliaStudioLoadProduct!=="function")throw new Error("Foto Studio se nije potpuno učitao. Pokušaj ponovo.");await window.MagnoliaStudioLoadProduct(detail);}
  catch(error){showStatus("Postojeća fotografija nije otvorena u Foto Studiju: "+(error.message||error),true);}
 }));
 list.querySelectorAll("button[data-delete]").forEach(button=>button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();deleteProduct(button.dataset.delete);}));
 list.querySelectorAll("button[data-duplicate]").forEach(button=>button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();duplicateProduct(button.dataset.duplicate);}));
 list.querySelectorAll("button[data-preview]").forEach(button=>button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();previewProduct(button.dataset.preview);}));
}


/* Reliable product editor opening: capture the edit click before any other
   admin navigation or row handler can swallow it (including mobile WebViews). */
document.addEventListener("click",event=>{
 const target=event.target instanceof Element?event.target:null;
 const button=target?.closest("#productList button[data-edit]");
 if(!button)return;
 event.preventDefault();
 event.stopPropagation();
 event.stopImmediatePropagation();
 const id=String(button.dataset.edit||"");
 const product=(Array.isArray(state.data.products)?state.data.products:[]).find(item=>String(item.id)===id);
 if(!product){
  showStatus("Artikal nije pronađen u učitanom katalogu. Osvježi listu proizvoda.",true);
  return;
 }
 try{
  productForm(product.id);
  const editor=$("productEditor");
  if(editor){
   editor.scrollIntoView({behavior:"smooth",block:"start"});
   editor.querySelector('[name="price"]')?.focus({preventScroll:true});
  }
 }catch(error){
  console.error("Magnolija product editor:",error);
  showStatus("Uređivač artikla nije mogao biti otvoren: "+(error.message||error),true);
 }
},true);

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
 const total=products.filter(item=>catalogFeaturedOrderFor(item,category)>0).length;
 list.innerHTML=products.map(product=>{
  const order=catalogFeaturedOrderFor(product,category);
  const featured=order>0;
  return '<article class="catalog-featured-row" data-featured-product="'+esc(product.id)+'"><img src="'+esc(product.image||"")+'" alt="" loading="lazy" decoding="async"><div class="catalog-featured-info"><strong>'+esc(product.name||"Proizvod")+'</strong><small>'+esc(product.category||"")+' · '+(Number(product.price)>0?money(product.price):"Cijena na upit")+'</small></div><label class="catalog-featured-check"><input type="checkbox" data-featured-toggle="'+esc(product.id)+'" '+(featured?"checked":"")+'> Izdvoji</label><span class="catalog-featured-position">'+(featured?"Pozicija "+order:"Redovni prikaz")+'</span><div class="catalog-featured-actions"><button type="button" class="small-btn" data-featured-up="'+esc(product.id)+'" '+(!featured||order<=1?"disabled":"")+'>↑</button><button type="button" class="small-btn" data-featured-down="'+esc(product.id)+'" '+(!featured||order>=total?"disabled":"")+'>↓</button></div></article>';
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
$("newProduct").onclick=()=>{
  const studioImage=sessionStorage.getItem("magnolija-studio-product-image");
  const studioCutout=sessionStorage.getItem("magnolija-studio-cutout");
  const studioSource=sessionStorage.getItem("magnolija-studio-source");
  let studioTransform=null;try{studioTransform=JSON.parse(sessionStorage.getItem("magnolija-studio-transform")||"null");}catch(e){}
  sessionStorage.removeItem("magnolija-studio-product-image");sessionStorage.removeItem("magnolija-studio-cutout");sessionStorage.removeItem("magnolija-studio-source");sessionStorage.removeItem("magnolija-studio-transform");
  if(studioImage)productForm(null,{id:"",sku:"",name:"",category:"Buketi",description:"",price:0,image:studioImage,studioCutout,studioSource,studioTransform,featured:false,available:true,sortOrder:99,stockQty:null,lowStockThreshold:2});
  else productForm(null);
 };
function productForm(id,seed=null){
 const p=seed||(state.data.products||[]).find(x=>String(x.id)===String(id))||{id:"",sku:"",name:"",category:"Buketi",description:"",price:0,image:"",featured:false,available:true,sortOrder:99,stockQty:null,lowStockThreshold:2};
 const old=$("productEditor");if(old)old.remove();
 const categories=Array.isArray(state.data.categories)?state.data.categories:[];
 const categoryOptions=categories.map(item=>'<option value="'+esc(item.name)+'"></option>').join("");
 const stockValue=p.stockQty===null||p.stockQty===undefined?"":Number(p.stockQty);
 const productVariants=Array.isArray(p.variants)?p.variants:[];
 const productExtras=Array.isArray(p.extras)?p.extras:[];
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
 <label class="wide"><span><input type="checkbox" name="authenticPhoto" ${p.image&&p.authenticPhotoUrl===p.image?"checked":""}> Potvrđujem da je ovo autentična fotografija proizvoda iz Magnolije</span><span class="hint">Oznaka se prikazuje kupcima samo za potvrđenu fotografiju. Ne potvrđujte ilustracije ili primjer buketa. Ako zamijenite fotografiju, morate je ponovo potvrditi.</span></label>
 <div class="wide product-video-admin">
  <strong>Video prikaz proizvoda (opcionalno)</strong>
  <p class="hint">Dodaj kratak MP4 ili WebM video buketa. Kupci ga mogu pogledati u detaljima proizvoda. Preporuka: 5–15 sekundi, najviše 20 MB.</p>
  <label>Odaberi video<input name="videoFile" type="file" accept="video/mp4,video/webm"></label>
  <label>URL / putanja videa<input name="video" value="${esc(p.video||"")}" placeholder="/api/media?id=..."></label>
  <video class="product-video-preview" controls playsinline preload="metadata" ${p.video?"":"hidden"} src="${esc(p.video||"")}"></video>
  <button type="button" class="small-btn danger" data-remove-product-video ${p.video?"":"hidden"}>Ukloni video iz proizvoda</button>
 </div>
 <label class="wide">Alternativni tekst fotografije<input name="imageAlt" value="${esc(p.imageAlt||p.name||"")}" placeholder="Kratak opis fotografije radi pristupačnosti"></label>
 <label>Oznaka na kartici<input name="badge" list="productBadgeOptions" value="${esc(p.badge||"")}" placeholder="Bestseller, Novo, Preporuka cvjećara..."><datalist id="productBadgeOptions"><option value="Bestseller"><option value="Novo"><option value="Preporuka cvjećara"><option value="Sezonski izbor"><option value="Poklon favorit"></datalist><span class="hint">Oznaka se prikazuje na fotografiji proizvoda.</span></label>
 <label>Ključne riječi<input name="tags" value="${esc(Array.isArray(p.tags)?p.tags.join(", "):(p.tags||""))}" placeholder="ruže, roze, poklon"></label>
 <label class="wide">Veličine / cjenovne varijante istog proizvoda (Naziv|cijena|English name|nabavna cijena KM)<textarea name="variants" rows="4" placeholder="Manji buket|45|Small bouquet|18\nBogati buket|65|Deluxe bouquet|27\nPremium buket|85|Premium bouquet|36">${esc(productVariants.map(x=>x.name+"|"+(x.price||0)+"|"+(x.nameEn||"")+"|"+(x.costPrice??"")).join("\n"))}</textarea><span class="hint">Jedan red = jedna opcija. Npr. Manji / Standard / Bogatiji / Premium. Kupac bira varijantu na istom proizvodu. Četvrta kolona je interna nabavna cijena (KM).</span></label>
 <label class="wide">Dodaci uz proizvod (Naziv|doplata|English name|nabavna cijena KM)<textarea name="extras" rows="3" placeholder="Čestitka|3|Greeting card|1\nČokolada|8|Chocolate|5\nPlišana igračka|15|Teddy bear|9">${esc(productExtras.map(x=>x.name+"|"+(x.price||0)+"|"+(x.nameEn||"")+"|"+(x.costPrice??"")).join("\n"))}</textarea><span class="hint">Kupac može izabrati više dodataka; treća kolona je engleski naziv, četvrta interna nabavna cijena (KM).</span></label>
 <label>Stanje / zaliha<input name="stockQty" type="number" min="0" step="1" value="${stockValue}" placeholder="Prazno = ne prati se"><span class="hint">Interna evidencija, nije automatsko skidanje zaliha.</span></label>
 <label>Upozori kada zaliha padne na<input name="lowStockThreshold" type="number" min="0" step="1" value="${p.lowStockThreshold??2}"></label>
  <label>Status dostupnosti<select name="availabilityStatus"><option value="available" ${(p.availabilityStatus||"available")==="available"?"selected":""}>Dostupno</option><option value="made-to-order" ${p.availabilityStatus==="made-to-order"?"selected":""}>Po narudžbi</option><option value="unavailable" ${p.availabilityStatus==="unavailable"?"selected":""}>Trenutno nedostupno</option></select><span class="hint">Kupac vidi status na kartici proizvoda.</span></label>
 <label>Redoslijed prikaza<input name="sortOrder" type="number" value="${Number(p.sortOrder)||99}"></label>
 <label class="wide">Interna napomena (ne prikazuje se kupcima)<textarea name="internalNote" rows="2" placeholder="Dobavljač, sezonska napomena, detalji izrade...">${esc(p.internalNote||"")}</textarea></label>
 <div><label class="checkline"><input type="checkbox" name="featured" ${p.featured?"checked":""}> Izdvojen proizvod na početnoj</label><label class="checkline"><input type="checkbox" name="available" ${p.available!==false?"checked":""}> Prikazuj na web-shopu</label></div>
 <div class="form-actions"><button type="button" class="secondary" id="cancelProduct">Odustani</button><button class="primary" type="submit">Sačuvaj proizvod</button></div>`;
 $("productList").prepend(form);
 // Keep an editor draft in this tab only, so an accidental refresh or navigation
 // does not erase a long product description. File inputs are deliberately excluded.
 const draftKey="magnolija-product-draft:"+String(p.id||"new");
 let draftTimer=null;
 const clearProductDraft=()=>{clearTimeout(draftTimer);try{sessionStorage.removeItem(draftKey);}catch(error){}};
 const captureProductDraft=()=>{
  clearTimeout(draftTimer);
  draftTimer=setTimeout(()=>{
   try{
    const fields={};
    form.querySelectorAll("[name]").forEach(field=>{
     if(field.type==="file"||!field.name||field.name==="authenticPhoto")return;
     fields[field.name]=field.type==="checkbox"?field.checked:field.value;
    });
    sessionStorage.setItem(draftKey,JSON.stringify({savedAt:Date.now(),fields}));
   }catch(error){console.warn("Nacrt proizvoda nije sačuvan u ovoj sesiji:",error);}
  },450);
 };
 try{
  const saved=JSON.parse(sessionStorage.getItem(draftKey)||"null");
  if(saved?.fields&&Date.now()-Number(saved.savedAt||0)<12*60*60*1000&&confirm("Pronađen je nespremljeni nacrt ovog proizvoda. Želite li vratiti posljednje unesene izmjene?")){
   Object.entries(saved.fields).forEach(([name,value])=>{
    const field=[...form.querySelectorAll("[name]")].find(item=>item.name===name&&item.type!=="file"&&item.name!=="authenticPhoto");
    if(field){if(field.type==="checkbox")field.checked=Boolean(value);else field.value=String(value??"");}
   });
  }
 }catch(error){console.warn("Nacrt proizvoda nije moguće pročitati:",error);}
 form.addEventListener("input",captureProductDraft);
 form.addEventListener("change",captureProductDraft);
 let previewObjectUrl=null;
 const releasePreviewUrl=()=>{if(previewObjectUrl){URL.revokeObjectURL(previewObjectUrl);previewObjectUrl=null;}};
 $("cancelProduct").onclick=()=>{clearProductDraft();releasePreviewUrl();form.remove();};
 const imageInput=form.querySelector('[name="imageFile"]');
 const authenticInput=form.querySelector('[name="authenticPhoto"]'),imageUrlInput=form.querySelector('[name="image"]');
 if(imageUrlInput.value!==String(p.image||""))authenticInput.checked=false;
 imageUrlInput.addEventListener("input",()=>{authenticInput.checked=false;});
 imageInput.addEventListener("change",()=>{authenticInput.checked=false;});

 imageInput.onchange=()=>{const file=imageInput.files?.[0];if(!file)return;releasePreviewUrl();const preview=form.querySelector(".product-image-preview");let img=preview.querySelector("img");if(!img){img=document.createElement("img");img.id="productImagePreview";img.alt="Nova fotografija proizvoda";preview.append(img);}previewObjectUrl=URL.createObjectURL(file);img.src=previewObjectUrl;preview.hidden=false;};
  const videoInput=form.querySelector('[name="videoFile"]'),videoPreview=form.querySelector(".product-video-preview"),videoUrlInput=form.querySelector('[name="video"]'),removeVideoButton=form.querySelector('[data-remove-product-video]');
  let videoPreviewUrl=null;
  videoInput.onchange=()=>{const file=videoInput.files?.[0];if(!file)return;if(!["video/mp4","video/webm"].includes(file.type)){videoInput.value="";showStatus("Odaberite MP4 ili WebM video.",true);return;}if(file.size>20*1024*1024){videoInput.value="";showStatus("Video može imati najviše 20 MB.",true);return;}if(videoPreviewUrl)URL.revokeObjectURL(videoPreviewUrl);videoPreviewUrl=URL.createObjectURL(file);videoPreview.src=videoPreviewUrl;videoPreview.hidden=false;removeVideoButton.hidden=false;};
  removeVideoButton.onclick=()=>{videoInput.value="";videoUrlInput.value="";videoPreview.pause();videoPreview.removeAttribute("src");videoPreview.load();videoPreview.hidden=true;removeVideoButton.hidden=true;};
 form.onsubmit=async e=>{
  e.preventDefault();
  const submitButton=form.querySelector('button[type="submit"]');
  if(submitButton?.disabled)return;
  if(submitButton){submitButton.disabled=true;submitButton.textContent="Čuvanje...";}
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
  const item={...p,video:String(fd.get("video")||"").trim(),variants,extras,longDescription:String(fd.get("longDescription")||"").trim(),longDescriptionEn:String(fd.get("longDescriptionEn")||"").trim(),details:String(fd.get("details")||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean),detailsEn:String(fd.get("detailsEn")||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean),careInstructions:String(fd.get("careInstructions")||"").trim(),careInstructionsEn:String(fd.get("careInstructionsEn")||"").trim(),id:String(fd.get("id")).trim(),nameEn:String(fd.get("nameEn")||"").trim(),descriptionEn:String(fd.get("descriptionEn")||"").trim(),sku:String(fd.get("sku")||"").trim(),name:String(fd.get("name")).trim(),category:String(fd.get("category")).trim(),description:String(fd.get("description")).trim(),price:productPrice,image:String(fd.get("image")||"").trim(),imageAlt:String(fd.get("imageAlt")||"").trim(),badge:String(fd.get("badge")||"").trim(),occasion:String(fd.get("occasion")||"").trim(),tags:String(fd.get("tags")||"").split(",").map(x=>x.trim()).filter(Boolean),stockQty,lowStockThreshold,costPrice:productCost,availabilityStatus:["available","made-to-order","unavailable"].includes(String(fd.get("availabilityStatus")||""))?String(fd.get("availabilityStatus")):"available",sortOrder:Number(fd.get("sortOrder"))||99,internalNote:String(fd.get("internalNote")||"").trim(),featured:fd.has("featured"),available:fd.has("available")};
   const file=fd.get("imageFile");if(file&&file.size){item.image=await uploadImage(file);item.studioCutout=null;item.studioSource=null;item.studioTransform=null;}const videoFile=fd.get("videoFile");if(videoFile&&videoFile.size)item.video=await uploadVideo(videoFile);if(item.image&&!item.imageAlt)item.imageAlt=item.name;await ensureProductSocialImage(item.image).catch(error=>console.warn("Facebook preview",error));item.authenticPhotoUrl=fd.get("authenticPhoto")==="on"&&item.image&&String(item.id)!=="mystery-bouquet"?item.image:null;
   const list=[...(state.data.products||[])];const index=list.findIndex(x=>String(x.id)===String(item.id));if(index>=0&&(!id||String(item.id)!==String(id)))throw new Error("Ovaj interni ID već koristi drugi proizvod. Unesite jedinstvenu oznaku.");if(index>=0)list[index]=item;else list.push(item);
   await api("products","PUT",list);clearProductDraft();state.data.products=list;
   const categoriesNext=[...(state.data.categories||[])];
   if(item.category&&!categoriesNext.some(x=>String(x.name).toLocaleLowerCase("bs")===item.category.toLocaleLowerCase("bs"))){
    const slug=item.category.toLocaleLowerCase("bs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    categoriesNext.push({id:slug||"kategorija-"+Date.now(),name:item.category,sortOrder:categoriesNext.length+1,active:true});
    await api("categories","PUT",categoriesNext);state.data.categories=categoriesNext;
   }
   renderProducts();updateStats();releasePreviewUrl();form.remove();showStatus("Proizvod je sačuvan. Nabavna cijena i interna evidencija ostaju skriveni od kupaca.");
  }catch(err){
   if(submitButton){submitButton.disabled=false;submitButton.textContent="Sačuvaj proizvod";}
   showStatus(err.message,true);
  }
 };
}
async function deleteProduct(id){const product=(state.data.products||[]).find(p=>String(p.id)===String(id));if(!product)return;const name=String(product.name||"ovaj proizvod");if(!confirm("Da li sigurno želiš obrisati proizvod „"+name+"“?\n\nProizvod će biti uklonjen iz kataloga. Već zaprimljene narudžbe i njihove historijske stavke ostaju sačuvane. Ovu radnju nije moguće automatski poništiti."))return;const list=state.data.products.filter(p=>String(p.id)!==String(id));try{await api("products","PUT",list);state.data.products=list;renderProducts();updateStats();showStatus("Proizvod „"+name+"“ je obrisan iz kataloga. Historija narudžbi je sačuvana.");}catch(e){showStatus(e.message,true);}}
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
// Keep the shop photo unchanged. Generate a separate JPEG only for link previews.
async function ensureProductSocialImage(image){
 let url;try{url=new URL(image,location.origin);}catch{return;}
 const id=url.searchParams.get("id")||"";
 if(url.origin!==location.origin||url.pathname!=="/api/media"||!/^[a-zA-Z0-9-]{10,80}$/.test(id))return;
 const preview="/slike-proizvoda/"+id+"/og/preview.jpg";
 if((await fetch(preview,{method:"HEAD",cache:"no-store"})).ok)return;
 const response=await fetch(url);if(!response.ok)throw Error("Originalna fotografija nije dostupna.");
 const bitmap=await createImageBitmap(await response.blob());
 try{
  const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const context=canvas.getContext("2d",{alpha:false});if(!context)throw Error("JPEG pregled nije dostupan.");
  context.fillStyle="#ffffff";context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  let jpeg;for(const quality of [.88,.78,.68,.58]){jpeg=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));if(jpeg&&jpeg.size<=500*1024)break;}
  if(!jpeg||jpeg.size>500*1024)throw Error("JPEG pregled je prevelik.");
  const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(jpeg);});
  const saved=await fetch("/api/admin?resource=social-image",{method:"POST",headers:{"Content-Type":"application/json",...authHeaders()},credentials:"include",body:JSON.stringify({id,base64})});
  if(!saved.ok)throw Error("JPEG pregled nije spremljen.");
 }finally{bitmap.close?.();}
}
async function uploadVideo(file){
 if(!["video/mp4","video/webm"].includes(file.type))throw new Error("Video mora biti MP4 ili WebM.");
 if(file.size>20*1024*1024)throw new Error("Video može imati najviše 20 MB.");
 const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(file);});
 const response=await fetch("/api/admin?resource=video",{method:"POST",headers:{"Content-Type":"application/json",...authHeaders()},credentials:"include",body:JSON.stringify({contentType:file.type,base64})});
 const data=await response.json();if(!response.ok)throw new Error(data.error||"Video nije sačuvan.");return data.url;
}

function renderJsonForm(resource,targetId=null,onlyKeys=null){
 const box=$(targetId||resource+"Form"),data=state.data[resource]||{};
 const integrationKeys=["notificationEmail","googleAnalyticsId","googleSiteVerification","facebook","instagram","tiktok"];
 const fieldMarkup=([key,value])=>{
  const label=({deliveryPromoEnabled:"Aktiviraj akcijski period",deliveryPromoStartDate:"Početak (od 00:00)",deliveryPromoEndDate:"Završetak (od 00:00 vraća redovnu cijenu)",deliveryPromoPrice:"Akcijska cijena dostave (KM)"})[key]||labels[key]||key;
  if(["deliveryPromoStartDate","deliveryPromoEndDate"].includes(key))return `<div class="field"><label>${esc(label)}<input type="date" data-key="${esc(key)}" value="${esc(value)}"></label></div>`;
  if(typeof value==="boolean")return `<div class="field"><label class="checkline"><input type="checkbox" data-key="${esc(key)}" ${value?"checked":""}> ${esc(label)}</label></div>`;
  const isImage=["logo","heroImage"].includes(key),isLong=typeof value==="string"&&(value.length>90||/Text|Description|Story|Promise|Values|Lead|delivery|terms/i.test(key));
  return `<div class="field ${isLong?"wide":""}"><label>${esc(label)}${isImage?'<span class="hint"> · putanja ili URL fotografije</span>':""}${isLong?'<textarea data-key="'+esc(key)+'" rows="3">'+esc(value)+'</textarea>':'<input data-key="'+esc(key)+'" value="'+esc(value)+'" '+(typeof value==="number"?'type="number" step="any"':(["email","notificationEmail"].includes(key)?'type="email"':(["companyProfileUrl","mapsUrl","facebook","instagram","tiktok"].includes(key)?'type="url"':'')) )+'>'}</label></div>`;
 };
 let entries=Object.entries(data).filter(([key])=>(!onlyKeys||onlyKeys.includes(key))&&!key.endsWith("En")&&!(resource==="settings"&&(["shipping","freeShippingFrom"].includes(key)||(!targetId&&integrationKeys.includes(key))||(!targetId&&key==="deliveryPriceOther"))));
 if(resource==="settings"&&!targetId){
  const groups=[
   ["KONTAKT I PODACI TRGOVINE",["shopName","tagline","logo","phone","whatsapp","email","address","businessHours","delivery"]],
   ["REGISTROVANO POSLOVANJE",["registeredBusinessName","businessOwner","businessAddress","businessJib","companyProfileUrl","mapsUrl"]],
   ["CIJENE I PODRUČJE DOSTAVE",["deliveryPriceTuzla"]],
   ["AKCIJSKI PERIOD DOSTAVE",["deliveryPromoEnabled","deliveryPromoStartDate","deliveryPromoEndDate","deliveryPromoPrice"]]
  ];
  const used=new Set();
  box.innerHTML=groups.map(([title,keys])=>{
   const selected=entries.filter(([key])=>keys.includes(key));selected.forEach(([key])=>used.add(key));
   return selected.length?`<section class="settings-group"><h3>${title}</h3><div class="settings-group-fields">${selected.map(fieldMarkup).join("")}</div></section>`:"";
  }).join("");
  used.add("dailyBouquetId");
  const chosen=String(data.dailyBouquetId||"");
  const options=(state.data.products||[]).filter(p=>p.id!=="mystery-bouquet"&&(p.available!==false||String(p.id)===chosen)).map(p=>`<option value="${esc(p.id)}" ${String(p.id)===chosen?"selected":""}>${esc(p.name)} · ${esc(p.price)} KM</option>`).join("");
  box.innerHTML+=`<section class="settings-group"><h3>BUKET DANA</h3><div class="settings-group-fields"><div class="field"><label>Odaberi artikal<select data-key="dailyBouquetId"><option value="">Ne prikazuj Buket dana</option>${options}</select></label><p class="hint">Odabrani artikal ostaje istaknut do sljedeće izmjene.</p></div></div></section>`;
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
 const badge=document.querySelector('[data-tab="orders"] .order-notification-count:not(.payment-pending-count)');
 if(badge){badge.textContent="";badge.hidden=true;}
 const alert=$("orderNotification");if(alert)alert.hidden=true;
 document.title="Administracija | Cvjećara Magnolija";
}
function playOrderAlertSound(test=false){
 if(!orderSoundEnabled&&!test)return;
 const AudioContextCtor=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextCtor)return;
 try{
  if(!orderSoundContext)orderSoundContext=new AudioContextCtor();
  if(orderSoundContext.state==="suspended")orderSoundContext.resume().catch(()=>{});
  const ctx=orderSoundContext,osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
  osc.type="sine";osc.frequency.setValueAtTime(880,now);osc.frequency.setValueAtTime(660,now+.16);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.16,now+.025);gain.gain.setValueAtTime(.12,now+.15);gain.gain.exponentialRampToValueAtTime(.0001,now+.34);
  osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.36);
 }catch{}
}
function updateOrderSoundControls(){
 const label=orderSoundEnabled?"Isključi zvuk":"Uključi zvuk";
 const main=$("toggleOrderSound");if(main)main.textContent=label;
 document.querySelectorAll("[data-toggle-order-sound]").forEach(button=>button.textContent=label);
}
function toggleOrderSound(){
 orderSoundEnabled=!orderSoundEnabled;
 localStorage.setItem("magnolija-order-sound",orderSoundEnabled?"on":"off");
 updateOrderSoundControls();
 if(orderSoundEnabled)playOrderAlertSound(true);
}
$("toggleOrderSound")?.addEventListener("click",toggleOrderSound);
function notifyNewOrders(incoming){
 incoming.forEach(order=>newOrderIds.add(order.id));
 if(state.tab==="orders")renderOrders();
 if(orderSoundEnabled&&!window.MagnoliaNative?.postMessage)playOrderAlertSound();
 orderNotificationCount+=incoming.length;
 const badge=document.querySelector('[data-tab="orders"]');
 if(badge){
  let count=badge.querySelector(".order-notification-count:not(.payment-pending-count)");
  if(!count){count=document.createElement("span");count.className="order-notification-count";badge.append(count);}
  count.textContent=String(orderNotificationCount);count.hidden=false;
 }
 document.title="("+orderNotificationCount+") Nova narudžba | Magnolija";
 const alert=$("orderNotification");if(!alert)return;
 const names=incoming.slice(0,3).map(o=>(o.customer?.name||"Kupac")+" · #"+String(o.id||"").slice(0,8).toUpperCase());
 const more=incoming.length>3?" i još "+(incoming.length-3):"";
 alert.innerHTML='<div class="order-notification-copy"><strong>Nova narudžba je zaprimljena</strong><span>'+incoming.length+' nova narudžba'+(incoming.length===1?"":"")+' · '+names.map(esc).join(" / ")+more+'</span></div><div class="order-notification-actions"><button type="button" class="secondary" data-toggle-order-sound>'+(orderSoundEnabled?"Isključi zvuk":"Uključi zvuk")+'</button><button type="button" class="primary" data-open-new-orders>Otvori narudžbe</button><button type="button" class="ghost" data-dismiss-order-notice aria-label="Zatvori obavijest">×</button></div>';
 alert.hidden=false;
 alert.querySelector("[data-toggle-order-sound]")?.addEventListener("click",toggleOrderSound);
 alert.querySelector("[data-open-new-orders]")?.addEventListener("click",()=>{switchTab("orders");clearOrderNotification();});
 alert.querySelector("[data-dismiss-order-notice]")?.addEventListener("click",()=>{alert.hidden=true;});
 if(window.MagnoliaNative&&typeof window.MagnoliaNative.notifyOrder==="function"){
  try{window.MagnoliaNative.notifyOrder("Nova narudžba – Cvjećara Magnolija",names.join("\n")+more,incoming.map(o=>o.id).join(","));}catch{}
 }else if(!window.MagnoliaNative?.postMessage&&"Notification" in window&&Notification.permission==="granted"){
  try{new Notification("Nova narudžba – Cvjećara Magnolija",{body:names.join("\n")+more,tag:"magnolija-new-order"});}catch{}
 }
}
async function loadOrders(){
 // Coalesce manual refreshes, tab changes and timer ticks into one request.
 // This prevents overlapping network calls and out-of-order state updates.
 if(orderLoadPromise)return orderLoadPromise;
 const request=(async()=>{
  // Poll only the newest 50 orders. Keep the initial full 500-order history
  // in memory so search, filters, dashboard and reports remain unchanged.
  const fresh=await api("recentOrders");
  const incoming=knownOrderIds===null?[]:fresh.slice(0,50).filter(o=>!knownOrderIds.has(o.id));
  const byId=new Map((state.orders||[]).map(order=>[order.id,order]));
  const reports=fresh.filter(o=>{const previous=byId.get(o.id);return previous&&reportedPayment(o)&&(o.customer?.paymentReportedAt!==previous.customer?.paymentReportedAt||o.customer?.paymentProofAt!==previous.customer?.paymentProofAt);});
  fresh.forEach(order=>byId.set(order.id,order));
  state.orders=[...byId.values()].sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
  if(knownOrderIds===null)knownOrderIds=new Set();
  fresh.forEach(order=>knownOrderIds.add(order.id));
  if(state.tab==="orders")renderOrders();updateStats();
  if(state.tab==="dashboard")renderDashboard();
  if(state.tab==="business")renderBusinessCenter();
  if(incoming.length)notifyNewOrders(incoming);
  if(reports.length){const message=reports.length+" prijavljena uplata čeka provjeru računa. "+reports.map(o=>o.customer?.paymentReference||o.id.slice(0,8)).join(", ");showStatus(message);if(orderSoundEnabled&&!incoming.length)playOrderAlertSound();}
 })();
 orderLoadPromise=request;
 try{return await request;}
 finally{if(orderLoadPromise===request)orderLoadPromise=null;}
}
function startOrderPolling(){
 if(orderPollTimer)clearInterval(orderPollTimer);
 // Background polling is paused while the app is not visible to reduce
 // WebView CPU use, battery drain and unnecessary network activity.
 orderPollTimer=setInterval(()=>{if(!document.hidden)loadOrders().catch(()=>{});},30000);
 if(!visibilityPollBound){
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)loadOrders().catch(()=>{});});
  visibilityPollBound=true;
 }
}
function recipientDeliveryMarkup(o){
 const c=o.customer||{},gift=c.gift||{},d=c.delivery||{};
 return '<!doctype html><html lang="bs"><head><meta charset="utf-8"><title>Diskretna dostavnica</title><style>body{font:16px Arial,sans-serif;max-width:650px;margin:40px auto;padding:20px;color:#29392e}h1{font:24px Georgia,serif}p{line-height:1.6}</style></head><body><h1>Cvjećara Magnolija</h1><h2>Diskretna dostavnica</h2><p>Primalac: '+esc(gift.recipientName||c.recipientName||"Po dogovoru")+'</p><p>Termin: '+esc(d.date||"Po dogovoru")+' '+esc(d.label||"")+'</p><p>Poklon iz Cvjećare Magnolija. Za pitanja: 062 149 150.</p><script>window.onload=()=>window.print();</script></body></html>';
}
function printRecipientDelivery(id){
 const o=(state.orders||[]).find(item=>item.id===id);if(!o)return;
 const w=window.open("","_blank","width=750,height=650");if(!w){showStatus("Pregled štampe je blokiran.",true);return;}
 w.document.open();w.document.write(recipientDeliveryMarkup(o));w.document.close();
}
function printOrder(id){
 const o=(state.orders||[]).find(item=>item.id===id);if(!o)return;
 const c=o.customer||{},delivery=c.delivery||{},gift=c.gift||{};
 const rows=(o.items||[]).map(item=>"<tr><td>"+esc(item.name)+(item.variantName?" · "+esc(item.variantName):"")+"</td><td>"+esc(item.qty)+"</td><td>"+(item.unitPrice===null?"Na upit":money(item.unitPrice*item.qty))+"</td></tr>").join("");
 const w=window.open("","_blank","width=820,height=900");
 if(!w){showStatus("Pregled štampe je blokiran. Dozvolite iskačuće prozore za administraciju.",true);return;}
 const page=`<!doctype html><html lang="bs"><head><meta charset="utf-8"><title>Narudžba ${esc(o.id.slice(0,8))} | Magnolija</title><style>body{font:14px Arial,sans-serif;color:#292929;max-width:760px;margin:35px auto;padding:0 20px}h1{font:26px Georgia,serif;color:#29392e;margin-bottom:4px}.muted{color:#777;font-size:12px}.head{display:flex;justify-content:space-between;border-bottom:2px solid #29392e;padding-bottom:18px}.block{margin:22px 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}h2{font-size:15px;margin:0 0 8px}p{line-height:1.55;margin:3px 0}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #ddd;font-size:12px}th{background:#f5f1ec}.total{text-align:right;font-weight:bold;font-size:18px;margin-top:18px}.note{padding:12px;background:#f7f3ee;margin-top:14px;white-space:pre-wrap}@media print{body{margin:0 auto}}</style></head><body><div class="head"><div><h1>Cvjećara Magnolija</h1><div class="muted">INTERNO – samo za osoblje cvjećare</div></div><div style="text-align:right"><strong>#${esc(o.id.slice(0,8).toUpperCase())}</strong><p>${esc(new Date(o.createdAt).toLocaleString("bs-BA"))}</p><p>Status: ${esc(o.status||"Novo")}</p></div></div><div class="grid block"><div><h2>Podaci kupca</h2><p>${esc(c.name||"")}</p><p>${esc(c.phone||"")}</p><p>${esc(c.email||"")}</p><p>${esc(c.address||"")}</p><p>Grad: ${esc(c.city||"")}</p></div><div><h2>Dostava i primalac</h2><p>${esc(delivery.date||"Po dogovoru")} ${esc(delivery.label||"")}</p><p>Primalac: ${esc(gift.recipientName||c.recipientName||"Nije naveden")}</p><p>Telefon: ${esc(gift.recipientPhone||c.recipientPhone||"Nije naveden")}</p><p>${(gift.anonymous||c.senderAnonymous)?"ANONIMNO – ne predavati ovaj interni dokument primaocu.":""}</p></div></div><div class="block"><h2>Proizvodi</h2><table><thead><tr><th>Proizvod</th><th>Količina</th><th>Iznos</th></tr></thead><tbody>${rows}</tbody></table><p class="muted">Plaćanje: ${esc(o.paymentMethod||"Pouzećem")}</p><p class="muted">Dostava: ${money(o.shipping)} · Popust: ${money(c.discount||0)}</p><div class="total">Ukupno: ${o.total===null?"Potvrđuje se":money(o.total)}</div></div>${gift.message?`<div class="note"><strong>Poruka za čestitku:</strong><br>${esc(gift.message)}</div>`:""}${o.dedication?`<div class="note"><strong>Napomena:</strong><br>${esc(o.dedication)}</div>`:""}<p class="muted" style="margin-top:28px">Hvala što ste odabrali Cvjećaru Magnolija.</p><script>window.onload=()=>window.print();</script></body></html>`;
 w.document.open();w.document.write(page);w.document.close();
}
function googleReviewStatus(o){
 const c=o.customer||{};
 if(c.reviewSentAt)return "Prihvaćeno za slanje (Resend)";
 if(c.reviewFailedAt)return "Slanje nije potvrđeno – nema automatskog ponavljanja";
 if(c.reviewAttemptedAt)return "Pokušaj evidentiran – provjeriti Resend";
 if(c.reviewCancelledAt)return "Pristanak povučen";
 if(c.reviewConsent!==true||!c.reviewConsentAt)return "Bez pristanka – ne šalje se";
 if(c.reviewDueAt&&o.status==="Završeno")return "Čeka termin slanja";
 return "Čeka završetak narudžbe";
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
 (o.paymentMethod==="Virman"?section("Uplata na poslovni račun",'<div class="order-modal-grid">'+field("Status uplate",c.paymentStatus||"Čeka uplatu")+field("Referenca",c.paymentReference)+field("Kupac prijavio uplatu",c.paymentReportedAt?new Date(c.paymentReportedAt).toLocaleString("bs-BA"):"Ne")+field("Potvrda priložena",c.paymentProofAt?new Date(c.paymentProofAt).toLocaleString("bs-BA"):"Ne")+field("Ručna potvrda",c.paymentConfirmedAt?new Date(c.paymentConfirmedAt).toLocaleString("bs-BA"):"Ne")+field("Primljeni iznos",c.paymentVerifiedAmount?money(c.paymentVerifiedAmount):"—")+'</div>'+(c.paymentProofAt?'<button class="secondary" type="button" data-payment-proof>Preuzmi potvrdu (privatno)</button>':"")+(!c.paymentConfirmedAt&&o.status!=="Otkazano"?'<p>Provjerite stvarni promet na poslovnom računu. Priložena slika nije dokaz da su sredstva primljena.</p><button class="primary" type="button" data-confirm-payment>Ručno potvrdi primljenu uplatu</button>':"")):"")+
 section("Google recenzija",'<div class="order-modal-grid">'+field("Pristanak",c.reviewConsent===true&&c.reviewConsentAt?"Da":"Ne")+field("Evidencija pristanka",c.reviewConsentAt?new Date(c.reviewConsentAt).toLocaleString("bs-BA",{timeZone:"Europe/Sarajevo"}):"—")+field("Status poziva",googleReviewStatus(o))+field("Najranije slanje",c.reviewDueAt?new Date(c.reviewDueAt).toLocaleString("bs-BA",{timeZone:"Europe/Sarajevo"}):"—")+field("Prihvaćeno za slanje",c.reviewSentAt?new Date(c.reviewSentAt).toLocaleString("bs-BA",{timeZone:"Europe/Sarajevo"}):"—")+'</div>'+(c.reviewConsent===true&&c.reviewConsentAt&&!c.reviewCancelledAt&&!c.reviewAttemptedAt&&!c.reviewSentAt?'<button type="button" class="secondary" data-cancel-review>Povuci pristanak na zahtjev kupca</button>':""))+
 section("Dostava i primalac",'<div class="order-modal-grid">'+field("Datum dostave",delivery.date)+field("Termin",delivery.label)+field("Primalac",gift.recipientName||c.recipientName)+field("Telefon primaoca",gift.recipientPhone||c.recipientPhone)+field("Pošiljalac",gift.anonymous||c.senderAnonymous?"Anoniman – NE OTKRIVATI":"Naveden")+'</div>'+(gift.anonymous||c.senderAnonymous?'<p class="order-modal-note"><strong>ANONIMNA DOSTAVA</strong> – ne otkrivati ime, telefon, e-mail i interne napomene primaocu. Koristite diskretnu dostavnicu; provjerite čestitku prije uručenja.</p>':""))+
 section("Naručeni proizvodi",'<div class="order-modal-table-wrap"><table class="order-modal-table"><thead><tr><th>Proizvod</th><th>Količina</th><th>Cijena/kom.</th><th>Iznos</th></tr></thead><tbody>'+(rows||'<tr><td colspan="4">Nema stavki.</td></tr>')+'</tbody></table></div>')+
 '<div class="order-modal-total"><div><span>Dostava</span><strong>'+money(o.shipping)+'</strong></div><div><span>Popust</span><strong>'+money(c.discount||0)+'</strong></div><div class="grand"><span>Ukupno za naplatu</span><strong>'+(o.total===null?"Potvrđuje se":money(o.total))+'</strong></div></div>'+
 ((gift.message||o.dedication)?section("Poruke i napomene",(gift.message?'<div class="order-modal-note"><span>Poruka za čestitku</span><p>'+esc(gift.message)+'</p></div>':"")+(o.dedication?'<div class="order-modal-note"><span>Napomena uz narudžbu</span><p>'+esc(o.dedication)+'</p></div>':"")):"")+
 (c.coupon?.code?section("Promotivni kod",'<p>'+esc(c.coupon.code)+'</p>'):"")+
 '</div><footer class="order-modal-footer"><button type="button" class="secondary" data-modal-print>Štampaj interno</button>'+(gift.anonymous||c.senderAnonymous?'<button type="button" class="secondary" data-recipient-print>Diskretna dostavnica</button>':"")+'<button type="button" class="primary" data-modal-close>Zatvori pregled</button></footer></article>';
 const close=()=>modal.remove();modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest("[data-modal-close],.order-modal-close"))close();});
 const proofButton=modal.querySelector("[data-payment-proof]");
 if(proofButton)proofButton.addEventListener("click",async()=>{proofButton.disabled=true;try{const proof=await api("paymentProof","POST",{id});if(!["image/jpeg","image/png"].includes(proof.contentType))throw Error("Neispravan format potvrde.");const file=new Blob([Uint8Array.from(atob(proof.base64),c=>c.charCodeAt(0))],{type:"application/octet-stream"}),url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download="potvrda-"+id.slice(0,8)+(proof.contentType==="image/png"?".png":".jpg");a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(e){showStatus(e.message,true);}finally{proofButton.disabled=false;}});
 const confirmPayment=modal.querySelector("[data-confirm-payment]");
 if(confirmPayment)confirmPayment.addEventListener("click",async()=>{const input=prompt("Unesite stvarni iznos u KM koji ste provjerili na bankovnom računu:",o.total===null?"":Number(o.total).toFixed(2));if(input===null)return;const amount=Number(input.trim().replace(",","."));if(!Number.isFinite(amount)||amount<=0){showStatus("Unesite ispravan iznos.",true);return;}if(!confirm("Potvrđujete da je "+amount.toFixed(2)+" KM stvarno primljeno na poslovnom računu?"))return;confirmPayment.disabled=true;try{const result=await api("orders","PATCH",{id,confirmPayment:true,verifiedAmount:amount});o.customer=result.customer;close();updatePaymentCounter();renderOrders();openOrderDetails(id);showStatus(result.emailSent?"Uplata potvrđena; e-mail kupcu poslan.":result.emailAvailable?"Uplata potvrđena, ali e-mail nije poslan. Kontaktirajte kupca.":"Uplata potvrđena; kupac nije unio e-mail.");}catch(e){showStatus(e.message,true);confirmPayment.disabled=false;}});
 const cancelReview=modal.querySelector("[data-cancel-review]");
 if(cancelReview)cancelReview.addEventListener("click",async()=>{if(!confirm("Želite li trajno zaustaviti poziv za ovu narudžbu?"))return;cancelReview.disabled=true;try{const result=await api("orders","PATCH",{id,cancelReview:true});c.reviewCancelledAt=result.cancelledAt;c.reviewDueAt=null;close();renderOrders();openOrderDetails(id);}catch(e){showStatus(e.message,true);cancelReview.disabled=false;}});
 modal.querySelector("[data-modal-print]").addEventListener("click",()=>printOrder(id));
 modal.querySelector("[data-recipient-print]")?.addEventListener("click",()=>printRecipientDelivery(id));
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
  if(statusFilter==="bank-pending"?(!awaitingPayment(o)||reportedPayment(o)):statusFilter==="bank-reported"?!reportedPayment(o):statusFilter!=="all"&&o.status!==statusFilter)return false;
  if(cityFilter!=="all"&&String(c.city||"").trim()!==cityFilter)return false;
  if(dateFrom&&created<dateFrom)return false;
  if(dateTo&&created>dateTo)return false;
  if(!query)return true;
  const haystack=[o.id,o.createdAt,o.status,c.name,c.phone,c.email,c.address,c.city,c.paymentReference,c.paymentStatus,d.date,d.label,g.recipientName,g.recipientPhone,g.message,o.dedication,...(o.items||[]).flatMap(i=>[i.name,i.variantName,...(i.extras||[]).map(x=>x.name)])].join(" ").toLocaleLowerCase("bs");
  return haystack.includes(query);
 });
 filtered.sort((a,b)=>{if(sort==="oldest")return new Date(a.createdAt)-new Date(b.createdAt);if(sort==="delivery")return String(a.customer?.delivery?.date||"9999-99-99").localeCompare(String(b.customer?.delivery?.date||"9999-99-99"))||new Date(b.createdAt)-new Date(a.createdAt);if(sort==="amount")return Number(b.total||0)-Number(a.total||0);return new Date(b.createdAt)-new Date(a.createdAt);});
 updatePaymentCounter();
 const summary=$("orderSummary");
 if(summary)summary.innerHTML='<span>Čeka uplatu: <strong>'+all.filter(o=>awaitingPayment(o)&&!reportedPayment(o)).length+'</strong></span><span>Prijavljeno – čeka provjeru: <strong>'+all.filter(reportedPayment).length+'</strong></span><span>Prikazano <strong>'+filtered.length+'</strong> od <strong>'+all.length+'</strong> narudžbi</span><span>Nove: <strong>'+all.filter(o=>o.status==="Novo").length+'</strong></span><span>Na obradi: <strong>'+all.filter(o=>["Potvrđeno","U pripremi","Poslano"].includes(o.status)).length+'</strong></span><span>Završene: <strong>'+all.filter(o=>o.status==="Završeno").length+'</strong></span><span>Otkazane: <strong>'+all.filter(o=>o.status==="Otkazano").length+'</strong></span><span>E-mail adrese: <strong>'+all.filter(o=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(o.customer?.email||""))).length+' / '+all.length+'</strong></span>';
 if(!filtered.length){box.innerHTML='<div class="empty">'+(all.length?'Nema narudžbi koje odgovaraju odabranom pretraživanju ili statusu.':'Još nema evidentiranih narudžbi. Nove narudžbe će se prikazati ovdje.')+'</div>';return;}
 const visibleOrders=filtered.slice(0,orderRenderLimit);
 box.innerHTML=visibleOrders.map(o=>{
  const delivery=o.customer?.delivery||{},gift=o.customer?.gift||{};
  const itemLines=(o.items||[]).map(i=>{
   const extras=(i.extras||[]).map(x=>x.name).filter(Boolean);
   return esc(i.name)+(i.variantName?" · "+esc(i.variantName):"")+" × "+i.qty+(extras.length?" · Dodaci: "+esc(extras.join(", ")):"")+" — "+(i.unitPrice===null?"cijena na upit":money(i.unitPrice*i.qty));
  }).join("<br>");
  const details=[
   itemLines,
   "Dostava: "+esc(delivery.date||"Po dogovoru")+" "+esc(delivery.label||""),
   "Dostava: "+money(o.shipping)+" · Popust: "+money(o.customer?.discount||0)+" · Ukupno: "+(o.total===null?"potvrđuje se":money(o.total)),
   "Plaćanje: "+esc(o.paymentMethod==="Virman"?"Uplata na račun · "+(o.customer?.paymentStatus||"Čeka uplatu"):o.paymentMethod||"Pouzećem"),
   o.paymentMethod==="Virman"&&o.customer?.paymentReference?"Referenca: "+esc(o.customer.paymentReference):"",
   o.customer?.recipientName?"Primalac: "+esc(o.customer.recipientName):"",
   o.customer?.recipientPhone?"Telefon primaoca: "+esc(o.customer.recipientPhone):"",
   gift.anonymous||o.customer?.senderAnonymous?"<strong>ANONIMNO – ne otkrivati pošiljaoca</strong>":"",
   gift.message?"Tekst čestitke: "+esc(gift.message):"",
   o.customer?.coupon?.code?"Promotivni kod: "+esc(o.customer.coupon.code):"",
   o.customer?.email?"E-mail: "+esc(o.customer.email):"E-mail nije unesen",
   o.dedication?"Napomena: "+esc(o.dedication):""
  ].filter(Boolean).join("<br>");
  return '<article class="order-card'+(newOrderIds.has(o.id)?" order-card-new":"")+'"><div><span class="order-meta">'+new Date(o.createdAt).toLocaleString("bs-BA")+' · #'+esc(o.id.slice(0,8))+(newOrderIds.has(o.id)?' <span class="order-new-badge">NOVA</span>':"")+'</span><h3>'+esc(o.customer?.name)+' · '+esc(o.customer?.phone)+'</h3><p>'+esc(o.customer?.address)+'</p><div class="order-details">'+details+'</div></div><div class="order-actions"><button type="button" class="small-btn" data-detail-order="'+esc(o.id)+'">Detalji</button>'+(o.customer?.email?'<a class="small-btn" href="mailto:'+esc(o.customer.email)+'">E-mail kupcu</a>':"")+'<button type="button" class="small-btn" data-print-order="'+esc(o.id)+'">Štampaj interno</button><select aria-label="Status narudžbe" data-order="'+esc(o.id)+'">'+["Novo","Potvrđeno","U pripremi","Poslano","Završeno","Otkazano"].map(s=>'<option '+(s===o.status?"selected":"")+'>'+s+'</option>').join("")+'</select></div></article>';
 }).join("");
 if(filtered.length>visibleOrders.length){
  const more=document.createElement("button");more.type="button";more.className="secondary order-load-more";more.textContent="Prikaži još "+Math.min(50,filtered.length-visibleOrders.length)+" narudžbi · preostalo "+(filtered.length-visibleOrders.length);
  more.addEventListener("click",()=>{orderRenderLimit+=50;renderOrders();});box.appendChild(more);
 }
 box.querySelectorAll("[data-detail-order]").forEach(button=>button.addEventListener("click",()=>{newOrderIds.delete(button.dataset.detailOrder);renderOrders();openOrderDetails(button.dataset.detailOrder);}));
  box.querySelectorAll("[data-print-order]").forEach(button=>button.addEventListener("click",()=>printOrder(button.dataset.printOrder)));
 box.querySelectorAll("[data-order]").forEach(sel=>sel.onchange=async()=>{
  const previous=state.orders.find(o=>o.id===sel.dataset.order)?.status;
  sel.disabled=true;
  try{
   const result=await api("orders","PATCH",{id:sel.dataset.order,status:sel.value});
   const order=state.orders.find(o=>o.id===sel.dataset.order);if(order){order.status=sel.value;if(result.customer)order.customer=result.customer;}newOrderIds.delete(sel.dataset.order);
   updateStats();renderOrders();showStatus("Status narudžbe je promijenjen.");
  }catch(e){sel.value=previous||"Novo";showStatus(e.message,true);}
  finally{sel.disabled=false;}
 });
}


function exportFilteredOrdersCsv(){
 const query=($("orderSearch")?.value||"").trim().toLocaleLowerCase("bs");
 const statusFilter=$("orderStatusFilter")?.value||"all",cityFilter=$("orderCityFilter")?.value||"all";
 const dateFrom=$("orderDateFrom")?.value||"",dateTo=$("orderDateTo")?.value||"",sort=$("orderSort")?.value||"newest";
 const filtered=(state.orders||[]).filter(o=>{
  const c=o.customer||{},d=c.delivery||{},g=c.gift||{},created=String(o.createdAt||"").slice(0,10);
  if(statusFilter==="bank-pending"?(!awaitingPayment(o)||reportedPayment(o)):statusFilter==="bank-reported"?!reportedPayment(o):statusFilter!=="all"&&o.status!==statusFilter)return false;
  if(cityFilter!=="all"&&String(c.city||"").trim()!==cityFilter)return false;
  if(dateFrom&&created<dateFrom)return false;
  if(dateTo&&created>dateTo)return false;
  if(!query)return true;
  const haystack=[o.id,o.createdAt,o.status,c.name,c.phone,c.email,c.address,c.city,d.date,d.label,g.recipientName,g.recipientPhone,g.message,o.dedication,...(o.items||[]).flatMap(i=>[i.name,i.variantName,...(i.extras||[]).map(x=>x.name)])].join(" ").toLocaleLowerCase("bs");
  return haystack.includes(query);
 });
 filtered.sort((a,b)=>{if(sort==="oldest")return new Date(a.createdAt)-new Date(b.createdAt);if(sort==="delivery")return String(a.customer?.delivery?.date||"9999-99-99").localeCompare(String(b.customer?.delivery?.date||"9999-99-99"))||new Date(b.createdAt)-new Date(a.createdAt);if(sort==="amount")return Number(b.total||0)-Number(a.total||0);return new Date(b.createdAt)-new Date(a.createdAt);});
 if(!filtered.length){showStatus("Nema narudžbi za izvoz prema odabranim filterima.",true);return;}
 const columns=["Broj narudžbe","Datum prijema","Status","Kupac","Telefon","E-mail","Adresa","Grad","Datum dostave","Termin dostave","Stavke","Dostava KM","Popust KM","Ukupno KM","Način plaćanja","Primalac","Telefon primaoca","Poruka","Napomena"];
 const cell=value=>{
  let text=String(value??"");
  if(/^[\s\u0000-\u001f]*[=+\-@]/.test(text))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
 };
 const rows=filtered.map(o=>{
  const c=o.customer||{},d=c.delivery||{},g=c.gift||{};
  const items=(o.items||[]).map(i=>[i.name,i.variantName,i.qty?"x"+i.qty:"",...(i.extras||[]).map(x=>"Dodatak: "+x.name)].filter(Boolean).join(" ")).join(" | ");
  return [o.id,o.createdAt,o.status,c.name,c.phone,c.email,c.address,c.city,d.date,d.label,items,o.shipping,c.discount,o.total===null?"Na upit":o.total,o.paymentMethod||"Pouzećem",c.recipientName||g.recipientName,c.recipientPhone||g.recipientPhone,g.message||"",o.dedication||""];
 });
 const csv="\uFEFF"+[columns,...rows].map(row=>row.map(cell).join(";")).join("\r\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download="magnolija-narudzbe-"+new Date().toISOString().slice(0,10)+".csv";
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 showStatus("Izvezeno "+filtered.length+" narudžbi u CSV datoteku. Izvoz poštuje trenutno odabrane filtere.");
}

$("exportOrdersCsv")?.addEventListener("click",exportFilteredOrdersCsv);

$("refreshAnalytics")?.addEventListener("click",loadAnalytics);
$("analyticsDays")?.addEventListener("change",loadAnalytics);
$("refreshOrders").onclick=()=>loadOrders().then(()=>showStatus("Narudžbe su osvježene.")).catch(e=>showStatus(e.message,true));
const resetOrderWindow=()=>{orderRenderLimit=50;renderOrders();};
$("orderSearch")?.addEventListener("input",()=>{clearTimeout(orderSearchTimer);orderSearchTimer=setTimeout(resetOrderWindow,160);});
$("orderStatusFilter")?.addEventListener("change",resetOrderWindow);
$("orderCityFilter")?.addEventListener("change",resetOrderWindow);
$("orderSort")?.addEventListener("change",resetOrderWindow);
$("orderDateFrom")?.addEventListener("change",resetOrderWindow);
$("orderDateTo")?.addEventListener("change",resetOrderWindow);

function duplicateProduct(id){
 const original=(state.data.products||[]).find(p=>String(p.id)===String(id));if(!original)return;
 const copy={...original,id:original.id+"-kopija",name:original.name+" – kopija",available:false,featured:false};
 let n=2;while(state.data.products.some(p=>p.id===copy.id)){copy.id=original.id+"-kopija-"+n++;}
 productForm(null,copy);showStatus("Kopija je pripremljena. Uredi je i sačuvaj da bi se pojavila u katalogu.");
}
function previewProduct(id){
 const p=state.data.products.find(x=>String(x.id)===String(id));if(!p)return;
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


// Administratorska prijava i obnova sesije.
(()=>{
 const loginForm=$("loginForm"),setupForm=$("setupForm"),loginView=$("loginView"),appView=$("appView");
 const loginMessage=$("loginMessage"),setupMessage=$("setupMessage"),logout=$("logout");
 const emailInput=$("email"),passwordInput=$("password");
 const setMessage=(node,message,isError=false)=>{if(node){node.textContent=message;node.classList.toggle("error",!!isError);}};
 const showLogin=()=>{
  if(loginView){
   loginView.hidden=false;
   loginView.classList.remove("hidden");
   loginView.style.setProperty("display","grid","important");
  }
  if(appView){
   appView.hidden=true;
   appView.classList.add("hidden");
   appView.style.setProperty("display","none","important");
  }
  if(logout)logout.classList.add("hidden");
 };
 const showApp=()=>{
  if(loginView){
   loginView.hidden=true;
   loginView.classList.add("hidden");
   loginView.style.setProperty("display","none","important");
  }
  if(appView){
   appView.hidden=false;
   appView.classList.remove("hidden");
   appView.style.setProperty("display","block","important");
  }
  if(logout)logout.classList.remove("hidden");
  try{window.MagnoliaNative?.postMessage?.(JSON.stringify({type:"register",token:readAdminToken()}));}catch{}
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
   const token=readAdminToken();
   if(token){
    const verify=await fetch("/api/admin/account",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
    if(verify.ok){
      showApp();
      try{await loadAll();}
      catch(error){showStatus("Sesija je aktivna, ali podaci nisu učitani: "+(error.message||error),true);}
      return;
     }
    clearAdminToken();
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
   const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({email,password,rememberMe:!!window.MagnoliaNative || !!$("rememberAdminLogin")?.checked})});
   const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
   if(!response.ok)throw new Error(data.error||"Prijava nije uspjela ("+response.status+").");
   if(!data.token)throw new Error("Server nije izdao sigurnosnu sesiju.");
   saveAdminToken(data.token,!!$("rememberAdminLogin")?.checked);
    showApp();
    setMessage(loginMessage,"Prijava je uspješna.");
    try{
     await loadAll();
    }catch(loadError){
     // Uspješna prijava ostaje važeća i ako učitavanje podataka zakaže.
     showApp();
     showStatus("Prijava je uspješna, ali podaci nisu potpuno učitani: "+(loadError.message||loadError),true);
    }
  }catch(error){
   clearAdminToken();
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
  clearAdminToken();
  showLogin();
  if(passwordInput)passwordInput.value="";
  setMessage(loginMessage,"Uspješno ste se odjavili.");
 });
 loadAdminState();
})();



