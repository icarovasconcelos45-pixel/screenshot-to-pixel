import { jsPDF } from "jspdf";
import { money } from "./data";

export type Kit = { id: string; name: string; power: number; panels: number; price: number };
export type InvoiceData = {
  holder: string;
  street: string;
  number: string;
  district: string;
  city: string;
  cep: string;
  utility: string;
  months: { month: string; kwh: number }[];
  bill: number;
};
export type SmartProposal = {
  id: string;
  leadId: string;
  holder: string;
  address: string;
  average: number;
  power: number;
  modules: number;
  kitName: string;
  price: number;
  savings: number;
  payback: number;
  area: number;
  date: string;
};

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const SAMPLE_KWH = [720, 750, 810, 830, 790, 760, 740, 770, 800, 820, 780, 790];

/** Simulated AI reading of the invoice, using the lead's data where available. */
export function sampleInvoice(
  name: string,
  address: string,
  city: string,
  bill: number,
): InvoiceData {
  const [street = "Rua São João", number = "120"] = address.split(",").map((s) => s.trim());
  return {
    holder: name.split(" ").length < 3 ? `${name} Santos` : name,
    street,
    number,
    district: "Centro",
    city,
    cep: "89248-000",
    utility: "Celesc",
    months: MONTHS.map((month, i) => ({ month, kwh: SAMPLE_KWH[i] ?? 780 })),
    bill: bill > 0 ? bill : 620,
  };
}

export function fullAddress(i: InvoiceData) {
  return `${i.street}, ${i.number} - ${i.district}, ${i.city} - SC, ${i.cep}`;
}

/** Mandatory formula: average/110 kWp, round up to 0.5 kWp, 580 W modules, 95% savings. */
export function sizeSystem(monthsKwh: number[], bill: number, kits: Kit[]) {
  const total = monthsKwh.reduce((s, v) => s + v, 0);
  const average = Math.round(total / 12);
  const required = Number((total / 12 / 110).toFixed(2));
  const power = Math.ceil((total / 12 / 110) * 2) / 2;
  const modules = Math.ceil((power * 1000) / 580);
  const kit = kits.reduce<Kit | undefined>(
    (best, k) => (!best || Math.abs(k.power - power) < Math.abs(best.power - power) ? k : best),
    undefined,
  );
  const price = kit?.price ?? 0;
  const savings = Math.round(bill * 0.95);
  const payback = savings > 0 ? Math.ceil(price / savings) : 0;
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
  return `Olá ${p.holder}! Segue sua proposta SolarFlow: kit ${p.power} kWp com ${p.modules} módulos de 580W, investimento ${money(p.price)}, economia de ${money(p.savings)}/mês e retorno em ${p.payback} meses.`;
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
    `Consumo médio: ${p.average} kWh/mês (média dos últimos 12 meses)`,
    `Kit: ${p.power.toLocaleString("pt-BR")} kWp - ${p.modules} módulos de 580W`,
    `Inversor: ${p.power.toLocaleString("pt-BR")} kW`,
    `Valor: ${money(p.price)} (${p.kitName})`,
    `Economia: ${money(p.savings)}/mês`,
    `Payback: ${p.payback} meses`,
    `Área necessária: ${p.area} m² • Orientação Norte • Inclinação 18°`,
  ];
  rows.forEach((r, i) => doc.text(r, 20, 90 + i * 10));
  doc.text("Layout dos módulos no telhado", 20, 170);
  doc.rect(20, 175, 170, 80);
  const cols = 7;
  for (let i = 0; i < p.modules; i++) {
    doc.setFillColor(37, 99, 235);
    doc.rect(28 + (i % cols) * 23, 183 + Math.floor(i / cols) * 22, 20, 18, "F");
  }
  doc.setFontSize(9);
  doc.text("Valores e leitura da fatura são demonstrativos. Confirmar em visita técnica.", 20, 270);
  doc.save(`Proposta-Inteligente-${p.holder.replaceAll(" ", "-")}.pdf`);
}
