let products=[],settings={},content={},categories=[],layout={},commerce={},collections=[],reviews=[],productSearchQuery="",cart=(()=>{try{const value=JSON.parse(localStorage.getItem("magnolija-cart")||"[]");return Array.isArray(value)?value.map(item=>({...item,id:({"buket-crveni":"10"}[String(item.id??"")]||String(item.id??""))})):[]}catch{return[]}})(),wishlist=(()=>{try{const value=JSON.parse(localStorage.getItem("magnolija-wishlist")||"[]");return Array.isArray(value)?value:[]}catch{return[]}})(),activeCategory="Svi proizvodi",sortMode="default",collectionProductFilter=null,productsExpanded=false,appliedCoupon=null,orderSending=false;
const prefs=window.MagnolijaPrefs;
const catalogProductPath=id=>"/proizvod/"+encodeURIComponent(String(id));
const money=n=>prefs?prefs.format(n):Number(n||0).toLocaleString("bs-BA",{maximumFractionDigits:2})+" KM";
const moneyKM=n=>prefs?prefs.formatKM(n):Number(n||0).toLocaleString("bs-BA")+" KM";
const lang=()=>prefs?.getLanguage?.()||"bs";
const tr=(key,fallback="")=>prefs?.text(key,fallback)||fallback;
const txt=(key,fallback="")=>lang()==="en"?(content[key+"En"]??tr(key,fallback)):content[key]??fallback;
const PRODUCT_EN_DEFAULTS={
 "buket-crveni":["Red Rose & Tulip Bouquet","An elegant combination of red roses, tulips and delicate details."],
 "box-roze":["Pink Flower Box with Teddy Bear","A romantic floral box in soft pink tones."],
 "aranazman-roze":["Pink Floral Arrangement","A rich floral arrangement in delicate pink tones."],
 "buket-plavi":["Blue Bouquet of Delicate Blooms","A special bouquet in blue and white tones."]
};
const productName=p=>lang()==="en"?(p?.nameEn||PRODUCT_EN_DEFAULTS[p?.id]?.[0]||p?.name||""):(p?.name||"");
const productDescription=p=>lang()==="en"?(p?.descriptionEn||PRODUCT_EN_DEFAULTS[p?.id]?.[1]||p?.description||""):(p?.description||"");
const categoryName=(name,english="")=>lang()==="en"?(categories.find(c=>c.name===name)?.nameEn||english||({"Buketi":"Bouquets","Cvjetni box":"Flower boxes","Aranžmani":"Arrangements"}[name]||name)):name;
const setText=(id,value)=>{const el=document.getElementById(id);const seasonal=window.MagnolijaSeasonalCopy?.[lang()]?.[id];if(el&&seasonal!==undefined)el.textContent=seasonal;else if(el&&value!==undefined&&value!==null)el.textContent=value;};

const dateInSarajevo=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day;};

function localDeliveryCampaign(){const c=settings.deliveryCampaign;if(!c)return {active:false,price:Number(settings.deliveryPriceTuzla??7)||0,savings:0};const date=dateInSarajevo(),active=c.enabled===true&&date>=c.startDate&&date<c.endDate;return {...c,active,price:active?c.promoPrice:c.regularPrice,savings:active?c.regularPrice-c.promoPrice:0};}
function deliveryPromoDate(c){const d=new Date(c.endDate+"T00:00:00Z");if(!Number.isFinite(d.getTime()))return "";d.setUTCDate(d.getUTCDate()-1);const day=d.getUTCDate(),month=d.getUTCMonth()+1,year=d.getUTCFullYear();return lang()==="en"?day+"/"+month+"/"+year:day+"."+month+"."+year+".";}
function promoDeliveryCopy(c){const en=lang()==="en";return c.active?(en?"Special offer: delivery "+money(c.price)+" in Tuzla and Kalesija through "+deliveryPromoDate(c)+". Save "+money(c.savings)+".":"Akcijski period: dostava "+money(c.price)+" u Tuzli i Kalesiji do "+deliveryPromoDate(c)+" Ušteda "+money(c.savings)+"."):(en?"Local delivery only: Tuzla and Kalesija · "+money(c.price)+".":"Dostava samo u Tuzli i Kalesiji · "+money(c.price)+".");}
function renderDeliveryPromo(){const c=localDeliveryCampaign(),copy=promoDeliveryCopy(c);for(const id of ["deliveryCityNote","deliveryRatesNote","deliveryText"]) {const el=document.getElementById(id);if(el)el.textContent=copy;}const banner=document.getElementById("magnolijaDeliveryCampaign");if(banner)banner.hidden=!c.active;document.querySelectorAll("[data-promo-marker]").forEach(el=>{el.hidden=!c.active;el.textContent=lang()==="en"?(c.price===0?"Free delivery":"Delivery offer"):(c.price===0?"Besplatna dostava":"Akcijska dostava");});}
function productCampaignBadge(product){const c=localDeliveryCampaign();return c.active&&product.available!==false&&product.availabilityStatus!=="unavailable"?'<span class="promo-saving product-delivery-promo" data-promo-marker>'+esc(lang()==="en"?(c.price===0?"Free delivery":"Delivery offer"):(c.price===0?"Besplatna dostava":"Akcijska dostava"))+'</span>':"";}
function shippingLabel(node,supported,c){if(!node)return;node.textContent=supported?money(c.price):"—";if(supported&&c.active){const old=document.createElement("s");old.className="promo-old-fee";old.textContent=money(c.regularPrice);node.prepend(old,document.createTextNode(" "));const save=document.createElement("small");save.className="promo-saving";save.textContent=(lang()==="en"?"You save ":"Ušteda ")+money(c.savings);node.append(save);}}

let bouquetBudget=0,deliveryOffer=null,deliveryOfferRequest=0;
const deliveryRequests=new Map();
function addDeliveryDays(date,days){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function availableProductPrice(product){
 const base=Number(product.price)>0?Number(product.price):null;
 const variants=(product.variants||[]).filter(v=>v.active!==false);
 const prices=(variants.length?variants.map(v=>Number(v.price)>0?Number(v.price):base):[base]).filter(n=>Number.isFinite(n)&&n>0);
 return prices.length?Math.min(...prices):null;
}
function budgetMatches(product,budget){return !budget||(product.available!==false&&product.availabilityStatus!=="unavailable"&&isBouquetProduct(product)&&availableProductPrice(product)!==null&&availableProductPrice(product)<=budget);}
function deliveryOfferText(product){
 if(!deliveryOffer||deliveryOffer.today!==dateInSarajevo()||product.available===false||product.availabilityStatus!=="available")return "";
 const en=lang()==="en",when=deliveryOffer.date===deliveryOffer.today?(en?"Delivery today":"Dostava danas"):(en?"Next delivery":"Prva dostupna dostava")+" "+deliveryOffer.date.split("-").reverse().join(".")+".";
 return when+" · "+deliveryOffer.label;
}
function deliveryOfferMarkup(product){const label=deliveryOfferText(product);return '<span class="live-delivery-offer" data-delivery-product="'+esc(product.id)+'" data-today="'+(deliveryOffer&&deliveryOffer.date===deliveryOffer.today?"true":"false")+'"'+(label?"":" hidden")+'>'+esc(label)+'</span>';}
function renderDeliveryOffer(){
 document.querySelectorAll("[data-delivery-product]").forEach(node=>{const product=products.find(p=>String(p.id)===node.dataset.deliveryProduct);const label=product?deliveryOfferText(product):"";node.textContent=label;node.hidden=!label;node.dataset.today=String(!!deliveryOffer&&deliveryOffer.date===deliveryOffer.today);});
 const summary=document.getElementById("catalogDeliveryStatus");
 if(summary){const label=deliveryOffer?deliveryOfferText({availabilityStatus:"available"}):"";summary.hidden=!label;summary.textContent=label+(label?(lang()==="en"?" · Tuzla and Kalesija, subject to order confirmation.":" · Tuzla i Kalesija, uz potvrdu narudžbe."):"");}
}
function readDeliverySlots(date){
 if(deliveryRequests.has(date))return deliveryRequests.get(date);
 const promise=(async()=>{const response=await fetch("/api/delivery/availability?date="+encodeURIComponent(date),{cache:"no-store",signal:AbortSignal.timeout(8000)});const data=await response.json();if(!response.ok||data.date!==date||!Array.isArray(data.slots))throw Error("Delivery unavailable");return data;})();
 deliveryRequests.set(date,promise);
 promise.then(()=>deliveryRequests.delete(date),()=>deliveryRequests.delete(date));
 return promise;
}
async function refreshDeliveryOffer(){
 const request=++deliveryOfferRequest,today=dateInSarajevo();
 if(commerce.deliveryEnabled===false){deliveryOffer=null;renderDeliveryOffer();return;}
 // Never show yesterday's estimate, or an old estimate after an unsuccessful refresh.
 deliveryOffer=null;renderDeliveryOffer();
 const max=Math.min(7,Math.max(1,Number(commerce.maxAdvanceDays)||45));
 try{
  for(let offset=0;offset<=max;offset++){
   const date=addDeliveryDays(today,offset);
   const data=await readDeliverySlots(date);
   if(request!==deliveryOfferRequest||today!==dateInSarajevo())return;
   const slot=data.slots.filter(s=>s.available===true&&Number(s.remaining)>0&&typeof s.label==="string").sort((a,b)=>a.label.localeCompare(b.label))[0];
   if(slot){deliveryOffer={today,date,label:slot.label,id:slot.id};break;}
  }
 }catch{if(request!==deliveryOfferRequest)return;deliveryOffer=null;}
 if(request===deliveryOfferRequest){renderDeliveryOffer();const date=document.getElementById("deliveryDate");if(date&&deliveryOffer&&!date.dataset.userSelected&&!document.body.classList.contains("checkout-is-open")&&date.value===today&&deliveryOffer.date!==today){date.value=deliveryOffer.date;refreshDeliveryAvailability();}}
}
function renderBudgetControls(){
 const group=document.getElementById("bouquetBudgetFilters");if(!group)return;
 const en=lang()==="en";
 group.querySelectorAll("[data-budget]").forEach(button=>{const value=Number(button.dataset.budget);button.textContent=value?(en?"Up to ":"Do ")+value+" KM":(en?"All":"Svi");button.setAttribute("aria-pressed",String(bouquetBudget===value));});
 setText("budgetFilterLabel",en?"Find bouquets by budget":"Pronađite buket prema budžetu");
 setText("budgetFilterNote",en?"Price per bouquet, excluding delivery and extras.":"Cijena buketa, bez dostave i dodataka.");
}
const originalBosnianText=new Map();
function applyLanguage(){
 const fields={
  announcement:"announcement",navProducts:"navProducts",navAbout:"navAbout",navDelivery:"navDelivery",navGallery:"navGallery",cartTitle:"cartTitle",
  heroEyebrow:"heroEyebrow",heroTitleFirst:"heroTitleFirst",heroTitleSecond:"heroTitleSecond",heroDescription:"heroDescription",heroButton:"heroButton",heroNote:"heroNote",heroPhotoTag:"heroPhotoTag",heroStampFirst:"heroStampFirst",heroStampSecond:"heroStampSecond",heroStampThird:"heroStampThird",
  introEyebrow:"introEyebrow",introTitleFirst:"introTitleFirst",introTitleSecond:"introTitleSecond",introText:"introText",
  productsEyebrow:"productsEyebrow",productsTitle:"productsTitle",productsSideText:"productsSideText",
  deliveryEyebrow:"deliveryEyebrow",deliveryTitleFirst:"deliveryTitleFirst",deliveryTitleSecond:"deliveryTitleSecond",deliveryText:"deliveryText",deliveryButton:"deliveryButton",
  collectionsEyebrow:"collectionsEyebrow",collectionsTitle:"collectionsTitle",collectionsIntro:"collectionsIntro",
  reviewsEyebrow:"reviewsEyebrow",reviewsTitle:"reviewsTitle",reviewsIntro:"reviewsIntro",reviewFormTitle:"reviewFormTitle",
  reviewNameLabel:"reviewNameLabel",reviewProductLabel:"reviewProductLabel",reviewRatingLabel:"reviewRatingLabel",reviewCommentLabel:"reviewCommentLabel",
  reviewSubmitButton:"reviewSubmitButton",reviewModerationNote:"reviewModerationNote",
  subtotalLabel:"subtotalLabel",shippingLabel:"shippingLabel",grandTotalLabel:"grandTotalLabel",paymentHeading:"paymentHeading",codLabel:"codLabel",
  nameLabel:"nameLabel",addressLabel:"addressLabel",phoneLabel:"phoneLabel",dedicationLabel:"dedicationLabel",checkoutNote:"checkoutNote",emailLabel:"emailLabel",deliveryDateLabel:"deliveryDateLabel",deliverySlotLabel:"deliverySlotLabel",cardPaymentLabel:"cardPaymentLabel",
  deliveryScheduleTitle:"deliveryScheduleTitle",giftDetailsTitle:"giftDetailsTitle",recipientNameLabel:"recipientNameLabel",recipientPhoneLabel:"recipientPhoneLabel",
  anonymousGiftLabel:"anonymousGiftLabel",giftMessageLabel:"giftMessageLabel",couponLabel:"couponLabel",cardPaymentNote:"cardPaymentNote"
 };
 Object.entries(fields).forEach(([id,key])=>{
  const element=document.getElementById(id);
  if(!originalBosnianText.has(id))originalBosnianText.set(id,element?.textContent||"");
  const bosnian=content[key]??originalBosnianText.get(id)??"";
  const english=content[key+"En"]??tr(key,originalBosnianText.get(id)??"");
  setText(id,lang()==="en"?english:bosnian);
 });
 renderBudgetControls();renderDeliveryOffer();setText("guestCheckoutText",lang()==="en"?"No account needed. Review delivery and payment before confirming.":"Bez registracije. Pregledajte dostavu i plaćanje prije potvrde.");
 setText("bankPaymentLabel",lang()==="en"?"Bank transfer – mobile or internet banking (NLB Bank)":"Uplata na račun – mobilno ili internet bankarstvo (NLB Banka)");
 setText("cartBankNotice",lang()==="en"?"Cash on delivery or mobile banking. Choose at checkout.":"Pouzećem ili uplatom preko mobilnog bankarstva. Na blagajni odaberite način plaćanja.");
 setText("bankPreviewTitle",lang()==="en"?"Domestic transfer details (BAM)":"Podaci za domaću uplatu (KM)");
 setText("bankPreviewBankLabel",lang()==="en"?"Bank:":"Banka:");
 setText("bankPreviewBeneficiaryLabel",lang()==="en"?"Beneficiary:":"Primalac:");
 setText("bankPreviewAccountLabel",lang()==="en"?"Business account number":"Broj poslovnog računa");
 setText("copyBankPreviewAccount",lang()==="en"?"Copy account":"Kopiraj račun");
 setText("bankPreviewNotice",lang()==="en"?"Please do not pay yet. Place the order first to get the final BAM amount and unique payment reference.":"Ne uplaćujte još. Najprije pošaljite narudžbu kako biste dobili konačan iznos u KM i jedinstvenu referencu za uplatu.");
 setText("bankHelpTitle",lang()==="en"?"How to pay using mobile banking?":"Kako platiti mobilnim bankarstvom?");
 setText("bankHelpStep1",lang()==="en"?"Choose bank transfer and place your order.":"Odaberite uplatu na račun i pošaljite narudžbu.");
 setText("bankHelpStep2",lang()==="en"?"Open your own bank app and select a domestic transfer in BAM. You do not need an NLB account.":"Otvorite aplikaciju svoje banke i izaberite novo domaće plaćanje u KM (BAM). Ne morate biti klijent NLB banke.");
 setText("bankHelpStep3",lang()==="en"?"Enter the beneficiary, account, amount and unique reference shown after ordering. Verify all details before confirming.":"Unesite primaoca, broj računa, iznos i svrhu s jedinstvenom referencom koju dobijete nakon narudžbe. Provjerite podatke prije potvrde naloga.");
 setText("bankHelpStep4",lang()==="en"?"Optionally attach a receipt using the private link. The florist verifies receipt of funds.":"Nakon uplate, po želji priložite sliku potvrde preko privatnog linka. Cvjećara provjerava sredstva na računu.");
 setText("bankHelpNote",lang()==="en"?"For prices on request, wait for the confirmed total before paying.":"Ako je cijena na upit, sačekajte potvrdu konačnog iznosa prije uplate.");
 setText("cardPaymentNote",lang()==="en"?"Final amount and unique reference are provided after ordering. Contact us first for international transfer instructions. Card payment is unavailable.":"Konačan iznos i jedinstvenu referencu dobit ćete nakon narudžbe. Za međunarodne uplate prvo zatražite devizne instrukcije. Kartično plaćanje nije dostupno.");
 setText("reviewConsentLabel",lang()==="en"?"I agree to receive one email inviting me to leave an honest Google review after delivery (optional, with an email address). I can withdraw consent by calling +387 62 149 150.":"Želim primiti jedan e-mail s pozivom za iskrenu Google recenziju nakon isporuke (opcionalno, uz unesenu e-mail adresu). Pristanak mogu povući pozivom na 062 149 150.");
 setText("bouquetPromoEyebrow",txt("bouquetPromoEyebrow",lang()==="en"?"SPECIAL OFFER":"POSEBNA PONUDA"));
 setText("bouquetPromoTitle",txt("bouquetPromoTitle",lang()==="en"?"5% off every bouquet":"5% popusta na svaki buket"));
 const promoText=document.getElementById("bouquetPromoText");
 if(promoText)promoText.textContent=txt("bouquetPromoText",lang()==="en"?"Enter code MAGNOLIJA5 in your cart to get 5% off bouquets.":"U korpi unesite kod MAGNOLIJA5 i ostvarite 5% popusta na bukete.");

 const cartButton=document.getElementById("openCart");if(cartButton){const label=cartButton.querySelector(".cart-label");if(label)label.textContent=tr("cartButton","Korpa");}
 const wishButton=document.getElementById("showWishlist");if(wishButton){const label=wishButton.querySelector(".wishlist-label");if(label)label.textContent=tr("wishlistButton","Sačuvani");}
 const sort=document.getElementById("productSort");
 if(sort){sort.options[0].text=tr("sortDefault","Preporučeno");sort.options[1].text=tr("sortPriceAsc","Cijena: niža prvo");sort.options[2].text=tr("sortPriceDesc","Cijena: viša prvo");sort.options[3].text=tr("sortName","Naziv A–Ž");}
 const placeholders={
  customerName:txt("namePlaceholder","Vaše ime"),customerAddress:txt("addressPlaceholder","Ulica, broj, grad"),
  customerPhone:txt("phonePlaceholder","Broj telefona"),dedication:txt("dedicationPlaceholder","Napomena za cvjećaru…"),
  recipientName:tr("recipientNamePlaceholder","Ime osobe kojoj šaljete cvijeće"),
  productSearch:tr("searchProductsPlaceholder","Pretražite bukete, ruže, boxove..."),
  recipientPhone:tr("recipientPhonePlaceholder","Kontakt primaoca"),
  giftMessage:tr("giftMessagePlaceholder","Tekst koji želite priložiti uz poklon"),
  couponCode:tr("couponPlaceholder","Unesite kod za popust"),
  customerEmail:tr("emailPlaceholder","vas@email.com")
 };
 Object.entries(placeholders).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.placeholder=value;});
 const applyCoupon=document.getElementById("applyCoupon");if(applyCoupon)applyCoupon.textContent=tr("applyCoupon","Aktiviraj");
 const cardLabel=document.getElementById("cardPaymentLabel");if(cardLabel)cardLabel.textContent=tr("cardPaymentLabel","Kartično plaćanje – uskoro dostupno putem Monri/WSPay");
 const discountLabel=document.querySelector("#couponDiscountRow span");if(discountLabel)discountLabel.textContent=tr("couponDiscountLabel","Promotivni popust");
 const reviewRating=document.querySelector('#reviewForm select[name="rating"]');
 if(reviewRating){const labels=[tr("starsExcellent","Odlično"),tr("starsVeryGood","Vrlo dobro"),tr("starsGood","Dobro"),tr("starsFair","Može bolje"),tr("starsPoor","Loše")];[5,4,3,2,1].forEach((rating,i)=>{const option=reviewRating.querySelector('option[value="'+rating+'"]');if(option)option.textContent="★".repeat(rating)+"☆".repeat(5-rating)+" – "+labels[i];});}
 const reviewName=document.querySelector('#reviewForm input[name="name"]');if(reviewName)reviewName.placeholder=tr("namePlaceholder","Vaše ime");
 const reviewComment=document.querySelector('#reviewForm textarea[name="comment"]');if(reviewComment)reviewComment.placeholder=tr("reviewPlaceholder","Opišite svoje iskustvo…");
 const deliverySlot=document.getElementById("deliverySlot");if(deliverySlot&&(!deliverySlot.value))deliverySlot.options[0].text=tr("deliverySlotPlaceholder","Odaberite termin");
 setText("brandTagline",((lang()==="en"?(settings.taglineEn||tr("footerTagline","Flowers that speak for you.")):settings.tagline)||"").toLocaleUpperCase(lang()==="en"?"en":"bs-BA"));
 setText("footerTagline",lang()==="en"?(settings.taglineEn||tr("footerTagline","Flowers that speak for you.")):(settings.tagline||""));
 updateShareMetadata();
 document.querySelectorAll(".analytics-disclosure").forEach(el=>el.textContent=tr("analyticsDisclosure",el.textContent));
 const footerAbout=document.getElementById("footerAbout");if(footerAbout)footerAbout.textContent=tr("footerAbout","O nama");
 const footerDelivery=document.getElementById("footerDelivery");if(footerDelivery)footerDelivery.textContent=tr("footerDelivery","Dostava");
 const footerTerms=document.getElementById("footerTerms");if(footerTerms)footerTerms.textContent=tr("footerTerms","Uslovi kupovine");
 const footerGallery=document.getElementById("footerGallery");if(footerGallery)footerGallery.textContent=tr("footerGallery","Galerija");
 const adminLink=document.querySelector('.footer-links a[href="/admin/"]');if(adminLink)adminLink.textContent=tr("adminLink","Administracija");
 renderDeliveryPromo();
 const send=document.getElementById("sendOrder");if(send&&!orderSending)send.textContent=(lang()==="en"?"Place order":"Pošalji narudžbu direktno cvjećari");
}


function updateShareMetadata(){
 const title=document.title||"Cvjećara Magnolija";
 const description=document.getElementById("seoDescription")?.content||"";
 const image=document.getElementById("heroImage")?.src||new URL("/uploads/buket-crveni.jpg",window.location.href).href;
 const assign=(selector,value)=>{const node=document.querySelector(selector);if(node)node.content=value;};
 assign("#ogTitle",title);assign("#ogDescription",description);assign("#ogImage",image);
 assign("#twitterTitle",title);assign("#twitterDescription",description);
}
function gaTrack(eventName,params={}){if(typeof window.gtag==="function")window.gtag("event",eventName,params);}
function gaItems(cartItems){return cartItems.map(item=>{const product=products.find(p=>p.id===item.id);if(!product)return null;const unit=productUnitPrice(product,item);const variant=(product.variants||[]).find(v=>v.id===item.variantId);return {item_id:String(product.id),item_name:productName(product),...(variant?{item_variant:lang()==="en"?(variant.nameEn||variant.name):variant.name}:{}),price:unit===null?0:unit,quantity:Number(item.qty)||1};}).filter(Boolean);}
function initGoogleIntegrations(storeSettings){
 if(window.MagnolijaSeasonalPreview)return;
 const verification=String(storeSettings.googleSiteVerification||"").trim();
 let meta=document.querySelector('meta[name="google-site-verification"]');
 if(verification){if(!meta){meta=document.createElement("meta");meta.name="google-site-verification";document.head.appendChild(meta);}meta.content=verification;}
 const gaId=String(storeSettings.googleAnalyticsId||"").trim();
 const banner=document.getElementById("consentBanner");
 const consentKey="magnolija-analytics-consent";
 const loadGA=()=>{
  if(!/^G-[A-Z0-9]+$/i.test(gaId)||window.__magnolijaGAStarted)return;
  window.__magnolijaGAStarted=true;
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){window.dataLayer.push(arguments);};
  window.gtag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
  window.gtag("js",new Date());
  window.gtag("config",gaId,{anonymize_ip:true,send_page_view:true});
  const script=document.createElement("script");script.async=true;script.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(gaId);document.head.appendChild(script);
 };
 let choice="";try{choice=localStorage.getItem(consentKey)||"";}catch{}
 if(choice==="granted")loadGA();
 else if(!choice&&banner&&/^G-[A-Z0-9]+$/i.test(gaId))banner.hidden=false;
 document.getElementById("consentAccept")?.addEventListener("click",()=>{try{localStorage.setItem(consentKey,"granted");}catch{}if(banner)banner.hidden=true;loadGA();});
 document.getElementById("consentReject")?.addEventListener("click",()=>{try{localStorage.setItem(consentKey,"denied");}catch{}if(banner)banner.hidden=true;});
}

async function init(){
 try{
  const keys=["products","settings","content","categories","layout","commerce","collections","reviews"];
  const fallback={products:[],settings:{},content:{},categories:[],layout:{},commerce:{},collections:[],reviews:[]};
  const loadStorefrontJSON=async(url,timeoutMs=10000)=>{
   const controller=new AbortController(),timeoutId=setTimeout(()=>controller.abort(),timeoutMs);
   try{
    const response=await fetch(url,{cache:"no-store",signal:controller.signal});
    if(!response.ok)throw Error("Učitavanje nije uspjelo ("+response.status+").");
    return await response.json();
   }finally{clearTimeout(timeoutId);}
  };
  let values;
  try{
   const payload=await loadStorefrontJSON("/api/storefront?resource=bootstrap",10000);
   values=keys.map(key=>Object.prototype.hasOwnProperty.call(payload,key)?payload[key]:fallback[key]);
   // If a partial/older bootstrap response omits products, load the catalogue
   // directly instead of silently rendering an empty homepage.
   if(!Array.isArray(values[0])||values[0].length===0)values[0]=await loadStorefrontJSON("/api/storefront?resource=products",12000);
  }catch(bootstrapError){
   console.warn("Magnolija: rezervno pojedinačno učitavanje:",bootstrapError);
   values=await Promise.all(keys.map(async k=>{
    const load=async()=>loadStorefrontJSON("/api/storefront?resource="+k,k==="products"?12000:8000);
    try{return await load();}
    catch(firstError){
     console.warn("Magnolija: prvi pokušaj učitavanja nije uspio:",k,firstError);
     if(k==="products"){
      await new Promise(resolve=>setTimeout(resolve,700));
      try{return await load();}
      catch(retryError){retryError.message="Katalog proizvoda trenutno nije dostupan. "+retryError.message;throw retryError;}
     }
     console.warn("Magnolija: koristi se rezervna vrijednost za resurs:",k);
     return fallback[k];
    }
   }));
  }
  [products,settings,content,categories,layout,commerce,collections,reviews]=values;
  products=Array.isArray(products)?products:[];
  settings=settings&&typeof settings==="object"?settings:{};
  content=content&&typeof content==="object"?content:{};
  categories=Array.isArray(categories)?categories:[];collections=Array.isArray(collections)?collections:[];reviews=Array.isArray(reviews)?reviews:[];
  commerce=commerce||{};
  renderBusinessHours();startBusinessHoursRefresh();
  renderCategoryShowcase();renderFilters();renderProducts();renderBudgetControls();refreshDeliveryOffer();try{renderBouquetSpecials();}catch(error){console.error("Magnolija: posebne ponude nisu prikazane:",error);}
  applyHomepageLayout(layout);
  applyLanguage();
  setText("cityLabel",lang()==="en"?"Delivery city":"Grad dostave");
  renderDeliveryPromo();
 
  const logo=document.querySelector(".brand img");if(logo&&settings.logo){logo.src=settings.logo;logo.alt=(settings.shopName||"Magnolija")+" logo";}
  ["shopName","footerShopName","copyrightName"].forEach(id=>setText(id,settings.shopName));
  setText("footerAddress",settings.address||"");setText("footerHours",settings.businessHours||"");
  setText("footerBusinessAddress",settings.address||settings.businessAddress||"Ismeta Mujezinovića 39, Tuzla");
  const footerBusinessPhone=document.getElementById("footerBusinessPhone");if(footerBusinessPhone){const label=footerBusinessPhone.querySelector("span")||footerBusinessPhone;label.textContent=settings.phone||"062 149 150";footerBusinessPhone.href="tel:"+(settings.phone||"062 149 150").replace(/\s/g,"");}
  const footerBusinessEmail=document.getElementById("footerBusinessEmail");if(footerBusinessEmail){const label=footerBusinessEmail.querySelector("span")||footerBusinessEmail;label.textContent=settings.email||"cvjecaramagnolija2026@gmail.com";footerBusinessEmail.href="mailto:"+(settings.email||"cvjecaramagnolija2026@gmail.com");}
  setText("footerLegalName",settings.registeredBusinessName||"");
  setText("footerLegalAddress",settings.businessAddress||settings.address||"");
  const defaultMapsUrl="https://maps.google.com/maps?cid=2512492122287260145";const mapsUrl=settings.mapsUrl||defaultMapsUrl;const footerMaps=document.getElementById("footerMapsLink");if(footerMaps){footerMaps.href=mapsUrl;footerMaps.hidden=false;footerMaps.target="_blank";footerMaps.rel="noopener";}
  const footerCompany=document.getElementById("footerCompanyLink");if(footerCompany){footerCompany.href=settings.companyProfileUrl||"#";footerCompany.hidden=!settings.companyProfileUrl;}
  setText("brandTagline",((lang()==="en"?(settings.taglineEn||settings.tagline):settings.tagline)||"").toLocaleUpperCase(lang()==="en"?"en":"bs-BA"));
  ["announcement","navProducts","navAbout","navDelivery","heroEyebrow","heroTitleFirst","heroTitleSecond","heroDescription","heroButton","heroNote","heroPhotoTag","introEyebrow","introTitleFirst","introTitleSecond","introText","productsEyebrow","productsTitle","productsSideText","deliveryEyebrow","deliveryTitleFirst","deliveryTitleSecond","deliveryText","deliveryButton","footerTagline","cartTitle","subtotalLabel","shippingLabel","grandTotalLabel","paymentHeading","codLabel","nameLabel","addressLabel","phoneLabel","dedicationLabel"].forEach(k=>setText(k,txt(k)));setText("grandTotalLabel",lang()==="en"?"Total to pay":"Ukupno za plaćanje");setText("checkoutNote",lang()==="en"?"Orders are recorded immediately. Bank transfers require manual verification.":"Narudžba se odmah evidentira. Uplata na račun potvrđuje se nakon ručne provjere.");
  const cartButton=document.getElementById("openCart");if(cartButton){const label=cartButton.querySelector(".cart-label");if(label)label.textContent=txt("cartButton","Korpa");}
  setText("sendOrder",(lang()==="en"?"Place order":"Pošalji narudžbu direktno cvjećari"));
  const phone=document.getElementById("phoneLink");if(phone){setText("phoneLink",settings.phone||"");phone.href="tel:"+(settings.phone||"").replace(/\s/g,"");}
  const fb=document.getElementById("facebookLink");if(fb){const label=fb.querySelector("span");if(label)label.textContent=txt("footerFacebookLabel","Facebook");fb.href=settings.facebook||"https://www.facebook.com/p/Cvjecara-Magnolija-61589730171277/";fb.hidden=false;}
  for(const [id,url,label] of [["instagramLink",settings.instagram||"https://www.instagram.com/cvjecara.magnolija/","Instagram"],["tiktokLink",settings.tiktok,"TikTok"]]){const link=document.getElementById(id);if(link){link.href=url||"#";link.hidden=!url;const text=link.querySelector("span");if(text)text.textContent=label;}}
  initGoogleIntegrations(settings);
  const structured=document.getElementById("magnolijaStructuredData");if(structured){try{const data=JSON.parse(structured.textContent);data.hasMap=mapsUrl;data.sameAs=[...new Set([mapsUrl,settings.facebook||"https://www.facebook.com/p/Cvjecara-Magnolija-61589730171277/",settings.instagram||"https://www.instagram.com/cvjecara.magnolija/",settings.tiktok].filter(Boolean))];const phoneNumber=String(settings.phone||"").replace(/[^\d+]/g,"");data.telephone=phoneNumber.startsWith("0")?"+387"+phoneNumber.slice(1):phoneNumber||data.telephone;data.name=settings.shopName||data.name;structured.textContent=JSON.stringify(data);}catch{}}
  const wa="https://wa.me/"+(settings.whatsapp||"38762149150");const waLink=document.getElementById("whatsappLink");if(waLink){setText("whatsappLink",txt("footerWhatsappLabel","WhatsApp"));waLink.href=wa;}
  renderDeliveryPromo();
 const deliveryButton=document.getElementById("deliveryButton");if(deliveryButton){deliveryButton.href="#ponuda";deliveryButton.textContent=lang()==="en"?"Browse flowers":"Pogledajte ponudu";}
  const hero=document.getElementById("heroImage");if(hero&&!hero.closest(".hero-white-magnolia")&&content.heroImage)hero.src=content.heroImage;if(hero&&!hero.closest(".hero-white-magnolia")&&content.heroImageAlt)hero.alt=content.heroImageAlt;
  updateShareMetadata();
  const sort=document.getElementById("productSort");if(sort){sort.onchange=()=>{sortMode=sort.value;renderProducts();};}
  const productSearch=document.getElementById("productSearch");if(productSearch)productSearch.addEventListener("input",()=>{productSearchQuery=productSearch.value;renderProducts();});
  document.querySelectorAll("[data-budget]").forEach(button=>button.onclick=()=>{bouquetBudget=Number(button.dataset.budget)||0;activeCategory="Svi proizvodi";collectionProductFilter=null;productsExpanded=!!bouquetBudget;renderBudgetControls();renderFilters();renderProducts();});
  const byId=id=>document.getElementById(id);
  const giftCategory=categories.find(c=>String(c.name||"").toLocaleLowerCase("bs")==="gift box & pokloni");
  const giftNav=byId("navGiftBox");
  if(giftNav){
   giftNav.hidden=!giftCategory;
   giftNav.onclick=event=>{event.preventDefault();if(!giftCategory)return;activeCategory=giftCategory.name;bouquetBudget=0;renderBudgetControls();collectionProductFilter=null;renderFilters();renderProducts();byId("ponuda")?.scrollIntoView({behavior:"smooth"});};
  }
  if(byId("customerName"))byId("customerName").placeholder=txt("namePlaceholder","Vaše ime");
  if(byId("customerAddress"))byId("customerAddress").placeholder=txt("addressPlaceholder","Ulica, broj, grad");
  if(byId("customerPhone"))byId("customerPhone").placeholder=txt("phonePlaceholder","Broj telefona");
  if(byId("dedication"))byId("dedication").placeholder=txt("dedicationPlaceholder","Napomena za cvjećaru…");
  if(byId("year"))byId("year").textContent=new Date().getFullYear();
  byId("deliveryDate")?.addEventListener("change",event=>{event.currentTarget.dataset.userSelected="true";});setupDeliveryFields();byId("deliveryDate")?.addEventListener("change",refreshDeliveryAvailability);refreshDeliveryAvailability();setupReviews();try{renderGiftHighlights();}catch(error){console.error("Magnolija: poklon sekcija nije prikazana:",error);}try{renderCollections();}catch(error){console.error("Magnolija: sezonske kolekcije nisu prikazane:",error);const target=byId("seasonalCollections");if(target)target.innerHTML='<p class="empty">Nove sezonske kolekcije uskoro.</p>';}try{renderReviews();}catch(error){console.error("Magnolija: recenzije nisu prikazane:",error);const target=byId("publicReviews");if(target)target.innerHTML='<p class="empty">Prve recenzije naših kupaca pojavit će se ovdje.</p>';}updateCart();updateWishlistCount();
  byId("showWishlist")?.addEventListener("click",()=>{activeCategory=activeCategory==="__wishlist__"?"Svi proizvodi":"__wishlist__";bouquetBudget=0;renderBudgetControls();collectionProductFilter=null;renderFilters();renderProducts();document.getElementById("ponuda")?.scrollIntoView({behavior:"smooth"});});
  byId("applyCoupon")?.addEventListener("click",validateCoupon);
  byId("reviewForm")?.addEventListener("submit",submitReview);
  byId("customerCity")?.addEventListener("change",updateCart);
  const requestedId=new URLSearchParams(location.search).get("product");
  if(requestedId){
   const selected=products.find(p=>String(p.id)===requestedId&&p.available!==false&&p.availabilityStatus!=="unavailable");
   if(selected){productsExpanded=true;renderProducts();document.getElementById("proizvod-"+selected.id)?.scrollIntoView({block:"center"});openProductDetails(selected.id);}
  }
 }catch(e){
  console.error("Magnolija: inicijalizacija web shopa nije uspjela:",e);
  const target=document.getElementById("products");
  if(target&&!target.querySelector(".product-card")){
   target.innerHTML='<div class="empty" role="alert"><p>'+(lang()==="en"?"We cannot load the collection right now. Your orders and data are unaffected. Check your internet connection and try again.":"Ponudu trenutno ne možemo učitati. Vaše narudžbe i podaci nisu pogođeni. Provjerite internet vezu i pokušajte ponovo.")+'</p><button type="button" id="retryStorefrontLoad" class="secondary">'+(lang()==="en"?"Try again":"Pokušaj ponovo")+'</button></div>';
   document.getElementById("retryStorefrontLoad")?.addEventListener("click",event=>{const button=event.currentTarget;button.disabled=true;button.textContent=(lang()==="en"?"Loading…":"Učitavam…");init();});
  }
 }
}
function applyHomepageLayout(config){
 const selectors={hero:".hero",intro:".intro",localSeoCopy:".local-seo-copy",products:".products-section",giftHighlights:".gift-highlights-section",banner:".banner",collections:".collections-section",reviews:".reviews-section"};
 const main=document.querySelector("main");
 if(main){
  const saved=Array.isArray(config.order)?config.order:[];
  const managedOrder=[...saved.filter((key,index,array)=>selectors[key]&&array.indexOf(key)===index),...Object.keys(selectors).filter(key=>!saved.includes(key))];
  const moved=new Set();
  managedOrder.map(key=>main.querySelector(selectors[key])).filter(Boolean).forEach(el=>{
   // Informacije o cvjećari i recenzije su jedan vizuelni blok: CMS ih ne smije razdvojiti.
   const movable=el.closest(".home-info-reviews")||el;
   if(moved.has(movable))return;
   moved.add(movable);
   main.appendChild(movable);
  });
  // Keep practical visitor information next to delivery, without changing the CMS section order.
  const banner=main.querySelector(selectors.banner),visit=main.querySelector(".visit-services");
  if(visit){
   if(banner&&config.sections?.banner?.visible!==false)banner.after(visit);
   else {const info=main.querySelector(".home-info-reviews");if(info)info.before(visit);else main.appendChild(visit);}
  }
  // Sve upravljive sekcije slijede redoslijed iz administracije, uz očuvanje grupisanih sekcija.
 }
 for(const [key,selector] of Object.entries(selectors)){
  const el=document.querySelector(selector);if(!el)continue;
  const section=config.sections?.[key]||{};el.hidden=section.visible===false;
  el.dataset.template=String(section.template||({hero:"split",intro:"centered",products:"grid-4",banner:"split",collections:"grid-3",reviews:"grid-3"}[key]||""));
  if(/^#[0-9a-f]{6}$/i.test(section.background||""))el.style.backgroundColor=section.background;
  if(/^#[0-9a-f]{6}$/i.test(section.textColor||""))el.style.setProperty("--section-text-color",section.textColor);
  if(/^#[0-9a-f]{6}$/i.test(section.headingColor||""))el.style.setProperty("--section-heading-color",section.headingColor);
  if(["DM Sans","Playfair Display","Georgia","Arial"].includes(section.bodyFont))el.style.setProperty("--section-body-font",section.bodyFont);
  if(["DM Sans","Playfair Display","Georgia","Arial"].includes(section.headingFont))el.style.setProperty("--section-heading-font",section.headingFont);
  const headingSize=Number(section.headingSize);if(Number.isFinite(headingSize)&&headingSize>=24&&headingSize<=72)el.style.setProperty("--section-heading-size",headingSize+"px");
  const buttonRadius=Number(section.buttonRadius);if(Number.isFinite(buttonRadius)&&buttonRadius>=0&&buttonRadius<=40)el.style.setProperty("--section-button-radius",buttonRadius+"px");
  const top=Number(section.paddingTop),bottom=Number(section.paddingBottom);
  if(Number.isFinite(top)&&top>=0&&top<=200)el.style.paddingTop=top+"px";
  if(Number.isFinite(bottom)&&bottom>=0&&bottom<=220)el.style.paddingBottom=bottom+"px";
  if(["left","center","right"].includes(section.align))el.style.textAlign=section.align;
 }
 // Gornji hero ostaje svijetao; sekcija dostave koristi zeleni vizuelni identitet.
 const heroSection=document.querySelector("main > .hero");
 if(heroSection){const seasonal=document.documentElement.dataset.seasonal;if(seasonal&&seasonal!=="original")heroSection.style.removeProperty("background");else heroSection.style.setProperty("background","linear-gradient(112deg,#f8f4ed 0%,#f3eee6 54%,#e9ede5 100%)","important");}
 // Fiksne dimenzije bannera dostave primjenjuju se nakon CMS postavki.
 const deliveryBanner=document.getElementById("dostava");
 if(deliveryBanner){
  const deliveryStyles={
   "box-sizing":"border-box","width":"100vw","max-width":"none",
   "min-height":"0","height":"auto",
   "margin-left":"calc(50% - 50vw)","margin-right":"0","margin-bottom":"0px",
   "padding":"38px max(8%, calc((100% - 1200px)/2))",
   "border-radius":"0","display":"flex","align-items":"center",
   "justify-content":"space-between","gap":"32px",
   "background-image":"linear-gradient(112deg, #26372c 0%, #293d31 58%, #34483a 100%)","background-color":"#26372c","color":"#f7f3ec","overflow":"hidden"
  };
  for(const [property,value] of Object.entries(deliveryStyles))deliveryBanner.style.setProperty(property,value,"important");
  deliveryBanner.querySelector(":scope > div")?.style.setProperty("max-width","650px","important");
  deliveryBanner.querySelector(".outline")?.style.setProperty("flex","0 0 auto","important");
  if(window.matchMedia("(max-width:760px)").matches){
   const mobileStyles={"width":"100vw","margin-left":"calc(50% - 50vw)","margin-right":"0","padding":"30px 5%","flex-direction":"column","align-items":"flex-start","gap":"16px"};
   for(const [property,value] of Object.entries(mobileStyles))deliveryBanner.style.setProperty(property,value,"important");
  }
 }
}
let categoryIndexSource=null,categoryIndexById=new Map(),categoryIndexByName=new Map();
function getCategoryIndex(){
 if(categoryIndexSource!==categories){
  categoryIndexSource=categories;
  categoryIndexById=new Map((categories||[]).map(category=>[category.id,category]));
  categoryIndexByName=new Map((categories||[]).map(category=>[category.name,category]));
 }
 return {byId:categoryIndexById,byName:categoryIndexByName};
}
function categoryMatches(productCategory,selectedName){
 if(!selectedName||selectedName==="Svi proizvodi"||selectedName==="__wishlist__")return true;
 const {byId,byName}=getCategoryIndex();
 const selected=byName.get(selectedName);
 if(!selected)return productCategory===selectedName;
 let current=byName.get(productCategory),guard=0;
 while(current&&guard++<30){
  if(current.id===selected.id)return true;
  current=byId.get(current.parentId);
 }
 return false;
}

function renderCategoryShowcase(){
 const target=document.getElementById("categoryShowcaseGrid");if(!target)return;
 const roots=(categories||[]).filter(c=>!c.parentId&&c.active!==false).sort((a,b)=>(Number(a.sortOrder)||999)-(Number(b.sortOrder)||999)).slice(0,6);
 const artworkFiles=["category-buketi.webp","category-saksijsko.webp","category-pokloni.webp","category-posebne-prilike.webp","category-saucesce.webp","category-vjencanja.webp"];
 target.innerHTML=roots.map((category,index)=>{
  const artwork="/assets/"+artworkFiles[index]+"?v=20261217-six-category-images-154";
  return '<button type="button" class="category-showcase-card" data-showcase-category="'+esc(category.id)+'" aria-label="'+esc(categoryName(category.name,category.nameEn))+'"><span class="category-showcase-image" role="img" aria-label="'+esc(categoryName(category.name,category.nameEn))+'" style="position:relative;display:block;overflow:hidden"><img src="'+artwork+'" alt="'+esc(categoryName(category.name,category.nameEn))+'" loading="eager" decoding="async" style="display:block;width:100%;height:100%;object-fit:cover;object-position:center"></span><span class="category-showcase-name">'+esc(categoryName(category.name,category.nameEn))+'</span><span class="category-showcase-arrow" aria-hidden="true">↗</span></button>';
 }).join("");
 target.querySelectorAll("[data-showcase-category]").forEach(button=>button.addEventListener("click",()=>{
  const category=roots.find(item=>item.id===button.dataset.showcaseCategory);if(!category)return;
  activeCategory=category.name;bouquetBudget=0;renderBudgetControls();collectionProductFilter=null;productsExpanded=false;
  renderProducts();
  document.getElementById("ponuda")?.scrollIntoView({behavior:"smooth",block:"start"});
 }));
}
function renderFilters(){
 const box=document.getElementById("categoryFilters");if(!box)return;
 const sorted=(categories||[]).filter(c=>c.active!==false).sort((a,b)=>(Number(a.sortOrder)||999)-(Number(b.sortOrder)||999));
 const configured=sorted.map(c=>c.name).filter(Boolean);
 const existing=products.filter(p=>p.available!==false).map(p=>p.category).filter(Boolean);
 const known=new Set(configured);
 const extras=[...new Set(existing.filter(name=>!known.has(name)))];
 const roots=sorted.filter(c=>!c.parentId);
 const selected=sorted.find(c=>c.name===activeCategory);
 const expandedRoot=selected?(selected.parentId||selected.id):null;
 const allLabel=tr("filterAll","Svi proizvodi");
 let html='<button class="filter-chip category-all '+(activeCategory==="Svi proizvodi"?"active":"")+'" data-category="Svi proizvodi">'+esc(allLabel)+'</button>';
 for(const root of roots){
  html+='<button class="filter-chip category-parent '+(activeCategory===root.name?"active":"")+'" data-category="'+esc(root.name)+'">'+esc(categoryName(root.name,root.nameEn))+'</button>';
  if(expandedRoot===root.id){
   sorted.filter(c=>c.parentId===root.id).forEach(child=>{
    html+='<button class="filter-chip category-child '+(activeCategory===child.name?"active":"")+'" data-category="'+esc(child.name)+'">'+esc(categoryName(child.name,child.nameEn))+'</button>';
   });
  }
 }
 extras.forEach(name=>html+='<button class="filter-chip category-child '+(activeCategory===name?"active":"")+'" data-category="'+esc(name)+'">'+esc(categoryName(name))+'</button>');
 html+='<button class="filter-chip '+(activeCategory==="__wishlist__"?"active":"")+'" data-category="__wishlist__">'+esc(tr("wishlistButton","♡ Sačuvani"))+'</button>';
 box.innerHTML=html;
 box.querySelectorAll("button").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;bouquetBudget=0;renderBudgetControls();collectionProductFilter=null;productsExpanded=false;renderFilters();renderProducts();});
}
let ratingCacheSource=null,ratingCache=new Map();
function productRatingSummary(productId){
 // Build the approved-review summary once per loaded review dataset instead
 // of scanning every review for every product card during each catalog render.
 if(ratingCacheSource!==reviews){
  ratingCacheSource=reviews;
  ratingCache=new Map();
  for(const review of reviews||[]){
   if(review.approved!==true||!review.productId)continue;
   const rating=Math.max(1,Math.min(5,Number(review.rating)||5));
   const summary=ratingCache.get(review.productId)||{count:0,total:0};
   summary.count++;summary.total+=rating;ratingCache.set(review.productId,summary);
  }
 }
 const summary=ratingCache.get(productId);
 return summary?{count:summary.count,average:summary.total/summary.count}:null;
}
// Both offers use actual catalogue IDs and the existing order-price validation.
const MYSTERY_BOUQUET_ID="mystery-bouquet";
function bouquetDayKey(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const part=type=>Number(parts.find(p=>p.type===type)?.value);
 return Math.floor(Date.UTC(part("year"),part("month")-1,part("day"))/86400000);
}
function selectDailyBouquet(catalogue){
 return catalogue.find(p=>p&&String(p.id)===String(settings.dailyBouquetId||"")&&p.id!==MYSTERY_BOUQUET_ID&&p.available!==false&&p.availabilityStatus!=="unavailable")||null;
}
let renderedBouquetDay=null;
function renderBouquetSpecials(){
 const section=document.getElementById("bouquetSpecials"),grid=document.getElementById("bouquetSpecialsGrid");
 if(!section||!grid)return;
 const english=lang()==="en";
 const mystery=products.find(p=>String(p.id)===MYSTERY_BOUQUET_ID&&p.available!==false&&p.availabilityStatus!=="unavailable");
 const variants=(mystery?.variants||[]).filter(v=>v.active!==false&&Number.isFinite(Number(v.price))&&Number(v.price)>0);
 const daily=selectDailyBouquet(products);
 const photo=p=>esc(String(p.image)+(String(p.image).includes("?")?"&":"?")+"v=20261205-20");
 const image=(p,alt)=>p.image?'<img src="'+photo(p)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async" width="160" height="180">':"";
 const link=(p)=>'<a class="bouquet-specials-detail" href="'+esc(catalogProductPath(p.id))+'">'+(english?"Product details":"Detalji proizvoda")+' ↗</a>';
 const add=(p,label)=>'<button class="primary bouquet-specials-button" type="button" data-bouquet-offer="'+esc(p.id)+'">'+esc(label)+'</button>';
 const cards=[];
 if(mystery&&variants.length){
  const priceList=variants.map(v=>money(v.price)).join(" · ");
  cards.push('<article class="bouquet-specials-card bouquet-specials-mystery"><div class="bouquet-specials-photo">'+image(mystery,english?"Illustrative example of a flower bouquet":"Primjer cvjetnog buketa")+'<span class="bouquet-specials-caption">'+(english?"Example photo":"Primjer buketa")+'</span></div><div class="bouquet-specials-copy"><h3>'+(english?"Mystery Bouquet":"Mystery Bouquet")+'</h3><p>'+(english?"Choose your budget. Our florist creates a surprise bouquet from available blooms. The photo is an example.":"Vi birate budžet, a mi kreiramo buket iznenađenja od raspoloživog cvijeća. Fotografija je primjer.")+'</p><strong class="bouquet-specials-price">'+esc(priceList)+'</strong>'+add(mystery,english?"Choose your budget":"Odaberi budžet")+link(mystery)+'</div></article>');
 }
 if(daily){
  cards.push('<article class="bouquet-specials-card bouquet-specials-daily"><a class="bouquet-specials-photo" href="'+esc(catalogProductPath(daily.id))+'">'+image(daily,daily.imageAlt||productName(daily))+'</a><div class="bouquet-specials-copy"><h3>'+(english?"Bouquet of the day":"Buket dana")+'</h3><p class="bouquet-specials-name">'+esc(productName(daily))+'</p><p>'+(english?"Our florist’s special pick.":"Posebna preporuka naše cvjećare.")+'</p><strong class="bouquet-specials-price">'+esc(money(daily.price))+'</strong>'+add(daily,english?"Add to cart":"Dodaj u korpu")+link(daily)+'</div></article>');
 }
 section.hidden=!cards.length;
 setText("bouquetSpecialsTitle",english?"Special picks from Magnolija":"Posebno iz Magnolije");
 grid.innerHTML=cards.join("");
 grid.querySelectorAll("[data-bouquet-offer]").forEach(button=>button.addEventListener("click",()=>addToCart(button.dataset.bouquetOffer)));
 renderedBouquetDay=bouquetDayKey();
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&products.length&&renderedBouquetDay!==bouquetDayKey())renderBouquetSpecials();});
function renderProducts(){
 const normalizeProductSearch=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs").trim();
 const searchTerm=normalizeProductSearch(productSearchQuery);
 let list=products.filter(p=>p.available!==false&&(activeCategory==="__wishlist__"?wishlist.includes(p.id):(activeCategory==="Svi proizvodi"||categoryMatches(p.category,activeCategory)))&&(!collectionProductFilter||collectionProductFilter.includes(p.id))&&(!searchTerm||normalizeProductSearch([productName(p),productDescription(p),p.category,p.categoryEn,p.nameEn,p.descriptionEn].filter(Boolean).join(" ")).includes(searchTerm)));

 if(bouquetBudget)list=list.filter(p=>budgetMatches(p,bouquetBudget));
 const previewMode=activeCategory==="Svi proizvodi"&&!searchTerm&&!collectionProductFilter&&!bouquetBudget;
 if(sortMode==="price-asc")list.sort((a,b)=>(Number(a.price)||0)-(Number(b.price)||0));
 if(sortMode==="price-desc")list.sort((a,b)=>(Number(b.price)||0)-(Number(a.price)||0));
 if(sortMode==="name")list.sort((a,b)=>productName(a).localeCompare(productName(b),lang()==="en"?"en":"bs"));
 if(sortMode==="default"){
  if(activeCategory!=="Svi proizvodi"&&activeCategory!=="__wishlist__"){
   const categoryRank=new Map((categories||[]).map((category,index)=>[category.name,index]));
   list.sort((a,b)=>{
    const featuredOrderA=Number(a.catalogFeaturedByCategory?.[activeCategory])||0;
    const featuredOrderB=Number(b.catalogFeaturedByCategory?.[activeCategory])||0;
    const featuredA=featuredOrderA>0,featuredB=featuredOrderB>0;
    if(featuredA!==featuredB)return featuredA?-1:1;
    if(featuredA&&featuredB&&featuredOrderA!==featuredOrderB)return featuredOrderA-featuredOrderB;
    const rankA=categoryRank.has(a.category)?categoryRank.get(a.category):9999;
    const rankB=categoryRank.has(b.category)?categoryRank.get(b.category):9999;
    if(rankA!==rankB)return rankA-rankB;
    return (Number(a.sortOrder)||9999)-(Number(b.sortOrder)||9999)||(Number(b.featured)-Number(a.featured));
   });
  }else list.sort((a,b)=>(Number(a.sortOrder)||9999)-(Number(b.sortOrder)||9999)||(Number(b.featured)-Number(a.featured)));
 }
 if(previewMode){
  const featuredIds=Array.isArray(content.homepageFeaturedProductIds)?content.homepageFeaturedProductIds.map(String):[];
  if(featuredIds.length){
   const byId=new Map(list.map(product=>[String(product.id),product]));
   const chosen=featuredIds.map(id=>byId.get(id)).filter(Boolean);
   if(chosen.length)list=chosen.concat(list.filter(product=>!featuredIds.includes(String(product.id))));
  }
 }
 const target=document.getElementById("products");if(!target)return;
 const searchStatus=document.getElementById("productSearchStatus");
 const visibleList=previewMode&&!productsExpanded?list.slice(0,8):list;
 setText("productsTitle",bouquetBudget?(lang()==="en"?"Bouquets up to ":"Buketi do ")+bouquetBudget+" KM":previewMode?(lang()==="en"?"Featured from our collection":"Izdvojeno iz ponude"):(activeCategory==="Svi proizvodi"?(lang()==="en"?"Our collection":"Naša ponuda"):categoryName(activeCategory)));
 const moreWrap=document.getElementById("productMoreWrap"),moreButton=document.getElementById("showMoreProducts"),moreText=document.getElementById("productMoreText");
 if(moreWrap&&moreButton){moreWrap.hidden=!(previewMode&&list.length>8);moreButton.textContent=productsExpanded?(lang()==="en"?"Show less":"Prikaži manje"):(lang()==="en"?"Explore full collection":"Pogledaj proširenu ponudu");if(moreText)moreText.textContent=lang()==="en"?(productsExpanded?"Showing all "+list.length+" products":"Showing 8 of "+list.length+" products"):(productsExpanded?"Prikazano svih "+list.length+" artikala":"Prikazujemo 8 od "+list.length+" artikala");}
 if(searchStatus)searchStatus.textContent=(searchTerm||bouquetBudget)?(list.length?(lang()==="en"?"Found "+list.length+" products.":"Pronađeno "+list.length+" proizvoda."):(lang()==="en"?"No products match your search.":"Nema proizvoda koji odgovaraju pretrazi.")):"";
 target.innerHTML=visibleList.length?visibleList.map(p=>{
  const choices=(p.variants||[]).some(x=>x.active!==false)||(p.extras||[]).some(x=>x.active!==false);
  const activeVariants=(p.variants||[]).filter(x=>x.active!==false);
  const priceLabel=activeVariants.length?(lang()==="en"?"From ":"Od ")+money(Math.min(...activeVariants.map(x=>Number(x.price)||Number(p.price)||0))):(Number(p.price)>0?money(p.price):tr("productPriceOnRequest","Cijena na upit"));
  const pname=productName(p),pdesc=productDescription(p),pcategory=categoryName(p.category,p.categoryEn),rating=productRatingSummary(p.id);
  const availability=p.availabilityStatus||"available";const unavailable=availability==="unavailable";const availabilityText=availability==="made-to-order"?(lang()==="en"?"Made to order":"Po narudžbi"):unavailable?(lang()==="en"?"Currently unavailable":"Trenutno nedostupno"):"";
  return '<article class="product-card" id="proizvod-'+esc(p.id)+'" data-product-id="'+esc(p.id)+'"><div class="product-image'+'"><img src="'+esc(String(p.image||"")+(String(p.image||"").includes("?")?"&":"?")+"v=20261205-20")+'" alt="'+esc(p.imageAltEn&&lang()==="en"?p.imageAltEn:p.imageAlt||pname)+'" loading="lazy" decoding="async">'+(p.badge||p.featured||Number(p.catalogFeaturedByCategory?.[activeCategory])>0?'<span class="product-badge">'+esc((lang()==="en"?(p.badgeEn||tr("productFeaturedLabel","Featured")):p.badge)||tr("productFeaturedLabel","Izdvojeno"))+'</span>':"")+'<button class="wishlist-toggle '+(wishlist.includes(p.id)?"saved":"")+'" data-wishlist="'+esc(p.id)+'" type="button" aria-label="'+esc(lang()==="en"?"Save product":"Sačuvaj proizvod")+'">'+(wishlist.includes(p.id)?"♥":"♡")+'</button></div><div class="product-info">'+authenticPhotoMarkup(p)+(availabilityText?'<span class="availability-pill '+(unavailable?'is-unavailable':'is-made-to-order')+'">'+esc(availabilityText)+'</span>':"")+deliveryOfferMarkup(p)+productCampaignBadge(p)+'<span class="product-category">'+esc(pcategory||"Magnolija")+'</span>'+(rating?'<div class="product-rating" aria-label="'+rating.average.toFixed(1)+' od 5, '+rating.count+' recenzija"><span>★★★★★</span><small>'+rating.average.toFixed(1)+' · '+rating.count+'</small></div>':'<div class="product-rating product-rating-empty" aria-hidden="true"></div>')+'<h3>'+esc(pname)+'</h3><p>'+esc(pdesc)+'</p><div class="product-bottom"><span class="price">'+esc(priceLabel)+'</span><button class="add" type="button" data-add-product="'+esc(p.id)+'" '+(unavailable?'disabled':'')+'>'+(unavailable?esc(tr("productUnavailable","Nedostupno")):(choices?esc(tr("productCustomizeButton","Prilagodi +")):esc(tr("productAddButton","Dodaj u korpu +"))))+'</button></div><a class="product-details-link" href="'+esc(catalogProductPath(p.id))+'" data-product-details="'+esc(p.id)+'">'+esc(tr("productDetailsButton","Detaljnije o proizvodu"))+' ↗</a></div></article>';
 }).join(""):'<p class="empty">'+esc(activeCategory==="__wishlist__"?tr("wishlistEmpty","Još niste sačuvali nijedan proizvod."):tr("noProductsText","Trenutno nema proizvoda u ovoj kategoriji."))+'</p>';
 target.querySelectorAll("[data-wishlist]").forEach(button=>button.addEventListener("click",()=>toggleWishlist(button.dataset.wishlist)));
 target.querySelectorAll("[data-add-product]").forEach(button=>button.addEventListener("click",()=>addToCart(button.dataset.addProduct)));
 target.querySelectorAll("[data-product-details]").forEach(link=>link.addEventListener("click",event=>{const p=products.find(p=>String(p.id)===link.dataset.productDetails);if(!p||p.availabilityStatus==="unavailable"||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;event.preventDefault();openProductDetails(p.id);}));
 target.querySelectorAll(".product-image img").forEach(image=>{image.tabIndex=0;image.setAttribute("role","button");image.setAttribute("aria-label",lang()==="en"?"Open product photo and details":"Otvori fotografiju i detalje proizvoda");const open=()=>openProductDetails(image.closest("[data-product-id]")?.dataset.productId);image.addEventListener("click",open);image.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();open();}});});
  updateProductStructuredData(list);
 if(moreButton&&!moreButton.dataset.bound){moreButton.dataset.bound="1";moreButton.addEventListener("click",()=>{productsExpanded=!productsExpanded;renderProducts();if(!productsExpanded)document.getElementById("ponuda")?.scrollIntoView({behavior:"smooth",block:"start"});});}
}
function updateProductStructuredData(items){
 let node=document.getElementById("productStructuredData");if(!node){node=document.createElement("script");node.type="application/ld+json";node.id="productStructuredData";document.head.append(node);}
 const origin="https://cvjecaramagnolija.com";const data={"@context":"https://schema.org","@type":"ItemList","name":lang()==="en"?"Flower arrangements by Cvjećara Magnolija":"Ponuda Cvjećare Magnolija","itemListElement":items.map((p,index)=>({"@type":"ListItem","position":index+1,"url":origin+catalogProductPath(p.id),"name":productName(p)}))};node.textContent=JSON.stringify(data);
}
function trustText(bs,en,de){
 return '<span data-trust-lang="bs">'+bs+'</span><span data-trust-lang="en">'+en+'</span><span data-trust-lang="de">'+de+'</span>';
}
function trustProductText(product){
 return [product?.name,product?.nameEn,product?.description,product?.descriptionEn,product?.longDescription,product?.longDescriptionEn,product?.details,product?.detailsEn].flat().join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}
function isFloralTrustProduct(product){
 const category=String(product?.category||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(),text=trustProductText(product);
 return ["buketi","ruze","aranzmani","cvjetni box"].includes(category)&&!/(umjetn|artificial|fake flower|silk flower|svilen|sapun|soap|susen|suho cvijec|dried flower|preserved|stabilizovan|eternal rose|vjecna ruza|foam flower|saten|satinsk|plastic|bez cvijec|without flowers)/.test(text)&&(/buket|ruz[ae]|cvijec|cvjet|ljiljan|gerber|karanfil|tulipan|gipsofil|hortenz|orhide|bouquet|rose|flower|lilies|carnation/.test(text)||category==="ruze");
}
function hasAuthenticPhoto(p){
 return !!p?.image&&p.authenticPhotoUrl===p.image&&String(p.id)!=="mystery-bouquet"&&!/(primjer|illustrative|example photo|fotografija je primjer)/i.test([p.imageAlt,p.description,p.longDescription,p.badge].join(" "));
}
function authenticPhotoMarkup(p){
 return hasAuthenticPhoto(p)?'<small class="trust-photo-caption" data-authentic-photo>✓ '+trustText('Autentična fotografija iz Magnolije','Original photo from Magnolija','Originalfoto von Magnolija')+'</small>':'';
}
function flowerCareMarkup(p){
 if(!isFloralTrustProduct(p))return "";
 const text=trustProductText(p),box=/cvjetni box|aranzmani/i.test(String(p.category||"").normalize("NFD").replace(/[\u0300-\u036f]/g,""))||/kutij|korp|box|spuzv/.test(String(p.name||"").toLowerCase());
 const tips=[box?trustText('Ako je cvijeće u cvjetnoj spužvi, održavajte je umjereno vlažnom. Ne polijevajte ukrasnu ambalažu.','If the flowers are in floral foam, keep it lightly moist. Keep decorative packaging dry.','Bei Blumen in Steckschaum diesen leicht feucht halten. Die Dekoverpackung trocken halten.'):trustText('Stavite buket u čistu vazu sa svježom vodom, skratite stabljike ukoso i mijenjajte vodu redovno.','Place the bouquet in a clean vase with fresh water, trim stems at an angle and change the water regularly.','Den Strauß in eine saubere Vase mit frischem Wasser stellen, Stiele schräg anschneiden und Wasser regelmäßig wechseln.'),trustText('Držite cvijeće dalje od direktnog sunca, radijatora i zrelog voća.','Keep flowers away from direct sunlight, heaters and ripe fruit.','Blumen vor direkter Sonne, Heizkörpern und reifem Obst schützen.')];
 if(/ljiljan|lilies|lily/.test(text))tips.push(trustText('Ljiljani su vrlo otrovni za mačke. Držite ih potpuno izvan njihovog dosega.','Lilies are highly toxic to cats. Keep them completely out of reach.','Lilien sind für Katzen hochgiftig. Vollständig außer Reichweite halten.'));
 if(/tulipan|tulip/.test(text)&&!box)tips.push(trustText('Tulipanima odgovara hladnija, plitka voda; redovno je dopunjavajte.','Tulips prefer cool, shallow water; top it up regularly.','Tulpen mögen kühles, flaches Wasser; regelmäßig nachfüllen.'));
 if(/ruz[ae]|rose/.test(text)&&!box)tips.push(trustText('Ružama uklonite listove koji bi bili ispod nivoa vode.','Remove rose leaves that would sit below the waterline.','Bei Rosen Blätter unterhalb des Wasserspiegels entfernen.'));
 if(/gerber/.test(text)&&!box)tips.push(trustText('Gerbere držite u čistoj, plićoj vodi i redovno čistite vazu.','Keep gerberas in clean, shallow water and clean the vase regularly.','Gerbera in sauberem, flachem Wasser halten und Vase regelmäßig reinigen.'));
 return '<details class="shop-care" data-flower-care><summary>'+trustText('Kako njegovati cvijeće?','How to care for your flowers?','Wie pflege ich die Blumen?')+'</summary><ul>'+tips.map(t=>'<li>'+t+'</li>').join("")+'</ul></details>';
}
function satisfactionMarkup(){
 return '<div class="shop-satisfaction"><strong>'+trustText('Vaše zadovoljstvo nam je važno','Your satisfaction matters','Ihre Zufriedenheit ist uns wichtig')+'</strong><p>'+trustText('Ako nešto nije u redu s isporučenim proizvodom, javite nam se. Zajedno ćemo dogovoriti odgovarajuće rješenje.','If something is wrong with the delivered product, contact us so we can agree on a solution.','Wenn mit der Lieferung etwas nicht stimmt, kontaktieren Sie uns. Gemeinsam finden wir eine passende Lösung.')+' <a href="https://wa.me/38762149150">'+trustText('Kontaktirajte nas','Contact us','Kontakt')+'</a> · <a href="/terms.html#povrati-reklamacije">'+trustText('Uslovi kupovine','Purchase terms','Kaufbedingungen')+'</a></p></div>';
}
function priceTrustMarkup(){
 return '<p class="shop-price-trust">'+trustText('Transparentne cijene: proizvodi, dodaci, popusti i dostava prikazani su prije slanja narudžbe. Za artikle na upit konačnu cijenu potvrđujemo s vama.','Transparent prices: products, extras, discounts and delivery are shown before ordering. For price-on-request items, we confirm the final price with you.','Transparente Preise: Produkte, Extras, Rabatte und Lieferung werden vor der Bestellung angezeigt. Bei Artikeln auf Anfrage bestätigen wir den Endpreis mit Ihnen.')+'</p>';
}
function openProductDetails(id){
 const product=products.find(p=>p.id===id);if(!product||product.availabilityStatus==="unavailable")return;
 closeProductDetails();closeProductCustomizer();
 const variants=(product.variants||[]).filter(v=>v.active!==false);
 const price=variants.length?(lang()==="en"?"From ":"Od ")+money(Math.min(...variants.map(v=>Number(v.price)||Number(product.price)||0))):(Number(product.price)>0?money(product.price):tr("productPriceOnRequest","Cijena na upit"));
 const detailSource=lang()==="en"?(product.detailsEn||product.details):(product.details||[]);
 const details=Array.isArray(detailSource)?detailSource.filter(Boolean):String(detailSource||"").split("\n").map(x=>x.trim()).filter(Boolean);
 const care=lang()==="en"?(product.careInstructionsEn||product.careInstructions||""):(product.careInstructions||"");
 const modal=document.createElement("div");modal.id="productDetails";modal.className="customizer-overlay product-details-overlay";
 modal.innerHTML='<section class="product-details-dialog" role="dialog" aria-modal="true" aria-labelledby="productDetailsTitle"><button type="button" class="modal-close" data-close-details aria-label="'+esc(tr("close","Zatvori"))+'">×</button><div class="product-details-photo"><img class="product-details-zoom-image" src="'+esc(product.image||"")+'" alt="'+esc(product.imageAlt||productName(product))+'" loading="eager" decoding="async" tabindex="0" role="button" aria-label="'+esc(tr("zoomProductPhoto","Uvećaj fotografiju"))+'"><span class="product-photo-zoom-hint">⌕ '+esc(tr("zoomProductPhoto","Klikni za uvećanje"))+'</span>'+(product.video?'<button type="button" class="product-video-open">▶ '+esc(lang()==="en"?"Watch video":"Pogledaj video")+'</button>':"")+'</div><div class="product-details-content"><span class="eyebrow product-details-category">'+esc(categoryName(product.category,product.categoryEn)||"Magnolija")+'</span><h2 id="productDetailsTitle">'+esc(productName(product))+'</h2>'+(productRatingSummary(product.id)?'<div class="product-rating product-rating-detail"><span>★★★★★</span><small>'+productRatingSummary(product.id).average.toFixed(1)+' · '+productRatingSummary(product.id).count+' recenzija</small></div>':"")+'<div class="product-details-price">'+esc(price)+'</div><p class="product-details-description">'+esc(lang()==="en"?(product.longDescriptionEn||product.longDescription||productDescription(product)):(product.longDescription||productDescription(product)))+'</p>'+(details.length?'<ul class="product-details-list">'+details.map(item=>'<li>'+esc(item)+'</li>').join("")+'</ul>':"")+(care?'<div class="product-care"><strong>'+esc(tr("productCareTitle","Mala napomena"))+'</strong><p>'+esc(care)+'</p></div>':"")+'<div class="product-delivery-note"><strong>'+esc(tr("productDeliveryTitle","Dostava i narudžba"))+'</strong><p>'+esc(tr("productDeliveryText","Datum i raspoloživi termin dostave birate u korpi. Narudžba se potvrđuje nakon prijema."))+'</p>'+deliveryOfferMarkup(product)+productCampaignBadge(product)+'</div><button type="button" class="primary product-details-cta" id="productDetailsAdd">'+esc((product.variants||[]).some(v=>v.active!==false)||(product.extras||[]).some(x=>x.active!==false)?tr("productCustomizeButton","Odaberi opcije i naruči"):tr("productAddButton","Dodaj u korpu"))+' ↗</button></div></section>';
 document.body.append(modal);
 gaTrack("view_item",{currency:"BAM",items:[{item_id:String(product.id),item_name:productName(product),item_category:product.category,...(!variants.length&&Number(product.price)>0?{price:Number(product.price)}:{})}]});
 modal.querySelector("[data-close-details]").onclick=closeProductDetails;
 const detailImage=modal.querySelector(".product-details-zoom-image");detailImage?.addEventListener("click",()=>openProductImageZoom(product.image||"",productName(product)));detailImage?.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openProductImageZoom(product.image||"",productName(product));}});
 const videoButton=modal.querySelector(".product-video-open");videoButton?.addEventListener("click",()=>{
  const viewer=document.createElement("div");viewer.className="product-video-viewer";
  viewer.innerHTML='<div class="product-video-viewer-inner"><button type="button" class="product-video-close" aria-label="Zatvori video">×</button><video controls playsinline preload="metadata" src="'+esc(product.video)+'"></video></div>';
  document.body.append(viewer);const player=viewer.querySelector("video");player.play().catch(()=>{});
  const closeVideo=()=>{player.pause();viewer.remove();};viewer.querySelector(".product-video-close").onclick=closeVideo;viewer.addEventListener("click",event=>{if(event.target===viewer)closeVideo();});
 });
 modal.addEventListener("click",event=>{if(event.target===modal)closeProductDetails();});
 modal.querySelector("#productDetailsAdd").onclick=()=>{closeProductDetails();addToCart(id);};
 const quick=document.createElement("button");quick.type="button";quick.className="quick-order-button";quick.textContent=lang()==="en"?"Order now · no account":"Naruči odmah · bez registracije";quick.onclick=()=>{closeProductDetails();addToCart(id,null,true);};modal.querySelector(".product-details-content")?.append(quick);
 const pageLink=document.createElement("a");pageLink.className="product-details-link";pageLink.href=catalogProductPath(product.id);pageLink.textContent=lang()==="en"?"Open product page ↗":"Otvori stranicu proizvoda ↗";modal.querySelector(".product-details-content")?.append(pageLink);
 const detailsContent=modal.querySelector(".product-details-content");
 if(hasAuthenticPhoto(product)&&detailsContent)detailsContent.insertAdjacentHTML("afterbegin",authenticPhotoMarkup(product));
 if(detailsContent)detailsContent.insertAdjacentHTML("beforeend",flowerCareMarkup(product)+satisfactionMarkup()+priceTrustMarkup());
 const trust=document.querySelector("[data-magnolija-trust]");
 if(trust){const detailTrust=trust.cloneNode(true);detailTrust.classList.add("shop-trust--detail");if(!isFloralTrustProduct(product))detailTrust.querySelector("[data-trust-fresh]")?.remove();modal.querySelector(".product-details-content")?.append(detailTrust);}
 modal.addEventListener("keydown",event=>{if(event.key==="Escape")closeProductDetails();});
 modal.querySelector("[data-close-details]")?.focus();
}
function openProductImageZoom(src,alt){
 if(!src)return;
 document.getElementById("productImageZoom")?.remove();
 let scale=1;
 const viewer=document.createElement("div");viewer.id="productImageZoom";viewer.className="product-image-zoom";viewer.setAttribute("role","dialog");viewer.setAttribute("aria-modal","true");viewer.setAttribute("aria-label",tr("zoomProductPhoto","Uvećana fotografija proizvoda"));
 viewer.innerHTML='<button type="button" class="product-zoom-close" aria-label="'+esc(tr("close","Zatvori"))+'">×</button><div class="product-zoom-tools"><button type="button" data-zoom-out aria-label="Umanji">−</button><button type="button" data-zoom-reset>100%</button><button type="button" data-zoom-in aria-label="Uvećaj">+</button></div><img class="product-zoom-image" src="'+esc(src)+'" alt="'+esc(alt)+'" draggable="false"><p class="product-zoom-help">'+esc(tr("zoomHelp","Točkić miša ili dugmad za zumiranje · dvostruki klik za 2×"))+'</p>';
 document.body.append(viewer);
 const image=viewer.querySelector(".product-zoom-image"),reset=viewer.querySelector("[data-zoom-reset]");
 const apply=()=>{image.style.transform="scale("+scale+")";reset.textContent=Math.round(scale*100)+"%";};
 const setScale=value=>{scale=Math.max(1,Math.min(3,value));apply();};
 viewer.querySelector(".product-zoom-close").onclick=()=>viewer.remove();
 viewer.addEventListener("click",event=>{if(event.target===viewer) viewer.remove();});
 viewer.querySelector("[data-zoom-in]").onclick=()=>setScale(scale+.25);
 viewer.querySelector("[data-zoom-out]").onclick=()=>setScale(scale-.25);
 reset.onclick=()=>setScale(1);
 image.addEventListener("dblclick",()=>setScale(scale===1?2:1));
 viewer.addEventListener("wheel",event=>{event.preventDefault();setScale(scale+(event.deltaY<0?.15:-.15));},{passive:false});
 viewer.addEventListener("keydown",event=>{if(event.key==="Escape")viewer.remove();});
 viewer.querySelector(".product-zoom-close").focus();
}
function closeProductDetails(){document.getElementById("productDetails")?.remove();document.getElementById("productImageZoom")?.remove();}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toggleWishlist(id){
 wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];
 try{localStorage.setItem("magnolija-wishlist",JSON.stringify(wishlist));}
 catch(error){console.warn("Magnolija: lista želja nije sačuvana na ovom uređaju.",error);}
 renderProducts();updateWishlistCount();
}
function updateWishlistCount(){const count=document.getElementById("wishlistCount");if(count)count.textContent=wishlist.length;}
function productUnitPrice(product,item){
 const variant=(product.variants||[]).find(v=>v.id===item.variantId&&v.active!==false);
 const base=variant&&Number(variant.price)>0?Number(variant.price):Number(product.price)||0;
 const extraTotal=(item.extras||[]).reduce((sum,id)=>sum+Number((product.extras||[]).find(x=>x.id===id&&x.active!==false)?.price||0),0);
 return base>0?base+extraTotal:null;
}
function cartItemSignature(item){return [item.id,item.variantId||"",[...(item.extras||[])].sort().join(",")].join("|");}
function addToCart(id,choice=null,quickCheckout=false){
 const product=products.find(p=>p.id===id);if(!product||product.available===false||product.availabilityStatus==="unavailable")return;
 const hasChoices=(product.variants||[]).some(v=>v.active!==false)||(product.extras||[]).some(x=>x.active!==false);
 if(!choice&&hasChoices){openProductCustomizer(id,quickCheckout);return;}
 const variantId=choice?.variantId||(product.variants||[]).find(v=>v.active!==false)?.id||null;
 const extras=choice?.extras||[];
 const next={id,qty:Math.max(1,Math.min(20,Number(choice?.qty)||1)),variantId,extras};
 const key=cartItemSignature(next),existing=cart.find(item=>cartItemSignature(item)===key);
 if(existing)existing.qty=Math.min(20,existing.qty+next.qty);else cart.push(next);
 const gaProduct=products.find(p=>p.id===id),gaUnit=productUnitPrice(gaProduct,next);
 gaTrack("add_to_cart",{currency:"BAM",value:gaUnit===null?0:gaUnit*next.qty,items:gaItems([next])});
 saveCart();closeProductCustomizer();openCart();if(quickCheckout){gaTrack("begin_checkout",{currency:"BAM",value:currentSubtotal().subtotal,items:gaItems(cart)});setCheckoutStep("checkout");}
}
function openProductCustomizer(id,quickCheckout=false){
 const product=products.find(p=>p.id===id);if(!product)return;
 closeProductCustomizer();
 const variants=(product.variants||[]).filter(v=>v.active!==false),extras=(product.extras||[]).filter(x=>x.active!==false);
 const modal=document.createElement("div");modal.id="productCustomizer";modal.className="customizer-overlay";
 modal.innerHTML='<div class="customizer-dialog" role="dialog" aria-modal="true" aria-label="'+esc(tr("customizeProduct","Prilagodi proizvod"))+'"><button type="button" class="modal-close" data-close-customizer aria-label="'+esc(tr("close","Zatvori"))+'">×</button><div class="customizer-image"><img src="'+esc(product.image||"")+'" alt="'+esc(productName(product))+'"></div><div class="customizer-content"><span class="eyebrow">'+esc(categoryName(product.category,product.categoryEn)||"Magnolija")+'</span><h2>'+esc(productName(product))+'</h2><p>'+esc(productDescription(product))+'</p>'+(variants.length?'<label>'+esc(tr("chooseVariant","Odaberi veličinu / varijantu"))+'<select id="customVariant">'+variants.map((v,i)=>'<option value="'+esc(v.id)+'" '+(i===0?"selected":"")+'> '+esc(lang()==="en"?(v.nameEn||v.name):v.name)+' – '+(Number(v.price)>0?money(v.price):tr("productPriceOnRequest","cijena na upit"))+'</option>').join("")+'</select></label>':"")+(extras.length?'<fieldset><legend>'+esc(tr("addExtras","Dodaj još nešto"))+'</legend>'+extras.map(x=>'<label class="customizer-extra"><input type="checkbox" value="'+esc(x.id)+'"><span>'+esc(lang()==="en"?(x.nameEn||x.name):x.name)+'</span><b>+'+money(x.price)+'</b></label>').join("")+'</fieldset>':"")+'<label>'+esc(tr("quantity","Količina"))+'<input id="customQty" type="number" min="1" max="20" value="1"></label><button type="button" class="primary" id="confirmCustomize">'+esc(tr("addToCart","Dodaj u korpu"))+'</button></div></div>';
 document.body.append(modal);
 modal.querySelector("[data-close-customizer]").onclick=closeProductCustomizer;
 modal.addEventListener("click",event=>{if(event.target===modal)closeProductCustomizer();});
 modal.querySelector("#confirmCustomize").onclick=()=>addToCart(id,{variantId:modal.querySelector("#customVariant")?.value||null,extras:[...modal.querySelectorAll(".customizer-extra input:checked")].map(x=>x.value),qty:modal.querySelector("#customQty").value},quickCheckout);
}
function closeProductCustomizer(){document.getElementById("productCustomizer")?.remove();}
let pendingCheckoutRequestId=null;
function clearCheckoutRequestId(){
 pendingCheckoutRequestId=null;
 try{sessionStorage.removeItem("magnolija-pending-checkout");}catch{}
}
function getCheckoutRequestId(){
 if(pendingCheckoutRequestId)return pendingCheckoutRequestId;
 try{
  const saved=sessionStorage.getItem("magnolija-pending-checkout")||"";
  if(/^[a-f0-9-]{36}$/i.test(saved)){pendingCheckoutRequestId=saved;return saved;}
 }catch{}
 pendingCheckoutRequestId=crypto.randomUUID();
 try{sessionStorage.setItem("magnolija-pending-checkout",pendingCheckoutRequestId);}catch{}
 return pendingCheckoutRequestId;
}
function saveCart(){
 clearCheckoutRequestId();
 // Storage can be unavailable in private browsing or under device quota limits.
 // A storage failure must never interrupt checkout after the server accepted an order.
 try{localStorage.setItem("magnolija-cart",JSON.stringify(cart));}
 catch(error){console.warn("Magnolija: korpu nije moguće sačuvati na ovom uređaju.",error);}
 if(appliedCoupon){
  appliedCoupon=null;
  const note=document.getElementById("couponStatus");
  if(note)note.textContent="Korpa je promijenjena. Ponovo provjerite promotivni kod.";
 }
 updateCart();
}
function updateCart(){
 const count=cart.reduce((n,x)=>n+x.qty,0),countNode=document.getElementById("cartCount");if(countNode)countNode.textContent=count;
 const valid=cart.filter(x=>products.some(p=>String(p.id)===String(x.id)));let subtotal=0,eligibleSubtotal=0,unknown=false;
 const cartTarget=document.getElementById("cartItems");
 const checkoutButton=document.getElementById("goToCheckout");if(checkoutButton)checkoutButton.disabled=!valid.length;
 if(!valid.length){const details=document.getElementById("checkoutDetails");if(details)details.hidden=true;if(checkoutButton)checkoutButton.hidden=false;}
 if(cartTarget)cartTarget.innerHTML=valid.length?valid.map(x=>{const cartIndex=cart.indexOf(x),p=products.find(p=>p.id===x.id),unit=productUnitPrice(p,x);if(unit===null)unknown=true;else{subtotal+=unit*x.qty;if(isBouquetProduct(p))eligibleSubtotal+=unit*x.qty;}const variant=(p.variants||[]).find(v=>v.id===x.variantId),extraNames=(x.extras||[]).map(id=>(p.extras||[]).find(e=>e.id===id)).filter(Boolean).map(e=>lang()==="en"?(e.nameEn||e.name):e.name);return '<article class="cart-row"><img class="cart-item-image" src="'+esc(p.image||"")+'" alt="'+esc(productName(p))+'" loading="lazy"><div class="cart-item-main"><strong>'+esc(productName(p))+'</strong>'+(variant?'<small>'+esc(tr("variantLabel","Varijanta"))+': '+esc(lang()==="en"?(variant.nameEn||variant.name):variant.name)+'</small>':"")+(extraNames.length?'<small>'+esc(tr("extrasLabel","Dodaci"))+': '+esc(extraNames.join(", "))+'</small>':"")+'<small>'+ (unit===null?esc(tr("productPriceOnRequest","Cijena na upit")):money(unit*x.qty))+'</small><span class="cart-quantity"><button type="button" data-cart-qty="'+cartIndex+'" data-delta="-1" aria-label="Smanji količinu">−</button><b>'+x.qty+'</b><button type="button" data-cart-qty="'+cartIndex+'" data-delta="1" aria-label="Povećaj količinu">+</button></span></div><button type="button" onclick="removeCartItem('+cartIndex+')">'+esc(tr("removeItemLabel","Ukloni"))+'</button></article>';}).join(""):'<div class="cart-empty"><strong>'+esc(tr("cartEmptyTitle","Vaša korpa je prazna"))+'</strong>'+esc(tr("cartEmptyText","Dodajte neki od naših aranžmana i obradujte dragu osobu."))+'</div>';
 cartTarget?.querySelectorAll("[data-cart-qty]").forEach(button=>button.addEventListener("click",()=>changeCartQuantity(Number(button.dataset.cartQty),Number(button.dataset.delta))));
 if(cartTarget&&valid.length){
  const inCart=new Set(valid.map(item=>item.id));
  const suggestions=products.filter(p=>p.available!==false&&p.availabilityStatus==="available"&&!inCart.has(p.id)&&Number(p.price)>0&&/pokloni|gift box/i.test(p.category||"")&&/čokolad|ferrero|raffaello|kinder|medvjedi/i.test(p.name||""))
   .sort((x,y)=>Number(x.price)-Number(y.price)).slice(0,3);
  if(suggestions.length){
   const box=document.createElement("section");box.className="smart-cart-suggestions";
   box.innerHTML='<p class="smart-cart-eyebrow">'+(lang()==="en"?"A LITTLE EXTRA CARE":"JOŠ MALO PAŽNJE")+'</p><h3>'+(lang()==="en"?"Complete your gift":"Upotpunite svoj poklon")+'</h3><p class="gift-addon-note">'+(lang()==="en"?"Choose an actual gift from our collection. Add a greeting message at checkout.":"Dodajte stvarni poklon iz ponude. Poruku za čestitku unesite na blagajni.")+'</p><div class="smart-cart-products">'+suggestions.map(p=>'<article class="smart-cart-product"><img src="'+esc(p.image||"")+'" alt="'+esc(productName(p))+'" loading="lazy"><div><strong>'+esc(productName(p))+'</strong><small>'+money(p.price)+'</small></div><button type="button" data-smart-add="'+esc(p.id)+'" aria-label="Dodaj '+esc(productName(p))+'">+</button></article>').join("")+'</div>';
   cartTarget.append(box);
   box.querySelectorAll("[data-smart-add]").forEach(button=>button.addEventListener("click",()=>addToCart(button.dataset.smartAdd)));
  }
 }
 const subtotalNode=document.getElementById("subtotal");if(subtotalNode)subtotalNode.textContent=unknown?txt("priceToConfirmLabel","Cijena na upit"):money(subtotal);
 const city=(document.getElementById("customerCity")?.value||"").trim();
 const normalizedCity=city.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs");
 const supportedDeliveryCity=["tuzla","kalesija"].includes(normalizedCity);
 const promo=localDeliveryCampaign(),shipping=supportedDeliveryCity?promo.price:0;
 const shippingNode=document.getElementById("shipping");shippingLabel(shippingNode,supportedDeliveryCity,promo);
 const discount=appliedCoupon?Number(appliedCoupon.discount)||0:0;
 const discountNode=document.getElementById("couponDiscountLine");if(discountNode)discountNode.textContent=discount?("-"+money(discount)):"";
 const discountRow=document.getElementById("couponDiscountRow");if(discountRow)discountRow.hidden=!discount;
 const currencyNote=document.getElementById("currencyDisplayNote");if(currencyNote){currencyNote.hidden=prefs?.getCurrency?.()!=="EUR";currencyNote.textContent=tr("currencyDisplayNote","EUR cijene služe samo za prikaz; narudžbe se evidentiraju u KM.");}
 const totalNode=document.getElementById("grandTotal");if(totalNode)totalNode.textContent=unknown?txt("priceToConfirmLabel","Cijena se potvrđuje"):supportedDeliveryCity?money(Math.max(0,subtotal-discount)+shipping):(lang()==="en"?"Select delivery city":"Odaberite grad dostave");
 const guidance=document.getElementById("checkoutGuidance");if(guidance){guidance.textContent=promo.active?promoDeliveryCopy(promo):supportedDeliveryCity?(lang()==="en"?"Delivery to "+city+": "+money(shipping)+". We currently deliver only in Tuzla and Kalesija.":"Dostava za "+city+": "+money(shipping)+". Trenutno dostavljamo samo u Tuzli i Kalesiji."):(lang()==="en"?"Please select Tuzla or Kalesija. Delivery is currently limited to these two areas.":"Odaberite Tuzlu ili Kalesiju. Dostava je trenutno ograničena na ova dva područja.");}
 const summaryItems=document.getElementById("checkoutSummaryItems");
 if(summaryItems)summaryItems.innerHTML=valid.map(item=>{const p=products.find(product=>product.id===item.id),unit=productUnitPrice(p,item),variant=(p.variants||[]).find(v=>v.id===item.variantId);return '<div class="checkout-summary-item"><span>'+esc(productName(p))+(variant?' <small>('+esc(lang()==="en"?(variant.nameEn||variant.name):variant.name)+')</small>':'')+' <small>× '+item.qty+'</small></span><b>'+(unit===null?esc(tr("productPriceOnRequest","Cijena na upit")):money(unit*item.qty))+'</b></div>';}).join("");
 const summarySubtotal=document.getElementById("checkoutSummarySubtotal");if(summarySubtotal)summarySubtotal.textContent=unknown?txt("priceToConfirmLabel","Cijena na upit"):money(subtotal);
 const summaryDiscount=document.getElementById("checkoutSummaryDiscount");if(summaryDiscount)summaryDiscount.textContent=discount?"-"+money(discount):"";
 const summaryDiscountRow=document.getElementById("checkoutSummaryDiscountRow");if(summaryDiscountRow)summaryDiscountRow.hidden=!discount;
 const summaryShipping=document.getElementById("checkoutSummaryShipping");shippingLabel(summaryShipping,supportedDeliveryCity,promo);
 const summaryTotal=document.getElementById("checkoutSummaryTotal");if(summaryTotal)summaryTotal.textContent=unknown?txt("priceToConfirmLabel","Cijena se potvrđuje"):supportedDeliveryCity?money(Math.max(0,subtotal-discount)+shipping):(lang()==="en"?"Select delivery city":"Odaberite grad dostave");
}
function removeCartItem(index){cart.splice(index,1);saveCart();}
function changeCartQuantity(index,delta){const item=cart[index];if(!item)return;item.qty=Math.max(1,Math.min(20,item.qty+delta));saveCart();}
function openCart(){renderDeliveryPromo();updateCart();refreshBusinessHours();const panel=document.getElementById("cartPanel"),details=document.getElementById("checkoutDetails"),next=document.getElementById("goToCheckout");if(!panel)return;if(details)details.hidden=true;if(next)next.hidden=false;document.body.classList.remove("checkout-is-open");panel.hidden=false;panel.classList.remove("checkout-fullscreen");panel.classList.add("open");document.body.classList.add("cart-is-open");panel.scrollTop=0;}
function setCheckoutStep(step){const details=document.getElementById("checkoutDetails"),next=document.getElementById("goToCheckout"),panel=document.getElementById("cartPanel");if(!details||!next||!panel)return;if(step==="checkout"){refreshBusinessHours();const date=document.getElementById("deliveryDate"),today=dateInSarajevo();if(date&&!date.dataset.userSelected&&deliveryOffer?.today===today&&date.value===today)date.value=deliveryOffer.date;refreshDeliveryAvailability();if(!cart.some(item=>products.some(p=>p.id===item.id)))return;if(details.parentElement!==document.body)document.body.appendChild(details);details.hidden=false;next.hidden=true;document.body.classList.add("checkout-is-open");requestAnimationFrame(()=>{details.scrollTop=0;document.getElementById("customerName")?.focus({preventScroll:true});});}else{details.hidden=true;next.hidden=false;document.body.classList.remove("checkout-is-open");panel.scrollTop=0;}}
function closeCart(){const panel=document.getElementById("cartPanel"),details=document.getElementById("checkoutDetails");if(!panel)return;if(details)details.hidden=true;panel.classList.remove("open","checkout-fullscreen");panel.hidden=true;document.body.classList.remove("cart-is-open","checkout-is-open");}
let hoursRefreshTimer=null,hoursRefreshing=false,confirmedDelivery=null;
function hoursMessage(status){
 const en=lang()==="en";
 if(!status)return en?"Order online 24/7. Orders are processed during opening hours.":"Naručite online 24/7. Narudžbe obrađujemo tokom radnog vremena.";
 if(status.open)return en?"Open until "+status.closesAt+" · Order online 24/7.":"Otvoreno do "+status.closesAt+" · Naručite online 24/7.";
 const next=status.nextOpening;
 const date=next?(en?next.date:next.date.split("-").reverse().join(".")+"."):"";
 return en?"Closed now · Order online 24/7. "+(next?"Processing resumes "+date+" at "+next.time+" (Sarajevo time).":"Processing during opening hours."):"Trenutno zatvoreno · Naručite online 24/7. "+(next?"Obrada od "+date+" u "+next.time+" (vrijeme u BiH).":"Obrada tokom radnog vremena.");
}
function heroHoursMessage(status){
 const en=lang()==="en";
 if(!status)return en?"Opening hours":"Radno vrijeme cvjećare";
 if(status.open)return en?"Open until "+status.closesAt:"Otvoreno do "+status.closesAt;
 const next=status.nextOpening;
 if(!next)return en?"Currently closed":"Trenutno zatvoreno";
 const tomorrow=new Date(status.date+"T00:00:00Z");tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
 const [y,m,d]=next.date.split("-");
 const numeric=en?d+"/"+m+(y!==status.date.slice(0,4)?"/"+y:""):d+"."+m+"."+(y!==status.date.slice(0,4)?y+".":"");
 const date=next.date===status.date?(en?"today":"danas"):next.date===tomorrow.toISOString().slice(0,10)?(en?"tomorrow":"sutra"):numeric;
 return en?"Closed · Opens "+date+" at "+next.time:"Zatvoreno · Otvaramo "+date+" u "+next.time;
}
function renderBusinessHours(){
 window.MagnolijaVisitCommerce=commerce;
 document.dispatchEvent(new CustomEvent("magnolija:commerce-hours",{detail:commerce}));
 const status=commerce.businessStatus,hero=document.getElementById("shopHoursStatus"),caption=document.getElementById("heroHoursCaption");
 if(hero){hero.textContent=heroHoursMessage(status);hero.dataset.open=status?String(status.open):"unknown";}
 if(caption)caption.textContent=lang()==="en"?"Online orders accepted 24/7.":"Online narudžbe primamo 24/7.";
 for(const id of ["cartHoursStatus","checkoutHoursStatus"]){
  const node=document.getElementById(id);if(node){node.textContent=hoursMessage(status);node.dataset.open=status?String(status.open):"unknown";}
 }
 const week=commerce.businessHours?.week,footer=document.getElementById("dynamicFooterHours");
 if(footer&&Array.isArray(week)&&week.length===7){
  const days=lang()==="en"?["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]:["Ned","Pon","Uto","Sri","Čet","Pet","Sub"];
  footer.textContent="";
  const groups=[];
  for(const i of [1,2,3,4,5,6,0]){const label=week[i]?.join("–")||(lang()==="en"?"closed":"zatvoreno"),last=groups.at(-1);if(last?.label===label)last.days.push(days[i]);else groups.push({label,days:[days[i]]});}
  for(const group of groups){const line=document.createElement("strong");line.textContent=group.days[0]+(group.days.length>1?"–"+group.days.at(-1):"")+": "+group.label;footer.append(line);}
 }
}
async function refreshBusinessHours(){
 if(hoursRefreshing||document.hidden)return;hoursRefreshing=true;
 try{const r=await fetch("/api/storefront?resource=commerce",{cache:"no-store",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();const latest=await r.json();if(latest.businessStatus){commerce={...commerce,...latest};renderBusinessHours();}}
 catch{commerce.businessStatus=null;renderBusinessHours();}
 finally{hoursRefreshing=false;}
}
function startBusinessHoursRefresh(){
 if(hoursRefreshTimer)return;
 hoursRefreshTimer=setInterval(()=>{if(!document.hidden){refreshBusinessHours();refreshDeliveryOffer();renderDeliveryPromo();updateCart();if(document.body.classList.contains("checkout-is-open"))refreshDeliveryAvailability();}},60000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshBusinessHours();refreshDeliveryOffer();renderDeliveryPromo();updateCart();if(document.body.classList.contains("checkout-is-open"))refreshDeliveryAvailability();}});
}
function setupDeliveryFields(){
 const dateInput=document.getElementById("deliveryDate"),slotSelect=document.getElementById("deliverySlot"),wrap=document.querySelector(".delivery-schedule");
 if(!dateInput||!slotSelect)return;
 if(commerce.deliveryEnabled===false){if(wrap)wrap.hidden=true;return;}
 const today=dateInSarajevo(),advance=Math.max(1,Math.min(90,Number(commerce.maxAdvanceDays)||45));
 const max=addDeliveryDays(today,advance);
 dateInput.min=today;dateInput.max=max;if(!dateInput.value)dateInput.value=today;
 slotSelect.replaceChildren(new Option(tr("deliverySlotPlaceholder","Odaberite termin"),""));
 slotSelect.disabled=true;
 slotSelect.required=true;
 const note=document.getElementById("deliveryScheduleNote");
 if(note)note.textContent=(lang()==="en"?"Choose a delivery time. Availability is confirmed when you place your order.":"Izaberite termin dostave. Raspoloživost se potvrđuje prilikom slanja narudžbe.");
}
let deliveryAvailabilityRequest=0;
async function refreshDeliveryAvailability(){
 const dateInput=document.getElementById("deliveryDate"),slotSelect=document.getElementById("deliverySlot"),note=document.getElementById("deliveryScheduleNote");
 if(!dateInput||!slotSelect||!dateInput.value)return;
 const requestedDate=dateInput.value,requestId=++deliveryAvailabilityRequest,selected=slotSelect.value;
 if(commerce.deliveryEnabled===false)return;
 confirmedDelivery=null;
 slotSelect.disabled=true;
 if(note)note.textContent=lang()==="en"?"Checking available delivery times…":"Provjeravamo raspoložive termine…";
 setText("checkoutDeliveryEstimate","");
 try{
  const data=await readDeliverySlots(requestedDate);
  if(requestId!==deliveryAvailabilityRequest||dateInput.value!==requestedDate)return;
  if(data.businessStatus){commerce.businessStatus=data.businessStatus;renderBusinessHours();}
  slotSelect.replaceChildren(new Option(tr("deliverySlotPlaceholder","Odaberite termin"),""));
  for(const slot of data.slots){const option=new Option(slot.label+" · "+(slot.available?(lang()==="en"?slot.remaining+" available":slot.remaining+" slobodno"):(lang()==="en"?"FULL":"POPUNJENO")),slot.id);option.disabled=!slot.available;slotSelect.add(option);}
  if(selected&&data.slots.some(s=>s.id===selected&&s.available))slotSelect.value=selected;
  confirmedDelivery={date:requestedDate,ids:data.slots.filter(s=>s.available).map(s=>s.id)};
  slotSelect.disabled=!confirmedDelivery.ids.length;
  const renderEstimate=()=>{const slot=data.slots.find(s=>s.available&&s.id===slotSelect.value)||data.slots.filter(s=>s.available).sort((a,b)=>String(a.label).localeCompare(String(b.label)))[0];setText("checkoutDeliveryEstimate",slot?(lang()==="en"?(slotSelect.value?"Selected delivery: ":"Earliest available: "):(slotSelect.value?"Odabrana dostava: ":"Najraniji slobodan termin: "))+requestedDate.split("-").reverse().join(".")+". · "+slot.label:"");};
  slotSelect.onchange=renderEstimate;renderEstimate();
  if(note)note.textContent=confirmedDelivery.ids.length?(lang()==="en"?"Delivery times follow our opening hours and are reserved when you submit your order.":"Termini prate radno vrijeme cvjećare i rezervišu se slanjem narudžbe."):(lang()==="en"?"No delivery times are available on this date. Please choose another date.":"Za ovaj datum nema raspoloživih termina. Odaberite drugi datum.");
 }catch{
  if(requestId!==deliveryAvailabilityRequest||dateInput.value!==requestedDate)return;
  slotSelect.replaceChildren(new Option(tr("deliverySlotPlaceholder","Odaberite termin"),""));slotSelect.disabled=true;slotSelect.onchange=null;setText("checkoutDeliveryEstimate","");
  if(note)note.textContent=lang()==="en"?"Unable to check delivery times. Change the date or reopen checkout to try again.":"Termine trenutno nije moguće provjeriti. Promijenite datum ili ponovo otvorite blagajnu.";
 }
}
function isBouquetProduct(product){
 const category=String(product?.category||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs");
 const name=String(product?.name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs");
 return category==="buketi"||category==="ruze"||category.includes("buket za")||category.includes("vjencani buket")||name.includes("buket");
}
function currentSubtotal(){
 let subtotal=0,eligibleSubtotal=0,unknown=false;
 for(const item of cart){const p=products.find(x=>x.id===item.id);if(!p)continue;const unit=productUnitPrice(p,item);if(unit===null)unknown=true;else{subtotal+=unit*item.qty;if(isBouquetProduct(p))eligibleSubtotal+=unit*item.qty;}}
 return {subtotal,eligibleSubtotal,unknown};
}
function validateCoupon(){
 const input=document.getElementById("couponCode"),status=document.getElementById("couponStatus");
 if(!input||!status)return;
 const code=String(input.value||"").trim().toUpperCase();
 const totals=currentSubtotal();
 if(!code){appliedCoupon=null;status.textContent="Unesite promotivni kod.";updateCart();return;}
 if(totals.unknown){status.textContent=(lang()==="en"?"The code can be applied once all prices are confirmed.":"Kod se može aktivirati nakon potvrde svih cijena.");return;}
 if(code==="MAGNOLIJA5"){
  if(totals.eligibleSubtotal<=0){appliedCoupon=null;updateCart();status.textContent=(lang()==="en"?"The MAGNOLIJA5 code applies only to bouquets.":"Kod MAGNOLIJA5 važi samo za bukete.");return;}
  const discount=Math.round(totals.eligibleSubtotal*0.05*100)/100;
  appliedCoupon={code:"MAGNOLIJA5",type:"bouquet_percent",value:5,discount};
  updateCart();
  status.textContent=(lang()==="en"?"MAGNOLIJA5 applied. You saved: ":"Kod MAGNOLIJA5 je aktiviran. Uštedjeli ste: ")+money(discount);
  return;
 }
 appliedCoupon=null;updateCart();status.textContent=(lang()==="en"?"The promotional code is invalid.":"Promotivni kod nije važeći.");
}
window.validateCoupon=validateCoupon;
// Pouzdano hvatanje klika na dugme za kupon, nezavisno od init() i inline handlera.
document.addEventListener("click",event=>{const target=event.target;const button=target instanceof Element?target.closest("#applyCoupon"):null;if(!button)return;event.preventDefault();event.stopImmediatePropagation();validateCoupon();},true);

function setupReviews(){
 const select=document.getElementById("reviewProduct");if(select)select.innerHTML=products.filter(p=>p.available!==false).map(p=>'<option value="'+esc(p.id)+'">'+esc(productName(p))+'</option>').join("");
}
function renderGiftHighlights(){
 const section=document.getElementById("gift-highlights"),target=document.getElementById("giftHighlightsProducts");
 if(!section||!target)return;
 const normalizeGiftText=value=>String(value||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLocaleLowerCase("bs");
 const byId=new Map((categories||[]).map(c=>[c.id,c]));
 const giftRoot=byId.get("main-pokloni");
 const giftCategoryNames=new Set(["cvjetni box","gift box & pokloni","pokloni i gift box"]);
 if(giftRoot){
  const descendants=new Set([giftRoot.id]);let changed=true;
  while(changed){changed=false;for(const item of categories||[]){if(item.parentId&&descendants.has(item.parentId)&&!descendants.has(item.id)){descendants.add(item.id);changed=true;}}}
  descendants.forEach(id=>{const item=byId.get(id);if(item?.name)giftCategoryNames.add(normalizeGiftText(item.name));});
 }
 const giftProducts=(products||[]).filter(p=>{
  if(p.available===false)return false;
  const category=normalizeGiftText(p.category),name=normalizeGiftText(productName(p));
  return giftCategoryNames.has(category)||category.includes("gift")||category.includes("poklon")||name.includes("gift box")||name.includes("cvjetni box")||name.includes("poklon")||p.isGift===true||p.giftHighlight===true;
 });
 section.hidden=layout?.sections?.giftHighlights?.visible===false||giftProducts.length===0;
 if(!giftProducts.length){target.innerHTML="";return;}
 target.innerHTML=giftProducts.slice(0,3).map(p=>'<article class="gift-highlight-card"><img src="'+esc(p.image||"")+'" alt="'+esc(productName(p))+'" loading="lazy"><div><span class="eyebrow">'+(lang()==="en"?"A GIFT TO REMEMBER":"PAŽNJA KOJA SE PAMTI")+'</span><h3>'+esc(productName(p))+'</h3><p>'+(Number(p.price)>0?esc(money(p.price)):"Cijena na upit")+'</p><button type="button" class="outline" data-gift-product="'+esc(p.id)+'">'+(lang()==="en"?"View gift ↗":"Pogledaj poklon ↗")+'</button></div></article>').join("");
 target.querySelectorAll("[data-gift-product]").forEach(button=>button.onclick=()=>{const product=products.find(p=>p.id===button.dataset.giftProduct);if(!product)return;activeCategory=product.category;bouquetBudget=0;renderBudgetControls();collectionProductFilter=[button.dataset.giftProduct];renderFilters();renderProducts();document.getElementById("ponuda")?.scrollIntoView({behavior:"smooth"});});
 const allButton=document.getElementById("giftHighlightsAll");
 if(allButton)allButton.onclick=()=>{activeCategory="Pokloni i gift box";bouquetBudget=0;renderBudgetControls();collectionProductFilter=null;renderFilters();renderProducts();document.getElementById("ponuda")?.scrollIntoView({behavior:"smooth"});};
}
function renderCollections(){
 const target=document.getElementById("seasonalCollections");if(!target)return;
 const now=new Date().toISOString(),visible=(collections||[]).filter(c=>c.active!==false&&(!c.startsAt||now>=c.startsAt)&&(!c.endsAt||now<=c.endsAt));
 target.innerHTML=visible.length?visible.map(c=>{const first=products.find(p=>p.id===(c.productIds||[])[0])||products[0];const image=c.image||first?.image||"";const title=lang()==="en"?(c.titleEn||c.title):c.title;const description=lang()==="en"?(c.descriptionEn||c.description||"Thoughtfully selected for special moments."):(c.description||"Odabrano s pažnjom za posebne trenutke.");return '<article class="collection-card" data-collection-card="'+esc(c.id)+'"><img src="'+esc(image)+'" alt="'+esc(title)+'" loading="lazy"><div><span class="eyebrow">'+esc(tr("specialCollection","POSEBNA KOLEKCIJA"))+'</span><h3>'+esc(title)+'</h3><p>'+esc(description)+'</p><button type="button" class="outline" data-collection="'+esc(c.id)+'">'+esc(tr("viewCollection","Pogledaj kolekciju"))+' ↗</button></div></article>';}).join(""):'<p class="empty">'+esc(tr("collectionEmpty","Nove sezonske kolekcije uskoro."))+'</p>';
 target.querySelectorAll("[data-collection]").forEach(button=>button.onclick=()=>{const collection=visible.find(c=>c.id===button.dataset.collection);if(!collection)return;bouquetBudget=0;renderBudgetControls();collectionProductFilter=Array.isArray(collection.productIds)?collection.productIds:null;activeCategory="Svi proizvodi";renderFilters();renderProducts();document.getElementById("ponuda")?.scrollIntoView({behavior:"smooth"});});
}
function renderReviews(){
 const target=document.getElementById("publicReviews");if(!target)return;
 const rows=(reviews||[]).filter(r=>r.approved===true).slice(0,8);
 target.innerHTML=rows.length?rows.map(r=>'<article class="review-card"><div class="review-stars">'+ "★".repeat(Math.max(1,Math.min(5,Number(r.rating)||5)))+'</div><p>'+esc(r.comment)+'</p><strong>'+esc(r.name)+'</strong><small>'+esc(productName(products.find(p=>p.id===r.productId))||tr("magnolijaCustomer","Kupac Magnolije"))+'</small>'+(r.photoUrl?'<a class="review-photo-link" href="'+esc(r.photoUrl)+'" target="_blank" rel="noopener"><img src="'+esc(r.photoUrl)+'" alt="Fotografija aranžmana kupca" loading="lazy"></a>':"")+'</article>').join(""):'<p class="empty">'+esc(tr("emptyReview","Prve recenzije naših kupaca pojavit će se ovdje."))+'</p>';
}
async function submitMarketingLead(event){
 event.preventDefault();const form=event.currentTarget,fd=new FormData(form),status=form.querySelector(".marketing-status"),kind=form.dataset.marketingKind;
 status.textContent=(lang()==="en"?"Sending your request…":"Šaljem upit…");const body=Object.fromEntries(fd.entries());body.kind=kind;body.consent=fd.get("consent")==="on";body.recurring=fd.get("recurring")==="on";
 try{const response=await fetch("/api/marketing-leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(result.error||"Upit nije poslan.");form.reset();status.textContent=result.message||"Hvala! Upit je zaprimljen.";}
 catch(error){status.textContent=error.message;}
}
async function submitReview(event){
 event.preventDefault();const form=event.currentTarget,status=document.getElementById("reviewStatus"),fd=new FormData(form);
 status.textContent=tr("sendingReview","Šaljem recenziju…");
 try{
  const file=fd.get("photo");let photo=null;
  if(file&&file.size){if(file.size>480*1024)throw new Error("Fotografija mora biti manja od 480 KB.");if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Odaberite JPG, PNG ili WEBP fotografiju.");const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(file);});photo={contentType:file.type,base64};}
  const response=await fetch("/api/reviews",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:fd.get("name"),productId:fd.get("productId"),rating:fd.get("rating"),comment:fd.get("comment"),photo})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Recenzija nije poslata.");form.reset();status.textContent=lang()==="en"?"Thank you! Your review has been received and will appear after approval.":(data.message||"Recenzija je zaprimljena.");}
 catch(error){status.textContent=error.message;}
}
async function submitOrder(){
 if(orderSending)return;
 if(!cart.length){alert(tr("emptyCartAlert","Vaša korpa je prazna."));return;}
 const byId=id=>document.getElementById(id);
 const name=byId("customerName").value.trim(),address=byId("customerAddress").value.trim(),city=byId("customerCity").value.trim(),phone=byId("customerPhone").value.trim(),dedication=byId("dedication").value.trim();
 if(!name||!address||!city||!phone){alert(tr("requiredFieldsAlert","Molimo unesite ime i prezime, ulicu i broj, grad dostave i broj telefona."));return;}
 const normalizedDeliveryCity=city.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs");
 if(!["tuzla","kalesija"].includes(normalizedDeliveryCity)){alert(lang()==="en"?"We currently deliver only in Tuzla and Kalesija. Please select one of these areas.":"Trenutno dostavljamo samo u Tuzli i Kalesiji. Molimo odaberite jedno od ova dva područja.");byId("customerCity").focus();return;}
 const emailInput=byId("customerEmail");
 if(emailInput?.value.trim()&&!emailInput.checkValidity()){emailInput.focus();emailInput.reportValidity();alert("Provjerite format e-mail adrese ili ostavite polje prazno.");return;}
 if(phone.replace(/\D/g,"").length<6){byId("customerPhone").focus();alert(tr("phoneValidation","Unesite ispravan broj telefona."));return;}
 if(commerce.deliveryEnabled!==false&&(!confirmedDelivery||confirmedDelivery.date!==byId("deliveryDate").value||!confirmedDelivery.ids.includes(byId("deliverySlot").value))){alert(tr("chooseDate","Odaberite datum i termin dostave."));return;}
 const paymentMethod=document.querySelector('input[name="paymentMethod"]:checked')?.value||"Pouzećem";
 if(!["Pouzećem","Virman"].includes(paymentMethod)){alert((lang()==="en"?"Choose cash on delivery or bank transfer.":"Odaberite pouzeće ili uplatu na račun."));return;}
 const items=cart.map(x=>({id:String(x.id),qty:x.qty,variantId:x.variantId||null,extras:x.extras||[]}));
 const button=byId("sendOrder"),status=byId("orderStatus");
 orderSending=true;button.disabled=true;button.textContent=(lang()==="en"?"Submitting your order…":"Šaljem narudžbu…");status.textContent=(lang()==="en"?"Checking availability, prices and delivery time…":"Provjeravam dostupnost, cijene i termin dostave…");status.classList.remove("success");
 const payload={language:lang(),expectedShipping:localDeliveryCampaign().price,name,phone,address,city,email:emailInput?.value.trim()||"",reviewConsent:!!emailInput?.value.trim()&&byId("reviewConsent")?.checked===true,dedication,items,deliveryDate:byId("deliveryDate")?.value||"",deliverySlot:byId("deliverySlot")?.value||"",senderAnonymous:byId("senderAnonymous")?.checked===true,recipientName:byId("recipientName")?.value.trim()||"",recipientPhone:byId("recipientPhone")?.value.trim()||"",giftMessage:byId("giftMessage")?.value.trim()||"",couponCode:appliedCoupon?.code||byId("couponCode")?.value.trim().toUpperCase()||"",paymentMethod,displayCurrency:prefs?.getCurrency?.()||"KM",checkoutRequestId:getCheckoutRequestId()};
 try{
  const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  const data=await response.json();if(!response.ok){if(response.status<500)clearCheckoutRequestId();if(data.code==="DELIVERY_HOURS")refreshDeliveryAvailability();if(data.code==="DELIVERY_PRICE_CHANGED"){try{settings=await loadStorefrontJSON("/api/storefront?resource=settings",8000);renderDeliveryPromo();updateCart();}catch{}}throw new Error(data.error||"Narudžbu nije moguće poslati.");}
  clearCheckoutRequestId();
  const totalText=data.total===null?(lang()==="en"?"To be confirmed":"Potvrđuje se"):money(data.total)+(prefs?.getCurrency?.()==="EUR"?" ("+moneyKM(data.total)+")":"");
  const confirmation=document.getElementById("orderConfirmation");
  const confirmationText=document.getElementById("orderConfirmationText");
  const confirmationNumber=document.getElementById("orderConfirmationNumber");
  const confirmationTotal=document.getElementById("orderConfirmationTotal");
  if(confirmationText)confirmationText.textContent=(lang()==="en"?"Your order has been received. Our team will review it and contact you to confirm delivery details.":"Narudžba je uspješno zaprimljena. Naš tim će je pregledati i kontaktirati vas radi potvrde detalja dostave.");
  setText("orderProcessingNotice",hoursMessage(data.processing));
  if(confirmationNumber)confirmationNumber.textContent=(lang()==="en"?"Order number: ":"Broj narudžbe: ")+data.id.slice(0,8).toUpperCase();
  if(confirmationTotal)confirmationTotal.textContent=(lang()==="en"?"Total: ":"Ukupno: ")+totalText;
  const bankBox=byId("bankConfirmation"),bank=data.bank;
  if(bankBox){
   setText("bankCopyStatus","");
   bankBox.hidden=!bank;
   if(bank){
    setText("bankBeneficiary",bank.beneficiary);setText("bankName",bank.bank);setText("bankAccount",bank.account);setText("bankAddress",bank.address);setText("bankReference","Narudžba "+bank.reference);
    setText("bankInstructionText",bank.amount===null?"Cijena na upit – ne uplaćujte dok cvjećara ne potvrdi iznos. / Do not transfer until we confirm the final price.":"Iznos za uplatu / Amount: "+Number(bank.amount).toFixed(2)+" KM (BAM).");
    byId("proofLink").href=bank.proofUrl;
   }else byId("proofLink").removeAttribute("href");
  }
  gaTrack("purchase",{transaction_id:String(data.id),currency:"BAM",...(Number.isFinite(Number(data.total))?{value:Number(data.total)}:{}),shipping:Number(data.shipping)||0,coupon:payload.couponCode||undefined,items:gaItems(items)});
  status.textContent=(lang()==="en"?"Order received: ":"Narudžba je zaprimljena: ")+data.id.slice(0,8).toUpperCase();
  status.classList.add("success");if(byId("reviewConsent"))byId("reviewConsent").checked=false;if(byId("senderAnonymous"))byId("senderAnonymous").checked=false;refreshAnonymousTrust();cart=[];appliedCoupon=null;saveCart();closeCart();
  if(confirmation&&!confirmation.open)confirmation.showModal();
  if(byId("couponStatus"))byId("couponStatus").textContent="";
 }catch(error){status.textContent=error.message;status.classList.remove("success");}
 finally{orderSending=false;button.disabled=false;button.textContent=(lang()==="en"?"Place order":"Pošalji narudžbu direktno cvjećari");}
}
document.addEventListener("click",event=>{const button=event.target.closest("#sendOrder");if(!button)return;event.preventDefault();submitOrder();});
document.querySelectorAll("[data-marketing-kind]").forEach(form=>form.addEventListener("submit",submitMarketingLead));
document.querySelectorAll('[data-marketing-kind="reminder"] input[name="date"],[data-marketing-kind="event"] input[name="date"]').forEach(input=>{input.min=new Date().toLocaleDateString("en-CA");});
document.getElementById("openCart")?.addEventListener("click",openCart);
document.getElementById("goToCheckout")?.addEventListener("click",()=>{gaTrack("begin_checkout",{currency:"BAM",value:currentSubtotal().subtotal,items:gaItems(cart)});setCheckoutStep("checkout");});
document.getElementById("backToCart")?.addEventListener("click",()=>setCheckoutStep("cart"));
function syncBankAccountPreview(){
 const preview=document.getElementById("bankAccountPreview");
 if(!preview)return;
 const chosen=document.querySelector('input[name="paymentMethod"]:checked')?.value==="Virman";
 const account=document.getElementById("bankPreviewAccount")?.textContent?.trim()||"";
 preview.hidden=!chosen||!/^\d{16}$/.test(account);
 if(preview.hidden)setText("bankPreviewCopyStatus","");
}
document.querySelectorAll('input[name="paymentMethod"]').forEach(input=>input.addEventListener("change",syncBankAccountPreview));
syncBankAccountPreview();
for(const [buttonId,valueId,statusId] of [["copyBankPreviewAccount","bankPreviewAccount","bankPreviewCopyStatus"],["copyBankAccount","bankAccount","bankCopyStatus"],["copyBankReference","bankReference","bankCopyStatus"]]){
 document.getElementById(buttonId)?.addEventListener("click",async()=>{
  const value=document.getElementById(valueId)?.textContent?.trim();
  if(!value)return;
  try{await navigator.clipboard.writeText(value);setText(statusId,lang()==="en"?"Copied.":"Kopirano.");}
  catch{setText(statusId,lang()==="en"?"Copy this value manually: "+value:"Ručno kopirajte ovaj podatak: "+value);}
 });
}
document.getElementById("orderConfirmationClose")?.addEventListener("click",()=>document.getElementById("orderConfirmation")?.close());
document.getElementById("closeCart")?.addEventListener("click",closeCart);
const cartDialog=document.getElementById("cartPanel");cartDialog?.addEventListener("click",event=>{if(event.target===cartDialog)closeCart();});cartDialog?.addEventListener("keydown",event=>{if(event.key==="Escape")closeCart();});
function refreshAnonymousTrust(){const note=document.getElementById("anonymousTrustNote");if(note)note.hidden=!document.getElementById("senderAnonymous")?.checked;}
document.getElementById("senderAnonymous")?.addEventListener("change",refreshAnonymousTrust);
refreshAnonymousTrust();
document.addEventListener("magnolija:preferences-change",()=>{if(!products.length)return;applyLanguage();renderBusinessHours();renderFilters();renderProducts();renderBouquetSpecials();renderCollections();renderReviews();setupReviews();updateCart();updateWishlistCount();refreshDeliveryAvailability();});
init();




