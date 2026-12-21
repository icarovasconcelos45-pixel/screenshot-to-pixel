import { Heading, Shell } from "./shell";
import { useSolar } from "./store";
import { LayoutLauncher } from "./layout-builder";

export function DesignerHome() {
  const { leads } = useSolar();
  return (
    <Shell>
      <Heading title="Designer de Telhado" subtitle="Escolha o cliente para desenhar o telhado e posicionar as placas." />
      <div className="panel">
        {leads.map((lead) => (
          <div key={lead.id} className="city-row flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h3 className="truncate">{lead.name}</h3>
              <p className="subtle truncate">{lead.address}, {lead.city}</p>
            </div>
            <LayoutLauncher leadKey={lead.id} address={`${lead.address}, ${lead.city}, SC`} clientName={lead.name} label="Abrir Designer" />
          </div>
        ))}
      </div>
    </Shell>
  );
}
