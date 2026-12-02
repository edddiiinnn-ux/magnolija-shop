import { getStore } from "@netlify/blobs";

const files = {
  products: "products.json",
  settings: "settings.json",
  content: "content.json",
  pages: "pages.json",
  gallery: "gallery.json"
};

export default async (request) => {
  const resource = new URL(request.url).searchParams.get("resource");
  if (!files[resource]) return Response.json({ error: "Nepoznat sadržaj." }, { status: 400 });
  try {
    const store = getStore("magnolija-data");
    const saved = await store.get(resource, { type: "json", consistency: "strong" });
    if (saved !== null) return Response.json(saved, { headers: { "Cache-Control": "no-store" } });
    const origin = new URL(request.url).origin;
    const response = await fetch(`${origin}/data/${files[resource]}`);
    if (!response.ok) return Response.json({ error: "Sadržaj nije dostupan." }, { status: 502 });
    return Response.json(await response.json(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("storefront:", error);
    return Response.json({ error: "Trenutno nije moguće učitati sadržaj." }, { status: 500 });
  }
};
