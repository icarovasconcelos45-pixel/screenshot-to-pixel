export type Lead = {
  id: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  kwh: number;
  bill: number;
  status: string;
  seller: string;
  value: number;
  score: number;
  note: string;
  date: string;
};
export const stages = [
  "Novo Lead",
  "Conversando",
  "Proposta Enviada",
  "Negociação",
  "Agendado",
  "Fechado",
  "Perdido",
];
export const sellers = ["Lucas Almeida", "Mariana Costa", "Pedro Santos"];
export const initialLeads: Lead[] = [
  {
    id: "1",
    name: "João da Silva",
    phone: "5547999123456",
    city: "Garuva",
    address: "Rua São João, 120",
    kwh: 550,
    bill: 620,
    status: "Negociação",
    seller: "Lucas Almeida",
    value: 28500,
    score: 92,
    note: "Gostou da economia. Quer conversar sobre financiamento.",
    date: "2026-12-09",
  },
  {
    id: "2",
    name: "Ana Paula Ribeiro",
    phone: "5547999234567",
    city: "Joinville",
    address: "Rua Blumenau, 340",
    kwh: 420,
    bill: 470,
    status: "Proposta Enviada",
    seller: "Mariana Costa",
    value: 24900,
    score: 86,
    note: "Vai conversar com o marido antes de decidir.",
    date: "2026-12-09",
  },
  {
    id: "3",
    name: "Carlos Eduardo",
    phone: "5547999345678",
    city: "Araquari",
    address: "Rua das Palmeiras, 75",
    kwh: 800,
    bill: 890,
    status: "Conversando",
    seller: "Pedro Santos",
    value: 35900,
    score: 74,
    note: "Conta de luz está muito alta.",
    date: "2026-12-09",
  },
  {
    id: "4",
    name: "Fernanda Oliveira",
    phone: "5547999456789",
    city: "Jaraguá do Sul",
    address: "Rua João Pessoa, 98",
    kwh: 380,
    bill: 430,
    status: "Novo Lead",
    seller: "Lucas Almeida",
    value: 19900,
    score: 48,
    note: "Solicitou contato pelo site.",
    date: "2026-12-09",
  },
  {
    id: "5",
    name: "Roberto Martins",
    phone: "5547999567890",
    city: "São Francisco do Sul",
    address: "Rua Nereu Ramos, 220",
    kwh: 610,
    bill: 680,
    status: "Agendado",
    seller: "Mariana Costa",
    value: 29900,
    score: 89,
    note: "Visita técnica agendada.",
    date: "2026-12-08",
  },
  {
    id: "6",
    name: "Juliana Souza",
    phone: "5547999678901",
    city: "Balneário Barra do Sul",
    address: "Rua do Sol, 42",
    kwh: 490,
    bill: 550,
    status: "Novo Lead",
    seller: "Pedro Santos",
    value: 24900,
    score: 61,
    note: "Quer reduzir custos na casa de praia.",
    date: "2026-12-08",
  },
  {
    id: "7",
    name: "Marcos Antônio",
    phone: "5547999789012",
    city: "Joinville",
    address: "Rua Tuiuti, 800",
    kwh: 1200,
    bill: 1350,
    status: "Fechado",
    seller: "Lucas Almeida",
    value: 48900,
    score: 100,
    note: "Contrato assinado. Instalação em planejamento.",
    date: "2026-12-05",
  },
  {
    id: "8",
    name: "Patrícia Mendes",
    phone: "5547999890123",
    city: "Garuva",
    address: "Rua Paraná, 56",
    kwh: 460,
    bill: 520,
    status: "Perdido",
    seller: "Mariana Costa",
    value: 23900,
    score: 25,
    note: "Vai se mudar no próximo ano.",
    date: "2026-12-02",
  },
];
export const initialKits = [
  {
    id: "4",
    name: "Kit 4kWp Residencial",
    power: 4,
    panels: 7,
    cost: 12500,
    labor: 2200,
    margin: 25,
    commission: 5,
    price: 19900,
  },
  {
    id: "6",
    name: "Kit 6kWp Residencial",
    power: 6,
    panels: 11,
    cost: 17800,
    labor: 3000,
    margin: 25,
    commission: 5,
    price: 28500,
  },
  {
    id: "10",
    name: "Kit 10kWp Comercial",
    power: 10,
    panels: 18,
    cost: 29000,
    labor: 4800,
    margin: 25,
    commission: 5,
    price: 43900,
  },
];
export const cities = [
  {
    name: "Garuva",
    growth: 180,
    lat: -26.027,
    lon: -48.853,
    reason: "Alta nas contas de luz e expansão residencial.",
  },
  {
    name: "Araquari",
    growth: 142,
    lat: -26.37,
    lon: -48.72,
    reason: "Novos empreendimentos e demanda industrial.",
  },
  {
    name: "Joinville",
    growth: 128,
    lat: -26.304,
    lon: -48.848,
    reason: "Maior procura por economia em residências.",
  },
  {
    name: "Jaraguá do Sul",
    growth: 96,
    lat: -26.485,
    lon: -49.066,
    reason: "Comércios buscando reduzir custos fixos.",
  },
  {
    name: "São Francisco do Sul",
    growth: 84,
    lat: -26.244,
    lon: -48.638,
    reason: "Preparação das casas para a temporada de verão.",
  },
  {
    name: "Balneário Barra do Sul",
    growth: 67,
    lat: -26.455,
    lon: -48.612,
    reason: "Aumento sazonal no consumo de energia.",
  },
];
export const money = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(v);
export function calculateSolar(kwh: number, bill: number) {
  const panels = Math.ceil(kwh / (0.58 * 4.5 * 30 * 0.8));
  return {
    panels,
    power: Number((panels * 0.58).toFixed(2)),
    savings: Math.round(bill * 0.9),
    investment: panels * 1700 + 3500,
  };
}
export function finalPrice(cost: number, labor: number, margin: number, commission: number) {
  return Math.round((cost + labor) * (1 + (margin + commission) / 100));
}
export function discountAllowed(discount: number, max: number) {
  return discount >= 0 && discount <= max;
}
export function objectionReplies(message: string, bill: number) {
  const text = message.toLowerCase();
  const kind =
    text.includes("caro") || text.includes("preço")
      ? "Preço"
      : text.includes("esposa") || text.includes("marido")
        ? "Decisão em família"
        : text.includes("alug")
          ? "Imóvel alugado"
          : text.includes("telhado")
            ? "Telhado"
            : text.includes("financ")
              ? "Financiamento"
              : text.includes("mudar")
                ? "Mudança"
                : text.includes("confio")
                  ? "Confiança"
                  : text.includes("barato") || text.includes("orçamento")
                    ? "Comparação de orçamento"
                    : "Vou pensar";
  return {
    kind,
    score: kind === "Preço" ? 82 : 65,
    replies: [
      `Entendo sua preocupação. Vamos avaliar juntos o que faz mais sentido para você, sem compromisso?`,
      `Com sua conta de ${money(bill)}, a economia estimada pode chegar a ${money(bill * 0.9)} por mês. Posso te mostrar o cálculo completo?`,
      `O que você precisaria esclarecer para se sentir seguro em dar o próximo passo?`,
    ],
  };
}
