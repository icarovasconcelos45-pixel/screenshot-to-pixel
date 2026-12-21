import { jsPDF } from "jspdf";
import type { ProposalCard, ProposalDocument } from "./proposal-document";
import { proposalChartNumber } from "./proposal-document";
import {
  hexToRgb,
  mixProposalColors,
  proposalContrastColor,
  proposalPdfFont,
  proposalPdfTransform,
  type ProposalAppearance,
  type RgbColor,
} from "./proposal-appearance";

type PdfTheme = {
  primary: RgbColor;
  secondary: RgbColor;
  paper: RgbColor;
  muted: RgbColor;
  soft: RgbColor;
  line: RgbColor;
  onPrimary: RgbColor;
  onSecondary: RgbColor;
  font: "helvetica" | "times" | "courier";
  radius: number;
};

function createPdfTheme(appearance: ProposalAppearance): PdfTheme {
  return {
    primary: hexToRgb(appearance.primaryColor),
    secondary: hexToRgb(appearance.secondaryColor),
    paper: hexToRgb(appearance.paperColor),
    muted: hexToRgb(mixProposalColors(appearance.secondaryColor, appearance.paperColor, 0.62)),
    soft: hexToRgb(mixProposalColors(appearance.primaryColor, appearance.paperColor, 0.06)),
    line: hexToRgb(mixProposalColors(appearance.primaryColor, appearance.paperColor, 0.18)),
    onPrimary: hexToRgb(proposalContrastColor(appearance.primaryColor)),
    onSecondary: hexToRgb(proposalContrastColor(appearance.secondaryColor)),
    font: proposalPdfFont(appearance.font),
    radius: appearance.cornerStyle === "rounded" ? 2 : 0,
  };
}

function valueOr(value: string, placeholder: string) {
  return value.trim() || placeholder;
}

function write(doc: jsPDF, theme: PdfTheme, value: string, x: number, y: number, width: number, size = 10, color = theme.secondary, style: "normal" | "bold" = "normal") {
  doc.setFont(theme.font, style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
  const split: unknown = doc.splitTextToSize(value, width);
  const lines = Array.isArray(split) ? split.filter((line): line is string => typeof line === "string") : [value];
  doc.text(lines, x, y);
  return y + lines.length * size * 0.42;
}

function box(doc: jsPDF, theme: PdfTheme, x: number, y: number, width: number, height: number, style: "F" | "FD") {
  if (theme.radius > 0) doc.roundedRect(x, y, width, height, theme.radius, theme.radius, style);
  else doc.rect(x, y, width, height, style);
}

function setupPage(doc: jsPDF, theme: PdfTheme) {
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  doc.setFillColor(...theme.paper);
  doc.rect(0, 0, width, height, "F");
  const transform = proposalPdfTransform(width, height);
  const matrix = doc.unitMatrix.clone();
  matrix.sx = transform.scale;
  matrix.sy = transform.scale;
  matrix.tx = transform.offsetX * doc.internal.scaleFactor;
  matrix.ty = transform.translateY * doc.internal.scaleFactor;
  doc.setCurrentTransformationMatrix(matrix);
}

function pageHeading(doc: jsPDF, theme: PdfTheme, number: number, section: string, title: string) {
  doc.setFillColor(...theme.primary);
  doc.rect(0, 0, 210, 5, "F");
  write(doc, theme, `PÁGINA ${number}  /  ${section}`, 18, 21, 174, 8, theme.primary, "bold");
  write(doc, theme, valueOr(title, "[TÍTULO]"), 18, 34, 174, 22, theme.secondary, "bold");
  doc.setDrawColor(...theme.primary);
  doc.setLineWidth(0.8);
  doc.line(18, 42, 52, 42);
}

function footer(doc: jsPDF, theme: PdfTheme, page: number) {
  doc.setDrawColor(...theme.line);
  doc.line(18, 281, 192, 281);
  write(doc, theme, "PROPOSTA", 18, 288, 80, 7, theme.muted, "bold");
  write(doc, theme, `${String(page).padStart(2, "0")} / 08`, 164, 288, 28, 7, theme.muted, "bold");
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

async function imageBox(doc: jsPDF, theme: PdfTheme, source: string, x: number, y: number, width: number, height: number, label: string) {
  if (source) {
    const data = await imageForPdf(source, Math.round(width * 10), Math.round(height * 10));
    if (data) { doc.addImage(data, "JPEG", x, y, width, height); return; }
  }
  doc.setFillColor(...theme.soft);
  doc.setDrawColor(...theme.line);
  doc.rect(x, y, width, height, "FD");
  write(doc, theme, label, x + 3, y + height / 2, width - 6, 7, theme.muted, "bold");
}

function cards(doc: jsPDF, theme: PdfTheme, items: ProposalCard[], y: number, columns: number, height = 28) {
  const gap = 4;
  const width = (174 - gap * (columns - 1)) / columns;
  items.forEach((card, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = 18 + column * (width + gap);
    const top = y + row * (height + gap);
    doc.setFillColor(...theme.soft);
    doc.setDrawColor(...theme.line);
    box(doc, theme, x, top, width, height, "FD");
    write(doc, theme, valueOr(card.label, "[NOME DO CARD]"), x + 4, top + 8, width - 8, 7, theme.muted, "bold");
    write(doc, theme, valueOr(card.value, "[VALOR]"), x + 4, top + 19, width - 8, 13, theme.primary, "bold");
  });
  return y + Math.ceil(items.length / columns) * (height + gap);
}

function monthlyChart(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument, x: number, y: number, width: number, height: number) {
  const values = proposal.performance.months.flatMap((month) => [proposalChartNumber(month.generation), proposalChartNumber(month.consumption)]);
  const maximum = Math.max(1, ...values);
  doc.setFillColor(...theme.soft);
  doc.rect(x, y, width, height, "F");
  const slot = width / 12;
  proposal.performance.months.forEach((month, index) => {
    const generation = Math.max(0, proposalChartNumber(month.generation)) / maximum * (height - 18);
    const consumption = Math.max(0, proposalChartNumber(month.consumption)) / maximum * (height - 18);
    doc.setFillColor(...theme.primary);
    doc.rect(x + index * slot + 2, y + height - 10 - generation, 2.8, generation, "F");
    doc.setFillColor(...theme.secondary);
    doc.rect(x + index * slot + 5.3, y + height - 10 - consumption, 2.8, consumption, "F");
    write(doc, theme, month.month || "—", x + index * slot, y + height - 3, slot, 6, theme.muted);
  });
}

function yearlyChart(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument, x: number, y: number, width: number, height: number) {
  const years = proposal.investment.years;
  const maximum = Math.max(1, ...years.map((year) => Math.abs(proposalChartNumber(year.flow))));
  const slot = width / Math.max(1, years.length);
  doc.setDrawColor(...theme.line);
  doc.line(x, y + height - 10, x + width, y + height - 10);
  years.forEach((year, index) => {
    const bar = Math.abs(proposalChartNumber(year.flow)) / maximum * (height - 20);
    doc.setFillColor(...theme.primary);
    doc.rect(x + index * slot + slot * 0.25, y + height - 10 - bar, slot * 0.5, bar, "F");
    write(doc, theme, year.period || "—", x + index * slot, y + height - 3, slot, 6, theme.muted);
  });
}

async function coverPage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  await imageBox(doc, theme, proposal.cover.coverImage, 0, 0, 210, 104, "[FOTO DE CAPA]");
  doc.setFillColor(...theme.secondary);
  doc.rect(0, 104, 210, 5, "F");
  await imageBox(doc, theme, proposal.cover.logo, 18, 119, 45, 22, "[LOGO]");
  doc.setFillColor(...theme.primary);
  box(doc, theme, 130, 118, 62, 10, "F");
  write(doc, theme, valueOr(proposal.cover.badge, "[TEXTO DO BADGE]"), 133, 124.5, 56, 7, theme.onPrimary, "bold");
  write(doc, theme, valueOr(proposal.cover.preparedFor, "[PREPARADA PARA]"), 18, 159, 160, 8, theme.primary, "bold");
  write(doc, theme, valueOr(proposal.cover.clientName, "[NOME DO CLIENTE]"), 18, 176, 174, 26, theme.secondary, "bold");
  write(doc, theme, valueOr(proposal.cover.projectName, "[NOME DO PROJETO / EMPRESA DO CLIENTE]"), 18, 195, 174, 11, theme.muted);
  doc.setFillColor(...theme.soft);
  box(doc, theme, 18, 209, 62, 22, "F");
  write(doc, theme, `${valueOr(proposal.cover.power, "[POTÊNCIA]")} kWp`, 23, 223, 52, 16, theme.primary, "bold");
  write(doc, theme, valueOr(proposal.cover.senderCompany, "[NOME DA EMPRESA QUE ENVIA]"), 18, 247, 174, 11, theme.secondary, "bold");
  doc.setFillColor(...theme.secondary);
  doc.rect(0, 266, 210, 31, "F");
  write(doc, theme, `${valueOr(proposal.cover.proposalNumber, "[Nº DA PROPOSTA]")}  |  ${valueOr(proposal.cover.validUntil, "[VÁLIDA ATÉ]")}`, 18, 283, 174, 8, theme.onSecondary);
}

async function aboutPage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  pageHeading(doc, theme, 2, "SOBRE NÓS", proposal.about.title);
  write(doc, theme, valueOr(proposal.about.description, "[TEXTO SOBRE A EMPRESA]"), 18, 55, 174, 10, theme.muted);
  cards(doc, theme, proposal.about.stats, 76, 2, 25);
  write(doc, theme, "NOSSOS DIFERENCIAIS", 18, 115, 174, 8, theme.primary, "bold");
  proposal.about.differentials.slice(0, 5).forEach((item, index) => {
    doc.setFillColor(...theme.primary);
    doc.circle(20, 126 + index * 7, 1.3, "F");
    write(doc, theme, valueOr(item.text, `[DIFERENCIAL ${index + 1}]`), 25, 128 + index * 7, 160, 9, theme.secondary);
  });
  for (let index = 0; index < 6; index++) {
    const column = index % 3;
    const row = Math.floor(index / 3);
    await imageBox(doc, theme, proposal.about.photos[index] ?? "", 18 + column * 59, 169 + row * 45, 55, 41, `[FOTO ${index + 1}]`);
  }
  footer(doc, theme, 2);
}

async function engineeringPage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  pageHeading(doc, theme, 3, "ENGENHARIA", proposal.engineering.title);
  const hasLayout = Boolean(proposal.engineering.layoutImage2d || proposal.engineering.layoutImage3d);
  proposal.engineering.rows.slice(0, 12).forEach((row, index) => {
    const y = 54 + index * (hasLayout ? 6 : 10);
    doc.setFillColor(...(index % 2 === 0 ? theme.soft : theme.paper));
    doc.rect(18, y - (hasLayout ? 4 : 6), 174, hasLayout ? 6 : 10, "F");
    write(doc, theme, valueOr(row.label, "[LABEL]"), 22, y, 70, 8, theme.muted, "bold");
    write(doc, theme, valueOr(row.value, "[VALOR]"), 96, y, 91, 9, theme.secondary);
  });
  if (hasLayout) {
    await imageBox(doc, theme, proposal.engineering.layoutImage2d, 18, 132, 85, 51, "LAYOUT 2D");
    await imageBox(doc, theme, proposal.engineering.layoutImage3d, 107, 132, 85, 51, "LAYOUT 3D");
    write(doc, theme, "LAYOUT 2D", 18, 188, 85, 7, theme.muted);
    write(doc, theme, "LAYOUT 3D • MODELO ESQUEMÁTICO", 107, 188, 85, 7, theme.muted);
  }
  write(doc, theme, "GARANTIAS", 18, hasLayout ? 203 : 187, 174, 9, theme.primary, "bold");
  proposal.engineering.warranties.forEach((warranty, index) => {
    const x = 18 + (index % 2) * 89;
    const y = (hasLayout ? 211 : 197) + Math.floor(index / 2) * 31;
    doc.setFillColor(...theme.soft);
    box(doc, theme, x, y, 85, 26, "F");
    write(doc, theme, valueOr(warranty.title, "[TÍTULO GARANTIA]"), x + 4, y + 9, 77, 8, theme.secondary, "bold");
    write(doc, theme, valueOr(warranty.time, "[TEMPO]"), x + 4, y + 20, 77, 11, theme.primary, "bold");
  });
  footer(doc, theme, 3);
}

function performancePage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  pageHeading(doc, theme, 4, "PERFORMANCE ANUAL", proposal.performance.title);
  write(doc, theme, valueOr(proposal.performance.intro, "[TEXTO DE APOIO]"), 18, 53, 174, 9, theme.muted);
  monthlyChart(doc, theme, proposal, 18, 67, 174, 66);
  const y = 139;
  ["MÊS", "GERAÇÃO", "CONSUMO"].forEach((label, index) => write(doc, theme, label, 20 + index * 57, y, 52, 7, theme.primary, "bold"));
  proposal.performance.months.forEach((month, index) => {
    const rowY = y + 7 + index * 6.2;
    doc.setDrawColor(...theme.line);
    doc.line(18, rowY + 2, 192, rowY + 2);
    write(doc, theme, month.month || "—", 20, rowY, 50, 7, theme.secondary);
    write(doc, theme, month.generation || "0", 77, rowY, 50, 7, theme.secondary);
    write(doc, theme, month.consumption || "0", 134, rowY, 50, 7, theme.secondary);
  });
  cards(doc, theme, proposal.performance.cards, 222, 4, 38);
  footer(doc, theme, 4);
}

function financialPage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  pageHeading(doc, theme, 5, "RESULTADO FINANCEIRO", proposal.financial.title);
  write(doc, theme, valueOr(proposal.financial.intro, "[TEXTO DE APOIO]"), 18, 57, 174, 11, theme.muted);
  cards(doc, theme, proposal.financial.cards, 80, 2, 36);
  doc.setFillColor(...theme.secondary);
  box(doc, theme, 18, 210, 174, 42, "F");
  write(doc, theme, valueOr(proposal.financial.support, "[TEXTO DE APOIO]"), 25, 225, 160, 10, theme.onSecondary, "bold");
  write(doc, theme, valueOr(proposal.financial.footnote, "[TEXTO FINAL]"), 18, 266, 174, 8, theme.muted);
  footer(doc, theme, 5);
}

function investmentPage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  pageHeading(doc, theme, 6, "SEU DINHEIRO TRABALHANDO", proposal.investment.title);
  write(doc, theme, valueOr(proposal.investment.intro, "[TEXTO DE APOIO]"), 18, 53, 174, 9, theme.muted);
  cards(doc, theme, proposal.investment.cards, 68, 3, 28);
  yearlyChart(doc, theme, proposal, 18, 107, 174, 55);
  const labels = ["PERÍODO", "CONTA", "FLUXO", "SALDO"];
  labels.forEach((label, index) => write(doc, theme, label, 20 + index * 43, 174, 40, 7, theme.primary, "bold"));
  proposal.investment.years.slice(0, 10).forEach((year, index) => {
    const y = 184 + index * 7;
    [year.period, year.bill, year.flow, year.balance].forEach((value, column) => write(doc, theme, value || "—", 20 + column * 43, y, 39, 8, theme.secondary));
    doc.setDrawColor(...theme.line);
    doc.line(18, y + 2, 192, y + 2);
  });
  write(doc, theme, valueOr(proposal.investment.footnote, "[TEXTO FINAL]"), 18, 265, 174, 8, theme.muted);
  footer(doc, theme, 6);
}

function commercialPage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  pageHeading(doc, theme, 7, "CONDIÇÕES COMERCIAIS", proposal.commercial.title);
  proposal.commercial.blocks.forEach((block, index) => {
    const y = 60 + index * 57;
    doc.setFillColor(...theme.soft);
    box(doc, theme, 18, y, 174, 48, "F");
    write(doc, theme, `0${index + 1}`, 24, y + 15, 18, 17, theme.primary, "bold");
    write(doc, theme, valueOr(block.title, "[TÍTULO]"), 48, y + 13, 136, 11, theme.secondary, "bold");
    write(doc, theme, valueOr(block.text, "[TEXTO]"), 48, y + 25, 136, 9, theme.muted);
  });
  write(doc, theme, valueOr(proposal.commercial.finalText, "[TEXTO FINAL]"), 18, 245, 174, 10, theme.secondary, "bold");
  footer(doc, theme, 7);
}

function contractPage(doc: jsPDF, theme: PdfTheme, proposal: ProposalDocument) {
  pageHeading(doc, theme, 8, "CONTRATAÇÃO", proposal.contract.title);
  write(doc, theme, valueOr(proposal.contract.term, "[TEXTO DO TERMO]"), 18, 58, 174, 10, theme.secondary);
  const signatures = [proposal.contract.clientSignature, proposal.contract.companySignature];
  signatures.forEach((signature, index) => {
    const x = 18 + index * 91;
    doc.setDrawColor(...theme.secondary);
    doc.line(x, 220, x + 81, 220);
    write(doc, theme, valueOr(signature, index === 0 ? "[NOME DO CLIENTE]" : "[NOME DA EMPRESA + CNPJ]"), x, 230, 81, 9, theme.secondary, "bold");
    write(doc, theme, index === 0 ? "Assinatura do cliente" : "Assinatura da empresa", x, 238, 81, 8, theme.muted);
  });
  footer(doc, theme, 8);
}

export async function downloadProposalDocument(proposal: ProposalDocument) {
  const { appearance } = proposal;
  const doc = new jsPDF({ unit: "mm", format: appearance.pageSize, orientation: appearance.orientation });
  const theme = createPdfTheme(appearance);
  const nextPage = () => {
    doc.addPage(appearance.pageSize, appearance.orientation);
    setupPage(doc, theme);
  };

  setupPage(doc, theme);
  await coverPage(doc, theme, proposal);
  nextPage(); await aboutPage(doc, theme, proposal);
  nextPage(); await engineeringPage(doc, theme, proposal);
  nextPage(); performancePage(doc, theme, proposal);
  nextPage(); financialPage(doc, theme, proposal);
  nextPage(); investmentPage(doc, theme, proposal);
  nextPage(); commercialPage(doc, theme, proposal);
  nextPage(); contractPage(doc, theme, proposal);
  const name = (proposal.cover.clientName.trim() || "editavel").replaceAll(/[^a-zA-Z0-9À-ÿ]+/g, "-");
  doc.save(`Proposta-${name}.pdf`);
}
