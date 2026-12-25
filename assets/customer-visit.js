import {addDays,businessStatus,localClock,validateHours} from "./business-hours.js?v=hours-1";

const DAY=86400000;
const wallMillis=({date,minutes})=>Date.parse(date+"T00:00:00Z")+minutes*60000;
// Convert a Sarajevo calendar time into a real instant, including a DST change
// between now and the next opening. If a wall time is skipped, use the first
// valid minute at or after it.
export function openingInstant(opening){
 if(!opening)return null;
 const wall=Date.parse(opening.date+"T"+opening.time+":00Z");
 if(!Number.isFinite(wall))return null;
 const offsets=new Set([-DAY,0,DAY].map(delta=>{
  const sample=wall+delta;
  return wallMillis(localClock(new Date(sample)))-sample;
 }));
 const candidates=[...offsets].map(offset=>wall-offset).sort((a,b)=>a-b);
 const exact=candidates.find(t=>wallMillis(localClock(new Date(t)))===wall);
 if(exact!==undefined)return exact;
 for(let t=candidates[0];t<=candidates.at(-1);t+=60000){
  if(wallMillis(localClock(new Date(t)))>=wall)return t;
 }
 return null;
}
export function visitInformation(hours,now=new Date()){
 if(!hours)return {status:null,remaining:null,changes:[]};
 try{
  const valid=validateHours(hours),status=businessStatus(valid,now);
  const target=openingInstant(status.nextOpening);
  const remaining=!status.open&&target!==null?Math.max(0,Math.ceil((target-now.getTime())/60000)):null;
  const last=addDays(status.date,7);
  const changes=Object.entries(valid.exceptions)
   .filter(([date,range])=>date>=status.date&&date<=last&&JSON.stringify(range)!==JSON.stringify(valid.week[new Date(date+"T00:00:00Z").getUTCDay()]))
   .sort(([a],[b])=>a.localeCompare(b));
  return {status,remaining,changes};
 }catch{return {status:null,remaining:null,changes:[]};}
}

function dateLabel(date,lang){
 const [y,m,d]=date.split("-");
 const weekday=new Date(date+"T00:00:00Z").getUTCDay();
 return lang==="en"?["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][weekday]+", "+d+"/"+m+"/"+y:["ned","pon","uto","sri","čet","pet","sub"][weekday]+", "+d+"."+m+"."+y+".";
}
export function visitCopy(info,lang="bs"){
 const en=lang==="en",s=info.status,n=s?.nextOpening;
 const next=n?(n.date===s.date?(en?"today":"danas"):n.date===addDays(s.date,1)?(en?"tomorrow":"sutra"):dateLabel(n.date,lang))+(en?" at ":" u ")+n.time:"";
 let countdown="";
 if(!s?.open&&info.remaining!==null){
  const minutes=info.remaining,days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),mins=minutes%60;
  const units=[days?days+(en?" d":" d"):"",hours?hours+" h":"",mins?mins+" min":""].filter(Boolean).join(" ");
  countdown=minutes?(en?"Opens in ":"Otvaramo za ")+units:(en?"Opening shortly":"Uskoro otvaramo");
 }
 return {
  countdown,
  support:s?.open?(en?"Support during opening hours until "+s.closesAt:"Podrška u radnom vremenu do "+s.closesAt):s?(next?(en?"Support resumes "+next:"Podrška ponovo dostupna "+next):(en?"Support outside opening hours":"Podrška izvan radnog vremena")):(en?"Support during shop opening hours":"Podrška tokom radnog vremena"),
  supportDetail:s?.open?(en?"Send us a message for help.":"Pišite nam za pomoć."):(en?"Leave a message; we'll reply during opening hours.":"Ostavite poruku; odgovaramo tokom radnog vremena."),
  pickup:s?.open?(en?"Pickup possible until "+s.closesAt:"Lično preuzimanje moguće do "+s.closesAt):s?(next?(en?"Pickup from "+next:"Lično preuzimanje od "+next):(en?"Pickup currently unavailable":"Lično preuzimanje trenutno nije dostupno")):(en?"Pickup by arrangement":"Lično preuzimanje po dogovoru"),
  pickupDetail:en?"Confirm your order is ready before visiting.":"Prije dolaska potvrdite da je narudžba spremna.",
  changes:info.changes.map(([date,range])=>dateLabel(date,lang)+": "+(range?range.join("–"):(en?"closed":"zatvoreno"))),
  changeTitle:en?"Changed opening hours":"Izmjena radnog vremena",
  onlineNote:en?"Online orders accepted 24/7.":"Online narudžbe primamo 24/7.",
  parking:en?"Free parking in front of the shop":"Besplatan parking ispred poslovnice",
  directions:en?"View location":"Pogledajte lokaciju"
 };
}

// Storefront app supplies its already-fetched data. On other public pages
// (or when the catalogue fails to initialise), fetch the same commerce resource.
let currentHours=null,receivedAt=0,lastAttemptAt=0,loading=false,initialised=false;
const getLanguage=()=>window.MagnolijaPrefs?.getLanguage?.()==="en"?"en":"bs";
const set=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
function accept(data){
 if(!data?.businessStatus||!data?.businessHours){currentHours=null;receivedAt=0;}
 else {currentHours=data.businessHours;receivedAt=Date.now();}
 renderVisit();
}
function renderVisit(){
 const lang=getLanguage(),en=lang==="en";
 const info=visitInformation(currentHours),copy=visitCopy(info,lang),state=info.status?String(info.status.open):"unknown";
 const countdown=document.getElementById("visitCountdown");
 if(countdown){set(countdown,copy.countdown);countdown.hidden=!copy.countdown;}
 for(const [selector,value] of [["[data-visit-support]",copy.support],["[data-visit-support-detail]",copy.supportDetail],["[data-visit-pickup]",copy.pickup],["[data-visit-pickup-detail]",copy.pickupDetail],["[data-visit-parking]",copy.parking],["[data-visit-directions]",copy.directions],["[data-visit-contact]",en?"Contact us":"Kontaktirajte nas"],["[data-visit-arrange]",en?"Arrange pickup":"Dogovorite preuzimanje"]]){
  document.querySelectorAll(selector).forEach(node=>set(node,value));
 }
 // Respect existing admin-configured contact details rather than creating a new setting.
 const whatsapp=(document.getElementById("deliveryContact")||document.getElementById("whatsappLink"))?.href;
 if(whatsapp){
  try{const url=new URL(whatsapp);if(url.protocol==="https:"&&url.hostname==="wa.me"&&/^\/\d+\/?$/.test(url.pathname)){
   document.querySelectorAll("[data-visit-contact]").forEach(node=>node.href=url.href);
   url.searchParams.set("text",en?"Hello, I would like to arrange pickup.":"Pozdrav, želim dogovoriti lično preuzimanje.");
   document.querySelectorAll("[data-visit-arrange]").forEach(node=>node.href=url.href);
  }}catch{}
 }
 const maps=document.getElementById("footerMapsLink");
 if(maps?.href&&!maps.hidden&&maps.getAttribute("href")!=="#")document.querySelectorAll("[data-visit-directions]").forEach(node=>node.href=maps.href);
 document.querySelectorAll("[data-visit-state]").forEach(node=>node.dataset.visitState=state);
 const chatStatus=document.querySelector(".mg-chat-head small");
 if(chatStatus)set(chatStatus,copy.support);
 let notice=document.getElementById("visitHoursNotice");
 if(!notice&&copy.changes.length){
  const header=document.querySelector("header.header");
  if(header){
   notice=document.createElement("aside");notice.id="visitHoursNotice";notice.className="visit-hours-notice";notice.setAttribute("role","status");notice.hidden=true;
   header.after(notice);
  }
 }
 if(notice){
  notice.hidden=!copy.changes.length;
  const message=copy.changes.length?copy.changeTitle+" · "+copy.changes.join(" · ")+". "+copy.onlineNote:"";
  set(notice,message);
 }
}
async function refresh(){
 if(loading||document.hidden)return;
 loading=true;lastAttemptAt=Date.now();
 try{
  const response=await fetch("/api/storefront?resource=commerce",{cache:"no-store",signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error("Commerce unavailable");
  accept(await response.json());
 }catch{accept(null);}
 finally{loading=false;}
}
export function mountCustomerVisit(){
 if(initialised){renderVisit();return;}
 initialised=true;
 if(!document.querySelector('link[href^="/assets/customer-visit.css"]')){
  const link=document.createElement("link");link.rel="stylesheet";link.href="/assets/customer-visit.css?v=1";document.head.append(link);
 }
 document.addEventListener("magnolija:commerce-hours",event=>accept(event.detail));
 document.addEventListener("magnolija:preferences-change",renderVisit);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){renderVisit();if(Date.now()-Math.max(receivedAt,lastAttemptAt)>=60000)refresh();}});
 if(window.MagnolijaVisitCommerce)accept(window.MagnolijaVisitCommerce);
 else {renderVisit();if(!document.getElementById("shopHoursStatus"))refresh();else setTimeout(()=>{if(!receivedAt)refresh();},12000);}
 setInterval(()=>{if(!document.hidden){renderVisit();if(Date.now()-Math.max(receivedAt,lastAttemptAt)>=75000)refresh();}},15000);
}
if(typeof document!=="undefined")mountCustomerVisit();
