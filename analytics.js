(() => {
  // Privacy-first, cookie-free storefront metrics. Admin routes are never tracked.
  const path = window.location.pathname || "/";
  if (path === "/admin" || path.startsWith("/admin/") || path === "/admin.html") return;

  let sessionId = "";
  try {
    sessionId = sessionStorage.getItem("magnolija-analytics-session") || "";
    if (!sessionId) {
      sessionId = typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
      sessionStorage.setItem("magnolija-analytics-session", sessionId);
    }
  } catch (_) {
    sessionId = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now()) + Math.random();
  }

  function send(eventType, productId = null) {
    const payload = {
      eventType,
      path,
      title: document.title || "",
      productId,
      referrer: document.referrer || "",
      sessionId
    };
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      cache: "no-store"
    }).catch(() => {});
  }

  send("page_view");

  const seenProducts = new Set();
  function watchProductCards(root = document) {
    const cards = [];
    if (root.matches?.("[data-product-id]")) cards.push(root);
    root.querySelectorAll?.("[data-product-id]").forEach(card => cards.push(card));
    cards.forEach(card => {
      const id = card.getAttribute("data-product-id");
      if (!id || seenProducts.has(id) || card.dataset.analyticsObserved === "1") return;
      card.dataset.analyticsObserved = "1";
      if (!("IntersectionObserver" in window)) {
        seenProducts.add(id);
        send("product_view", id);
        return;
      }
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
            seenProducts.add(id);
            send("product_view", id);
            observer.disconnect();
          }
        }
      }, { threshold: [0.25] });
      observer.observe(card);
    });
  }

  watchProductCards();
  const productRoot = document.getElementById("products");
  if (productRoot && "MutationObserver" in window) {
    const mutationObserver = new MutationObserver(records => {
      for (const record of records) {
        record.addedNodes.forEach(node => {
          if (node.nodeType === 1) watchProductCards(node);
        });
      }
    });
    mutationObserver.observe(productRoot, { childList: true, subtree: true });
  }

  document.addEventListener("click", event => {
    const addButton = event.target.closest?.(".add");
    if (addButton) {
      const card = addButton.closest("[data-product-id]");
      if (card?.dataset.productId) send("add_to_cart", card.dataset.productId);
    }
    if (event.target.closest?.("#goToCheckout")) send("checkout_start");
  }, true);
})();