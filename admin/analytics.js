(() => {
  const byId = id => document.getElementById(id);
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const number = value => Number(value || 0).toLocaleString("bs-BA");
  const money = value => Number(value || 0).toLocaleString("bs-BA", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " KM";
  const token = () => (window.MagnoliaNative?localStorage:sessionStorage).getItem("magnolija-admin-token") || "";
  let loading = false;
  let loadedOnce = false;
  let currentData = null;

  async function loadAnalytics() {
    if (loading) return;
    loading = true;
    const days = Number(byId("analyticsDays")?.value || 30);
    const status = byId("analyticsStatus");
    if (status) status.textContent = "Učitavam statistiku…";
    try {
      // Fetch analytics and product labels together; neither request depends on the other.
      const [response, productsResponse] = await Promise.all([
        fetch("/api/admin/analytics?days=" + encodeURIComponent(days), {
          headers: { Authorization: "Bearer " + token() },
          cache: "no-store"
        }),
        fetch("/api/storefront?resource=products", { cache: "no-store" })
      ]);
      const [data, productsPayload] = await Promise.all([
        response.json().catch(() => ({})),
        productsResponse.ok ? productsResponse.json().catch(() => []) : Promise.resolve([])
      ]);
      if (!response.ok) throw new Error(data.error || "Statistika trenutno nije dostupna.");
      currentData = data;
      render(data, Array.isArray(productsPayload) ? productsPayload : []);
      loadedOnce = true;
      if (status) status.textContent = "Ažurirano: " + new Date().toLocaleTimeString("bs-BA");
    } catch (error) {
      if (status) status.textContent = error.message || "Greška pri učitavanju statistike.";
      const chart = byId("analyticsChart");
      if (chart) chart.innerHTML = '<div class="empty">Statistiku nije moguće učitati. Provjerite prijavu i pokušajte ponovo.</div>';
    } finally {
      loading = false;
    }
  }

  function render(data, products) {
    const totals = data.totals || {};
    const orders = data.orders || {};
    const cards = [
      ["Pregledi stranica", number(totals.views), "Ukupno učitanih stranica"],
      ["Jedinstvene sesije", number(totals.visitors), "Anonimne sesije preglednika"],
      ["Pregledi proizvoda", number(totals.product_views), "Proizvodi viđeni na ekranu"],
      ["Dodavanja u korpu", number(totals.cart_adds), "Klikovi na „Dodaj u korpu“"],
      ["Početih narudžbi", number(totals.checkout_starts), "Klikovi na slanje narudžbe"],
      ["Evidentirane narudžbe", number(orders.orders), "Broj zapisa u sistemu"]
    ];
    byId("analyticsStats").innerHTML = cards.map(([label, value, note]) =>
      '<article class="analytics-stat"><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(value) + '</strong><small>' + escapeHtml(note) + '</small></article>'
    ).join("");

    renderChart(data.daily || []);
    renderRows("analyticsPages", (data.pages || []).map(row => [row.path, number(row.views)]), "Još nema zabilježenih pregleda stranica.");
    const productNames = new Map(products.map(product => [String(product.id), product.name]));
    renderRows("analyticsProducts", (data.products || []).map(row => [
      productNames.get(String(row.product_id)) || row.product_id,
      number(row.views) + " pregleda · " + number(row.cart_adds) + " dodavanja"
    ]), "Još nema pregleda proizvoda.");
    renderRows("analyticsSources", (data.referrers || []).map(row => [row.source, number(row.visits)]), "Izvori posjeta će se pojaviti nakon prvih posjeta.");
    byId("analyticsOrderSummary").innerHTML =
      '<div><span>Novih narudžbi</span><strong>' + number(orders.new_orders) + '</strong></div>' +
      '<div><span>Ukupno evidentiranih</span><strong>' + number(orders.orders) + '</strong></div>' +
      '<div><span>Vrijednost evidentiranih narudžbi (nije potvrđena naplata)</span><strong>' + money(orders.recorded_value) + '</strong></div>';
  }

  function renderRows(id, rows, empty) {
    const target = byId(id);
    if (!rows.length) {
      target.innerHTML = '<div class="analytics-empty">' + escapeHtml(empty) + '</div>';
      return;
    }
    target.innerHTML = '<div class="analytics-table">' + rows.map(row =>
      '<div class="analytics-row"><span>' + escapeHtml(row[0]) + '</span><b>' + escapeHtml(row[1]) + '</b></div>'
    ).join("") + '</div>';
  }

  function renderChart(rows) {
    const target = byId("analyticsChart");
    if (!rows.length) {
      target.innerHTML = '<div class="analytics-empty">Statistika će se prikazivati od trenutka aktivacije praćenja.</div>';
      return;
    }
    const visible = rows.slice(-30);
    const maximum = Math.max(1, ...visible.map(row => Number(row.views) || 0));
    const bars = visible.map(row => {
      const views = Number(row.views) || 0;
      const height = Math.max(3, Math.round((views / maximum) * 100));
      const label = row.day ? row.day.slice(5).split("-").reverse().join(".") : "";
      return '<div class="analytics-bar-group" title="' + escapeHtml(row.day + ": " + views + " pregleda") + '">' +
        '<div class="analytics-bar-track"><i style="height:' + height + '%"></i></div>' +
        '<small>' + escapeHtml(label) + '</small><b>' + number(views) + '</b></div>';
    }).join("");
    target.innerHTML = '<div class="analytics-chart">' + bars + '</div><p class="analytics-chart-note">Dnevni pregledi stranica · prikazano najviše posljednjih 30 dana.</p>';
  }

  byId("analyticsRefresh")?.addEventListener("click", loadAnalytics);
  byId("analyticsDays")?.addEventListener("change", loadAnalytics);
  document.querySelector('[data-tab="analytics"]')?.addEventListener("click", () => {
    if (!loadedOnce) loadAnalytics();
  });
})();