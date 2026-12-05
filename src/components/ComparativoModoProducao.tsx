import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Pergunta 3.2 ("Usa roteiro ou kanban simples?"): link discreto que abre um resumo
 * visual da diferença, para ler junto com o cliente. Usado nos modos Apresentação e
 * Analista. O conteúdo segue os itens prod-basico e prod-completo de lib/levantamento.ts.
 */

/** Pergunta que ganha o link de comparação. */
export const PERGUNTA_MODO_PRODUCAO = "3.2";

const FOCO =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900";

const ESTAGIOS = [
  { nome: "A fazer", ops: ["OP 101", "OP 102"] },
  { nome: "Em produção", ops: ["OP 99"] },
  { nome: "Pronto", ops: ["OP 97", "OP 98"] },
];

const CADEIA = [
  { icone: "⚙️", nome: "Operações", texto: "Corte, montagem, pintura…" },
  { icone: "🧭", nome: "Roteiro no item", texto: "A ordem das operações de cada produto" },
  { icone: "👷", nome: "Operadores", texto: "Quem faz cada operação" },
  { icone: "🏭", nome: "Máquinas", texto: "Onde cada operação acontece" },
];

function KanbanVisual() {
  return (
    <div className="grid grid-cols-3 gap-2" aria-hidden="true">
      {ESTAGIOS.map((e) => (
        <div
          key={e.nome}
          className="rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-brand-border p-2"
        >
          <div className="text-[11px] font-bold uppercase tracking-wide text-brand-muted mb-2 text-center">
            {e.nome}
          </div>
          <div className="space-y-1.5">
            {e.ops.map((op) => (
              <div
                key={op}
                className="rounded-lg bg-white dark:bg-slate-800 border border-brand-border px-2 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm text-center"
              >
                {op}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CadeiaVisual() {
  return (
    <ol className="m-0 p-0 list-none space-y-1.5">
      {CADEIA.map((c, i) => (
        <li key={c.nome}>
          <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-slate-800 border border-brand-border px-3 py-2">
            <span
              className="shrink-0 w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center text-sm font-extrabold tabular-nums"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <span className="text-lg" aria-hidden="true">
              {c.icone}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-slate-800 dark:text-white">{c.nome}</span>
              <span className="block text-xs text-brand-muted">{c.texto}</span>
            </span>
          </div>
          {i < CADEIA.length - 1 && (
            <div className="text-center text-violet-500 text-sm leading-none py-0.5" aria-hidden="true">
              ↓
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

function Coluna({
  icone,
  titulo,
  subtitulo,
  tom,
  visual,
  pontos,
}: {
  icone: string;
  titulo: string;
  subtitulo: string;
  tom: "azul" | "violeta";
  visual: ReactNode;
  pontos: string[];
}) {
  const borda =
    tom === "azul"
      ? "border-brand-primary/40 bg-brand-primary/[0.04]"
      : "border-violet-400/50 bg-violet-500/[0.05]";
  const selo =
    tom === "azul"
      ? "bg-brand-primary text-white"
      : "bg-violet-600 text-white";
  return (
    <section className={`rounded-2xl border-2 p-4 md:p-5 flex flex-col gap-4 ${borda}`}>
      <header className="flex items-center gap-3">
        <span
          className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl ${selo}`}
          aria-hidden="true"
        >
          {icone}
        </span>
        <div>
          <h3 className="text-lg md:text-xl font-extrabold text-slate-900 dark:text-white m-0">
            {titulo}
          </h3>
          <p className="text-sm text-brand-muted m-0">{subtitulo}</p>
        </div>
      </header>
      {visual}
      <ul className="m-0 pl-0 list-none space-y-1.5">
        {pontos.map((p) => (
          <li key={p} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
            <span aria-hidden="true" className="mt-0.5 text-emerald-600 dark:text-emerald-400 font-bold">
              ✓
            </span>
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Modal({ onFechar }: { onFechar: () => void }) {
  const fecharRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    fecharRef.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", tecla);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = overflow;
    };
  }, [onFechar]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-900/60 backdrop-blur-sm"
      onClick={onFechar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="comparativo-producao-titulo"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border border-white/40 dark:border-white/10 bg-white/95 dark:bg-[#0b0f1f]/95 backdrop-blur-xl shadow-2xl p-5 md:p-8"
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-brand-muted">
              Produção · como acompanhar a OP
            </div>
            <h2
              id="comparativo-producao-titulo"
              className="text-2xl md:text-3xl font-extrabold m-0 mt-1 bg-gradient-to-r from-brand-primary via-brand-secondary to-violet-500 bg-clip-text text-transparent"
            >
              Kanban simples ou roteiro?
            </h2>
            <p className="text-base text-brand-muted m-0 mt-1">
              Os dois caminhos controlam a produção. A diferença é o quanto de detalhe cada OP carrega.
            </p>
          </div>
          <button
            ref={fecharRef}
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className={`shrink-0 w-10 h-10 rounded-xl border border-brand-border text-lg text-brand-muted hover:text-brand-primary hover:border-brand-primary ${FOCO}`}
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Coluna
            icone="🗂️"
            titulo="Kanban simples"
            subtitulo="Bloco básico"
            tom="azul"
            visual={<KanbanVisual />}
            pontos={[
              "A OP anda por estágios visuais, do “a fazer” ao “pronto”",
              "Tela da OP enxuta: o modo roteiro fica desligado",
              "Bom para quem está começando a controlar a produção",
            ]}
          />
          <Coluna
            icone="🔗"
            titulo="Roteiro"
            subtitulo="Bloco completo, em cadeia"
            tom="violeta"
            visual={<CadeiaVisual />}
            pontos={[
              "Cada item tem a sua sequência de operações",
              "Registra quem faz e em qual máquina",
              "Cadastro em cadeia: sem operação não há roteiro, sem roteiro não há operador, sem operador não há máquina",
            ]}
          />
        </div>

        <div className="mt-5 rounded-2xl border border-brand-border bg-slate-100/60 dark:bg-white/[0.03] px-4 py-3 flex items-start gap-3">
          <span className="text-xl" aria-hidden="true">
            🤝
          </span>
          <p className="text-sm text-slate-700 dark:text-slate-200 m-0">
            <strong>Ainda em dúvida?</strong> Marque “Ainda vai validar”: no treinamento de
            produção mostramos os dois caminhos e decidimos juntos.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Link discreto "Ver a diferença" que abre o comparativo. */
export function BotaoComparativoProducao({ className = "" }: { className?: string }) {
  const [aberto, setAberto] = useState(false);
  const fechar = useCallback(() => setAberto(false), []);
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary dark:text-white hover:underline rounded ${FOCO} ${className}`}
      >
        <span aria-hidden="true">👀</span>
        Ver a diferença entre roteiro e kanban
      </button>
      {aberto && <Modal onFechar={fechar} />}
    </>
  );
}
