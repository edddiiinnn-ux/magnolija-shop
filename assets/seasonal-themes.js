// Magnolija Seasonal Studio — static, original theme definitions shared by Worker and admin.
const theme=(name,en,colors,motif,bsCopy,enCopy)=>({name,en,colors,motif,copy:bsCopy&&enCopy?{bs:bsCopy,en:enCopy}:null});
export const THEMES=Object.freeze({
 original:theme("Originalna","Original",["#f6f0e9","#e4e9dd","#29392e","#a78968"],"magnolia",null,null),
 "new-year":theme("Nova godina","New Year",["#101c36","#243a59","#fff4d9","#eac570"],"fireworks",
 ["NOVI POČECI · MAGNOLIJA","Neka nova godina","procvjeta.","Cvijećem obilježite novi početak i poklonite radost onima koje volite.","Pogledajte ponudu","Sretna Nova godina · Dostava u Tuzli i Kalesiji"],
 ["NEW BEGINNINGS · MAGNOLIJA","Let the new year","bloom.","Celebrate a new beginning with flowers and share joy with the people you love.","Explore flowers","Happy New Year · Delivery in Tuzla and Kalesija"]),
 valentine:theme("Valentinovo","Valentine’s Day",["#fae7e9","#e9b5bd","#681b37","#bf657a"],"hearts",
 ["LJUBAV U CVIJETU","Reci sve","bez riječi.","Od prvog pogleda do najljepših uspomena — izaberite cvijeće koje govori za vas.","Pronađite poklon","Valentinovo uz Magnoliju · Dostava u Tuzli i Kalesiji"],
 ["LOVE IN BLOOM","Say it all","without words.","From the first glance to your favourite memories, choose flowers that speak for you.","Find a gift","Valentine’s Day at Magnolija · Delivery in Tuzla and Kalesija"]),
 "womens-day":theme("8. mart","Women’s Day",["#fff3e6","#f3d5d6","#36573e","#cb7d87"],"tulips",
 ["8. MART · DAN ŽENA","Za žene koje","čine svijet ljepšim.","Zahvalnost, divljenje i nježnost u svakom cvijetu. Proslavimo ih zajedno.","Odaberite cvijeće","Sretan 8. mart · Dostava u Tuzli i Kalesiji"],
 ["8 MARCH · WOMEN’S DAY","For the women","who brighten our world.","Gratitude, admiration and tenderness in every bloom. Celebrate them with us.","Choose flowers","Happy Women’s Day · Delivery in Tuzla and Kalesija"]),
 eid:theme("Bajram","Eid",["#123d35","#225b48","#fff4d9","#d8b66b"],"lanterns",
 ["BAJRAMSKA RADOST","Neka dom","zamiriše srećom.","Podijelite radost Bajrama uz brižno odabrano cvijeće i darove za najmilije.","Pogledajte poklone","Bajram šerif mubarek olsun · Dostava u Tuzli i Kalesiji"],
 ["THE JOY OF EID","May your home","bloom with joy.","Share the joy of Eid with thoughtfully chosen flowers and gifts for loved ones.","Explore gifts","Eid Mubarak · Delivery in Tuzla and Kalesija"]),
 christmas:theme("Božić","Christmas",["#172f28","#315342","#fff5e5","#dfb777"],"evergreen",
 ["BOŽIĆNA TOPLINA","Poklonite","čaroliju blagdana.","Neka cvijeće, toplina doma i pažnja prema najmilijima uljepšaju praznične dane.","Pronađite poklon","Sretan Božić · Dostava u Tuzli i Kalesiji"],
 ["CHRISTMAS WARMTH","Give the gift","of festive magic.","Let flowers, the warmth of home and thoughtful gestures brighten the holidays.","Find a gift","Merry Christmas · Delivery in Tuzla and Kalesija"]),
 prom:theme("Mature","Prom",["#251c42","#514173","#f8edff","#d1bce8"],"stars",
 ["VEČER ZA PAMĆENJE","Zablistaj","u svom trenutku.","Cvijeće za osmijehe, fotografije i uspomene koje ostaju dugo poslije posljednjeg plesa.","Istražite ponudu","Maturalna večer uz Magnoliju · Dostava u Tuzli i Kalesiji"],
 ["A NIGHT TO REMEMBER","Shine in","your own moment.","Flowers for smiles, photographs and memories that last long after the final dance.","Explore flowers","Prom season at Magnolija · Delivery in Tuzla and Kalesija"]),
 graduation:theme("Diplomske svečanosti","Graduation",["#e9eff7","#cdd9ea","#1b3152","#a9833f"],"diploma",
 ["USPJEH KOJI SE SLAVI","Veliki trud.","Još veći ponos.","Pokažite koliko ste ponosni — cvijećem za završetak jednog i početak novog poglavlja.","Odaberite buket","Čestitamo diplomantima · Dostava u Tuzli i Kalesiji"],
 ["ACHIEVEMENT WORTH CELEBRATING","Hard work.","Even greater pride.","Show how proud you are with flowers for the end of one chapter and the start of another.","Choose a bouquet","Congratulations, graduates · Delivery in Tuzla and Kalesija"]),
 wedding:theme("Vjenčanja","Weddings",["#fbf6ee","#e9ded0","#655341","#b99b72"],"rings",
 ["ZA ZAUVIJEK","Svaki cvijet,","jedno obećanje.","Nježne kompozicije za dan kada počinje vaša zajednička priča.","Istražite cvijeće","Sezona vjenčanja · Cvjećara Magnolija"],
 ["FOR ALWAYS","Every flower,","a promise.","Delicate floral arrangements for the day your story together begins.","Explore flowers","Wedding season · Magnolija"]),
 teacher:theme("Dan učitelja","Teachers’ Day",["#f7eddb","#dfd8be","#3e5140","#a0714c"],"books",
 ["HVALA ZA SVAKU LEKCIJU","Za one koji","nas uče da rastemo.","Malim znakom pažnje zahvalite ljudima koji svakodnevno ostavljaju veliki trag.","Pronađite poklon","Sretan Dan učitelja · Dostava u Tuzli i Kalesiji"],
 ["THANK YOU FOR EVERY LESSON","For those who","teach us to grow.","A small gesture of appreciation for the people who make a lasting difference every day.","Find a gift","Happy Teachers’ Day · Delivery in Tuzla and Kalesija"]),
 mother:theme("Majčin dan","Mother’s Day",["#fff0ec","#ebc7c5","#753c50","#be8292"],"peonies",
 ["MAMA · MOJE NAJLJEPŠE CVIJEĆE","Sva ljubav","u jednom buketu.","Za zagrljaje, strpljenje i ljubav bez kraja. Poklonite mami cvijeće od srca.","Odaberite za mamu","Sretan Majčin dan · Dostava u Tuzli i Kalesiji"],
 ["MUM · MY MOST BEAUTIFUL FLOWER","All our love","in one bouquet.","For hugs, patience and endless love. Give Mum flowers from the heart.","Choose for Mum","Happy Mother’s Day · Delivery in Tuzli and Kalesija"])
});
export const THEME_IDS=Object.freeze(Object.keys(THEMES));
export const validTheme=id=>typeof id==="string"&&Object.hasOwn(THEMES,id);
export const DEFAULT_SEASONAL=Object.freeze({activeTheme:"original",mode:"manual",animations:true,schedules:[]});
export const COPY_IDS=["heroEyebrow","heroTitleFirst","heroTitleSecond","heroDescription","heroButton","announcement"];
export function validDate(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+"T00:00:00Z");
 return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value;
}
export function validateSeasonal(value){
 if(!value||typeof value!=="object"||!validTheme(value.activeTheme)||!["manual","schedule"].includes(value.mode)||typeof value.animations!=="boolean"||!Array.isArray(value.schedules)||value.schedules.length>24)throw new Error("Neispravne postavke sezonskog studija.");
 const schedules=value.schedules.map(row=>{
  if(!row||!validTheme(row.theme)||!validDate(row.start)||!validDate(row.end)||row.end<row.start)throw new Error("Odaberite temu i ispravan početni i završni datum.");
  return {theme:row.theme,start:row.start,end:row.end};
 }).sort((a,b)=>a.start.localeCompare(b.start));
 for(let i=1;i<schedules.length;i++)if(schedules[i].start<=schedules[i-1].end)throw new Error("Termini se ne smiju preklapati.");
 return {activeTheme:value.activeTheme,mode:value.mode,animations:value.animations,schedules};
}
export function safeSeasonal(value){try{return validateSeasonal(value)}catch{return structuredClone(DEFAULT_SEASONAL)}}
export function sarajevoDay(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const get=type=>parts.find(part=>part.type===type).value;
 return get("year")+"-"+get("month")+"-"+get("day");
}
export function resolveSeasonal(value,now=new Date()){
 const state=safeSeasonal(value),day=sarajevoDay(now);
 const current=state.mode==="schedule"?state.schedules.find(row=>row.start<=day&&day<=row.end):null;
 return {theme:current?.theme||state.activeTheme,animations:state.animations};
}
export function themeCopy(id){
 const copy=validTheme(id)?THEMES[id].copy:null;
 return copy?Object.fromEntries(["bs","en"].map(lang=>[lang,Object.fromEntries(COPY_IDS.map((key,i)=>[key,copy[lang][i]]))])):null;
}
// The decorative layer is semantic-free, shared by homepage and cards.
export const ornamentMarkup='<div class="seasonal-ornaments" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><b></b><b></b></div>';
export function seasonalHTML(html,{theme:id,animations},preview=false){
 if(!validTheme(id)||id==="original")return html;
 const copy=themeCopy(id);
 html=html.replace(/<html\b/i,'<html data-seasonal="'+id+'" data-seasonal-motion="'+(animations?"on":"off")+'"');
 html=html.replace(/<\/head>/i,()=>'<link rel="stylesheet" href="/assets/seasonal.css?v=1"><script>window.MagnolijaSeasonalCopy='+JSON.stringify(copy).replace(/</g,"\\u003c")+';</script></head>');
 html=html.replace(/(<section class="hero hero-white-magnolia"[^>]*>)/,(_,opening)=>opening+ornamentMarkup);
 for(const [key,value] of Object.entries(copy.bs)){
  const re=new RegExp('(<([a-z][a-z0-9]*)\\b[^>]*\\bid="'+key+'"[^>]*>)[\\s\\S]*?(<\\/\\2>)','i');
  html=html.replace(re,(_,opening,tag,closing)=>opening+value.replaceAll("&","&amp;").replaceAll("<","&lt;")+closing);
 }
 if(preview)html=html.replace(/<head>/i,'<head><meta name="robots" content="noindex,nofollow">');
 return html;
}
