import type { ReactNode } from "react";

export function SectionCard({
  titulo,
  subtitulo,
  acoes,
  children,
  className = "",
}: {
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  acoes?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-white/40 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-5 md:p-6 ${className}`}
    >
      {(titulo || acoes) && (
        <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
          <div>
            {titulo && (
              <h2 className="text-base font-extrabold tracking-tight text-brand-primary m-0">
                {titulo}
              </h2>
            )}
            {subtitulo && <p className="text-sm text-brand-muted m-0 mt-1">{subtitulo}</p>}
          </div>
          {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({
  icone = "✨",
  titulo,
  texto,
  acao,
}: {
  icone?: ReactNode;
  titulo: ReactNode;
  texto?: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-12 px-6 rounded-2xl border-2 border-dashed border-[#0426a1]/25 dark:border-white/15 bg-slate-100/60 dark:bg-white/[0.02]">
      <span className="w-14 h-14 rounded-2xl bg-white dark:bg-white/[0.06] shadow-sm flex items-center justify-center text-3xl mb-1" aria-hidden>
        {icone}
      </span>
      <p className="text-lg font-bold text-brand-primary m-0">{titulo}</p>
      {texto && <p className="text-sm text-brand-muted m-0 max-w-md">{texto}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}
