import { useEffect, useState } from "react";
import { FileText, Download, MessageCircle, MapPin, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSolar } from "./store";
import { money, type Lead } from "@/lib/solarflow/data";
import {
  sampleInvoice,
  fullAddress,
  sizeSystem,
  downloadSmartProposal,
  smartProposalMessage,
  type InvoiceData,
  type SmartProposal,
} from "@/lib/solarflow/smart-proposal";

const STEPS = ["IA lendo fatura...", "extraindo 12 meses...", "localizando telhado..."];

export function SmartProposalPanel({ lead }: { lead: Lead }) {
  const { kits, setLeads, setProposals, setAppointments } = useSolar();
  const [step, setStep] = useState(-1);
  const [data, setData] = useState<InvoiceData | null>(null);
  const [roofArea, setRoofArea] = useState(40);
  const [saved, setSaved] = useState<SmartProposal | null>(null);

  useEffect(() => {
    if (step < 0 || step >= STEPS.length) return;
    const t = setTimeout(() => {
      if (step === STEPS.length - 1) {
        setData(sampleInvoice(lead.name, lead.address, lead.city, lead.bill));
        setStep(-1);
      } else setStep(step + 1);
    }, 900);
    return () => clearTimeout(t);
  }, [step, lead]);

  const size = data
    ? sizeSystem(
        data.months.map((m) => m.kwh),
        data.bill,
        kits,
      )
    : null;
  const address = data ? fullAddress(data) : "";

  function generate() {
    if (!data || !size) return;
    const p: SmartProposal = {
      id: crypto.randomUUID(),
      leadId: lead.id,
      holder: data.holder,
      address,
      average: size.average,
      power: size.power,
      modules: size.modules,
      kitName: size.kit?.name ?? "",
      price: size.price,
      savings: size.savings,
      payback: size.payback,
      area: size.area,
      date: "2026-12-09",
    };
    setProposals((prev) => [p, ...prev]);
    setLeads((prev) =>
      prev.map((l) =>
        l.id === lead.id
          ? { ...l, status: "Proposta Enviada", kwh: size.average, value: size.price }
          : l,
      ),
    );
    setAppointments((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: lead.name,
        date: "2026-12-11",
        time: "09:00",
        type: "Visita técnica",
        location: address,
        details: "Fazer visita técnica para confirmar telhado",
      },
    ]);
    setSaved(p);
    toast.success("Proposta salva, lead em Proposta Enviada e visita técnica criada");
  }

  return (
    <div className="mt-5 border-t border-border pt-5">
      <h3 className="section-title flex gap-2 items-center">
        <Sparkles size={18} className="text-primary" />
        Proposta inteligente
      </h3>
      <label className="block">
        <span className="subtle">📄 Subir Fatura de Energia (Celesc / Copel / etc)</span>
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          className="w-full mt-2"
          aria-label="Subir Fatura de Energia"
          onChange={(e) => {
            if (e.target.files?.[0]) {
              setData(null);
              setSaved(null);
              setStep(0);
            }
          }}
        />
      </label>
      {step >= 0 && (
        <p className="smart-reading text-primary font-semibold mt-3">
          {STEPS.slice(0, step + 1).join(" ")}
        </p>
      )}
      {data && size && (
        <div className="mt-4 grid gap-4">
          <div className="detail-info">
            <p>
              <span>Titular</span>
              {data.holder}
            </p>
            <p>
              <span>Endereço</span>
              {address}
            </p>
            <p>
              <span>Distribuidora</span>
              {data.utility}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {data.months.map((m) => (
              <span key={m.month} className="panel px-2 py-1">
                {m.month}: {m.kwh} kWh
              </span>
            ))}
          </div>
          <p className="font-semibold">
            Soma dos 12 meses: {size.total.toLocaleString("pt-BR")} kWh / 12 = Média de{" "}
            {size.average} kWh/mês
          </p>
          <div className="detail-info">
            <p>
              <span>Potência necessária</span>
              {size.average} / 110 = {size.required.toLocaleString("pt-BR")} kWp → Kit{" "}
              {size.power.toLocaleString("pt-BR")} kWp
            </p>
            <p>
              <span>Módulos (580W)</span>
              {size.power * 1000} / 580 = {size.modules} módulos
            </p>
            <p>
              <span>Kit do administrador</span>
              {size.kit?.name} • {money(size.price)}
            </p>
            <p>
              <span>Economia mensal</span>
              <strong className="text-success">{money(size.savings)}</strong>
            </p>
            <p>
              <span>Payback</span>
              {size.payback} meses
            </p>
          </div>
          <h3 className="section-title flex gap-2 items-center mb-0">
            <MapPin size={18} className="text-primary" />
            📍 Telhado localizado via Google Earth
          </h3>
          <iframe
            title="Mapa satélite do telhado"
            sandbox="allow-scripts allow-popups"
            className="smart-map"
            loading="lazy"
            referrerPolicy="no-referrer"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=k&z=19&output=embed`}
          />
          <div className="smart-roof" aria-label={`Layout com ${size.modules} módulos`}>
            {Array.from({ length: size.modules }, (_, i) => (
              <div key={i} className="smart-module" />
            ))}
          </div>
          <p className="subtle">
            Orientação ideal: Norte | Inclinação: 18° | Área necessária: {size.area}m²
          </p>
          {roofArea < size.area && (
            <p className="text-destructive text-sm">A área informada é menor que a necessária.</p>
          )}
          <div className="flex flex-wrap gap-3 items-end">
            <label>
              Área do telhado disponível (m²)
              <input
                type="number"
                min="0"
                value={roofArea}
                onChange={(e) => setRoofArea(Number(e.target.value))}
              />
            </label>
            <Button variant="outline" asChild>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}&basemap=satellite`}
                target="_blank"
                rel="noreferrer"
              >
                Abrir no Google Earth
              </a>
            </Button>
          </div>
          <Button onClick={generate} disabled={saved !== null}>
            <FileText />
            {saved ? "Proposta gerada" : "Gerar proposta final"}
          </Button>
          {saved && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <a
                  href={`https://wa.me/${lead.phone.replaceAll(/\D/g, "")}?text=${encodeURIComponent(smartProposalMessage(saved))}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle />
                  Enviar Proposta no WhatsApp
                </a>
              </Button>
              <Button onClick={() => downloadSmartProposal(saved)}>
                <Download />
                Baixar PDF
              </Button>
            </div>
          )}
          <p className="demo-label">
            Leitura de fatura simulada com dados de exemplo. Confirmar telhado na visita técnica.
          </p>
        </div>
      )}
    </div>
  );
}
