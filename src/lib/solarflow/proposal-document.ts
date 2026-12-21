import { z } from "zod";
import { createDefaultProposalAppearance, DEFAULT_PROPOSAL_APPEARANCE, proposalAppearanceSchema } from "./proposal-appearance";

const cardSchema = z.object({ id: z.string(), label: z.string(), value: z.string() });
const rowSchema = z.object({ id: z.string(), label: z.string(), value: z.string() });
const monthSchema = z.object({
  id: z.string(),
  month: z.string(),
  generation: z.string(),
  consumption: z.string(),
});
const yearSchema = z.object({
  id: z.string(),
  period: z.string(),
  bill: z.string(),
  flow: z.string(),
  balance: z.string(),
});

export const proposalDocumentSchema = z.object({
  id: z.string(),
  kind: z.enum(["template", "proposal"]),
  templateName: z.string(),
  updatedAt: z.string(),
  appearance: proposalAppearanceSchema.default(DEFAULT_PROPOSAL_APPEARANCE),
  cover: z.object({
    coverImage: z.string(),
    logo: z.string(),
    badge: z.string(),
    preparedFor: z.string(),
    clientName: z.string(),
    projectName: z.string(),
    power: z.string(),
    proposalNumber: z.string(),
    validUntil: z.string(),
    senderCompany: z.string(),
  }),
  about: z.object({
    title: z.string(),
    description: z.string(),
    stats: z.array(cardSchema),
    differentials: z.array(z.object({ id: z.string(), text: z.string() })),
    photos: z.array(z.string()),
  }),
  engineering: z.object({
    layoutImage2d: z.string().default(""),
    layoutImage3d: z.string().default(""),
    title: z.string(),
    rows: z.array(rowSchema),
    warranties: z.array(z.object({ id: z.string(), title: z.string(), time: z.string() })),
  }),
  performance: z.object({
    title: z.string(),
    intro: z.string(),
    cards: z.array(cardSchema),
    months: z.array(monthSchema),
  }),
  financial: z.object({
    title: z.string(),
    intro: z.string(),
    cards: z.array(cardSchema),
    support: z.string(),
    footnote: z.string(),
  }),
  investment: z.object({
    title: z.string(),
    intro: z.string(),
    cards: z.array(cardSchema),
    years: z.array(yearSchema),
    footnote: z.string(),
  }),
  commercial: z.object({
    title: z.string(),
    blocks: z.array(z.object({ id: z.string(), title: z.string(), text: z.string() })),
    finalText: z.string(),
  }),
  contract: z.object({
    title: z.string(),
    term: z.string(),
    clientSignature: z.string(),
    companySignature: z.string(),
  }),
});

export type ProposalDocument = z.infer<typeof proposalDocumentSchema>;
export type ProposalCard = z.infer<typeof cardSchema>;
export type ProposalMonth = z.infer<typeof monthSchema>;
export type ProposalYear = z.infer<typeof yearSchema>;
export type ProposalDocumentUpdater = (current: ProposalDocument) => ProposalDocument;

export const PROPOSAL_GALLERY = [
  "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=82",
  "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?auto=format&fit=crop&w=1200&q=82",
  "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=1200&q=82",
  "https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1200&q=82",
  "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=82",
  "https://images.unsplash.com/photo-1545209463-e2825498edbf?auto=format&fit=crop&w=1200&q=82",
];

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const cards = (labels: string[]): ProposalCard[] =>
  labels.map((label, index) => ({ id: `card-${index}`, label, value: "" }));

export function createBlankDocument(kind: "template" | "proposal", clientName = ""): ProposalDocument {
  return {
    id: crypto.randomUUID(),
    kind,
    templateName: "",
    updatedAt: "",
    appearance: createDefaultProposalAppearance(),
    cover: {
      coverImage: "",
      logo: "",
      badge: "",
      preparedFor: "",
      clientName,
      projectName: "",
      power: "",
      proposalNumber: "",
      validUntil: "",
      senderCompany: "",
    },
    about: {
      title: "",
      description: "",
      stats: cards(["", ""]).map((card) => ({ ...card, label: "" })),
      differentials: [
        { id: "differential-1", text: "" },
        { id: "differential-2", text: "" },
        { id: "differential-3", text: "" },
      ],
      photos: Array.from({ length: 6 }, () => ""),
    },
    engineering: {
      layoutImage2d: "",
      layoutImage3d: "",
      title: "",
      rows: ["Localização", "Tipo de telhado", "Painel solar", "Inversor", "Potência", "Geração", "Área"].map(
        (label, index) => ({ id: `engineering-${index}`, label, value: "" }),
      ),
      warranties: Array.from({ length: 4 }, (_, index) => ({
        id: `warranty-${index}`,
        title: "",
        time: "",
      })),
    },
    performance: {
      title: "",
      intro: "",
      cards: cards(["GERAÇÃO MENSAL", "CONSUMO", "ATENDIMENTO %", "PRODUÇÃO ANUAL"]),
      months: MONTHS.map((month, index) => ({
        id: `month-${index}`,
        month,
        generation: "",
        consumption: "",
      })),
    },
    financial: {
      title: "",
      intro: "",
      cards: cards(["CONTA SEM SOLAR", "CONTA COM SOLAR", "ECONOMIA MENSAL", "VALOR TOTAL", "PAYBACK"]),
      support: "",
      footnote: "",
    },
    investment: {
      title: "",
      intro: "",
      cards: cards(["RENDIMENTO AO ANO", "RETORNO 30 ANOS", "PAYBACK"]),
      years: Array.from({ length: 5 }, (_, index) => ({
        id: `year-${index}`,
        period: "",
        bill: "",
        flow: "",
        balance: "",
      })),
      footnote: "",
    },
    commercial: {
      title: "",
      blocks: Array.from({ length: 3 }, (_, index) => ({ id: `payment-${index}`, title: "", text: "" })),
      finalText: "",
    },
    contract: { title: "", term: "", clientSignature: clientName, companySignature: "" },
  };
}

export function createProposalFromTemplate(template: ProposalDocument, clientName = ""): ProposalDocument {
  const copy = proposalDocumentSchema.parse(JSON.parse(JSON.stringify(template)));
  return {
    ...copy,
    id: crypto.randomUUID(),
    kind: "proposal",
    updatedAt: "",
    cover: {
      ...copy.cover,
      clientName,
      projectName: "",
      power: "",
      proposalNumber: "",
      validUntil: "",
    },
    engineering: {
      ...copy.engineering,
      layoutImage2d: "",
      layoutImage3d: "",
      rows: copy.engineering.rows.map((row) => ({ ...row, value: "" })),
    },
    performance: {
      ...copy.performance,
      cards: copy.performance.cards.map((card) => ({ ...card, value: "" })),
      months: copy.performance.months.map((month) => ({ ...month, generation: "", consumption: "" })),
    },
    financial: {
      ...copy.financial,
      cards: copy.financial.cards.map((card) => ({ ...card, value: "" })),
    },
    investment: {
      ...copy.investment,
      cards: copy.investment.cards.map((card) => ({ ...card, value: "" })),
      years: copy.investment.years.map((year) => ({ ...year, bill: "", flow: "", balance: "" })),
    },
    contract: { ...copy.contract, clientSignature: clientName },
  };
}

export function parseStoredProposalDocuments(value: string | null): ProposalDocument[] {
  if (!value) return [];
  try {
    const parsed = z.array(proposalDocumentSchema).safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function proposalChartNumber(value: string) {
  const clean = value.trim().replaceAll(/\s/g, "");
  if (!clean) return 0;
  const normalized = clean.includes(",")
    ? clean.replaceAll(".", "").replace(",", ".")
    : clean;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : 0;
}
