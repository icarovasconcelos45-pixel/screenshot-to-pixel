import { formText } from "@/lib/solarflow/form";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Users,
  Package,
  SlidersHorizontal,
  FileText,
  BarChart3,
  Plus,
  Pencil,
  X,
  ShieldCheck,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSolar } from "./store";
import { Shell, Heading } from "./shell";
import { sellers, money, finalPrice, initialKits } from "@/lib/solarflow/data";
export function Admin() {
  const { role, kits, setKits, leads } = useSolar();
  const [tab, setTab] = useState("Equipe");
  const [team, setTeam] = useState(
    sellers.map((name, i) => ({
      name,
      email: ["lucas", "mariana", "pedro"][i] + "@solarenergia.com.br",
      phone: "(47) 99912-3456",
      goal: 50000,
      active: true,
    })),
  );
  const [edit, setEdit] = useState<(typeof initialKits)[number]>();
  const [history, setHistory] = useState<string[]>([]);
  const [add, setAdd] = useState(false);
  const [equipment, setEquipment] = useState([
    { name: "Placa Solar 580W", supplier: "Canadian Solar", cost: 650, price: 850 },
    { name: "Inversor 5kW", supplier: "Growatt", cost: 3200, price: 4500 },
    { name: "Microinversor", supplier: "Hoymiles", cost: 1800, price: 2500 },
    { name: "Estrutura em alumínio", supplier: "Solar Group", cost: 900, price: 1300 },
  ]);
  if (role !== "admin")
    return (
      <Shell>
        <div className="empty">
          <ShieldCheck size={40} className="mx-auto mb-5" />
          <h1 className="text-xl">Área exclusiva do administrador</h1>
          <p className="subtle mt-3">Seu perfil de teste é Vendedor.</p>
          <Button asChild className="mt-5">
            <Link to="/">Voltar ao início</Link>
          </Button>
        </div>
      </Shell>
    );
  return (
    <Shell>
      <Heading
        title="Painel do administrador"
        subtitle="Seu time, seus preços, seu negócio. Tudo sob controle."
      >
        <span className="badge">
          <ShieldCheck size={13} />
          Administrador • Demo
        </span>
      </Heading>
      <div className="tabs-line">
        {[
          { name: "Equipe", icon: Users },
          { name: "Kits e equipamentos", icon: Package },
          { name: "Precificação", icon: SlidersHorizontal },
          { name: "Modelos de proposta", icon: FileText },
          { name: "Relatórios", icon: BarChart3 },
        ].map((t) => (
          <Button
            key={t.name}
            variant={tab === t.name ? "default" : "outline"}
            onClick={() => setTab(t.name)}
          >
            <t.icon />
            {t.name}
          </Button>
        ))}
      </div>
      {tab === "Equipe" && (
        <section className="panel">
          <div className="panel-head">
            <h2>Equipe comercial</h2>
            <Button size="sm" onClick={() => setAdd(true)}>
              <Plus />
              Vendedor
            </Button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vendedor</th>
                  <th>Leads</th>
                  <th>Propostas</th>
                  <th>Vendas</th>
                  <th>Meta mensal</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {team.map((s, i) => (
                  <tr key={s.email}>
                    <td>
                      <div className="person">
                        <div className="avatar">
                          {s.name
                            .split(" ")
                            .map((x) => x[0])
                            .join("")}
                        </div>
                        <div>
                          <strong>{s.name}</strong>
                          <p className="subtle text-[10px]">{s.email}</p>
                          <p className="subtle text-[10px]">{s.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td>{leads.filter((l) => l.seller === s.name).length}</td>
                    <td>
                      {
                        leads.filter(
                          (l) =>
                            l.seller === s.name &&
                            ["Proposta Enviada", "Negociação", "Fechado"].includes(l.status),
                        ).length
                      }
                    </td>
                    <td>
                      {leads.filter((l) => l.seller === s.name && l.status === "Fechado").length}
                    </td>
                    <td>{money(s.goal)}</td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={s.active ? "text-success" : "text-muted-foreground"}
                        onClick={() => {
                          setTeam((prev) =>
                            prev.map((x, j) => (j === i ? { ...x, active: !x.active } : x)),
                          );
                          toast.success(
                            s.active ? "Vendedor desativado na demonstração" : "Vendedor ativado",
                          );
                        }}
                      >
                        {s.active ? "Ativo" : "Inativo"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-5 border-t border-border">
            <label>
              Visibilidade dos leads
              <select onChange={() => toast.success("Preferência de demonstração atualizada")}>
                <option>Todos veem todos</option>
                <option>Cada vendedor vê só os seus</option>
              </select>
            </label>
            <p className="demo-label mt-2">
              Configuração demonstrativa; não altera permissões reais.
            </p>
          </div>
        </section>
      )}
      {tab === "Kits e equipamentos" && (
        <>
          <section className="panel">
            <div className="panel-head">
              <h2>Kits solares</h2>
              <span className="subtle">Preços compartilhados nesta sessão</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Kit</th>
                    <th>Potência / Placas</th>
                    <th>Custo</th>
                    <th>Venda</th>
                    <th>Margem / Comissão</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {kits.map((k) => (
                    <tr key={k.id}>
                      <td>
                        <strong>{k.name}</strong>
                        <p className="subtle text-[10px]">Placa 580W • Inversor {k.power}kW</p>
                      </td>
                      <td>
                        {k.power} kWp / {k.panels}
                      </td>
                      <td>{money(k.cost)}</td>
                      <td className="text-primary font-semibold">{money(k.price)}</td>
                      <td>
                        {k.margin}% / {k.commission}%
                      </td>
                      <td>
                        <Button variant="outline" size="sm" onClick={() => setEdit(k)}>
                          <Pencil />
                          Editar preço
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="panel mt-6">
            <div className="panel-head">
              <h2>Equipamentos avulsos</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Equipamento</th>
                    <th>Fornecedor</th>
                    <th>Custo</th>
                    <th>Preço de venda</th>
                  </tr>
                </thead>
                <tbody>
                  {equipment.map((eq, i) => (
                    <tr key={eq.name}>
                      <td>{eq.name}</td>
                      <td>{eq.supplier}</td>
                      <td>{money(eq.cost)}</td>
                      <td>
                        <input
                          aria-label={`Preço de ${eq.name}`}
                          type="number"
                          min="0"
                          className="w-28"
                          value={eq.price}
                          onChange={(e) =>
                            setEquipment((prev) =>
                              prev.map((x, j) =>
                                j === i ? { ...x, price: Number(e.target.value) } : x,
                              ),
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      {tab === "Precificação" && (
        <section>
          <h2 className="text-lg font-semibold mb-4">Precificação inteligente</h2>
          <div className="stat-grid">
            {kits.map((k) => (
              <div className="panel p-5" key={k.id}>
                <h3 className="font-semibold mb-4">{k.name}</h3>
                <p className="subtle">
                  Custo {money(k.cost)} + mão de obra {money(k.labor)}
                  <br />
                  Margem {k.margin}% + comissão {k.commission}%
                </p>
                <strong className="block text-xl text-primary my-4">
                  {money(finalPrice(k.cost, k.labor, k.margin, k.commission))}
                </strong>
                <Button variant="outline" onClick={() => setEdit(k)}>
                  <Pencil />
                  Ajustar valores
                </Button>
              </div>
            ))}
          </div>
          <div className="form-grid">
            <label>
              Desconto máximo do vendedor (%)
              <input type="number" min="0" max="100" defaultValue="5" />
            </label>
            <label>
              Validade da proposta (dias)
              <input type="number" min="1" defaultValue="7" />
            </label>
          </div>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => toast.success("Configuração demonstrativa salva")}
          >
            Salvar regras de teste
          </Button>
          <h3 className="section-title">Histórico de alterações</h3>
          {history.length ? (
            history.map((h) => (
              <p key={h} className="subtle border-b border-border py-3">
                {h}
              </p>
            ))
          ) : (
            <p className="subtle">Nenhuma alteração nesta sessão.</p>
          )}
        </section>
      )}
      {tab === "Modelos de proposta" && (
        <div className="py-10">
          <h2 className="text-xl font-semibold mb-3">A identidade da sua empresa</h2>
          <p className="subtle mb-5">Moderno, Clássico e Minimalista.</p>
          <Button asChild>
            <Link to="/propostas">
              <FileText />
              Abrir modelos de proposta
            </Link>
          </Button>
        </div>
      )}
      {tab === "Relatórios" && (
        <>
          <div className="stat-grid">
            {[
              {
                label: "Faturamento do mês",
                value: money(
                  leads.filter((l) => l.status === "Fechado").reduce((sum, l) => sum + l.value, 0),
                ),
              },
              {
                label: "Leads ativos",
                value: leads.filter((l) => !["Perdido", "Fechado"].includes(l.status)).length,
              },
              { label: "Cidade mais quente", value: "Garuva" },
              { label: "Kit em destaque", value: "Kit 6kWp" },
            ].map((s) => (
              <div key={s.label} className="panel stat">
                <p className="subtle">{s.label}</p>
                <strong>{s.value}</strong>
              </div>
            ))}
          </div>
          <section className="panel p-6">
            <h2 className="font-semibold mb-5">Conversão por vendedor</h2>
            {sellers.map((s) => {
              const count = leads.filter((l) => l.seller === s).length;
              const won = leads.filter((l) => l.seller === s && l.status === "Fechado").length;
              return (
                <div key={s} className="flex justify-between border-b border-border py-4 text-sm">
                  <span>{s}</span>
                  <strong>
                    {count} leads • {won} vendas • {count ? Math.round((won / count) * 100) : 0}%
                  </strong>
                </div>
              );
            })}
          </section>
        </>
      )}
      {edit && (
        <div className="modal-backdrop">
          <section className="modal max-w-lg" role="dialog" aria-label="Editar preço do kit">
            <div className="modal-head">
              <h2 className="font-semibold">{edit.name}</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Fechar edição"
                onClick={() => setEdit(undefined)}
              >
                <X />
              </Button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                const next = {
                  ...edit,
                  cost: Number(d.get("cost")),
                  labor: Number(d.get("labor")),
                  margin: Number(d.get("margin")),
                  commission: Number(d.get("commission")),
                  price: Number(d.get("price")),
                };
                setKits((prev) => prev.map((k) => (k.id === edit.id ? next : k)));
                setHistory((prev) => [
                  `Admin Ícaro alterou ${edit.name} de ${money(edit.price)} para ${money(next.price)} em 09/12/2026`,
                  ...prev,
                ]);
                setEdit(undefined);
                toast.success("Preço atualizado. As propostas já usam o novo valor nesta sessão.");
              }}
            >
              <div className="form-grid">
                <label>
                  Custo do kit
                  <input type="number" min="0" name="cost" defaultValue={edit.cost} required />
                </label>
                <label>
                  Mão de obra
                  <input type="number" min="0" name="labor" defaultValue={edit.labor} required />
                </label>
                <label>
                  Margem (%)
                  <input type="number" min="0" name="margin" defaultValue={edit.margin} required />
                </label>
                <label>
                  Comissão (%)
                  <input
                    type="number"
                    min="0"
                    name="commission"
                    defaultValue={edit.commission}
                    required
                  />
                </label>
                <label>
                  Preço de venda
                  <input type="number" min="0" name="price" defaultValue={edit.price} required />
                </label>
              </div>
              <Button className="mt-5" type="submit">
                <Save />
                Salvar preço
              </Button>
            </form>
          </section>
        </div>
      )}
      {add && (
        <div className="modal-backdrop">
          <section className="modal max-w-lg" role="dialog" aria-label="Novo vendedor">
            <div className="modal-head">
              <h2>Novo vendedor</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Fechar vendedor"
                onClick={() => setAdd(false)}
              >
                <X />
              </Button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                setTeam((prev) => [
                  ...prev,
                  {
                    name: formText(d, "name"),
                    email: formText(d, "email"),
                    phone: formText(d, "phone"),
                    goal: Number(d.get("goal")),
                    active: true,
                  },
                ]);
                setAdd(false);
                toast.success("Vendedor adicionado à demonstração");
              }}
            >
              <div className="form-grid">
                <label>
                  Nome
                  <input required name="name" />
                </label>
                <label>
                  Email
                  <input required type="email" name="email" />
                </label>
                <label>
                  WhatsApp
                  <input required name="phone" />
                </label>
                <label>
                  Meta mensal (R$)
                  <input required type="number" min="0" name="goal" defaultValue="50000" />
                </label>
              </div>
              <Button className="mt-5" type="submit">
                Adicionar vendedor
              </Button>
            </form>
          </section>
        </div>
      )}
    </Shell>
  );
}
