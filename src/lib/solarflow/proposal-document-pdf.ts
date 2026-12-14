import { jsPDF } from "jspdf";
import type { ProposalCard, ProposalDocument } from "./proposal-document";
import { proposalChartNumber } from "./proposal-document";

const GREEN: [number, number, number] = [46, 158, 46];
const NAVY: [number, number, number] = [15, 30, 46];
const MUTED: [number, number, number] = [102, 116, 124];
const PALE: [number, number, number] = [242, 247, 242];
const WHITE: [number, number, number] = [255, 255, 255];

function valueOr(value: string, placeholder: string) {
  return value.trim() || placeholder;
}

function write(doc: jsPDF, value: string, x: number, y: number, width: number, size = 10, color = NAVY, style: "normal" | "bold" = "normal") {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
  const split: unknown = doc.splitTextToSize(value, width);
  const lines = Array.isArray(split) ? split.filter((line): line is string => typeof line === "string") : [value];
  doc.text(lines, x, y);
  return y + lines.length * size * 0.42;
}

function pageHeading(doc: jsPDF, number: number, section: string, title: string) {
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, 210, 5, "F");
  write(doc, `PÁGINA ${number}  /  ${section}`, 18, 21, 174, 8, GREEN, "bold");
  write(doc, valueOr(title, "[TÍTULO]"), 18, 34, 174, 22, NAVY, "bold");
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(0.8);
  doc.line(18, 42, 52, 42);
}

function footer(doc: jsPDF, page: number) {
  doc.setDrawColor(220, 228, 222);
  doc.line(18, 281, 192, 281);
  write(doc, "PROPOSTA", 18, 288, 80, 7, MUTED, "bold");
  write(doc, `${String(page).padStart(2, "0")} / 08`, 164, 288, 28, 7, MUTED, "bold");
}

function imageForPdf(source: string, targetWidth: number, targetHeight: number): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.addEventListener("load", () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const context = canvas.getContext("2d");
        if (!context) { resolve(null); return; }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, targetWidth, targetHeight);
        const scale = Math.max(targetWidth / image.naturalWidth, targetHeight / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        context.drawImage(image, (targetWidth - width) / 2, (targetHeight - height) / 2, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      } catch { resolve(null); }
    }, { once: true });
    image.addEventListener("error", () => resolve(null), { once: true });
    if (/^https?:/.test(source)) image.crossOrigin = "anonymous";
    image.src = source;
  });
}

async function imageBox(doc: jsPDF, source: string, x: number, y: number, width: number, height: number, label: string) {
  if (source) {
    const data = await imageForPdf(source, Math.round(width * 10), Math.round(height * 10));
    if (data) { doc.addImage(data, "JPEG", x, y, width, height); return; }
  }
  doc.setFillColor(...PALE);
  doc.setDrawColor(196, 214, 197);
  doc.rect(x, y, width, height, "FD");
  write(doc, label, x + 3, y + height / 2, width - 6, 7, MUTED, "bold");
}

function cards(doc: jsPDF, items: ProposalCard[], y: number, columns: number, height = 28) {
  const gap = 4;
  const width = (174 - gap * (columns - 1)) / columns;
  items.forEach((card, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = 18 + column * (width + gap);
    const top = y + row * (height + gap);
    doc.setFillColor(...PALE);
    doc.setDrawColor(215, 228, 216);
    doc.roundedRect(x, top, width, height, 2, 2, "FD");
    write(doc, valueOr(card.label, "[NOME DO CARD]"), x + 4, top + 8, width - 8, 7, MUTED, "bold");
    write(doc, valueOr(card.value, "[VALOR]"), x + 4, top + 19, width - 8, 13, GREEN, "bold");
  });
  return y + Math.ceil(items.length / columns) * (height + gap);
}

function monthlyChart(doc: jsPDF, proposal: ProposalDocument, x: number, y: number, width: number, height: number) {
  const values = proposal.performance.months.flatMap((month) => [proposalChartNumber(month.generation), proposalChartNumber(month.consumption)]);
  const maximum = Math.max(1, ...values);
  doc.setFillColor(250, 252, 250);
  doc.rect(x, y, width, height, "F");
  const slot = width / 12;
  proposal.performance.months.forEach((month, index) => {
    const generation = Math.max(0, proposalChartNumber(month.generation)) / maximum * (height - 18);
    const consumption = Math.max(0, proposalChartNumber(month.consumption)) / maximum * (height - 18);
    doc.setFillColor(...GREEN);
    doc.rect(x + index * slot + 2, y + height - 10 - generation, 2.8, generation, "F");
    doc.setFillColor(...NAVY);
    doc.rect(x + index * slot + 5.3, y + height - 10 - consumption, 2.8, consumption, "F");
    write(doc, month.month || "—", x + index * slot, y + height - 3, slot, 6, MUTED);
  });
}

function yearlyChart(doc: jsPDF, proposal: ProposalDocument, x: number, y: number, width: number, height: number) {
  const years = proposal.investment.years;
  const maximum = Math.max(1, ...years.map((year) => Math.abs(proposalChartNumber(year.flow))));
  const slot = width / Math.max(1, years.length);
  doc.setDrawColor(220, 228, 222);
  doc.line(x, y + height - 10, x + width, y + height - 10);
  years.forEach((year, index) => {
    const bar = Math.abs(proposalChartNumber(year.flow)) / maximum * (height - 20);
    doc.setFillColor(...GREEN);
    doc.rect(x + index * slot + slot * 0.25, y + height - 10 - bar, slot * 0.5, bar, "F");
    write(doc, year.period || "—", x + index * slot, y + height - 3, slot, 6, MUTED);
  });
}

async function coverPage(doc: jsPDF, proposal: ProposalDocument) {
  await imageBox(doc, proposal.cover.coverImage, 0, 0, 210, 104, "[FOTO DE CAPA]");
  doc.setFillColor(...NAVY);
  doc.rect(0, 104, 210, 5, "F");
  await imageBox(doc, proposal.cover.logo, 18, 119, 45, 22, "[LOGO]");
  doc.setFillColor(...GREEN);
  doc.roundedRect(130, 118, 62, 10, 2, 2, "F");
  write(doc, valueOr(proposal.cover.badge, "[TEXTO DO BADGE]"), 133, 124.5, 56, 7, WHITE, "bold");
  write(doc, valueOr(proposal.cover.preparedFor, "[PREPARADA PARA]"), 18, 159, 160, 8, GREEN, "bold");
  write(doc, valueOr(proposal.cover.clientName, "[NOME DO CLIENTE]"), 18, 176, 174, 26, NAVY, "bold");
  write(doc, valueOr(proposal.cover.projectName, "[NOME DO PROJETO / EMPRESA DO CLIENTE]"), 18, 195, 174, 11, MUTED);
  doc.setFillColor(...PALE);
  doc.roundedRect(18, 209, 62, 22, 2, 2, "F");
  write(doc, `${valueOr(proposal.cover.power, "[POTÊNCIA]")} kWp`, 23, 223, 52, 16, GREEN, "bold");
  write(doc, valueOr(proposal.cover.senderCompany, "[NOME DA EMPRESA QUE ENVIA]"), 18, 247, 174, 11, NAVY, "bold");
  doc.setFillColor(...NAVY);
  doc.rect(0, 266, 210, 31, "F");
  write(doc, `${valueOr(proposal.cover.proposalNumber, "[Nº DA PROPOSTA]")}  |  ${valueOr(proposal.cover.validUntil, "[VÁLIDA ATÉ]")}`, 18, 283, 174, 8, WHITE);
}

async function aboutPage(doc: jsPDF, proposal: ProposalDocument) {
  pageHeading(doc, 2, "SOBRE NÓS", proposal.about.title);
  write(doc, valueOr(proposal.about.description, "[TEXTO SOBRE A EMPRESA]"), 18, 55, 174, 10, MUTED);
  cards(doc, proposal.about.stats, 76, 2, 25);
  write(doc, "NOSSOS DIFERENCIAIS", 18, 115, 174, 8, GREEN, "bold");
  proposal.about.differentials.slice(0, 5).forEach((item, index) => {
    doc.setFillColor(...GREEN);
    doc.circle(20, 126 + index * 7, 1.3, "F");
    write(doc, valueOr(item.text, `[DIFERENCIAL ${index + 1}]`), 25, 128 + index * 7, 160, 9, NAVY);
  });
  for (let index = 0; index < 6; index++) {
    const column = index % 3;
    const row = Math.floor(index / 3);
    await imageBox(doc, proposal.about.photos[index] ?? "", 18 + column * 59, 169 + row * 45, 55, 41, `[FOTO ${index + 1}]`);
  }
  footer(doc, 2);
}

function engineeringPage(doc: jsPDF, proposal: ProposalDocument) {
  pageHeading(doc, 3, "ENGENHARIA", proposal.engineering.title);
  proposal.engineering.rows.slice(0, 12).forEach((row, index) => {
    const y = 54 + index * 10;
    doc.setFillColor(...(index % 2 === 0 ? PALE : WHITE));
    doc.rect(18, y - 6, 174, 10, "F");
    write(doc, valueOr(row.label, "[LABEL]"), 22, y, 70, 8, MUTED, "bold");
    write(doc, valueOr(row.value, "[VALOR]"), 96, y, 91, 9, NAVY);
  });
  write(doc, "GARANTIAS", 18, 187, 174, 9, GREEN, "bold");
  proposal.engineering.warranties.forEach((warranty, index) => {
    const x = 18 + (index % 2) * 89;
    const y = 197 + Math.floor(index / 2) * 31;
    doc.setFillColor(...PALE);
    doc.roundedRect(x, y, 85, 26, 2, 2, "F");
    write(doc, valueOr(warranty.title, "[TÍTULO GARANTIA]"), x + 4, y + 9, 77, 8, NAVY, "bold");
    write(doc, valueOr(warranty.time, "[TEMPO]"), x + 4, y + 20, 77, 11, GREEN, "bold");
  });
  footer(doc, 3);
}

function performancePage(doc: jsPDF, proposal: ProposalDocument) {
  pageHeading(doc, 4, "PERFORMANCE ANUAL", proposal.performance.title);
  write(doc, valueOr(proposal.performance.intro, "[TEXTO DE APOIO]"), 18, 53, 174, 9, MUTED);
  monthlyChart(doc, proposal, 18, 67, 174, 66);
  const y = 139;
  ["MÊS", "GERAÇÃO", "CONSUMO"].forEach((label, index) => write(doc, label, 20 + index * 57, y, 52, 7, GREEN, "bold"));
  proposal.performance.months.forEach((month, index) => {
    const rowY = y + 7 + index * 6.2;
    doc.setDrawColor(230, 235, 230);
    doc.line(18, rowY + 2, 192, rowY + 2);
    write(doc, month.month || "—", 20, rowY, 50, 7, NAVY);
    write(doc, month.generation || "0", 77, rowY, 50, 7, NAVY);
    write(doc, month.consumption || "0", 134, rowY, 50, 7, NAVY);
  });
  cards(doc, proposal.performance.cards, 222, 4, 38);
  footer(doc, 4);
}

function financialPage(doc: jsPDF, proposal: ProposalDocument) {
  pageHeading(doc, 5, "RESULTADO FINANCEIRO", proposal.financial.title);
  write(doc, valueOr(proposal.financial.intro, "[TEXTO DE APOIO]"), 18, 57, 174, 11, MUTED);
  cards(doc, proposal.financial.cards, 80, 2, 36);
  doc.setFillColor(...NAVY);
  doc.roundedRect(18, 210, 174, 42, 2, 2, "F");
  write(doc, valueOr(proposal.financial.support, "[TEXTO DE APOIO]"), 25, 225, 160, 10, WHITE, "bold");
  write(doc, valueOr(proposal.financial.footnote, "[TEXTO FINAL]"), 18, 266, 174, 8, MUTED);
  footer(doc, 5);
}

function investmentPage(doc: jsPDF, proposal: ProposalDocument) {
  pageHeading(doc, 6, "SEU DINHEIRO TRABALHANDO", proposal.investment.title);
  write(doc, valueOr(proposal.investment.intro, "[TEXTO DE APOIO]"), 18, 53, 174, 9, MUTED);
  cards(doc, proposal.investment.cards, 68, 3, 28);
  yearlyChart(doc, proposal, 18, 107, 174, 55);
  const labels = ["PERÍODO", "CONTA", "FLUXO", "SALDO"];
  labels.forEach((label, index) => write(doc, label, 20 + index * 43, 174, 40, 7, GREEN, "bold"));
  proposal.investment.years.slice(0, 10).forEach((year, index) => {
    const y = 184 + index * 7;
    [year.period, year.bill, year.flow, year.balance].forEach((value, column) => write(doc, value || "—", 20 + column * 43, y, 39, 8, NAVY));
    doc.setDrawColor(230, 235, 230);
    doc.line(18, y + 2, 192, y + 2);
  });
  write(doc, valueOr(proposal.investment.footnote, "[TEXTO FINAL]"), 18, 265, 174, 8, MUTED);
  footer(doc, 6);
}

function commercialPage(doc: jsPDF, proposal: ProposalDocument) {
  pageHeading(doc, 7, "CONDIÇÕES COMERCIAIS", proposal.commercial.title);
  proposal.commercial.blocks.forEach((block, index) => {
    const y = 60 + index * 57;
    doc.setFillColor(...PALE);
    doc.roundedRect(18, y, 174, 48, 2, 2, "F");
    write(doc, `0${index + 1}`, 24, y + 15, 18, 17, GREEN, "bold");
    write(doc, valueOr(block.title, "[TÍTULO]"), 48, y + 13, 136, 11, NAVY, "bold");
    write(doc, valueOr(block.text, "[TEXTO]"), 48, y + 25, 136, 9, MUTED);
  });
  write(doc, valueOr(proposal.commercial.finalText, "[TEXTO FINAL]"), 18, 245, 174, 10, NAVY, "bold");
  footer(doc, 7);
}

function contractPage(doc: jsPDF, proposal: ProposalDocument) {
  pageHeading(doc, 8, "CONTRATAÇÃO", proposal.contract.title);
  write(doc, valueOr(proposal.contract.term, "[TEXTO DO TERMO]"), 18, 58, 174, 10, NAVY);
  const signatures = [proposal.contract.clientSignature, proposal.contract.companySignature];
  signatures.forEach((signature, index) => {
    const x = 18 + index * 91;
    doc.setDrawColor(...NAVY);
    doc.line(x, 220, x + 81, 220);
    write(doc, valueOr(signature, index === 0 ? "[NOME DO CLIENTE]" : "[NOME DA EMPRESA + CNPJ]"), x, 230, 81, 9, NAVY, "bold");
    write(doc, index === 0 ? "Assinatura do cliente" : "Assinatura da empresa", x, 238, 81, 8, MUTED);
  });
  footer(doc, 8);
}

export async function downloadProposalDocument(proposal: ProposalDocument) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  await coverPage(doc, proposal);
  doc.addPage(); await aboutPage(doc, proposal);
  doc.addPage(); engineeringPage(doc, proposal);
  doc.addPage(); performancePage(doc, proposal);
  doc.addPage(); financialPage(doc, proposal);
  doc.addPage(); investmentPage(doc, proposal);
  doc.addPage(); commercialPage(doc, proposal);
  doc.addPage(); contractPage(doc, proposal);
  const name = (proposal.cover.clientName.trim() || "editavel").replaceAll(/[^a-zA-Z0-9À-ÿ]+/g, "-");
  doc.save(`Proposta-${name}.pdf`);
}
