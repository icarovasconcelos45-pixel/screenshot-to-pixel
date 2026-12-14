import { createFileRoute } from "@tanstack/react-router";
import { Proposals } from "@/components/solarflow/proposals";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/propostas")({
  validateSearch: (search): { lead?: string } =>
    typeof search["lead"] === "string" ? { lead: search["lead"] } : {},
  head: () =>
    pageHead(
      "Editor de propostas",
      "Crie modelos e propostas solares editáveis em oito páginas, com fotos, gráficos e PDF.",
    ),
  component: ProposalsRoute,
});

function ProposalsRoute() {
  const search = Route.useSearch();
  return <Proposals {...(search.lead ? { initialLeadId: search.lead } : {})} />;
}
