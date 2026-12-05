import type { ReactNode } from "react";
import type { UseKickoff } from "../hooks/useKickoff";
import {
  detalheAtivo,
  perguntasDaSecao,
  progressoGeral,
  progressoSecao,
  respondida,
  resumoDaSecao,
} from "../lib/levantamento";
import type { Contexto, InfoSecao, Pergunta, SecaoId, ValorResposta } from "../lib/levantamento";
import { textoEquipe } from "../lib/levantamentoEquipe";
import { BotaoComparativoProducao, PERGUNTA_MODO_PRODUCAO } from "./ComparativoModoProducao";

/**
 * Levantamento em modo Apresentação: o mesmo questionário do modo Analista, com visual
 * para a reunião com o cliente (projetor ou notebook). As respostas passam pelos mesmos
 * hook.responder e hook.setDetalheLevantamento, então os blocos se montam igual.
 */

interface Props {
  hook: UseKickoff;
  c: Contexto;
  secoes: InfoSecao[];
  atual: InfoSecao;
  onSecao: (id: SecaoId) => void;
}

const FOCO =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900";

const ICONE_SECAO: Record<string, string> = {
  abertura: "👋",
  cadastros: "🗂️",
  vendas: "🛒",
  producao: "🏭",
  compras: "📦",
  financeiro: "💰",
};

/** Texto de apoio só quando é curto: as regras internas longas ficam no modo Analista. */
const LIMITE_AJUDA = 90;

function SimNaoGrande({
  valor,
  onMudar,
}: {
  valor: ValorResposta | undefined;
  onMudar: (v: boolean | undefined) => void;
}) {
  const botao = (v: boolean, label: string, icone: string) => {
    const marcado = valor === v;
    const corMarcado = v
      ? "bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-600/20"
      : "bg-slate-700 border-slate-700 text-white shadow-lg shadow-slate-700/20 dark:bg-slate-500 dark:border-slate-500";
    return (
      <button
        type="button"
        aria-pressed={marcado}
        // Clicar de novo na resposta marcada volta para "sem resposta" (igual ao SimNao).
        onClick={() => onMudar(marcado ? undefined : v)}
        className={`flex items-center justify-center gap-2 min-h-[56px] px-6 rounded-xl border-2 text-base md:text-lg font-bold transition-all ${FOCO} ${
          marcado
            ? corMarcado
            : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-brand-primary hover:-translate-y-0.5"
        }`}
      >
        <span aria-hidden="true">{icone}</span>
        {label}
      </button>
    );
  };
  return (
    <div className="grid grid-cols-2 gap-3 max-w-md">
      {botao(true, "Sim", "✓")}
      {botao(false, "Não", "✕")}
    </div>
  );
}

function Indicador({ marcado, quadrado }: { marcado: boolean; quadrado?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 shrink-0 w-5 h-5 flex items-center justify-center border-2 text-[11px] font-bold ${
        quadrado ? "rounded-md" : "rounded-full"
      } ${marcado ? "bg-brand-primary border-brand-primary text-white" : "border-brand-border"}`}
    >
      {marcado ? "✓" : ""}
    </span>
  );
}

function OpcoesGrandes({
  p,
  valor,
  multipla,
  onMudar,
}: {
  p: Pergunta;
  valor: ValorResposta | undefined;
  multipla: boolean;
  onMudar: (v: ValorResposta | undefined) => void;
}) {
  const lista = Array.isArray(valor) ? valor : [];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {(p.opcoes ?? []).map((o) => {
        const marcado = multipla ? lista.includes(o.valor) : valor === o.valor;
        const clicar = () => {
          if (multipla) {
            const nova = marcado ? lista.filter((x) => x !== o.valor) : [...lista, o.valor];
            onMudar(nova.length ? nova : undefined);
          } else {
            onMudar(marcado ? undefined : o.valor);
          }
        };
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={marcado}
            onClick={clicar}
            className={`flex items-start gap-3 text-left p-4 rounded-xl border-2 transition-all ${FOCO} ${
              marcado
                ? "border-brand-primary bg-brand-primary/10 shadow-md"
                : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-slate-800 hover:border-brand-primary/60 hover:-translate-y-0.5"
            }`}
          >
            <Indicador marcado={marcado} quadrado={multipla} />
            <span className="leading-snug">
              <span className="block text-base font-semibold text-slate-800 dark:text-white">
                {o.label}
              </span>
              {o.descricao && (
                <span className="block text-sm text-brand-muted mt-0.5">{o.descricao}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const campoCls = `w-full rounded-xl border-2 border-slate-300 bg-blue-50/70 focus:bg-white dark:bg-slate-800 dark:text-white px-4 py-3 text-base ${FOCO} focus-visible:border-brand-primary`;

function CardPergunta({
  p,
  numero,
  c,
  hook,
}: {
  p: Pergunta;
  numero: number;
  c: Contexto;
  hook: UseKickoff;
}) {
  const v = c.r(p.id);
  const feita = respondida(p, c);
  const ajuda = p.ajuda && p.ajuda.length <= LIMITE_AJUDA ? p.ajuda : null;
  const responder = (x: ValorResposta | undefined) => hook.responder(p.id, x);

  const controle: ReactNode = (() => {
    switch (p.tipo) {
      case "simnao":
        return <SimNaoGrande valor={v} onMudar={responder} />;
      case "opcao":
        return <OpcoesGrandes p={p} valor={v} multipla={false} onMudar={responder} />;
      case "multi":
        return <OpcoesGrandes p={p} valor={v} multipla onMudar={responder} />;
      case "texto":
        return (
          <textarea
            value={typeof v === "string" ? v : ""}
            onChange={(e) => responder(e.target.value || undefined)}
            rows={4}
            className={campoCls}
            placeholder="Anote aqui o que o cliente contar"
          />
        );
    }
  })();

  return (
    <article
      className={`rounded-2xl border-2 p-5 md:p-6 transition-colors bg-slate-100/60 dark:bg-white/[0.03] ${
        feita
          ? "border-emerald-300/70 dark:border-emerald-500/30"
          : "border-brand-border"
      }`}
    >
      <div className="flex items-start gap-4">
        <span
          className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-base font-extrabold tabular-nums ${
            feita
              ? "bg-emerald-600 text-white"
              : "bg-brand-primary/10 text-brand-primary dark:text-white"
          }`}
          title={`Pergunta ${p.id}${feita ? " (respondida)" : ""}`}
          aria-label={feita ? `Pergunta ${numero}, respondida` : `Pergunta ${numero}`}
        >
          {feita ? "✓" : numero}
        </span>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg md:text-xl font-bold leading-snug text-slate-900 dark:text-white m-0">
            {p.texto}
          </h3>
          {ajuda && <p className="text-sm text-brand-muted m-0 mt-1">{ajuda}</p>}
          {p.id === PERGUNTA_MODO_PRODUCAO && <BotaoComparativoProducao className="mt-2" />}
          <div className="mt-4">{controle}</div>
          {p.preencherComEquipe && (
            <button
              type="button"
              onClick={() => {
                const equipe = textoEquipe(hook.dadosCliente);
                if (!equipe) {
                  hook.setToast({
                    msg: "Preencha ponto focal, multiplicador ou usuários em Dados do cliente.",
                    tipo: "erro",
                  });
                  return;
                }
                const atual = typeof v === "string" ? v.trim() : "";
                if (atual.includes(equipe)) return;
                hook.responder(p.id, atual ? `${atual}\n${equipe}` : equipe);
              }}
              className={`mt-3 px-4 py-2 rounded-lg border border-brand-primary text-brand-primary dark:text-white text-sm font-semibold hover:bg-brand-primary/10 ${FOCO}`}
            >
              Trazer a equipe de Dados do cliente
            </button>
          )}
          {detalheAtivo(p, v) &&
            (p.detalheLongo ? (
              <textarea
                value={c.detalhe(p.id)}
                onChange={(e) => hook.setDetalheLevantamento(p.id, e.target.value)}
                rows={4}
                className={`${campoCls} mt-3`}
                placeholder={p.detalhe}
                aria-label={p.detalhe ?? "Detalhe da resposta"}
              />
            ) : (
              <input
                type="text"
                value={c.detalhe(p.id)}
                onChange={(e) => hook.setDetalheLevantamento(p.id, e.target.value)}
                className={`${campoCls} mt-3`}
                placeholder={p.detalhe}
                aria-label={p.detalhe ?? "Detalhe da resposta"}
              />
            ))}
        </div>
      </div>
    </article>
  );
}

function Stepper({
  secoes,
  atual,
  c,
  onSecao,
}: {
  secoes: InfoSecao[];
  atual: InfoSecao;
  c: Contexto;
  onSecao: (id: SecaoId) => void;
}) {
  return (
    <nav aria-label="Seções do levantamento" className="overflow-x-auto -mx-1 px-1 pb-2">
      <ol className="flex items-stretch min-w-max gap-0 m-0 p-0 list-none">
        {secoes.map((s, i) => {
          const prog = progressoSecao(s.id, c);
          const completa = prog.total > 0 && prog.feitas === prog.total;
          const ativa = s.id === atual.id;
          const pct = prog.total ? Math.round((prog.feitas / prog.total) * 100) : 100;
          return (
            <li key={s.id} className="flex items-center">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`w-6 md:w-10 h-0.5 rounded-full ${
                    completa || ativa ? "bg-brand-primary/60" : "bg-brand-border"
                  }`}
                />
              )}
              <button
                type="button"
                onClick={() => onSecao(s.id)}
                aria-current={ativa ? "step" : undefined}
                className={`group flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition-all ${FOCO} ${
                  ativa
                    ? "border-brand-primary bg-brand-primary/10 shadow-md"
                    : "border-transparent hover:border-brand-border hover:bg-white/60 dark:hover:bg-white/[0.04]"
                }`}
              >
                <span
                  className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                    completa
                      ? "bg-emerald-600 text-white"
                      : ativa
                        ? "bg-brand-primary text-white"
                        : "bg-brand-primary/10"
                  }`}
                  aria-hidden="true"
                >
                  {completa ? "✓" : (ICONE_SECAO[s.id] ?? i + 1)}
                </span>
                <span className="min-w-[96px]">
                  <span
                    className={`block text-sm font-bold leading-tight ${
                      ativa ? "text-brand-primary dark:text-white" : "text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {s.titulo}
                  </span>
                  <span className="mt-1 block h-1 rounded-full bg-brand-border overflow-hidden">
                    <span
                      className={`block h-full ${completa ? "bg-emerald-500" : "bg-brand-primary"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="block text-[11px] text-brand-muted tabular-nums mt-0.5">
                    {prog.total === 0
                      ? "sem perguntas"
                      : `${prog.feitas} de ${prog.total}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function ChipsPlano({ titulo, itens, tom }: { titulo: string; itens: string[]; tom: "verde" | "cinza" }) {
  if (!itens.length) return null;
  const cls =
    tom === "verde"
      ? "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-200 dark:border-emerald-500/30"
      : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/10";
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wide text-brand-muted mb-2">{titulo}</div>
      <ul className="flex flex-wrap gap-2 m-0 p-0 list-none">
        {itens.map((t) => {
          const curto = t.split(/[:;(]/)[0].trim();
          return (
            <li
              key={t}
              title={t}
              className={`text-sm px-3 py-1 rounded-full border ${cls}`}
            >
              {tom === "verde" && <span aria-hidden="true">✓ </span>}
              {curto.length > 4 ? curto : t}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function LevantamentoApresentacao({ hook, c, secoes, atual, onSecao }: Props) {
  const d = hook.dadosCliente;
  const geral = progressoGeral(c);
  const pct = geral.total ? Math.round((geral.feitas / geral.total) * 100) : 0;
  const indice = secoes.findIndex((s) => s.id === atual.id);
  const anterior = indice > 0 ? secoes[indice - 1] : null;
  const proxima = indice < secoes.length - 1 ? secoes[indice + 1] : null;
  const resumo = resumoDaSecao(atual.id, c);
  const perguntas = perguntasDaSecao(atual.id, c);
  const prog = progressoSecao(atual.id, c);
  const semProducao = atual.id === "producao" && c.r("3.0") === false;

  const irPara = (id: SecaoId) => {
    onSecao(id);
    window.setTimeout(
      () =>
        document
          .getElementById("levantamento-apresentacao")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      30,
    );
  };

  return (
    <div id="levantamento-apresentacao" className="space-y-6 scroll-mt-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-brand-muted">
            Levantamento com o cliente
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold m-0 mt-1 bg-gradient-to-r from-brand-primary via-brand-secondary to-[#36c5d0] bg-clip-text text-transparent">
            Vamos entender a sua operação
          </h2>
          <p className="text-base text-brand-muted m-0 mt-1">
            Cada resposta monta o plano de implementação logo abaixo.
          </p>
        </div>
        <div className="min-w-[220px]" aria-label={`${pct}% do levantamento respondido`}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm text-brand-muted tabular-nums">
              {geral.feitas} de {geral.total} respostas
            </span>
            <span className="text-3xl font-extrabold text-brand-primary dark:text-white tabular-nums">
              {pct}%
            </span>
          </div>
          <div className="mt-1 h-2.5 rounded-full bg-brand-border overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-primary to-emerald-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <Stepper secoes={secoes} atual={atual} c={c} onSecao={onSecao} />

      <div className="rounded-2xl border border-brand-border bg-slate-100/50 dark:bg-white/[0.02] p-4 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="w-12 h-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center text-2xl"
            aria-hidden="true"
          >
            {ICONE_SECAO[atual.id] ?? "•"}
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-brand-muted tabular-nums">
              Etapa {indice + 1} de {secoes.length}
            </div>
            <h3 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white m-0">
              {atual.titulo}
            </h3>
          </div>
          {prog.total > 0 && (
            <span
              className={`text-sm font-bold px-3 py-1 rounded-full tabular-nums ${
                prog.feitas === prog.total
                  ? "bg-emerald-600 text-white"
                  : "bg-brand-primary/10 text-brand-primary dark:text-white"
              }`}
            >
              {prog.feitas === prog.total ? "Tudo respondido" : `${prog.feitas} de ${prog.total}`}
            </span>
          )}
        </div>

        {d.modulos.length === 0 && (
          <p className="text-sm rounded-xl px-4 py-3 border bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-500/30 m-0">
            Marque os módulos contratados em Dados do cliente para aparecerem Vendas, Produção,
            Compras e Financeiro.
          </p>
        )}

        <ChipsPlano titulo="Já faz parte do plano" itens={resumo.sempre} tom="verde" />

        {semProducao && (
          <p className="text-sm text-brand-muted m-0">
            Sem produção própria: a etapa de Produção saiu do cronograma.
          </p>
        )}

        {perguntas.length > 0 ? (
          <div className="space-y-4">
            {perguntas.map((p, i) => (
              <CardPergunta key={p.id} p={p} numero={i + 1} c={c} hook={hook} />
            ))}
          </div>
        ) : (
          <p className="text-base text-brand-muted m-0">Nenhuma pergunta nesta etapa.</p>
        )}

        {(resumo.momentoFinal.length > 0 || (atual.foraDoBasico?.length ?? 0) > 0) && (
          <div className="pt-4 border-t border-brand-border space-y-4">
            <ChipsPlano titulo="Fica para o momento final" itens={resumo.momentoFinal} tom="cinza" />
            <ChipsPlano titulo="Não entra no básico" itens={atual.foraDoBasico ?? []} tom="cinza" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {anterior ? (
          <button
            type="button"
            onClick={() => irPara(anterior.id)}
            className={`px-5 py-3 rounded-xl border-2 border-brand-border text-base font-semibold text-slate-700 dark:text-slate-200 hover:border-brand-primary ${FOCO}`}
          >
            ← {anterior.titulo}
          </button>
        ) : (
          <span />
        )}
        {proxima ? (
          <button
            type="button"
            onClick={() => irPara(proxima.id)}
            className={`px-6 py-3 rounded-xl bg-brand-primary text-white text-base font-bold shadow-lg hover:brightness-110 ${FOCO}`}
          >
            Próxima: {proxima.titulo} →
          </button>
        ) : (
          <a
            href="#kickoff-export-area"
            className={`px-6 py-3 rounded-xl bg-emerald-600 text-white text-base font-bold shadow-lg hover:brightness-110 no-underline ${FOCO}`}
          >
            Ver o plano montado ↓
          </a>
        )}
      </div>
    </div>
  );
}
