import type { Point } from "./layout-builder";
export const PANEL_COLUMNS = 6;
export const PANEL_ROWS = 24;
/** Draw glass cells once per size, then project the same surface onto all metric panels. */
export function createPanelSurface(width = 240, height = 504) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#0A1A3A";
  ctx.fillRect(0, 0, width, height);
  const cw = width / PANEL_COLUMNS,
    ch = height / PANEL_ROWS;
  for (let row = 0; row < PANEL_ROWS; row++)
    for (let col = 0; col < PANEL_COLUMNS; col++) {
      const x = col * cw,
        y = row * ch;
      const glass = ctx.createLinearGradient(x, y, x + cw, y + ch);
      glass.addColorStop(0, "#1b2d49");
      glass.addColorStop(0.35, "#0A1A3A");
      glass.addColorStop(1, "#071226");
      ctx.fillStyle = glass;
      ctx.fillRect(x + 0.6, y + 0.6, cw - 1.2, ch - 1.2);
      ctx.strokeStyle = "rgba(199,210,219,0.48)";
      ctx.lineWidth = 0.65;
      ctx.strokeRect(x + 0.4, y + 0.4, cw - 0.8, ch - 0.8);
      ctx.fillStyle = "rgba(218,229,237,0.06)";
      ctx.fillRect(x + 1, y + 1, cw - 2, 1.2);
    }
  const reflection = ctx.createLinearGradient(0, 0, width, height);
  reflection.addColorStop(0, "rgba(235,243,250,0.10)");
  reflection.addColorStop(0.42, "rgba(235,243,250,0.01)");
  reflection.addColorStop(0.6, "rgba(235,243,250,0.07)");
  reflection.addColorStop(1, "rgba(235,243,250,0)");
  ctx.fillStyle = reflection;
  ctx.fillRect(0, 0, width, height);
  return canvas;
}
export function drawPanel(
  ctx: CanvasRenderingContext2D,
  corners: Point[],
  surface: HTMLCanvasElement,
  selected = false,
) {
  const [a, b, , d] = corners;
  if (!a || !b || !d) return;
  ctx.save();
  ctx.beginPath();
  corners.forEach((p, i) => {
    if (!i) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 3;
  ctx.shadowOffsetX = 1.5;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = "#0A1A3A";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  ctx.transform(
    (b.x - a.x) / surface.width,
    (b.y - a.y) / surface.width,
    (d.x - a.x) / surface.height,
    (d.y - a.y) / surface.height,
    a.x,
    a.y,
  );
  ctx.drawImage(surface, 0, 0);
  ctx.restore();
  ctx.strokeStyle = selected ? "#00AFFF" : "#b8c0c7";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
