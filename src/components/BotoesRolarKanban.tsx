import type { ScrollEdge } from "../hooks/useKanbanScroll";

interface Props {
  scrollEdge: ScrollEdge;
  onHoverEsquerda: () => void;
  onHoverDireita: () => void;
  onSairHover: () => void;
  onClickEsquerda: () => void;
  onClickDireita: () => void;
}

const BASE =
  "hidden md:flex items-center justify-center absolute top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full backdrop-blur-md bg-white/90 dark:bg-slate-800/85 border border-white/70 dark:border-white/10 text-brand-primary dark:text-indigo-300 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.35)] opacity-70 group-hover:opacity-100 hover:!bg-brand-primary hover:!text-white hover:!border-brand-primary hover:scale-110 transition-all duration-200 ease-out disabled:opacity-0 disabled:pointer-events-none disabled:scale-100";

// Setas de rolagem horizontal do kanban: ficam sempre presentes (discretas)
// quando há conteúdo pra rolar, e ganham destaque total ao passar o mouse
// sobre a área do board (o pai precisa ter a classe "group").
export function BotoesRolarKanban({
  scrollEdge,
  onHoverEsquerda,
  onHoverDireita,
  onSairHover,
  onClickEsquerda,
  onClickDireita,
}: Props) {
  if (!scrollEdge.overflow) return null;

  return (
    <>
      <button
        type="button"
        disabled={!scrollEdge.left}
        onMouseEnter={onHoverEsquerda}
        onMouseLeave={onSairHover}
        onClick={onClickEsquerda}
        className={`${BASE} left-1`}
        aria-label="Rolar para a esquerda"
        title="Rolar para a esquerda"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 6l-6 6 6 6" />
        </svg>
      </button>
      <button
        type="button"
        disabled={!scrollEdge.right}
        onMouseEnter={onHoverDireita}
        onMouseLeave={onSairHover}
        onClick={onClickDireita}
        className={`${BASE} right-1`}
        aria-label="Rolar para a direita"
        title="Rolar para a direita"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </>
  );
}
