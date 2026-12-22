import { panelCorners, roofAreas, toGeo, type SolarLayout } from "./layout-builder";
import { createPanelSurface, drawPanel } from "./panel-renderer";
import { canLoadGoogleStatic, googleStaticUrl } from "./google-maps";
const SIZE = 256 * 2 ** 19;
function project(lat: number, lng: number) {
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * SIZE,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * SIZE,
  };
}
async function satellite(center: SolarLayout["origin"], zoom: number) {
  const url = googleStaticUrl(center, zoom);
  if (!url || !canLoadGoogleStatic(window.location.hostname, window.location.protocol)) return null;
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "strict-origin-when-cross-origin";
    image.addEventListener("load", () => resolve(image), { once: true });
    image.addEventListener("error", () => resolve(null), { once: true });
    image.src = url;
  });
}
/** Same framing for AI ridge detection and proposal export. */
export async function captureLayout2d(layout: SolarLayout, drawPanels = true, drawOutlines = true) {
  const areas = roofAreas(layout);
  const points = areas.flat().map((p) => project(...toGeo(layout.origin, p)));
  if (points.length < 3) throw new Error("Desenhe o telhado primeiro.");
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const centerX = (Math.max(...xs) + Math.min(...xs)) / 2,
    centerY = (Math.max(...ys) + Math.min(...ys)) / 2;
  const fitScale = Math.min(
    6,
    900 / (Math.max(...xs) - Math.min(...xs) + 24),
    480 / (Math.max(...ys) - Math.min(...ys) + 24),
  );
  const zoom = Math.max(0, Math.min(22, Math.floor(19 + Math.log2((fitScale * 640) / 1000))));
  const scale = (1000 / 640) * 2 ** (zoom - 19);
  const left = centerX - 500 / scale,
    top = centerY - 300 / scale;
  const center = {
    lng: (centerX / SIZE) * 360 - 180,
    lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * centerY) / SIZE))) * 180) / Math.PI,
  };
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível capturar a imagem.");
  ctx.fillStyle = "#0F1E2E";
  ctx.fillRect(0, 0, 1000, 600);
  const background = await satellite(center, zoom);
  let hasSatellite = false;
  if (background) {
    try {
      ctx.drawImage(background, 0, 0, 1000, 600);
      ctx.getImageData(0, 0, 1, 1);
      hasSatellite = true;
    } catch {
      throw new Error("O Google Maps não permite exportar esta imagem neste domínio.");
    }
  }
  const convert = (p: SolarLayout["roof"][number]) => {
    const v = project(...toGeo(layout.origin, p));
    return { x: (v.x - left) * scale, y: (v.y - top) * scale };
  };
  const polygon = (polygonPoints: SolarLayout["roof"], fill: string, stroke: string) => {
    ctx.beginPath();
    polygonPoints.forEach((point, i) => {
      const p = convert(point);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  };
  if (drawPanels) {
    if (drawOutlines) areas.forEach((roof) => polygon(roof, "rgba(0,0,0,0)", "#FFD700"));
    layout.obstacles.forEach((obstacle) => polygon(obstacle.points, "#929292", "#777777"));
    const surface = createPanelSurface();
    layout.panels.forEach((panel) => drawPanel(ctx, panelCorners(panel).map(convert), surface));
  } else areas.forEach((roof) => polygon(roof, "rgba(255,255,255,0.01)", "#ffffff"));
  ctx.fillStyle = "white";
  ctx.font = "14px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("↑ N", 24, 32);
  if (!hasSatellite) ctx.fillText("Google Maps indisponível • Planta sem satélite", 24, 582);
  return {
    image: canvas.toDataURL("image/jpeg", 0.82),
    satellite: hasSatellite,
    normalizedRoof: layout.roof.map((p) => {
      const v = convert(p);
      return { x: v.x / 1000, y: v.y / 600 };
    }),
    fromNormalized: (p: { x: number; y: number }) => {
      const first = layout.roof[0];
      const firstProjected = first ? project(...toGeo(layout.origin, first)) : undefined;
      if (!first || !firstProjected) return { x: 0, y: 0 };
      const meterPixel = (111320 * Math.cos((layout.origin.lat * Math.PI) / 180) * 360) / SIZE;
      return {
        x: first.x + (left + (p.x * 1000) / scale - firstProjected.x) * meterPixel,
        y: first.y - (top + (p.y * 600) / scale - firstProjected.y) * meterPixel,
      };
    },
  };
}
