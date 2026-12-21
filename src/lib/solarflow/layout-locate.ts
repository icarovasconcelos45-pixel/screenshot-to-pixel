type Origin = { lat: number; lng: number };
async function search(query: string): Promise<Origin | null> {
  const params = new URLSearchParams({ format: "json", limit: "1", countrycodes: "br", q: query });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);
  if (!response.ok) return null;
  const found: unknown = await response.json();
  const first: unknown = Array.isArray(found) ? found[0] : undefined;
  if (!first || typeof first !== "object" || !("lat" in first) || !("lon" in first)) return null;
  const lat = Number(first.lat), lng = Number(first.lon);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}
/** Finds the client's address; `exact` is false when only the city was found. */
export async function locateAddress(address: string): Promise<{ origin: Origin; exact: boolean } | null> {
  const exact = await search(address);
  if (exact) return { origin: exact, exact: true };
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 3) return null;
  const city = await search(parts.slice(-2).join(", "));
  return city ? { origin: city, exact: false } : null;
}
