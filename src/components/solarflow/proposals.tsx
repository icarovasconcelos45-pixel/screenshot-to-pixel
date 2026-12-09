import { useState } from "react";
import { Download, Check, Palette, Sun, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Shell, Heading } from "./shell";
import { useSolar } from "./store";
import { downloadProposal } from "@/lib/solarflow/proposal";
import { money } from "@/lib/solarflow/data";
import { downloadSmartProposal, smartProposalMessage } from "@/lib/solarflow/smart-proposal";
export function Proposals() {
  const { leads, kits, role, proposals } = useSolar();
  const [selected, setSelected] = useState("Moderno");
  const [leadId, setLeadId] = useState("1");
  const [company, setCompany] = useState("Solar Energia SC");
  const [brand, setBrand] = useState(false);
  const [logo, setLogo] = useState("");
  return (
    <Shell>
      <Heading title="Modelos de proposta" subtitle="A energia da sua marca em cada proposta.">
        {role === "admin" && (
          <Button variant="outline" onClick={() => setBrand(!brand)}>
            <Palette />
            Identidade da empresa
          </Button>
        )}
      </Heading>
      <div className="filters">
        <select
          aria-label="Cliente da proposta"
          value={leadId}
          onChange={(e) => setLeadId(e.target.value)}
        >
          {leads.map((l) => (
            <option value={l.id} key={l.id}>
              {l.name} • {l.city}
            </option>
          ))}
        </select>
        <Button
          onClick={() => {
            const lead = leads.find((l) => l.id === leadId);
            const kit = kits.find((k) => k.power >= (lead?.kwh ?? 0) / 130) ?? kits.at(-1);
            if (lead && kit) {
              downloadProposal(lead, kit, selected, company);
              toast.success("PDF gerado com os preços atuais");
            }
          }}
        >
          <Download />
          Gerar proposta PDF
        </Button>
      </div>
      <div className="template-grid">
        {["Moderno", "Clássico", "Minimalista"].map((t, i) => (
          <section className={`panel ${selected === t ? "border-primary" : ""}`} key={t}>
            <div className="template-preview">
              <div className="paper">
                <Sun size={23} />
                <strong className="text-xs">{company}</strong>
                <span className="text-[8px]">PROPOSTA DE ENERGIA SOLAR</span>
                <div
                  className={`paper-block ${i === 1 ? "bg-solar-orange" : i === 2 ? "bg-secondary" : ""}`}
                />
                <strong className="text-[11px]">Sua casa. Sua energia.</strong>
                <div className="paper-line" />
                <div className="paper-line" />
                <div className="paper-line" />
              </div>
            </div>
            <div className="template-details">
              <div className="flex justify-between">
                <h2>{t}</h2>
                {selected === t && <Check size={17} className="text-primary" />}
              </div>
              <p className="subtle mb-4">
                {
                  [
                    "Visual marcante e foco na economia.",
                    "Elegância e confiança em cada detalhe.",
                    "Só o essencial, com clareza.",
                  ][i]
                }
              </p>
              <Button
                variant={selected === t ? "default" : "outline"}
                className="w-full"
                onClick={() => setSelected(t)}
              >
                {selected === t ? "Selecionado" : "Usar modelo"}
              </Button>
            </div>
          </section>
        ))}
      </div>
      <section className="mt-8">
        <h2 className="text-lg font-semibold mb-3">Propostas geradas</h2>
        {proposals.length === 0 ? (
          <p className="subtle">
            Nenhuma proposta inteligente ainda. Suba uma fatura na ficha do lead.
          </p>
        ) : (
          <div className="grid gap-3">
            {proposals.map((p) => {
              const phone = leads.find((l) => l.id === p.leadId)?.phone ?? "";
              return (
                <div className="panel flex flex-wrap items-center justify-between gap-3" key={p.id}>
                  <div className="min-w-0">
                    <strong>{p.holder}</strong>
                    <p className="subtle">
                      {p.power.toLocaleString("pt-BR")} kWp • {p.modules} módulos • {money(p.price)}{" "}
                      • payback {p.payback} meses
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <a
                        href={`https://wa.me/${phone.replaceAll(/\D/g, "")}?text=${encodeURIComponent(smartProposalMessage(p))}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WhatsApp
                      </a>
                    </Button>
                    <Button size="sm" onClick={() => downloadSmartProposal(p, company)}>
                      <Download />
                      PDF
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      {brand && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-5">Identidade da empresa</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Identidade salva nesta sessão");
            }}
          >
            <div className="form-grid">
              <label>
                Nome da empresa
                <input value={company} onChange={(e) => setCompany(e.target.value)} required />
              </label>
              <label>
                CNPJ
                <input placeholder="00.000.000/0001-00" />
              </label>
              <label>
                Telefone
                <input placeholder="(47) 99999-9999" />
              </label>
              <label>
                Instagram
                <input placeholder="@suaempresa" />
              </label>
              <label>
                Cor primária
                <input type="color" defaultValue="#FFC400" />
              </label>
              <label>
                Cor secundária
                <input type="color" defaultValue="#FF7A00" />
              </label>
              <label>
                Logo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogo(e.target.files?.[0]?.name ?? "")}
                />
                {logo && <span>{logo}</span>}
              </label>
            </div>
            <Button type="submit" className="mt-5">
              <Save />
              Salvar identidade
            </Button>
          </form>
        </section>
      )}
      <p className="demo-label mt-5">
        PROPOSTAS DEMONSTRATIVAS • Estimativas não substituem projeto técnico. Logos e fotos ainda
        não são incorporados ao PDF.
      </p>
    </Shell>
  );
}
