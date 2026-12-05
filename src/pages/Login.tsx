import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase, MODO_DEMO } from "../lib/supabase";
import { botaoPrimarioCls, campoCls } from "../components/ui/estilos";

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(MODO_DEMO ? "demo@example.com" : "");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setEnviando(false);
    if (error) return setErro("E-mail ou senha inválidos.");
    const destino = (location.state as { from?: string } | null)?.from ?? "/";
    navigate(destino, { replace: true });
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={entrar} className="w-full max-w-sm rounded-2xl border border-brand-border bg-white dark:bg-slate-900 p-6 shadow-card flex flex-col gap-3">
        <h1 className="text-xl font-bold text-brand-text">Onboarding Kickoff</h1>
        {MODO_DEMO && (
          <p className="text-xs text-brand-muted">
            Modo demo: qualquer senha funciona e todos os dados são fictícios.
          </p>
        )}
        <input className={campoCls} type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={campoCls} type="password" placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} required={!MODO_DEMO} />
        {erro && <p className="text-sm text-red-500">{erro}</p>}
        <button className={botaoPrimarioCls} disabled={enviando}>{enviando ? "Entrando..." : "Entrar"}</button>
      </form>
    </div>
  );
}
