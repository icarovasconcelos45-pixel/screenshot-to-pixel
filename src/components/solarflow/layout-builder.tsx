import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ClientOnly, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eraser, MousePointer2, Pentagon, PencilRuler, PanelsTopLeft, SquareX, Undo2, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createLayout, layoutSummary, layoutToProposal, roofAreas, polygonArea, recommendedModules, targetModules, validRoof, type Point, type SolarLayout } from "@/lib/solarflow/layout-builder";
import { MODULE_CATALOG, moduleSpec } from "@/lib/solarflow/module-catalog";
import { addRoofArea, changeModule, fillEntireRoof } from "@/lib/solarflow/designer-geometry";
import { saveRoofLayout } from "@/lib/solarflow/layout.functions";
import { captureLayout2d } from "@/lib/solarflow/layout-images";
import { locateAddress } from "@/lib/solarflow/layout-locate";
import type { ProposalDocument } from "@/lib/solarflow/proposal-document";
import { useSolar } from "./store";
import { LayoutMap, type LayoutMode } from "./layout-map";
type Props = { initial: SolarLayout; clientName: string; onClose: () => void; onProposal?: (proposal: ProposalDocument) => void; onLayout?: (layout: SolarLayout) => void; base?: ProposalDocument };
const tools = [{ mode: "rotate", label: "Girar mapa", icon: RotateCw }, { mode: "select", label: "Selecionar", icon: MousePointer2 }, { mode: "draw", label: "Desenhar Telhado", icon: Pentagon }, { mode: "panels", label: "Adicionar Placas", icon: PanelsTopLeft }, { mode: "obstacle", label: "Obstáculo", icon: SquareX }, { mode: "erase", label: "Apagar", icon: Eraser }];
function isMode(value: string): value is LayoutMode { return value === "rotate" || value === "select" || value === "draw" || value === "panels" || value === "obstacle" || value === "erase"; }
export function LayoutBuilder({ initial, clientName, onClose, onProposal, onLayout, base }: Props) {
  const [layout, setLayout] = useState(initial), [mode, setMode] = useState<LayoutMode>("select"), [selected, setSelected] = useState("");
  const [drawing, setDrawing] = useState<Point[]>([]);
  const [outlinesVisible, setOutlinesVisible] = useState(true);
  const [history, setHistory] = useState<SolarLayout[]>([]), [busy, setBusy] = useState(false);
  const { accountId, saveProposalDocument, setLayoutDraft } = useSolar();
  const queryClient = useQueryClient(), navigate = useNavigate(), saveFn = useServerFn(saveRoofLayout);
  const saveMutation = useMutation({ mutationFn: saveFn, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["roof-layouts", accountId, layout.leadKey] }); toast.success("Projeto salvo no Lovable Cloud"); } });
  const summary = layoutSummary(layout), valid = roofAreas(layout).length > 0, spec = moduleSpec(layout.moduleWatts);
  const recommended = recommendedModules(layout), target = targetModules(layout);
  function autoFill() {
    if (!target || target > 500) return;
    const next = fillEntireRoof(layout); change(next);
    if (next.panels.length < target) toast.warning(`Somente ${next.panels.length} de ${target} módulos couberam nas áreas demarcadas. Amplie a demarcação ou revise os obstáculos.`);
    else toast.success(`${target} módulos posicionados, respeitando contornos e obstáculos.`);
  }
  function change(next: SolarLayout) { setHistory((items) => [...items.slice(-49), layout]); const changed = { ...next, image2d: "", image3d: "" }; setLayout(changed); setLayoutDraft(changed); }
  function undo() { if (drawing.length) { setDrawing(drawing.slice(0, -1)); return; } const previous = history.at(-1); if (!previous) return; setHistory(history.slice(0, -1)); setLayout(previous); setLayoutDraft(previous); setSelected(""); }
  useEffect(() => {
    if (roofAreas(initial).length || drawing.length || !initial.address) return;
    let active = true;
    locateAddress(initial.address).then((found) => {
      if (!active) return;
      if (!found?.exact) toast.info("Endereço não localizado com precisão. Navegue pelo mapa até o telhado do cliente.");
      if (found) setLayout((current) => roofAreas(current).length ? current : { ...current, origin: found.origin });
    }).catch(() => { if (active) toast.info("Não foi possível localizar o endereço. Navegue pelo mapa até o telhado do cliente."); });
    return () => { active = false; };
  }, [initial, drawing.length]);
  useEffect(() => { const key = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) { setLayoutDraft(layout); onClose(); } }; document.addEventListener("keydown", key); return () => document.removeEventListener("keydown", key); }, [layout, busy, onClose, setLayoutDraft]);
  async function capture(drawOutlines = outlinesVisible) { const image2d = await captureLayout2d(layout, true, drawOutlines); const { captureLayout3d } = await import("@/lib/solarflow/layout-3d-model"); const next = { ...layout, image2d: image2d.image, image3d: captureLayout3d(layout), updatedAt: new Date().toISOString() }; setLayout(next); setLayoutDraft(next); if (!image2d.satellite) toast.warning("Satélite indisponível: a proposta usará a planta esquemática."); return next; }
  async function save() {
    if (busy) return;
    if (!accountId) { toast.info("Entre na sua conta pelo CRM para salvar no Lovable Cloud. Seu desenho permanece nesta sessão."); return; }
    setBusy(true); try { const next = await capture(); await saveMutation.mutateAsync({ data: next }); } catch { toast.error("Não foi possível salvar. Seu desenho continua aberto."); } finally { setBusy(false); }
  }
  async function send() {
    if (busy) return; setBusy(true); setOutlinesVisible(false); setSelected("");
    try { const next = await capture(false); if (onLayout) { onLayout(next); onClose(); toast.success("Layout adicionado ao orçamento"); return; } const proposal = layoutToProposal(next, clientName, base); if (onProposal) { onProposal(proposal); onClose(); } else { if (!saveProposalDocument(proposal)) throw new Error("storage"); await navigate({ to: "/propostas", search: { document: proposal.id, ...(layout.leadKey !== "sem-lead" && !layout.leadKey.startsWith("proposal:") ? { lead: layout.leadKey } : {}) } }); onClose(); } toast.success("Layout adicionado à proposta"); } catch { toast.error("Não foi possível gerar a proposta. Seu desenho continua aberto."); } finally { setBusy(false); }
  }
  function finishDrawing() {
    const next = addRoofArea(layout, drawing);
    if (next === layout) { toast.info("Desenhe uma área válida com pelo menos três vértices. Limite: 80 áreas."); return false; }
    change(next); setDrawing([]); return true;
  }
  function choose(next: LayoutMode) {
    if (next !== "draw" && drawing.length && !finishDrawing()) return;
    if ((next === "panels" || next === "obstacle") && !valid && !validRoof(drawing)) { toast.info("Desenhe pelo menos três vértices, sem cruzar as bordas, antes de continuar."); return; }
    setMode(next); setSelected(""); setOutlinesVisible(true);
  }
  return createPortal(<section className="designer" role="dialog" aria-modal="true" aria-label="SolarFlow Designer">
    <header className="designer-header"><div className="designer-project"><button className="designer-brand" aria-label="Voltar ao CRM" title="Voltar ao CRM" onClick={() => { setLayoutDraft(layout); onClose(); }} disabled={busy}>SolarFlow <strong>Designer</strong></button><span>Residência - {clientName || "João Silva"}</span></div><div className="designer-header-actions"><Button onClick={save} disabled={!valid || drawing.length > 0 || busy}>{busy && saveMutation.isPending ? "Salvando…" : "Salvar"}</Button><Button variant="outline" onClick={send} disabled={!valid || drawing.length > 0 || !layout.panels.length || busy}>{busy && !saveMutation.isPending ? "Preparando…" : "Gerar Proposta"}</Button></div></header>
    <div className="designer-workspace"><nav className="designer-toolbar" aria-label="Ferramentas do Designer">{tools.map(({ mode: tool, label, icon: Icon }) => <button key={tool} title={label} aria-label={label} aria-pressed={mode === tool} disabled={busy} onClick={() => { if (isMode(tool)) choose(tool); }}><Icon size={23} strokeWidth={1.6} /></button>)}<button title="Desfazer" aria-label="Desfazer" disabled={(!history.length && !drawing.length) || busy} onClick={undo}><Undo2 size={23} strokeWidth={1.6} /></button></nav>
      <main className="designer-canvas"><ClientOnly><LayoutMap layout={layout} drawing={drawing} onDrawing={setDrawing} onFinish={finishDrawing} mode={mode} selected={selected} outlinesVisible={outlinesVisible} onOutlinesVisible={setOutlinesVisible} onChange={change} onSelect={setSelected} onWarning={(message) => toast.info(message)} /></ClientOnly><aside className="designer-summary" onClickCapture={() => { setOutlinesVisible(false); setSelected(""); }}><h2>Resumo do Sistema</h2><div className="designer-module-options"><label htmlFor="designer-module-watts">Potência do módulo</label><select id="designer-module-watts" value={layout.moduleWatts ?? 620} disabled={busy} onChange={(event) => { const watts = Number(event.target.value); if (watts !== 580 && watts !== 600 && watts !== 620 && watts !== 630 && watts !== 700) return; const next = changeModule(layout, watts); change(next); if (next.panels.length < layout.panels.length) toast.info("Placas que não cabem nas novas dimensões foram removidas. Você pode desfazer."); }} >{MODULE_CATALOG.map((item) => <option key={item.watts} value={item.watts}>{item.watts} W</option>)}</select><label htmlFor="designer-module-count-input">Quantidade de módulos</label><input id="designer-module-count-input" type="number" min={1} max={500} step={1} value={layout.requestedModules ?? recommended ?? ""} disabled={busy} onChange={(event) => { const count = Number(event.target.value); if (Number.isInteger(count) && count >= 1 && count <= 500) change({ ...layout, requestedModules: count }); }} /><small>{recommended ? `Dimensionado pela fatura: ${recommended} módulos de ${spec.watts} W.` : "Sem fatura dimensionada: informe a quantidade desejada."}</small>{layout.requestedModules && recommended && <button onClick={() => { const { requestedModules: _quantity, ...automatic } = layout; change(automatic); }} disabled={busy}>Usar quantidade da fatura</button>}<span>{spec.length.toLocaleString("pt-BR")} × {spec.width.toLocaleString("pt-BR")} m · {spec.model}</span><a href={spec.source || MODULE_CATALOG[2]?.source} target="_blank" rel="noreferrer">Ficha técnica de referência</a><small>Dimensões variam por fabricante. A troca ajusta todas as placas.</small><Button variant="outline" disabled={!valid || drawing.length > 0 || busy || !target || target > 500} onClick={autoFill}>Preencher telhado automaticamente</Button>{target && target > 500 && <small role="alert">A fatura exige mais de 500 módulos. O limite deste Designer é 500; informe uma quantidade até esse limite.</small>}<small>Até o contorno, sem recuo automático. Recuos de instalação exigem validação técnica. Encaixe geométrico, até 500 placas. Consulta externa de irradiância desativada por sua escolha; sombras locais não são medidas.</small></div><dl><div><dt>Área demarcada</dt><dd data-testid="designer-roof-area">{summary.area.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m²</dd></div>{drawing.length >= 3 && <div><dt>Área em desenho</dt><dd>{polygonArea(drawing).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m²</dd></div>}<div><dt>Módulos</dt><dd data-testid="designer-module-count">{layout.panels.length}</dd></div><div><dt>Potência</dt><dd>{summary.power.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kWp</dd></div><div><dt>Inversor</dt><dd title="Modelo de referência, sujeito à validação técnica">SE6000H</dd></div><div className="designer-annual"><dt>Geração Anual Estimada</dt><dd>{Math.round(summary.generation * 12).toLocaleString("pt-BR")} kWh</dd></div></dl><Button onClick={send} disabled={!valid || drawing.length > 0 || !layout.panels.length || busy}>Adicionar ao Orçamento</Button></aside></main>
    </div>
  </section>, document.body);
}
export function LayoutLauncher({ leadKey, address, clientName, base, onProposal, onLayout, initialModuleWatts = 620, label = "Designer de Telhado" }: { leadKey: string; address: string; clientName: string; initialModuleWatts?: SolarLayout["moduleWatts"]; base?: ProposalDocument; onProposal?: (proposal: ProposalDocument) => void; onLayout?: (layout: SolarLayout) => void; label?: string }) {
  const [open, setOpen] = useState(false), [initial, setInitial] = useState<SolarLayout | null>(null); const { layoutDraft, invoicePowerByLead } = useSolar();
  return <><Button variant="outline" onClick={() => { const draft = layoutDraft?.leadKey === leadKey ? layoutDraft : { ...createLayout(leadKey, address), moduleWatts: initialModuleWatts }; const power = invoicePowerByLead[leadKey]; const { invoiceSystemPower: _previous, ...withoutInvoice } = draft; setInitial(power ? { ...draft, invoiceSystemPower: power } : Object.hasOwn(invoicePowerByLead, leadKey) ? withoutInvoice : draft); setOpen(true); }}><PencilRuler />{label}</Button>{open && initial && <LayoutBuilder initial={initial} clientName={clientName} onClose={() => setOpen(false)} {...(base ? { base } : {})} {...(onProposal ? { onProposal } : {})} {...(onLayout ? { onLayout } : {})} />}</>;
}
