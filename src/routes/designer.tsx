import { createFileRoute } from "@tanstack/react-router";
import { DesignerHome } from "@/components/solarflow/designer-home";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/designer")({
  head: () =>
    pageHead(
      "Designer de Telhado",
      "Desenhe o telhado do cliente sobre a imagem de satélite e posicione as placas solares.",
    ),
  component: DesignerHome,
});
