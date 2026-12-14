import { describe, expect, it } from "vitest";
import {
  createDefaultProposalAppearance,
  mixProposalColors,
  proposalContrastColor,
  proposalPdfTransform,
} from "@/lib/solarflow/proposal-appearance";
import {
  createBlankDocument,
  createProposalFromTemplate,
  parseStoredProposalDocuments,
} from "@/lib/solarflow/proposal-document";

describe("proposal appearance", () => {
  it("inherits the company's visual identity from the selected template", () => {
    const template = createBlankDocument("template");
    template.appearance = {
      ...template.appearance,
      font: "georgia",
      primaryColor: "#F59E0B",
      secondaryColor: "#7C2D12",
      pageSize: "a5",
      orientation: "landscape",
      cornerStyle: "square",
    };
    const proposal = createProposalFromTemplate(template, "Novo Lead");
    expect(proposal.appearance).toEqual(template.appearance);
    expect(proposal.appearance).not.toBe(template.appearance);
  });

  it("adds the default appearance to documents saved before customization", () => {
    const legacy: Record<string, unknown> = { ...createBlankDocument("template") };
    delete legacy["appearance"];
    const documents = parseStoredProposalDocuments(JSON.stringify([legacy]));
    expect(documents).toHaveLength(1);
    expect(documents[0]?.appearance).toEqual(createDefaultProposalAppearance());
  });

  it("fits the complete design inside the selected PDF page", () => {
    const a5 = proposalPdfTransform(148, 210);
    expect(210 * a5.scale).toBeCloseTo(148);
    expect(297 * a5.scale).toBeLessThanOrEqual(210);
    expect(a5.offsetX).toBeCloseTo(0);

    const landscape = proposalPdfTransform(297, 210);
    expect(297 * landscape.scale).toBeCloseTo(210);
    expect(210 * landscape.scale + landscape.offsetX * 2).toBeCloseTo(297);
  });

  it("derives readable supporting colors from custom brand colors", () => {
    expect(mixProposalColors("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    expect(proposalContrastColor("#F59E0B")).toBe("#0F1E2E");
    expect(proposalContrastColor("#0F1E2E")).toBe("#FFFFFF");
  });
});
