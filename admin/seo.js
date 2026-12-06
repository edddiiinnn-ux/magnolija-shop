const SEO_PAGES=[
{path:"/",label:"Početna stranica"},
{path:"/cvjecara-tuzla.html",label:"Cvjećara Tuzla"},
{path:"/buketi-tuzla.html",label:"Buketi Tuzla"},
{path:"/ruze-tuzla.html",label:"Ruže Tuzla"},
{path:"/about.html",label:"O nama"},
{path:"/delivery.html",label:"Dostava"},
{path:"/gallery.html",label:"Galerija"},
{path:"/services.html",label:"Usluge i dekoracije"},
{path:"/terms.html",label:"Uslovi kupovine"},
{path:"/cvijece-za-rodjendan-tuzla.html",label:"Cvijeće za rođendan"},
{path:"/cvijece-za-godisnjicu-tuzla.html",label:"Cvijeće za godišnjicu"},
{path:"/cvijece-za-dan-zaljubljenih-tuzla.html",label:"Dan zaljubljenih"},
{path:"/cvijece-za-8-mart-tuzla.html",label:"Cvijeće za 8. mart"},
{path:"/posebne-prilike-tuzla.html",label:"Posebne prilike"},
{path:"/kako-odabrati-buket.html",label:"Kako odabrati buket"}
];
const SEO_DEFAULTS={
"/":{title:"Cvjećara Magnolija Tuzla | Buketi i dostava cvijeća",description:"Cvjećara Magnolija u Tuzli – naručite ruže, bukete i cvjetne aranžmane online. Lokalna dostava dostupna je samo u Tuzli i Kalesiji, po cijeni od 7 KM."},
"/cvjecara-tuzla.html":{title:"Cvjećara Tuzla – Buketi i dostava cvijeća | Magnolija",description:"Tražite cvjećaru u Tuzli? Cvjećara Magnolija priprema bukete ruža, cvjetne aranžmane i poklon-boxeve. Naručite online i dogovorite dostavu u Tuzli."},
"/buketi-tuzla.html":{title:"Buketi Tuzla – Cvjećara Magnolija | Naručite online",description:"Tražite buket u Tuzli? Cvjećara Magnolija priprema bukete za rođendane, godišnjice i posebne prilike. Pregledajte ponudu i dogovorite dostavu."},
"/ruze-tuzla.html":{title:"Ruže Tuzla – Buketi od ruža | Cvjećara Magnolija",description:"Naručite ruže u Tuzli iz Cvjećare Magnolija. Pronađite buket ruža za rođendan, godišnjicu ili znak pažnje i dogovorite dostavu."},
"/about.html":{title:"Cvjećara Magnolija Tuzla | O nama",description:"Cvjećara Magnolija iz Tuzle – upoznajte našu cvjećaru, način izrade buketa i cvjetnih aranžmana za rođendane, godišnjice i posebne trenutke."},
"/delivery.html":{title:"Dostava cvijeća Tuzla i Kalesija | Magnolija",description:"Naručite bukete i cvjetne aranžmane iz Cvjećare Magnolija. Dostava je dostupna samo u Tuzli i Kalesiji i iznosi 7 KM."},
"/gallery.html":{title:"Galerija buketa i cvijeća | Magnolija Tuzla",description:"Pogledajte fotografije buketa, cvjetnih aranžmana i poklon ideja Cvjećare Magnolija iz Tuzle. Inspiracija za posebne trenutke."},
"/services.html":{title:"Cvjetne dekoracije događaja | Magnolija Tuzla",description:"Cvjećara Magnolija Tuzla izrađuje cvjetne dekoracije za vjenčanja, rođendane, porodične proslave i poslovne događaje."},
"/terms.html":{title:"Uslovi kupovine i dostave | Magnolija",description:"Informacije o naručivanju, plaćanju pouzećem i lokalnoj dostavi Cvjećare Magnolija: dostava je dostupna samo u Tuzli i Kalesiji i iznosi 7 KM."},
"/cvijece-za-rodjendan-tuzla.html":{title:"Cvijeće za rođendan Tuzla | Rođendanski buketi – Magnolija",description:"Odaberite rođendanski buket ili cvjetni poklon iz ponude Cvjećare Magnolija u Tuzli i dogovorite dostavu."},
"/cvijece-za-godisnjicu-tuzla.html":{title:"Cvijeće za godišnjicu Tuzla | Buketi – Magnolija",description:"Pronađite cvijeće i buket za godišnjicu u Cvjećari Magnolija Tuzla. Pregledajte ponudu i dogovorite dostavu."},
"/cvijece-za-dan-zaljubljenih-tuzla.html":{title:"Cvijeće za Dan zaljubljenih Tuzla | Magnolija",description:"Izaberite cvijeće i buket za Dan zaljubljenih u Cvjećari Magnolija Tuzla. Naručite online i dogovorite dostavu."},
"/cvijece-za-8-mart-tuzla.html":{title:"Cvijeće za 8. mart Tuzla | Magnolija",description:"Pronađite cvijeće, ruže i poklon za 8. mart u Cvjećari Magnolija Tuzla. Pregledajte ponudu i dogovorite dostavu."},
"/posebne-prilike-tuzla.html":{title:"Cvijeće za posebne prilike Tuzla | Magnolija",description:"Buket za rođendan, godišnjicu, zahvalnicu ili posebnu priliku. Pogledajte ponudu Cvjećare Magnolija Tuzla."},
"/kako-odabrati-buket.html":{title:"Kako odabrati buket cvijeća | Savjeti – Magnolija",description:"Saznajte kako odabrati buket prema prilici, bojama i poruci koju želite prenijeti uz cvijeće."}
};
const $seo=id=>document.getElementById(id);
async function seoApi(method="GET",body){const response=await fetch("/api/admin?resource=seo",{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+((window.MagnoliaNative?localStorage:sessionStorage).getItem("magnolija-admin-token")||"")},credentials:"include",body:body?JSON.stringify(body):undefined});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"SEO postavke nisu dostupne.");return data;}
function seoEscape(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderSeoEditor(data){const root=$seo("seoEditor");if(!root)return;root.innerHTML=SEO_PAGES.map(page=>{const value={...SEO_DEFAULTS[page.path],...(data[page.path]||{})};return '<article class="seo-page-card" data-seo-path="'+page.path+'"><span class="seo-page-label">'+page.label+'</span><h3>'+page.label+'</h3><p class="seo-url">https://cvjecaramagnolija.com'+(page.path==="/"?"":page.path)+'</p><label>SEO naslov</label><input data-seo-title maxlength="120" value="'+seoEscape(value.title)+'" placeholder="Naslov stranice"><div class="seo-count"><span>Preporuka: približno 50–60 znakova</span><span data-title-count></span></div><label>SEO opis</label><textarea data-seo-description maxlength="320" placeholder="Kratak opis stranice">'+seoEscape(value.description)+'</textarea><div class="seo-count"><span>Preporuka: približno 140–160 znakova</span><span data-description-count></span></div><div class="seo-preview"><strong data-preview-title>'+seoEscape(value.title)+'</strong><span data-preview-description>'+seoEscape(value.description)+'</span></div></article>';}).join("");root.querySelectorAll(".seo-page-card").forEach(card=>{const title=card.querySelector("[data-seo-title]"),description=card.querySelector("[data-seo-description]");const update=()=>{card.querySelector("[data-title-count]").textContent=title.value.length+" znakova";card.querySelector("[data-description-count]").textContent=description.value.length+" znakova";card.querySelector("[data-preview-title]").textContent=title.value||"Naslov stranice";card.querySelector("[data-preview-description]").textContent=description.value||"Opis stranice";};title.addEventListener("input",update);description.addEventListener("input",update);update();});}
async function loadSeo(){try{const data=await seoApi();renderSeoEditor(data||{});$seo("seoStatus").textContent="SEO postavke su učitane. Možete urediti svih 9 stranica."; }catch(error){$seo("seoStatus").textContent=error.message;}}
$seo("seoSave")?.addEventListener("click",async()=>{const data={};document.querySelectorAll(".seo-page-card").forEach(card=>{data[card.dataset.seoPath]={title:card.querySelector("[data-seo-title]").value.trim(),description:card.querySelector("[data-seo-description]").value.trim()};});if(Object.values(data).some(x=>!x.title||!x.description)){ $seo("seoStatus").textContent="Svaka stranica mora imati naslov i opis.";return;}try{await seoApi("PUT",data);$seo("seoStatus").textContent="SEO postavke su sačuvane i odmah se primjenjuju na javnim stranicama."; }catch(error){$seo("seoStatus").textContent=error.message;}});
document.querySelector('[data-tab="seo"]')?.addEventListener("click",loadSeo);
window.MagnoliaLoadSeo=loadSeo;
