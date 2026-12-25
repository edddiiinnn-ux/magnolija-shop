/* Magnolija Seasonal Studio — shared presets, scheduling and storefront renderer. */
(function(root){
"use strict";
const themes=[["original","Originalna Magnolija","Original Magnolija","#29392e","#f8f4ed","#e9ede5","#9c8464","✿","magnolija-white-transparent-v3.webp","Cvjećara","Magnolija Tuzla.","Cvjećara Magnolija","Tuzla","","","","","",""],["new-year","Nova godina","New Year","#293b35","#f8f3e9","#e4ece5","#a58038","✧","magnolija-white-transparent-v3.webp","Neka nova godina","procvjeta.","Let the new year","bloom.","Dočekajte nove početke uz cvijeće, toplinu i pažnju.","Welcome new beginnings with flowers, warmth and care.","Zlatni trenuci. Novi počeci.","Golden moments. New beginnings."],["valentine","Valentinovo","Valentine’s Day","#711e38","#fff2f2","#f3dce4","#a33456","♥","buket-crveni.jpg","Ljubav u","svakoj latici.","Love in","every petal.","Recite volim te buketom koji govori više od riječi.","Say I love you with flowers that speak louder than words.","Cvijeće za dvoje.","Flowers for two."],["women","8. mart","Women’s Day","#753d59","#fff6ef","#f2dce9","#b0517e","✿","aranazman-roze.webp","Za žene koje","čine svijet ljepšim.","For women who","make the world bloom.","Nježne boje i pažljivo odabrani buketi za svaku posebnu ženu.","Soft shades and lovingly chosen flowers for every extraordinary woman.","Pažnja koja se pamti.","A gesture to remember."],["eid","Bajram","Eid","#205444","#f8f4e5","#dfece4","#9b7633","☾","magnolija-white-transparent-v3.webp","Bajram","u znaku radosti.","Eid","filled with joy.","Neka cvijeće donese toplinu, mir i lijepe želje vašim najdražima.","Bring warmth, peace and heartfelt wishes to loved ones with flowers.","Bajram šerif mubarek olsun.","Eid Mubarak."],["christmas","Božić","Christmas","#683a32","#fff7ee","#e1e9df","#a34439","✶","magnolija-white-transparent-v3.webp","Toplina","božićnih trenutaka.","The warmth of","Christmas moments.","Cvjetni darovi za dom ispunjen bliskošću i prazničnom čarolijom.","Floral gifts for a home filled with closeness and festive magic.","Sretan Božić.","Merry Christmas."],["prom","Mature","Prom","#603953","#fcf2ef","#ece4fa","#a27895","✦","box-roze.jpg","Veče koje","se pamti.","A night to","remember.","Proslavite maturu s buketom koji prati vaš poseban trenutak.","Celebrate prom with flowers for your special moment.","Sjaj za velike trenutke.","Sparkle for big moments."],["graduation","Diplomske svečanosti","Graduation","#263f60","#f7f4ed","#e1eaf4","#a17a38","✷","buket-plavi.webp","Čestitamo na","velikom uspjehu.","Congratulations","on your achievement.","Označite novi početak cvijećem za trud, znanje i uspjeh.","Mark a new beginning with flowers celebrating hard work and success.","Za budućnost koja cvjeta.","For a future in bloom."],["wedding","Vjenčanja","Weddings","#465846","#fdf8f0","#e8ede2","#a88d64","❋","magnolija-white-transparent-v3.webp","Za vaše","zauvijek.","For your","forever.","Cvijeće za ljubav, svečanost i uspomene koje ostaju.","Flowers for love, celebration and lasting memories.","Nježnost u svakom detalju.","Grace in every detail."],["teacher","Dan učitelja","Teachers’ Day","#765132","#fdf6e9","#eee2cd","#96713a","❊","aranazman-roze.webp","Hvala što","nas učite rasti.","Thank you for","helping us grow.","Mali cvjetni znak zahvalnosti za velike životne lekcije.","A floral gesture of thanks for life's important lessons.","Hvala za svaki korak.","Thank you for every step."],["mother","Majčin dan","Mother’s Day","#823f57","#fff5ed","#f4e0e7","#b25d81","❀","box-roze.jpg","Za ljubav","bez granica.","For a love","without limits.","Obradujte mamu cvijećem, toplinom i porukom od srca.","Surprise Mum with flowers, warmth and a heartfelt message.","Najljepše riječi za mamu.","The sweetest words for Mum."]];
const catalog=Object.freeze(Object.fromEntries(themes.map(([id,bs,en,ink,bg,soft,accent,motif,image,first,second,firstEn,secondEn,desc,descEn,note,noteEn])=>[id,Object.freeze({id,bs,en,ink,bg,soft,accent,motif,image:"/uploads/"+image,first,second,firstEn,secondEn,desc,descEn,note,noteEn})])));
const valid=id=>typeof id==="string"&&Object.hasOwn(catalog,id);
const dateString=d=>new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const isDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+"T12:00:00Z"))&&new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;
function normalize(c={}){
 return {active:valid(c.seasonalTheme)?c.seasonalTheme:"original",scheduled:valid(c.seasonalScheduledTheme)&&c.seasonalScheduledTheme!=="original"?c.seasonalScheduledTheme:"",start:isDate(c.seasonalStart)?c.seasonalStart:"",end:isDate(c.seasonalEnd)?c.seasonalEnd:"",motion:c.seasonalAnimations!==false&&c.seasonalAnimations!=="off"};
}
function resolve(c={},date=new Date()){
 const s=normalize(c),today=dateString(date);
 return {id:s.scheduled&&s.start&&s.end&&s.start<=s.end&&today>=s.start&&today<=s.end?s.scheduled:s.active,motion:s.motion};
}
let lastId="",originalImage=null;
function apply(c={},language="bs",doc=document){
 const hero=doc.querySelector(".hero.hero-white-magnolia");
 if(!hero)return;
 let selection=resolve(c);
 // The preview is only available inside the administrator's same-origin iframe;
 // it never writes to the database or changes another visitor's theme.
 try{if(root.parent!==root&&root.parent.location.origin===root.location.origin){
 const query=new URLSearchParams(root.location.search),id=query.get("seasonalPreview");
 if(valid(id))selection={id,motion:query.get("seasonalMotion")!=="off"};
 }}catch{}
 const theme=catalog[selection.id],img=doc.getElementById("heroImage");
 if(img&&!originalImage)originalImage={src:img.getAttribute("src"),alt:img.getAttribute("alt")};
 if(theme.id==="original"){
  if(lastId&&lastId!=="original"&&img&&originalImage){img.setAttribute("src",originalImage.src);img.setAttribute("alt",originalImage.alt);}
  delete doc.documentElement.dataset.mgSeason;delete doc.documentElement.dataset.mgSeasonMotion;
  hero.querySelector(".seasonal-decoration")?.remove();
  lastId=theme.id;return;
 }
 doc.documentElement.dataset.mgSeason=theme.id;doc.documentElement.dataset.mgSeasonMotion=selection.motion?"on":"off";
 const en=language==="en",set=(id,value)=>{const el=doc.getElementById(id);if(el)el.textContent=value;};
 set("announcement",(en?theme.en:theme.bs)+" · "+(en?"Flowers by Magnolija":"Cvijeće iz Magnolije"));
 set("heroEyebrow",en?"MAGNOLIJA • "+theme.en.toUpperCase():"MAGNOLIJA • "+theme.bs.toUpperCase());
 set("heroTitleFirst",en?theme.firstEn:theme.first);set("heroTitleSecond",en?theme.secondEn:theme.second);
 set("heroDescription",en?theme.descEn:theme.desc);set("heroNote",en?theme.noteEn:theme.note);
 set("heroButton",en?"Explore our flowers":"Istraži cvjetnu ponudu");
 if(img){if(img.getAttribute("src")!==theme.image)img.setAttribute("src",theme.image);img.alt=en?"Floral arrangement by Magnolija":"Cvjetni aranžman Magnolija";}
 if(lastId!==theme.id||!hero.querySelector(".seasonal-decoration")){
  hero.querySelector(".seasonal-decoration")?.remove();
  const decor=doc.createElement("div");decor.className="seasonal-decoration";decor.setAttribute("aria-hidden","true");
  for(let n=0;n<14;n++){const item=doc.createElement("span");item.textContent=n%4===0?"·":theme.motif;item.style.setProperty("--x",String((n*37+9)%100)+"%");item.style.setProperty("--y",String((n*23+6)%95)+"%");item.style.setProperty("--s",String(12+n%4*10)+"px");item.style.setProperty("--delay",String(-n*.65)+"s");decor.append(item);}
  hero.append(decor);
 }
 lastId=theme.id;
}
root.MagnolijaSeasonal=Object.freeze({catalog,valid,normalize,resolve,isDate,dateString,apply});
})(typeof window!=="undefined"?window:globalThis);
