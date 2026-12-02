(() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
  const setText = (id, value) => { const el=$(id); if(el && value!==undefined && value!==null) el.textContent=value; };

  async function read(resource) {
    const response = await fetch("/api/storefront?resource=" + encodeURIComponent(resource), { cache:"no-store" });
    if (!response.ok) throw new Error("Sadržaj nije dostupan.");
    return response.json();
  }

  function applyShared(settings, content) {
    setText("announcement", content.announcement || "Pažljivo odabrano cvijeće · Dostava širom Bosne i Hercegovine");
    setText("shopName", settings.shopName || "Cvjećara Magnolija");
    setText("brandTagline", (settings.tagline || "").toLocaleUpperCase("bs-BA"));
    setText("footerShopName", settings.shopName || "Cvjećara Magnolija");
    setText("footerTagline", settings.tagline || "");
    setText("footerAddress", settings.address || "");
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
    setText("navProducts",content.navProducts||"Ponuda");
    setText("navAbout",content.navAbout||"O nama");
    setText("navDelivery",content.navDelivery||"Dostava");
  }

  function applyPage(pages, page) {
    const mappings = {
      about: ["aboutTitle","aboutLead","aboutStory","aboutPromiseTitle","aboutPromise","aboutValuesTitle","aboutValues"],
      delivery: ["deliveryTitle","deliveryLead","deliveryPriceTitle","deliveryPriceText","deliveryAreaTitle","deliveryAreaText","deliveryStepsTitle","deliveryStepsText","deliveryNote"],
      terms: ["termsTitle","termsLead","termsOrdersTitle","termsOrdersText","termsPaymentTitle","termsPaymentText","termsDeliveryTitle","termsDeliveryText","termsChangesTitle","termsChangesText","termsContactTitle","termsContactText"],
      gallery: ["galleryTitle","galleryLead"]
    };
    (mappings[page]||[]).forEach(key=>setText(key,pages[key]||""));
    const titleKey=page==="about"?"aboutTitle":page==="delivery"?"deliveryTitle":page==="terms"?"termsTitle":"galleryTitle";
    const title=pages[titleKey]||"Cvjećara Magnolija";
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
      applyPage(pages,page);
      if(page==="gallery")renderGallery(await read("gallery"));
    } catch(error) {
      console.error("Magnolija page content",error);
      const target=$("pageLoadError");
      if(target)target.textContent="Sadržaj trenutno nije moguće učitati. Pokušajte ponovo kasnije.";
    }
  }
  init();
})();