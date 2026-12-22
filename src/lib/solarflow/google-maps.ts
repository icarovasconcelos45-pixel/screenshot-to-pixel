// Source: Google Maps Platform Code Assist
/** Browser-only, website-restricted key supplied by the Google Maps connection.
 * GOOGLE_API_KEY is private and must never be copied into this field or returned to the browser.
 */
export const GOOGLE_MAPS_API_KEY =
  import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] ?? "";
const tracking =
  import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"] ?? "gmp_lovable_agentskills_v1";
let loading: Promise<void> | undefined;
declare global {
  interface Window {
    initSolarFlowMap?: () => void;
  }
}
export function loadGoogleMaps(): Promise<void> {
  if (!GOOGLE_MAPS_API_KEY)
    return Promise.reject(new Error("Conecte o Google Maps para abrir o satélite."));
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    window.initSolarFlowMap = () => {
      delete window.initSolarFlowMap;
      resolve();
    };
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}&loading=async&callback=initSolarFlowMap&channel=${encodeURIComponent(tracking)}&language=pt-BR&region=BR`;
    script.addEventListener(
      "error",
      () => reject(new Error("Não foi possível carregar o Google Maps.")),
      { once: true },
    );
    document.head.append(script);
  });
  return loading;
}
export function googleSatelliteOptions(center: google.maps.LatLngLiteral): google.maps.MapOptions {
  return {
    center,
    mapTypeId: "satellite",
    zoom: 21,
    maxZoom: 22,
    minZoom: 3,
    renderingType: google.maps.RenderingType.VECTOR,
    tilt: 0,
    heading: 0,
    tiltInteractionEnabled: false,
    headingInteractionEnabled: false,
    disableDefaultUI: true,
    clickableIcons: false,
    disableDoubleClickZoom: true,
    gestureHandling: "greedy",
    isFractionalZoomEnabled: true,
    styles: [{ elementType: "labels", stylers: [{ visibility: "off" }] }],
  };
}
/** Never disclose credential-bearing preview origins through referrer or CORS Origin. */
export function canLoadGoogleStatic(hostname: string, protocol: string) {
  return (
    protocol === "https:" &&
    !hostname.includes("-devserver-") &&
    !hostname.endsWith(".lovableproject.com")
  );
}
export function googleStaticUrl(center: { lat: number; lng: number }, zoom: number) {
  if (!GOOGLE_MAPS_API_KEY) return undefined;
  const params = new URLSearchParams({
    key: GOOGLE_MAPS_API_KEY,
    center: `${center.lat},${center.lng}`,
    zoom: String(zoom),
    size: "640x384",
    scale: "2",
    maptype: "satellite",
    channel: tracking,
  });
  return `https://maps.googleapis.com/maps/api/staticmap?${params}`;
}
