/** Reference models, not universal dimensions for a wattage class. Sizes in metres. */
export const MODULE_CATALOG = [
  { watts: 580, length: 2.278, width: 1.134, model: "Jinko 72HL4-BDV", source: "https://www.jinkosolar.com/uploads/JKM560-580N-72HL4-BDV-F6-EN.pdf" },
  { watts: 600, length: 2.382, width: 1.134, model: "Jinko 66HL4M", source: "https://solarproof.com.au/datasheets/panel_datasheet_JKM600-620N-66HL4M-V-F1C2-EN.pdf" },
  { watts: 620, length: 2.382, width: 1.134, model: "Jinko 66HL4M", source: "https://solarproof.com.au/datasheets/panel_datasheet_JKM600-620N-66HL4M-V-F1C2-EN.pdf" },
  { watts: 630, length: 2.465, width: 1.134, model: "Jinko 78HL4", source: "https://www.jinkosolar.com/uploads/JKM610-630N-78HL4-(V)-F4-EN.pdf" },
  { watts: 700, length: 2.384, width: 1.303, model: "Jinko 66HL5-BDV", source: "https://www.jinkosolar.com/uploads/JKM700-720N-66HL5-BDV-F2-EN.pdf" },
];
export function moduleSpec(watts: number | undefined) {
  return MODULE_CATALOG.find((item) => item.watts === watts) ?? { watts: 620, width: 1.13, length: 2.38, model: "Layout anterior", source: "" };
}
export const normalizeBearing = (angle: number) => ((angle % 360) + 360) % 360;
/** Shortest signed delta keeps a cursor crossing +/-180 degrees continuous. */
export const bearingDelta = (from: number, to: number) => ((to - from + 540) % 360) - 180;
