import { getStore } from "@netlify/blobs";

export default async (request) => {
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!/^images\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(key)) return new Response("Not found", { status: 404 });
  try {
    const store = getStore("magnolija-media");
    const entry = await store.getWithMetadata(key, { type: "arrayBuffer", consistency: "strong" });
    if (!entry) return new Response("Not found", { status: 404 });
    return new Response(entry.data, {
      headers: {
        "Content-Type": entry.metadata?.contentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return new Response("Image unavailable", { status: 500 });
  }
};
