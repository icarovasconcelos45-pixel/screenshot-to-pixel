import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Download, FilePlus2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProposalDocument, ProposalDocumentUpdater } from "@/lib/solarflow/proposal-document";
import { PROPOSAL_PAGES, ProposalPage } from "./proposal-pages";
import { ProposalAppearanceEditor, proposalAppearanceStyle } from "./proposal-appearance";

type Props = {
  layoutAction?: ReactNode;
  draft: ProposalDocument;
  onChange: (updater: ProposalDocumentUpdater) => void;
  onClose: () => void;
  onSaveTemplate: () => void;
  onGenerate: () => void;
  onSaveProposal: () => void;
  onDownload: () => void;
  downloading: boolean;
};

export function ProposalEditor({ draft, onChange, onClose, onSaveTemplate, onGenerate, onSaveProposal, onDownload, downloading, layoutAction }: Props) {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [draft.id]);
  return <div className="proposal-builder">
    <div className="proposal-builder-top">
      <Button variant="ghost" size="sm" onClick={onClose}><ArrowLeft />Voltar</Button>
      <input aria-label="Nome do modelo ou proposta" value={draft.templateName} onChange={(event) => onChange((current) => ({ ...current, templateName: event.target.value }))} placeholder={draft.kind === "template" ? "Nome do modelo" : "Nome interno da proposta"} />
      <span className="proposal-editing-badge"><i />Modo de edição</span>
    </div>
    <div className="proposal-builder-actions">
      {layoutAction}
      <Button variant="outline" onClick={onSaveTemplate}><Save />Salvar Modelo</Button>
      <Button variant="outline" onClick={onGenerate}><FilePlus2 />Gerar Proposta com este Modelo</Button>
      {draft.kind === "proposal" && <><Button onClick={onSaveProposal}><Save />Salvar proposta</Button><Button className="proposal-download-button" onClick={onDownload} disabled={downloading}><Download />{downloading ? "Montando PDF..." : "Baixar PDF"}</Button></>}
    </div>
    <ProposalAppearanceEditor appearance={draft.appearance} onChange={(appearance) => onChange((current) => ({ ...current, appearance }))} />
    <p className="proposal-edit-hint">Clique em qualquer texto, número ou foto para editar. As alterações ficam nesta sessão até você salvar.</p>
    <div className="proposal-workspace">
      <nav className="proposal-page-nav" aria-label="Páginas da proposta">{PROPOSAL_PAGES.map((label, index) => <button type="button" key={label} className={page === index ? "active" : ""} onClick={() => setPage(index)} aria-current={page === index ? "page" : undefined}><span>{String(index + 1).padStart(2, "0")}</span>{label}</button>)}</nav>
      <div className="proposal-page-stage"><div className="proposal-document-theme" style={proposalAppearanceStyle(draft.appearance)} data-page-size={draft.appearance.pageSize} data-orientation={draft.appearance.orientation}><ProposalPage page={page} proposal={draft} update={onChange} /></div><div className="proposal-page-mobile-nav"><Button variant="outline" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Página anterior</Button><span>{page + 1} / 8</span><Button variant="outline" disabled={page === 7} onClick={() => setPage((current) => Math.min(7, current + 1))}>Próxima página</Button></div></div>
    </div>
  </div>;
}
