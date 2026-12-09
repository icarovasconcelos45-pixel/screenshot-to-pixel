import { lazy, Suspense, useState } from "react";
import { ClientOnly, Link } from "@tanstack/react-router";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  Sun,
  Users,
  Wallet,
  Target,
  TrendingUp,
  ArrowUpRight,
  Plus,
  ChevronRight,
  CalendarDays,
  MapPin,
  Flame,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSolar } from "./store";
import { Shell, Heading } from "./shell";
import { money } from "@/lib/solarflow/data";
import { LeadModal } from "./lead-modal";
const SolarMap = lazy(() => import("./map"));
const weekly = [
  { day: "Seg", leads: 5, sales: 2 },
  { day: "Ter", leads: 9, sales: 4 },
  { day: "Qua", leads: 7, sales: 3 },
  { day: "Qui", leads: 13, sales: 7 },
  { day: "Sex", leads: 10, sales: 5 },
  { day: "Sáb", leads: 17, sales: 9 },
  { day: "Dom", leads: 15, sales: 8 },
];
const monthly = [
  { day: "Semana 1", leads: 18, sales: 7 },
  { day: "Semana 2", leads: 31, sales: 14 },
  { day: "Semana 3", leads: 23, sales: 10 },
  { day: "Semana 4", leads: 42, sales: 21 },
];
export function Status({ status }: { status: string }) {
  return (
    <span
      className={`badge ${status === "Fechado" || status === "Agendado" ? "hot" : status === "Negociação" ? "warm" : status === "Proposta Enviada" ? "blue" : ""}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {status}
    </span>
  );
}
export function Dashboard() {
  const { leads, appointments, role } = useSolar();
  const [period, setPeriod] = useState("Semana");
  const [modal, setModal] = useState(false);
  const closed = leads.filter((l) => l.status === "Fechado");
  const today = leads.filter((l) => l.date === "2026-12-09");
  const pipeline = leads
    .filter((l) => !["Fechado", "Perdido"].includes(l.status))
    .reduce((sum, l) => sum + l.value, 0);
  const stats = [
    {
      label: "Leads hoje",
      value: String(today.length).padStart(2, "0"),
      icon: Users,
      change: "+2",
      detail: "em relação a ontem",
    },
    {
      label: "Vendas no mês",
      value: money(closed.reduce((s, l) => s + l.value, 0)),
      icon: Wallet,
      change: "+18,5%",
      detail: "em relação a novembro",
    },
    {
      label: "Taxa de conversão",
      value: `${Math.round((closed.length / leads.length) * 100)}%`,
      icon: Target,
      change: "+4,2%",
      detail: "em relação a novembro",
    },
    {
      label: "Valor em pipeline",
      value: money(pipeline),
      icon: TrendingUp,
      change: `${leads.filter((l) => !["Fechado", "Perdido"].includes(l.status)).length} oportunidades`,
      detail: "em andamento",
    },
  ];
  return (
    <Shell>
      <Heading
        title="Visão geral"
        subtitle={`Olá, ${role === "admin" ? "Ícaro" : "Lucas"}! Vamos transformar oportunidades em energia limpa.`}
      >
        <span className="subtle desktop-only flex gap-2 items-center">
          <CalendarDays size={15} />9 dez, 2026
        </span>
        <Button onClick={() => setModal(true)}>
          <Plus />
          Novo lead
        </Button>
      </Heading>
      <div className="stat-grid">
        {stats.map((s) => (
          <div className="panel stat" key={s.label}>
            <div className="stat-top">
              <span>{s.label}</span>
              <span className="stat-icon">
                <s.icon size={17} />
              </span>
            </div>
            <strong>{s.value}</strong>
            <div className="stat-footer">
              <ArrowUpRight size={13} className="positive" />
              <span className="positive">{s.change}</span>
              <span>{s.detail}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>O ritmo das suas vendas</h2>
              <p className="subtle mt-1">Cada conversa, um passo para fechar.</p>
            </div>
            <div className="segmented">
              {["Semana", "Mês"].map((p) => (
                <Button
                  key={p}
                  variant="ghost"
                  className={period === p ? "selected" : ""}
                  onClick={() => setPeriod(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex gap-5 px-6 text-[10px] mb-3">
            <span className="flex items-center gap-2">
              <i className="w-2 h-2 rounded-full bg-primary" />
              Novos leads
            </span>
            <span className="flex items-center gap-2 text-muted-foreground">
              <i className="w-2 h-2 rounded-full bg-success" />
              Propostas enviadas
            </span>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={period === "Semana" ? weekly : monthly}
                margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="leadFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.17} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                  dy={9}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: 6,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="leads"
                  name="Novos leads"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  fill="url(#leadFill)"
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Propostas"
                  stroke="var(--success)"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Seu funil, em movimento</h2>
              <p className="subtle mt-1">Oportunidades por etapa</p>
            </div>
            <Link to="/leads" aria-label="Abrir pipeline">
              <ArrowUpRight size={17} className="text-muted-foreground" />
            </Link>
          </div>
          <div className="funnel">
            {[
              { name: "Novos", height: "h-[92px]", statuses: ["Novo Lead"] },
              { name: "Conversando", height: "h-[72px]", statuses: ["Conversando"] },
              {
                name: "Propostas",
                height: "h-[58px]",
                statuses: ["Proposta Enviada", "Negociação"],
              },
              { name: "Fechados", height: "h-[42px]", statuses: ["Fechado"] },
            ].map((s) => (
              <div className="funnel-item" key={s.name}>
                <strong className="text-xs">
                  {leads.filter((l) => s.statuses.includes(l.status)).length}
                </strong>
                <div className={`funnel-bar ${s.height}`} />
                <small>{s.name}</small>
              </div>
            ))}
          </div>
          <div className="funnel-total">
            <span className="text-muted-foreground">Conversão do pipeline</span>
            <strong className="text-success">
              {Math.round((closed.length / leads.length) * 100)}%{" "}
              <ArrowUpRight size={13} className="inline" />
            </strong>
          </div>
          <div className="px-5 pb-4">
            <Link
              to="/leads"
              className="text-xs flex items-center justify-between text-muted-foreground"
            >
              Ver pipeline completo
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      </div>
      <div className="dashboard-bottom">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Leads recentes</h2>
              <p className="subtle mt-1">Boas conversas começam com atenção.</p>
            </div>
            <Link to="/leads" className="text-primary text-[11px] flex items-center gap-1">
              Ver todos
              <ChevronRight size={13} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>CLIENTE</th>
                  <th>CIDADE</th>
                  <th>ETAPA</th>
                  <th>VALOR</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {leads.slice(0, 4).map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="person">
                        <div className="avatar w-8 h-8 text-[10px]">
                          {l.name
                            .split(" ")
                            .map((s) => s[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                        <div>
                          <strong className="font-semibold">{l.name}</strong>
                          <p className="text-[10px] text-muted-foreground mt-1">{l.seller}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-muted-foreground">{l.city}</td>
                    <td>
                      <Status status={l.status} />
                    </td>
                    <td className="font-semibold">{money(l.value)}</td>
                    <td>
                      <Link to="/leads" aria-label={`Ver ${l.name}`}>
                        <ChevronRight size={14} className="text-muted-foreground" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2 className="flex gap-2 items-center">
              <MapPin size={16} className="text-primary" />
              Radar Solar
            </h2>
            <span className="badge warm">
              <Flame size={11} />
              Em alta
            </span>
          </div>
          <div className="radar-preview">
            <ClientOnly fallback={<div className="h-[170px]" />}>
              <Suspense fallback={<div className="h-[170px]" />}>
                <SolarMap />
              </Suspense>
            </ClientOnly>
            <span className="absolute left-3 top-3 z-10 badge bg-card">
              Norte de Santa Catarina
            </span>
          </div>
          <div className="radar-caption">
            <div className="stat-icon">
              <TrendingUp size={18} />
            </div>
            <div className="flex-1">
              <strong>Garuva está no radar</strong>
              <p className="subtle text-[10px]">
                Buscas por energia solar <span className="text-success">+180%</span>
              </p>
            </div>
            <Link to="/radar" aria-label="Explorar Radar">
              <ArrowUpRight size={18} className="text-primary" />
            </Link>
          </div>
        </section>
      </div>
      <div className="dashboard-bottom">
        <section className="panel">
          <div className="panel-head">
            <h2>Próximos compromissos</h2>
            <Link to="/agenda" className="text-primary text-[11px]">
              Ver agenda <ChevronRight className="inline" size={12} />
            </Link>
          </div>
          {appointments.slice(0, 3).map((a) => (
            <div className="appointment-row" key={a.id}>
              <div className="appointment-time">
                {a.time}
                <p className="text-[9px] text-muted-foreground mt-1">
                  {a.date.endsWith("09") ? "HOJE" : "AMANHÃ"}
                </p>
              </div>
              <div className="appointment-line" />
              <div className="flex-1">
                <h3>
                  {a.type} com {a.name}
                </h3>
                <p className="subtle text-[10px] flex gap-1 items-center">
                  <MapPin size={10} />
                  {a.location}
                </p>
              </div>
              <span className="badge self-center desktop-only">{a.type}</span>
            </div>
          ))}
        </section>
        <section className="panel p-6 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-primary mb-3">
            <Sparkles size={18} />
            <span className="text-xs font-bold">SEU ASSISTENTE COMERCIAL</span>
          </div>
          <h2 className="text-lg font-semibold mb-2">Uma objeção. Uma oportunidade.</h2>
          <p className="subtle mb-5">João está em negociação e tem dúvidas sobre o investimento.</p>
          <Button variant="outline" asChild>
            <Link to="/chat">
              Abrir IA Coach
              <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>
      <div className="hint-banner">
        <Sun size={20} />
        <div>
          <strong>Mais sol, mais oportunidades.</strong>
          <span className="text-muted-foreground ml-2">
            Garuva está com alta de 180% nas buscas. Que tal começar por lá?
          </span>
        </div>
        <Link to="/radar" aria-label="Ver oportunidades" className="ml-auto">
          <ArrowRight size={17} />
        </Link>
      </div>
      {modal && <LeadModal onClose={() => setModal(false)} />}
    </Shell>
  );
}
