import { createFileRoute } from "@tanstack/react-router";
import { Proposals } from "@/components/solarflow/proposals";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/propostas")({
  head: () =>
    pageHead(
      "Modelos de proposta",
      "Gere propostas de energia solar com os preços da sua empresa.",
    ),
  component: Proposals,
});
