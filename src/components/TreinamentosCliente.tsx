import { useState } from "react";
import type { Bloco } from "../lib/blocks";
import {
  etapasEfetivas,
  gravacoesDaEtapa,
  MAX_TITULO_GRAVACAO,
  semOcultas,
  urlGravacaoValida,
} from "../lib/progresso";
import type { Gravacao } from "../lib/progresso";

interface Props {
  blocos: Bloco[];
  etapasConcluidas: string[];
  gravacoes: Gravacao[];
  onboardingConcluido?: boolean;
  /** Sem estas funções a lista fica só leitura (link público do cliente). */
  onToggle?: (id: string) => void;
  onAdicionarGravacao?: (etapa: string, url: string, titulo: string) => string | null;
  onRemoverGravacao?: (etapa: string, url: string) => void;
  /** false enquanto a coluna de gravações não existe no banco. */
  gravacoesDisponiveis?: boolean;
  /** Etapas que não se aplicam ao cliente: saem da lista (e da régua). */
  ocultas?: string[];
  /** Liga/desliga "não se aplica". Sem ela, não aparece o botão de ocultar. */
  onAlternarOculta?: (id: string) => void;
}

function rotulo(g: Gravacao, i: number): string {
  return g.titulo || `Gravação ${i + 1}`;
}

/**
 * Lista dos treinamentos do cliente, cada um com status e links das gravações.
 * Na tela interna marca etapas (em qualquer ordem) e cadastra links; no link
 * público mostra o mesmo conteúdo só para leitura.
 */
export function TreinamentosCliente({
  blocos,
  etapasConcluidas,
  gravacoes,
  onboardingConcluido = false,
  onToggle,
  onAdicionarGravacao,
  onRemoverGravacao,
  gravacoesDisponiveis = true,
  ocultas = [],
  onAlternarOculta,
}: Props) {
  const ocultasSet = new Set(ocultas);
  const blocosOcultos = blocos.filter((b) => ocultasSet.has(b.id));
  blocos = semOcultas(blocos, ocultas);
  const feitas = etapasEfetivas(blocos, etapasConcluidas, onboardingConcluido);
  const idxProxima = blocos.findIndex((b) => !feitas.has(b.id));
  const editavel = !!onAdicionarGravacao;
  const podeMarcar = !!onToggle && !onboardingConcluido;

  if (!blocos.length && !blocosOcultos.length) return null;

  return (
    <div>
    <ol className="m-0 p-0 list-none space-y-2" aria-label="Treinamentos">
      {blocos.map((b, i) => {
        const concluida = feitas.has(b.id);
        const proxima = i === idxProxima;
        // Defesa extra no front: só https vira link clicável.
        const links = gravacoesDaEtapa(gravacoes, b.id).filter((g) => urlGravacaoValida(g.url));
        return (
          <li
            key={b.id}
            className={`rounded-xl border p-3 md:p-4 ${
              concluida
                ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/[0.06]"
                : proxima
                  ? "border-brand-primary/30 bg-brand-primary/[0.04] dark:bg-white/[0.04]"
                  : "border-brand-border bg-white/70 dark:bg-white/[0.03]"
            }`}
          >
            <div className="flex items-start gap-3 flex-wrap">
              {podeMarcar ? (
                <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 pt-0.5">
                  <input
                    type="checkbox"
                    checked={concluida}
                    onChange={() => onToggle?.(b.id)}
                    className="w-4 h-4 accent-emerald-600 focus-visible:ring-2 focus-visible:ring-brand-primary/40"
                    aria-label={`${b.nome}: ${concluida ? "concluída" : "marcar como concluída"}`}
                  />
                </label>
              ) : (
                <span
                  className={`w-6 h-6 shrink-0 rounded-full inline-flex items-center justify-center text-[11px] font-bold text-white ${
                    concluida ? "bg-emerald-600" : proxima ? "bg-brand-primary" : "bg-slate-400"
                  }`}
                  aria-hidden="true"
                >
                  {concluida ? "✓" : i + 1}
                </span>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-brand-primary dark:text-white">
                    {b.nome}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                      concluida
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                        : proxima
                          ? "bg-blue-100 text-brand-primary dark:bg-white/10 dark:text-sky-200"
                          : "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                    }`}
                  >
                    {concluida ? "Concluído" : proxima ? "Próximo" : "Pendente"}
                  </span>
                  {onAlternarOculta && (
                    <button
                      type="button"
                      onClick={() => onAlternarOculta(b.id)}
                      className="ml-auto text-[11px] font-semibold text-brand-muted hover:text-brand-primary dark:hover:text-sky-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 rounded px-1"
                      aria-label={`Ocultar ${b.nome}: não se aplica a este cliente`}
                      title="A etapa sai da régua, do percentual e do link do cliente. Dá para mostrar de novo."
                    >
                      Não se aplica (ocultar)
                    </button>
                  )}
                </div>
                {b.descricao && (
                  <p className="text-xs text-brand-muted m-0 mt-0.5">{b.descricao}</p>
                )}

                {links.length > 0 && (
                  <ul className="m-0 mt-2 p-0 list-none flex flex-wrap gap-2">
                    {links.map((g, gi) => (
                      <li key={g.url} className="inline-flex items-center gap-1">
                        <a
                          href={g.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-brand-primary text-white hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40"
                        >
                          <span aria-hidden="true">▶</span> {rotulo(g, gi)}
                        </a>
                        {editavel && onRemoverGravacao && (
                          <button
                            type="button"
                            onClick={() => onRemoverGravacao(b.id, g.url)}
                            className="w-6 h-6 rounded-md text-xs text-brand-muted hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                            aria-label={`Remover ${rotulo(g, gi)} de ${b.nome}`}
                            title="Remover gravação"
                          >
                            ✕
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {editavel && gravacoesDisponiveis && onAdicionarGravacao && (
                  <NovaGravacao etapa={b} onAdicionar={onAdicionarGravacao} />
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>

    {onAlternarOculta && blocosOcultos.length > 0 && (
      <div className="mt-3 rounded-xl border border-dashed border-brand-border p-3">
        <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wide mb-2">
          Etapas ocultas ({blocosOcultos.length}): não aparecem para o cliente nem contam no percentual
        </div>
        <ul className="m-0 p-0 list-none flex flex-wrap gap-2">
          {blocosOcultos.map((b) => (
            <li key={b.id} className="inline-flex items-center gap-2 rounded-lg bg-slate-100 dark:bg-white/[0.06] px-2 py-1 text-xs">
              <span className="text-brand-muted line-through">{b.nome}</span>
              <button
                type="button"
                onClick={() => onAlternarOculta(b.id)}
                className="font-semibold text-brand-primary dark:text-sky-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 rounded"
                aria-label={`Mostrar ${b.nome} de novo`}
              >
                Mostrar de novo
              </button>
            </li>
          ))}
        </ul>
      </div>
    )}
    </div>
  );
}

function NovaGravacao({
  etapa,
  onAdicionar,
}: {
  etapa: Bloco;
  onAdicionar: (etapa: string, url: string, titulo: string) => string | null;
}) {
  const [aberto, setAberto] = useState(false);
  const [url, setUrl] = useState("");
  const [titulo, setTitulo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="mt-2 text-xs font-semibold text-brand-primary dark:text-sky-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 rounded"
      >
        + Adicionar link da gravação
      </button>
    );
  }

  const adicionar = () => {
    const e = onAdicionar(etapa.id, url, titulo);
    if (e) {
      setErro(e);
      return;
    }
    setUrl("");
    setTitulo("");
    setErro(null);
    setAberto(false);
  };

  const campo =
    "border border-slate-300 rounded-md px-2 py-1.5 text-xs bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary";

  return (
    <div className="mt-2">
      <div className="flex gap-2 flex-wrap items-center">
        <input
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && adicionar()}
          placeholder="https://..."
          className={`${campo} flex-1 min-w-[220px]`}
          aria-label={`Link da gravação de ${etapa.nome}`}
          autoFocus
        />
        <input
          type="text"
          value={titulo}
          maxLength={MAX_TITULO_GRAVACAO}
          onChange={(e) => setTitulo(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && adicionar()}
          placeholder="Nome (opcional), ex.: Parte 1"
          className={`${campo} w-48`}
          aria-label={`Nome da gravação de ${etapa.nome}`}
        />
        <button
          type="button"
          onClick={adicionar}
          className="px-3 py-1.5 rounded-md text-xs font-bold bg-brand-primary text-white hover:bg-brand-secondary"
        >
          Adicionar
        </button>
        <button
          type="button"
          onClick={() => {
            setAberto(false);
            setErro(null);
          }}
          className="px-2 py-1.5 rounded-md text-xs font-semibold text-brand-muted hover:bg-brand-bg"
        >
          Cancelar
        </button>
      </div>
      {erro && (
        <p className="text-[11px] text-red-600 m-0 mt-1" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
