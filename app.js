let products=[],settings={},content={},categories=[],layout={},cart=(()=>{try{const value=JSON.parse(localStorage.getItem("magnolija-cart")||"[]");return Array.isArray(value)?value:[]}catch{return[]}})(),activeCategory="Svi proizvodi",sortMode="default",orderSending=false;
const money=n=>Number(n||0).toLocaleString("bs-BA")+" "+(settings.currency||"KM");
const txt=(key,fallback="")=>content[key]??fallback;
const setText=(id,value)=>{const el=document.getElementById(id);if(el&&value!==undefined&&value!==null)el.textContent=value;};
async function init(){
 try{
  const [p,s,c,cats,l]=await Promise.all(["products","settings","content","categories","layout"].map(k=>fetch("/api/storefront?resource="+k).then(r=>{if(!r.ok)throw Error("Učitavanje nije uspjelo: "+k);return r.json();})));
  products=p;settings=s;content=c;categories=Array.isArray(cats)?cats:[];layout=l||{};
  applyHomepageLayout(layout);
  const logo=document.querySelector(".brand img");if(logo&&settings.logo){logo.src=settings.logo;logo.alt=(settings.shopName||"Magnolija")+" logo";}
  ["shopName","footerShopName","copyrightName"].forEach(id=>setText(id,settings.shopName));
  setText("footerAddress",settings.address||"");setText("footerHours",settings.businessHours||"");
  setText("brandTagline",(settings.tagline||"").toLocaleUpperCase("bs-BA"));
  ["announcement","navProducts","navAbout","navDelivery","heroEyebrow","heroTitleFirst","heroTitleSecond","heroDescription","heroButton","heroNote","heroPhotoTag","introEyebrow","introTitleFirst","introTitleSecond","introText","productsEyebrow","productsTitle","productsSideText","deliveryEyebrow","deliveryTitleFirst","deliveryTitleSecond","deliveryText","deliveryButton","footerTagline","cartTitle","subtotalLabel","shippingLabel","grandTotalLabel","paymentHeading","codLabel","nameLabel","addressLabel","phoneLabel","dedicationLabel","checkoutNote"].forEach(k=>setText(k,txt(k)));
  const cartButton=document.getElementById("openCart");if(cartButton&&cartButton.firstChild)cartButton.firstChild.textContent=txt("cartButton","Korpa")+" ";
  setText("sendOrder",txt("sendOrderButton","Pošalji narudžbu putem WhatsAppa ↗"));
  const phone=document.getElementById("phoneLink");setText("phoneLink",settings.phone||"");phone.href="tel:"+(settings.phone||"").replace(/\s/g,"");
  const fb=document.getElementById("facebookLink");setText("facebookLink",txt("footerFacebookLabel","Facebook"));fb.href=settings.facebook||"#";
  const wa="https://wa.me/"+(settings.whatsapp||"38762149150");const waLink=document.getElementById("whatsappLink");setText("whatsappLink",txt("footerWhatsappLabel","WhatsApp"));waLink.href=wa;
  document.getElementById("deliveryButton").href=wa;
  const hero=document.getElementById("heroImage");if(hero&&content.heroImage)hero.src=content.heroImage;if(hero&&content.heroImageAlt)hero.alt=content.heroImageAlt;
  document.title=txt("seoTitle",settings.shopName||"Cvjećara Magnolija");const desc=document.getElementById("seoDescription");if(desc)desc.content=txt("seoDescription","");
  const sort=document.getElementById("productSort");if(sort){sort.options[0].text=txt("sortDefault","Preporučeno");sort.options[1].text=txt("sortPriceAsc","Cijena: niža prvo");sort.options[2].text=txt("sortPriceDesc","Cijena: viša prvo");sort.options[3].text=txt("sortName","Naziv A–Ž");sort.onchange=()=>{sortMode=sort.value;renderProducts();};}
  document.getElementById("customerName").placeholder=txt("namePlaceholder","Vaše ime");document.getElementById("customerAddress").placeholder=txt("addressPlaceholder","Ulica, broj, grad");document.getElementById("customerPhone").placeholder=txt("phonePlaceholder","Broj telefona");document.getElementById("dedication").placeholder=txt("dedicationPlaceholder","Napišite poruku…");
  document.getElementById("year").textContent=new Date().getFullYear();
  renderFilters();renderProducts();updateCart();document.getElementById("shipping").textContent=money(settings.shipping||0);
 }catch(e){console.error(e);document.getElementById("products").innerHTML="<p>Ponuda trenutno nije dostupna. Pokušajte ponovo kasnije.</p>";}
}
function applyHomepageLayout(config){
 const selectors={hero:".hero",intro:".intro",products:".products-section",banner:".banner"};
 const main=document.querySelector("main");
 if(main&&Array.isArray(config.order)){
  config.order.forEach(key=>{const el=main.querySelector(selectors[key]);if(el)main.appendChild(el);});
 }
 for(const [key,selector] of Object.entries(selectors)){
  const el=document.querySelector(selector);if(!el)continue;
  const section=config.sections?.[key]||{};
  el.hidden=section.visible===false;
  el.dataset.template=String(section.template||({hero:"split",intro:"centered",products:"grid-4",banner:"split"}[key]||""));
  if(/^#[0-9a-f]{6}$/i.test(section.background||""))el.style.backgroundColor=section.background;
  const top=Number(section.paddingTop),bottom=Number(section.paddingBottom);
  if(Number.isFinite(top)&&top>=0&&top<=200)el.style.paddingTop=top+"px";
  if(Number.isFinite(bottom)&&bottom>=0&&bottom<=220)el.style.paddingBottom=bottom+"px";
  if(["left","center","right"].includes(section.align))el.style.textAlign=section.align;
 }
}
function renderFilters(){
 const box=document.getElementById("categoryFilters");if(!box)return;
 const configured=(categories||[]).filter(c=>c.active!==false).sort((a,b)=>(Number(a.sortOrder)||999)-(Number(b.sortOrder)||999)).map(c=>c.name).filter(Boolean);
 const existing=products.filter(p=>p.available!==false).map(p=>p.category).filter(Boolean);
 const cats=[...new Set([...configured,...existing])];
 box.innerHTML=[txt("filterAll","Svi proizvodi"),...cats].map((cat,i)=>`<button class="filter-chip ${(activeCategory===cat||(i===0&&activeCategory==="Svi proizvodi"))?"active":""}" data-category="${esc(cat)}">${esc(cat)}</button>`).join("");
 box.querySelectorAll("button").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;renderFilters();renderProducts();});
}
function renderProducts(){
 let list=products.filter(p=>p.available!==false&&(activeCategory==="Svi proizvodi"||p.category===activeCategory));
 if(sortMode==="price-asc")list.sort((a,b)=>(Number(a.price)||0)-(Number(b.price)||0));
 if(sortMode==="price-desc")list.sort((a,b)=>(Number(b.price)||0)-(Number(a.price)||0));
 if(sortMode==="name")list.sort((a,b)=>(a.name||"").localeCompare(b.name||"","bs"));
 if(sortMode==="default")list.sort((a,b)=>(Number(a.sortOrder)||9999)-(Number(b.sortOrder)||9999)||(Number(b.featured)-Number(a.featured)));
 document.getElementById("products").innerHTML=list.length?list.map(p=>`<article class="product-card" data-product-id="${esc(p.id)}"><div class="product-image"><img src="${esc(p.image)}" alt="${esc(p.imageAlt||p.name)}" loading="lazy">${p.badge||p.featured?`<span class="product-badge">${esc(p.badge||txt("productFeaturedLabel","Izdvojeno"))}</span>`:""}</div><div class="product-info"><span class="product-category">${esc(p.category||"Cvjetni aranžman")}</span><h3>${esc(p.name)}</h3><p>${esc(p.description||"")}</p><div class="product-bottom"><span class="price">${Number(p.price)>0?money(p.price):txt("productPriceOnRequest","Cijena na upit")}</span><button class="add" onclick="addToCart('${esc(p.id)}')">${esc(txt("productAddButton","Dodaj u korpu +"))}</button></div></div></article>`).join(""):`<p class="empty">${esc(txt("noProductsText","Trenutno nema proizvoda u ovoj kategoriji."))}</p>`;
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function addToCart(id){let item=cart.find(x=>x.id===id);if(item)item.qty++;else cart.push({id,qty:1});saveCart();openCart();}
function saveCart(){localStorage.setItem("magnolija-cart",JSON.stringify(cart));updateCart();}
function updateCart(){
 document.getElementById("cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);
 let sum=0;const valid=cart.filter(x=>products.some(p=>p.id===x.id));
 document.getElementById("cartItems").innerHTML=valid.length?valid.map(x=>{let p=products.find(p=>p.id===x.id);sum+=Number(p.price||0)*x.qty;return `<div class="cart-row"><span>${esc(p.name)} × ${x.qty}<br><small>${Number(p.price)>0?money(Number(p.price)*x.qty):txt("productPriceOnRequest","Cijena na upit")}</small></span><button onclick="removeItem('${esc(x.id)}')">${esc(txt("removeItemLabel","Ukloni"))}</button></div>`}).join(""):`<div class="cart-empty"><strong>${esc(txt("cartEmptyTitle","Vaša korpa je prazna"))}</strong>${esc(txt("cartEmptyText","Dodajte neki od naših aranžmana i obradujte dragu osobu."))}</div>`;
 document.getElementById("subtotal").textContent=money(sum);
 const shipping=Number(settings.shipping)||10,free=Number(settings.freeShippingFrom)||0,ship=free>0&&sum>=free?0:shipping;
 document.getElementById("shipping").textContent=ship===0&&free>0?txt("freeShippingLabel","Besplatno"):money(ship);
 document.getElementById("grandTotal").textContent=valid.some(x=>Number(products.find(p=>p.id===x.id)?.price||0)<=0)?txt("priceToConfirmLabel","Cijena se potvrđuje"):money(sum+ship);
}
function removeItem(id){cart=cart.filter(x=>x.id!==id);saveCart();}
function openCart(){document.getElementById("cartPanel").classList.add("open");document.getElementById("overlay").classList.add("show");}
function closeCart(){document.getElementById("cartPanel").classList.remove("open");document.getElementById("overlay").classList.remove("show");}
document.getElementById("openCart").onclick=openCart;document.getElementById("closeCart").onclick=closeCart;document.getElementById("overlay").onclick=closeCart;
document.getElementById("sendOrder").onclick=()=>{
 if(!cart.length){alert(txt("emptyCartAlert","Vaša korpa je prazna."));return;}
 const name=document.getElementById("customerName").value.trim(),address=document.getElementById("customerAddress").value.trim(),phone=document.getElementById("customerPhone").value.trim(),dedication=document.getElementById("dedication").value.trim();
 if(!name||!address||!phone){alert(txt("requiredFieldsAlert","Molimo unesite ime i prezime, adresu i telefon."));return;}
 const valid=cart.filter(x=>products.some(p=>p.id===x.id));
 const subtotal=valid.reduce((n,x)=>{const p=products.find(p=>p.id===x.id);return n+Number(p?.price||0)*x.qty;},0);
 const unknownPrice=valid.some(x=>Number(products.find(p=>p.id===x.id)?.price||0)<=0);
 const free=Number(settings.freeShippingFrom)||0,shipping=free>0&&subtotal>=free?0:Number(settings.shipping)||10;
 const total=unknownPrice?txt("priceToConfirmLabel","Cijena se potvrđuje"):money(subtotal+shipping);
 const lines=valid.map(x=>{const p=products.find(p=>p.id===x.id);return `- ${p.name} × ${x.qty}: ${Number(p.price)>0?money(Number(p.price)*x.qty):txt("productPriceOnRequest","cijena na upit")}`;});
 const L=k=>txt(k,k);
 const msg=`${L("orderTitle")} – ${settings.shopName||"CVJEĆARA MAGNOLIJA"}\n\n${L("orderName")}: ${name}\n${L("orderAddress")}: ${address}\n${L("orderPhone")}: ${phone}\n\n${L("orderProducts")}:\n${lines.join("\n")}\n\n${L("orderShipping")}: ${shipping===0&&free>0?L("freeShippingLabel"):money(shipping)}\n${L("orderSubtotal")}: ${unknownPrice?L("priceToConfirmLabel"):money(subtotal)}\n${L("orderTotal")}: ${total}\n${L("orderPayment")}: ${L("orderPaymentMethod")}\n\n${L("orderDedication")}: ${dedication||L("orderNoDedication")}\n\n${L("orderConfirmation")}`;
 const payload={"form-name":"narudzbe","bot-field":"","ime":name,"telefon":phone,"adresa":address,"proizvodi":lines.join("\n"),"iznos-proizvoda":unknownPrice?txt("priceToConfirmLabel","Cijena se potvrđuje"):money(subtotal),"dostava":shipping===0&&free>0?txt("freeShippingLabel","Besplatno"):money(shipping),"ukupno":total,"nacin-placanja":txt("orderPaymentMethod","Pouzećem – gotovinom prilikom preuzimanja"),"posveta":dedication||txt("orderNoDedication","Nije navedena")};
 const status=document.getElementById("orderStatus");
 window.open("https://wa.me/"+(settings.whatsapp||"38762149150")+"?text="+encodeURIComponent(msg),"_blank","noopener");
 status.textContent=txt("orderSendingToAdmin","Šaljemo narudžbu i otvaramo WhatsApp. Pritisnite Pošalji u WhatsAppu.");
 status.classList.remove("success");
 fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,phone,address,dedication,items:valid,website:""})})
 .then(async response=>{const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Slanje narudžbe nije uspjelo.");status.textContent=txt("orderSavedMessage","Narudžba je evidentirana. WhatsApp je otvoren – pritisnite Pošalji.");status.classList.add("success");})
 .catch(error=>{console.error(error);status.textContent="Narudžbu pošaljite putem otvorenog WhatsApp razgovora. Evidentiranje na stranici trenutno nije uspjelo.";});
};
init();