import { AlignHorizontalJustifyCenter, AlignVerticalJustifyCenter, ArrowDown, ArrowLeft,
  ArrowRight, ArrowUp, Crosshair, Grid2X2, Magnet, Maximize, Minimize, MousePointer2,
  Move, Redo2, RotateCcw, RotateCw, Ruler, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type RoofMode = "select" | "move" | "measure";
export type RoofSelection = { index: number; rotation: number; east: number; north: number; count: number };
export type RoofApi = {
  select: (index: number) => void;
  selectAll: () => void;
  rotate: (rotation: number) => void;
  move: (east: number, north: number) => void;
  position: (axis: "east" | "north", value: number) => void;
  align: (axis: "east" | "north") => void;
  arrange: (columns: number) => void;
  undo: () => void;
  redo: () => void;
  fit: () => void;
};
type Props = {
  api: RoofApi | null; selected: RoofSelection | null; modules: number;
  mode: RoofMode; setMode: (mode: RoofMode) => void;
  snap: boolean; setSnap: (value: boolean) => void;
  ortho: boolean; setOrtho: (value: boolean) => void;
  grid: boolean; setGrid: (value: boolean) => void;
  expanded: boolean; setExpanded: (value: boolean) => void;
  history: { undo: boolean; redo: boolean };
  step: number; setStep: (value: number) => void;
  columns: number; setColumns: (value: number) => void;
};

export function RoofTools(p: Props) {
  const disabled = !p.selected;
  return <>
    <div className="roof-toolbar" role="toolbar" aria-label="Ferramentas do telhado">
      <div className="roof-tool-group">
        <Button size="icon" variant={p.mode === "select" ? "default" : "outline"} aria-label="Selecionar módulos" title="Selecionar módulos" aria-pressed={p.mode === "select"} onClick={() => p.setMode("select")}><MousePointer2 /></Button>
        <Button size="icon" variant={p.mode === "move" ? "default" : "outline"} aria-label="Mover módulos" title="Mover módulos" aria-pressed={p.mode === "move"} onClick={() => p.setMode("move")}><Move /></Button>
        <Button size="icon" variant={p.mode === "measure" ? "default" : "outline"} aria-label="Medir distância" title="Medir distância" aria-pressed={p.mode === "measure"} onClick={() => p.setMode("measure")}><Ruler /></Button>
      </div>
      <div className="roof-tool-group">
        <Button size="icon" variant="outline" disabled={!p.history.undo} aria-label="Desfazer alteração" title="Desfazer alteração" onClick={() => p.api?.undo()}><Undo2 /></Button>
        <Button size="icon" variant="outline" disabled={!p.history.redo} aria-label="Refazer alteração" title="Refazer alteração" onClick={() => p.api?.redo()}><Redo2 /></Button>
      </div>
      <div className="roof-tool-group">
        <Button size="icon" variant={p.grid ? "default" : "outline"} aria-label="Grade métrica" title="Grade métrica de 1 m" aria-pressed={p.grid} onClick={() => p.setGrid(!p.grid)}><Grid2X2 /></Button>
        <Button size="icon" variant={p.snap ? "default" : "outline"} aria-label="Encaixe na grade" title="Encaixe na grade" aria-pressed={p.snap} onClick={() => p.setSnap(!p.snap)}><Magnet /></Button>
        <Button size="icon" variant={p.ortho ? "default" : "outline"} aria-label="Movimento ortogonal" title="Movimento ortogonal" aria-pressed={p.ortho} onClick={() => p.setOrtho(!p.ortho)}><Crosshair /></Button>
      </div>
      <div className="roof-tool-group">
        <Button size="icon" variant="outline" disabled={disabled} aria-label="Centralizar módulos" title="Centralizar módulos" onClick={() => p.api?.fit()}><Crosshair /></Button>
        <Button size="icon" variant="outline" aria-label={p.expanded ? "Fechar tela ampliada" : "Ampliar editor"} title={p.expanded ? "Fechar tela ampliada" : "Ampliar editor"} onClick={() => p.setExpanded(!p.expanded)}>{p.expanded ? <Minimize /> : <Maximize />}</Button>
      </div>
    </div>
    <div className="roof-properties">
      <label>Módulo selecionado<select aria-label="Módulo selecionado" value={p.selected?.index ?? 0} disabled={disabled} onChange={e => p.api?.select(Number(e.target.value))}>{Array.from({ length: p.modules }, (_, index) => <option key={index} value={index}>Módulo {index + 1}</option>)}</select></label>
      <label>X · leste (m)<input aria-label="X · leste (m)" type="number" step="0.01" value={p.selected?.east ?? 0} disabled={disabled} onChange={e => { if (e.target.value) p.api?.position("east", Number(e.target.value)); }} /></label>
      <label>Y · norte (m)<input aria-label="Y · norte (m)" type="number" step="0.01" value={p.selected?.north ?? 0} disabled={disabled} onChange={e => { if (e.target.value) p.api?.position("north", Number(e.target.value)); }} /></label>
      <label>Ângulo (°)<input aria-label="Ângulo (°)" type="number" min="-180" max="180" value={p.selected?.rotation ?? 0} disabled={disabled} onChange={e => p.api?.rotate(Number(e.target.value))} /></label>
      <label>Passo (m)<input aria-label="Passo (m)" type="number" min="0.01" max="5" step="0.01" value={p.step} onChange={e => p.setStep(Math.max(0.01, Math.min(5, Number(e.target.value) || 0.01)))} /></label>
    </div>
    <div className="roof-toolbar roof-toolbar-secondary">
      <Button variant="outline" size="sm" disabled={disabled} onClick={() => p.api?.selectAll()}>Selecionar todos</Button>
      <Button size="icon" variant="outline" disabled={disabled} aria-label="Girar 15° à esquerda" title="Girar 15° à esquerda" onClick={() => p.api?.rotate((p.selected?.rotation ?? 0) - 15)}><RotateCcw /></Button>
      <Button size="icon" variant="outline" disabled={disabled} aria-label="Girar 15° à direita" title="Girar 15° à direita" onClick={() => p.api?.rotate((p.selected?.rotation ?? 0) + 15)}><RotateCw /></Button>
      <Button size="icon" variant="outline" disabled={disabled} aria-label="Mover para oeste" title="Mover para oeste" onClick={() => p.api?.move(-p.step, 0)}><ArrowLeft /></Button>
      <Button size="icon" variant="outline" disabled={disabled} aria-label="Mover para norte" title="Mover para norte" onClick={() => p.api?.move(0, p.step)}><ArrowUp /></Button>
      <Button size="icon" variant="outline" disabled={disabled} aria-label="Mover para sul" title="Mover para sul" onClick={() => p.api?.move(0, -p.step)}><ArrowDown /></Button>
      <Button size="icon" variant="outline" disabled={disabled} aria-label="Mover para leste" title="Mover para leste" onClick={() => p.api?.move(p.step, 0)}><ArrowRight /></Button>
      <Button size="icon" variant="outline" disabled={(p.selected?.count ?? 0) < 2} aria-label="Alinhar na vertical" title="Alinhar na vertical pelo primeiro selecionado" onClick={() => p.api?.align("east")}><AlignVerticalJustifyCenter /></Button>
      <Button size="icon" variant="outline" disabled={(p.selected?.count ?? 0) < 2} aria-label="Alinhar na horizontal" title="Alinhar na horizontal pelo primeiro selecionado" onClick={() => p.api?.align("north")}><AlignHorizontalJustifyCenter /></Button>
      <label className="roof-columns">Fileira<input aria-label="Módulos por fileira" type="number" min="1" max={p.modules} value={p.columns} onChange={e => p.setColumns(Math.max(1, Math.min(p.modules, Math.floor(Number(e.target.value)) || 1)))} /></label>
      <Button size="sm" variant="outline" disabled={disabled} onClick={() => p.api?.arrange(p.columns)}><Grid2X2 />Reorganizar</Button>
    </div>
  </>;
}