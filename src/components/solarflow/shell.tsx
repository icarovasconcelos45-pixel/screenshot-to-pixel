import { Link, useLocation } from "@tanstack/react-router";
import {
  Sun,
  LayoutDashboard,
  Users,
  MessageCircle,
  MapPinned,
  CalendarDays,
  FileText,
  PencilRuler,
  ShieldCheck,
  ChevronDown,
  Bell,
  Search,
  LogOut,
  Zap,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSolar } from "./store";
import type { ReactNode } from "react";
const navigation = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard },
  { to: "/leads", label: "Leads e pipeline", icon: Users },
  { to: "/chat", label: "WhatsApp", icon: MessageCircle },
  { to: "/radar", label: "Radar Solar", icon: MapPinned },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/propostas", label: "Propostas", icon: FileText },
  { to: "/designer", label: "Designer de Telhado", icon: PencilRuler },
];
export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Sun size={30} strokeWidth={2.4} />
      </span>
      <span>
        Solar<span className="text-primary">Flow</span>
        <span className="ml-1 text-[9px] text-muted-foreground">CRM</span>
      </span>
    </div>
  );
}
export function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { role } = useSolar();
  const active = (to: string) => pathname === to;
  return (
    <>
      <aside className="app-sidebar">
        <Brand />
        <p className="nav-label">ESPAÇO DE TRABALHO</p>
        <nav>
          {navigation.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={`nav-item ${active(to) ? "active" : ""}`}>
              <Icon size={18} />
              {label}
              {to === "/chat" && <span className="nav-badge">3</span>}
              {to === "/radar" && <span className="ml-auto text-primary text-[9px]">NOVO</span>}
            </Link>
          ))}
        </nav>
        {role === "admin" && (
          <>
            <p className="nav-label">GESTÃO</p>
            <Link to="/admin" className={`nav-item ${active("/admin") ? "active" : ""}`}>
              <ShieldCheck size={18} />
              Painel do administrador
            </Link>
          </>
        )}
        <div className="mt-auto">
          <div className="mx-2 mb-6 rounded-md border border-border bg-secondary p-4">
            <Zap size={19} className="text-primary mb-2" />
            <p className="text-xs font-semibold">Sua próxima venda começa aqui.</p>
            <p className="subtle mt-2">Energia para ir mais longe.</p>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground"
            onClick={() => window.open("https://wa.me/", "_blank", "noopener,noreferrer")}
          >
            <HelpCircle />
            Central de ajuda
          </Button>
          <Link to="/auth" className="nav-item">
            <LogOut size={17} />
            Trocar perfil de teste
          </Link>
          <p className="demo-label px-3 pt-2">AMBIENTE DE DEMONSTRAÇÃO</p>
        </div>
      </aside>
      <main className="app-main">
        <header className="topbar">
          <div className="workspace">
            <div className="avatar rounded-md">
              <Sun size={20} />
            </div>
            <div>
              <strong className="text-sm">Solar Energia SC</strong>
              <p className="text-[10px] text-muted-foreground mt-1">Seu espaço de trabalho</p>
            </div>
            <ChevronDown size={14} className="text-muted-foreground" />
          </div>
          <div className="flex items-center gap-5">
            <Link
              to="/leads"
              aria-label="Buscar leads"
              className="text-muted-foreground desktop-only"
            >
              <Search size={18} />
            </Link>
            <Link
              to="/agenda"
              aria-label="Próximos compromissos"
              className="relative text-muted-foreground"
            >
              <Bell size={19} />
              <span className="absolute -top-1 -right-1 h-1.5 w-1.5 rounded-full bg-primary" />
            </Link>
            <span className="h-7 w-px bg-border" />
            <div className="person">
              <div className="avatar">{role === "admin" ? "IV" : "LA"}</div>
              <div className="desktop-only">
                <strong className="text-xs">
                  {role === "admin" ? "Ícaro Vasconcelos" : "Lucas Almeida"}
                </strong>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {role === "admin" ? "Administrador" : "Vendedor"}
                </p>
              </div>
              <Link to="/auth" aria-label="Trocar perfil">
                <ChevronDown size={14} />
              </Link>
            </div>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
      <nav className="mobile-nav">
        {navigation.slice(0, 5).map(({ to, label, icon: Icon }, i) => (
          <Link key={to} to={to} className={active(to) ? "active" : ""}>
            <Icon size={22} />
            {["Início", "Leads", "Chat", "Radar", "Agenda"][i] ?? label}
          </Link>
        ))}
      </nav>
    </>
  );
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p className="subtle">{subtitle}</p>
      </div>
      <div className="flex gap-10 items-center">{children}</div>
    </div>
  );
}
