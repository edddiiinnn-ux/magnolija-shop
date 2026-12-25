// All dates and minutes are in the store's local calendar, independent of device timezone.
export const BUSINESS_TIMEZONE = "Europe/Sarajevo";
export const DEFAULT_HOURS = {week:[null,["10:00","17:00"],["10:00","17:00"],["10:00","17:00"],["10:00","17:00"],["10:00","17:00"],["09:00","14:00"]],exceptions:{}};
const clock = new Intl.DateTimeFormat("en-GB",{timeZone:BUSINESS_TIMEZONE,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
export function localClock(now=new Date()){
 const p=Object.fromEntries(clock.formatToParts(now).map(x=>[x.type,x.value]));
 return {date:p.year+"-"+p.month+"-"+p.day,minutes:Number(p.hour)*60+Number(p.minute)};
}
export function addDays(date,days){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function validDate(date){try{return typeof date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&addDays(date,0)===date;}catch{return false;}}
const minutes=time=>typeof time==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time)?Number(time.slice(0,2))*60+Number(time.slice(3)):NaN;
const hhmm=value=>String(Math.floor(value/60)).padStart(2,"0")+":"+String(value%60).padStart(2,"0");
function validateRange(range){
 if(range===null)return null;
 if(!Array.isArray(range)||range.length!==2||!Number.isFinite(minutes(range[0]))||!(minutes(range[0])<minutes(range[1])))throw new Error("Radno vrijeme mora imati ispravan početak i kraj istog dana.");
 return [...range];
}
export function validateHours(value){
 if(value===undefined)return structuredClone(DEFAULT_HOURS);
 if(!value||!Array.isArray(value.week)||value.week.length!==7||!value.exceptions||typeof value.exceptions!=="object"||Array.isArray(value.exceptions))throw new Error("Unesite radno vrijeme za svih sedam dana.");
 const entries=Object.entries(value.exceptions);
 if(entries.length>366)throw new Error("Dozvoljeno je najviše 366 posebnih datuma.");
 const exceptions={};
 for(const [date,range] of entries){if(!validDate(date))throw new Error("Neispravan poseban datum.");exceptions[date]=validateRange(range);}
 return {week:value.week.map(validateRange),exceptions};
}
export function safeHours(value){try{return validateHours(value);}catch{return structuredClone(DEFAULT_HOURS);}}
export function hoursOn(hours,date){return Object.hasOwn(hours.exceptions,date)?hours.exceptions[date]:hours.week[new Date(date+"T00:00:00Z").getUTCDay()];}
export function businessStatus(hours,now=new Date()){
 const local=localClock(now),range=hoursOn(hours,local.date);
 const open=!!range&&minutes(range[0])<=local.minutes&&local.minutes<minutes(range[1]);
 let nextOpening=null;
 if(!open){for(let offset=0;offset<=373;offset++){const date=addDays(local.date,offset),r=hoursOn(hours,date);if(r&&(offset>0||minutes(r[0])>local.minutes)){nextOpening={date,time:r[0]};break;}}}
 return {open,date:local.date,closesAt:open?range[1]:null,nextOpening,timezone:BUSINESS_TIMEZONE};
}
export function processingMessage(status,lang="bs"){
 const en=lang==="en";
 if(!status)return en?"Orders are accepted 24/7 and processed during opening hours.":"Narudžbe primamo 24/7, a obrađujemo ih tokom radnog vremena.";
 if(status.open)return en?"The shop is open until "+status.closesAt+". Orders are processed during opening hours.":"Cvjećara radi do "+status.closesAt+". Narudžbe obrađujemo tokom radnog vremena.";
 const next=status.nextOpening;
 const when=next?(en?next.date+" at "+next.time:next.date.split("-").reverse().join(".")+". u "+next.time):null;
 return en?"The shop is closed. You can still order online. "+(when?"Processing resumes from "+when+" (Sarajevo time).":"Our team will contact you during opening hours."):"Cvjećara je zatvorena. I dalje možete naručiti online. "+(when?"Obrada se nastavlja od "+when+" (vrijeme u BiH).":"Kontaktirat ćemo vas tokom radnog vremena.");
}
export function slotRange(slot){
 const match=String(slot?.label||"").match(/^\s*(\d{2}:\d{2})\s*[-–—]\s*(\d{2}:\d{2})\s*$/);
 if(!match)return null;const a=minutes(match[1]),b=minutes(match[2]);return Number.isFinite(a)&&a<b?[a,b]:null;
}
export function eligibleSlots(hours,slots,date,now=new Date()){
 const local=localClock(now);
 if(!validDate(date)||date<local.date)return [];
 const range=hoursOn(hours,date);if(!range)return [];
 return slots.flatMap(slot=>{
  const r=slotRange(slot);if(!r)return [];
  const start=Math.max(r[0],minutes(range[0])),end=Math.min(r[1],minutes(range[1]));
  // Do not offer already-started delivery windows, even if they have not ended.
  if(start>=end||(date===local.date&&start<=local.minutes))return [];
  return [{...slot,label:hhmm(start)+"–"+hhmm(end)}];
 });
}
