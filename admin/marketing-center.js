(() => {
  const $ = id => document.getElementById(id);
  const STORAGE_KEY = "magnolija-marketing-campaigns-v1";
  const sources = {instagram:"instagram",facebook:"facebook",tiktok:"tiktok",google:"google",whatsapp:"whatsapp",email:"email",other:"other"};
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const read = () => { try { const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]"); return Array.isArray(value)?value:[]; } catch { return []; } };
  const write = items => localStorage.setItem(STORAGE_KEY,JSON.stringify(items.slice(0,100)));
  let currentUrl = "";
  function render() {
    const target=$("utmCampaignList"); if(!target) return;
    const items=read();
    if(!items.length){target.innerHTML='<div class="empty">Još nema sačuvanih kampanja. Napravi prvi link iznad.</div>';return;}
    target.innerHTML=items.map((item,index)=>'<div class="utm-campaign-row"><div><strong>'+esc(item.name)+'</strong><small>'+esc(item.platformLabel)+' · '+esc(item.mediumLabel)+' · '+esc(item.createdAt)+'</small><small>'+esc(item.url)+'</small></div><div class="utm-campaign-actions"><button type="button" data-copy="'+index+'">Kopiraj</button><button type="button" data-open="'+index+'">Otvori ↗</button><button type="button" data-delete="'+index+'">Obriši</button></div></div>').join("");
  }
  $("utmBuilderForm")?.addEventListener("submit",event=>{
    event.preventDefault();
    try {
      const name=$("utmCampaign").value.trim();
      const platform=$("utmPlatform").value;
      const medium=$("utmMedium").value;
      const destination=new URL($("utmDestination").value.trim());
      if(!["https:","http:"].includes(destination.protocol)) throw new Error("Unesi ispravnu web-adresu.");
      destination.searchParams.set("utm_source",sources[platform]||"other");
      destination.searchParams.set("utm_medium",medium);
      destination.searchParams.set("utm_campaign",name.toLocaleLowerCase("bs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));
      const content=$("utmContent").value.trim(); if(content) destination.searchParams.set("utm_content",content);
      currentUrl=destination.toString();
      $("utmGeneratedUrl").value=currentUrl;
      $("utmOpen").href=currentUrl;
      $("utmResult").hidden=false;
      $("utmCopyStatus").textContent="Link je spreman. Kopiraj ga i koristi baš u objavi ili oglasu ove kampanje.";
      const items=read();
      items.unshift({name,platform,platformLabel:$("utmPlatform").selectedOptions[0].textContent,medium,mediumLabel:$("utmMedium").selectedOptions[0].textContent,url:currentUrl,createdAt:new Date().toLocaleDateString("bs-BA")});
      write(items);render();
    } catch(error) { $("utmCopyStatus").textContent=error.message||"Provjeri unesene podatke."; $("utmResult").hidden=false; }
  });
  $("utmCopy")?.addEventListener("click",async()=>{
    if(!currentUrl)return;
    try { await navigator.clipboard.writeText(currentUrl); $("utmCopyStatus").textContent="Link je kopiran."; }
    catch { $("utmGeneratedUrl").focus(); $("utmGeneratedUrl").select(); $("utmCopyStatus").textContent="Označio sam link. Kopiraj ga kombinacijom Ctrl+C."; }
  });
  $("utmCampaignList")?.addEventListener("click",async event=>{
    const button=event.target.closest("button");if(!button)return;
    const index=Number(button.dataset.copy??button.dataset.open??button.dataset.delete);
    const items=read();const item=items[index];if(!item)return;
    if(button.hasAttribute("data-delete")){items.splice(index,1);write(items);render();return;}
    if(button.hasAttribute("data-open")){window.open(item.url,"_blank","noopener");return;}
    try{await navigator.clipboard.writeText(item.url);button.textContent="Kopirano";}catch{window.prompt("Kopiraj link kampanje:",item.url);}
  });
  $("utmClearAll")?.addEventListener("click",()=>{
    if(!read().length)return;
    if(!confirm("Obrisati sve sačuvane linkove kampanja iz ovog preglednika?"))return;
    localStorage.removeItem(STORAGE_KEY);render();
  });
  document.querySelector('[data-tab="marketing-center"]')?.addEventListener("click",render);
  render();
})();