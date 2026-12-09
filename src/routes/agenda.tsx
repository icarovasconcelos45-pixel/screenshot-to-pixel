import { createFileRoute } from "@tanstack/react-router";
import { Agenda } from "@/components/solarflow/agenda";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/agenda")({
  head: () =>
    pageHead("Agenda comercial", "Organize visitas, apresentações e ligações com seus clientes."),
  component: Agenda,
});
