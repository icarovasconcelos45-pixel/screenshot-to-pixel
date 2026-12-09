import { createFileRoute } from "@tanstack/react-router";
import { Admin } from "@/components/solarflow/admin";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/admin")({
  head: () =>
    pageHead("Painel do administrador", "Gerencie equipe, equipamentos e precificação solar."),
  component: Admin,
});
