import {THEMES,THEME_IDS,DEFAULT_SEASONAL,safeSeasonal,validateSeasonal,resolveSeasonal,sarajevoDay,ornamentMarkup} from "../assets/seasonal-themes.js?v=1";
const $=id=>document.getElementById(id);
const token=()=>window.MagnoliaNative?localStorage.getItem("magnolija-admin-token"):(localStorage.getItem("magnolija-admin-token")||sessionStorage.getItem("magnolija-admin-token"));
let saved=null,etag=null,busy=false,selected="original",initialized=false,dirty=false;
const clone=x=>structuredClone(x);
function status(message,error=false){$("seasonalStatus").textContent=message;$("seasonalStatus").dataset.error=String(error);}
function setBusy(value){busy=value;document.querySelectorAll("#panel-seasonal button,#panel-seasonal input,#panel-seasonal select").forEach(el=>{if(el.id!=="seasonalClosePreview")el.disabled=value||!saved;});}
async function request(method="GET",body){
 const response=await fetch("/api/admin?resource=seasonal",{method,credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json",Authorization:"Bearer "+(token()||""),...(method==="PUT"?{"If-Match":etag}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await response.json();
 if(!response.ok)throw new Error(data.error||"Greška pri povezivanju.");
 const next=response.headers.get("ETag");if(!next)throw new Error("Server još ne podržava spremanje sezonskih postavki.");
 etag=next.replace(/^W\//i,"");return data;
}
const name=id=>THEMES[id]?.name||THEMES.original.name;
const options=(current)=>THEME_IDS.map(id=>'<option value="'+id+'"'+(current===id?' selected':'')+'>'+name(id)+'</option>').join("");
function renderCards(){
 const active=resolveSeasonal(saved||DEFAULT_SEASONAL).theme;
 $("seasonalCards").innerHTML=THEME_IDS.map(id=>{
  const t=THEMES[id],title=t.copy?t.copy.bs[1]+" "+t.copy.bs[2]:"Cvjećara Magnolija Tuzla.";
  return '<article class="seasonal-theme-card" data-active="'+(active===id)+'"><div class="seasonal-card-art" data-seasonal="'+id+'" data-seasonal-motion="off">'+ornamentMarkup+'<div class="seasonal-card-title">'+title+'</div><img src="/uploads/magnolija-white-transparent-v3.webp" alt="" loading="lazy" decoding="async"></div><div class="seasonal-card-body"><h3>'+t.name+'</h3><p>'+t.en+(active===id?' · Aktivna tema':'')+'</p><div class="seasonal-palette" aria-label="Paleta boja">'+t.colors.map(color=>'<span style="background:'+color+'"></span>').join("")+'</div><div class="seasonal-actions"><button type="button" class="secondary" data-theme-preview="'+id+'">Pregled</button><button type="button" class="primary" data-theme-activate="'+id+'">Aktiviraj</button></div></div></article>';
 }).join("");
}
function summary(){
 const active=resolveSeasonal(saved);
 $("seasonalActive").textContent=name(active.theme);
 $("seasonalModeLabel").textContent=saved.mode==="schedule"?"Automatski":"Ručno";
 $("seasonalMotionLabel").textContent=saved.animations?"Uključene":"Isključene";
}
function scheduleRow(row={theme:"original",start:sarajevoDay(),end:sarajevoDay()}){
 const el=document.createElement("div");el.className="seasonal-row";
 el.innerHTML='<label>Tema<select data-field="theme">'+options(row.theme)+'</select></label><label>Od<input type="date" data-field="start"></label><label>Do (uključivo)<input type="date" data-field="end"></label><button type="button" class="secondary" data-remove-row aria-label="Ukloni termin">Ukloni</button>';
 el.querySelector('[data-field="start"]').value=row.start;el.querySelector('[data-field="end"]').value=row.end;
 $("seasonalSchedule").append(el);
}
function fill(){
 $("seasonalMode").value=saved.mode;$("seasonalAnimations").checked=saved.animations;
 $("seasonalSchedule").replaceChildren();saved.schedules.forEach(scheduleRow);
 dirty=false;renderCards();summary();
}
function readDraft(){
 return validateSeasonal({activeTheme:saved.activeTheme,mode:$("seasonalMode").value,animations:$("seasonalAnimations").checked,schedules:[...$("seasonalSchedule").querySelectorAll(".seasonal-row")].map(row=>Object.fromEntries([...row.querySelectorAll("[data-field]")].map(input=>[input.dataset.field,input.value])))});
}
async function persist(next,message){
 if(busy||!saved)return;
 setBusy(true);status("Spremam globalne postavke…");
 try{
  next=validateSeasonal(next);await request("PUT",next);saved=clone(next);window.MagnoliaAdminUpdateResource?.("seasonal",saved);fill();status(message);
 }catch(error){status(error.message+" Ako je druga sesija promijenila podatke, ponovo otvorite Studio.",true);}
 finally{setBusy(false);}
}
function activate(id){
 if(!saved||busy)return;
 // An explicit activation immediately overrides schedules, without deleting them.
 if(dirty&&!confirm("Aktivacija će sačuvati odabranu temu i prethodno spremljene postavke. Nespremljene promjene rasporeda će biti odbačene. Nastaviti?"))return;
 persist({...saved,activeTheme:id,mode:"manual"},"Aktivirana tema: "+name(id)+". Primjenjuje se pri sljedećem otvaranju web-shopa.");
}
function preview(id){
 selected=id;$("seasonalPreviewName").textContent=name(id);
 const source=new URL("/",location.origin);source.searchParams.set("visualPreview","1");source.searchParams.set("seasonalPreview",id);source.searchParams.set("seasonalMotion",$("seasonalAnimations").checked?"on":"off");
 $("seasonalPreviewFrame").src=source.href;
 $("seasonalPreviewDialog").showModal();
}
function setup(){
 $("seasonalCards").addEventListener("click",event=>{
  const view=event.target.closest("[data-theme-preview]"),apply=event.target.closest("[data-theme-activate]");
  if(view)preview(view.dataset.themePreview);
  if(apply)activate(apply.dataset.themeActivate);
 });
 $("seasonalReset").addEventListener("click",()=>activate("original"));
 $("seasonalAdd").addEventListener("click",()=>{if($("seasonalSchedule").children.length>=24)return status("Najviše 24 termina.",true);scheduleRow();dirty=true;});
 $("seasonalSchedule").addEventListener("click",event=>{if(event.target.closest("[data-remove-row]")){event.target.closest(".seasonal-row").remove();dirty=true;}});
 $("seasonalSchedule").addEventListener("input",()=>dirty=true);
 $("seasonalMode").addEventListener("change",()=>dirty=true);
 $("seasonalAnimations").addEventListener("change",()=>dirty=true);
 $("seasonalSave").addEventListener("click",()=>{try{persist(readDraft(),"Globalne postavke i raspored su sačuvani.");}catch(error){status(error.message,true);}});
 $("seasonalClosePreview").addEventListener("click",()=>$("seasonalPreviewDialog").close());
 $("seasonalPreviewDialog").addEventListener("close",()=>$("seasonalPreviewFrame").removeAttribute("src"));
 $("seasonalDesktop").addEventListener("click",()=>$("seasonalPreviewFrame").parentElement.dataset.mobile="false");
 $("seasonalMobile").addEventListener("click",()=>$("seasonalPreviewFrame").parentElement.dataset.mobile="true");
 $("seasonalActivatePreview").addEventListener("click",()=>{$("seasonalPreviewDialog").close();activate(selected);});
}
export async function openSeasonalStudio(){
 if(!initialized){initialized=true;setup();}
 if(busy)return;
 if(dirty&&!confirm("Ponovo učitati globalne postavke? Nespremljene promjene će biti odbačene."))return;
 saved=null;etag=null;setBusy(true);status("Učitavam globalne postavke…");
 try{saved=safeSeasonal(await request());fill();status("Postavke su učitane. Odaberite temu ili pregledajte njen izgled prije aktivacije.");}
 catch(error){saved=null;status(error.message,true);}
 finally{setBusy(false);}
}
