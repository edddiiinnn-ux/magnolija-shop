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
    deliveryLead:"Send flowers to someone special in Tuzla or Kalesija. Our local delivery service is focused on these two areas.",
    deliveryPriceTitle:"Delivery price",
    deliveryPriceText:"Delivery is currently available only in Tuzla and Kalesija. The delivery fee is 7 KM. We confirm the address and delivery time before fulfilment.",
    deliveryAreaTitle:"Delivery area",
    deliveryAreaText:"We currently deliver only within the areas of Tuzla and Kalesija. Delivery to other cities and municipalities in Bosnia and Herzegovina is not available at this time.",
    deliveryStepsTitle:"How to order",
    deliveryStepsText:"1. Choose your bouquet or arrangement. 2. Add it to your bag and enter the delivery details. 3. Select a delivery date and time slot, and add a personal message if you wish. 4. Submit your order on the website. It is automatically recorded in the Magnolija system and appears in the admin portal — WhatsApp is not required.",
    deliveryNote:"Delivery is arranged only in Tuzla and Kalesija after the order is confirmed. For urgent orders and special time requests, please contact us first.",
    termsTitle:"Terms of purchase",
    termsLead:"Important information before placing your order.",
    termsOrdersTitle:"Orders and confirmation",
    termsOrdersText:"An order submitted through the web shop is automatically recorded in the Cvjećara Magnolija system and appears in the admin portal. It is considered confirmed only after the team checks product availability, price and delivery time and contacts the customer.",
    termsPaymentTitle:"Payment",
    termsPaymentText:"Payment is cash on delivery or bank transfer. Online card payments are not currently available.",
    termsDeliveryTitle:"Delivery and prices",
    termsDeliveryText:"Delivery is currently available only in Tuzla and Kalesija. The delivery fee is 7 KM. Delivery to other cities and municipalities is not available at this time. Photos are illustrative; due to seasonal flower availability, colours and some details may vary while we aim to maintain the overall look and value of each arrangement.",
    termsChangesTitle:"Changes and special requests",
    termsChangesText:"To change or cancel an order, please contact us by phone or WhatsApp as soon as possible. Changes depend on whether preparation or delivery has already begun.",
    termsContactTitle:"Contact",
    termsContactText:"For questions about orders, delivery or special requests, contact us on 062 149 150 or via WhatsApp.",
    galleryTitle:"Gallery",
    galleryLead:"A little inspiration from our floral world.",
    servicesTitle:"Decoration services",
    servicesLead:"Thoughtful floral styling for weddings, celebrations and special occasions."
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
    setText("announcement", isEnglish()?(content.announcementEn||t("announcement","Carefully selected flowers · Delivery in Tuzla and Kalesija")):(content.announcement||"Pažljivo odabrano cvijeće · Dostava u Tuzli i Kalesiji"));
    setText("shopName", settings.shopName || "Cvjećara Magnolija");
    setText("brandTagline", ((isEnglish()?(settings.taglineEn||settings.tagline):settings.tagline)||"").toLocaleUpperCase(isEnglish()?"en":"bs-BA"));
    setText("footerShopName", settings.shopName || "Cvjećara Magnolija");
    setText("footerTagline", isEnglish()?(settings.taglineEn||t("footerTagline","Flowers that speak for you.")): (settings.tagline||""));
    setText("footerAddress", settings.address || "");
    setText("footerLegalName",settings.registeredBusinessName||"");
    setText("footerLegalAddress",settings.businessAddress||settings.address||"");
    const footerMaps=$("footerMapsLink");if(footerMaps){footerMaps.href=settings.mapsUrl||"#";footerMaps.hidden=!settings.mapsUrl;}
    const footerCompany=$("footerCompanyLink");if(footerCompany){footerCompany.href=settings.companyProfileUrl||"#";footerCompany.hidden=!settings.companyProfileUrl;}
    setText("aboutLegalName",settings.registeredBusinessName||"");
    setText("aboutLegalOwner",settings.businessOwner||"");
    setText("aboutLegalAddress",settings.businessAddress||settings.address||"");
    setText("aboutLegalJib",settings.businessJib||"");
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
    if(facebook){facebook.href=settings.facebook||"https://www.facebook.com/p/Cvjecara-Magnolija-61589730171277/";facebook.hidden=false;}
    const instagram=$("instagramLink");
    if(instagram){instagram.href=settings.instagram||"https://www.instagram.com/cvjecara.magnolija/";instagram.hidden=false;}
    const followLabel=$("galleryFollowLabel");if(followLabel)followLabel.textContent=isEnglish()?"Follow our latest floral creations:":"Pratite naše najnovije bukete i aranžmane:";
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
      gallery: ["galleryTitle","galleryLead"],
      services: ["servicesTitle","servicesLead"]
    };
    (mappings[page]||[]).forEach(key=>{
      const english=isEnglish();
      const value=english?(pages[key+"En"]||PAGE_EN[key]||pages[key]||""):(pages[key]||"");
      setText(key,replaceKM(value));
    });
    if(page==="delivery"||page==="terms"){
      const localFee=Number(settings.deliveryPriceTuzla??7);
      const campaign=settings.deliveryCampaign,expiry=campaign?.endDate?new Date(campaign.endDate+"T00:00:00Z"):null;if(expiry)expiry.setUTCDate(expiry.getUTCDate()-1);
      const until=expiry?(isEnglish()?expiry.getUTCDate()+"/"+(expiry.getUTCMonth()+1)+"/"+expiry.getUTCFullYear():expiry.getUTCDate()+"."+(expiry.getUTCMonth()+1)+"."+expiry.getUTCFullYear()+"."):"";
      const feeText=campaign?.active?(isEnglish()?"Limited-time offer: delivery "+localFee+" KM in Tuzla and Kalesija through "+until+". Save "+campaign.savings+" KM — automatically applied.":"Akcijski period: dostava "+localFee+" KM u Tuzli i Kalesiji do "+until+" Ušteda "+campaign.savings+" KM — automatski u korpi."):isEnglish()
        ? "Delivery is currently available only in Tuzla and Kalesija. The delivery fee is "+localFee+" KM. We confirm the address and delivery time before fulfilment."
        : "Dostava je trenutno dostupna samo u Tuzli i Kalesiji. Cijena dostave iznosi "+localFee+" KM. Adresu i termin potvrđujemo prije realizacije.";
      if(page==="delivery"){setText("deliveryPriceText",feeText);setText("deliveryPaymentNote",isEnglish()?"Pay cash on delivery or by bank transfer with the unique order reference. For transfers from abroad, contact us for confirmed payment instructions.":"Plaćanje je moguće pouzećem ili uplatom na poslovni račun uz jedinstvenu referencu narudžbe. Za uplate iz inostranstva kontaktirajte nas radi potvrđenih instrukcija.");}
      if(page==="terms"){setText("termsDeliveryText",feeText+(isEnglish()?" The delivery fee is shown at checkout.":" Iznos dostave prikazuje se u završnom obračunu narudžbe."));setText("termsPaymentText",isEnglish()?"Payment is cash on delivery or bank transfer. Card payment is unavailable.":"Plaćanje je moguće pouzećem ili uplatom na poslovni račun. Online kartično plaćanje trenutno nije dostupno.");}
    }
    if(page==="about")setText("aboutStoryHeading",isEnglish()?"Our story":"Naša priča");
    setText("pageWelcome",t("pageWelcome","DOBRO DOŠLI U MAGNOLIJU"));
    setText("deliveryPageEyebrow",t("deliveryPageEyebrow","OD NAS DO VAMA DRAGIH OSOBA"));
    setText("deliveryPriceHeading",isEnglish()?"Delivery price":"Cijena dostave");
    setText("deliveryAreaHeading",isEnglish()?"Delivery area":"Područje dostave");
    setText("deliveryStepsHeading",isEnglish()?"How to order":"Kako naručiti");
    setText("deliveryContact",isEnglish()?"Contact us ↗":"Kontaktirajte nas ↗");
    const steps=$("deliveryStepsText")?.nextElementSibling;
    if(steps&&steps.tagName==="P")steps.textContent=isEnglish()?"Before submitting, check the recipient’s name, address and phone number. Your order is confirmed after Magnolija verifies availability, price and delivery time.":"Prije slanja provjerite ime primaoca, adresu i broj telefona. Narudžba se smatra potvrđenom nakon što Magnolija provjeri dostupnost proizvoda, cijenu i termin dostave.";
    setText("termsEyebrow",t("termsEyebrow","VAŽNE INFORMACIJE"));
    setText("termsOrdersHeading",isEnglish()?"Orders and confirmation":"Narudžbe i potvrda");
    setText("termsPaymentHeading",isEnglish()?"Payment":"Plaćanje");
    setText("termsDeliveryHeading",isEnglish()?"Delivery and prices":"Dostava i cijene");
    setText("termsChangesHeading",isEnglish()?"Changes and special requests":"Izmjene i posebni zahtjevi");
    setText("termsContactHeading",isEnglish()?"Contact":"Kontakt");
    setText("galleryEyebrow",t("galleryEyebrow","INSPIRACIJA IZ NAŠEG CVJETNOG SVIJETA"));
    const titleKey=page==="about"?"aboutTitle":page==="delivery"?"deliveryTitle":page==="terms"?"termsTitle":page==="services"?"servicesTitle":"galleryTitle";
    const title=isEnglish()?(pages[titleKey+"En"]||PAGE_EN[titleKey]||pages[titleKey]||"Cvjećara Magnolija"):(pages[titleKey]||"Cvjećara Magnolija");
    const seoTitles={about:"Cvjećara Magnolija Tuzla | O nama",delivery:"Dostava cvijeća Tuzla i Kalesija | Magnolija",gallery:"Galerija buketa i cvijeća | Magnolija Tuzla",services:"Cvjetne dekoracije događaja | Magnolija Tuzla",terms:"Uslovi kupovine i dostave | Magnolija"};
    const englishTitles={about:"About Magnolija Florist in Tuzla",delivery:"Flower delivery in Tuzla and Kalesija | Magnolija",gallery:"Flower and bouquet gallery | Magnolija Tuzla",services:"Floral event decorations | Magnolija Tuzla",terms:"Purchase and delivery terms | Magnolija"};
    document.documentElement.lang=isEnglish()?"en":"bs";
    document.title=(isEnglish()?englishTitles[page]:seoTitles[page])||title+" | Cvjećara Magnolija";
  }

  function renderGallery(items) {
    const target=$("galleryGrid");
    if(!target)return;
    const visible=(Array.isArray(items)?items:[]).filter(item=>item.available!==false).sort((a,b)=>(Number(a.sortOrder)||999)-(Number(b.sortOrder)||999));
    target.innerHTML=visible.length?visible.map(item=>'<figure class="gallery-card"><img src="'+esc(item.image||"")+'" alt="'+esc(item.alt||item.caption||"Cvjetni aranžman Cvjećare Magnolija")+'" loading="lazy">'+(item.caption?'<figcaption>'+esc(item.caption)+'</figcaption>':'')+'</figure>').join(""):'<div class="empty">'+(isEnglish()?"New photographs will be added to the gallery soon.":"Galerija će uskoro biti dopunjena novim fotografijama.")+'</div>';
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
      if(target)target.textContent=isEnglish()?"Content is currently unavailable. Please try again later.":"Sadržaj trenutno nije moguće učitati. Pokušajte ponovo kasnije.";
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

