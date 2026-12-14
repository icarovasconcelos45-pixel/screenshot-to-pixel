import { z } from "zod";

const hexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const proposalAppearanceSchema = z.object({
  font: z.enum(["manrope", "arial", "georgia", "courier"]),
  primaryColor: hexColorSchema,
  secondaryColor: hexColorSchema,
  paperColor: hexColorSchema,
  pageSize: z.enum(["a4", "a5", "letter"]),
  orientation: z.enum(["portrait", "landscape"]),
  cornerStyle: z.enum(["square", "rounded"]),
});

export type ProposalAppearance = z.infer<typeof proposalAppearanceSchema>;
export type RgbColor = [number, number, number];

export const DEFAULT_PROPOSAL_APPEARANCE: ProposalAppearance = {
  font: "manrope",
  primaryColor: "#2E9E2E",
  secondaryColor: "#0F1E2E",
  paperColor: "#FFFFFF",
  pageSize: "a4",
  orientation: "portrait",
  cornerStyle: "rounded",
};

export function createDefaultProposalAppearance(): ProposalAppearance {
  return { ...DEFAULT_PROPOSAL_APPEARANCE };
}

export function proposalFontFamily(font: ProposalAppearance["font"]) {
  if (font === "arial") return "Arial, Helvetica, sans-serif";
  if (font === "georgia") return "Georgia, 'Times New Roman', serif";
  if (font === "courier") return "'Courier New', Courier, monospace";
  return "Manrope, Arial, sans-serif";
}

export function proposalPdfFont(font: ProposalAppearance["font"]): "helvetica" | "times" | "courier" {
  if (font === "georgia") return "times";
  if (font === "courier") return "courier";
  return "helvetica";
}

export function hexToRgb(hex: string): RgbColor {
  const parsed = hexColorSchema.safeParse(hex);
  const value = parsed.success ? parsed.data.slice(1) : "000000";
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

export function mixProposalColors(foreground: string, background: string, amount: number) {
  const from = hexToRgb(foreground);
  const to = hexToRgb(background);
  const weight = Math.min(1, Math.max(0, amount));
  const channels = from.map((channel, index) => Math.round(channel * weight + (to[index] ?? 0) * (1 - weight)));
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function proposalContrastColor(background: string) {
  const [red, green, blue] = hexToRgb(background);
  const luminance = (red * 299 + green * 587 + blue * 114) / 1000;
  return luminance > 160 ? "#0F1E2E" : "#FFFFFF";
}

export function proposalPageDimensions(appearance: Pick<ProposalAppearance, "pageSize" | "orientation">) {
  const dimensions = appearance.pageSize === "a5"
    ? { width: 148, height: 210 }
    : appearance.pageSize === "letter"
      ? { width: 215.9, height: 279.4 }
      : { width: 210, height: 297 };
  return appearance.orientation === "landscape"
    ? { width: dimensions.height, height: dimensions.width }
    : dimensions;
}

export function proposalPdfTransform(pageWidth: number, pageHeight: number) {
  const designWidth = 210;
  const designHeight = 297;
  const scale = Math.min(pageWidth / designWidth, pageHeight / designHeight);
  const offsetX = (pageWidth - designWidth * scale) / 2;
  const offsetY = (pageHeight - designHeight * scale) / 2;
  return {
    scale,
    offsetX,
    offsetY,
    translateY: scale * designHeight + offsetY - scale * pageHeight,
  };
}
