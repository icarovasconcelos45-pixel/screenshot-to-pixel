import { createFileRoute } from "@tanstack/react-router";
import { Chat } from "@/components/solarflow/chat";
import { pageHead } from "@/lib/solarflow/meta";
export const Route = createFileRoute("/chat")({
  head: () =>
    pageHead("WhatsApp e IA Coach", "Conversas e sugestões consultivas para vender energia solar."),
  component: Chat,
});
