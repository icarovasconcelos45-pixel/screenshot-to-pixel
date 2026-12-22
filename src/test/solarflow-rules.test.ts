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
import { quoteSystem, sizeSystem } from "@/lib/solarflow/smart-proposal";
describe("Smart proposal sizing", () => {
  const months = [720, 750, 810, 830, 790, 760, 740, 770, 800, 820, 780, 790];
  it("averages 12 months, divides by 110 and rounds up to 7.5 kWp with 13 modules", () => {
    const r = sizeSystem(months, 620, initialKits);
    expect(r.total).toBe(9360);
    expect(r.average).toBe(780);
    expect(r.power).toBe(7.5);
    expect(r.modules).toBe(13);
    expect(r.area).toBe(26);
  });
  it("uses the nearest admin kit price, 95% savings and payback in months", () => {
    const r = sizeSystem(months, 620, initialKits);
    expect(r.kit?.power).toBe(6);
    expect(r.savings).toBe(589);
    expect(r.payback).toBe(Math.ceil(28500 / 589));
  });
  it("keeps the quote tied to the actual drawn power when the module quantity changes", () => {
    const kits = [{ id: "small", name: "Kit 4", power: 4, panels: 7, price: 20000 }, { id: "large", name: "Kit 10", power: 10, panels: 17, price: 40000 }];
    const small = quoteSystem(2 * 0.58, 800, kits);
    const large = quoteSystem(20 * 0.58, 800, kits);
    expect(small.kit?.name).toBe("Kit 4"); expect(small.price).toBe(20000); expect(small.payback).toBe(25);
    expect(large.kit?.name).toBe("Kit 10"); expect(large.price).toBe(40000); expect(large.payback).toBe(50);
  });
});
