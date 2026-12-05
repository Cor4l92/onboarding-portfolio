import { BLOCOS_BASE } from "../lib/blocks";
import type { EtapaCronograma } from "../lib/blocks";

interface Props {
  cronograma: EtapaCronograma[];
  totalDias: number;
  goLive: string;
}

const COR_POR_ID: Record<string, string> = Object.fromEntries(
  BLOCOS_BASE.map((b) => [b.id, b.cor]),
);

/**
 * Cronograma calculado em formato de gantt horizontal: cada etapa ocupa uma
 * faixa proporcional aos dias, com datas previstas, terminando no marco
 * Go Live. Os valores (dias, datas, total) vêm prontos do hook — aqui é só
 * apresentação.
 */
export function Timeline({ cronograma, totalDias, goLive }: Props) {
  const soma = cronograma.reduce((s, c) => s + Math.max(c.dias, 0), 0) || 1;
  const linhas = cronograma.map((c, i) => {
    const antes = cronograma.slice(0, i).reduce((s, x) => s + Math.max(x.dias, 0), 0);
    const off = (antes / soma) * 100;
    const larg = Math.max((Math.max(c.dias, 0) / soma) * 100, 1.5);
    return { c, i, off, larg, cor: COR_POR_ID[c.id] ?? "#1e3a5f" };
  });

  return (
    <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-5">
      <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
        <div>
          <h3 className="text-lg font-extrabold m-0 text-brand-primary dark:text-white">
            Cronograma calculado
          </h3>
          <p className="text-xs text-brand-muted m-0 mt-0.5">
            Faixas proporcionais aos dias de cada etapa.
          </p>
        </div>
        {cronograma.length > 0 && (
          <div className="flex items-stretch gap-2">
            <div className="rounded-xl border border-brand-border px-3 py-1.5 text-center">
              <div className="text-lg font-extrabold tabular-nums leading-none">{cronograma.length}</div>
              <div className="text-[10px] uppercase tracking-wide text-brand-muted">etapas</div>
            </div>
            <div className="rounded-xl border border-brand-border px-3 py-1.5 text-center">
              <div className="text-lg font-extrabold tabular-nums leading-none">{totalDias}</div>
              <div className="text-[10px] uppercase tracking-wide text-brand-muted">dias</div>
            </div>
            <div className="rounded-xl px-3 py-1.5 text-center text-white bg-gradient-to-br from-[#0426a1] to-[#1e4fd8] shadow-card">
              <div className="text-sm font-extrabold tabular-nums leading-tight">🏁 {goLive}</div>
              <div className="text-[10px] uppercase tracking-wide opacity-80">go live</div>
            </div>
          </div>
        )}
      </div>

      {cronograma.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-brand-border p-6 text-center text-sm text-brand-muted">
          Selecione módulos e uma data de início para ver o cronograma.
        </div>
      ) : (
        <>
          {/* Barra resumo segmentada */}
          <div className="flex h-3 rounded-full overflow-hidden mb-5 ring-1 ring-brand-border" aria-hidden="true">
            {linhas.map((l) => (
              <div key={l.c.id} style={{ width: `${l.larg}%`, background: l.cor }} title={`${l.c.nome}: ${l.c.dias}d`} />
            ))}
          </div>

          <ol className="m-0 p-0 list-none space-y-2" aria-label="Etapas do cronograma">
            {linhas.map((l) => (
              <li key={l.c.id} className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-x-3 gap-y-1 items-center">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold text-white shrink-0 tabular-nums"
                    style={{ background: l.cor }}
                  >
                    {l.i + 1}
                  </span>
                  <span className="text-sm font-bold truncate">{l.c.nome}</span>
                  <span className="ml-auto text-[11px] font-semibold text-brand-muted tabular-nums shrink-0">
                    {l.c.dias}d
                  </span>
                </div>
                <div className="relative h-8 rounded-lg bg-brand-bg/70 dark:bg-white/[0.04]">
                  <div
                    className="absolute top-1 bottom-1 rounded-md flex items-center px-2 text-[10px] font-semibold text-white whitespace-nowrap overflow-hidden shadow-sm"
                    style={{ left: `${l.off}%`, width: `${l.larg}%`, minWidth: 8, background: l.cor }}
                    title={`${l.c.nome} · ${l.c.inicio} → ${l.c.fim}`}
                  >
                    {l.larg > 18 ? `${l.c.inicio} → ${l.c.fim}` : ""}
                  </div>
                  {l.larg <= 18 && (
                    <span
                      className="absolute top-1/2 -translate-y-1/2 text-[10px] font-semibold text-brand-muted whitespace-nowrap tabular-nums"
                      style={l.off + l.larg > 70 ? { right: `${100 - l.off + 1}%` } : { left: `calc(${l.off + l.larg}% + 6px)` }}
                    >
                      {l.c.inicio} → {l.c.fim}
                    </span>
                  )}
                </div>
              </li>
            ))}
            <li className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-x-3 items-center pt-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-brand-primary text-white text-xs shrink-0">🏁</span>
                <span className="text-sm font-extrabold text-brand-primary dark:text-white">GO LIVE</span>
              </div>
              <div className="relative h-8">
                <div className="absolute right-0 top-0 bottom-0 flex items-center gap-2">
                  <span className="text-xs font-extrabold tabular-nums text-brand-primary dark:text-white">{goLive}</span>
                  <span className="w-3 h-3 rotate-45 bg-brand-primary ring-4 ring-brand-primary/20" />
                </div>
              </div>
            </li>
          </ol>

          <p className="text-[11px] text-brand-muted mt-4 m-0 italic">
            Datas previstas — podem mudar conforme agendas e horários das reuniões.
          </p>
        </>
      )}
    </div>
  );
}
