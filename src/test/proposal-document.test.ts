import { describe, expect, it } from "vitest";
import { createBlankDocument, createProposalFromTemplate, proposalChartNumber } from "@/lib/solarflow/proposal-document";

describe("proposal documents", () => {
  it("starts a proposal with the lead name and all commercial values empty", () => {
    const proposal = createBlankDocument("proposal", "Nome do Lead");
    expect(proposal.cover.clientName).toBe("Nome do Lead");
    expect(proposal.cover.power).toBe("");
    expect(proposal.financial.cards.every((card) => card.value === "")).toBe(true);
    expect(proposal.performance.months).toHaveLength(12);
    expect(proposal.about.photos).toHaveLength(6);
  });

  it("reuses template structure but clears client-specific values", () => {
    const template = createBlankDocument("template");
    template.about.title = "Texto institucional editado";
    template.cover.senderCompany = "Empresa editada";
    template.cover.clientName = "Cliente anterior";
    template.performance.months[0]!.generation = "500";
    template.financial.cards[0]!.value = "1000";
    const proposal = createProposalFromTemplate(template, "Novo Lead");
    expect(proposal.about.title).toBe("Texto institucional editado");
    expect(proposal.cover.senderCompany).toBe("Empresa editada");
    expect(proposal.cover.clientName).toBe("Novo Lead");
    expect(proposal.performance.months[0]!.generation).toBe("");
    expect(proposal.financial.cards[0]!.value).toBe("");
    expect(proposal.id).not.toBe(template.id);
  });

  it("accepts Brazilian decimal values in editable charts", () => {
    expect(proposalChartNumber("1.234,56")).toBe(1234.56);
    expect(proposalChartNumber("850")).toBe(850);
    expect(proposalChartNumber("")).toBe(0);
  });
});
