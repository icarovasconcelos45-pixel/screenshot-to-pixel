import { describe, expect, it } from "vitest";
import { parseInvoiceExtraction } from "@/lib/solarflow/invoice";
import { initialKits } from "@/lib/solarflow/data";
import { sizeSystem } from "@/lib/solarflow/smart-proposal";
import { createLayout } from "@/lib/solarflow/layout-builder";
import { fillEntireRoof } from "@/lib/solarflow/designer-geometry";

describe("Leitura de fatura por IA", () => {
  it("aceita titular, endereço e consumo mensal extraídos do modelo", () => {
    const invoice = parseInvoiceExtraction({
      holder: "  João da Silva  ",
      street: "Rua das Palmeiras",
      number: "120",
      district: "Centro",
      city: "Garuva",
      state: "SC",
      cep: "89248-000",
      utility: "Celesc",
      bill: 620.9,
      months: [
        { month: "OUT/2026", kwh: 720 },
        { month: "NOV/2026", kwh: 780 },
      ],
    });

    expect(invoice.holder).toBe("João da Silva");
    expect(invoice.city).toBe("Garuva");
    expect(invoice.bill).toBe(620.9);
    expect(invoice.months).toEqual([
      { month: "OUT/2026", kwh: 720 },
      { month: "NOV/2026", kwh: 780 },
    ]);
  });

  it("não permite gerar dimensionamento sem nenhum consumo mensal legível", () => {
    expect(() =>
      parseInvoiceExtraction({
        holder: "João da Silva",
        street: "Rua das Palmeiras",
        number: "120",
        district: "Centro",
        city: "Garuva",
        state: "SC",
        cep: "89248-000",
        utility: "Celesc",
        bill: 620.9,
        months: [],
      }),
    ).toThrow("dados extraídos estão incompletos");
  });

  it("calcula a média apenas pelos meses efetivamente extraídos", () => {
    const result = sizeSystem([600, 800], 700, initialKits);
    expect(result.average).toBe(700);
    expect(result.power).toBe(6.5);
    expect(result.modules).toBe(12);
    const layout = createLayout("1", "Rua");
    layout.roof = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }];
    layout.invoiceSystemPower = result.power;
    layout.moduleWatts = 580;
    expect(fillEntireRoof(layout).panels).toHaveLength(result.modules);
  });
});
