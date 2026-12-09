import { createFileRoute } from "@tanstack/react-router";
import { Radar } from "@/components/solarflow/radar";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/radar")({
  head: () =>
    pageHead(
      "Radar Solar",
      "Explore cidades de Santa Catarina com oportunidades de energia solar.",
    ),
  component: Radar,
});
