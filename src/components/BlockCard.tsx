import { useState } from "react";
import type { CSSProperties } from "react";
import type { Bloco } from "../lib/blocks";
import type { ItemBlocoView } from "../lib/levantamento";
import type { VersaoRoteiro } from "../lib/roteiroExport";

/** Ações de edição do bloco no modelo com levantamento. */
export interface EdicaoBloco {
  mostrarRiscados: boolean;
  onAlternarItem: (blocoId: string, item: ItemBlocoView) => void;
  onAdicionarTopico: (blocoId: string, texto: string) => void;
  onRemoverTopico: (blocoId: string, indice: number) => void;
}

interface Props {
  bloco: Bloco;
  arrastavel?: boolean;
  dragHandleProps?: Record<string, unknown>;
  style?: CSSProperties;
  isDragging?: boolean;
  /** Posição da fase no cronograma (1, 2, 3…). */
  indice?: number;
  edicao?: EdicaoBloco;
  /** Gera o PDF de roteiro da reunião desta etapa. */
  onRoteiro?: (bloco: Bloco, versao: VersaoRoteiro) => void;
}

const LIMITE_TOPICOS = 6;

function NovoTopico({ onAdicionar }: { onAdicionar: (texto: string) => void }) {
  const [texto, setTexto] = useState("");
  return (
    <form
      className="flex gap-1 mt-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!texto.trim()) return;
        onAdicionar(texto);
        setTexto("");
      }}
    >
      <input
        type="text"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Adicionar tópico"
        className="flex-1 min-w-0 border border-slate-300 rounded-md px-2 py-1 text-xs bg-blue-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary dark:bg-slate-800"
        aria-label="Adicionar tópico ao bloco"
      />
      <button
        type="submit"
        className="shrink-0 w-7 rounded-md border border-brand-border text-brand-primary text-sm font-bold hover:bg-brand-primary hover:text-white"
        aria-label="Adicionar"
        title="Adicionar"
      >
        +
      </button>
    </form>
  );
}

function LinhaItem({
  item,
  blocoId,
  edicao,
}: {
  item: ItemBlocoView;
  blocoId: string;
  edicao?: EdicaoBloco;
}) {
  const extra = item.extraIndice !== undefined;
  const riscado = item.estado === "riscado";
  const pendente = item.estado === "pendente";
  const tags: string[] = [];
  if (extra) tags.push("à mão");
  else {
    if (item.origem !== "sempre") tags.push(item.origem);
    if (item.manual) tags.push("à mão");
  }
  const tag = tags.length ? tags.join(" · ") : null;
  return (
    <li className="flex items-start gap-1.5 text-[13px] leading-snug">
      <span
        className={`mt-[6px] shrink-0 w-1.5 h-1.5 rounded-full ${
          riscado
            ? "bg-brand-border"
            : pendente
              ? "border border-brand-muted"
              : "bg-brand-primary"
        }`}
        aria-hidden="true"
      />
      <span
        className={`flex-1 ${
          riscado
            ? "line-through text-brand-muted"
            : pendente
              ? "text-brand-muted italic"
              : ""
        }`}
      >
        {item.texto}
        {tag && (
          <span className="ml-1 text-[10px] font-semibold not-italic text-brand-primary/80 whitespace-nowrap">
            {tag}
          </span>
        )}
        {pendente && (
          <span className="ml-1 text-[10px] font-semibold not-italic text-amber-700 dark:text-amber-300 whitespace-nowrap">
            a confirmar
          </span>
        )}
      </span>
      {edicao && (
        <button
          type="button"
          onClick={() =>
            extra
              ? edicao.onRemoverTopico(blocoId, item.extraIndice!)
              : edicao.onAlternarItem(blocoId, item)
          }
          className="shrink-0 w-5 h-5 rounded text-xs leading-none text-brand-muted hover:text-brand-primary hover:bg-brand-primary/10"
          title={extra ? "Remover tópico" : riscado ? "Voltar a entrar" : "Riscar"}
          aria-label={extra ? "Remover tópico" : riscado ? "Voltar a entrar" : "Riscar"}
        >
          {extra ? "×" : riscado ? "↺" : "–"}
        </button>
      )}
    </li>
  );
}

function MaisTopicos({ resto, aberto, onToggle }: { resto: number; aberto: boolean; onToggle: () => void }) {
  if (resto <= 0) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={aberto}
      className="mt-2 w-full text-[11px] font-bold rounded-md border border-dashed border-brand-border py-1 text-brand-primary dark:text-white hover:border-brand-primary hover:bg-brand-primary/5"
    >
      {aberto ? "Mostrar menos ▴" : `+${resto} tópico${resto === 1 ? "" : "s"} ▾`}
    </button>
  );
}

function ListaItens({ bloco, edicao }: { bloco: Bloco; edicao?: EdicaoBloco }) {
  const [aberto, setAberto] = useState(false);
  const todos = bloco.itens ?? [];
  const filtrados = todos.filter(
    (i) => !edicao || edicao.mostrarRiscados || i.estado !== "riscado",
  );
  const visiveis = aberto ? filtrados : filtrados.slice(0, LIMITE_TOPICOS);
  // Agrupa na ordem em que aparecem (Vendas: colocar pedido x faturar e emitir).
  const grupos: { grupo?: string; itens: ItemBlocoView[] }[] = [];
  for (const it of visiveis) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.grupo === it.grupo) ultimo.itens.push(it);
    else grupos.push({ grupo: it.grupo, itens: [it] });
  }
  return (
    <div className="space-y-2">
      {grupos.map((g, k) => (
        <div key={`${g.grupo ?? "geral"}-${k}`}>
          {g.grupo && (
            <div className="text-[10px] font-bold uppercase tracking-wide text-brand-muted mb-1">
              {g.grupo}
            </div>
          )}
          <ul className="space-y-1 m-0 p-0 list-none">
            {g.itens.map((it) => (
              <LinhaItem key={it.id} item={it} blocoId={bloco.id} edicao={edicao} />
            ))}
          </ul>
        </div>
      ))}
      <MaisTopicos resto={filtrados.length - LIMITE_TOPICOS} aberto={aberto} onToggle={() => setAberto((v) => !v)} />
    </div>
  );
}

function ListaTopicos({ topicos }: { topicos: string[] }) {
  const [aberto, setAberto] = useState(false);
  const visiveis = aberto ? topicos : topicos.slice(0, LIMITE_TOPICOS);
  return (
    <>
      <ul className="m-0 p-0 list-none space-y-1.5 text-[13px]">
        {visiveis.map((t) => (
          <li key={t} className="flex items-start gap-1.5 leading-snug">
            <span className="mt-[6px] shrink-0 w-1.5 h-1.5 rounded-full bg-brand-primary" aria-hidden="true" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
      <MaisTopicos resto={topicos.length - LIMITE_TOPICOS} aberto={aberto} onToggle={() => setAberto((v) => !v)} />
    </>
  );
}

/**
 * Coluna de uma fase no kanban horizontal do cronograma (mesmo formato visual
 * das colunas do Pipeline). A estrutura detalhada do módulo fica sempre visível.
 * No modelo com levantamento, cada item mostra a pergunta de origem e o estado
 * (entra, riscado ou a confirmar).
 */
export function BlockCard({
  bloco,
  arrastavel = false,
  dragHandleProps,
  style,
  isDragging,
  indice,
  edicao,
  onRoteiro,
}: Props) {
  const itens = bloco.itens;
  const conta = (e: string) => (itens ?? []).filter((i) => i.estado === e).length;
  const totalTopicos = itens ? itens.length : bloco.topicos.length;
  return (
    <div
      style={{
        ...style,
        width: 300,
        height: 520,
        opacity: isDragging ? 0.85 : 1,
        zIndex: isDragging ? 10 : undefined,
      }}
      className={`flex-shrink-0 flex flex-col bg-white/90 dark:bg-white/[0.05] backdrop-blur border rounded-2xl overflow-hidden transition-shadow ${
        isDragging ? "shadow-2xl ring-2 ring-brand-primary border-transparent" : "shadow-card border-brand-border"
      }`}
    >
      <div className="h-1.5 shrink-0" style={{ background: `linear-gradient(90deg, ${bloco.cor}, ${bloco.cor}66)` }} />
      <div
        className="flex items-center gap-2 px-3 py-2.5"
        style={{ background: `${bloco.cor}14` }}
      >
        {arrastavel ? (
          <button
            type="button"
            {...dragHandleProps}
            className="shrink-0 w-7 h-7 rounded-lg border border-brand-border bg-white dark:bg-white/[0.06] cursor-grab active:cursor-grabbing select-none text-sm leading-none text-brand-muted hover:text-brand-primary hover:border-brand-primary flex items-center justify-center touch-none"
            title="Arraste (ou foque e use espaço + setas) para reordenar as fases"
            aria-label={`Reordenar fase ${bloco.nome}`}
          >
            ↕
          </button>
        ) : (
          <span
            className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-brand-muted rounded-md border border-brand-border px-1.5 py-1"
            title="Fase fixa do cronograma"
          >
            🔒 fixa
          </span>
        )}
        <span
          className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums"
          style={{ background: bloco.cor, color: bloco.corTexto }}
        >
          {indice ?? "•"}
        </span>
        {/* Cor do bloco fica no número/badge — o texto usa a cor do tema para
            continuar legível no modo escuro. */}
        <h3 className="flex-1 font-bold text-xs uppercase tracking-wider m-0 leading-tight text-slate-800 dark:text-white">
          {bloco.nome}
        </h3>
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
          style={{ background: bloco.cor, color: bloco.corTexto }}
          title={bloco.semData ? "Fora das datas do cronograma" : undefined}
        >
          {bloco.selo ?? `${bloco.dias}d`}
        </span>
      </div>

      <div className="px-3 py-2 border-t border-brand-border">
        <span className="text-xs text-brand-muted leading-snug">
          {bloco.descricao}
        </span>
        <div className="text-[11px] font-semibold text-brand-muted mt-1 tabular-nums">
          {totalTopicos} tópico{totalTopicos === 1 ? "" : "s"}
        </div>
        {itens && (
          <div className="text-[11px] text-brand-muted mt-1 tabular-nums">
            {conta("entra")} entram · {conta("riscado")} riscados
            {conta("pendente") > 0 ? ` · ${conta("pendente")} a confirmar` : ""}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 px-3 pb-3 pt-2 border-t border-brand-border overflow-y-auto">
        {itens ? (
          <ListaItens bloco={bloco} edicao={edicao} />
        ) : (
          <ListaTopicos topicos={bloco.topicos} />
        )}
        {itens && edicao && (
          <NovoTopico onAdicionar={(t) => edicao.onAdicionarTopico(bloco.id, t)} />
        )}
      </div>
      <div className="shrink-0 px-3 py-2.5 border-t border-brand-border" style={{ background: `${bloco.cor}0D` }}>
        <p className="text-[11px] text-slate-700 dark:text-slate-200 m-0 leading-snug">
          <span className="font-bold uppercase tracking-wide text-[9px] mr-1" style={{ color: bloco.cor }}>🎯 Tarefa-chave</span>
          {bloco.tarefaChave}
        </p>
        {onRoteiro && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px]">
            <span className="text-brand-muted">Roteiro PDF:</span>
            <button
              type="button"
              onClick={() => onRoteiro(bloco, "interna")}
              className="px-2 py-0.5 rounded border border-brand-border text-brand-primary font-semibold hover:border-brand-primary"
              title="Roteiro do analista: o que vamos ver, perguntas a confirmar, respostas e pontos de atenção"
            >
              interno
            </button>
            <button
              type="button"
              onClick={() => onRoteiro(bloco, "cliente")}
              className="px-2 py-0.5 rounded border border-brand-border text-brand-primary font-semibold hover:border-brand-primary"
              title="Para mandar ao cliente antes da reunião: o que vamos ver e a tarefa-chave"
            >
              cliente
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
