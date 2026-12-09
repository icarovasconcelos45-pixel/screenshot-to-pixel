import { jsPDF } from "jspdf";
import { calculateSolar, money, type Lead, initialKits } from "./data";
export function downloadProposal(
  lead: Lead,
  kit: (typeof initialKits)[number],
  template = "Moderno",
  company = "Solar Energia SC",
  roofCount = 0,
) {
  const doc = new jsPDF();
  const solar = calculateSolar(lead.kwh, lead.bill);
  doc.setFontSize(28);
  doc.text(company, 20, 30);
  doc.setFontSize(12);
  doc.text(`PROPOSTA SOLAR • ${template}`, 20, 43);
  doc.setFontSize(22);
  doc.text(lead.name, 20, 65);
  doc.setFontSize(12);
  doc.text(`${lead.address} - ${lead.city}, SC`, 20, 77);
  doc.text(`Consumo médio: ${lead.kwh} kWh | Conta: ${money(lead.bill)}`, 20, 90);
  doc.line(20, 100, 190, 100);
  doc.text("Seu sistema fotovoltaico", 20, 115);
  doc.text(`${kit.name} | ${kit.panels} placas de 580W | Inversor ${kit.power}kW`, 20, 130);
  doc.text("Estrutura em alumínio e cabeamento solar 6mm", 20, 140);
  doc.text(`Investimento à vista: ${money(kit.price)}`, 20, 160);
  doc.text(`Parcelamento simulado: 12x ${money(kit.price / 12)} sem juros`, 20, 171);
  doc.text(`Economia mensal estimada: ${money(solar.savings)}`, 20, 189);
  doc.text(`Retorno estimado: ${(kit.price / (solar.savings * 12)).toFixed(1)} anos`, 20, 200);
  doc.text(`Economia acumulada em 25 anos: ${money(solar.savings * 12 * 25)}`, 20, 211);
  doc.text(`Layout de telhado: ${roofCount} placas posicionadas`, 20, 226);
  doc.text("Validade: 7 dias. Valores e geração são estimativas demonstrativas.", 20, 247);
  doc.text("Aceite simulado no SolarFlow CRM.", 20, 259);
  doc.addPage();
  doc.setFontSize(22);
  doc.text("Economia ao longo de 25 anos", 20, 30);
  doc.setFontSize(11);
  for (let year = 5; year <= 25; year += 5) {
    doc.text(`${year} anos`, 20, 45 + year * 5);
    doc.rect(50, 40 + year * 5, year * 5, 9);
    doc.text(money(solar.savings * 12 * year), 50, 62 + year * 5);
  }
  doc.save(`Proposta-${lead.name.replaceAll(" ", "-")}.pdf`);
}
