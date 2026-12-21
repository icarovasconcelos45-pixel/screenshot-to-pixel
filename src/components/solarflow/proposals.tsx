import { useEffect, useRef, useState } from "react";
import { Download, FilePlus2, FileText, Pencil, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Shell, Heading } from "./shell";
import { useSolar } from "./store";
import { LayoutLauncher } from "./layout-builder";
import { ProposalEditor } from "./proposal-editor";
import { proposalAppearanceStyle } from "./proposal-appearance";
import {
  createBlankDocument,
  createProposalFromTemplate,
  type ProposalDocument,
  type ProposalDocumentUpdater,
} from "@/lib/solarflow/proposal-document";
import { downloadProposalDocument } from "@/lib/solarflow/proposal-document-pdf";

export function Proposals({ initialLeadId, initialDocumentId }: { initialLeadId?: string; initialDocumentId?: string }) {
  const { leads, proposalTemplates, proposalDocuments, saveProposalTemplate, saveProposalDocument } = useSolar();
  const [leadId, setLeadId] = useState(initialLeadId ?? "");
  const [draft, setDraft] = useState<ProposalDocument | null>(null);
  const [downloading, setDownloading] = useState(false);
  const openedLead = useRef(false);
  const openedDocument = useRef("");
  useEffect(() => {
    if (!initialDocumentId || openedDocument.current === initialDocumentId) return;
    const document = proposalDocuments.find((item) => item.id === initialDocumentId);
    if (document) { setDraft(document); openedDocument.current = initialDocumentId; }
  }, [initialDocumentId, proposalDocuments]);

  function selectedLeadName() {
    return leads.find((lead) => lead.id === leadId)?.name ?? "";
  }

  function newProposal(template?: ProposalDocument) {
    const proposal = template
      ? createProposalFromTemplate(template, selectedLeadName())
      : createBlankDocument("proposal", selectedLeadName());
    setDraft(proposal);
  }

  useEffect(() => {
    if (!initialLeadId || openedLead.current) return;
    openedLead.current = true;
    setLeadId(initialLeadId);
    if (initialDocumentId) return;
    setDraft(createBlankDocument("proposal", leads.find((lead) => lead.id === initialLeadId)?.name ?? ""));
  }, [initialLeadId, initialDocumentId, leads]);

  function updateDraft(updater: ProposalDocumentUpdater) {
    setDraft((current) => current ? updater(current) : current);
  }

  function saveTemplate() {
    if (!draft) return;
    const template: ProposalDocument = {
      ...draft,
      id: draft.kind === "template" ? draft.id : crypto.randomUUID(),
      kind: "template",
      updatedAt: new Date().toISOString(),
    };
    const persisted = saveProposalTemplate(template);
    if (draft.kind === "template") setDraft(template);
    toast[persisted ? "success" : "warning"](persisted ? "Modelo salvo para as próximas propostas" : "Modelo salvo nesta sessão; o armazenamento do navegador está cheio");
  }

  function saveProposal() {
    if (!draft) return;
    const proposal = { ...draft, kind: "proposal" as const, updatedAt: new Date().toISOString() };
    setDraft(proposal);
    const persisted = saveProposalDocument(proposal);
    toast[persisted ? "success" : "warning"](persisted ? "Proposta salva" : "Proposta salva nesta sessão; o armazenamento do navegador está cheio");
  }

  async function download(document: ProposalDocument) {
    setDownloading(true);
    try {
      await downloadProposalDocument(document);
      toast.success("PDF com as oito páginas gerado");
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível gerar o PDF");
    } finally {
      setDownloading(false);
    }
  }

  if (draft) {
    return <Shell><ProposalEditor draft={draft} onChange={updateDraft} onClose={() => setDraft(null)} onSaveTemplate={saveTemplate} onGenerate={() => newProposal(draft)} onSaveProposal={saveProposal} onDownload={() => void download(draft)} downloading={downloading} layoutAction={<LayoutLauncher leadKey={leadId || `proposal:${draft.id}`} address={leads.find((item) => item.id === leadId)?.address ?? ""} clientName={draft.cover.clientName} base={draft} onProposal={setDraft} />} /></Shell>;
  }

  return <Shell>
    <Heading title="Propostas" subtitle="Crie modelos e documentos totalmente editáveis, página por página.">
      <Button onClick={() => setDraft(createBlankDocument("template"))}><FilePlus2 />Novo modelo</Button>
    </Heading>
    <section className="proposal-launcher panel">
      <div><span className="proposal-launcher-icon"><UserRound /></span><div><h2>Nova proposta</h2><p>Escolha um lead para preencher somente o nome. Todos os outros campos começam vazios.</p></div></div>
      <div className="proposal-launcher-form"><select aria-label="Lead da nova proposta" value={leadId} onChange={(event) => setLeadId(event.target.value)}><option value="">Sem lead — começar em branco</option>{leads.map((lead) => <option value={lead.id} key={lead.id}>{lead.name}</option>)}</select><Button onClick={() => newProposal()}><FileText />Nova proposta em branco</Button><LayoutLauncher leadKey={leadId || "sem-lead"} address={leads.find((item) => item.id === leadId)?.address ?? ""} clientName={selectedLeadName()} /></div>
    </section>
    <section className="proposal-library-section">
      <div className="proposal-library-heading"><div><span>MODEL</span><h2>Modelos de proposta</h2></div><p>Use uma estrutura salva sem repetir o trabalho.</p></div>
      <div className="proposal-library-grid">
        <article className="proposal-library-card panel"><div className="proposal-library-preview proposal-blank-preview"><span>01</span><i /><i /><i /><strong>8 páginas editáveis</strong></div><div className="proposal-library-info"><h3>Modelo em branco</h3><p>Estrutura completa, sem dados preenchidos.</p><div><Button variant="outline" size="sm" onClick={() => setDraft(createBlankDocument("template"))}><Pencil />Editar modelo</Button><Button size="sm" onClick={() => newProposal(createBlankDocument("template"))}>Gerar Proposta com este Modelo</Button></div></div></article>
        {proposalTemplates.map((template) => <article className="proposal-library-card panel" key={template.id}><div className="proposal-library-preview" style={proposalAppearanceStyle(template.appearance)}>{template.cover.coverImage ? <img src={template.cover.coverImage} alt="Capa do modelo" /> : <span>01</span>}<strong>{template.templateName || "Modelo sem nome"}</strong></div><div className="proposal-library-info"><h3>{template.templateName || "Modelo sem nome"}</h3><p>{template.updatedAt ? `Salvo em ${new Date(template.updatedAt).toLocaleDateString("pt-BR")}` : "Modelo desta sessão"}</p><div><Button variant="outline" size="sm" onClick={() => setDraft(template)}><Pencil />Editar modelo</Button><Button size="sm" onClick={() => newProposal(template)}>Gerar Proposta com este Modelo</Button></div></div></article>)}
      </div>
    </section>
    <section className="proposal-library-section">
      <div className="proposal-library-heading"><div><span>DOCUMENTOS</span><h2>Propostas salvas</h2></div><p>Continue a edição ou baixe o documento em PDF.</p></div>
      {proposalDocuments.length === 0 ? <div className="proposal-empty panel"><FileText /><h3>Nenhuma proposta salva</h3><p>Crie uma proposta em branco ou use um modelo.</p></div> : <div className="proposal-document-list">{proposalDocuments.map((proposal) => <article className="panel" key={proposal.id}><div><FileText /><span><strong>{proposal.cover.clientName || proposal.templateName || "Proposta sem nome"}</strong><small>{proposal.updatedAt ? `Atualizada em ${new Date(proposal.updatedAt).toLocaleString("pt-BR")}` : "Proposta desta sessão"}</small></span></div><div><Button variant="outline" size="sm" onClick={() => setDraft(proposal)}><Pencil />Continuar edição</Button><Button size="sm" onClick={() => void download(proposal)} disabled={downloading}><Download />PDF</Button></div></article>)}</div>}
    </section>
    <p className="demo-label mt-5">Os modelos e documentos são guardados neste navegador. Revise todo o conteúdo antes de enviar ao cliente.</p>
  </Shell>;
}
