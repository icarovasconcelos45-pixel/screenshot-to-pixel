import { formText } from "@/lib/solarflow/form";
import { useState } from "react";
import { Plus, RefreshCw, ChevronLeft, ChevronRight, X, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Shell, Heading } from "./shell";
import { useSolar } from "./store";
export function Agenda() {
  const { appointments, setAppointments, leads } = useSolar();
  const [view, setView] = useState("Mês");
  const [month, setMonth] = useState(11);
  const [year, setYear] = useState(2026);
  const [modal, setModal] = useState(false);
  const [sync, setSync] = useState(false);
  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
    new Date(year, month, 1),
  );
  const changeMonth = (direction: number) => {
    const d = new Date(year, month + direction, 1);
    setMonth(d.getMonth());
    setYear(d.getFullYear());
  };
  return (
    <Shell>
      <Heading title="Agenda" subtitle="Seu dia organizado. Seus clientes bem atendidos.">
        <Button
          variant="outline"
          onClick={() => {
            setSync(true);
            toast.success("Sincronização simulada com Google Agenda");
          }}
        >
          <RefreshCw />
          {sync ? "Sincronizado (demo)" : "Sincronizar Google"}
        </Button>
        <Button onClick={() => setModal(true)}>
          <Plus />
          Agendamento
        </Button>
      </Heading>
      <div className="hint-banner mb-6 mt-0">
        <CalendarDays />
        <div>
          <strong>Em 29 min: Apresentação com João da Silva</strong>
          <p className="subtle">
            Rua São João, 120 • Consome 550 kWh • Objeção: preço • Proposta R$ 28.500
          </p>
          <p className="demo-label">Contagem demonstrativa • 9 dez, 18:46</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-head">
          <div className="flex gap-3 items-center">
            <h2 className="capitalize">{monthLabel}</h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mês anterior"
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Próximo mês"
              onClick={() => changeMonth(1)}
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="segmented">
            {["Dia", "Semana", "Mês"].map((v) => (
              <Button
                variant="ghost"
                key={v}
                className={view === v ? "selected" : ""}
                onClick={() => setView(v)}
              >
                {v}
              </Button>
            ))}
          </div>
        </div>
        {view === "Mês" ? (
          <>
            <div className="calendar-grid">
              {["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"].map((d) => (
                <div key={d} className="p-3 text-center text-[10px] text-muted-foreground">
                  {d}
                </div>
              ))}
            </div>
            <div className="calendar-grid">
              {Array.from({ length: Math.ceil((firstDay + days) / 7) * 7 }, (_, i) => {
                const day = i - firstDay + 1;
                const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                return (
                  <div
                    key={i}
                    className={`calendar-cell ${day === 9 && month === 11 ? "today" : ""}`}
                  >
                    {day > 0 && day <= days && (
                      <>
                        <span className={day === 9 ? "text-primary font-bold" : ""}>{day}</span>
                        {appointments
                          .filter((a) => a.date === date)
                          .map((a) => (
                            <div key={a.id} className="calendar-event">
                              {a.time} • {a.name.split(" ")[0]}
                              <br />
                              {a.type}
                            </div>
                          ))}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          appointments
            .filter((a) => view === "Semana" || a.date === "2026-12-09")
            .map((a) => (
              <div key={a.id} className="appointment-row">
                <div className="appointment-time">{a.time}</div>
                <div className="appointment-line" />
                <div>
                  <h3>
                    {a.type} com {a.name}
                  </h3>
                  <p className="subtle">
                    {a.date} • {a.location}
                  </p>
                  <p className="subtle">{a.details}</p>
                </div>
              </div>
            ))
        )}
      </section>
      {modal && (
        <div className="modal-backdrop">
          <section className="modal max-w-lg" role="dialog" aria-label="Novo agendamento">
            <div className="modal-head">
              <h2 className="font-semibold text-lg">Novo agendamento</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setModal(false)}
                aria-label="Fechar agendamento"
              >
                <X />
              </Button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                const str = (key: string) => formText(d, key);
                setAppointments((prev) => [
                  ...prev,
                  {
                    id: crypto.randomUUID(),
                    name: str("name"),
                    date: str("date"),
                    time: str("time"),
                    type: str("type"),
                    location: str("location"),
                    details: str("details"),
                  },
                ]);
                setModal(false);
                toast.success("Agendamento criado");
              }}
            >
              <div className="form-grid">
                <label>
                  Cliente
                  <select name="name">
                    {leads.map((l) => (
                      <option key={l.id}>{l.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Tipo
                  <select name="type">
                    <option>Visita</option>
                    <option>Apresentação</option>
                    <option>Ligação</option>
                  </select>
                </label>
                <label>
                  Data
                  <input name="date" type="date" required defaultValue="2026-12-10" />
                </label>
                <label>
                  Horário
                  <input name="time" type="time" required defaultValue="10:00" />
                </label>
                <label>
                  Local
                  <input name="location" required />
                </label>
                <label>
                  Detalhes
                  <input name="details" />
                </label>
              </div>
              <Button type="submit" className="mt-5">
                <Plus />
                Salvar agendamento
              </Button>
            </form>
          </section>
        </div>
      )}
    </Shell>
  );
}
