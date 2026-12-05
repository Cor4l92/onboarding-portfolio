import { useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Bloco } from "../lib/blocks";
import { BlockCard } from "./BlockCard";
import type { EdicaoBloco } from "./BlockCard";
import type { VersaoRoteiro } from "../lib/roteiroExport";

interface Props {
  fixosTopo: Bloco[];
  arrastaveis: Bloco[];
  /** Fases fixas antes do 1º Sucesso (Momento final, no modelo com levantamento). */
  fixosAntesRodape?: Bloco[];
  fixoRodape: Bloco;
  ordem: string[];
  modulosSelecionados: number;
  onReorder: (novaOrdem: string[]) => void;
  /** Edição dos tópicos (só no modelo com levantamento). */
  edicao?: Omit<EdicaoBloco, "mostrarRiscados">;
  /** Gera o PDF de roteiro da reunião de uma etapa. */
  onRoteiro?: (bloco: Bloco, versao: VersaoRoteiro) => void;
}

function SortableBlock({
  bloco,
  indice,
  edicao,
  onRoteiro,
}: {
  bloco: Bloco;
  indice: number;
  edicao?: EdicaoBloco;
  onRoteiro?: (bloco: Bloco, versao: VersaoRoteiro) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: bloco.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <div ref={setNodeRef} {...attributes} className="flex-shrink-0">
      <BlockCard
        bloco={bloco}
        arrastavel
        indice={indice}
        dragHandleProps={listeners}
        style={style}
        isDragging={isDragging}
        edicao={edicao}
        onRoteiro={onRoteiro}
      />
    </div>
  );
}

export function KanbanBoard({
  fixosTopo,
  arrastaveis,
  fixosAntesRodape = [],
  fixoRodape,
  ordem,
  modulosSelecionados,
  onReorder,
  edicao: edicaoBase,
  onRoteiro,
}: Props) {
  const trilhoRef = useRef<HTMLDivElement>(null);
  const [mostrarRiscados, setMostrarRiscados] = useState(true);
  const edicao: EdicaoBloco | undefined = edicaoBase
    ? { ...edicaoBase, mostrarRiscados }
    : undefined;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ordenados = ordem
    .map((id) => arrastaveis.find((b) => b.id === id))
    .filter((b): b is Bloco => !!b);

  const totalFases =
    fixosTopo.length +
    (modulosSelecionados === 0 ? 0 : ordenados.length) +
    fixosAntesRodape.length +
    1;

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = ordem.indexOf(String(active.id));
    const newIndex = ordem.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(ordem, oldIndex, newIndex));
  };

  const rolar = (dir: number) => {
    const el = trilhoRef.current;
    if (!el) return;
    const antes = el.scrollLeft;
    const alvo = antes + dir * 320;
    el.scrollTo({ left: alvo, behavior: "smooth" });
    // Ambientes com "reduzir movimento" ignoram o scroll suave — garante o salto.
    window.setTimeout(() => {
      if (el.scrollLeft === antes) el.scrollLeft = alvo;
    }, 200);
  };

  return (
    <div className="relative">
      {/* Controles de rolagem ficam no cabeçalho, fora do trilho, para não
          cobrir o conteúdo das colunas. */}
      <div className="flex items-center justify-between gap-2 mb-2 px-1">
        <span className="text-[11px] font-bold uppercase tracking-wide text-brand-muted">
          Fases do onboarding
        </span>
        <div className="flex items-center gap-2">
          {edicao && (
            <label className="flex items-center gap-1 text-[11px] font-semibold text-brand-muted cursor-pointer mr-1">
              <input
                type="checkbox"
                checked={mostrarRiscados}
                onChange={(e) => setMostrarRiscados(e.target.checked)}
                className="accent-brand-primary"
              />
              Mostrar riscados
            </label>
          )}
          <span className="text-[11px] font-semibold text-brand-muted tabular-nums">
            {totalFases} fase{totalFases === 1 ? "" : "s"}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => rolar(-1)}
              className="w-8 h-8 rounded-full border border-brand-border shadow-sm bg-white dark:bg-white/[0.06] text-brand-primary dark:text-white text-base leading-none flex items-center justify-center hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-colors"
              aria-label="Rolar as fases para a esquerda"
              title="Rolar para a esquerda"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => rolar(1)}
              className="w-8 h-8 rounded-full border border-brand-border shadow-sm bg-white dark:bg-white/[0.06] text-brand-primary dark:text-white text-base leading-none flex items-center justify-center hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-colors"
              aria-label="Rolar as fases para a direita"
              title="Rolar para a direita"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trilhoRef}
        className="flex items-start gap-3 overflow-x-auto pb-4 pt-1 snap-x scroll-px-1 [mask-image:linear-gradient(90deg,transparent,#000_12px,#000_calc(100%-24px),transparent)]"
      >
        {fixosTopo.map((b, i) => (
          <BlockCard
            key={b.id}
            bloco={b}
            indice={i + 1}
            edicao={edicao}
            onRoteiro={onRoteiro}
          />
        ))}

        {modulosSelecionados === 0 ? (
          <div className="flex-shrink-0 w-[300px] h-[520px] border-2 border-dashed border-brand-primary/30 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 text-center text-sm text-brand-muted bg-white/60 dark:bg-white/[0.03]">
            <span className="w-12 h-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center text-2xl" aria-hidden="true">🧩</span>
            <span className="font-bold text-slate-700 dark:text-slate-200">Selecione os módulos</span>
            <span className="text-xs">Marque os módulos contratados nos dados do cliente para montar as fases.</span>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={ordem} strategy={horizontalListSortingStrategy}>
              {ordenados.map((b, i) => (
                <SortableBlock
                  key={b.id}
                  bloco={b}
                  indice={fixosTopo.length + i + 1}
                  edicao={edicao}
                  onRoteiro={onRoteiro}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}

        {fixosAntesRodape.map((b, i) => (
          <BlockCard
            key={b.id}
            bloco={b}
            indice={totalFases - fixosAntesRodape.length + i}
            edicao={edicao}
            onRoteiro={onRoteiro}
          />
        ))}

        <BlockCard
          bloco={fixoRodape}
          indice={totalFases}
          edicao={edicao}
          onRoteiro={onRoteiro}
        />
      </div>
    </div>
  );
}
