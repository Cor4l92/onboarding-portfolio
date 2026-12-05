import type { ReactNode } from "react";

export type TomStat = "destaque" | "padrao" | "ok" | "alerta" | "risco" | "vidro";

const TONS: Record<TomStat, { box: string; label: string; valor: string }> = {
  destaque: {
    box: "bg-gradient-to-br from-[#0426a1] to-[#1e4fd8] text-white shadow-lg border border-transparent",
    label: "text-white/80",
    valor: "text-white",
  },
  padrao: {
    box: "bg-white/85 dark:bg-white/[0.05] border border-brand-border",
    label: "text-brand-muted",
    valor: "text-brand-primary",
  },
  ok: {
    box: "bg-white/85 dark:bg-white/[0.05] border border-emerald-500/30",
    label: "text-emerald-600 dark:text-emerald-400",
    valor: "text-emerald-600 dark:text-emerald-400",
  },
  // Cores semânticas: só para risco real (crítico, churn, baixo uso).
  alerta: {
    box: "bg-white/85 dark:bg-white/[0.05] border border-amber-500/40",
    label: "text-amber-600 dark:text-amber-400",
    valor: "text-amber-600 dark:text-amber-400",
  },
  risco: {
    box: "bg-white/85 dark:bg-white/[0.05] border border-red-500/40",
    label: "text-red-600 dark:text-red-400",
    valor: "text-red-600 dark:text-red-400",
  },
  // Para usar dentro do PageHero (fundo escuro).
  vidro: {
    box: "bg-white/10 border border-white/15 backdrop-blur text-white",
    label: "text-white/75",
    valor: "text-white",
  },
};

export function StatCard({
  label,
  valor,
  detalhe,
  tom = "padrao",
  onClick,
  ativo,
}: {
  label: ReactNode;
  valor: ReactNode;
  detalhe?: ReactNode;
  tom?: TomStat;
  onClick?: () => void;
  ativo?: boolean;
}) {
  const t = TONS[tom];
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`rounded-2xl p-4 flex flex-col justify-between min-h-[96px] text-left ${t.box} ${
        onClick ? "hover:-translate-y-0.5 transition-transform cursor-pointer" : ""
      } ${ativo ? "ring-2 ring-sky-300" : ""}`}
    >
      <span className={`text-[11px] font-semibold uppercase tracking-wider ${t.label}`}>{label}</span>
      <span className={`text-3xl md:text-4xl font-extrabold leading-none mt-2 tabular-nums ${t.valor}`}>
        {typeof valor === "number" ? valor.toLocaleString("pt-BR") : valor}
      </span>
      {detalhe && <span className={`text-xs mt-1.5 ${t.label} opacity-90`}>{detalhe}</span>}
    </Tag>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{children}</div>;
}
