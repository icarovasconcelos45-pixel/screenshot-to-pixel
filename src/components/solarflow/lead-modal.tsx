import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  X,
  FileText,
  Upload,
  ShieldCheck,
  Sun,
  MessageCircle,
  Check,
  CalendarDays,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSolar } from "./store";
import { stages, sellers, money, calculateSolar, type Lead } from "@/lib/solarflow/data";
import { downloadProposal } from "@/lib/solarflow/proposal";
import { formText, canReadInvoice } from "@/lib/solarflow/form";
import { SmartProposalPanel } from "./smart-proposal";
export function LeadModal({ lead, onClose }: { lead?: Lead; onClose: () => void }) {
  const { leads, setLeads, kits, setAppointments } = useSolar();
  const [editing, setEditing] = useState(!lead);
  const [invoice, setInvoice] = useState(false);
  const [consent, setConsent] = useState(false);
  const [extracted, setExtracted] = useState(false);
  const [file, setFile] = useState("");
  const [roof, setRoof] = useState<number[]>([]);
  const [kitId, setKitId] = useState("6");
  const [note, setNote] = useState(lead?.note ?? "");
  const [schedule, setSchedule] = useState(false);
  const current = leads.find((l) => l.id === lead?.id) ?? lead;
  const kit = kits.find((k) => k.id === kitId) ?? kits[0];
  const solar = calculateSolar(current?.kwh ?? 550, current?.bill ?? 620);
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const str = (key: string) => formText(data, key);
    const newLead: Lead = {
      id: lead?.id ?? crypto.randomUUID(),
      name: str("name"),
      phone: str("phone"),
      city: str("city"),
      address: str("address"),
      kwh: Number(str("kwh")),
      bill: Number(str("bill")),
      status: str("status"),
      seller: str("seller"),
      value: Number(str("value")),
      score: 50,
      note,
      date: "2026-12-09",
    };
    setLeads((prev) =>
      lead ? prev.map((l) => (l.id === lead.id ? newLead : l)) : [newLead, ...prev],
    );
    toast.success(lead ? "Cliente atualizado" : "Lead cadastrado");
    onClose();
  }
  function extract() {
    if (!canReadInvoice(consent, file)) {
      toast.error("Selecione a fatura e confirme o consentimento");
      return;
    }
    setExtracted(true);
    if (current)
      setLeads((prev) =>
        prev.map((l) => (l.id === current.id ? { ...l, kwh: 550, bill: 620 } : l)),
      );
    toast.success("Leitura demonstrativa concluída. Consumo e conta atualizados.");
  }
  return (
    <div className="modal-backdrop">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={lead ? "Perfil do cliente" : "Novo lead"}
      >
        <div className="modal-head">
          <div>
            <h2 className="text-xl font-bold">
              {editing ? (lead ? "Editar cliente" : "Novo lead") : current?.name}
            </h2>
            <p className="subtle mt-1">
              {editing
                ? "Uma nova oportunidade de gerar energia."
                : `${current?.city} • Cliente SolarFlow`}
            </p>
          </div>
          <Button size="icon" variant="ghost" aria-label="Fechar" onClick={onClose}>
            <X />
          </Button>
        </div>
        {editing ? (
          <form onSubmit={save}>
            <div className="form-grid">
              <label>
                Nome completo
                <input required name="name" defaultValue={lead?.name} />
              </label>
              <label>
                WhatsApp
                <input
                  required
                  name="phone"
                  defaultValue={lead?.phone}
                  placeholder="5547999999999"
                />
              </label>
              <label>
                Cidade
                <input required name="city" defaultValue={lead?.city} />
              </label>
              <label>
                Endereço
                <input name="address" defaultValue={lead?.address} />
              </label>
              <label>
                Consumo médio (kWh)
                <input type="number" min="0" required name="kwh" defaultValue={lead?.kwh ?? 0} />
              </label>
              <label>
                Conta média (R$)
                <input type="number" min="0" name="bill" defaultValue={lead?.bill ?? 0} />
              </label>
              <label>
                Etapa
                <select name="status" defaultValue={lead?.status}>
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Vendedor
                <select name="seller" defaultValue={lead?.seller}>
                  {sellers.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Valor da oportunidade (R$)
                <input type="number" min="0" name="value" defaultValue={lead?.value ?? 19900} />
              </label>
            </div>
            <div className="modal-actions">
              <Button variant="outline" type="button" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit">
                <Check />
                Salvar lead
              </Button>
            </div>
          </form>
        ) : (
          current && (
            <>
              <div className="flex gap-2 flex-wrap mb-5">
                <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                  Editar dados
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/chat">
                    <MessageCircle />
                    Conversar
                  </Link>
                </Button>
                <Button size="sm" variant="outline" onClick={() => setInvoice(!invoice)}>
                  <Upload />
                  Enviar fatura
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSchedule(!schedule)}>
                  <CalendarDays />
                  Agendar
                </Button>
              </div>
              <div className="detail-grid">
                <div>
                  <div className="detail-info">
                    <p>
                      <span>WhatsApp</span>
                      <a
                        href={`https://wa.me/${current.phone.replaceAll(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {current.phone}
                      </a>
                    </p>
                    <p>
                      <span>Endereço</span>
                      {current.address}
                    </p>
                    <p>
                      <span>Consumo médio</span>
                      {current.kwh} kWh
                    </p>
                    <p>
                      <span>Conta de luz</span>
                      {money(current.bill)}
                    </p>
                    <p>
                      <span>Responsável</span>
                      {current.seller}
                    </p>
                  </div>
                  <h3 className="section-title">Próxima ação e anotações</h3>
                  <textarea
                    className="w-full"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setLeads((prev) =>
                        prev.map((l) => (l.id === current.id ? { ...l, note } : l)),
                      );
                      toast.success("Anotação salva");
                    }}
                  >
                    Salvar anotação
                  </Button>
                  <h3 className="section-title">Histórico</h3>
                  <p className="subtle">
                    09 dez • Lead em {current.status.toLowerCase()}
                    <br />
                    08 dez • Primeiro contato realizado
                    <br />
                    07 dez • Interesse em energia solar
                  </p>
                </div>
                <div>
                  <h3 className="section-title mt-0 flex gap-2 items-center">
                    <Sun size={18} className="text-primary" />
                    Dimensionamento estimado
                  </h3>
                  <div className="detail-info">
                    <p>
                      <span>Placas necessárias</span>
                      <strong>{solar.panels} placas</strong>
                    </p>
                    <p>
                      <span>Potência</span>
                      <strong>{solar.power} kWp</strong>
                    </p>
                    <p>
                      <span>Economia mensal</span>
                      <strong className="text-success">{money(solar.savings)}</strong>
                    </p>
                    <p>
                      <span>Investimento estimado</span>
                      {money(solar.investment)}
                    </p>
                  </div>
                  <h3 className="section-title">Gerar proposta</h3>
                  <select
                    className="w-full mb-3"
                    value={kitId}
                    onChange={(e) => setKitId(e.target.value)}
                  >
                    {kits.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} • {money(k.price)}
                      </option>
                    ))}
                  </select>
                  <Button
                    className="w-full"
                    onClick={() => {
                      if (kit) {
                        downloadProposal(current, kit, "Moderno", "Solar Energia SC", roof.length);
                        toast.success("Proposta em PDF gerada");
                      }
                    }}
                  >
                    <FileText />
                    Gerar proposta PDF
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full mt-2"
                    onClick={() => {
                      setLeads((prev) =>
                        prev.map((l) => (l.id === current.id ? { ...l, status: "Fechado" } : l)),
                      );
                      toast.success("Aceite simulado registrado");
                    }}
                  >
                    Simular aceite da proposta
                  </Button>
                </div>
              </div>
              <SmartProposalPanel lead={current} />
              {invoice && (
                <div className="mt-5 border-t border-border pt-5">
                  <h3 className="section-title">Leitor de fatura • Simulação OCR</h3>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="w-full"
                    onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")}
                  />
                  <label className="flex items-center gap-2 my-4">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    Cliente autorizou uso dos dados da fatura para gerar proposta?
                  </label>
                  <Button disabled={!canReadInvoice(consent, file)} onClick={extract}>
                    <Upload />
                    Extrair dados de exemplo
                  </Button>
                  {extracted && (
                    <div className="hint-banner">
                      <ShieldCheck />
                      <div>
                        <strong>
                          {current.name} • {current.address}
                        </strong>
                        <p className="subtle">UC 123456789 • Celesc • 550 kWh • R$ 620/mês</p>
                        <p className="subtle">
                          Arquivo não enviado. Dados fictícios, sem OCR real ou log de acesso.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <h3 className="section-title">Visualizar telhado • Layout demonstrativo</h3>
              <div className="roof-canvas">
                {Array.from({ length: 24 }, (_, i) => (
                  <Button
                    key={i}
                    variant="ghost"
                    aria-label={`Posicionar placa ${i + 1}`}
                    className={`roof-cell ${roof.includes(i) ? "filled" : ""}`}
                    onClick={() =>
                      setRoof((prev) =>
                        prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
                      )
                    }
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2">
                <p className="subtle">Você colocou {roof.length} placas</p>
                <a
                  className="text-primary text-xs"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(current.address + " " + current.city + " SC")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir endereço no Google Maps ↗
                </a>
              </div>
              {schedule && (
                <form
                  className="mt-5 border-t border-border pt-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    setAppointments((prev) => [
                      ...prev,
                      {
                        id: crypto.randomUUID(),
                        name: current.name,
                        date: formText(d, "date"),
                        time: formText(d, "time"),
                        type: formText(d, "type"),
                        location: current.address + " • " + current.city,
                        details: note,
                      },
                    ]);
                    toast.success("Compromisso agendado");
                    setSchedule(false);
                  }}
                >
                  <div className="form-grid">
                    <label>
                      Data
                      <input name="date" type="date" required defaultValue="2026-12-10" />
                    </label>
                    <label>
                      Horário
                      <input name="time" type="time" required defaultValue="10:00" />
                    </label>
                    <label>
                      Tipo
                      <select name="type">
                        <option>Visita</option>
                        <option>Apresentação</option>
                        <option>Ligação</option>
                      </select>
                    </label>
                  </div>
                  <Button className="mt-4" type="submit">
                    Salvar compromisso
                  </Button>
                </form>
              )}
            </>
          )
        )}
      </section>
    </div>
  );
}
