import type { ModoLevantamento } from "../hooks/useModoLevantamento";

interface Props {
  modo: ModoLevantamento;
  onMudar: (m: ModoLevantamento) => void;
  className?: string;
}

const OPCOES: { valor: ModoLevantamento; label: string; icone: string; dica: string }[] = [
  {
    valor: "apresentacao",
    label: "Apresentação",
    icone: "🖥️",
    dica: "Visual para a reunião com o cliente: perguntas grandes e mapa do cronograma",
  },
  {
    valor: "analista",
    label: "Analista",
    icone: "🛠️",
    dica: "Controles completos: filtros, detalhes, kanban editável, riscar e reordenar",
  },
];

/** Alternância Apresentação | Analista da tela de Kickoff com levantamento. */
export function ToggleModo({ modo, onMudar, className = "" }: Props) {
  return (
    <div
      role="group"
      aria-label="Modo de exibição do kickoff"
      className={`inline-flex items-center gap-1 rounded-xl border border-brand-border bg-white dark:bg-white/[0.04] p-1 shadow-sm ${className}`}
    >
      {OPCOES.map((o) => {
        const ativo = o.valor === modo;
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={ativo}
            title={o.dica}
            onClick={() => onMudar(o.valor)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
              ativo
                ? "bg-brand-primary text-white shadow"
                : "text-brand-muted hover:text-brand-primary hover:bg-brand-primary/5"
            }`}
          >
            <span aria-hidden="true">{o.icone}</span>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
