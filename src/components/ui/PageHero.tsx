import type { ReactNode } from "react";

// Faixa escura em azul (mesmo estilo do Primeiro Sucesso):
// rótulo pequeno, título grande (nome da empresa/tela), subtítulo e slots
// opcionais para ações (direita) e cards de números (embaixo).
export function PageHero({
  eyebrow,
  titulo,
  subtitulo,
  acoes,
  children,
  compacto,
}: {
  eyebrow?: ReactNode;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  acoes?: ReactNode;
  children?: ReactNode;
  compacto?: boolean;
}) {
  return (
    <section
      className={`relative overflow-hidden rounded-3xl text-white bg-[#020b2e] shadow-xl print:shadow-none ${
        compacto ? "p-5 md:p-6" : "p-6 md:p-8"
      }`}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-70 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 12% 18%, rgba(30,79,216,.6), transparent 45%), radial-gradient(circle at 88% 85%, rgba(4,38,161,.95), transparent 52%)",
        }}
      />
      <div className="relative flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1 min-w-0">
          {eyebrow && (
            <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-sky-200">
              {eyebrow}
            </span>
          )}
          <h1
            className={`font-extrabold leading-tight m-0 mt-1 break-words text-white ${
              compacto ? "text-2xl md:text-3xl" : "text-3xl md:text-4xl"
            }`}
          >
            {titulo}
          </h1>
          {subtitulo && (
            <p className="text-white/80 text-sm md:text-base m-0 mt-2 max-w-3xl">{subtitulo}</p>
          )}
        </div>
        {acoes && <div className="flex flex-wrap gap-2 shrink-0">{acoes}</div>}
      </div>
      {children && <div className="relative mt-5">{children}</div>}
    </section>
  );
}

// Botão claro para usar dentro do hero escuro.
export const heroBotao =
  "px-4 py-2 rounded-lg text-sm font-semibold bg-white text-[#0426a1] hover:bg-sky-50 transition-colors disabled:opacity-60";
export const heroBotaoSecundario =
  "px-4 py-2 rounded-lg text-sm font-semibold bg-white/10 border border-white/25 text-white hover:bg-white/20 transition-colors disabled:opacity-60";
