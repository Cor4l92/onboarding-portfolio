import { useAuth } from "../hooks/useAuth";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { UseKickoff } from "../hooks/useKickoff";
import type { ModoLevantamento } from "../hooks/useModoLevantamento";
import { textoEquipe } from "../lib/levantamentoEquipe";
import {
  BLOCO_DA_SECAO,
  alertaAtivo,
  blocosLigados,
  criarContexto,
  detalheAtivo,
  perguntasDaSecao,
  progressoGeral,
  progressoSecao,
  respondida,
  resumoDaSecao,
  secoesVisiveis,
  temDadosLevantamento,
} from "../lib/levantamento";
import type {
  Contexto,
  InfoSecao,
  Pergunta,
  SecaoId,
  ValorResposta,
} from "../lib/levantamento";
import { SimNao } from "./SimNao";
import { ToggleModo } from "./ToggleModo";
import { LevantamentoApresentacao } from "./LevantamentoApresentacao";
import { BotaoComparativoProducao, PERGUNTA_MODO_PRODUCAO } from "./ComparativoModoProducao";
import { registrarAtividade } from "../lib/atividade";

interface Props {
  hook: UseKickoff;
  /** Apresentação (reunião com o cliente) ou Analista (controles completos). */
  modo: ModoLevantamento;
  onModo: (m: ModoLevantamento) => void;
}

const NOME_BLOCO: Record<string, string> = {
  kickoff: "Kickoff",
  implementacao: "Implementação",
  "validacao-implementacao": "Validação da implementação",
  vendas: "Vendas",
  producao: "Produção",
  compras: "Compras e estoque",
  financeiro: "Financeiro",
  "momento-final": "Momento final",
};

const cardCls =
  "rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4";
const inputCls = "w-full border border-slate-300 bg-blue-50/70 focus:bg-white rounded-md px-2 py-1.5 text-sm";

function Selo({ children, cor }: { children: ReactNode; cor: "laranja" | "verde" | "cinza" }) {
  const cls = {
    laranja:
      "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-500/10 dark:text-orange-300 dark:border-orange-500/30",
    verde:
      "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/30",
    cinza:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:border-white/10",
  }[cor];
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${cls}`}>
      {children}
    </span>
  );
}

function Opcoes({
  p,
  valor,
  onEscolher,
}: {
  p: Pergunta;
  valor: ValorResposta | undefined;
  onEscolher: (v: string | undefined) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {(p.opcoes ?? []).map((o) => {
        const marcado = valor === o.valor;
        return (
          <button
            key={o.valor}
            type="button"
            onClick={() => onEscolher(marcado ? undefined : o.valor)}
            className={`text-left px-3 py-2 rounded-md border text-sm leading-snug ${
              marcado
                ? "border-brand-primary bg-brand-primary/10"
                : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-white/[0.03] hover:border-brand-primary/50"
            }`}
            aria-pressed={marcado}
          >
            <span className="font-medium">{o.label}</span>
            {o.descricao && (
              <>
                <br />
                <span className="text-xs text-brand-muted">{o.descricao}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Multipla({
  p,
  valor,
  onMudar,
}: {
  p: Pergunta;
  valor: ValorResposta | undefined;
  onMudar: (v: string[]) => void;
}) {
  const lista = Array.isArray(valor) ? valor : [];
  return (
    <div className="flex flex-wrap gap-2">
      {(p.opcoes ?? []).map((o) => {
        const marcado = lista.includes(o.valor);
        return (
          <label
            key={o.valor}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md border cursor-pointer text-sm ${
              marcado
                ? "border-brand-primary bg-brand-primary/10"
                : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-white/[0.03] hover:border-brand-primary/50"
            }`}
          >
            <input
              type="checkbox"
              checked={marcado}
              onChange={() =>
                onMudar(marcado ? lista.filter((x) => x !== o.valor) : [...lista, o.valor])
              }
              className="accent-brand-primary"
            />
            <span className="font-medium">{o.label}</span>
          </label>
        );
      })}
    </div>
  );
}

function LinhaPergunta({ p, c, hook }: { p: Pergunta; c: Contexto; hook: UseKickoff }) {
  const v = c.r(p.id);
  const lev = hook.dadosCliente.levantamento;
  const chave = p.espelho ? p.espelho.de : p.id;
  const doHandoff = lev.doHandoff.includes(chave);
  const ligados = blocosLigados(p.id);
  // Só vale mostrar quando a resposta mexe em outra etapa além da da própria aba.
  const liga = ligados.some((b) => b !== BLOCO_DA_SECAO[p.secao])
    ? ligados.map((b) => NOME_BLOCO[b] ?? b)
    : [];
  const mostrarAlerta = alertaAtivo(p, v);
  const mostrarDetalhe = detalheAtivo(p, v);
  const controleEmbaixo =
    p.tipo === "texto" || p.tipo === "multi" || (p.opcoes?.length ?? 0) > 3;

  const controle = (() => {
    switch (p.tipo) {
      case "simnao":
        return (
          <SimNao
            value={v === true ? true : v === false ? false : null}
            onChange={(x) => hook.responder(p.id, x)}
            onLimpar={() => hook.responder(p.id, undefined)}
          />
        );
      case "opcao":
        return <Opcoes p={p} valor={v} onEscolher={(x) => hook.responder(p.id, x)} />;
      case "multi":
        return (
          <Multipla
            p={p}
            valor={v}
            onMudar={(x) => hook.responder(p.id, x.length ? x : undefined)}
          />
        );
      case "texto":
        return (
          <textarea
            value={typeof v === "string" ? v : ""}
            onChange={(e) => hook.responder(p.id, e.target.value || undefined)}
            rows={4}
            className={inputCls}
            placeholder="Resposta do cliente"
          />
        );
    }
  })();

  return (
    <div className="py-3 border-b border-brand-border last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[240px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded ${
                respondida(p, c)
                  ? "bg-brand-primary text-white"
                  : "bg-brand-primary/10 text-brand-primary"
              }`}
              title={respondida(p, c) ? "Respondida" : "Sem resposta"}
            >
              {p.id}
            </span>
            <span className="text-sm font-semibold text-slate-800 dark:text-white">
              {p.texto}
            </span>
            {p.portao && <Selo cor="laranja">define o bloco</Selo>}
            {p.avaliar && <Selo cor="verde">sugestão a avaliar</Selo>}
            {doHandoff && <Selo cor="cinza">veio do Handoff</Selo>}
            {p.espelho && <Selo cor="cinza">mesma resposta da {p.espelho.de}</Selo>}
          </div>
          {p.ajuda && <p className="text-xs text-brand-muted mt-1 m-0">{p.ajuda}</p>}
          {liga.length > 0 && (
            <p className="text-[11px] text-brand-muted mt-1 m-0">Liga: {liga.join(" · ")}</p>
          )}
          {p.id === PERGUNTA_MODO_PRODUCAO && <BotaoComparativoProducao className="mt-1 text-xs" />}
        </div>
        {!controleEmbaixo && <div className="max-w-full">{controle}</div>}
      </div>
      {controleEmbaixo && <div className="mt-2">{controle}</div>}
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
          className="mt-2 px-3 py-1.5 rounded-md border border-brand-primary text-brand-primary text-xs font-semibold hover:bg-brand-primary/10"
        >
          Trazer ponto focal, multiplicador e usuários
        </button>
      )}
      {mostrarDetalhe &&
        (p.detalheLongo ? (
          <textarea
            value={c.detalhe(p.id)}
            onChange={(e) => hook.setDetalheLevantamento(p.id, e.target.value)}
            rows={4}
            className={`${inputCls} mt-2`}
            placeholder={p.detalhe}
          />
        ) : (
          <input
            type="text"
            value={c.detalhe(p.id)}
            onChange={(e) => hook.setDetalheLevantamento(p.id, e.target.value)}
            className={`${inputCls} mt-2`}
            placeholder={p.detalhe}
          />
        ))}
      {mostrarAlerta && (
        <div className="mt-2 text-xs rounded-md px-3 py-2 border bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-500/30">
          <span className="font-semibold">Alinhar: </span>
          {p.alerta}
        </div>
      )}
    </div>
  );
}

function ListaResumo({
  titulo,
  itens,
  cor,
}: {
  titulo: string;
  itens: string[];
  cor: "verde" | "cinza";
}) {
  if (!itens.length) return null;
  const cls =
    cor === "verde"
      ? "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-200 dark:border-emerald-500/30"
      : "bg-slate-50 text-slate-700 border-slate-200 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/10";
  return (
    <div className={`rounded-md border px-3 py-2 my-2 ${cls}`}>
      <div className="text-[11px] font-bold uppercase tracking-wide mb-1">{titulo}</div>
      <ul className="list-disc pl-4 m-0 space-y-0.5 text-xs">
        {itens.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function Secao({
  secao,
  c,
  hook,
  soSemResposta,
}: {
  secao: InfoSecao;
  c: Contexto;
  hook: UseKickoff;
  soSemResposta: boolean;
}) {
  const resumo = resumoDaSecao(secao.id, c);
  const perguntas = perguntasDaSecao(secao.id, c).filter(
    (p) => !soSemResposta || !respondida(p, c),
  );
  const semProducao = secao.id === "producao" && c.r("3.0") === false;
  return (
    <div>
      <ListaResumo titulo="Sempre entra" itens={resumo.sempre} cor="verde" />
      {semProducao && (
        <p className="text-xs text-brand-muted my-2">
          Sem produção própria: o bloco de Produção saiu do cronograma.
        </p>
      )}
      {perguntas.length === 0 ? (
        <p className="text-sm text-brand-muted my-3">
          {soSemResposta ? "Tudo respondido nesta parte." : "Nenhuma pergunta nesta parte."}
        </p>
      ) : (
        <div>
          {perguntas.map((p) => (
            <LinhaPergunta key={p.id} p={p} c={c} hook={hook} />
          ))}
        </div>
      )}
      <ListaResumo titulo="Fica para o momento final" itens={resumo.momentoFinal} cor="cinza" />
      {secao.foraDoBasico && (
        <ListaResumo titulo="Não entra no básico" itens={secao.foraDoBasico} cor="cinza" />
      )}
    </div>
  );
}

/**
 * Levantamento por perguntas-chave do kickoff: as respostas montam os blocos do
 * cronograma logo abaixo (regra de 08/09/2026: "não" risca o item, não apaga).
 */
export function LevantamentoKickoff({ hook, modo, onModo }: Props) {
  const { canAccess } = useAuth();
  // Iniciar o levantamento é o que a permissão kickoff-novo liberava (admin vê).
  const podeIniciar = canAccess("kickoff-novo");
  const d = hook.dadosCliente;
  const c = useMemo(() => criarContexto(d), [d]);
  const [aba, setAba] = useState<SecaoId>("abertura");
  const [soSemResposta, setSoSemResposta] = useState(false);

  const ligado = hook.modeloNovo;
  const alternar = () => {
    if (ligado) {
      if (
        temDadosLevantamento(d.levantamento) &&
        !window.confirm(
          "Este cliente já tem respostas no levantamento. Ao desligar, o cronograma volta ao modelo antigo (pelos módulos). As respostas NÃO são apagadas: ficam guardadas e voltam se você ligar de novo. Continuar?",
        )
      )
        return;
      hook.voltarModeloAntigo();
      registrarAtividade("levantamento.desligar", { entidade: "kickoffs", entidade_id: d.id ?? undefined });
    } else {
      if (!podeIniciar) return;
      hook.iniciarLevantamento();
      registrarAtividade("levantamento.ligar", { entidade: "kickoffs", entidade_id: d.id ?? undefined });
    }
  };
  const bloqueado = !ligado && !podeIniciar;
  const toggleLevantamento = (
    <div className="rounded-xl border border-brand-primary/30 bg-brand-primary/5 px-4 py-3">
      <label
        className={`flex items-center gap-3 ${bloqueado ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
      >
        <button
          type="button"
          role="switch"
          aria-checked={ligado}
          aria-label="Este cliente terá levantamento por perguntas-chave"
          disabled={bloqueado}
          onClick={alternar}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${ligado ? "bg-brand-primary" : "bg-gray-300 dark:bg-white/20"}`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${ligado ? "translate-x-5" : "translate-x-0.5"}`}
          />
        </button>
        <span className="text-sm font-semibold text-brand-primary">
          Este cliente terá levantamento por perguntas-chave
        </span>
        <span
          className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${ligado ? "bg-brand-primary text-white" : "bg-gray-200 text-gray-700 dark:bg-white/10 dark:text-gray-200"}`}
        >
          {ligado ? "Sim, modelo novo" : "Não, modelo antigo"}
        </span>
      </label>
      <p className="text-xs text-brand-muted m-0 mt-2">
        {ligado
          ? "Os blocos do cronograma são montados pelas respostas abaixo."
          : "O cronograma segue o modelo antigo, montado só pelos módulos contratados."}
        {hook.podeVoltarModeloAntigo && (
          <strong> Alteração ainda não salva: vale ao clicar em Salvar.</strong>
        )}
      </p>
      {bloqueado && (
        <p className="text-xs text-brand-muted m-0 mt-1 italic">
          Para ligar o levantamento neste cliente, peça a permissão “Kickoff
          (levantamento)” a um administrador.
        </p>
      )}
    </div>
  );

  if (!ligado) {
    return (
      <section className={cardCls}>
        {toggleLevantamento}
        <p className="text-sm text-brand-muted m-0 mt-4">
          Ao ligar, os blocos passam a ser montados pelas respostas e o que já
          foi respondido no Handoff chega pré-marcado.
          {temDadosLevantamento(d.levantamento) &&
            " As respostas já feitas para este cliente continuam guardadas."}
        </p>
      </section>
    );
  }

  // Topo dos dois modos: liga/desliga o levantamento deste cliente e troca o modo.
  const topo = (
    <div className="flex flex-wrap items-start gap-3 mb-4">
      <div className="flex-1 min-w-[280px]">{toggleLevantamento}</div>
      <ToggleModo modo={modo} onMudar={onModo} />
    </div>
  );

  const secoes = secoesVisiveis(c);
  const atual = secoes.find((s) => s.id === aba) ?? secoes[0];
  const geral = progressoGeral(c);
  const pct = geral.total ? Math.round((geral.feitas / geral.total) * 100) : 0;

  if (modo === "apresentacao") {
    return (
      <section className={`${cardCls} md:p-6`}>
        {topo}
        <LevantamentoApresentacao
          hook={hook}
          c={c}
          secoes={secoes}
          atual={atual}
          onSecao={setAba}
        />
      </section>
    );
  }

  return (
    <section className={cardCls}>
      {topo}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <h2 className="text-lg font-bold text-brand-primary m-0">
            Levantamento por perguntas-chave
          </h2>
          <p className="text-xs text-brand-muted m-0 mt-1">
            Responda com o cliente. Os blocos do cronograma logo abaixo se montam
            com as respostas: Sim entra, Não fica riscado, sem resposta fica "a
            confirmar".
          </p>
        </div>
        <div className="min-w-[200px]">
          <div className="flex items-baseline justify-between text-xs text-brand-muted mb-1">
            <span>
              {geral.feitas} de {geral.total} respondidas
            </span>
            <span className="font-bold text-brand-primary tabular-nums">{pct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-brand-border overflow-hidden">
            <div className="h-full bg-brand-primary" style={{ width: `${pct}%` }} />
          </div>
          <label className="flex items-center gap-1.5 mt-2 text-xs text-brand-muted cursor-pointer">
            <input
              type="checkbox"
              checked={soSemResposta}
              onChange={(e) => setSoSemResposta(e.target.checked)}
              className="accent-brand-primary"
            />
            Mostrar só as sem resposta
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3" role="tablist">
        {secoes.map((s) => {
          const prog = progressoSecao(s.id, c);
          const ativa = s.id === atual.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => setAba(s.id)}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${
                ativa
                  ? "bg-brand-primary text-white border-brand-primary"
                  : "border-brand-border text-brand-muted hover:border-brand-primary/50 bg-blue-50/70 dark:bg-white/[0.03]"
              }`}
            >
              {s.titulo}{" "}
              <span className="tabular-nums opacity-80">
                {prog.feitas}/{prog.total}
              </span>
            </button>
          );
        })}
      </div>

      {d.modulos.length === 0 && (
        <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
          Marque os módulos contratados em Dados do cliente para aparecerem as
          perguntas de Vendas, Produção, Compras e Financeiro.
        </p>
      )}

      <Secao
        secao={atual}
        c={c}
        hook={hook}
        soSemResposta={soSemResposta}
      />
    </section>
  );
}
