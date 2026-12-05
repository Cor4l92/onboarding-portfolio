import { useState } from "react";
import type { Bloco, EtapaCronograma } from "../lib/blocks";
import type { ItemBlocoView } from "../lib/levantamento";

/**
 * Mapa vivo do cronograma (modo Apresentação): as etapas em cards grandes, com o que entra,
 * o que falta confirmar e o que ficou fora. Só leitura: sem arrastar, riscar nem roteiro
 * (isso fica no kanban do modo Analista). Lê os mesmos blocos que o kanban, PDF e link usam.
 */

interface Props {
  blocos: Bloco[];
  cronograma: EtapaCronograma[];
  modulosSelecionados: number;
}

const ICONE_BLOCO: Record<string, string> = {
  kickoff: "🚀",
  implementacao: "⚙️",
  "validacao-implementacao": "✅",
  vendas: "🛒",
  producao: "🏭",
  compras: "📦",
  financeiro: "💰",
  "validacao-vendas": "🔍",
  "validacao-producao": "🔍",
  "validacao-vendas-producao": "🔍",
  "validacao-compras": "🔍",
  "validacao-financeiro": "🔍",
  "validacao-compras-financeiro": "🔍",
  "momento-final": "✨",
  "primeiro-sucesso": "🏆",
};

/** Quantos tópicos que entram aparecem antes do "ver todos". */
const LIMITE_CHIPS = 8;

/** Rótulo curto do tópico para o chip (o texto completo fica no title). */
function rotulosCurtos(itens: ItemBlocoView[]): Map<string, string> {
  const curto = (t: string) => {
    const base = t.split(/:|;| \(/)[0].trim();
    return base.length >= 4 ? base : t;
  };
  const contagem = new Map<string, number>();
  for (const i of itens) contagem.set(curto(i.texto), (contagem.get(curto(i.texto)) ?? 0) + 1);
  const limitar = (t: string) => (t.length > 60 ? `${t.slice(0, 57)}...` : t);
  // Se dois tópicos viram o mesmo rótulo (ex.: "Configurações: ..."), usa o texto inteiro.
  return new Map(
    itens.map((i) => {
      const c = curto(i.texto);
      return [i.id, limitar((contagem.get(c) ?? 0) > 1 ? i.texto : c)];
    }),
  );
}

function itensDe(b: Bloco): ItemBlocoView[] {
  if (b.itens) return b.itens;
  return b.topicos.map((t, k) => ({
    id: `${b.id}-t-${k}`,
    texto: t,
    origem: "sempre",
    estado: "entra" as const,
  }));
}

function periodo(e: EtapaCronograma | undefined): string | null {
  if (!e || e.inicio === "—") return null;
  const dm = (d: string) => d.slice(0, 5);
  return e.inicio === e.fim ? dm(e.inicio) : `${dm(e.inicio)} a ${dm(e.fim)}`;
}

function Contador({ n, label, cls }: { n: number; label: string; cls: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${cls}`}>
      <span className="text-sm font-extrabold tabular-nums">{n}</span>
      {label}
    </span>
  );
}

const CHIP_ENTRA =
  "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-100 dark:border-emerald-500/30";
const CHIP_PENDENTE =
  "border-dashed bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/10 dark:text-amber-100 dark:border-amber-500/40";
const CHIP_FORA =
  "bg-transparent text-slate-400 border-slate-200 line-through dark:text-slate-500 dark:border-white/10";

function CardEtapa({ bloco, numero, etapa }: { bloco: Bloco; numero: number; etapa?: EtapaCronograma }) {
  const [todos, setTodos] = useState(false);
  const itens = itensDe(bloco);
  const rotulos = rotulosCurtos(itens);
  const entram = itens.filter((i) => i.estado === "entra");
  const pendentes = itens.filter((i) => i.estado === "pendente");
  const fora = itens.filter((i) => i.estado === "riscado");
  const entramVisiveis = todos ? entram : entram.slice(0, LIMITE_CHIPS);
  const escondidos = entram.length - entramVisiveis.length;
  const quando = periodo(etapa);

  const chip = (i: ItemBlocoView, cls: string, prefixo: string) => (
    <li
      key={i.id}
      title={i.texto}
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[13px] leading-tight ${cls}`}
    >
      <span aria-hidden="true">{prefixo}</span>
      {rotulos.get(i.id)}
    </li>
  );

  return (
    <article
      className="w-full flex flex-col rounded-2xl overflow-hidden border border-brand-border bg-white/90 dark:bg-white/[0.04] shadow-card transition-all hover:-translate-y-0.5 hover:shadow-xl"
      aria-label={`Etapa ${numero}: ${bloco.nome}`}
    >
      <div className="h-2" style={{ background: `linear-gradient(90deg, ${bloco.cor}, ${bloco.cor}88)` }} />
      <header className="flex items-start gap-3 p-4 pb-3">
        <span
          className="shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
          style={{ background: `${bloco.cor}22` }}
          aria-hidden="true"
        >
          {ICONE_BLOCO[bloco.id] ?? "📌"}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-brand-muted">
            <span
              className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded-full text-[11px] font-bold tabular-nums"
              style={{ background: bloco.cor, color: bloco.corTexto }}
            >
              {numero}
            </span>
            <span>{bloco.selo ?? `${bloco.dias} ${bloco.dias === 1 ? "dia útil" : "dias úteis"}`}</span>
            {quando && <span className="tabular-nums">· {quando}</span>}
          </div>
          <h3 className="text-lg md:text-xl font-extrabold leading-tight text-slate-900 dark:text-white m-0 mt-1">
            {bloco.nome}
          </h3>
          <p className="text-sm text-brand-muted m-0 mt-1 leading-snug">{bloco.descricao}</p>
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5 px-4">
        <Contador
          n={entram.length}
          label={entram.length === 1 ? "entra" : "entram"}
          cls="bg-emerald-600 text-white"
        />
        {pendentes.length > 0 && (
          <Contador
            n={pendentes.length}
            label="a confirmar"
            cls="bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-100"
          />
        )}
        {fora.length > 0 && (
          <Contador
            n={fora.length}
            label="fora"
            cls="bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400"
          />
        )}
      </div>

      <div className="flex-1 p-4 space-y-3">
        {entram.length === 0 && pendentes.length === 0 ? (
          <p className="text-sm text-brand-muted italic m-0">Nenhum tópico nesta etapa por enquanto.</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5 m-0 p-0 list-none">
            {entramVisiveis.map((i) => chip(i, CHIP_ENTRA, "✓"))}
            {pendentes.map((i) => chip(i, CHIP_PENDENTE, "?"))}
          </ul>
        )}
        {entram.length > LIMITE_CHIPS && (
          <button
            type="button"
            onClick={() => setTodos((v) => !v)}
            aria-expanded={todos}
            className="text-xs font-semibold text-brand-primary dark:text-white hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            {todos ? "Mostrar menos" : `+${escondidos} ${escondidos === 1 ? "tópico" : "tópicos"}`}
          </button>
        )}
        {fora.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 m-0 p-0 list-none pt-2 border-t border-dashed border-brand-border">
            {fora.map((i) => chip(i, `${CHIP_FORA} text-xs`, ""))}
          </ul>
        )}
      </div>

      {bloco.tarefaChave && (
        <footer
          className="px-4 py-3 border-t border-brand-border text-sm text-slate-700 dark:text-slate-200 leading-snug"
          style={{ background: `${bloco.cor}10` }}
        >
          <span className="font-bold mr-1" style={{ color: bloco.cor }} aria-hidden="true">
            🎯
          </span>
          {bloco.tarefaChave}
        </footer>
      )}
    </article>
  );
}

export function MapaCronogramaApresentacao({ blocos, cronograma, modulosSelecionados }: Props) {
  const todos = blocos.flatMap(itensDe);
  const total = {
    entra: todos.filter((i) => i.estado === "entra").length,
    pendente: todos.filter((i) => i.estado === "pendente").length,
    fora: todos.filter((i) => i.estado === "riscado").length,
  };
  const porId = new Map(cronograma.map((e) => [e.id, e]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
          {blocos.length} etapas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500" aria-hidden="true" />
          <strong className="tabular-nums">{total.entra}</strong> entram
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border-2 border-dashed border-amber-500" aria-hidden="true" />
          <strong className="tabular-nums">{total.pendente}</strong> a confirmar
        </span>
        <span className="flex items-center gap-1.5 text-brand-muted">
          <span className="w-3 h-3 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
          <strong className="tabular-nums">{total.fora}</strong> fora
        </span>
      </div>

      {modulosSelecionados === 0 && (
        <p className="text-sm rounded-xl px-4 py-3 border bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-500/30 m-0">
          Marque os módulos contratados em Dados do cliente para as etapas de cada módulo
          aparecerem no mapa.
        </p>
      )}

      <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 m-0 p-0 list-none">
        {blocos.map((b, i) => (
          <li key={b.id} className="flex">
            <CardEtapa bloco={b} numero={i + 1} etapa={porId.get(b.id)} />
          </li>
        ))}
      </ol>
    </div>
  );
}
