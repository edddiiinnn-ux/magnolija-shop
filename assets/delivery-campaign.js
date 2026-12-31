export const DELIVERY_PROMO_DEFAULTS={deliveryPromoEnabled:false,deliveryPromoStartDate:"",deliveryPromoEndDate:"",deliveryPromoPrice:0};
const validDate=value=>typeof value==="string"&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value+"T00:00:00Z"))&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value;
export function sarajevoDate(now=new Date()){const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).map(x=>[x.type,x.value]));return parts.year+"-"+parts.month+"-"+parts.day;}
const price=(v,fallback)=>Number.isFinite(Number(v))&&v!==null&&v!==""&&Number(v)>=0?Math.round(Number(v)*100)/100:fallback;
export function deliveryCampaign(settings={},today=sarajevoDate()){
 const regularPrice=price(settings.deliveryPriceTuzla,7),promoPrice=price(settings.deliveryPromoPrice,0);
 const startDate=settings.deliveryPromoStartDate||"",endDate=settings.deliveryPromoEndDate||"";
 const enabled=settings.deliveryPromoEnabled===true&&validDate(startDate)&&validDate(endDate)&&startDate<endDate&&promoPrice<regularPrice;
 const active=enabled&&today>=startDate&&today<endDate;
 return {enabled,active,startDate,endDate,regularPrice,promoPrice,price:active?promoPrice:regularPrice,savings:active?Math.round((regularPrice-promoPrice)*100)/100:0};
}
export function validateDeliveryCampaign(settings){
 if(settings.deliveryPromoEnabled!==true)return;
 const c=deliveryCampaign(settings);
 if(!c.enabled)throw new Error("Akcija dostave zahtijeva ispravne datume (od uključivo, do isključivo) i akcijsku cijenu manju od redovne.");
}
export function endLabel(endDate,language="bs"){
 const d=new Date(endDate+"T00:00:00Z");if(!Number.isFinite(d.getTime()))return "";
 d.setUTCDate(d.getUTCDate()-1);
 return new Intl.DateTimeFormat(language==="en"?"en-GB":language==="de"?"de-DE":"bs-BA",{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"}).format(d);
}
export function campaignCopy(c,language="bs"){
 const end=endLabel(c.endDate,language),free=c.promoPrice===0,amt=c.promoPrice+" KM",regular=c.regularPrice+" KM";
 if(language==="en")return {title:free?"Free flower delivery in Tuzla & Kalesija":"Flower delivery offer in Tuzla & Kalesija",detail:"Limited-time offer through "+end+" · "+amt+" instead of "+regular+" · Applied automatically",short:"Delivery "+amt+" (offer through "+end+")"};
 if(language==="de")return {title:free?"Kostenlose Blumenlieferung in Tuzla & Kalesija":"Blumenlieferung zum Aktionspreis in Tuzla & Kalesija",detail:"Aktion bis einschließlich "+end+" · "+amt+" statt "+regular+" · Automatisch angewendet",short:"Lieferung "+amt+" (Aktion bis "+end+")"};
 return {title:free?"Besplatna dostava buketa u Tuzli i Kalesiji":"Akcijska dostava buketa u Tuzli i Kalesiji",detail:"Akcijski period do "+end+" · "+amt+" umjesto "+regular+" · Automatski u korpi",short:"Dostava "+amt+" (akcija do "+end+")"};
}
