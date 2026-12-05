import { NavLink, useNavigate } from "react-router-dom";
import { supabase, MODO_DEMO } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { BotaoTema } from "./BotaoTema";

const LINKS = [
  { to: "/", label: "Início", page: undefined, end: true },
  { to: "/handoff", label: "Handoff", page: "handoff" },
  { to: "/kickoff", label: "Kickoff", page: "kickoff" },
  { to: "/checklist", label: "Checklist", page: "checklist" },
  { to: "/historico", label: "Pipeline", page: "historico" },
  { to: "/guias", label: "Guias", page: "guias" },
];

export function Sidebar() {
  const { profile, canAccess } = useAuth();
  const navigate = useNavigate();

  async function sair() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  return (
    <aside className="fixed inset-y-0 left-0 w-56 flex flex-col gap-1 p-3 border-r border-brand-border bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl">
      <div className="px-3 py-4 font-bold text-brand-text text-lg">Onboarding Kickoff</div>
      <nav className="flex flex-col gap-0.5">
        {LINKS.filter((l) => !l.page || canAccess(l.page)).map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              `px-3 py-2 rounded-lg text-sm font-semibold transition-colors text-brand-text ${
                isActive ? "bg-brand-primary/10 shadow-[inset_3px_0_0_var(--brand-primary)]" : "hover:bg-brand-primary/5"
              }`
            }
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-2 px-3 pb-2 text-xs text-brand-muted">
        {MODO_DEMO && (
          <span className="rounded-md border border-amber-400/50 bg-amber-400/10 px-2 py-1 text-amber-600 dark:text-amber-300">
            Modo demo · dados fictícios
          </span>
        )}
        <span className="truncate">{profile?.email}</span>
        <div className="flex items-center justify-between">
          <BotaoTema />
          <button type="button" onClick={sair} className="underline hover:text-brand-text">
            Sair
          </button>
        </div>
      </div>
    </aside>
  );
}
