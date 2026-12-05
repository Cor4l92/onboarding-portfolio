import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { KickoffForm } from "../components/KickoffForm";
import { KanbanBoard } from "../components/KanbanBoard";
import { Timeline } from "../components/Timeline";
import { ExportButtons } from "../components/ExportButtons";
import { ReguaProgresso } from "../components/ReguaProgresso";
import { semOcultas } from "../lib/progresso";
import { CompartilharLink } from "../components/CompartilharLink";
import { Toast } from "../components/Toast";
import { Assinatura } from "../components/Assinatura";
import { LevantamentoKickoff } from "../components/LevantamentoKickoff";
import { MatrizLevantamento } from "../components/MatrizLevantamento";
import { MapaCronogramaApresentacao } from "../components/MapaCronogramaApresentacao";
import { ToggleModo } from "../components/ToggleModo";
import { useModoLevantamento } from "../hooks/useModoLevantamento";
import { useKickoff } from "../hooks/useKickoff";
import type { Bloco } from "../lib/blocks";
import { exportarRoteiroEtapa } from "../lib/roteiroExport";
import type { VersaoRoteiro } from "../lib/roteiroExport";
import { PageHero } from "../components/ui/PageHero";
import { StatCard } from "../components/ui/StatCard";
import { registrarAtividade } from "../lib/atividade";

interface ClienteOpcao {
  id: string;
  cliente_nome: string;
  fasePipe: string;
}

export function Home() {
  const hook = useKickoff();
  const { id } = useParams();
  const navigate = useNavigate();
  const rotaBase = "/kickoff";
  const loadedFor = useRef<string | null>(null);
  const [opcoes, setOpcoes] = useState<ClienteOpcao[]>([]);
  const [dadosAbertos, setDadosAbertos] = useState(true);
  const dadosRef = useRef<HTMLElement>(null);
  const d = hook.dadosCliente;
  const [modo, setModo] = useModoLevantamento();
  // O modo Apresentação só existe com o levantamento ligado; no modelo antigo vale o kanban.
  const apresentacao = hook.modeloNovo && modo === "apresentacao";

  const gerarRoteiro = async (bloco: Bloco, versao: VersaoRoteiro) => {
    try {
      await exportarRoteiroEtapa(hook.dadosCliente, bloco, hook.cronograma, versao);
      registrarAtividade("export.pdf", { entidade: "kickoffs", entidade_id: hook.dadosCliente.id ?? undefined, detalhes: { tela: "kickoff-roteiro", versao } });
      hook.setToast({
        msg: `Roteiro de ${bloco.nome} (${versao === "interna" ? "interno" : "cliente"}) gerado.`,
        tipo: "ok",
      });
    } catch (err) {
      hook.setToast({
        msg: err instanceof Error ? err.message : "Erro ao gerar o roteiro.",
        tipo: "erro",
      });
    }
  };

  useEffect(() => {
    supabase
      .from("kickoffs")
      .select("id, cliente_nome, fase_pipe")
      .order("criado_em", { ascending: false })
      .then(({ data }) =>
        setOpcoes(
          ((data ?? []) as { id: string; cliente_nome: string; fase_pipe: string }[]).map(
            (d) => ({ id: d.id, cliente_nome: d.cliente_nome, fasePipe: d.fase_pipe })
          )
        )
      );
  }, []);

  useEffect(() => {
    if (!id) {
      // Cliente que entra direto no Kickoff (sem passar pelo handoff).
      if (hook.dadosCliente.fasePipe === "handoff") {
        hook.updateCliente("fasePipe", "kickoff");
      }
      return;
    }
    if (loadedFor.current === id) return;
    if (hook.dadosCliente.id === id) {
      loadedFor.current = id;
      return;
    }
    loadedFor.current = id;
    hook.carregar(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <div className="landing-bg grain min-h-screen flex flex-col">

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 py-4 space-y-4">
        {/* Barra de seleção de cliente */}
        <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4 flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[220px]">
            <span className="block text-[11px] font-semibold text-brand-muted mb-1 uppercase tracking-wide">
              Cliente
            </span>
            <select
              value={id ?? ""}
              onChange={(e) =>
                navigate(e.target.value ? `${rotaBase}/${e.target.value}` : rotaBase)
              }
              className="w-full border border-slate-300 rounded-md px-2 py-2 bg-blue-50/70 dark:bg-slate-800 dark:text-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary"
            >
              <option value="">Selecione um cliente…</option>
              {opcoes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.cliente_nome}
                </option>
              ))}
            </select>
          </label>
        </div>

        <PageHero
          eyebrow="● Kickoff · Plano de implementação"
          titulo={hook.dadosCliente.nome || "Novo kickoff"}
          subtitulo="Módulos, cronograma e go-live combinados com o cliente."
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard tom="vidro" label="Módulos" valor={hook.dadosCliente.modulos.length} detalhe="selecionados" />
            <StatCard tom="vidro" label="Fases" valor={hook.blocosOrdenados.length} detalhe="no cronograma" />
            <StatCard tom="vidro" label="Duração" valor={hook.totalDias} detalhe="dias úteis previstos" />
            <StatCard tom="vidro" label="Go-live" valor={<span className="text-2xl md:text-3xl">{hook.goLive}</span>} detalhe="data prevista" />
          </div>
        </PageHero>

        <ReguaProgresso
          blocos={semOcultas(hook.blocosOrdenados, hook.dadosCliente.etapasOcultas)}
          etapasConcluidas={hook.dadosCliente.etapasConcluidas}
          onToggle={hook.toggleEtapaConcluida}
        />

        <section
          ref={dadosRef}
          className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4 max-w-4xl w-full mx-auto scroll-mt-4"
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setDadosAbertos((v) => !v)}
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              {dadosAbertos ? "Recolher dados do cliente ▴" : "Abrir dados do cliente ▾"}
            </button>
          </div>
          {dadosAbertos ? (
            <KickoffForm hook={hook} />
          ) : (
            <p className="text-sm text-brand-muted m-0">
              <span className="font-bold text-brand-primary">
                {d.nome || "Cliente sem nome"}
              </span>
              {" · "}
              {d.modulos.length ? d.modulos.join(", ") : "sem módulos marcados"}
              {d.dataInicio ? ` · início ${d.dataInicio.split("-").reverse().join("/")}` : ""}
            </p>
          )}
          {hook.dadosCliente.id && (
            <div className="mt-4 rounded-2xl border border-brand-border bg-white/80 dark:bg-white/[0.03] p-4">
              <CompartilharLink
                kickoffId={hook.dadosCliente.id}
                setToast={hook.setToast}
              />
            </div>
          )}
        </section>

        <LevantamentoKickoff
          hook={hook}
          modo={modo}
          onModo={setModo}
        />

        <section id="kickoff-export-area" className="space-y-4">
          {apresentacao ? (
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4 md:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-brand-muted">
                  Plano de implementação
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold m-0 mt-1 bg-gradient-to-r from-brand-primary via-brand-secondary to-[#36c5d0] bg-clip-text text-transparent inline-block">
                  Mapa das etapas
                </h2>
                <p className="text-base text-brand-muted m-0 mt-1">
                  O que vamos ver em cada etapa, montado pelas respostas do levantamento.
                </p>
              </div>
              <ToggleModo modo={modo} onMudar={setModo} />
            </div>
            <MapaCronogramaApresentacao
              blocos={hook.blocosOrdenados}
              cronograma={hook.cronograma}
              modulosSelecionados={hook.dadosCliente.modulos.length}
            />
          </div>
          ) : (
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-lg font-extrabold m-0 mb-1 bg-gradient-to-r from-brand-primary via-brand-secondary to-[#36c5d0] bg-clip-text text-transparent inline-block">
                Cronograma do Kickoff
              </h2>
              {hook.modeloNovo && <ToggleModo modo={modo} onMudar={setModo} />}
            </div>
            <p className="text-xs text-brand-muted m-0 mb-3">
              Arraste as colunas pelo ↕ (ou foque nele e use espaço + setas) para reordenar as fases (as marcadas
              como "fixa" não mudam de lugar).
              {hook.modeloNovo &&
                " Os tópicos vêm do levantamento: o número ao lado é a pergunta de origem, – risca um tópico e ↺ faz ele voltar."}
            </p>
            <KanbanBoard
              fixosTopo={hook.blocosFixosTopo}
              arrastaveis={hook.blocosArrastaveis}
              fixosAntesRodape={hook.blocosAntesRodape}
              fixoRodape={hook.blocoFixoRodape}
              ordem={hook.ordemBlocos}
              modulosSelecionados={hook.dadosCliente.modulos.length}
              onReorder={hook.setOrdemBlocos}
              onRoteiro={gerarRoteiro}
              edicao={
                hook.modeloNovo
                  ? {
                      onAlternarItem: (blocoId, item) =>
                        hook.alternarItemBloco(
                          blocoId,
                          item,
                          item.estadoResposta ?? item.estado,
                        ),
                      onAdicionarTopico: hook.adicionarTopicoBloco,
                      onRemoverTopico: hook.removerTopicoBloco,
                    }
                  : undefined
              }
            />
          </div>
          )}
          {hook.modeloNovo && (
            <MatrizLevantamento
              cliente={d.nome}
              blocos={hook.blocosOrdenados}
              onCopiado={(ok) =>
                hook.setToast(
                  ok
                    ? { msg: "Resumo do levantamento copiado.", tipo: "ok" }
                    : { msg: "Não foi possível copiar.", tipo: "erro" },
                )
              }
            />
          )}
          <Timeline
            cronograma={hook.cronograma}
            totalDias={hook.totalDias}
            goLive={hook.goLive}
          />
        </section>

        {/* Barra de ações fixa no rodapé da tela: Salvar é o primário. */}
        <div className="sticky bottom-3 z-30 print:hidden">
          <div className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/90 dark:bg-[#0b1430]/90 backdrop-blur-xl shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <ExportButtons hook={hook} rotaBase={rotaBase} />
            {hook.dadosCliente.id ? (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(hook.dadosCliente.id!);
                    hook.setToast({ msg: "ID copiado.", tipo: "ok" });
                  } catch {
                    hook.setToast({ msg: "Não foi possível copiar.", tipo: "erro" });
                  }
                }}
                className="text-[11px] font-mono text-brand-muted rounded-lg border border-brand-border px-2 py-1 hover:text-brand-primary hover:border-brand-primary"
                title="Copiar ID do kickoff"
              >
                ID {hook.dadosCliente.id.slice(0, 8)}… ⧉
              </button>
            ) : (
              <span className="text-[11px] text-brand-muted">Ainda não salvo</span>
            )}
          </div>
        </div>
      </main>

      <Assinatura />

      {hook.toast && (
        <Toast
          msg={hook.toast.msg}
          tipo={hook.toast.tipo}
          onClose={() => hook.setToast(null)}
        />
      )}
    </div>
  );
}
