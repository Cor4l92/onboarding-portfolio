import type { Bloco } from "../lib/blocks";
import {
  resultadoLevantamento,
  textoResumoLevantamento,
} from "../lib/resultadoLevantamento";

interface Props {
  cliente: string;
  blocos: Bloco[];
  onCopiado: (ok: boolean) => void;
}

/**
 * Saída do levantamento (fluxograma v3): resumo visual com o que entra em cada etapa,
 * o que ficou de fora e as configurações a fazer na base do cliente.
 */
export function MatrizLevantamento({ cliente, blocos, onCopiado }: Props) {
  const r = resultadoLevantamento(blocos);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textoResumoLevantamento(cliente, blocos));
      onCopiado(true);
    } catch {
      onCopiado(false);
    }
  };

  const totalEntram = r.etapas.reduce((n, e) => n + e.entram, 0);

  return (
    <section className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold text-brand-primary dark:text-white m-0">
            Resultado do levantamento
          </h2>
          <p className="text-sm text-brand-muted m-0 mt-1">
            O que entra em cada etapa, o que ficou de fora e o que configurar na base do cliente.
          </p>
        </div>
        <button
          type="button"
          onClick={copiar}
          className="px-4 py-2 rounded-lg border border-brand-primary text-brand-primary dark:text-white text-sm font-semibold hover:bg-brand-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          Copiar resumo
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Resumo
          icone="✓"
          valor={totalEntram}
          label={totalEntram === 1 ? "tópico entra no plano" : "tópicos entram no plano"}
          cls="bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-100"
          corIcone="bg-emerald-600 text-white"
        />
        <Resumo
          icone="✕"
          valor={r.fora.length}
          label={r.fora.length === 1 ? "tópico ficou de fora" : "tópicos ficaram de fora"}
          cls="bg-slate-50 border-slate-200 text-slate-800 dark:bg-white/[0.04] dark:border-white/10 dark:text-slate-100"
          corIcone="bg-slate-500 text-white"
        />
        <Resumo
          icone="⚙"
          valor={r.acoes.length}
          label={r.acoes.length === 1 ? "configuração na base" : "configurações na base"}
          cls="bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-500/10 dark:border-sky-500/30 dark:text-sky-100"
          corIcone="bg-brand-primary text-white"
        />
      </div>

      {r.pendentes > 0 && (
        <p className="mt-3 mb-0 text-sm rounded-xl px-4 py-2.5 border border-dashed bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-500/40">
          <strong className="tabular-nums">{r.pendentes}</strong>{" "}
          {r.pendentes === 1 ? "tópico ainda a confirmar" : "tópicos ainda a confirmar"} com o cliente.
        </p>
      )}

      <div className="mt-5 space-y-2.5" aria-label="Tópicos por etapa">
        {r.etapas.map((e) => {
          const total = e.entram + e.pendentes + e.riscados;
          const pct = (n: number) => (total ? `${(n / total) * 100}%` : "0%");
          return (
            <div key={e.id} className="grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0 w-2.5 h-2.5 rounded-full" style={{ background: e.cor }} aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate" title={e.nome}>
                  {e.nome}
                </span>
                {e.selo && <span className="text-[10px] text-brand-muted shrink-0">({e.selo})</span>}
              </div>
              <div
                className="flex h-3 rounded-full overflow-hidden bg-brand-border/60"
                role="img"
                aria-label={`${e.nome}: ${e.entram} entram, ${e.pendentes} a confirmar, ${e.riscados} fora`}
              >
                <span className="bg-emerald-500" style={{ width: pct(e.entram) }} />
                <span className="bg-amber-400" style={{ width: pct(e.pendentes) }} />
                <span className="bg-slate-300 dark:bg-slate-600" style={{ width: pct(e.riscados) }} />
              </div>
              <div className="text-xs tabular-nums text-brand-muted whitespace-nowrap">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">{e.entram}</span>
                {e.pendentes > 0 && (
                  <span className="text-amber-700 dark:text-amber-300"> · {e.pendentes}?</span>
                )}
                {e.riscados > 0 && <span> · {e.riscados} fora</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <div className="rounded-2xl border border-brand-border bg-slate-100/60 dark:bg-white/[0.03] p-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-brand-muted m-0 mb-2">
            Fica de fora
          </h3>
          {r.fora.length === 0 ? (
            <p className="text-sm text-brand-muted m-0">Nada ficou de fora até agora.</p>
          ) : (
            <ul className="m-0 p-0 list-none space-y-1.5 text-sm">
              {r.fora.map((f) => (
                <li key={f.chave} className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                  <span className="mt-0.5 text-slate-400" aria-hidden="true">✕</span>
                  <span>
                    <span className="font-semibold">{f.etapa}:</span> {f.texto}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-brand-border bg-slate-100/60 dark:bg-white/[0.03] p-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-brand-muted m-0 mb-2">
            Configurar na base do cliente
          </h3>
          {r.acoes.length === 0 ? (
            <p className="text-sm text-brand-muted m-0">Nenhuma configuração pendente pelas respostas.</p>
          ) : (
            <ul className="m-0 p-0 list-none space-y-1.5 text-sm">
              {r.acoes.map((a) => (
                <li key={a} className="flex items-start gap-2 text-slate-700 dark:text-slate-200">
                  <span className="mt-0.5 text-brand-primary dark:text-sky-300" aria-hidden="true">⚙</span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function Resumo({
  icone,
  valor,
  label,
  cls,
  corIcone,
}: {
  icone: string;
  valor: number;
  label: string;
  cls: string;
  corIcone: string;
}) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl border p-4 ${cls}`}>
      <span
        className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold ${corIcone}`}
        aria-hidden="true"
      >
        {icone}
      </span>
      <div>
        <div className="text-3xl font-extrabold tabular-nums leading-none">{valor}</div>
        <div className="text-sm mt-1">{label}</div>
      </div>
    </div>
  );
}
