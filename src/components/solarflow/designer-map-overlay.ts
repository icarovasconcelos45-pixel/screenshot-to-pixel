import { distance, panelCorners, toGeo, type Point } from "@/lib/solarflow/layout-builder";
import { createPanelSurface, drawPanel } from "@/lib/solarflow/panel-renderer";
import type { LayoutMapProps } from "./layout-map";
export type DesignerOverlay = google.maps.OverlayView & { repaint: () => void; preview: Point[] };
export function createDesignerOverlay(
  host: HTMLDivElement,
  getProps: () => LayoutMapProps,
): DesignerOverlay {
  class Overlay extends google.maps.OverlayView {
    canvas = document.createElement("canvas");
    surface = createPanelSurface();
    preview: Point[] = [];
    override onAdd() {
      this.canvas.style.position = "absolute";
      this.canvas.style.pointerEvents = "none";
      this.getPanes()?.overlayLayer.append(this.canvas);
    }
    override onRemove() {
      this.canvas.remove();
    }
    override draw() {
      this.repaint();
    }
    repaint() {
      const projection = this.getProjection(),
        width = host.clientWidth,
        height = host.clientHeight;
      if (!projection || !width || !height) return;
      const geo = projection.fromContainerPixelToLatLng(new google.maps.Point(0, 0));
      if (!geo) return;
      const offset = projection.fromLatLngToDivPixel(geo);
      if (!offset) return;
      this.canvas.style.left = `${offset.x}px`;
      this.canvas.style.top = `${offset.y}px`;
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
      const ratio = Math.min(window.devicePixelRatio, 2);
      this.canvas.width = Math.round(width * ratio);
      this.canvas.height = Math.round(height * ratio);
      const ctx = this.canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(ratio, ratio);
      const props = getProps(),
        { layout } = props;
      const convert = (p: Point): Point => {
        const [lat, lng] = toGeo(layout.origin, p);
        return (
          projection.fromLatLngToContainerPixel(new google.maps.LatLng(lat, lng)) ?? { x: 0, y: 0 }
        );
      };
      const polygon = (points: Point[], stroke: string, fill?: string, closed = true) => {
        ctx.beginPath();
        points.map(convert).forEach((p, i) => {
          if (!i) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        if (closed) ctx.closePath();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = stroke;
        ctx.stroke();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
      };
      const measure = (points: Point[], closed: boolean) =>
        points.forEach((a, i) => {
          const b = points[(i + 1) % points.length];
          if (!b || (!closed && i === points.length - 1)) return;
          const p = convert({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }),
            text = `${distance(a, b).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m`;
          ctx.font = "10px Arial";
          const size = ctx.measureText(text).width;
          ctx.fillStyle = "#fff";
          ctx.fillRect(p.x - size / 2 - 3, p.y - 8, size + 6, 14);
          ctx.fillStyle = "#232323";
          ctx.textAlign = "center";
          ctx.fillText(text, p.x, p.y + 2);
        });
      const vertex = (p: Point) => {
        const v = convert(p);
        ctx.beginPath();
        ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.strokeStyle = "#FFD700";
        ctx.lineWidth = 1;
        ctx.stroke();
      };
      if (props.outlinesVisible)
        for (const roof of [layout.roof, ...layout.additionalRoofs]) {
          if (roof.length < 3) continue;
          polygon(roof, "#FFD700");
          measure(roof, true);
          if (props.mode === "select") roof.forEach(vertex);
        }
      layout.obstacles.forEach((o) => polygon(o.points, "#777", "#929292"));
      layout.panels.forEach((panel) =>
        drawPanel(ctx, panelCorners(panel).map(convert), this.surface, panel.id === props.selected),
      );
      if (props.mode === "draw") {
        polygon(props.drawing, "#FFD700", undefined, false);
        measure(props.drawing, false);
        props.drawing.forEach(vertex);
      }
      if (this.preview.length) polygon(this.preview, "#00AFFF", "rgba(0,175,255,0.12)");
    }
  }
  return new Overlay();
}
