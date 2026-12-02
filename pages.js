(() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
  const setText = (id, value) => { const el=$(id); if(el && value!==undefined && value!==null) el.textContent=value; };
  const prefs=window.MagnolijaPrefs;
  const isEnglish=()=>prefs?.getLanguage?.()==="en";
  const t=(key,fallback)=>prefs?.text(key,fallback)||fallback;
  const PAGE_EN={
    aboutTitle:"The Magnolija Story",
    aboutLead:"Flowers are our way of turning care, love and warm wishes into something beautiful you can give.",
    aboutStory:"At Cvjećara Magnolija, we believe every flower carries a story. That is why we prepare every bouquet and arrangement with care, attention to detail and the wish to make your gift bring a genuine smile.",
    aboutPromiseTitle:"Our promise",
    aboutPromise:"We carefully select our flowers, pay attention to every detail and strive to make each arrangement special. Have something particular in mind? Get in touch and we will be happy to create a gift together.",
    aboutValuesTitle:"What guides us",
    aboutValues:"Attention to detail · Friendly service · Flowers for every meaningful moment",
    deliveryTitle:"Flower delivery",
    deliveryLead:"Surprise someone special, even when you are not in the same city.",
    deliveryPriceTitle:"Delivery price",
    deliveryPriceText:"Standard delivery costs 10 KM. Any special conditions or different prices for a particular location are confirmed before the order is finalised.",
    deliveryAreaTitle:"Delivery area",
    deliveryAreaText:"Delivery throughout Bosnia and Herzegovina, subject to confirmation of availability and the preferred delivery time.",
    deliveryStepsTitle:"How to order",
    deliveryStepsText:"1. Choose your bouquet or arrangement. 2. Add it to your bag and enter the recipient's details. 3. Add a personal message if you wish. 4. Send your order via WhatsApp and wait for our confirmation.",
    deliveryNote:"Delivery is arranged after the order is confirmed. For urgent orders and special time requests, please contact us first.",
    termsTitle:"Terms of purchase",
    termsLead:"Important information before placing your order.",
    termsOrdersTitle:"Orders and confirmation",
    termsOrdersText:"An order submitted through the website is prepared as a WhatsApp message. It is considered accepted only after Cvjećara Magnolija confirms product availability, price and delivery time.",
    termsPaymentTitle:"Payment",
    termsPaymentText:"Payment is cash on delivery. Online card payments are not currently available.",
    termsDeliveryTitle:"Delivery and prices",
    termsDeliveryText:"Standard delivery costs 10 KM. The final amount and delivery time are confirmed before fulfilment. Photos are illustrative; due to seasonal flower availability, colours and some details may vary while we aim to maintain the overall look and value of each arrangement.",
    termsChangesTitle:"Changes and special requests",
    termsChangesText:"To change or cancel an order, please contact us by phone or WhatsApp as soon as possible. Changes depend on whether preparation or delivery has already begun.",
    termsContactTitle:"Contact",
    termsContactText:"For questions about orders, delivery or special requests, contact us on 062 149 150 or via WhatsApp.",
    galleryTitle:"Gallery",
    galleryLead:"A little inspiration from our floral world."
  };
  const replaceKM=value=>{
    if(!prefs||prefs.getCurrency()==="KM")return value;
    return String(value||"").replace(/(\d+(?:[.,]\d+)?)\s*KM/g,(match,amount)=>prefs.format(Number(String(amount).replace(",","."))||0));
  };

  async function read(resource) {
    const response = await fetch("/api/storefront?resource=" + encodeURIComponent(resource), { cache:"no-store" });
    if (!response.ok) throw new Error("Sadržaj nije dostupan.");
    return response.json();
  }

  function applyShared(settings, content) {
    setText("announcement", isEnglish()?(content.announcementEn||t("announcement","Carefully selected flowers · Delivery across Bosnia and Herzegovina")):(content.announcement||"Pažljivo odabrano cvijeće · Dostava širom Bosne i Hercegovine"));
    setText("shopName", settings.shopName || "Cvjećara Magnolija");
    setText("brandTagline", ((isEnglish()?(settings.taglineEn||settings.tagline):settings.tagline)||"").toLocaleUpperCase(isEnglish()?"en":"bs-BA"));
    setText("footerShopName", settings.shopName || "Cvjećara Magnolija");
    setText("footerTagline", isEnglish()?(settings.taglineEn||t("footerTagline","Flowers that speak for you.")): (settings.tagline||""));
    setText("footerAddress", settings.address || "");
    {setText("footerLegalName",settings.registeredBusinessName||"");setText("footerLegalOwner",settings.businessOwner||"");setText("footerLegalAddress",settings.businessAddress||settings.address||"");setText("footerLegalJib",settings.businessJib||"");const footerJibRow=$("footerJibRow");if(footerJibRow)footerJibRow.hidden=!settings.businessJib;const aboutJibRow=$("aboutJibRow");if(aboutJibRow)aboutJibRow.hidden=!settings.businessJib;
    const footerLegalEmail=$("footerEmailLink");if(footerLegalEmail){footerLegalEmail.textContent=settings.email||"";footerLegalEmail.href=settings.email?"mailto:"+settings.email:"#";footerLegalEmail.hidden=!settings.email;}
    const footerMaps=$("footerMapsLink");if(footerMaps){footerMaps.href=settings.mapsUrl||"#";footerMaps.hidden=!settings.mapsUrl;}
    const footerCompany=$("footerCompanyLink");if(footerCompany){footerCompany.href=settings.companyProfileUrl||"#";footerCompany.hidden=!settings.companyProfileUrl;}
    setText("aboutLegalName",settings.registeredBusinessName||"");setText("aboutLegalOwner",settings.businessOwner||"");setText("aboutLegalAddress",settings.businessAddress||settings.address||"");setText("aboutLegalJib",settings.businessJib||"");
    const aboutCompany=$("aboutCompanyLink");if(aboutCompany){aboutCompany.href=settings.companyProfileUrl||"#";aboutCompany.hidden=!settings.companyProfileUrl;}
    const aboutMaps=$("aboutMapsLink");if(aboutMaps){aboutMaps.href=settings.mapsUrl||"#";aboutMaps.hidden=!settings.mapsUrl;}}
    setText("footerLegalName",settings.registeredBusinessName||"");setText("footerLegalOwner",settings.businessOwner||"");setText("footerLegalAddress",settings.businessAddress||settings.address||"");setText("footerLegalJib",settings.businessJib||"");
    const legalEmail=$("footerEmailLink");if(legalEmail){legalEmail.textContent=settings.email||"";legalEmail.href=settings.email?"mailto:"+settings.email:"#";legalEmail.hidden=!settings.email;}
    const mapsLink=$("footerMapsLink");if(mapsLink){mapsLink.href=settings.mapsUrl||"#";mapsLink.hidden=!settings.mapsUrl;}
    const companyLink=$("footerCompanyLink");if(companyLink){companyLink.href=settings.companyProfileUrl||"#";companyLink.hidden=!settings.companyProfileUrl;}
    setText("aboutLegalName",settings.registeredBusinessName||"");setText("aboutLegalOwner",settings.businessOwner||"");setText("aboutLegalAddress",settings.businessAddress||settings.address||"");setText("aboutLegalJib",settings.businessJib||"");
    const aboutCompany=$("aboutCompanyLink");if(aboutCompany){aboutCompany.href=settings.companyProfileUrl||"#";aboutCompany.hidden=!settings.companyProfileUrl;}
    const aboutMaps=$("aboutMapsLink");if(aboutMaps){aboutMaps.href=settings.mapsUrl||"#";aboutMaps.hidden=!settings.mapsUrl;}
    setText("footerHours", settings.businessHours || "");
    setText("copyrightName", settings.shopName || "Cvjećara Magnolija");
    setText("year", new Date().getFullYear());
    const logo=$("brandLogo");
    if(logo && settings.logo){logo.src=settings.logo;logo.alt=(settings.shopName||"Magnolija")+" logo";}
    const phone=$("phoneLink");
    if(phone){phone.textContent=settings.phone||"";phone.href="tel:"+(settings.phone||"").replace(/\s/g,"");}
    const wa=$("whatsappLink");
    if(wa){wa.href="https://wa.me/"+(settings.whatsapp||"38762149150");}
    const contact=$("pageContact");
    if(contact)contact.href="https://wa.me/"+(settings.whatsapp||"38762149150");
    const deliveryContact=$("deliveryContact");
    if(deliveryContact)deliveryContact.href="https://wa.me/"+(settings.whatsapp||"38762149150");
    const facebook=$("facebookLink");
    if(facebook){facebook.href=settings.facebook||"#";facebook.hidden=!settings.facebook;}
    const instagram=$("instagramLink");
    if(instagram){instagram.href=settings.instagram||"#";instagram.hidden=!settings.instagram;}
    const tiktok=$("tiktokLink");
    if(tiktok){tiktok.href=settings.tiktok||"#";tiktok.hidden=!settings.tiktok;}
    setText("navProducts",isEnglish()?(content.navProductsEn||t("navProducts","Shop")):(content.navProducts||"Ponuda"));
    setText("navAbout",isEnglish()?(content.navAboutEn||t("navAbout","Our story")):(content.navAbout||"O nama"));
    setText("navDelivery",isEnglish()?(content.navDeliveryEn||t("navDelivery","Delivery")):(content.navDelivery||"Dostava"));
    setText("navGallery",t("navGallery","Galerija"));
    setText("footerTagline",isEnglish()?(settings.taglineEn||t("footerTagline","Flowers that speak for you.")):settings.tagline||"");
    setText("pageContact",t("contactButton","Kontaktirajte nas"));
    setText("footerAbout",t("footerAbout","O nama"));setText("footerDelivery",t("footerDelivery","Dostava"));
    setText("footerTerms",t("footerTerms","Uslovi kupovine"));setText("footerGallery",t("footerGallery","Galerija"));
    setText("analyticsDisclosure",t("analyticsDisclosure",$("analyticsDisclosure")?.textContent||""));
    setText("pageNoteAbout",t("pageNoteAbout","Svaki aranžman pripremamo pažljivo, uz želju da svaki poseban trenutak učinimo još ljepšim."));
    setText("termsPrivacyNote",isEnglish()?"Visit statistics use a random session identifier in browser memory. No advertising cookies or IP addresses are stored in the analytics database. Order data is handled separately for order processing.":$("termsPrivacyNote")?.textContent||"");
  }

  function applyPage(pages, page, settings={}) {
    const mappings = {
      about: ["aboutTitle","aboutLead","aboutStory","aboutPromiseTitle","aboutPromise","aboutValuesTitle","aboutValues"],
      delivery: ["deliveryTitle","deliveryLead","deliveryPriceTitle","deliveryPriceText","deliveryAreaTitle","deliveryAreaText","deliveryStepsTitle","deliveryStepsText","deliveryNote"],
      terms: ["termsTitle","termsLead","termsOrdersTitle","termsOrdersText","termsPaymentTitle","termsPaymentText","termsDeliveryTitle","termsDeliveryText","termsChangesTitle","termsChangesText","termsContactTitle","termsContactText"],
      gallery: ["galleryTitle","galleryLead"]
    };
    (mappings[page]||[]).forEach(key=>{
      const english=isEnglish();
      const value=english?(pages[key+"En"]||PAGE_EN[key]||pages[key]||""):(pages[key]||"");
      setText(key,replaceKM(value));
    });
    if(page==="delivery"||page==="terms"){
      const localFee=Number(settings.deliveryPriceTuzla??7),otherFee=Number(settings.deliveryPriceOther??15);
      const feeText=isEnglish()
        ? "Fast-post delivery with cash on delivery: "+localFee+" KM to Tuzla and Kalesija, and "+otherFee+" KM to all other cities in Bosnia and Herzegovina."
        : "Dostava brzom poštom uz plaćanje pouzećem: Tuzla i Kalesija 7 KM, a svi ostali gradovi u Bosni i Hercegovini 15 KM.";
      if(page==="delivery")setText("deliveryPriceText",feeText);
      if(page==="terms")setText("termsDeliveryText",feeText+" Iznos dostave prikazuje se u završnom obračunu narudžbe.");
    }
    if(page==="about")setText("aboutStoryHeading",isEnglish()?"Our story":"Naša priča");
    setText("pageWelcome",t("pageWelcome","DOBRO DOŠLI U MAGNOLIJU"));
    setText("deliveryPageEyebrow",t("deliveryPageEyebrow","OD NAS DO VAMA DRAGIH OSOBA"));
    setText("deliveryPriceHeading",isEnglish()?"Delivery price":"Cijena dostave");
    setText("deliveryAreaHeading",isEnglish()?"Delivery area":"Područje dostave");
    setText("deliveryStepsHeading",isEnglish()?"How to order":"Kako naručiti");
    setText("termsEyebrow",t("termsEyebrow","VAŽNE INFORMACIJE"));
    setText("termsOrdersHeading",isEnglish()?"Orders and confirmation":"Narudžbe i potvrda");
    setText("termsPaymentHeading",isEnglish()?"Payment":"Plaćanje");
    setText("termsDeliveryHeading",isEnglish()?"Delivery and prices":"Dostava i cijene");
    setText("termsChangesHeading",isEnglish()?"Changes and special requests":"Izmjene i posebni zahtjevi");
    setText("termsContactHeading",isEnglish()?"Contact":"Kontakt");
    setText("galleryEyebrow",t("galleryEyebrow","INSPIRACIJA IZ NAŠEG CVJETNOG SVIJETA"));
    const titleKey=page==="about"?"aboutTitle":page==="delivery"?"deliveryTitle":page==="terms"?"termsTitle":"galleryTitle";
    const title=isEnglish()?(pages[titleKey+"En"]||PAGE_EN[titleKey]||pages[titleKey]||"Cvjećara Magnolija"):(pages[titleKey]||"Cvjećara Magnolija");
    document.title=title+" | Cvjećara Magnolija";
  }

  function renderGallery(items) {
    const target=$("galleryGrid");
    if(!target)return;
    const visible=(Array.isArray(items)?items:[]).filter(item=>item.available!==false).sort((a,b)=>(Number(a.sortOrder)||999)-(Number(b.sortOrder)||999));
    target.innerHTML=visible.length?visible.map(item=>'<figure class="gallery-card"><img src="'+esc(item.image||"")+'" alt="'+esc(item.alt||item.caption||"Cvjetni aranžman Cvjećare Magnolija")+'" loading="lazy">'+(item.caption?'<figcaption>'+esc(item.caption)+'</figcaption>':'')+'</figure>').join(""):'<div class="empty">Galerija će uskoro biti dopunjena novim fotografijama.</div>';
  }

  async function init() {
    try {
      const page=document.body.dataset.page||"about";
      const [settings,content,pages]=await Promise.all([read("settings"),read("content"),read("pages")]);
      applyShared(settings,content);
      applyPage(pages,page,settings);
      if(page==="gallery")renderGallery(await read("gallery"));
    } catch(error) {
      console.error("Magnolija page content",error);
      const target=$("pageLoadError");
      if(target)target.textContent="Sadržaj trenutno nije moguće učitati. Pokušajte ponovo kasnije.";
    }
  }
  document.addEventListener("magnolija:preferences-change",async()=>{
    try{
      const [settings,content,pages]=await Promise.all([read("settings"),read("content"),read("pages")]);
      applyShared(settings,content);applyPage(pages,document.body.dataset.page||"about",settings);
      if((document.body.dataset.page||"")==="gallery")renderGallery(await read("gallery"));
    }catch(error){console.error("Magnolija page preferences",error);}
  });
  init();
})();