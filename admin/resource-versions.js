const versions = window.MagnoliaResourceVersions || (window.MagnoliaResourceVersions = new Map());
const versionKey = (scope, resource) => String(scope || "admin") + ":" + resource;

export function resourceVersionHeaders(resource, method = "GET", scope = "admin") {
  if (method !== "PUT") return {};
  const version = versions.get(versionKey(scope, resource));
  if (!version) throw new Error("Verzija podataka nije učitana. Osvježite administraciju prije spremanja.");
  return { "If-Match": version };
}

export function captureResourceVersions(resource, response, method = "GET", scope = "admin", trackedResources = []) {
  if (!response?.ok) return;
  if (resource === "bootstrap" && method === "GET") {
    try {
      const values = JSON.parse(response.headers.get("X-Resource-Versions") || "{}");
      const selected = trackedResources.length ? trackedResources : Object.keys(values);
      for (const key of selected) {
        if (typeof values[key] === "string") versions.set(versionKey(scope, key), values[key]);
      }
    } catch {}
    return;
  }
  const etag = response.headers.get("ETag");
  if (etag && (method === "GET" || method === "PUT")) versions.set(versionKey(scope, resource), etag);
}
