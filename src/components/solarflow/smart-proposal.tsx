import { useEffect, useState } from "react";
import { FileText, Download, MessageCircle, MapPin, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSolar } from "./store";
import { money, type Lead } from "@/lib/solarflow/data";
import {
  fullAddress,
  sizeSystem,
  quoteSystem,
  downloadSmartProposal,
  smartProposalMessage,
  type InvoiceData,
  type SmartProposal,
} from "@/lib/solarflow/smart-proposal";
import { extractInvoiceWithAi } from "@/lib/solarflow/invoice.functions";
import { invoiceFileToBase64 } from "@/lib/solarflow/invoice";
import { canReadInvoice } from "@/lib/solarflow/form";
import { LayoutLauncher } from "./layout-builder";
import { layoutSummary, type SolarLayout } from "@/lib/solarflow/layout-builder";

const STEPS = [
  "IA lendo fatura...",
  "extraindo consumo mensal...",
  "organizando dados da proposta...",
];

export function SmartProposalPanel({ lead }: { lead: Lead }) {
  const { kits, setLeads, setProposals, setAppointments, setInvoicePowerByLead } = useSolar();
  const [consent, setConsent] = useState(false);
  const [reading, setReading] = useState(false);
  const [step, setStep] = useState(0);
  const [data, setData] = useState<InvoiceData | null>(null);
  const [roofArea, setRoofArea] = useState(40);
  const [saved, setSaved] = useState<SmartProposal | null>(null);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [roofLayout, setRoofLayout] = useState<SolarLayout | null>(null);

  const size = data
    ? sizeSystem(
        data.months.map((m) => m.kwh),
        data.bill,
        kits,
      )
    : null;
  const address = data ? fullAddress(data) : "";
  const invoicePower = data && data.months.length > 0 && data.months.every((month) => month.kwh > 0) ? size?.power : undefined;
  useEffect(() => {
    if (data) setInvoicePowerByLead((current) => ({ ...current, [lead.id]: invoicePower }));
  }, [data, invoicePower, lead.id, setInvoicePowerByLead]);

  function updateField<K extends keyof InvoiceData>(key: K, value: InvoiceData[K]) {
    setData((current) => (current ? { ...current, [key]: value } : current));
    setSaved(null);
  }

  async function uploadInvoice(file: File) {
    if (!canReadInvoice(consent, file.name)) {
      toast.error("Confirme a autorização do cliente antes de enviar a fatura");
      return;
    }

    setData(null);
    setInvoicePowerByLead((current) => ({ ...current, [lead.id]: undefined }));
    setSaved(null);
    setError("");
    setFileName(file.name);
    setReading(true);
    setStep(0);
    const timer = window.setInterval(() => {
      setStep((current) => Math.min(current + 1, STEPS.length - 1));
    }, 1400);

    try {
      const fileData = await invoiceFileToBase64(file);
      const result = await extractInvoiceWithAi({
        data: { fileName: file.name, fileType: file.type, fileData },
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setData(result.data);
      toast.success("Fatura lida pela IA. Revise os dados antes de gerar a proposta.");
    } catch (cause) {
      console.error(cause);
      setError(cause instanceof Error ? cause.message : "Não foi possível ler esta fatura.");
    } finally {
      window.clearInterval(timer);
      setReading(false);
    }
  }

  function generate() {
    if (!data || !size) return;
    if (
      !data.holder ||
      !data.street ||
      !data.city ||
      data.bill <= 0 ||
      data.months.some((month) => month.kwh <= 0)
    ) {
      toast.error("Complete titular, endereço, valor da conta e consumos antes de gerar");
      return;
    }
    const roofImage = roofLayout?.image2d ?? "";
    const drawn = roofLayout ? layoutSummary(roofLayout) : null;
    const quote = drawn ? quoteSystem(drawn.power, size.savings, kits) : size;
    const p: SmartProposal = {
      id: crypto.randomUUID(),
      leadId: lead.id,
      holder: data.holder,
      address,
      average: size.average,
      monthCount: data.months.length,
      power: drawn?.power ?? size.power,
      modules: roofLayout?.panels.length ?? size.modules,
      moduleWatts: roofLayout?.moduleWatts ?? 580,
      kitName: quote.kit?.name ?? "",
      price: quote.price,
      savings: size.savings,
      payback: quote.payback,
      area: drawn?.occupied ?? size.area,
      date: "2026-12-09",
      ...(roofImage ? { roofImage } : {}),
    };
    setProposals((prev) => [p, ...prev]);
    setLeads((prev) =>
      prev.map((l) =>
        l.id === lead.id
          ? { ...l, status: "Proposta Enviada", kwh: size.average, value: quote.price }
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
        Proposta inteligente com IA
      </h3>
      <label className="invoice-consent">
        <input
          type="checkbox"
          checked={consent}
          disabled={reading}
          onChange={(e) => setConsent(e.target.checked)}
        />
        Cliente autorizou o uso dos dados da fatura para gerar a proposta?
      </label>
      <label className="block">
        <span className="subtle">📄 Subir fatura de energia (JPG, PNG ou PDF, até 8 MB)</span>
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          className="w-full mt-2"
          aria-label="Subir Fatura de Energia"
          disabled={!consent || reading}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) await uploadInvoice(file);
          }}
        />
      </label>
      {fileName && <p className="subtle mt-2">Arquivo: {fileName}</p>}
      {reading && (
        <p className="smart-reading text-primary font-semibold mt-3" aria-live="polite">
          {STEPS[step] ?? STEPS[0]}
        </p>
      )}
      {error && (
        <p className="text-destructive text-sm mt-3" role="alert">
          {error}
        </p>
      )}
      {data && size && (
        <div className="mt-4 grid gap-4">
          <p className="subtle">Confira e corrija os dados identificados pela IA.</p>
          <div className="form-grid">
            <label>
              Titular
              <input value={data.holder} onChange={(e) => updateField("holder", e.target.value)} />
            </label>
            <label>
              Distribuidora
              <input
                value={data.utility}
                onChange={(e) => updateField("utility", e.target.value)}
              />
            </label>
            <label>
              Rua
              <input value={data.street} onChange={(e) => updateField("street", e.target.value)} />
            </label>
            <label>
              Número
              <input value={data.number} onChange={(e) => updateField("number", e.target.value)} />
            </label>
            <label>
              Bairro
              <input
                value={data.district}
                onChange={(e) => updateField("district", e.target.value)}
              />
            </label>
            <label>
              Cidade
              <input value={data.city} onChange={(e) => updateField("city", e.target.value)} />
            </label>
            <label>
              UF
              <input
                value={data.state}
                maxLength={2}
                onChange={(e) => updateField("state", e.target.value.toUpperCase())}
              />
            </label>
            <label>
              CEP
              <input value={data.cep} onChange={(e) => updateField("cep", e.target.value)} />
            </label>
            <label>
              Valor da fatura atual (R$)
              <input
                type="number"
                min="0"
                step="0.01"
                value={data.bill}
                onChange={(e) => updateField("bill", Number(e.target.value))}
              />
            </label>
          </div>
          <h4 className="font-semibold">Consumo mensal identificado (kWh)</h4>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {data.months.map((month, index) => (
              <label key={`${month.month}-${index}`} className="panel px-2 py-2">
                {month.month}
                <input
                  aria-label={`Consumo de ${month.month}`}
                  type="number"
                  min="0"
                  step="1"
                  value={month.kwh}
                  onChange={(e) => {
                    const kwh = Number(e.target.value);
                    setData((current) =>
                      current
                        ? {
                            ...current,
                            months: current.months.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, kwh } : item,
                            ),
                          }
                        : current,
                    );
                    setSaved(null);
                  }}
                />
              </label>
            ))}
          </div>
          <p className="font-semibold">
            Soma de {data.months.length} meses: {size.total.toLocaleString("pt-BR")} kWh /{" "}
            {data.months.length} = Média de {size.average} kWh/mês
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
            Designer de Telhado
          </h3>
          <div className="designer-entry">
            {roofLayout?.image2d ? (
              <img src={roofLayout.image2d} alt="Placas posicionadas sobre o telhado do cliente" width={1000} height={600} />
            ) : (
              <p className="subtle">Desenhe o telhado sobre a imagem de satélite e posicione as placas. A imagem entra na proposta.</p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <LayoutLauncher
                leadKey={lead.id}
                address={address}
                clientName={data.holder || lead.name}
                initialModuleWatts={580}
                label={roofLayout ? "Editar no Designer" : "Abrir Designer de Telhado"}
                onLayout={(layout) => { setRoofLayout(layout); setSaved(null); }}
              />
              {roofLayout && <span className="subtle">{roofLayout.panels.length} módulos posicionados</span>}
            </div>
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
            Leitura feita por IA. Revise os dados e confirme o telhado na visita técnica.
          </p>
        </div>
      )}
    </div>
  );
}
