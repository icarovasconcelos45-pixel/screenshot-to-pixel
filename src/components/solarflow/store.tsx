import { createContext, useContext, useState, type ReactNode } from "react";
import { initialLeads, initialKits, type Lead } from "@/lib/solarflow/data";
import type { SmartProposal } from "@/lib/solarflow/smart-proposal";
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
};
const Context = createContext<Store | null>(null);
export function SolarProvider({ children }: { children: ReactNode }) {
  const [leads, setLeads] = useState(initialLeads);
  const [kits, setKits] = useState(initialKits);
  const [role, setRole] = useState("admin");
  const [proposals, setProposals] = useState<SmartProposal[]>([]);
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
