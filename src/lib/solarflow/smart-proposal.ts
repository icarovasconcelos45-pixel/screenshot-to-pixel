import { jsPDF } from "jspdf";
import { money } from "./data";
import type { InvoiceData } from "./invoice";

export type { InvoiceData } from "./invoice";
export type Kit = { id: string; name: string; power: number; panels: number; price: number };
export type SmartProposal = {
  id: string;
  leadId: string;
  holder: string;
  address: string;
  average: number;
  monthCount: number;
  power: number;
  modules: number;
  moduleWatts?: number;
  kitName: string;
  price: number;
  savings: number;
  payback: number;
  area: number;
  date: string;
  roofImage?: string;
};

export function fullAddress(i: InvoiceData) {
  const street = `${i.street}${i.number ? `, ${i.number}` : ""}`;
  const districtAndCity = `${i.district ? `${i.district}, ` : ""}${i.city}${i.state ? ` - ${i.state}` : ""}`;
  return [street, districtAndCity, i.cep].filter(Boolean).join(", ");
}

export function quoteSystem(power: number, savings: number, kits: Kit[]) {
  const kit = kits.reduce<Kit | undefined>(
    (best, candidate) => (!best || Math.abs(candidate.power - power) < Math.abs(best.power - power) ? candidate : best),
    undefined,
  );
  const price = kit?.price ?? 0;
  return { kit, price, payback: savings > 0 ? Math.ceil(price / savings) : 0 };
}

/** Mandatory formula: average/110 kWp, round up to 0.5 kWp, 580 W modules, 95% savings. */
export function sizeSystem(monthsKwh: number[], bill: number, kits: Kit[]) {
  const total = monthsKwh.reduce((s, v) => s + v, 0);
  const monthCount = Math.max(monthsKwh.length, 1);
  const monthlyAverage = total / monthCount;
  const average = Math.round(monthlyAverage);
  const required = Number((monthlyAverage / 110).toFixed(2));
  const power = Math.ceil((monthlyAverage / 110) * 2) / 2;
  const modules = Math.ceil((power * 1000) / 580);
  const savings = Math.round(bill * 0.95);
  const { kit, price, payback } = quoteSystem(power, savings, kits);
  return {
    total,
    average,
    required,
    power,
    modules,
    kit,
    price,
    savings,
    payback,
    area: modules * 2,
  };
}

export function smartProposalMessage(p: SmartProposal) {
  return `Olá ${p.holder}! Segue sua proposta SolarFlow: kit ${p.power} kWp com ${p.modules} módulos de ${p.moduleWatts ?? 580}W, investimento ${money(p.price)}, economia de ${money(p.savings)}/mês e retorno em ${p.payback} meses.`;
}

export function downloadSmartProposal(p: SmartProposal, company = "Solar Energia SC") {
  const doc = new jsPDF();
  doc.setFontSize(26);
  doc.text(company, 20, 28);
  doc.setFontSize(12);
  doc.text("PROPOSTA SOLAR INTELIGENTE", 20, 40);
  doc.setFontSize(18);
  doc.text(p.holder, 20, 58);
  doc.setFontSize(11);
  doc.text(p.address, 20, 68);
  doc.line(20, 76, 190, 76);
  const rows = [
    `Consumo médio: ${p.average} kWh/mês (média de ${p.monthCount} meses)`,
    `Kit: ${p.power.toLocaleString("pt-BR")} kWp - ${p.modules} módulos de ${p.moduleWatts ?? 580}W`,
    `Inversor: ${p.power.toLocaleString("pt-BR")} kW`,
    `Valor: ${money(p.price)} (${p.kitName})`,
    `Economia: ${money(p.savings)}/mês`,
    `Payback: ${p.payback} meses`,
    `Área necessária: ${p.area} m² • Orientação Norte • Inclinação 18°`,
  ];
  rows.forEach((r, i) => doc.text(r, 20, 90 + i * 10));
  doc.text("Layout dos módulos no telhado", 20, 170);
  if (p.roofImage) {
    doc.addImage(p.roofImage, "JPEG", 38, 175, 133.3, 80);
  } else {
    doc.rect(20, 175, 170, 80);
    const cols = 7;
    for (let i = 0; i < p.modules; i++) {
      doc.setFillColor(37, 99, 235);
      doc.rect(28 + (i % cols) * 23, 183 + Math.floor(i / cols) * 22, 20, 18, "F");
    }
  }
  doc.setFontSize(9);
  doc.text("Confira os dados extraídos e confirme o telhado em visita técnica.", 20, 270);
  doc.save(`Proposta-Inteligente-${p.holder.replaceAll(" ", "-")}.pdf`);
}
