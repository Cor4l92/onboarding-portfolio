import { useCallback, useEffect, useRef, useState } from "react";

export interface ScrollEdge {
  left: boolean;
  right: boolean;
  overflow: boolean;
}

// Estado + mecânica de rolagem horizontal compartilhada pelos kanbans
// (Pipeline Onboarding, Vendas, Ongoing). Cada tela chama atualizarEdges()
// no próprio efeito de dados (rows/faseAtiva mudam) — este hook só cuida
// do ref, do cálculo de bordas e da rolagem contínua/por clique.
export function useKanbanScroll() {
  const kanbanRef = useRef<HTMLDivElement>(null);
  const scrollAnimRef = useRef<number | null>(null);
  const [scrollEdge, setScrollEdge] = useState<ScrollEdge>({
    left: false,
    right: false,
    overflow: false,
  });

  const atualizarEdges = useCallback(() => {
    const el = kanbanRef.current;
    if (!el) return;
    setScrollEdge({
      left: el.scrollLeft > 8,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 8,
      overflow: el.scrollWidth > el.clientWidth + 8,
    });
  }, []);

  const pararScroll = useCallback(() => {
    if (scrollAnimRef.current !== null) {
      cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = null;
    }
  }, []);

  const iniciarScroll = useCallback(
    (dir: number) => {
      pararScroll();
      const passo = () => {
        const el = kanbanRef.current;
        if (!el) return;
        el.scrollLeft += dir * 14;
        atualizarEdges();
        scrollAnimRef.current = requestAnimationFrame(passo);
      };
      scrollAnimRef.current = requestAnimationFrame(passo);
    },
    [atualizarEdges, pararScroll],
  );

  const saltar = useCallback((dir: number) => {
    kanbanRef.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  }, []);

  useEffect(() => {
    window.addEventListener("resize", atualizarEdges);
    return () => {
      window.removeEventListener("resize", atualizarEdges);
      pararScroll();
    };
  }, [atualizarEdges, pararScroll]);

  return { kanbanRef, scrollEdge, atualizarEdges, iniciarScroll, pararScroll, saltar };
}
