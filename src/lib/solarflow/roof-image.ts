import { moduleCorners, type RoofModule } from "./roof-layout";

const ZOOM = 19;
const TILE = 256;
export const ROOF_IMAGE_WIDTH = 1020;
export const ROOF_IMAGE_HEIGHT = 480;

function project(lat: number, lng: number) {
  const size = TILE * 2 ** ZOOM;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

function loadTile(x: number, y: number) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () => resolve(null));
    image.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${ZOOM}/${y}/${x}`;
  });
}

/** Draws the satellite roof with every module at its real position, as a JPEG data URL. */
export async function renderRoofImage(layout: RoofModule[]) {
  if (layout.length === 0) return null;
  const corners = layout.flatMap((module) => moduleCorners(module).map(([lat, lng]) => project(lat, lng)));
  const xs = corners.map((p) => p.x);
  const ys = corners.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const spanX = Math.max(...xs) - Math.min(...xs) + 40;
  const spanY = Math.max(...ys) - Math.min(...ys) + 40;
  const scale = Math.min(4, ROOF_IMAGE_WIDTH / spanX, ROOF_IMAGE_HEIGHT / spanY);
  const left = cx - ROOF_IMAGE_WIDTH / 2 / scale;
  const top = cy - ROOF_IMAGE_HEIGHT / 2 / scale;
  const right = cx + ROOF_IMAGE_WIDTH / 2 / scale;
  const bottom = cy + ROOF_IMAGE_HEIGHT / 2 / scale;
  const canvas = document.createElement("canvas");
  canvas.width = ROOF_IMAGE_WIDTH;
  canvas.height = ROOF_IMAGE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#1f2937";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const jobs: Promise<void>[] = [];
  for (let tx = Math.floor(left / TILE); tx <= Math.floor(right / TILE); tx++) {
    for (let ty = Math.floor(top / TILE); ty <= Math.floor(bottom / TILE); ty++) {
      jobs.push((async () => {
        const image = await loadTile(tx, ty);
        if (image) ctx.drawImage(image, (tx * TILE - left) * scale, (ty * TILE - top) * scale, TILE * scale, TILE * scale);
      })());
    }
  }
  await Promise.all(jobs);
  ctx.lineWidth = 1.5;
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  layout.forEach((module, index) => {
    const points = moduleCorners(module).map(([lat, lng]) => project(lat, lng));
    ctx.beginPath();
    points.forEach((p, i) => {
      const px = (p.x - left) * scale;
      const py = (p.y - top) * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(37, 99, 235, 0.75)";
    ctx.fill();
    ctx.strokeStyle = "#facc15";
    ctx.stroke();
    const center = project(module.lat, module.lng);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(index + 1), (center.x - left) * scale, (center.y - top) * scale);
  });
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("↑ N", ROOF_IMAGE_WIDTH - 30, 22);
  ctx.font = "10px sans-serif";
  ctx.fillText("Imagem de satélite © Esri", ROOF_IMAGE_WIDTH - 75, ROOF_IMAGE_HEIGHT - 10);
  try {
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return null;
  }
}
