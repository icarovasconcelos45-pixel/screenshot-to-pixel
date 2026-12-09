import { createFileRoute } from "@tanstack/react-router";
import { Auth } from "@/components/solarflow/auth";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/auth")({
  head: () => pageHead("Entrar no SolarFlow", "Experimente os perfis comerciais do SolarFlow CRM."),
  component: Auth,
});
