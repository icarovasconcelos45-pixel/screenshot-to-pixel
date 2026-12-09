import { useState } from "react";
import {
  Send,
  Copy,
  Sparkles,
  MessageCircle,
  FileText,
  ArrowRight,
  Flame,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Shell, Heading } from "./shell";
import { useSolar } from "./store";
import { objectionReplies } from "@/lib/solarflow/data";
export function Chat() {
  const { leads, messages, setMessages, setLeads } = useSolar();
  const [selected, setSelected] = useState("1");
  const [draft, setDraft] = useState("");
  const [incoming, setIncoming] = useState("");
  const lead = leads.find((l) => l.id === selected);
  const conversation = messages.filter((m) => m.leadId === selected);
  const last = conversation.filter((m) => m.incoming).at(-1);
  const coach = objectionReplies(last?.text ?? "Vou pensar", lead?.bill ?? 620);
  function send(text: string, fromClient = false) {
    if (!text.trim()) return;
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), leadId: selected, text: text.trim(), incoming: fromClient },
    ]);
    setLeads((prev) =>
      prev.map((l) =>
        l.id === selected
          ? {
              ...l,
              status: l.status === "Novo Lead" ? "Conversando" : l.status,
              note: fromClient ? text : l.note,
            }
          : l,
      ),
    );
    if (fromClient) {
      setIncoming("");
      toast.success("Mensagem de teste recebida. Lead atualizado.");
    } else {
      setDraft("");
      toast.success("Mensagem enviada na demonstração");
    }
  }
  return (
    <Shell>
      <Heading title="WhatsApp" subtitle="Todas as suas conversas. Nenhuma oportunidade perdida.">
        <span className="badge warm">
          <MessageCircle size={12} />
          Evolution API • Simulação
        </span>
      </Heading>
      <section className="panel chat-layout">
        <aside className="chat-list">
          <div className="p-4 desktop-only">
            <h2 className="font-semibold">
              Conversas <span className="text-muted-foreground text-xs ml-2">{leads.length}</span>
            </h2>
          </div>
          {leads.map((l) => (
            <Button
              variant="ghost"
              className={`chat-contact ${selected === l.id ? "active" : ""}`}
              key={l.id}
              onClick={() => setSelected(l.id)}
            >
              <div className="avatar">
                {l.name
                  .split(" ")
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{l.name}</p>
                <p className="subtle text-[10px] mt-1 truncate">
                  {l.city} • {l.status}
                </p>
              </div>
            </Button>
          ))}
        </aside>
        <div className="chat-main">
          <div className="chat-header">
            <div className="avatar">{lead?.name.slice(0, 2)}</div>
            <div className="flex-1">
              <h2 className="text-sm font-semibold">{lead?.name}</h2>
              <p className="subtle text-[10px]">
                {lead?.phone} • {lead?.city}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                send(
                  "Pode me mandar uma foto da sua conta de luz? Assim eu consigo simular sua economia exata.",
                )
              }
            >
              <FileText />
              Pedir fatura
            </Button>
          </div>
          <div className="chat-messages">
            <span className="badge self-center text-muted-foreground">
              Hoje • Conversa demonstrativa
            </span>
            {conversation.length === 0 && (
              <p className="subtle self-center">
                Comece uma conversa com {lead?.name.split(" ")[0]}.
              </p>
            )}
            {conversation.map((m) => (
              <div key={m.id} className={`bubble ${m.incoming ? "incoming" : ""}`}>
                <p>{m.text}</p>
                <p className="text-[9px] text-muted-foreground text-right mt-1">
                  18:42 {m.incoming ? "" : "✓✓"}
                </p>
              </div>
            ))}
          </div>
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <input
              aria-label="Mensagem"
              placeholder="Escreva sua mensagem..."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button type="submit" size="icon" aria-label="Enviar mensagem" disabled={!draft.trim()}>
              <Send />
            </Button>
          </form>
          <div className="px-4 pb-3">
            <details>
              <summary className="subtle cursor-pointer">Simular mensagem recebida</summary>
              <form
                className="flex gap-2 mt-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(incoming, true);
                }}
              >
                <input
                  className="flex-1 w-0"
                  required
                  placeholder="Ex.: Achei muito caro"
                  value={incoming}
                  onChange={(e) => setIncoming(e.target.value)}
                />
                <Button
                  variant="outline"
                  size="icon"
                  type="submit"
                  aria-label="Simular recebimento"
                >
                  <Plus />
                </Button>
              </form>
            </details>
          </div>
        </div>
        <aside className="coach">
          <h2>
            <Sparkles size={20} />
            IA Coach
          </h2>
          <p className="subtle text-[10px] mt-2">Sugestões demonstrativas baseadas em regras.</p>
          <div className="flex justify-between mt-5">
            <span className="subtle">Temperatura do lead</span>
            <span className="badge warm">
              <Flame size={12} />
              {coach.score > 75 ? "Quente" : "Morno"} • {coach.score}/100
            </span>
          </div>
          <div className="mt-4 bg-secondary rounded-md p-3">
            <p className="eyebrow">OBJEÇÃO IDENTIFICADA</p>
            <p className="text-sm font-semibold mt-2">{coach.kind}</p>
          </div>
          {coach.replies.map((reply, i) => (
            <div className="coach-response" key={reply}>
              <h3 className="text-[11px] font-semibold">
                {["1. Quebra de objeção", "2. Prova e cálculo", "3. Continue a conversa"][i]}
              </h3>
              <p>{reply}</p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(reply)
                      .then(() => toast.success("Resposta copiada"))
                      .catch(() => toast.error("Não foi possível copiar"))
                  }
                >
                  <Copy />
                  Copiar
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-primary"
                  onClick={() => {
                    setDraft(reply);
                    toast.success("Resposta pronta para enviar");
                  }}
                >
                  Usar
                  <ArrowRight />
                </Button>
              </div>
            </div>
          ))}
        </aside>
      </section>
    </Shell>
  );
}
