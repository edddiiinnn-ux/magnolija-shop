import { getStore } from "@netlify/blobs";

const editable = new Set(["products", "settings", "content", "pages", "gallery"]);
const statuses = new Set(["Novo", "Potvrđeno", "U pripremi", "Poslano", "Završeno", "Otkazano"]);

function response(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function requireAdmin(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const origin = new URL(request.url).origin;
  const verified = await fetch(`${origin}/.netlify/identity/user`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!verified.ok) return null;
  const user = await verified.json();
  const allowlist = (process.env.ADMIN_EMAILS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!user?.email || !allowlist.includes(user.email.toLowerCase())) return null;
  return user;
}

export default async (request) => {
  if (request.method !== "GET" && request.method !== "PUT" && request.method !== "PATCH" && request.method !== "POST") {
    return response({ error: "Metoda nije podržana." }, 405);
  }
  try {
    const user = await requireAdmin(request);
    if (!user) return response({ error: "Pristup je dozvoljen samo prijavljenom administratoru." }, 401);
    const store = getStore("magnolija-data");
    const url = new URL(request.url);
    const resource = url.searchParams.get("resource");

    if (request.method === "GET") {
      if (resource === "orders") {
        const { blobs } = await store.list({ prefix: "orders/" });
        const orders = await Promise.all(blobs.map(async item => store.get(item.key, { type: "json", consistency: "strong" })));
        return response(orders.filter(Boolean).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt))));
      }
      if (!editable.has(resource)) return response({ error: "Nepoznata sekcija." }, 400);
      const data = await store.get(resource, { type: "json", consistency: "strong" });
      if (data !== null) return response(data);
      const staticFiles = {products:"products.json",settings:"settings.json",content:"content.json",pages:"pages.json",gallery:"gallery.json"};
      const fallback = await fetch(`${url.origin}/data/${staticFiles[resource]}`);
      if (!fallback.ok) return response({ error: "Sadržaj nije pronađen." }, 404);
      return response(await fallback.json());
    }

    if (request.method === "PUT") {
      if (!editable.has(resource)) return response({ error: "Ova sekcija se ne može uređivati." }, 400);
      const raw = await request.text();
      if (raw.length > 1_000_000) return response({ error: "Datoteka je prevelika." }, 413);
      let data;
      try { data = JSON.parse(raw); } catch { return response({ error: "Neispravan JSON sadržaj." }, 400); }
      if (resource === "products" || resource === "gallery") {
        if (!Array.isArray(data)) return response({ error: "Očekuje se lista stavki." }, 400);
      } else if (!data || typeof data !== "object" || Array.isArray(data)) {
        return response({ error: "Očekuje se skup postavki." }, 400);
      }
      await store.setJSON(resource, data);
      return response({ ok: true, message: "Izmjene su sačuvane." });
    }

    if (request.method === "PATCH" && resource === "orders") {
      const body = await request.json();
      if (!/^[a-zA-Z0-9-]{8,80}$/.test(body.id || "") || !statuses.has(body.status)) {
        return response({ error: "Neispravna narudžba ili status." }, 400);
      }
      const key = `orders/${body.id}.json`;
      const order = await store.get(key, { type: "json", consistency: "strong" });
      if (!order) return response({ error: "Narudžba nije pronađena." }, 404);
      order.status = body.status;
      order.updatedAt = new Date().toISOString();
      await store.setJSON(key, order);
      return response({ ok: true, order });
    }

    if (request.method === "POST" && resource === "image") {
      const body = await request.json();
      if (!/^image\/(jpeg|png|webp)$/.test(body.contentType || "") || typeof body.base64 !== "string" || body.base64.length > 7_000_000) {
        return response({ error: "Fotografija mora biti JPG, PNG ili WEBP i manja od 5 MB." }, 400);
      }
      const bytes = Buffer.from(body.base64, "base64");
      if (bytes.length > 5 * 1024 * 1024) return response({ error: "Fotografija je veća od 5 MB." }, 413);
      const ext = body.contentType.split("/")[1].replace("jpeg","jpg");
      const key = `images/${crypto.randomUUID()}.${ext}`;
      const media = getStore("magnolija-media");
      await media.set(key, bytes, { metadata: { contentType: body.contentType } });
      return response({ ok: true, url: `/.netlify/functions/media?key=${encodeURIComponent(key)}` });
    }
    return response({ error: "Zahtjev nije podržan." }, 400);
  } catch (error) {
    console.error("admin:", error);
    return response({ error: "Greška pri obradi zahtjeva." }, 500);
  }
};
