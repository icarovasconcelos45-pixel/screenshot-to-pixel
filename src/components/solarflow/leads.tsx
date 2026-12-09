import { useState } from "react";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import { Plus, MapPin, LayoutGrid, List, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSolar } from "./store";
import { Shell, Heading } from "./shell";
import { stages, sellers, money, type Lead } from "@/lib/solarflow/data";
import { LeadModal } from "./lead-modal";
export function Leads() {
  const { leads, setLeads } = useSolar();
  const [selected, setSelected] = useState<Lead>();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [seller, setSeller] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [view, setView] = useState("kanban");
  const filtered = leads.filter(
    (l) =>
      (l.name.toLowerCase().includes(query.toLowerCase()) || l.phone.includes(query)) &&
      (!city || l.city === city) &&
      (!seller || l.seller === seller) &&
      (!status || l.status === status) &&
      (!date || l.date === date),
  );
  function drag(result: DropResult) {
    if (!result.destination) return;
    const next = result.destination.droppableId;
    setLeads((prev) => prev.map((l) => (l.id === result.draggableId ? { ...l, status: next } : l)));
    toast.success(`Lead movido para ${next}`);
  }
  return (
    <Shell>
      <Heading
        title="Leads e pipeline"
        subtitle={`${leads.length} oportunidades. A próxima venda está aqui.`}
      >
        <Button onClick={() => setCreating(true)}>
          <Plus />
          Novo lead
        </Button>
      </Heading>
      <div className="filters">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3.5 text-muted-foreground" />
          <input
            className="w-full pl-10"
            placeholder="Buscar cliente ou WhatsApp"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select aria-label="Filtrar cidade" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">Todas as cidades</option>
          {[...new Set(leads.map((l) => l.city))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Filtrar vendedor"
          value={seller}
          onChange={(e) => setSeller(e.target.value)}
        >
          <option value="">Todos os vendedores</option>
          {sellers.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filtrar etapa"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Todas as etapas</option>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input
          aria-label="Filtrar data"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Button
          size="icon"
          variant="outline"
          aria-label="Visão Kanban"
          onClick={() => setView("kanban")}
        >
          <LayoutGrid />
        </Button>
        <Button
          size="icon"
          variant="outline"
          aria-label="Visão lista"
          onClick={() => setView("list")}
        >
          <List />
        </Button>
      </div>
      {view === "kanban" ? (
        <DragDropContext onDragEnd={drag}>
          <div className="kanban">
            {stages.map((s) => (
              <Droppable key={s} droppableId={s}>
                {(provided) => (
                  <div
                    className="kanban-column"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    <div className="kanban-title">
                      <span>{s}</span>
                      <span className="badge">{filtered.filter((l) => l.status === s).length}</span>
                    </div>
                    {filtered
                      .filter((l) => l.status === s)
                      .map((l, i) => (
                        <Draggable key={l.id} draggableId={l.id} index={i}>
                          {(p) => (
                            <div
                              ref={p.innerRef}
                              {...p.draggableProps}
                              {...p.dragHandleProps}
                              className="lead-card"
                              onClick={() => setSelected(l)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") setSelected(l);
                              }}
                            >
                              <div className="flex justify-between">
                                <span className="badge">Residencial</span>
                                <span
                                  className={`text-[10px] ${l.score > 80 ? "text-success" : "text-solar-orange"}`}
                                >
                                  ● {l.score}%
                                </span>
                              </div>
                              <h3>{l.name}</h3>
                              <p className="subtle flex items-center gap-1">
                                <MapPin size={11} />
                                {l.city}
                              </p>
                              <p className="subtle mt-2">
                                {l.kwh} kWh • {money(l.bill)}/mês
                              </p>
                              <div className="lead-card-footer">
                                <strong className="text-sm">{money(l.value)}</strong>
                                <div className="avatar w-6 h-6 text-[8px]">
                                  {l.seller
                                    .split(" ")
                                    .map((x) => x[0])
                                    .join("")}
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                    {provided.placeholder}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-muted-foreground"
                      onClick={() => setCreating(true)}
                    >
                      <Plus />
                      Adicionar lead
                    </Button>
                  </div>
                )}
              </Droppable>
            ))}
          </div>
        </DragDropContext>
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Cidade</th>
                <th>Etapa</th>
                <th>Valor</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id}>
                  <td>{l.name}</td>
                  <td>{l.city}</td>
                  <td>{l.status}</td>
                  <td>{money(l.value)}</td>
                  <td>
                    <Button variant="ghost" size="sm" onClick={() => setSelected(l)}>
                      Abrir cliente
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="empty">Nenhum lead encontrado.</p>}
        </div>
      )}
      {creating && <LeadModal onClose={() => setCreating(false)} />}{" "}
      {selected && <LeadModal lead={selected} onClose={() => setSelected(undefined)} />}
      <p className="demo-label mt-4">
        DADOS DEMONSTRATIVOS • Alterações ficam disponíveis durante esta sessão.
      </p>
    </Shell>
  );
}
