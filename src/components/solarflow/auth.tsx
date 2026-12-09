import { useNavigate } from "@tanstack/react-router";
import { ShieldCheck, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "./shell";
import { useSolar } from "./store";
export function Auth() {
  const { setRole } = useSolar();
  const navigate = useNavigate();
  function enter(role: string) {
    setRole(role);
    navigate({ to: "/" }).catch(() => {});
  }
  return (
    <div className="login-page">
      <section className="login-form">
        <Brand />
        <h1 className="text-xl font-bold text-center mb-2">Bom ter você por aqui.</h1>
        <p className="subtle text-center mb-7">Entre e dê mais energia às suas vendas.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            enter("seller");
          }}
        >
          <label>
            Nome da empresa
            <input
              required
              placeholder="Sua empresa de energia solar"
              defaultValue="Solar Energia SC"
            />
          </label>
          <label>
            Email
            <input required type="email" placeholder="voce@empresa.com.br" />
          </label>
          <label>
            Senha
            <input required type="password" minLength={6} placeholder="Sua senha" />
          </label>
          <Button type="submit">
            Entrar na demonstração
            <ArrowRight />
          </Button>
        </form>
        <div className="border-t border-border mt-7 pt-5">
          <p className="subtle text-center mb-4">Experimente os perfis de teste</p>
          <div className="grid gap-3">
            <Button onClick={() => enter("admin")}>
              <ShieldCheck />
              Entrar como ADMIN
            </Button>
            <Button variant="outline" onClick={() => enter("seller")}>
              <Users />
              Entrar como VENDEDOR
            </Button>
          </div>
          <p className="demo-label text-center mt-5">Acesso simulado • Sem autenticação real</p>
        </div>
      </section>
    </div>
  );
}
