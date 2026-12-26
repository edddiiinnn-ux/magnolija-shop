import { resourceVersionHeaders, captureResourceVersions } from "./resource-versions.js?v=20261206-resource-cas-40";
(() => {
  const $ = id => document.getElementById(id);
  const token = () => (window.MagnoliaNative?localStorage:sessionStorage).getItem("magnolija-admin-token") || "";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let campaigns = [];
  let currentUrl = "";
  let loadedOnce = false;
  async function api(method = "GET", body = null) {
    const resource = "utmCampaigns";
    const response = await fetch("/api/admin?resource=utmCampaigns", {
      method,
      headers: {"Content-Type":"application/json", ...(token() ? {Authorization:"Bearer "+token()} : {}), ...resourceVersionHeaders(resource,method,"marketing")},
      credentials:"include",
      cache:"no-store",
      body: body === null ? undefined : JSON.stringify(body)
    });
    captureResourceVersions(resource,response,method,"marketing");
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Greška " + response.status);
    return data;
  }
  function status(message, error = false) {
    const node = $("utmCopyStatus");
    if (node) node.textContent = message;
    const result = $("utmResult");
    if (result) result.hidden = false;
    if (node) node.style.color = error ? "#a33" : "";
  }
  function render() {
    const target = $("utmCampaignList");
    if (!target) return;
    if (!campaigns.length) {
      target.innerHTML = '<div class="empty">Još nema sačuvanih kampanja. Napravi prvi link iznad.</div>';
      return;
    }
    target.innerHTML = campaigns.map((item,index) =>
      '<div class="utm-campaign-row"><div><strong>'+esc(item.name)+'</strong><small>'+esc(item.platformLabel)+' · '+esc(item.mediumLabel)+' · '+esc(item.createdAt)+'</small><small>'+esc(item.url)+'</small></div><div class="utm-campaign-actions"><button type="button" data-copy="'+index+'">Kopiraj</button><button type="button" data-open="'+index+'">Otvori ↗</button><button type="button" data-delete="'+index+'">Obriši</button></div></div>'
    ).join("");
  }
  async function load() {
    if (loadedOnce) return;
    try {
      const rows = await api();
      campaigns = Array.isArray(rows) ? rows : [];
      render();
      loadedOnce = true;
    } catch (error) {
      const target = $("utmCampaignList");
      if (target) target.innerHTML = '<div class="empty">Kampanje nije moguće učitati: '+esc(error.message)+'</div>';
    }
  }
  async function save(next) {
    const previous = campaigns;
    campaigns = next.slice(0,100);
    render();
    try {
      await api("PUT", campaigns);
      status("Link kampanje je sačuvan u administraciji.");
    } catch (error) {
      campaigns = previous;
      render();
      status("Nije sačuvano: "+error.message, true);
      throw error;
    }
  }
  const sources = {instagram:"instagram",facebook:"facebook",tiktok:"tiktok",google:"google",whatsapp:"whatsapp",email:"email",other:"other"};
  $("utmBuilderForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const name = $("utmCampaign").value.trim();
      const platform = $("utmPlatform").value;
      const medium = $("utmMedium").value;
      const destination = new URL($("utmDestination").value.trim());
      if (!["https:","http:"].includes(destination.protocol)) throw new Error("Unesi ispravnu web-adresu.");
      destination.searchParams.set("utm_source", sources[platform] || "other");
      destination.searchParams.set("utm_medium", medium);
      destination.searchParams.set("utm_campaign", name.toLocaleLowerCase("bs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));
      const content = $("utmContent").value.trim();
      if (content) destination.searchParams.set("utm_content", content);
      currentUrl = destination.toString();
      $("utmGeneratedUrl").value = currentUrl;
      $("utmOpen").href = currentUrl;
      $("utmResult").hidden = false;
      const item = {name,platform,platformLabel:$("utmPlatform").selectedOptions[0].textContent,medium,mediumLabel:$("utmMedium").selectedOptions[0].textContent,url:currentUrl,createdAt:new Date().toLocaleDateString("bs-BA")};
      await save([item,...campaigns]);
    } catch (error) {
      status(error.message || "Provjeri unesene podatke.", true);
    }
  });
  $("utmCopy")?.addEventListener("click", async () => {
    if (!currentUrl) return;
    try { await navigator.clipboard.writeText(currentUrl); status("Link je kopiran."); }
    catch { $("utmGeneratedUrl").focus(); $("utmGeneratedUrl").select(); status("Link je označen. Kopiraj ga kombinacijom Ctrl+C."); }
  });
  $("utmCampaignList")?.addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button) return;
    const index = Number(button.dataset.copy ?? button.dataset.open ?? button.dataset.delete);
    const item = campaigns[index];
    if (!item) return;
    if (button.hasAttribute("data-delete")) {
      if (!confirm("Obrisati ovaj link kampanje iz administracije?")) return;
      try { await save(campaigns.filter((_,i) => i !== index)); } catch {}
      return;
    }
    if (button.hasAttribute("data-open")) { window.open(item.url,"_blank","noopener"); return; }
    try { await navigator.clipboard.writeText(item.url); button.textContent = "Kopirano"; }
    catch { window.prompt("Kopiraj link kampanje:",item.url); }
  });
  $("utmClearAll")?.addEventListener("click", async () => {
    if (!campaigns.length) return;
    if (!confirm("Obrisati sve sačuvane linkove kampanja iz administracije?")) return;
    try { await save([]); } catch {}
  });
  $("mgCopyForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=$("mgCopyForm").querySelector('button[type="submit"]');
    const product=$("mgCopyProduct").value.trim(),occasion=$("mgCopyOccasion").value,tone=$("mgCopyTone").value,price=$("mgCopyPrice").value.trim(),flowers=$("mgCopyFlowers")?.value.trim()||"",colors=$("mgCopyColors")?.value.trim()||"";
    if(!product){status("Unesi naziv buketa ili proizvoda.",true);return;}
    button.disabled=true;button.textContent="AI priprema sadržaj…";$("mgCopyStatus").textContent="AI generiše opis proizvoda, SEO i objave. Sačekaj trenutak.";
    try{
      const response=await fetch("/api/admin/marketing-ai",{method:"POST",headers:{"Content-Type":"application/json",...(token()?{Authorization:"Bearer "+token()}: {})},credentials:"include",cache:"no-store",body:JSON.stringify({action:"copy",product,occasion,tone,price,flowers,colors})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"AI generisanje nije uspjelo.");
      const result=data.result||{};
      const output="OPIS PROIZVODA\n"+(result.description||"")+
        "\n\nSEO NASLOV\n"+(result.seoTitle||"")+"\n\nSEO META OPIS\n"+(result.seoDescription||"")+
        "\n\nINSTAGRAM OBJAVA\n"+(result.instagramCaption||"")+"\n\nFACEBOOK OBJAVA\n"+(result.facebookCaption||"")+
        "\n\nREELS TEKST\n"+(result.reelText||"")+"\n\nHASHTAGOVI\n"+(result.hashtags||"")+"\n\n--- BRIEF ZA VIZUAL ---\n"+(result.visualBrief||"");
      $("mgCopyOutput").value=output;$("mgCopyStatus").textContent="AI sadržaj je generisan. Provjeri detalje i cijenu prije objave.";
    }catch(error){$("mgCopyStatus").textContent=error.message||"AI servis nije dostupan."; }
    finally{button.disabled=false;button.textContent="Generiši AI opise i objave";}
  });
  async function mgCopy(value){try{await navigator.clipboard.writeText(value);$("mgCopyStatus").textContent="Kopirano.";}catch{$("mgCopyStatus").textContent="Kopiranje nije dostupno; označi tekst ručno.";}}
  $("mgCopyText")?.addEventListener("click",()=>mgCopy($("mgCopyOutput").value.split("\n\n--- BRIEF ZA VIZUAL ---")[0]));
  $("mgCopyVisualPrompt")?.addEventListener("click",()=>mgCopy($("mgCopyOutput").value.split("--- BRIEF ZA VIZUAL ---")[1]||"Prvo generiši tekst objave."));
  $("mgQrForm")?.addEventListener("submit",event=>{
    event.preventDefault();
    try{const url=new URL($("mgQrUrl").value.trim());if(!["https:","http:"].includes(url.protocol))throw new Error("Neispravan link.");
      const qr="https://api.qrserver.com/v1/create-qr-code/?size=800x800&format=png&margin=16&data="+encodeURIComponent(url.toString());
      $("mgQrImage").src=qr;$("mgQrOpen").href=qr;$("mgQrOpen").download="magnolija-qr.png";$("mgQrCaption").textContent=$("mgQrLabel").value.trim()||"Skeniraj QR kod";$("mgQrResult").hidden=false;
    }catch(error){$("mgQrCaption").textContent=error.message;}
  });
  document.querySelector('[data-tab="marketing-center"]')?.addEventListener("click",load);
})();