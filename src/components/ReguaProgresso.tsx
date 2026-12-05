import type { Bloco } from "../lib/blocks";
import { etapasEfetivas, percentualEtapas } from "../lib/progresso";

interface Props {
  blocos: Bloco[];
  etapasConcluidas: string[];
  onToggle?: (id: string) => void;
  /** Cliente em Primeiro Sucesso Alcançado: régua completa, sem marcação manual. */
  onboardingConcluido?: boolean;
}

const VERDE = "#2e7d32";
const AZUL = "var(--brand-primary)";
const CINZA = "var(--brand-muted-gray)";
const CINZA_LINHA = "var(--brand-border)";

export function ReguaProgresso({
  blocos,
  etapasConcluidas,
  onToggle: onToggleProp,
  onboardingConcluido = false,
}: Props) {
  // Etapas podem ser marcadas em qualquer ordem: o percentual conta as marcadas.
  const concluidasSet = etapasEfetivas(blocos, etapasConcluidas, onboardingConcluido);
  const onToggle = onboardingConcluido ? undefined : onToggleProp;

  const total = blocos.length;
  const concluidasNoFluxo = blocos.filter((b) => concluidasSet.has(b.id)).length;
  const percentual = percentualEtapas(blocos, etapasConcluidas, onboardingConcluido);
  const idxAtual = blocos.findIndex((b) => !concluidasSet.has(b.id));
  const blocoAtual = idxAtual >= 0 ? blocos[idxAtual] : null;

  const labelAtual = blocoAtual
    ? blocoAtual.nome
    : total > 0
      ? "Onboarding concluído"
      : "Aguardando módulos contratados";

  return (
    <div className="bg-white dark:bg-white/[0.03] border border-brand-border rounded-2xl shadow-card p-5 md:p-6">
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-3">
        <div>
          <div className="text-xs font-semibold text-brand-muted uppercase tracking-wide">
            Progresso do onboarding
          </div>
          <div className="text-base md:text-lg font-bold text-brand-primary">
            {labelAtual}
          </div>
        </div>
        <div className="text-3xl md:text-4xl font-bold text-brand-primary tabular-nums">
          {percentual}%
          <span className="text-xs font-semibold text-brand-muted ml-1">
            concluído
          </span>
          {total > 0 && (
            <div className="text-[11px] font-semibold text-brand-muted text-right">
              {concluidasNoFluxo} de {total} etapas
            </div>
          )}
        </div>
      </div>

      {total === 0 ? (
        <div className="text-sm text-brand-muted">
          Marque pelo menos um módulo contratado para visualizar as etapas.
        </div>
      ) : (
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <ol className="flex items-start gap-0 min-w-max">
            {blocos.map((b, i) => {
              const concluida = concluidasSet.has(b.id);
              const atual = i === idxAtual;
              const podeClicar = !!onToggle;

              const cor = concluida ? VERDE : atual ? AZUL : CINZA;
              const corLinha =
                concluida && i < blocos.length - 1 && concluidasSet.has(blocos[i + 1].id)
                  ? VERDE
                  : concluida
                    ? VERDE
                    : CINZA_LINHA;

              return (
                <li
                  key={b.id}
                  className="flex flex-col items-center relative shrink-0"
                  style={{ width: 92 }}
                >
                  <div className="flex items-center w-full">
                    <div
                      className="flex-1 h-1 rounded-l-full"
                      style={{
                        background:
                          i === 0
                            ? "transparent"
                            : concluidasSet.has(blocos[i - 1].id)
                              ? VERDE
                              : CINZA_LINHA,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => podeClicar && onToggle?.(b.id)}
                      disabled={!podeClicar}
                      className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform ${
                        podeClicar ? "cursor-pointer hover:scale-110" : "cursor-default"
                      } ${atual ? "ring-4 ring-brand-primary/20 animate-pulse" : ""}`}
                      style={{
                        background: cor,
                        color: "white",
                        boxShadow: atual ? `0 0 0 2px ${AZUL}` : undefined,
                      }}
                      title={
                        concluida
                          ? "Clique para desmarcar"
                          : "Clique para marcar como concluída"
                      }
                      aria-label={`${b.nome} — ${concluida ? "concluída" : atual ? "etapa atual" : "pendente"}`}
                    >
                      {concluida ? (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M3 8.5l3 3 7-7"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : (
                        <span className="text-xs font-bold tabular-nums">{i + 1}</span>
                      )}
                    </button>
                    <div
                      className="flex-1 h-1 rounded-r-full"
                      style={{ background: corLinha }}
                    />
                  </div>
                  <div
                    className="text-[10px] md:text-xs text-center mt-2 leading-tight font-medium px-1"
                    style={{ color: concluida ? VERDE : atual ? AZUL : "var(--brand-muted)" }}
                  >
                    {b.nome}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {onToggle && (
        <p className="text-[11px] text-brand-muted mt-2">
          Clique nos pinos para marcar ou desmarcar etapas concluídas, em qualquer
          ordem. Salve para persistir o progresso.
        </p>
      )}
      {onboardingConcluido && total > 0 && (
        <p className="text-[11px] text-brand-muted mt-2">
          Primeiro Sucesso alcançado: o onboarding está encerrado e a régua aparece completa.
        </p>
      )}
    </div>
  );
}
