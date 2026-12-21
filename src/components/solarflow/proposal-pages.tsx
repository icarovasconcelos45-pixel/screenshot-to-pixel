import { Check, PenLine } from "lucide-react";
import type { ProposalDocument, ProposalDocumentUpdater } from "@/lib/solarflow/proposal-document";
import { proposalChartNumber } from "@/lib/solarflow/proposal-document";
import { AddButton, EditableField, EditableImage, ProposalCardEditor, RemoveButton } from "./proposal-fields";

export const PROPOSAL_PAGES = [
  "Capa",
  "Sobre nós",
  "Engenharia",
  "Performance anual",
  "Resultado financeiro",
  "Seu dinheiro trabalhando",
  "Condições comerciais",
  "Contratação",
];

type PageProps = { proposal: ProposalDocument; update: (updater: ProposalDocumentUpdater) => void };

function PageTitle({ number, label, value, onChange }: { number: number; label: string; value: string; onChange: (value: string) => void }) {
  return <header className="proposal-page-heading"><span>PÁGINA {number} • {label}</span><EditableField label={`Título da página ${number}`} value={value} onChange={onChange} placeholder="[TÍTULO]" className="proposal-page-title" /><i /></header>;
}

function CoverPage({ proposal, update }: PageProps) {
  const field = (key: keyof ProposalDocument["cover"], value: string) => update((current) => ({ ...current, cover: { ...current.cover, [key]: value } }));
  return <div className="proposal-sheet proposal-cover-page">
    <EditableImage label="FOTO DE CAPA" value={proposal.cover.coverImage} onChange={(value) => field("coverImage", value)} className="proposal-cover-photo" />
    <div className="proposal-cover-content">
      <EditableImage label="LOGO DA EMPRESA" value={proposal.cover.logo} onChange={(value) => field("logo", value)} className="proposal-logo" gallery={false} />
      <EditableField label="Texto do badge" value={proposal.cover.badge} onChange={(value) => field("badge", value)} placeholder="[TEXTO DO BADGE - ex: PROPOSTA COMERCIAL]" className="proposal-badge" />
      <div className="proposal-cover-main">
        <EditableField label="Texto preparada para" value={proposal.cover.preparedFor} onChange={(value) => field("preparedFor", value)} placeholder="[PREPARADA PARA]" className="proposal-eyebrow" />
        <EditableField label="Nome do cliente" value={proposal.cover.clientName} onChange={(value) => field("clientName", value)} placeholder="[NOME DO CLIENTE]" className="proposal-client-name" />
        <EditableField label="Nome do projeto ou empresa do cliente" value={proposal.cover.projectName} onChange={(value) => field("projectName", value)} placeholder="[NOME DO PROJETO / EMPRESA DO CLIENTE]" className="proposal-project-name" />
        <div className="proposal-power"><EditableField label="Potência" value={proposal.cover.power} onChange={(value) => field("power", value)} placeholder="[POTÊNCIA]" /><span>kWp</span></div>
      </div>
      <EditableField label="Nome da empresa que envia" value={proposal.cover.senderCompany} onChange={(value) => field("senderCompany", value)} placeholder="[NOME DA EMPRESA QUE ENVIA]" className="proposal-sender" />
    </div>
    <footer className="proposal-cover-footer proposal-on-dark"><EditableField label="Número da proposta" value={proposal.cover.proposalNumber} onChange={(value) => field("proposalNumber", value)} placeholder="[Nº DA PROPOSTA]" /><span>|</span><EditableField label="Válida até" value={proposal.cover.validUntil} onChange={(value) => field("validUntil", value)} placeholder="[VÁLIDA ATÉ]" /></footer>
  </div>;
}

function AboutPage({ proposal, update }: PageProps) {
  const about = proposal.about;
  return <div className="proposal-sheet proposal-inner-page">
    <PageTitle number={2} label="SOBRE NÓS" value={about.title} onChange={(value) => update((current) => ({ ...current, about: { ...current.about, title: value } }))} />
    <EditableField label="Texto sobre a empresa" value={about.description} onChange={(value) => update((current) => ({ ...current, about: { ...current.about, description: value } }))} placeholder="[TEXTO SOBRE A EMPRESA]" multiline className="proposal-about-text" />
    <div className="proposal-stats-grid">{about.stats.map((stat, index) => <ProposalCardEditor key={stat.id}><EditableField label={`Número do destaque ${index + 1}`} value={stat.label} onChange={(value) => update((current) => ({ ...current, about: { ...current.about, stats: current.about.stats.map((item, itemIndex) => itemIndex === index ? { ...item, label: value } : item) } }))} placeholder="[NÚMERO]" className="proposal-stat-number" /><EditableField label={`Texto do destaque ${index + 1}`} value={stat.value} onChange={(value) => update((current) => ({ ...current, about: { ...current.about, stats: current.about.stats.map((item, itemIndex) => itemIndex === index ? { ...item, value } : item) } }))} placeholder="[TEXTO]" className="proposal-stat-label" /></ProposalCardEditor>)}</div>
    <h3 className="proposal-section-label">NOSSOS DIFERENCIAIS</h3>
    <div className="proposal-differentials">{about.differentials.map((item, index) => <div key={item.id}><Check /><EditableField label={`Diferencial ${index + 1}`} value={item.text} onChange={(value) => update((current) => ({ ...current, about: { ...current.about, differentials: current.about.differentials.map((entry) => entry.id === item.id ? { ...entry, text: value } : entry) } }))} placeholder={`[DIFERENCIAL ${index + 1}]`} /><RemoveButton label={`Remover diferencial ${index + 1}`} onClick={() => update((current) => ({ ...current, about: { ...current.about, differentials: current.about.differentials.filter((entry) => entry.id !== item.id) } }))} /></div>)}</div>
    <AddButton label="Adicionar diferencial" onClick={() => update((current) => ({ ...current, about: { ...current.about, differentials: [...current.about.differentials, { id: crypto.randomUUID(), text: "" }] } }))} />
    <div className="proposal-photo-grid">{about.photos.map((photo, index) => <EditableImage key={index} label={`FOTO ${index + 1}`} value={photo} onChange={(value) => update((current) => ({ ...current, about: { ...current.about, photos: current.about.photos.map((item, itemIndex) => itemIndex === index ? value : item) } }))} />)}</div>
  </div>;
}

function EngineeringPage({ proposal, update }: PageProps) {
  const engineering = proposal.engineering;
  return <div className="proposal-sheet proposal-inner-page">
    <PageTitle number={3} label="ENGENHARIA" value={engineering.title} onChange={(value) => update((current) => ({ ...current, engineering: { ...current.engineering, title: value } }))} />
    <div className="proposal-engineering-table">{engineering.rows.map((row, index) => <div className="proposal-engineering-row" key={row.id}><EditableField label={`Nome da linha ${index + 1}`} value={row.label} onChange={(value) => update((current) => ({ ...current, engineering: { ...current.engineering, rows: current.engineering.rows.map((item) => item.id === row.id ? { ...item, label: value } : item) } }))} placeholder="[LABEL]" /><EditableField label={`Valor da linha ${index + 1}`} value={row.value} onChange={(value) => update((current) => ({ ...current, engineering: { ...current.engineering, rows: current.engineering.rows.map((item) => item.id === row.id ? { ...item, value } : item) } }))} placeholder="[VALOR]" /><RemoveButton label={`Remover linha ${index + 1}`} onClick={() => update((current) => ({ ...current, engineering: { ...current.engineering, rows: current.engineering.rows.filter((item) => item.id !== row.id) } }))} /></div>)}</div>
    <AddButton label="Adicionar linha na tabela" onClick={() => update((current) => ({ ...current, engineering: { ...current.engineering, rows: [...current.engineering.rows, { id: crypto.randomUUID(), label: "", value: "" }] } }))} />
    {(engineering.layoutImage2d || engineering.layoutImage3d) && <div className="proposal-layout-images"><EditableImage label="LAYOUT 2D" value={engineering.layoutImage2d} onChange={(value) => update((current) => ({ ...current, engineering: { ...current.engineering, layoutImage2d: value } }))} gallery={false} /><EditableImage label="LAYOUT 3D" value={engineering.layoutImage3d} onChange={(value) => update((current) => ({ ...current, engineering: { ...current.engineering, layoutImage3d: value } }))} gallery={false} /></div>}
    <h3 className="proposal-section-label proposal-warranty-title">GARANTIAS</h3>
    <div className="proposal-warranty-grid">{engineering.warranties.map((warranty, index) => <ProposalCardEditor key={warranty.id}><EditableField label={`Título da garantia ${index + 1}`} value={warranty.title} onChange={(value) => update((current) => ({ ...current, engineering: { ...current.engineering, warranties: current.engineering.warranties.map((item) => item.id === warranty.id ? { ...item, title: value } : item) } }))} placeholder="[TÍTULO GARANTIA]" /><EditableField label={`Tempo da garantia ${index + 1}`} value={warranty.time} onChange={(value) => update((current) => ({ ...current, engineering: { ...current.engineering, warranties: current.engineering.warranties.map((item) => item.id === warranty.id ? { ...item, time: value } : item) } }))} placeholder="[TEMPO]" className="proposal-warranty-time" /></ProposalCardEditor>)}</div>
  </div>;
}

function PerformancePage({ proposal, update }: PageProps) {
  const performance = proposal.performance;
  const maximum = Math.max(1, ...performance.months.flatMap((month) => [proposalChartNumber(month.generation), proposalChartNumber(month.consumption)]));
  return <div className="proposal-sheet proposal-inner-page">
    <PageTitle number={4} label="PERFORMANCE ANUAL" value={performance.title} onChange={(value) => update((current) => ({ ...current, performance: { ...current.performance, title: value } }))} />
    <EditableField label="Texto de introdução da performance" value={performance.intro} onChange={(value) => update((current) => ({ ...current, performance: { ...current.performance, intro: value } }))} placeholder="[TEXTO DE APOIO]" multiline />
    <div className="proposal-chart" aria-label="Gráfico de geração e consumo mensal"><div className="proposal-chart-legend"><span><i className="generation" />Geração</span><span><i className="consumption" />Consumo</span></div><div className="proposal-chart-bars">{performance.months.map((month) => <div className="proposal-chart-group" key={month.id}><div><i className="generation" style={{ height: `${Math.max(2, proposalChartNumber(month.generation) / maximum * 100)}%` }} /><i className="consumption" style={{ height: `${Math.max(2, proposalChartNumber(month.consumption) / maximum * 100)}%` }} /></div><small>{month.month || "—"}</small></div>)}</div></div>
    <div className="proposal-month-table"><div className="proposal-month-header"><span>MÊS</span><span>GERAÇÃO</span><span>CONSUMO</span></div>{performance.months.map((month, index) => <div className="proposal-month-row" key={month.id}><EditableField label={`Mês ${index + 1}`} value={month.month} onChange={(value) => update((current) => ({ ...current, performance: { ...current.performance, months: current.performance.months.map((item) => item.id === month.id ? { ...item, month: value } : item) } }))} placeholder="Mês" /><EditableField label={`Geração de ${month.month}`} value={month.generation} onChange={(value) => update((current) => ({ ...current, performance: { ...current.performance, months: current.performance.months.map((item) => item.id === month.id ? { ...item, generation: value } : item) } }))} placeholder="0" /><EditableField label={`Consumo de ${month.month}`} value={month.consumption} onChange={(value) => update((current) => ({ ...current, performance: { ...current.performance, months: current.performance.months.map((item) => item.id === month.id ? { ...item, consumption: value } : item) } }))} placeholder="0" /></div>)}</div>
    <EditableCards cards={performance.cards} section="performance" update={update} />
  </div>;
}

type CardSection = "performance" | "financial" | "investment";
function EditableCards({ cards, section, update }: { cards: ProposalDocument["financial"]["cards"]; section: CardSection; update: PageProps["update"] }) {
  return <div className={`proposal-metric-grid proposal-metric-${section}`}>{cards.map((card, index) => <ProposalCardEditor key={card.id}><EditableField label={`Nome do card ${index + 1} de ${section}`} value={card.label} onChange={(value) => update((current) => ({ ...current, [section]: { ...current[section], cards: current[section].cards.map((item) => item.id === card.id ? { ...item, label: value } : item) } }))} placeholder="[NOME DO CARD]" className="proposal-card-label" /><EditableField label={`Valor do card ${index + 1} de ${section}`} value={card.value} onChange={(value) => update((current) => ({ ...current, [section]: { ...current[section], cards: current[section].cards.map((item) => item.id === card.id ? { ...item, value } : item) } }))} placeholder="[VALOR]" className="proposal-card-value" /></ProposalCardEditor>)}</div>;
}

function FinancialPage({ proposal, update }: PageProps) {
  const financial = proposal.financial;
  return <div className="proposal-sheet proposal-inner-page"><PageTitle number={5} label="RESULTADO FINANCEIRO" value={financial.title} onChange={(value) => update((current) => ({ ...current, financial: { ...current.financial, title: value } }))} /><EditableField label="Introdução financeira" value={financial.intro} onChange={(value) => update((current) => ({ ...current, financial: { ...current.financial, intro: value } }))} placeholder="[TEXTO DE APOIO]" multiline className="proposal-large-intro" /><EditableCards cards={financial.cards} section="financial" update={update} /><div className="proposal-highlight"><PenLine /><EditableField label="Texto de apoio financeiro" value={financial.support} onChange={(value) => update((current) => ({ ...current, financial: { ...current.financial, support: value } }))} placeholder="[TEXTO DE APOIO]" multiline /></div><EditableField label="Texto final financeiro" value={financial.footnote} onChange={(value) => update((current) => ({ ...current, financial: { ...current.financial, footnote: value } }))} placeholder="[TEXTO FINAL]" multiline /></div>;
}

function InvestmentPage({ proposal, update }: PageProps) {
  const investment = proposal.investment;
  const maximum = Math.max(1, ...investment.years.map((year) => Math.abs(proposalChartNumber(year.flow))));
  return <div className="proposal-sheet proposal-inner-page"><PageTitle number={6} label="SEU DINHEIRO TRABALHANDO" value={investment.title} onChange={(value) => update((current) => ({ ...current, investment: { ...current.investment, title: value } }))} /><EditableField label="Introdução do investimento" value={investment.intro} onChange={(value) => update((current) => ({ ...current, investment: { ...current.investment, intro: value } }))} placeholder="[TEXTO DE APOIO]" multiline /><EditableCards cards={investment.cards} section="investment" update={update} /><div className="proposal-chart proposal-investment-chart" aria-label="Gráfico de fluxo por período"><div className="proposal-chart-bars">{investment.years.map((year) => <div className="proposal-chart-group" key={year.id}><div><i className="generation" style={{ height: `${Math.max(2, Math.abs(proposalChartNumber(year.flow)) / maximum * 100)}%` }} /></div><small>{year.period || "—"}</small></div>)}</div></div><div className="proposal-year-table"><div className="proposal-year-header"><span>PERÍODO</span><span>CONTA</span><span>FLUXO</span><span>SALDO</span><span /></div>{investment.years.map((year, index) => <div className="proposal-year-row" key={year.id}>{(["period", "bill", "flow", "balance"] as const).map((key) => <EditableField key={key} label={`${key} do período ${index + 1}`} value={year[key]} onChange={(value) => update((current) => ({ ...current, investment: { ...current.investment, years: current.investment.years.map((item) => item.id === year.id ? { ...item, [key]: value } : item) } }))} placeholder={`[${key.toUpperCase()}]`} />)}<RemoveButton label={`Remover período ${index + 1}`} onClick={() => update((current) => ({ ...current, investment: { ...current.investment, years: current.investment.years.filter((item) => item.id !== year.id) } }))} /></div>)}</div><AddButton label="Adicionar ano" onClick={() => update((current) => ({ ...current, investment: { ...current.investment, years: [...current.investment.years, { id: crypto.randomUUID(), period: "", bill: "", flow: "", balance: "" }] } }))} /><EditableField label="Texto final do investimento" value={investment.footnote} onChange={(value) => update((current) => ({ ...current, investment: { ...current.investment, footnote: value } }))} placeholder="[TEXTO FINAL]" multiline /></div>;
}

function CommercialPage({ proposal, update }: PageProps) {
  const commercial = proposal.commercial;
  return <div className="proposal-sheet proposal-inner-page"><PageTitle number={7} label="CONDIÇÕES COMERCIAIS" value={commercial.title} onChange={(value) => update((current) => ({ ...current, commercial: { ...current.commercial, title: value } }))} /><div className="proposal-payment-grid">{commercial.blocks.map((block, index) => <ProposalCardEditor key={block.id}><span className="proposal-payment-number">0{index + 1}</span><EditableField label={`Título do pagamento ${index + 1}`} value={block.title} onChange={(value) => update((current) => ({ ...current, commercial: { ...current.commercial, blocks: current.commercial.blocks.map((item) => item.id === block.id ? { ...item, title: value } : item) } }))} placeholder="[TÍTULO]" className="proposal-payment-title" /><EditableField label={`Texto do pagamento ${index + 1}`} value={block.text} onChange={(value) => update((current) => ({ ...current, commercial: { ...current.commercial, blocks: current.commercial.blocks.map((item) => item.id === block.id ? { ...item, text: value } : item) } }))} placeholder="[TEXTO]" multiline /></ProposalCardEditor>)}</div><div className="proposal-commercial-final"><EditableField label="Texto final das condições comerciais" value={commercial.finalText} onChange={(value) => update((current) => ({ ...current, commercial: { ...current.commercial, finalText: value } }))} placeholder="[TEXTO FINAL]" multiline /></div></div>;
}

function ContractPage({ proposal, update }: PageProps) {
  const contract = proposal.contract;
  return <div className="proposal-sheet proposal-inner-page"><PageTitle number={8} label="CONTRATAÇÃO" value={contract.title} onChange={(value) => update((current) => ({ ...current, contract: { ...current.contract, title: value } }))} /><EditableField label="Texto do termo" value={contract.term} onChange={(value) => update((current) => ({ ...current, contract: { ...current.contract, term: value } }))} placeholder="[TEXTO DO TERMO]" multiline className="proposal-contract-term" /><div className="proposal-signatures"><div><i /><EditableField label="Nome do cliente para assinatura" value={contract.clientSignature} onChange={(value) => update((current) => ({ ...current, contract: { ...current.contract, clientSignature: value } }))} placeholder="[NOME DO CLIENTE]" /><span>Assinatura do cliente</span></div><div><i /><EditableField label="Nome da empresa e CNPJ para assinatura" value={contract.companySignature} onChange={(value) => update((current) => ({ ...current, contract: { ...current.contract, companySignature: value } }))} placeholder="[NOME DA EMPRESA + CNPJ]" /><span>Assinatura da empresa</span></div></div></div>;
}

export function ProposalPage({ page, proposal, update }: PageProps & { page: number }) {
  if (page === 0) return <CoverPage proposal={proposal} update={update} />;
  if (page === 1) return <AboutPage proposal={proposal} update={update} />;
  if (page === 2) return <EngineeringPage proposal={proposal} update={update} />;
  if (page === 3) return <PerformancePage proposal={proposal} update={update} />;
  if (page === 4) return <FinancialPage proposal={proposal} update={update} />;
  if (page === 5) return <InvestmentPage proposal={proposal} update={update} />;
  if (page === 6) return <CommercialPage proposal={proposal} update={update} />;
  return <ContractPage proposal={proposal} update={update} />;
}
