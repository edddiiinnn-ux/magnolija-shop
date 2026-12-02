import { getStore } from "@netlify/blobs";

const clean = (value, max = 500) => String(value ?? "").trim().slice(0, max);

async function readData(store, resource, origin, file) {
  const saved = await store.get(resource, { type: "json", consistency: "strong" });
  if (saved !== null) return saved;
  const response = await fetch(`${origin}/data/${file}`);
  if (!response.ok) throw new Error("Missing " + file);
  return response.json();
}

export default async (request) => {
  if (request.method !== "POST") return Response.json({ error: "Metoda nije podržana." }, { status: 405 });
  try {
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 20000) return Response.json({ error: "Zahtjev je prevelik." }, { status: 413 });
    const body = await request.json();
    if (clean(body.website, 100)) return Response.json({ ok: true }); // honeypot
    const name = clean(body.name, 120), phone = clean(body.phone, 40), address = clean(body.address, 300);
    const dedication = clean(body.dedication, 1000);
    if (!name || !phone || !address || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
      return Response.json({ error: "Nedostaju obavezni podaci narudžbe." }, { status: 400 });
    }
    const dataStore = getStore("magnolija-data");
    const [products, settings] = await Promise.all([
      readData(dataStore, "products", new URL(request.url).origin, "products.json"),
      readData(dataStore, "settings", new URL(request.url).origin, "settings.json")
    ]);
    const items = [];
    for (const item of body.items) {
      const product = products.find(p => p.id === clean(item.id, 100) && p.available !== false);
      const qty = Math.max(1, Math.min(20, Math.floor(Number(item.qty) || 1)));
      if (!product) return Response.json({ error: "Jedan od proizvoda više nije dostupan." }, { status: 400 });
      items.push({ id: product.id, name: clean(product.name, 160), qty, unitPrice: Number(product.price) > 0 ? Number(product.price) : null });
    }
    const subtotal = items.every(x => x.unitPrice !== null) ? items.reduce((sum, x) => sum + x.unitPrice * x.qty, 0) : null;
    const shipping = Number(settings.shipping) || 10;
    const freeFrom = Number(settings.freeShippingFrom) || 0;
    const delivery = subtotal !== null && freeFrom > 0 && subtotal >= freeFrom ? 0 : shipping;
    const order = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status: "Novo",
      customer: { name, phone, address },
      items,
      dedication,
      paymentMethod: "Pouzećem",
      subtotal,
      shipping: delivery,
      total: subtotal === null ? null : subtotal + delivery,
      currency: clean(settings.currency || "KM", 8)
    };
    const orderStore = getStore("magnolija-data");
    await orderStore.setJSON(`orders/${order.id}.json`, order);
    return Response.json({ ok: true, id: order.id, status: order.status }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("orders:", error);
    return Response.json({ error: "Narudžbu trenutno nije moguće evidentirati." }, { status: 500 });
  }
};
