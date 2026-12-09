import { createFileRoute } from "@tanstack/react-router";
import { Leads } from "@/components/solarflow/leads";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/leads")({
  head: () =>
    pageHead(
      "Leads e pipeline",
      "Gerencie oportunidades comerciais de energia solar em Santa Catarina.",
    ),
  component: Leads,
});
