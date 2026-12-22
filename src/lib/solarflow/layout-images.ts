import { panelCorners, roofAreas, toGeo, type SolarLayout } from "./layout-builder";
import { panelCellLines } from "./designer-geometry";
const SIZE = 256 * 2 ** 19;
function project(lat: number, lng: number) { const sin = Math.sin(lat * Math.PI / 180); return { x: (lng + 180) / 360 * SIZE, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * SIZE }; }
async function tile(x: number, y: number, z = 19) {
  return new Promise<HTMLImageElement | null>((resolve) => { const img = new Image(); img.crossOrigin = "anonymous"; img.addEventListener("load", () => resolve(img), { once: true }); img.addEventListener("error", () => resolve(null), { once: true }); img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`; });
}
/** Esri answers with a flat grey placeholder where close-up imagery does not exist. */
function placeholder(image: HTMLImageElement) {
  const canvas = document.createElement("canvas"); canvas.width = 8; canvas.height = 8;
  const ctx = canvas.getContext("2d"); if (!ctx) return false;
  ctx.drawImage(image, 0, 0, 8, 8);
  const data = ctx.getImageData(0, 0, 8, 8).data; let min = 255, max = 0;
  for (let i = 0; i < data.length; i += 4) { const value = data[i] ?? 0; min = Math.min(min, value); max = Math.max(max, value); }
  return min >= 190 && max - min < 20;
}
/** Closest zoom level that has real satellite imagery at this place. */
export async function satelliteZoom(origin: SolarLayout["origin"]) {
  const point = project(origin.lat, origin.lng);
  for (const z of [19, 18, 17]) {
    const size = 256 * 2 ** (19 - z), image = await tile(Math.floor(point.x / size), Math.floor(point.y / size), z);
    if (image && !placeholder(image)) return z;
  }
  return 16;
}
/** Same framing for AI ridge detection and proposal export. */
export async function captureLayout2d(layout: SolarLayout, drawPanels = true, drawOutlines = true) {
  const areas = roofAreas(layout);
  const points = areas.flat().map((p) => project(...toGeo(layout.origin, p)));
  if (points.length < 3) throw new Error("Desenhe o telhado primeiro.");
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const scale = Math.min(6, 1000 / (Math.max(...xs) - Math.min(...xs) + 24), 600 / (Math.max(...ys) - Math.min(...ys) + 24));
  const left = (Math.max(...xs) + Math.min(...xs)) / 2 - 500 / scale, top = (Math.max(...ys) + Math.min(...ys)) / 2 - 300 / scale;
  const canvas = document.createElement("canvas"); canvas.width = 1000; canvas.height = 600;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Não foi possível capturar a imagem.");
  ctx.fillStyle = "#0F1E2E"; ctx.fillRect(0, 0, 1000, 600);
  const jobs: Promise<boolean>[] = [], zoom = await satelliteZoom(layout.origin), side = 256 * 2 ** (19 - zoom);
  for (let x = Math.floor(left / side); x <= Math.floor((left + 1000 / scale) / side); x++) for (let y = Math.floor(top / side); y <= Math.floor((top + 600 / scale) / side); y++) jobs.push(tile(x, y, zoom).then((image) => { if (!image) return false; ctx.drawImage(image, (x * side - left) * scale, (y * side - top) * scale, side * scale, side * scale); return true; }));
  const loaded = await Promise.all(jobs); const satellite = loaded.every(Boolean);
  const convert = (p: SolarLayout["roof"][number]) => { const v = project(...toGeo(layout.origin, p)); return { x: (v.x - left) * scale, y: (v.y - top) * scale }; };
  const polygon = (polygonPoints: SolarLayout["roof"], fill: string, stroke: string) => { ctx.beginPath(); polygonPoints.forEach((point, i) => { const p = convert(point); if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); ctx.closePath(); ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.fill(); ctx.stroke(); };
  if (drawPanels) {
    if (drawOutlines) areas.forEach((roof) => polygon(roof, "rgba(0,0,0,0)", "#FFD700"));
    layout.obstacles.forEach((obstacle) => polygon(obstacle.points, "#929292", "#777777"));
    layout.panels.forEach((panel) => {
      polygon(panelCorners(panel), "#122E6B", "#122E6B");
      panelCellLines(panel).forEach((line) => { ctx.beginPath(); line.forEach((point, i) => { const p = convert(point); if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); ctx.lineWidth = 0.6; ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.stroke(); });
    });
  }
  else areas.forEach((roof) => polygon(roof, "rgba(255,255,255,0.01)", "#ffffff"));
  ctx.fillStyle = "white"; ctx.font = "14px sans-serif"; ctx.textAlign = "left"; ctx.fillText("↑ N", 24, 32); ctx.fillText(satellite ? "Imagem © Esri • Layout solar esquemático" : "Satélite indisponível • Planta esquemática", 24, 582);
  return { image: canvas.toDataURL("image/jpeg", 0.82), satellite, normalizedRoof: layout.roof.map((p) => { const v = convert(p); return { x: v.x / 1000, y: v.y / 600 }; }), fromNormalized: (p: { x: number; y: number }) => {
    const first = layout.roof[0]; const firstProjected = first ? project(...toGeo(layout.origin, first)) : undefined; if (!first || !firstProjected) return { x: 0, y: 0 };
    const meterPixel = 111320 * Math.cos(layout.origin.lat * Math.PI / 180) * 360 / SIZE;
    return { x: first.x + (left + p.x * 1000 / scale - firstProjected.x) * meterPixel, y: first.y - (top + p.y * 600 / scale - firstProjected.y) * meterPixel };
  } };
}
