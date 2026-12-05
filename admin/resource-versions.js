const versions = window.MagnoliaResourceVersions || (window.MagnoliaResourceVersions = new Map());

export function resourceVersionHeaders(resource, method = "GET") {
  if (method !== "PUT") return {};
  const version = versions.get(resource);
  if (!version) throw new Error("Verzija podataka nije učitana. Osvježite administraciju prije spremanja.");
  return { "If-Match": version };
}

export function captureResourceVersions(resource, response, method = "GET") {
  if (!response?.ok) return;
  if (resource === "bootstrap" && method === "GET") {
    try {
      const values = JSON.parse(response.headers.get("X-Resource-Versions") || "{}");
      for (const [key, value] of Object.entries(values)) {
        if (!versions.has(key) && typeof value === "string") versions.set(key, value);
      }
    } catch {}
    return;
  }
  if (method === "GET" && !versions.has(resource)) {
    const etag = response.headers.get("ETag");
    if (etag) versions.set(resource, etag);
  } else if (method === "PUT") {
    const etag = response.headers.get("ETag");
    if (etag) versions.set(resource, etag);
  }
}
