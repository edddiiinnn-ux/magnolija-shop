import {safeHours,validateHours,slotRange} from "../assets/business-hours.js?v=hours-1";
import { resourceVersionHeaders, captureResourceVersions } from "./resource-versions.js?v=20261206-resource-cas-40";
(() => {
  const $ = id => document.getElementById(id);
  const tokenStore = window.MagnoliaNative ? localStorage : sessionStorage;
  const token = () => tokenStore.getItem("magnolija-admin-token") || "";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const safeMediaUrl = value => { try { const url=new URL(String(value||""),window.location.origin); return url.protocol==="https:"||url.origin===window.location.origin?url.href:""; } catch { return ""; } };
  const money = value => Number(value || 0).toLocaleString("bs-BA",{maximumFractionDigits:2}) + " KM";
  const today = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const localDateTime = value => value ? new Date(value).toLocaleString("bs-BA") : "—";
  const status = (message, error=false) => {
    const node=$("status"); if(!node)return;
    node.textContent=message; node.className="status show"+(error?" error":"");
  };
  async function api(resource, method="GET", body=null) {
    const response=await fetch("/api/admin?resource="+encodeURIComponent(resource),{
      method,headers:{"Content-Type":"application/json",...(token()?{Authorization:"Bearer "+token()}:{ }),...resourceVersionHeaders(resource,method,"commerce")},
      body:body===null?undefined:JSON.stringify(body),credentials:"include",cache:"no-store"
    });
    captureResourceVersions(resource,response,method,"commerce",["coupons","collections","reviews","marketingLeads","commerce"]);
    const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
    if(!response.ok)throw new Error(data.error||"Greška "+response.status);
    return data;
  }
  const asDate = value => value ? value+"T00:00:00.000Z" : "";
  const slug = value => String(value||"").toLocaleLowerCase("bs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "stavka";
  let products=[],orders=[],commerce={},coupons=[],collections=[],reviews=[],marketingLeads=[],editingCouponId=null,editingCollectionId=null;

  async function loadCommon(){
    const snapshot=window.MagnoliaAdminGetSnapshot?.();
    const shared=snapshot?.resources;
    if(shared&&Array.isArray(shared.products)){
      products=shared.products;
      orders=Array.isArray(snapshot.orders)?snapshot.orders:[];
      commerce=shared.commerce||{};
      coupons=Array.isArray(shared.coupons)?shared.coupons:[];
      collections=Array.isArray(shared.collections)?shared.collections:[];
      reviews=Array.isArray(shared.reviews)?shared.reviews:[];
      marketingLeads=Array.isArray(shared.marketingLeads)?shared.marketingLeads:[];
      return;
    }
    const bootstrap=await api("bootstrap");
    const data=bootstrap.resources||{};
    products=Array.isArray(data.products)?data.products:[];
    orders=Array.isArray(bootstrap.orders)?bootstrap.orders:[];
    commerce=data.commerce||{};
    coupons=Array.isArray(data.coupons)?data.coupons:[];
    collections=Array.isArray(data.collections)?data.collections:[];
    reviews=Array.isArray(data.reviews)?data.reviews:[];
    marketingLeads=Array.isArray(data.marketingLeads)?data.marketingLeads:[];
  }
  async function ensureCommon(){
    if(commonLoaded)return;
    if(commonPromise)return commonPromise;
    commonPromise=loadCommon().then(()=>{commonLoaded=true;}).finally(()=>{commonPromise=null;});
    return commonPromise;
  }
  function attachTabs(){
    document.querySelector('[data-tab="orders"]')?.addEventListener("click",installOrderMessageObserver);
    ["calendar","customers","marketing","reviews","commerce"].forEach(tab=>{
      document.querySelector('[data-tab="'+tab+'"]')?.addEventListener("click",()=>loadPanel(tab).catch(error=>status(error.message,true)));
    });
    $("refreshCalendar")?.addEventListener("click",()=>loadCalendar().catch(e=>status(e.message,true)));
    $("refreshCustomers")?.addEventListener("click",()=>loadCustomers().catch(e=>status(e.message,true)));
    $("refreshReviews")?.addEventListener("click",()=>loadReviews().catch(e=>status(e.message,true)));
    $("calendarDate")?.addEventListener("change",()=>renderCalendar());
    $("customerSearch")?.addEventListener("input",renderCustomers);
    $("exportCustomers")?.addEventListener("click",exportCustomers);
    $("couponForm")?.addEventListener("submit",saveCoupon);
    $("couponCancel")?.addEventListener("click",resetCouponForm);
    $("collectionForm")?.addEventListener("submit",saveCollection);
    $("collectionCancel")?.addEventListener("click",resetCollectionForm);
    $("commerceSettingsForm")?.addEventListener("submit",saveCommerceSettings);
  }
  async function loadPanel(tab){
    await ensureCommon();
    if(tab==="calendar")renderCalendar();
    if(tab==="customers")renderCustomers();
    if(tab==="marketing"){populateCollectionProducts();renderCoupons();renderCollections();renderMarketingLeads();}
    if(tab==="reviews")renderReviews();
    if(tab==="commerce")renderCommerceSettings();
  }
  async function loadCalendar(){
    await ensureCommon();
    if($("calendarDate")&&!$("calendarDate").value)$("calendarDate").value=today();
    renderCalendar();
  }
  function orderWhatsapp(order){
    const phone=String(order.customer?.phone||"").replace(/\D/g,"");
    if(!phone)return "";
    const text="Poštovani/a "+(order.customer?.name||"")+", javljamo Vam informacije o narudžbi #"+order.id.slice(0,8).toUpperCase()+". Trenutni status: "+order.status+". Hvala što kupujete u Cvjećari Magnolija.";
    return "https://wa.me/"+phone+"?text="+encodeURIComponent(text);
  }
  function renderCalendar(){
    const target=$("deliveryCalendar");if(!target)return;
    const date=$("calendarDate")?.value||today(),slots=Array.isArray(commerce.slots)?commerce.slots.filter(x=>x.active!==false):[];
    const scheduled=orders.filter(o=>o.customer?.delivery?.date===date&&o.status!=="Otkazano");
    const capacity=Math.max(1,Number(commerce.maxOrdersPerSlot)||4);
    if($("calendarSummary"))$("calendarSummary").textContent=scheduled.length+" aktivnih dostava · kapacitet "+capacity+" po terminu";
    if(!slots.length){target.innerHTML='<div class="empty">Nema definisanih termina. Dodajte ih u kartici Postavke prodaje.</div>';return;}
    target.innerHTML=slots.map(slot=>{
      const matches=scheduled.filter(o=>o.customer?.delivery?.slotId===slot.id);
      const full=matches.length>=capacity;
      return '<article class="calendar-slot"><div class="calendar-slot-head"><div><h3>'+esc(slot.label)+'</h3><span>'+matches.length+' / '+capacity+' narudžbi</span></div><strong class="'+(full?"slot-full":"slot-open")+'">'+(full?"POPUNJENO":"RASPOLOŽIVO")+'</strong></div><div class="slot-capacity"><i style="width:'+Math.min(100,matches.length/capacity*100)+'%"></i></div>'+(matches.length?matches.map(o=>'<div class="calendar-order"><div><strong>#'+esc(o.id.slice(0,8).toUpperCase())+' · '+esc(o.customer?.name||"Kupac")+'</strong><small>'+esc(o.customer?.phone||"")+" · "+esc(o.customer?.address||"")+'</small><small>'+esc((o.items||[]).map(i=>i.name+" × "+i.qty).join(", "))+'</small><small>Status: '+esc(o.status)+(o.customer?.gift?.anonymous?" · Anonimni pošiljalac":"")+'</small></div><div>'+((orderWhatsapp(o))?'<a class="small-btn" href="'+esc(orderWhatsapp(o))+'" target="_blank" rel="noopener">WhatsApp kupcu</a>':"")+'</div></div>').join(""):'<p class="calendar-empty">Nema narudžbi za ovaj termin.</p>')+'</article>';
    }).join("");
    const knownSlotIds=new Set(slots.map(slot=>slot.id));
    const unassigned=scheduled.filter(order=>!knownSlotIds.has(order.customer?.delivery?.slotId));
    if(unassigned.length){
      const rows=unassigned.map(order=>'<div class="calendar-order"><div><strong>#'+esc(String(order.id||"").slice(0,8).toUpperCase())+' · '+esc(order.customer?.name||"Kupac")+'</strong><small>'+esc(order.customer?.phone||"")+' · '+esc(order.customer?.address||"")+'</small><small>Status: '+esc(order.status)+' · Termin: '+esc(order.customer?.delivery?.slotId||"nije odabran")+'</small></div></div>').join("");
      target.insertAdjacentHTML("beforeend",'<article class="calendar-slot"><div class="calendar-slot-head"><div><h3>Neraspoređene dostave</h3><span>'+unassigned.length+' narudžbi bez prepoznatog termina</span></div><strong class="slot-full">PROVJERITI</strong></div>'+rows+'</article>');
    }
  }
  async function loadCustomers(){await loadCommon();renderCustomers();}
  function customerRows(){
    const rate=Math.max(0,Number(commerce.loyaltyPointsPer10)||1),groups=new Map();
    for(const order of orders){
      const phone=String(order.customer?.phone||"").replace(/\D/g,""),email=String(order.customer?.email||"").trim().toLocaleLowerCase("bs");
      const key=phone||email||("order:"+order.id);
      if(!groups.has(key))groups.set(key,{name:order.customer?.name||"Kupac",phone:order.customer?.phone||"",email:order.customer?.email||"",city:order.customer?.city||"",orders:[],spent:0,points:0,lastOrder:""});
      const customer=groups.get(key);customer.orders.push(order);
      if(!customer.email&&order.customer?.email)customer.email=order.customer.email;
      if(!customer.city&&order.customer?.city)customer.city=order.customer.city;
      if(order.status==="Završeno"&&Number.isFinite(Number(order.total))){customer.spent+=Number(order.total);customer.points+=Math.max(0,Number(order.customer?.loyaltyPointsPending??(Math.floor(Number(order.total)/10)*rate))||0);}
    }
    return [...groups.values()].map(c=>{c.orders.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));c.lastOrder=c.orders[0]?.createdAt||"";c.completed=c.orders.filter(o=>o.status==="Završeno").length;return c;});
  }
  function renderCustomers(){
    const target=$("customerList");if(!target)return;
    const q=($("customerSearch")?.value||"").trim().toLocaleLowerCase("bs");
    const all=customerRows(),rows=all.filter(c=>[c.name,c.phone,c.email,c.city].join(" ").toLocaleLowerCase("bs").includes(q)).sort((a,b)=>b.orders.length-a.orders.length||b.spent-a.spent);
    const totalSpent=all.reduce((sum,c)=>sum+c.spent,0),repeat=all.filter(c=>c.orders.length>1).length;
    const summary=$("customerSummary");if(summary)summary.innerHTML='<span>Ukupno kupaca: <strong>'+all.length+'</strong></span><span>Ponovljene kupovine: <strong>'+repeat+'</strong></span><span>Promet završenih narudžbi: <strong>'+money(totalSpent)+'</strong></span><span>Prikazano: <strong>'+rows.length+'</strong></span>';
    if(!rows.length){target.innerHTML='<div class="empty">Nema kupaca koji odgovaraju pretrazi.</div>';return;}
    target.innerHTML=rows.map(c=>{
      return '<article class="customer-card"><div class="customer-top"><div><h3>'+esc(c.name)+'</h3><span>'+esc(c.phone||"Bez telefona")+(c.email?" · "+esc(c.email):"")+(c.city?" · "+esc(c.city):"")+'</span></div><div class="customer-points"><strong>'+c.points+'</strong><small>bodova</small></div></div><div class="customer-metrics"><span><b>'+c.orders.length+'</b> narudžbi</span><span><b>'+c.completed+'</b> završeno</span><span><b>'+money(c.spent)+'</b> ostvarena kupovina</span><span><b>'+esc(c.lastOrder?localDateTime(c.lastOrder):"—")+'</b> posljednja narudžba</span></div><details><summary>Historija narudžbi</summary>'+c.orders.map(o=>'<div class="customer-history-row"><span>#'+esc(o.id.slice(0,8).toUpperCase())+' · '+esc(localDateTime(o.createdAt))+' · '+esc(o.status)+' · '+esc(o.customer?.city||"")+'</span><b>'+money(o.total)+'</b></div>').join("")+'</details></article>';
    }).join("");
  }
  function exportCustomers(){
    const rows=[["Ime kupca","Telefon","E-mail","Grad","Broj narudžbi","Završene narudžbe","Ostvarena kupovina KM","Bodovi lojalnosti","Posljednja narudžba"],...customerRows().map(c=>[c.name,c.phone,c.email,c.city,c.orders.length,c.completed,c.spent,c.points,c.lastOrder])];
    const quote=value=>'"'+String(value??"").replace(/"/g,'""')+'"';
    const content="\uFEFF"+rows.map(row=>row.map(quote).join(";")).join("\r\n");
    const blob=new Blob([content],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="magnolija-kupci.csv";link.click();URL.revokeObjectURL(url);
    status("Evidencija kupaca je preuzeta u CSV formatu.");
  }
  function couponDate(value,end=false){if(!value)return "";return value.slice(0,10);}
  function renderCoupons(){
    const target=$("couponList");if(!target)return;
    target.innerHTML=coupons.length?coupons.map(c=>'<article class="marketing-row"><div><strong>'+esc(c.code)+'</strong><span>'+(c.type==="fixed"?money(c.value):Number(c.value)+"%")+(c.type==="bouquet_percent"?" · samo buketi":"")+' popusta · korišteno '+Number(c.usedCount||0)+(Number(c.usageLimit)>0?' / '+Number(c.usageLimit):"")+'</span><small>Minimalna korpa: '+money(c.minSubtotal||0)+' · '+(c.active!==false?"Aktivan":"Pauziran")+'</small></div><div><button class="small-btn" data-edit-coupon="'+esc(c.id)+'">Uredi</button><button class="small-btn danger" data-delete-coupon="'+esc(c.id)+'">Obriši</button></div></article>').join(""):'<div class="empty">Još nema promotivnih kodova. Kreirajte prvi iznad.</div>';
    target.querySelectorAll("[data-edit-coupon]").forEach(button=>button.onclick=()=>editCoupon(button.dataset.editCoupon));
    target.querySelectorAll("[data-delete-coupon]").forEach(button=>button.onclick=()=>deleteCoupon(button.dataset.deleteCoupon));
  }
  function resetCouponForm(){
    editingCouponId=null;$("couponForm")?.reset();$("couponActive").checked=true;$("couponMinimum").value="0";$("couponLimit").value="0";
    $("couponCancel")?.classList.add("hidden");
  }
  function editCoupon(id){
    const c=coupons.find(x=>x.id===id);if(!c)return;
    editingCouponId=id;$("couponCodeAdmin").value=c.code;$("couponType").value=c.type;$("couponValue").value=c.value;$("couponMinimum").value=c.minSubtotal||0;
    $("couponStart").value=couponDate(c.startsAt);$("couponEnd").value=couponDate(c.endsAt);$("couponLimit").value=c.usageLimit||0;$("couponActive").checked=c.active!==false;$("couponCancel").classList.remove("hidden");
    $("couponForm").scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function saveCoupon(event){
    event.preventDefault();
    const code=$("couponCodeAdmin").value.trim().toUpperCase(),value=Number($("couponValue").value),type=$("couponType").value;
    if(!/^[A-Z0-9_-]{3,40}$/.test(code)){status("Kod mora imati 3–40 znakova: slova, brojevi, crtica ili donja crta.",true);return;}
    if(!["percent","fixed","bouquet_percent"].includes(type)){status("Odaberite ispravnu vrstu popusta.",true);return;}
    if(!(value>0)||((type==="percent"||type==="bouquet_percent")&&value>100)){status("Unesite ispravnu vrijednost popusta.",true);return;}
    const startDate=$("couponStart").value,endDate=$("couponEnd").value;
    if(startDate&&endDate&&endDate<startDate){status("Datum završetka ne može biti prije početka promotivnog koda.",true);return;}
    const duplicate=coupons.find(x=>x.code===code&&x.id!==editingCouponId);if(duplicate){status("Ovaj promotivni kod već postoji.",true);return;}
    const item={id:editingCouponId||"coupon-"+slug(code),code,type,value,minSubtotal:Math.max(0,Number($("couponMinimum").value)||0),startsAt:asDate(startDate),endsAt:endDate?endDate+"T23:59:59.999Z":"",usageLimit:Math.max(0,Number($("couponLimit").value)||0),usedCount:coupons.find(x=>x.id===editingCouponId)?.usedCount||0,active:$("couponActive").checked};
    try{const next=editingCouponId?coupons.map(x=>x.id===editingCouponId?item:x):[item,...coupons];await api("coupons","PUT",next);coupons=next;renderCoupons();resetCouponForm();status("Promotivni kod je sačuvan.");}
    catch(error){status(error.message,true);}
  }
  async function deleteCoupon(id){
    const item=coupons.find(x=>x.id===id);if(!item||!confirm("Obrisati promotivni kod "+item.code+"?"))return;
    try{coupons=coupons.filter(x=>x.id!==id);await api("coupons","PUT",coupons);renderCoupons();status("Promotivni kod je obrisan.");}
    catch(error){status(error.message,true);}
  }
  function populateCollectionProducts(){
    const select=$("collectionProducts");if(!select)return;
    const selected=new Set([...select.selectedOptions].map(o=>o.value));
    select.innerHTML=products.map(p=>'<option value="'+esc(p.id)+'" '+(selected.has(p.id)?"selected":"")+'>'+esc(p.name)+'</option>').join("");
  }
  function renderCollections(){
    const target=$("collectionList");if(!target)return;
    target.innerHTML=collections.length?collections.map(c=>'<article class="marketing-row"><div><strong>'+esc(c.title)+'</strong><span>'+((c.productIds||[]).length)+' proizvoda · '+(c.active!==false?"Prikazana":"Skrivena")+'</span><small>'+esc(c.description||"")+'</small></div><div><button class="small-btn" data-edit-collection="'+esc(c.id)+'">Uredi</button><button class="small-btn danger" data-delete-collection="'+esc(c.id)+'">Obriši</button></div></article>').join(""):'<div class="empty">Još nema sezonskih kolekcija. Kreirajte prvu iznad.</div>';
    target.querySelectorAll("[data-edit-collection]").forEach(button=>button.onclick=()=>editCollection(button.dataset.editCollection));
    target.querySelectorAll("[data-delete-collection]").forEach(button=>button.onclick=()=>deleteCollection(button.dataset.deleteCollection));
  }
  function renderMarketingLeads(){
    const target=$("marketingLeadsList");if(!target)return;
    if(!marketingLeads.length){target.innerHTML='<div class="empty">Još nema prijava ili upita.</div>';return;}
    const kindLabel={reminder:"Podsjetnik",subscription:"Redovna dostava",event:"Događaj"};
    target.innerHTML=marketingLeads.map(lead=>'<article class="marketing-lead-row"><div><strong>'+esc(kindLabel[lead.kind]||"Upit")+' · '+esc(lead.name)+'</strong><p>'+esc(lead.eventType||lead.frequency||"")+(lead.date?" · "+esc(lead.date):"")+(lead.guests?" · "+esc(lead.guests)+" gostiju":"")+(lead.budget?" · "+money(lead.budget)+" po dostavi":"")+(lead.recurring?" · Ponavlja se godišnje":"")+(lead.note?"<br>"+esc(lead.note):"")+'</p><small>'+esc(lead.email||"")+(lead.phone?" · "+esc(lead.phone):"")+" · "+esc(localDateTime(lead.createdAt))+" · "+esc(lead.status||"Novo")+(lead.lastReminderSentAt?" · Podsjetnik poslan":"")+"</small></div><div class=\"marketing-lead-actions\"><button class=\"small-btn\" data-lead-done=\""+esc(lead.id)+"\">"+(lead.status==="Obrađeno"?"Vrati u nove":"Označi obrađeno")+"</button><button class=\"small-btn danger\" data-lead-delete=\""+esc(lead.id)+"\">Obriši</button></div></article>").join("");
    target.querySelectorAll("[data-lead-done]").forEach(button=>button.onclick=()=>updateMarketingLead(button.dataset.leadDone));
    target.querySelectorAll("[data-lead-delete]").forEach(button=>button.onclick=()=>deleteMarketingLead(button.dataset.leadDelete));
  }
  async function updateMarketingLead(id){
    try{const data=await api("marketingLeads","PATCH",{action:"toggleStatus",id});marketingLeads=data.resource;renderMarketingLeads();status("Status upita je ažuriran.");}
    catch(error){await loadCommon().then(renderMarketingLeads).catch(()=>{});status(error.message,true);}
  }
  async function deleteMarketingLead(id){
    if(!confirm("Obrisati ovaj upit?"))return;
    try{const data=await api("marketingLeads","PATCH",{action:"delete",id});marketingLeads=data.resource;renderMarketingLeads();status("Upit je obrisan.");}
    catch(error){await loadMarketingLeads().catch(()=>{});status(error.message,true);}
  }
  function resetCollectionForm(){
    editingCollectionId=null;$("collectionForm")?.reset();$("collectionActive").checked=true;
    [...$("collectionProducts").options].forEach(o=>o.selected=false);
    $("collectionCancel")?.classList.add("hidden");
  }
  function editCollection(id){
    const c=collections.find(x=>x.id===id);if(!c)return;
    editingCollectionId=id;$("collectionTitle").value=c.title;$("collectionTitleEn").value=c.titleEn||"";$("collectionDescription").value=c.description||"";$("collectionDescriptionEn").value=c.descriptionEn||"";$("collectionImage").value=c.image||"";
    $("collectionStart").value=c.startsAt?.slice(0,10)||"";$("collectionEnd").value=c.endsAt?.slice(0,10)||"";$("collectionActive").checked=c.active!==false;
    populateCollectionProducts();[...$("collectionProducts").options].forEach(o=>o.selected=(c.productIds||[]).includes(o.value));
    $("collectionCancel").classList.remove("hidden");$("collectionForm").scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function saveCollection(event){
    event.preventDefault();
    const title=$("collectionTitle").value.trim(),selected=[...$("collectionProducts").selectedOptions].map(o=>o.value);
    if(!title||!selected.length){status("Unesite naziv i odaberite najmanje jedan proizvod za kolekciju.",true);return;}
    const item={id:editingCollectionId||"collection-"+slug(title),title,titleEn:$("collectionTitleEn").value.trim(),description:$("collectionDescription").value.trim(),descriptionEn:$("collectionDescriptionEn").value.trim(),image:$("collectionImage").value.trim(),startsAt:asDate($("collectionStart").value),endsAt:$("collectionEnd").value?$("collectionEnd").value+"T23:59:59.999Z":"",productIds:selected,active:$("collectionActive").checked};
    try{const next=editingCollectionId?collections.map(x=>x.id===editingCollectionId?item:x):[item,...collections];await api("collections","PUT",next);collections=next;renderCollections();resetCollectionForm();status("Sezonska kolekcija je sačuvana.");}
    catch(error){status(error.message,true);}
  }
  async function deleteCollection(id){
    const item=collections.find(x=>x.id===id);if(!item||!confirm("Obrisati kolekciju „"+item.title+"“?"))return;
    try{collections=collections.filter(x=>x.id!==id);await api("collections","PUT",collections);renderCollections();status("Kolekcija je obrisana.");}
    catch(error){status(error.message,true);}
  }
  async function loadReviews(){await loadCommon();renderReviews();}
  function renderReviews(){
    const target=$("reviewModeration");if(!target)return;
    if(!reviews.length){target.innerHTML='<div class="empty">Još nema zaprimljenih recenzija.</div>';return;}
    target.innerHTML=reviews.map(r=>'<article class="moderation-card"><div><div class="review-stars">'+ "★".repeat(Math.max(1,Math.min(5,Number(r.rating)||1)))+'</div><h3>'+esc(r.name)+'</h3><p>'+esc(r.comment)+'</p>'+(safeMediaUrl(r.photoUrl)?'<a href="'+esc(safeMediaUrl(r.photoUrl))+'" target="_blank" rel="noopener"><img class="moderation-review-photo" src="'+esc(safeMediaUrl(r.photoUrl))+'" alt="Fotografija uz recenziju"></a>':"")+'<small>'+esc(products.find(p=>p.id===r.productId)?.name||r.productId)+' · '+esc(localDateTime(r.createdAt))+'</small></div><div class="moderation-actions"><strong class="'+(r.approved?"review-approved":"review-pending")+'">'+(r.approved?"Odobrena":"Čeka odobrenje")+'</strong><button class="small-btn" data-review-approve="'+esc(r.id)+'">'+(r.approved?"Sakrij":"Odobri")+'</button><button class="small-btn danger" data-review-delete="'+esc(r.id)+'">Obriši</button></div></article>').join("");
    target.querySelectorAll("[data-review-approve]").forEach(button=>button.onclick=()=>moderateReview(button.dataset.reviewApprove));
    target.querySelectorAll("[data-review-delete]").forEach(button=>button.onclick=()=>deleteReview(button.dataset.reviewDelete));
  }
  async function moderateReview(id){
    try{const data=await api("reviews","PATCH",{action:"approve",id});reviews=data.resource;renderReviews();status("Status recenzije je promijenjen.");}
    catch(error){await loadReviews().catch(()=>{});status(error.message,true);}
  }
  async function deleteReview(id){
    if(!confirm("Trajno obrisati ovu recenziju?"))return;
    try{const data=await api("reviews","PATCH",{action:"delete",id});reviews=data.resource;renderReviews();status("Recenzija je obrisana.");}
    catch(error){await loadReviews().catch(()=>{});status(error.message,true);}
  }
  function renderCommerceSettings(){
    $("deliveryEnabled").checked=commerce.deliveryEnabled!==false;
    $("slotCapacity").value=Number(commerce.maxOrdersPerSlot)||4;
    $("advanceDays").value=Number(commerce.maxAdvanceDays)||45;
    $("loyaltyRate").value=Number(commerce.loyaltyPointsPer10??1);
    const slots=Array.isArray(commerce.slots)?commerce.slots:[];
    $("deliverySlotsText").value=slots.map(s=>[s.id,s.label,s.active===false?"ne":"da"].join("|")).join("\n");
    const hours=safeHours(commerce.businessHours),days=["Nedjelja","Ponedjeljak","Utorak","Srijeda","Četvrtak","Petak","Subota"];
    const target=$("businessWeek");if(target){target.replaceChildren();for(const i of [1,2,3,4,5,6,0]){
     const row=document.createElement("div");row.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;align-items:center";
     row.innerHTML='<label class="commerce-check"><input type="checkbox" id="hoursOpen'+i+'"> '+days[i]+'</label><label>Otvaranje<input type="time" id="hoursStart'+i+'"></label><label>Zatvaranje<input type="time" id="hoursEnd'+i+'"></label>';
     target.append(row);const checkbox=$("hoursOpen"+i),start=$("hoursStart"+i),end=$("hoursEnd"+i);
     checkbox.checked=!!hours.week[i];start.value=hours.week[i]?.[0]||"10:00";end.value=hours.week[i]?.[1]||"17:00";
     const sync=()=>{start.disabled=end.disabled=!checkbox.checked;start.required=end.required=checkbox.checked;};checkbox.addEventListener("change",sync);sync();
    }}
    $("businessExceptions").value=Object.entries(hours.exceptions).sort(([a],[b])=>a.localeCompare(b)).map(([date,range])=>date+"|"+(range?range.join("|"):"zatvoreno")).join("\n");
  }
  async function saveCommerceSettings(event){
    event.preventDefault();
    const slots=$("deliverySlotsText").value.split(/\r?\n/).map((line,index)=>{
      const [id,label,active]=line.split("|").map(x=>String(x||"").trim());
      if(!id||!label)return null;
      return {id:slug(id),label,active:!["ne","no","0","false"].includes(String(active||"da").toLowerCase())};
    }).filter(Boolean);
    if($("deliveryEnabled").checked&&!slots.some(s=>s.active)){status("Dodajte najmanje jedan aktivan termin dostave.",true);return;}
    let businessHours;
    try{
     const week=Array.from({length:7},(_,i)=>$("hoursOpen"+i).checked?[$("hoursStart"+i).value,$("hoursEnd"+i).value]:null),exceptions={};
     for(const line of $("businessExceptions").value.split(/\r?\n/).filter(x=>x.trim())){const parts=line.trim().split("|").map(x=>x.trim()),[date,start,end]=parts;if(Object.hasOwn(exceptions,date)||!((parts.length===2&&start==="zatvoreno")||parts.length===3))throw Error("Provjerite format i ponovljene posebne datume.");Object.defineProperty(exceptions,date,{value:start==="zatvoreno"?null:[start,end],enumerable:true});}
     businessHours=validateHours({week,exceptions});
     if(slots.some(slot=>slot.active&&!slotRange(slot)))throw Error("Aktivni termini moraju biti u formatu HH:MM–HH:MM.");
    }catch(error){status(error.message,true);return;}
    const nextCommerce={...commerce,businessHours,deliveryEnabled:$("deliveryEnabled").checked,maxOrdersPerSlot:Math.max(1,Math.min(100,Number($("slotCapacity").value)||4)),maxAdvanceDays:Math.max(1,Math.min(90,Number($("advanceDays").value)||45)),loyaltyPointsPer10:Math.max(0,Math.min(100,Number($("loyaltyRate").value)||0)),slots};
    try{await api("commerce","PUT",nextCommerce);commerce=nextCommerce;status("Postavke prodaje i radno vrijeme su sačuvani.");}
    catch(error){status(error.message,true);}
  }
  function addOrderMessageLinks(){
    const list=$("orderList");if(!list)return;
    list.querySelectorAll("[data-order]").forEach(select=>{
      const id=select.dataset.order,order=orders.find(x=>x.id===id);if(!order)return;
      const actions=select.closest(".order-actions");if(!actions||actions.querySelector("[data-order-whatsapp]"))return;
      const url=orderWhatsapp(order);if(!url)return;
      let link=actions.querySelector("[data-order-whatsapp]");
      if(!link){link=document.createElement("a");link.className="small-btn";link.dataset.orderWhatsapp="1";link.target="_blank";link.rel="noopener";link.textContent="WhatsApp kupcu";actions.append(link);}
      link.href=url;
    });
  }
  function installOrderMessageObserver(){
    const list=$("orderList");if(!list||list.dataset.commerceObserver==="1")return;
    list.dataset.commerceObserver="1";
    const observer=new MutationObserver(()=>addOrderMessageLinks());observer.observe(list,{childList:true,subtree:true});
    list.addEventListener("change",event=>{if(!event.target.matches("[data-order]"))return;const order=orders.find(x=>x.id===event.target.dataset.order);if(order)order.status=event.target.value;addOrderMessageLinks();});
    addOrderMessageLinks();
  }
  let initialLoadDone=false;
  function start(){
    attachTabs();
    if($("calendarDate"))$("calendarDate").value=today();
  }
  start();
})();