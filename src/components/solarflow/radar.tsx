import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { MapPin, Flame, TrendingUp, Bell, Sparkles, Copy, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cities } from "@/lib/solarflow/data";
import { Shell, Heading } from "./shell";
const SolarMap = lazy(() => import("./map"));
export function Radar() {
  const [alert, setAlert] = useState(false);
  const text =
    "🔥 Radar Solar Hoje: Garuva subiu 180% nas buscas. Ação sugerida: 20 abordagens em Garuva focando em economia.";
  return (
    <Shell>
      <Heading
        title="Radar Solar"
        subtitle="Encontre as cidades com mais oportunidades para o seu time."
      >
        <Button onClick={() => setAlert(true)}>
          <Bell />
          Gerar alerta diário
        </Button>
      </Heading>
      <div className="radar-layout">
        <section className="panel">
          <div className="panel-head">
            <h2 className="flex gap-2 items-center">
              <MapPin size={17} className="text-primary" />
              Norte de Santa Catarina
            </h2>
            <span className="badge">Últimos 7 dias</span>
          </div>
          <ClientOnly fallback={<div className="map-large" />}>
            <Suspense fallback={<div className="map-large" />}>
              <SolarMap large />
            </Suspense>
          </ClientOnly>
          <div className="p-4 flex gap-5 text-xs">
            <span className="text-destructive">● Alta procura</span>
            <span className="text-solar-orange">● Média procura</span>
            <span className="text-primary">● Baixa procura</span>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="flex gap-2">
                <Flame size={17} className="text-solar-orange" />
                Top 5 para prospectar hoje
              </h2>
              <p className="subtle mt-2">Crescimento das buscas em 7 dias</p>
            </div>
          </div>
          {cities.slice(0, 5).map((c, i) => (
            <div key={c.name} className="city-row">
              <span className="city-rank">0{i + 1}</span>
              <div className="flex-1">
                <div className="flex justify-between">
                  <h3>{c.name}</h3>
                  <strong className="text-success text-xs flex gap-1">
                    <TrendingUp size={13} />+{c.growth}%
                  </strong>
                </div>
                <p className="subtle text-[10px]">{c.reason}</p>
              </div>
            </div>
          ))}
          <div className="p-5">
            <p className="flex gap-2 text-primary text-xs font-semibold">
              <Sparkles size={16} />
              Por que Garuva está em alta?
            </p>
            <p className="subtle mt-3">
              A expansão residencial e contas de luz mais altas podem aumentar o interesse por
              energia solar. Foque em economia mensal e retorno do investimento.
            </p>
          </div>
        </section>
      </div>
      <p className="demo-label mt-4">
        DADOS FICTÍCIOS PARA DEMONSTRAÇÃO • Não representam buscas medidas em tempo real.
      </p>
      {alert && (
        <div className="modal-backdrop">
          <section className="modal max-w-lg" role="dialog" aria-label="Alerta diário">
            <div className="modal-head">
              <h2 className="font-semibold">Radar das 7h • Simulação</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Fechar alerta"
                onClick={() => setAlert(false)}
              >
                <X />
              </Button>
            </div>
            <p className="text-sm leading-7 bg-secondary rounded-md p-5">{text}</p>
            <p className="subtle mt-4">O envio automático não está conectado.</p>
            <Button
              className="mt-5"
              onClick={() =>
                navigator.clipboard
                  .writeText(text)
                  .then(() => toast.success("Alerta copiado"))
                  .catch(() => toast.error("Não foi possível copiar"))
              }
            >
              <Copy />
              Copiar alerta
            </Button>
          </section>
        </div>
      )}
    </Shell>
  );
}
