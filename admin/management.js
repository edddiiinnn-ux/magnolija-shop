(() => {
  const $ = id => document.getElementById(id);
  const selected = new Set();
  let observer = null;
  const token = () => sessionStorage.getItem("magnolija-admin-token") || "";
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
      headers: { "Content-Type": "application/json", ...(token() ? { Authorization: "Bearer " + token() } : {}) },
      body: body === null ? undefined : JSON.stringify(body),
      cache: "no-store"
    });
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
    const [products, categories] = await Promise.all([api("products"), api("categories")]);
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
      const products = await api("products");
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
      if (category) {
        const categories = await api("categories");
        if (!categories.some(c => String(c.name).toLocaleLowerCase("bs") === category.toLocaleLowerCase("bs"))) {
          categories.push({ id: slug(category) || "kategorija-" + Date.now(), name: category, sortOrder: categories.length + 1, active: true });
          await api("categories", "PUT", categories);
        }
      }
      reloadAfterSave("Grupna izmjena je sačuvana.");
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
  const csvHeaders = ["ID","Naziv","Naziv EN","Kategorija","Kategorija EN","Cijena KM","Dostupan","Izdvojen","Fotografija","Opis","Opis EN","SKU","Zaliha","Prag upozorenja","Prilika","Tagovi","Alt fotografije","Interna napomena","Redoslijed","Varijante JSON","Dodaci JSON"];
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
        const stockText = value("Zaliha");
        const thresholdText = value("Prag upozorenja");
        const tags = value("Tagovi").split(/[|,]/).map(x => x.trim()).filter(Boolean);
        const product = {
          ...(existing || {}),
          id, name, nameEn: value("Naziv EN") || existing?.nameEn || "", category, categoryEn: value("Kategorija EN") || existing?.categoryEn || "",
          price: priceText === "" ? Number(existing?.price || 0) : Math.max(0, Number(priceText) || 0),
          available: csvBool(value("Dostupan"), existing?.available ?? true),
          featured: csvBool(value("Izdvojen"), existing?.featured ?? false),
          image: value("Fotografija") || existing?.image || "",
          description: value("Opis") || existing?.description || "",
          descriptionEn: value("Opis EN") || existing?.descriptionEn || "",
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
          categories.push({ id: slug(name) || "kategorija-" + Date.now(), name, nameEn: $("newCategoryNameEn")?.value.trim()||"", sortOrder: categories.length + 1, active: true });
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

  async function loadCategories() {
    const [categories, products] = await Promise.all([api("categories"), api("products")]);
    const target = $("categoryManagerList");
    if (!target) return;
    const sorted = categories.slice().sort((a, b) => Number(a.sortOrder || 999) - Number(b.sortOrder || 999));
    if (!sorted.length) {
      target.innerHTML = '<div class="empty">Još nema kategorija. Dodajte prvu kategoriju iznad.</div>';
      return;
    }
    target.innerHTML = sorted.map((category, index) => {
      const count = products.filter(p => String(p.category).toLocaleLowerCase("bs") === String(category.name).toLocaleLowerCase("bs")).length;
      return '<article class="category-manager-row" data-category-id="' + esc(category.id) + '">' +
        '<div class="category-main"><label>Naziv kategorije<input data-category-name value="' + esc(category.name) + '" maxlength="60"></label>' +
        '<label>Category name (English)<input data-category-name-en value="' + esc(category.nameEn||"") + '" maxlength="60" placeholder="English category name"></label>' +
        '<label>Redoslijed<input data-category-order type="number" min="1" step="1" value="' + (Number(category.sortOrder) || index + 1) + '"></label></div>' +
        '<div class="category-row-actions"><span class="category-count">' + count + ' proizvoda</span>' +
        '<label class="category-active"><input data-category-active type="checkbox" ' + (category.active !== false ? "checked" : "") + '> Prikazuj u filterima</label>' +
        '<button class="small-btn" data-category-save>Sačuvaj</button><button class="small-btn danger" data-category-delete>Obriši</button></div></article>';
    }).join("");
    target.querySelectorAll("[data-category-save]").forEach(button => button.addEventListener("click", async () => {
      const row = button.closest("[data-category-id]"), id = row.dataset.categoryId;
      const oldCategory = sorted.find(item => item.id === id);
      const newName = row.querySelector("[data-category-name]").value.trim();
      if (!newName) { status("Naziv kategorije ne može biti prazan.", true); return; }
      try {
        const updatedCategories = sorted.map(item => item.id === id ? {
          ...item, name: newName, nameEn: row.querySelector("[data-category-name-en]").value.trim(),
          sortOrder: Math.max(1, Number(row.querySelector("[data-category-order]").value) || 1),
          active: row.querySelector("[data-category-active]").checked
        } : item);
        if (newName !== oldCategory.name) {
          const updatedProducts = products.map(p => p.category === oldCategory.name ? { ...p, category: newName } : p);
          await api("products", "PUT", updatedProducts);
        }
        await api("categories", "PUT", updatedCategories);
        reloadAfterSave("Kategorija i povezani proizvodi su ažurirani.");
      } catch (error) { status(error.message, true); }
    }));
    target.querySelectorAll("[data-category-delete]").forEach(button => button.addEventListener("click", async () => {
      const row = button.closest("[data-category-id]"), id = row.dataset.categoryId;
      const category = sorted.find(item => item.id === id);
      const linked = products.filter(p => p.category === category.name);
      if (!confirm("Obrisati kategoriju „" + category.name + "“? " + linked.length + " proizvoda bit će premješteno u kategoriju „Ostalo“.")) return;
      try {
        const nextProducts = products.map(p => p.category === category.name ? { ...p, category: "Ostalo" } : p);
        const nextCategories = sorted.filter(item => item.id !== id);
        if (linked.length && !nextCategories.some(item => item.name === "Ostalo")) {
          nextCategories.push({ id: "ostalo", name: "Ostalo", sortOrder: nextCategories.length + 1, active: true });
        }
        if (linked.length) await api("products", "PUT", nextProducts);
        await api("categories", "PUT", nextCategories);
        reloadAfterSave("Kategorija je uklonjena. Proizvodi su sačuvani u kategoriji Ostalo.");
      } catch (error) { status(error.message, true); }
    }));
  }
  $("newCategoryForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    const input = $("newCategoryName"), name = input.value.trim();
    if (!name) return;
    try {
      const categories = await api("categories");
      if (categories.some(c => String(c.name).toLocaleLowerCase("bs") === name.toLocaleLowerCase("bs"))) {
        throw new Error("Kategorija s tim nazivom već postoji.");
      }
      categories.push({ id: slug(name) || "kategorija-" + Date.now(), name, sortOrder: categories.length + 1, active: true });
      await api("categories", "PUT", categories);
      reloadAfterSave("Nova kategorija je dodana.");
    } catch (error) { status(error.message, true); }
  });

  async function loadMedia() {
    const target = $("mediaLibrary");
    const summary = $("mediaSummary");
    if (!target) return;
    target.innerHTML = '<div class="empty">Učitavanje fotografija…</div>';
    try {
      const [media, products, settings, content, pages, gallery] = await Promise.all([
        api("media"), api("products"), api("settings"), api("content"), api("pages"), api("gallery")
      ]);
      const references = [products, settings, content, pages, gallery];
      const totalBytes = media.reduce((sum, item) => sum + Number(item.bytes || 0), 0);
      if (summary) summary.textContent = media.length + " fotografija · približno " + (totalBytes / 1024 / 1024).toFixed(2) + " MB";
      if (!media.length) {
        target.innerHTML = '<div class="empty">Biblioteka je prazna. Učitajte fotografiju kroz proizvod, logo, naslovnicu ili galeriju.</div>';
        return;
      }
      target.innerHTML = media.map(item => {
        const imageUrl = item.url;
        const inUse = references.some(value => JSON.stringify(value).includes(imageUrl));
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
    if (!orders || $("orderFilters")) return;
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
      loadInventory().catch(error => status(error.message, true));
      installOrderFilters();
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
      categories.push({ id: "gift-box-pokloni", name: "Gift box & pokloni", nameEn: "Gift boxes & gifts", sortOrder: categories.length + 1, active: true });
      await api("categories", "PUT", categories);
      status("Kategorija „Gift box & pokloni” je dodana. Sada joj možete dodijeliti proizvode.");
      await loadCategories();
    } catch (error) { status(error.message, true); }
    finally { if (button) button.disabled = false; }
  });

  watchApp();
})();