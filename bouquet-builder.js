(()=> {
  "use strict";
  const mount=()=>{
    if(document.getElementById("magnolija-bouquet-builder"))return;
    const products=document.getElementById("ponuda");
    if(!products)return;
    const section=document.createElement("section");
    section.id="magnolija-bouquet-builder";
    section.className="bouquet-builder";
    section.setAttribute("aria-labelledby","bouquetBuilderTitle");
    section.innerHTML=`
      <div class="bouquet-builder-inner">
        <div class="bouquet-builder-intro">
          <p class="eyebrow">BAŠ PO VAŠOJ ŽELJI</p>
          <h2 id="bouquetBuilderTitle">Kreiraj svoj <em>buket.</em></h2>
          <p>Odaberite cvijeće, boje i stil. Mi ćemo vašu ideju pretvoriti u jedinstven buket, pažljivo složen u Magnoliji.</p>
          <div class="bouquet-builder-note"><span aria-hidden="true">✿</span> Svaki buket izrađujemo ručno, prema dostupnosti sezonskog cvijeća.</div>
        </div>
        <form class="bouquet-builder-form" id="bouquetBuilderForm">
          <div class="bouquet-builder-grid">
            <label>Glavno cvijeće
              <select name="flowers" required>
                <option value="">Odaberite cvijeće</option>
                <option>Ruže</option><option>Tulipani</option><option>Ljiljani</option>
                <option>Orhideje</option><option>Sezonsko cvijeće</option><option>Kombinacija po preporuci cvjećara</option>
              </select>
            </label>
            <label>Boje buketa
              <select name="colors" required>
                <option value="">Odaberite boje</option>
                <option>Crvena i bijela</option><option>Roze i bijela</option><option>Pastelne nijanse</option>
                <option>Bijela i zelena</option><option>Šareni, veseli tonovi</option><option>Prepustite izbor cvjećaru</option>
              </select>
            </label>
            <label>Veličina / budžet
              <select name="budget" required>
                <option value="">Odaberite okvirni budžet</option>
                <option>Do 50 KM</option><option>50–80 KM</option><option>80–120 KM</option>
                <option>120–180 KM</option><option>Preko 180 KM</option>
              </select>
            </label>
            <label>Stil pakovanja
              <select name="wrap">
                <option>Elegantno, neutralno pakovanje</option><option>Minimalistički papir</option>
                <option>Romantično pakovanje</option><option>Po preporuci cvjećara</option>
              </select>
            </label>
            <label class="bouquet-builder-wide">Povod
              <select name="occasion">
                <option>Bez posebnog povoda</option><option>Rođendan</option><option>Godišnjica</option>
                <option>Iznenađenje / znak pažnje</option><option>Vjenčanje</option><option>Drugo</option>
              </select>
            </label>
            <label class="bouquet-builder-wide">Dodatna želja (opcionalno)
              <textarea name="note" rows="3" maxlength="500" placeholder="Npr. bez ljiljana, dodati eukaliptus, posebna posveta…"></textarea>
            </label>
          </div>
          <button class="primary bouquet-builder-submit" type="submit">Pošalji ideju za moj buket <span aria-hidden="true">↗</span></button>
          <p class="bouquet-builder-disclaimer">Ovo je upit, ne potvrđena narudžba. Prije izrade potvrdit ćemo dostupnost cvijeća i konačnu cijenu.</p>
          <p class="bouquet-builder-status" id="bouquetBuilderStatus" role="status" aria-live="polite"></p>
        </form>
      </div>`;
    products.insertAdjacentElement("afterend",section);
    const form=section.querySelector("form");
    form.addEventListener("submit",event=>{
      event.preventDefault();
      if(!form.reportValidity())return;
      const data=new FormData(form);
      const note=String(data.get("note")||"").trim().slice(0,500);
      const lines=[
        "Pozdrav, želim kreirati svoj buket u Cvjećari Magnolija.",
        "Glavno cvijeće: "+data.get("flowers"),
        "Boje: "+data.get("colors"),
        "Okvirni budžet: "+data.get("budget"),
        "Pakovanje: "+data.get("wrap"),
        "Povod: "+data.get("occasion")
      ];
      if(note)lines.push("Dodatna želja: "+note);
      lines.push("Molim vas da mi potvrdite dostupnost i konačnu cijenu.");
      const url="https://wa.me/38762149150?text="+encodeURIComponent(lines.join("\n"));
      const opened=window.open(url,"_blank");if(opened)opened.opener=null;
      const status=section.querySelector("#bouquetBuilderStatus");
      if(!opened){status.textContent="Otvorite WhatsApp putem ovog linka: ";const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Pošalji upit";status.append(link);}
      else status.textContent="Vaš upit je pripremljen u WhatsAppu. Pošaljite poruku kako bismo dogovorili detalje.";
    });
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();