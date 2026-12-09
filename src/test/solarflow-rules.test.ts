import { describe, it, expect } from "vitest";
import {
  initialLeads,
  initialKits,
  stages,
  calculateSolar,
  finalPrice,
  discountAllowed,
  objectionReplies,
} from "@/lib/solarflow/data";
import { canReadInvoice } from "@/lib/solarflow/form";
describe("SolarFlow business rules", () => {
  it("starts with 8 Santa Catarina leads", () => {
    expect(initialLeads).toHaveLength(8);
    expect(initialLeads.filter((l) => l.city === "Garuva")).toHaveLength(2);
  });
  it("includes 4kWp, 6kWp and 10kWp kits", () => {
    expect(initialKits.map((k) => k.power)).toEqual([4, 6, 10]);
  });
  it("includes all requested pipeline stages", () => {
    expect(stages).toEqual([
      "Novo Lead",
      "Conversando",
      "Proposta Enviada",
      "Negociação",
      "Agendado",
      "Fechado",
      "Perdido",
    ]);
  });
  it("requires explicit invoice consent", () => {
    expect(canReadInvoice(false, "fatura.pdf")).toBe(false);
    expect(canReadInvoice(true, "")).toBe(false);
    expect(canReadInvoice(true, "fatura.pdf")).toBe(true);
  });
  it("adds kit, labor, margin and commission to final price", () => {
    expect(finalPrice(17800, 3000, 25, 5)).toBe(27040);
  });
  it("permits at most the specified 5% discount", () => {
    expect(discountAllowed(5, 5)).toBe(true);
    expect(discountAllowed(5.01, 5)).toBe(false);
    expect(discountAllowed(-1, 5)).toBe(false);
  });
  it("estimates panels and savings from energy consumption", () => {
    expect(calculateSolar(550, 620)).toEqual({
      panels: 9,
      power: 5.22,
      savings: 558,
      investment: 18800,
    });
  });
  it("returns three consultative responses for price objection", () => {
    const result = objectionReplies("Achei caro", 620);
    expect(result.kind).toBe("Preço");
    expect(result.replies).toHaveLength(3);
    expect(result.score).toBe(82);
  });
});
