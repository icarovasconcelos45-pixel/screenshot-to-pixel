import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { SolarLayout } from "@/lib/solarflow/layout-builder";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { initialLeads, initialKits, type Lead } from "@/lib/solarflow/data";
import type { SmartProposal } from "@/lib/solarflow/smart-proposal";
import { parseStoredProposalDocuments, type ProposalDocument } from "@/lib/solarflow/proposal-document";

const TEMPLATES_KEY = "solarflow.proposal-templates.v1";
const DOCUMENTS_KEY = "solarflow.proposal-documents.v1";
type Appointment = {
  id: string;
  name: string;
  date: string;
  time: string;
  type: string;
  location: string;
  details: string;
};
type Message = { id: string; leadId: string; text: string; incoming: boolean };
type Store = {
  accountId: string | null;
  layoutDraft: SolarLayout | null;
  setLayoutDraft: React.Dispatch<React.SetStateAction<SolarLayout | null>>;
  invoicePowerByLead: Record<string, number | undefined>;
  setInvoicePowerByLead: React.Dispatch<React.SetStateAction<Record<string, number | undefined>>>;
  proposals: SmartProposal[];
  setProposals: React.Dispatch<React.SetStateAction<SmartProposal[]>>;
  leads: Lead[];
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>;
  kits: typeof initialKits;
  setKits: React.Dispatch<React.SetStateAction<typeof initialKits>>;
  role: string;
  setRole: React.Dispatch<React.SetStateAction<string>>;
  appointments: Appointment[];
  setAppointments: React.Dispatch<React.SetStateAction<Appointment[]>>;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  proposalTemplates: ProposalDocument[];
  proposalDocuments: ProposalDocument[];
  saveProposalTemplate: (document: ProposalDocument) => boolean;
  saveProposalDocument: (document: ProposalDocument) => boolean;
};
function storeDocuments(key: string, documents: ProposalDocument[]) {
  try {
    localStorage.setItem(key, JSON.stringify(documents));
    return true;
  } catch {
    return false;
  }
}
const Context = createContext<Store | null>(null);
export function SolarProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [accountId, setAccountId] = useState<string | null>(null);
  const [layoutDraft, setLayoutDraft] = useState<SolarLayout | null>(null);
  const [invoicePowerByLead, setInvoicePowerByLead] = useState<Record<string, number | undefined>>({});
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION" && event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setAccountId(session?.user.id ?? null);
      if (event === "SIGNED_OUT") { setLayoutDraft(null); setInvoicePowerByLead({}); queryClient.clear(); }
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);
  const [leads, setLeads] = useState(initialLeads);
  const [kits, setKits] = useState(initialKits);
  const [role, setRole] = useState("admin");
  const [proposals, setProposals] = useState<SmartProposal[]>([]);
  const [proposalTemplates, setProposalTemplates] = useState<ProposalDocument[]>([]);
  const [proposalDocuments, setProposalDocuments] = useState<ProposalDocument[]>([]);
  useEffect(() => {
    setProposalTemplates(parseStoredProposalDocuments(localStorage.getItem(TEMPLATES_KEY)));
    setProposalDocuments(parseStoredProposalDocuments(localStorage.getItem(DOCUMENTS_KEY)));
  }, []);
  function saveProposalTemplate(document: ProposalDocument) {
    const next = [...proposalTemplates.filter((item) => item.id !== document.id), document];
    setProposalTemplates(next);
    return storeDocuments(TEMPLATES_KEY, next);
  }
  function saveProposalDocument(document: ProposalDocument) {
    const next = [...proposalDocuments.filter((item) => item.id !== document.id), document];
    setProposalDocuments(next);
    return storeDocuments(DOCUMENTS_KEY, next);
  }
  const [appointments, setAppointments] = useState<Appointment[]>([
    {
      id: "1",
      name: "João da Silva",
      date: "2026-12-09",
      time: "19:15",
      type: "Apresentação",
      location: "Rua São João, 120 • Garuva",
      details: "550 kWh • Proposta R$ 28.500 • Objeção: preço",
    },
    {
      id: "2",
      name: "Roberto Martins",
      date: "2026-12-10",
      time: "10:00",
      type: "Visita técnica",
      location: "São Francisco do Sul",
      details: "Avaliar telhado e estrutura",
    },
    {
      id: "3",
      name: "Ana Paula Ribeiro",
      date: "2026-12-10",
      time: "14:30",
      type: "Ligação",
      location: "Joinville",
      details: "Retorno da proposta",
    },
  ]);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      leadId: "1",
      text: "Olá João! Tudo bem? Conseguiu olhar a proposta que te enviei?",
      incoming: false,
    },
    {
      id: "2",
      leadId: "1",
      text: "Oi Lucas! Olhei sim, gostei bastante. Mas achei um pouco caro. Vocês fazem financiamento?",
      incoming: true,
    },
  ]);
  return (
    <Context.Provider
      value={{
        accountId,
        layoutDraft,
        setLayoutDraft,
        invoicePowerByLead,
        setInvoicePowerByLead,
        leads,
        setLeads,
        proposals,
        setProposals,
        kits,
        setKits,
        role,
        setRole,
        appointments,
        setAppointments,
        messages,
        setMessages,
        proposalTemplates,
        proposalDocuments,
        saveProposalTemplate,
        saveProposalDocument,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useSolar() {
  const store = useContext(Context);
  if (!store) throw new Error("SolarProvider required");
  return store;
}
