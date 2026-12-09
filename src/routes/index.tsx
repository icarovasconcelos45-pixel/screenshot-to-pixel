import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/solarflow/dashboard";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Visão geral", "Acompanhe suas vendas de energia solar, leads, radar e compromissos."),
  component: Dashboard,
});
