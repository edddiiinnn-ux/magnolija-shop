import { resourceVersionHeaders, captureResourceVersions } from "./resource-versions.js?v=20261206-resource-cas-40";
(() => {
  const $ = id => document.getElementById(id);
  const selected = new Set();
  let observer = null;
  let inventoryReadyListenerBound = false;
  let tabsAttached = false;
  const token = () => (window.MagnoliaNative?localStorage:sessionStorage).getItem("magnolija-admin-token") || "";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
  const status = (message, error = false) => {
    const box = $("status");
    if (!box) return;
    box.textContent = message;
    box.className = "status show" + (error ? " error" : "");
  };
  async function api(resource, method = "GET", body = null) {
    const response = await fetch("/api/admin?resource=" + encodeURIComponent(resource), {
      method,
      headers: { "Content-Type": "application/json", ...(token() ? { Authorization: "Bearer " + token() } : {}), ...resourceVersionHeaders(resource,method,"management") },
      body: body === null ? undefined : JSON.stringify(body),
      cache: "no-store"
    });
    captureResourceVersions(resource,response,method,"management");
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Greška " + response.status);
    return data;
  }
  function slug(value) {
    return String(value || "").toLocaleLowerCase("bs").normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function reloadAfterSave(message) {
    status(message);
    setTimeout(() => location.reload(), 450);
  }

  async function loadInventory() {
    const snapshot = window.MagnoliaAdminGetSnapshot?.();
    const cachedProducts = snapshot?.resources?.products;
    const cachedCategories = snapshot?.resources?.categories;
    const [products, categories] = Array.isArray(cachedProducts) && Array.isArray(cachedCategories)
      ? [cachedProducts, cachedCategories]
      : await Promise.all([api("products"), api("categories")]);
    const tracked = products.filter(p => p.stockQty !== null && p.stockQty !== undefined && Number.isFinite(Number(p.stockQty)));
    const low = tracked.filter(p => Number(p.stockQty) <= Number(p.lowStockThreshold ?? 2));
    const empty = tracked.filter(p => Number(p.stockQty) <= 0);
    const target = $("inventorySummary");
    if (target) {
      target.innerHTML =
        '<div class="inventory-metrics">' +
          '<div><strong>' + tracked.length + '</strong><span>Artikala s praćenjem zalihe</span></div>' +
          '<div><strong>' + low.length + '</strong><span>Niska zaliha</span></div>' +
          '<div><strong>' + empty.length + '</strong><span>Bez zalihe</span></div>' +
        '</div>' +
        (low.length ? '<div class="inventory-alert-list"><b>Za provjeru:</b>' +
          low.slice(0, 5).map(p => '<span>' + esc(p.name) + ' · ' + (Number(p.stockQty) <= 0 ? 'nema na zalihi' : 'preostalo ' + Number(p.stockQty)) + '</span>').join("") +
          (low.length > 5 ? '<small>i još ' + (low.length - 5) + ' artikala</small>' : '') + '</div>' :
          '<p class="inventory-clear">Nema artikala ispod postavljenog praga zalihe.</p>');
    }
    updateBulkCategories(categories);
    enhanceProductRows();
  }

  function updateBulkCategories(categories) {
    const select = $("bulkCategory");
    if (!select) return;
    const current = select.value;
    select.innerHTML = '<option value="">Premjesti u kategoriju…</option>' +
      (categories || []).filter(c => c.active !== false).sort((a, b) => Number(a.sortOrder || 999) - Number(b.sortOrder || 999))
        .map(c => '<option value="' + esc(c.name) + '">' + esc(c.name) + '</option>').join("");
    if (current) select.value = current;
  }

  function productIdFromRow(row) {
    return row.querySelector("[data-edit]")?.dataset.edit ||
      row.querySelector("[data-delete]")?.dataset.delete || "";
  }
  function enhanceProductRows() {
    const list = $("productList");
    if (!list) return;
    list.querySelectorAll(".product-row").forEach(row => {
      const id = productIdFromRow(row);
      if (!id || row.querySelector("[data-management-select]")) return;
      const label = document.createElement("label");
      label.className = "product-row-select";
      label.title = "Odaberi proizvod za grupnu izmjenu";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.dataset.managementSelect = id;
      checkbox.checked = selected.has(id);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selected.add(id); else selected.delete(id);
        updateBulkCount();
      });
      label.append(checkbox);
      row.prepend(label);
    });
    updateBulkCount();
  }
  function updateBulkCount() {
    const count = $("bulkSelectedCount");
    const toolbar = $("bulkToolbar");
    if (count) count.textContent = selected.size ? "Odabrano: " + selected.size : "Nije odabran nijedan proizvod.";
    if (toolbar) toolbar.classList.toggle("has-selection", selected.size > 0);
    const all = $("bulkSelectAll");
    if (all) {
      const boxes = [...document.querySelectorAll("[data-management-select]")];
      all.checked = boxes.length > 0 && boxes.every(box => box.checked);
      all.indeterminate = boxes.some(box => box.checked) && !all.checked;
    }
  }

  $("bulkSelectAll")?.addEventListener("change", event => {
    document.querySelectorAll("[data-management-select]").forEach(box => {
      box.checked = event.target.checked;
      const id = box.dataset.managementSelect;
      if (box.checked) selected.add(id); else selected.delete(id);
    });
    updateBulkCount();
  });
  $("clearBulkSelection")?.addEventListener("click", () => {
    selected.clear();
    document.querySelectorAll("[data-management-select]").forEach(box => box.checked = false);
    updateBulkCount();
  });
  $("applyBulkAction")?.addEventListener("click", async () => {
    if (!selected.size) { status("Prvo odaberite jedan ili više proizvoda.", true); return; }
    const action = $("bulkAction")?.value || "";
    const category = $("bulkCategory")?.value || "";
    if (!action && !category) { status("Odaberite grupnu radnju ili kategoriju.", true); return; }
    if (action === "delete" && !confirm("Trajno obrisati " + selected.size + " odabranih proizvoda?")) return;
    try {
      const snapshot = window.MagnoliaAdminGetSnapshot?.();
      const cachedProducts = snapshot?.resources?.products;
      if (!Array.isArray(cachedProducts)) throw new Error("Katalog još nije spreman. Osvježite administraciju i pokušajte ponovo.");
      const products = cachedProducts;
      const ids = new Set(selected);
      let next = products.map(p => {
        if (!ids.has(p.id)) return p;
        const item = { ...p };
        if (action === "show") item.available = true;
        if (action === "hide") item.available = false;
        if (action === "feature") item.featured = true;
        if (action === "unfeature") item.featured = false;
        if (category) item.category = category;
        return item;
      });
      if (action === "delete") next = next.filter(p => !ids.has(p.id));
      await api("products", "PUT", next);
      let categories = snapshot.resources.categories;
      if (category && Array.isArray(categories) && !categories.some(c => String(c.name).toLocaleLowerCase("bs") === category.toLocaleLowerCase("bs"))) {
        categories = [...categories, { id: slug(category) || "kategorija-" + Date.now(), name: category, sortOrder: categories.length + 1, active: true }];
        await api("categories", "PUT", categories);
        window.MagnoliaAdminUpdateResource?.("categories", categories);
      }
      window.MagnoliaAdminUpdateResource?.("products", next);
      selected.clear();
      $("bulkAction").value = "";
      $("bulkCategory").value = "";
      const selectAll = $("bulkSelectAll"); if (selectAll) { selectAll.checked = false; selectAll.indeterminate = false; }
      window.MagnoliaAdminRefreshProducts?.();
      await loadInventory();
      status("Grupna izmjena je sačuvana. Ažurirano artikala: " + ids.size + ".");
    } catch (error) { status(error.message, true); }
  });

  function parseCsv(text) {
    const firstLine = text.split(/\r?\n/, 1)[0] || "";
    const delimiter = (firstLine.match(/;/g) || []).length >= (firstLine.match(/,/g) || []).length ? ";" : ",";
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = !quoted;
      } else if (char === delimiter && !quoted) {
        row.push(cell); cell = "";
      } else if ((char === "\n" || char === "\r") && !quoted) {
        if (char === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = "";
        if (row.some(value => String(value).trim() !== "")) rows.push(row);
        row = [];
      } else cell += char;
    }
    row.push(cell);
    if (row.some(value => String(value).trim() !== "")) rows.push(row);
    return rows;
  }
  function headerKey(value) {
    return String(value || "").replace(/^\uFEFF/, "").trim().toLocaleLowerCase("bs")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function csvBool(value, fallback) {
    const normalized = String(value ?? "").trim().toLocaleLowerCase("bs");
    if (!normalized) return fallback;
    return ["da", "1", "true", "yes", "aktivno"].includes(normalized);
  }
  function downloadCsv(name, rows) {
    const quote = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
    const content = "\uFEFF" + rows.map(row => row.map(quote).join(";")).join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = name; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const csvHeaders = ["ID","Naziv","Kategorija","Cijena KM","Dostupan","Izdvojen","Fotografija","Opis","SKU","Zaliha","Prag upozorenja","Prilika","Tagovi","Alt fotografije","Interna napomena","Redoslijed","Varijante JSON","Dodaci JSON"];
  $("downloadProductTemplate")?.addEventListener("click", () => {
    downloadCsv("magnolija-katalog-sablon.csv", [csvHeaders]);
  });
  $("importProductsFile")?.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const info = $("importProductsStatus");
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) throw new Error("CSV datoteka nema redove proizvoda.");
      const headers = rows[0].map(headerKey);
      const col = name => headers.indexOf(headerKey(name));
      const idCol = col("ID"), nameCol = col("Naziv"), categoryCol = col("Kategorija");
      if (idCol < 0 || nameCol < 0 || categoryCol < 0) {
        throw new Error("CSV mora sadržavati kolone ID, Naziv i Kategorija. Preuzmite naš šablon.");
      }
      const current = await api("products");
      const byId = new Map(current.map(p => [String(p.id), { ...p }]));
      const importedCategories = new Set();
      let added = 0, updated = 0, skipped = 0;
      for (const cells of rows.slice(1)) {
        const value = name => { const index = col(name); return index < 0 ? "" : String(cells[index] ?? "").trim(); };
        const id = value("ID"), name = value("Naziv"), category = value("Kategorija");
        if (!id || !name || !/^[a-zA-Z0-9-]+$/.test(id)) { skipped++; continue; }
        const existing = byId.get(id);
        const priceText = value("Cijena KM").replace(",", ".");
        const costText = value("Nabavna cijena KM").replace(",", ".");
        const availabilityText = value("Status dostupnosti");
        const stockText = value("Zaliha");
        const thresholdText = value("Prag upozorenja");
        const tags = value("Tagovi").split(/[|,]/).map(x => x.trim()).filter(Boolean);
        const product = {
          ...(existing || {}),
          id, name, nameEn: existing?.nameEn || "", category, categoryEn: existing?.categoryEn || "",
          price: priceText === "" ? Number(existing?.price || 0) : Math.max(0, Number(priceText) || 0),
          costPrice: costText === "" ? (existing?.costPrice ?? null) : Math.max(0, Number(costText) || 0),
          availabilityStatus: ["available","made-to-order","unavailable"].includes(availabilityText) ? availabilityText : (existing?.availabilityStatus || "available"),
          available: csvBool(value("Dostupan"), existing?.available ?? true),
          featured: csvBool(value("Izdvojen"), existing?.featured ?? false),
          image: value("Fotografija") || existing?.image || "",
          description: value("Opis") || existing?.description || "",
          descriptionEn: existing?.descriptionEn || "",
          sku: value("SKU") || existing?.sku || "",
          stockQty: stockText === "" ? (existing?.stockQty ?? null) : Math.max(0, Math.floor(Number(stockText) || 0)),
          lowStockThreshold: thresholdText === "" ? (existing?.lowStockThreshold ?? 2) : Math.max(0, Math.floor(Number(thresholdText) || 0)),
          occasion: value("Prilika") || existing?.occasion || "",
          tags: tags.length ? tags : (existing?.tags || []),
          imageAlt: value("Alt fotografije") || existing?.imageAlt || name,
          internalNote: value("Interna napomena") || existing?.internalNote || "",
          variants: value("Varijante JSON") ? JSON.parse(value("Varijante JSON")) : (existing?.variants || []),
          extras: value("Dodaci JSON") ? JSON.parse(value("Dodaci JSON")) : (existing?.extras || []),
          sortOrder: value("Redoslijed") === "" ? (existing?.sortOrder ?? 99) : Number(value("Redoslijed")) || 99
        };
        if (existing) updated++; else added++;
        byId.set(id, product);
        if (category) importedCategories.add(category);
      }
      if (!added && !updated) throw new Error("Nije pronađen nijedan ispravan proizvod za uvoz.");
      const merged = [...byId.values()];
      if (!confirm("Pronađeno: " + added + " novih proizvoda, " + updated + " izmjena i " + skipped + " preskočenih redova. Nastaviti s uvozom?")) return;
      await api("products", "PUT", merged);
      const categories = await api("categories");
      for (const name of importedCategories) {
        if (!categories.some(c => String(c.name).toLocaleLowerCase("bs") === name.toLocaleLowerCase("bs"))) {
          categories.push({ id: slug(name) || "kategorija-" + Date.now(), name, nameEn: "", sortOrder: categories.length + 1, active: true });
        }
      }
      await api("categories", "PUT", categories);
      if (info) info.textContent = "Uvoz uspješan: " + added + " novih, " + updated + " ažuriranih, " + skipped + " preskočenih.";
      reloadAfterSave("Katalog je uspješno uvezen iz CSV datoteke.");
    } catch (error) {
      if (info) info.textContent = error.message;
      status(error.message, true);
    } finally {
      event.target.value = "";
    }
  });

  const categoryStructure = [
    {id:"main-buketi",name:"Buketi i cvjetni aranžmani",nameEn:"Bouquets & floral arrangements",sortOrder:1},
    {id:"main-biljke",name:"Saksijsko cvijeće i sobne biljke",nameEn:"Potted flowers & indoor plants",sortOrder:2},
    {id:"main-pokloni",name:"Pokloni i gift box",nameEn:"Gifts & gift boxes",sortOrder:3},
    {id:"main-prilike",name:"Ljubav i posebne prilike",nameEn:"Love & special occasions",sortOrder:4},
    {id:"main-saucesce",name:"Saučešće i posljednji pozdrav",nameEn:"Sympathy & condolences",sortOrder:5},
    {id:"main-vjencanja",name:"Vjenčanja i događaji",nameEn:"Weddings & events",sortOrder:6},
    {id:"buketi",name:"Buketi",nameEn:"Bouquets",parentId:"main-buketi",sortOrder:1},
    {id:"ruze",name:"Ruže",nameEn:"Roses",parentId:"main-buketi",sortOrder:2},
    {id:"cvjetni-box",name:"Cvjetni box",nameEn:"Flower boxes",parentId:"main-buketi",sortOrder:3},
    {id:"aranzmani",name:"Aranžmani",nameEn:"Arrangements",parentId:"main-buketi",sortOrder:4},
    {id:"orhideje",name:"Orhideje",nameEn:"Orchids",parentId:"main-biljke",sortOrder:1},
    {id:"sobne-zelene-biljke",name:"Sobne zelene biljke",nameEn:"Indoor foliage plants",parentId:"main-biljke",sortOrder:2},
    {id:"cvjetnice",name:"Cvjetnice",nameEn:"Flowering plants",parentId:"main-biljke",sortOrder:3},
    {id:"sukulenti-kaktusi",name:"Sukulenti i kaktusi",nameEn:"Succulents & cacti",parentId:"main-biljke",sortOrder:4},
    {id:"bonsai",name:"Bonsai",nameEn:"Bonsai",parentId:"main-biljke",sortOrder:5},
    {id:"gift-box-pokloni",name:"Gift box & pokloni",nameEn:"Gift boxes & gifts",parentId:"main-pokloni",sortOrder:1},
    {id:"medvjedici",name:"Medvjedići i plišane igračke",nameEn:"Teddy bears & plush toys",parentId:"main-pokloni",sortOrder:2},
    {id:"cokolade-slatkisi",name:"Čokolade i slatkiši",nameEn:"Chocolate & sweets",parentId:"main-pokloni",sortOrder:3},
    {id:"cvijece-poklon",name:"Cvijeće + poklon",nameEn:"Flowers + gifts",parentId:"main-pokloni",sortOrder:4},
    {id:"personalizovani-pokloni",name:"Personalizovani pokloni",nameEn:"Personalised gifts",parentId:"main-pokloni",sortOrder:5},
    {id:"rodjendani",name:"Rođendani",nameEn:"Birthdays",parentId:"main-prilike",sortOrder:1},
    {id:"godisnjice",name:"Godišnjice",nameEn:"Anniversaries",parentId:"main-prilike",sortOrder:2},
    {id:"valentinovo",name:"Valentinovo",nameEn:"Valentine’s Day",parentId:"main-prilike",sortOrder:3},
    {id:"dan-zena",name:"Dan žena",nameEn:"International Women’s Day",parentId:"main-prilike",sortOrder:4},
    {id:"rodjenje-djeteta",name:"Rođenje djeteta",nameEn:"New baby",parentId:"main-prilike",sortOrder:5},
    {id:"zahvalnice",name:"Zahvalnice",nameEn:"Thank-you gifts",parentId:"main-prilike",sortOrder:6},
    {id:"vijenci",name:"Vijenci",nameEn:"Wreaths",parentId:"main-saucesce",sortOrder:1},
    {id:"buketi-saucesce",name:"Buketi za saučešće",nameEn:"Sympathy bouquets",parentId:"main-saucesce",sortOrder:2},
    {id:"aranzmani-saucesce",name:"Aranžmani za saučešće",nameEn:"Sympathy arrangements",parentId:"main-saucesce",sortOrder:3},
    {id:"vjencani-buketi",name:"Vjenčani buketi",nameEn:"Wedding bouquets",parentId:"main-vjencanja",sortOrder:1},
    {id:"dekoracija-stolova",name:"Dekoracija stolova",nameEn:"Table decorations",parentId:"main-vjencanja",sortOrder:2},
    {id:"dekoracija-prostora",name:"Dekoracija prostora",nameEn:"Venue decorations",parentId:"main-vjencanja",sortOrder:3}
  ];
  const normCategory = value => String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("bs").trim();
  function categoryParentOptions(categories, selected="") {
    return '<option value="">Glavna kategorija (bez nadređene)</option>' +
      categories.filter(c=>!c.parentId&&c.id!==selected).sort((a,b)=>Number(a.sortOrder||999)-Number(b.sortOrder||999))
        .map(c=>'<option value="'+esc(c.id)+'">'+(c.parentId?'— ':'')+esc(c.name)+'</option>').join("");
  }
  async function loadCategories() {
    const snapshot = window.MagnoliaAdminGetSnapshot?.();
    const cachedCategories = snapshot?.resources?.categories;
    const cachedProducts = snapshot?.resources?.products;
    const [categories, products] = Array.isArray(cachedCategories) && Array.isArray(cachedProducts)
      ? [cachedCategories, cachedProducts]
      : await Promise.all([api("categories"), api("products")]);
    const target = $("categoryManagerList");
    if (!target) return;
    const sorted = categories.slice().sort((a, b) => Number(a.sortOrder || 999) - Number(b.sortOrder || 999));
    const newParent=$("newCategoryParent");
    if(newParent){const selected=newParent.value;newParent.innerHTML=categoryParentOptions(sorted);newParent.value=selected;}
    if (!sorted.length) {
      target.innerHTML = '<div class="empty">Još nema kategorija. Dodajte prvu kategoriju iznad.</div>';
      return;
    }
    target.innerHTML = sorted.map((category, index) => {
      const count = products.filter(p => normCategory(p.category) === normCategory(category.name)).length;
      const parentChoices=categoryParentOptions(sorted,category.id).replace('value="'+esc(category.parentId||"")+'"','value="'+esc(category.parentId||"")+'" selected');
      return '<article class="category-manager-row '+(category.parentId?'is-subcategory':'is-main-category')+'" data-category-id="' + esc(category.id) + '">' +
        '<div class="category-main"><label>Naziv kategorije<input data-category-name value="' + esc(category.name) + '" maxlength="60"></label>' +
        '<label>Category name (English)<input data-category-name-en value="' + esc(category.nameEn||"") + '" maxlength="60" placeholder="English category name"></label>' +
        '<label>Nadređena kategorija<select data-category-parent>'+parentChoices+'</select></label>' +
        '<label>Redoslijed<input data-category-order type="number" min="1" step="1" value="' + (Number(category.sortOrder) || index + 1) + '"></label></div>' +
        '<div class="category-row-actions"><span class="category-count">' + count + ' proizvoda</span>' +
        '<label class="category-active"><input data-category-active type="checkbox" ' + (category.active !== false ? "checked" : "") + '> Prikazuj u filterima</label>' +
        '<button class="small-btn" data-category-save>Sačuvaj</button><button class="small-btn danger" data-category-delete>Obriši</button></div></article>';
    }).join("");
    target.querySelectorAll("[data-category-save]").forEach(button => button.addEventListener("click", async () => {
      const row = button.closest("[data-category-id]"), id = row.dataset.categoryId;
      const oldCategory = sorted.find(item => item.id === id);
      const newName = row.querySelector("[data-category-name]").value.trim();
      const parentId=row.querySelector("[data-category-parent]").value||null;
      if (!newName) { status("Naziv kategorije ne može biti prazan.", true); return; }
      if(parentId===id){status("Kategorija ne može biti nadređena samoj sebi.",true);return;}
      const descendants=new Set();
      const collect=idValue=>sorted.filter(c=>c.parentId===idValue).forEach(c=>{descendants.add(c.id);collect(c.id);});
      collect(id);
      if(descendants.has(parentId)){status("Nije moguće postaviti podkategoriju kao nadređenu kategoriji iznad nje.",true);return;}
      if(sorted.some(c=>c.id!==id&&normCategory(c.name)===normCategory(newName))){status("Kategorija s tim nazivom već postoji.",true);return;}
      try {
        const updatedCategories = sorted.map(item => item.id === id ? {
          ...item, name: newName, nameEn: row.querySelector("[data-category-name-en]").value.trim(),
          parentId, sortOrder: Math.max(1, Number(row.querySelector("[data-category-order]").value) || 1),
          active: row.querySelector("[data-category-active]").checked
        } : item);
        if (newName !== oldCategory.name) {
          const updatedProducts = products.map(p => p.category === oldCategory.name ? { ...p, category: newName } : p);
          await api("products", "PUT", updatedProducts);
        }
        await api("categories", "PUT", updatedCategories);
        reloadAfterSave("Kategorija, hijerarhija i povezani proizvodi su ažurirani.");
      } catch (error) { status(error.message, true); }
    }));
    target.querySelectorAll("[data-category-delete]").forEach(button => button.addEventListener("click", async () => {
      const row = button.closest("[data-category-id]"), id = row.dataset.categoryId;
      const category = sorted.find(item => item.id === id);
      const children=sorted.filter(c=>c.parentId===id);
      const linked = products.filter(p => normCategory(p.category) === normCategory(category.name));
      const fallback=category.parentId?sorted.find(c=>c.id===category.parentId):null;
      const fallbackName=fallback?.name||"Ostalo";
      if (!confirm("Obrisati kategoriju „" + category.name + "“? "+children.length+" podkategorija će biti premješteno na nivo iznad, a "+linked.length+" proizvoda u „"+fallbackName+"“.")) return;
      try {
        const nextProducts = products.map(p => normCategory(p.category) === normCategory(category.name) ? { ...p, category: fallbackName } : p);
        let nextCategories = sorted.filter(item => item.id !== id).map(c=>c.parentId===id?{...c,parentId:category.parentId||null}:c);
        if (linked.length && !fallback && !nextCategories.some(item => normCategory(item.name) === "ostalo")) {
          nextCategories.push({ id: "ostalo", name: "Ostalo", sortOrder: nextCategories.length + 1, active: true });
        }
        if (linked.length) await api("products", "PUT", nextProducts);
        await api("categories", "PUT", nextCategories);
        reloadAfterSave("Kategorija je uklonjena. Proizvodi i podkategorije su sačuvani.");
      } catch (error) { status(error.message, true); }
    }));
  }
  $("newCategoryForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    const input = $("newCategoryName"), name = input.value.trim();
    if (!name) return;
    try {
      const categories = await api("categories");
      if (categories.some(c => normCategory(c.name) === normCategory(name))) {
        throw new Error("Kategorija s tim nazivom već postoji.");
      }
      const parentId=$("newCategoryParent")?.value||null;
      categories.push({ id: slug(name) || "kategorija-" + Date.now(), name, nameEn:"", parentId, sortOrder: categories.filter(c=>c.parentId===parentId).length + 1, active: true });
      await api("categories", "PUT", categories);
      reloadAfterSave("Nova kategorija je dodana.");
    } catch (error) { status(error.message, true); }
  });
  $("installCategoryStructure")?.addEventListener("click",async()=>{
    const button=$("installCategoryStructure");if(button)button.disabled=true;
    try{
      const categories=await api("categories");
      const ids=new Map();
      for(const def of categoryStructure){
        const index=categories.findIndex(c=>normCategory(c.name)===normCategory(def.name));
        if(index<0){
          categories.push({id:def.id,name:def.name,nameEn:def.nameEn,active:true,sortOrder:def.sortOrder,parentId:null});
          ids.set(def.id,def.id);
        }else{
          const existing=categories[index];
          categories[index]={...existing,nameEn:existing.nameEn||def.nameEn,sortOrder:def.sortOrder};
          ids.set(def.id,existing.id);
        }
      }
      for(const def of categoryStructure){
        const item=categories.find(c=>normCategory(c.name)===normCategory(def.name));
        if(item)item.parentId=def.parentId?(ids.get(def.parentId)||def.parentId):null;
      }
      await api("categories","PUT",categories);
      status("Preporučene glavne kategorije i podkategorije su postavljene. Postojeći proizvodi su sačuvani; sada ih možeš rasporediti u odgovarajuće podkategorije.");
      await loadCategories();
    }catch(error){status(error.message,true);}
    finally{if(button)button.disabled=false;}
  });
  async function loadMedia() {
    const target = $("mediaLibrary");
    const summary = $("mediaSummary");
    if (!target) return;
    target.innerHTML = '<div class="empty">Učitavanje fotografija…</div>';
    try {
      const media = await api("media");
      const snapshot = window.MagnoliaAdminGetSnapshot?.();
      const references = snapshot?.resources
        ? Object.values(snapshot.resources)
        : await Promise.all(["products","settings","content","pages","gallery","categories","layout","commerce","coupons","collections","reviews","marketingLeads","financeExpenses","utmCampaigns","seo","pageContent"].map(api));
      // Serialize the catalogue references once. The old implementation repeated
      // JSON.stringify over every resource for every media card (O(media × data)).
      const referenceIndex = JSON.stringify(references);
      const totalBytes = media.reduce((sum, item) => sum + Number(item.bytes || 0), 0);
      if (summary) summary.textContent = media.length + " fotografija · približno " + (totalBytes / 1024 / 1024).toFixed(2) + " MB";
      if (!media.length) {
        target.innerHTML = '<div class="empty">Biblioteka je prazna. Učitajte fotografiju kroz proizvod, logo, naslovnicu ili galeriju.</div>';
        return;
      }
      target.innerHTML = media.map(item => {
        const imageUrl = item.url;
        const inUse = referenceIndex.includes(imageUrl);
        const size = Number(item.bytes || 0);
        return '<article class="media-card" data-media-id="' + esc(item.id) + '">' +
          '<div class="media-image"><img src="' + esc(imageUrl) + '" alt="Učitana fotografija" loading="lazy"></div>' +
          '<div class="media-card-details"><strong>' + esc((item.contentType || "image").replace("image/", "").toUpperCase()) + '</strong>' +
          '<span>' + (size / 1024).toFixed(0) + ' KB · ' + new Date(item.createdAt).toLocaleDateString("bs-BA") + '</span>' +
          (inUse ? '<small class="media-used">U upotrebi na web-shopu</small>' : '<small class="media-unused">Nije pronađena veza sa sadržajem</small>') +
          '<input readonly value="' + esc(imageUrl) + '" aria-label="Putanja fotografije">' +
          '<div class="media-actions"><button class="small-btn" data-copy-media> Kopiraj putanju </button>' +
          '<button class="small-btn danger" data-delete-media ' + (inUse ? "disabled" : "") + '>Obriši</button></div></div></article>';
      }).join("");
      target.querySelectorAll("[data-copy-media]").forEach(button => button.addEventListener("click", async () => {
        const input = button.closest(".media-card").querySelector("input");
        try {
          await navigator.clipboard.writeText(new URL(input.value, location.origin).href);
          status("Puna putanja fotografije kopirana je u međuspremnik.");
        } catch (_) {
          input.focus(); input.select();
          status("Označena je putanja fotografije. Kopirajte je kombinacijom Ctrl + C.");
        }
      }));
      target.querySelectorAll("[data-delete-media]").forEach(button => button.addEventListener("click", async () => {
        const card = button.closest(".media-card");
        if (button.disabled) return;
        if (!confirm("Trajno obrisati ovu fotografiju?")) return;
        try {
          await api("media", "DELETE", { id: card.dataset.mediaId });
          await loadMedia();
          status("Fotografija je obrisana iz biblioteke.");
        } catch (error) { status(error.message, true); }
      }));
    } catch (error) {
      target.innerHTML = '<div class="empty">' + esc(error.message) + '</div>';
      status(error.message, true);
    }
  }

  function installOrderFilters() {
    const orders = $("orderList");
    if (!orders || $("orderFilters") || ($("orderSearch") && $("orderStatusFilter"))) return;
    const wrapper = document.createElement("div");
    wrapper.id = "orderFilters";
    wrapper.className = "order-filters";
    wrapper.innerHTML = '<input id="orderSearch" type="search" placeholder="Pretraži ime, telefon, adresu ili broj narudžbe…">' +
      '<select id="orderStatusFilter"><option value="">Svi statusi</option><option>Novo</option><option>Potvrđeno</option><option>U pripremi</option><option>Poslano</option><option>Završeno</option><option>Otkazano</option></select>' +
      '<span id="orderFilterCount"></span>';
    orders.parentElement.insertBefore(wrapper, orders);
    const filter = () => {
      const query = $("orderSearch").value.trim().toLocaleLowerCase("bs");
      const selectedStatus = $("orderStatusFilter").value;
      let shown = 0;
      orders.querySelectorAll(".order-card").forEach(card => {
        const statusValue = card.querySelector("[data-order]")?.value || "";
        const matches = (!selectedStatus || statusValue === selectedStatus) &&
          (!query || card.textContent.toLocaleLowerCase("bs").includes(query));
        card.hidden = !matches;
        if (matches) shown++;
      });
      $("orderFilterCount").textContent = shown + " prikazanih narudžbi";
    };
    $("orderSearch").addEventListener("input", filter);
    $("orderStatusFilter").addEventListener("change", filter);
    orders.addEventListener("change", event => {
      if (event.target.matches("[data-order]")) filter();
    });
    const observer = new MutationObserver(filter);
    observer.observe(orders, { childList: true, subtree: true });
    filter();
  }

  function attachTabs() {
    if (tabsAttached) return;
    tabsAttached = true;
    document.querySelector('[data-tab="categories"]')?.addEventListener("click", () => loadCategories().catch(error => status(error.message, true)));
    document.querySelector('[data-tab="media"]')?.addEventListener("click", () => loadMedia());
    document.querySelector('[data-tab="products"]')?.addEventListener("click", () => loadInventory().catch(error => status(error.message, true)));
    document.querySelector('[data-tab="orders"]')?.addEventListener("click", installOrderFilters);
    $("refreshMedia")?.addEventListener("click", loadMedia);
  }

  function watchApp() {
    const app = $("appView");
    if (!app) return;
    const start = () => {
      if (app.classList.contains("hidden")) return;
      attachTabs();
      installOrderFilters();
      if (!inventoryReadyListenerBound) {
        inventoryReadyListenerBound = true;
        const loadCachedInventory = () => loadInventory().catch(error => status(error.message, true));
        if (window.MagnoliaAdminDataReady) loadCachedInventory();
        else window.addEventListener("magnolia-admin-data-ready", loadCachedInventory, { once: true });
      }
      if (observer) observer.disconnect();
      const list = $("productList");
      if (list) {
        observer = new MutationObserver(enhanceProductRows);
        observer.observe(list, { childList: true, subtree: true });
        enhanceProductRows();
      }
    };
    const appObserver = new MutationObserver(start);
    appObserver.observe(app, { attributes: true, attributeFilter: ["class"] });
    start();
  }

  $("addGiftCategory")?.addEventListener("click", async () => {
    const button = $("addGiftCategory");
    if (button) button.disabled = true;
    try {
      const categories = await api("categories");
      const existing = categories.find(c => String(c.name || "").toLocaleLowerCase("bs") === "gift box & pokloni");
      if (existing) { status("Kategorija „Gift box & pokloni” već postoji."); return; }
      categories.push({ id: "gift-box-pokloni", name: "Gift box & pokloni", nameEn: "Gift boxes & gifts", parentId: categories.find(c=>c.id==="main-pokloni")?.id||null, sortOrder: categories.filter(c=>c.parentId==="main-pokloni").length+1, active: true });
      await api("categories", "PUT", categories);
      status("Kategorija „Gift box & pokloni” je dodana. Sada joj možete dodijeliti proizvode.");
      await loadCategories();
    } catch (error) { status(error.message, true); }
    finally { if (button) button.disabled = false; }
  });

  watchApp();
})();