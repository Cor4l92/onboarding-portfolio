import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Assinatura } from "../components/Assinatura";
import { Toast } from "../components/Toast";
import { ReguaProgresso } from "../components/ReguaProgresso";
import { formatarRegimesPorCnpj, useKickoff } from "../hooks/useKickoff";
import { useAuth } from "../hooks/useAuth";
import { FASES_KANBAN, FASE_LABEL } from "../lib/fases";
import {
  FASE_ONBOARDING_CONCLUIDO,
  MAX_MENSAGEM_LINK,
  MAX_RESUMO_CLIENTE,
  percentualEtapas,
  semOcultas,
} from "../lib/progresso";
import { TreinamentosCliente } from "../components/TreinamentosCliente";
import { CompartilharLink } from "../components/CompartilharLink";
import { PageHero } from "../components/ui/PageHero";
import { botaoPrimarioCls } from "../components/ui/estilos";

function fmtDataISO(iso: string): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-5 md:p-6">
      <h2 className="text-lg font-extrabold m-0 mb-4 text-brand-primary">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function Campo({ label, valor }: { label: string; valor: ReactNode }) {
  const vazio =
    valor === null ||
    valor === undefined ||
    valor === "" ||
    (Array.isArray(valor) && valor.length === 0);
  return (
    <div>
      <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wide mb-0.5">
        {label}
      </div>
      <div className="text-sm text-brand-primary whitespace-pre-wrap break-words">
        {vazio ? <span className="text-brand-muted">—</span> : valor}
      </div>
    </div>
  );
}

const simNao = (b: boolean | undefined | null) => (b ? "Sim" : "Não");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ClienteDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const hook = useKickoff();
  const { canAccess } = useAuth();
  const podeEditar = canAccess("historico");
  const { dadosCliente: d } = hook;
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!id || loadedFor.current === id) return;
    loadedFor.current = id;
    hook.carregar(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Mesma regra dos cards e do link público: etapas marcadas, em qualquer ordem.
  const onboardingConcluido = d.fasePipe === FASE_ONBOARDING_CONCLUIDO;
  // Etapas marcadas como "não se aplica" saem da régua e do percentual.
  const blocosCliente = semOcultas(hook.blocosOrdenados, d.etapasOcultas);
  const pct = percentualEtapas(blocosCliente, d.etapasConcluidas, onboardingConcluido);
  const camposLink = hook.camposCompartilhamentoDisponiveis;
  const campoTexto =
    "w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary";

  const fase = FASES_KANBAN.find((f) => f.id === (d.fasePipe || "handoff"));
  const h = d.handoff;

  const linkBtn =
    "px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors";

  return (
    <div className="landing-bg grain min-h-screen flex flex-col">

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 py-4 space-y-4">
        {hook.carregando && (
          <p className="text-center text-brand-muted text-sm py-8">Carregando…</p>
        )}

        {!hook.carregando && !d.id && (
          <p className="text-center text-brand-muted text-sm py-8">
            Cliente não encontrado.{" "}
            <Link to="/historico" className="text-brand-primary underline">
              Voltar ao histórico
            </Link>
          </p>
        )}

        {d.id && (
          <>
            {/* Cabeçalho: nome em destaque, fase e progresso */}
            <PageHero
              eyebrow={
                <button
                  type="button"
                  onClick={() => navigate(podeEditar ? "/historico" : "/clientes")}
                  className="text-sky-200 hover:text-white transition-colors"
                >
                  ← Voltar · Cliente
                </button>
              }
              titulo={d.nome}
              subtitulo={
                <span className="inline-flex items-center gap-2 font-semibold">
                  {fase?.icon} {FASE_LABEL[d.fasePipe] ?? d.fasePipe}
                </span>
              }
              acoes={
                <div className="flex items-center gap-4 bg-white/10 border border-white/15 rounded-2xl px-5 py-3">
                  <div className="text-4xl font-extrabold tabular-nums">{pct}%</div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-white/75 leading-tight">
                    da régua
                    <div className="mt-1 h-1.5 w-24 rounded-full bg-white/20 overflow-hidden">
                      <div className="h-full bg-sky-300" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                </div>
              }
            />
            <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-5">

              {/* Fase do pipeline */}
              {podeEditar ? (
                <div className="flex items-end gap-3 flex-wrap">
                  <label className="block">
                    <span className="block text-[11px] font-semibold text-brand-muted mb-1 uppercase tracking-wide">
                      Fase atual do pipeline
                    </span>
                    <select
                      value={d.fasePipe || "handoff"}
                      onChange={(e) => hook.updateCliente("fasePipe", e.target.value)}
                      className="border border-slate-300 rounded-md px-2 py-2 bg-blue-50/70 font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary dark:bg-slate-800"
                      style={{ color: fase?.cor }}
                    >
                      {FASES_KANBAN.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.icon} {f.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => hook.salvar()}
                    disabled={hook.salvando}
                    className={botaoPrimarioCls}
                  >
                    {hook.salvando ? "Salvando…" : "Salvar alterações"}
                  </button>
                </div>
              ) : (
                <div>
                  <span className="block text-[11px] font-semibold text-brand-muted mb-1 uppercase tracking-wide">
                    Fase atual do pipeline
                  </span>
                  <span className="font-semibold" style={{ color: fase?.cor }}>
                    {fase?.icon} {FASE_LABEL[d.fasePipe] ?? d.fasePipe}
                  </span>
                </div>
              )}

              {/* Atalhos para as telas de edição */}
              {podeEditar && (
                <div className="flex gap-2 flex-wrap mt-4 pt-4 border-t border-brand-border">
                  <Link to={`/handoff/${d.id}`} className={`${linkBtn} bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-200`}>
                    📝 Editar Handoff
                  </Link>
                  <Link to={`/kickoff/${d.id}`} className={`${linkBtn} bg-brand-primary/5 border-brand-primary/20 text-brand-primary hover:bg-brand-primary/15`}>
                    🚀 Editar Kickoff
                  </Link>
                  <Link to={`/checklist/${d.id}`} className={`${linkBtn} bg-cyan-50 border-cyan-200 text-cyan-700 hover:bg-cyan-100`}>
                    ✅ Checklist
                  </Link>
                  <Link to={`/handoff-sucesso/${d.id}`} className={`${linkBtn} bg-violet-50 border-violet-200 text-violet-700 hover:bg-violet-100`}>
                    🔁 Handoff 1º Sucesso
                  </Link>
                  <Link to={`/primeiro-sucesso/${d.id}`} className={`${linkBtn} bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100`}>
                    🎉 1º Sucesso
                  </Link>
                </div>
              )}
            </div>

            {/* Régua de etapas + treinamentos com gravações (o mesmo aparece no link do cliente) */}
            <Secao titulo="Treinamentos e progresso">
              <ReguaProgresso
                blocos={blocosCliente}
                etapasConcluidas={d.etapasConcluidas}
                onToggle={podeEditar ? hook.toggleEtapaConcluida : undefined}
                onboardingConcluido={onboardingConcluido}
              />
              <div className="mt-4">
                <TreinamentosCliente
                  blocos={hook.blocosOrdenados}
                  etapasConcluidas={d.etapasConcluidas}
                  gravacoes={d.gravacoes}
                  onboardingConcluido={onboardingConcluido}
                  onToggle={podeEditar ? hook.toggleEtapaConcluida : undefined}
                  onAdicionarGravacao={podeEditar ? hook.adicionarGravacao : undefined}
                  onRemoverGravacao={podeEditar ? hook.removerGravacao : undefined}
                  gravacoesDisponiveis={hook.gravacoesDisponiveis}
                  ocultas={d.etapasOcultas}
                  onAlternarOculta={podeEditar && camposLink ? hook.toggleEtapaOculta : undefined}
                />
              </div>
              {podeEditar && (
                <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-[11px] text-brand-muted m-0">
                    Marque os treinamentos feitos, em qualquer ordem, e cole o link da
                    gravação de cada um. O cliente vê tudo pelo link compartilhado.
                    {!hook.gravacoesDisponiveis &&
                      " Links de gravação ficam disponíveis depois da atualização do banco."}
                  </p>
                  <button
                    type="button"
                    onClick={() => hook.salvar()}
                    disabled={hook.salvando}
                    className={botaoPrimarioCls}
                  >
                    {hook.salvando ? "Salvando…" : "Salvar treinamentos"}
                  </button>
                </div>
              )}
            </Secao>

            {/* Link do cliente: resumo (aparece no link) + mensagem (vai junto ao enviar) */}
            {podeEditar && d.id && (
              <Secao titulo="Link do cliente">
                {camposLink ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="block text-[11px] font-semibold text-brand-muted uppercase tracking-wide mb-1">
                        Resumo do estado do cliente (aparece no link)
                      </span>
                      <textarea
                        value={d.resumoCliente}
                        maxLength={MAX_RESUMO_CLIENTE}
                        rows={6}
                        onChange={(e) => hook.updateCliente("resumoCliente", e.target.value)}
                        placeholder="Ex.: Implementação concluída e Vendas em uso. Próximo passo: treinamento de Compras na semana que vem."
                        className={campoTexto}
                      />
                      <span className="block text-[11px] text-brand-muted mt-1">
                        O cliente lê este texto. {d.resumoCliente.length}/{MAX_RESUMO_CLIENTE}
                      </span>
                    </label>
                    <label className="block">
                      <span className="block text-[11px] font-semibold text-brand-muted uppercase tracking-wide mb-1">
                        Mensagem para enviar junto com o link
                      </span>
                      <textarea
                        value={d.mensagemLink}
                        maxLength={MAX_MENSAGEM_LINK}
                        rows={6}
                        onChange={(e) => hook.updateCliente("mensagemLink", e.target.value)}
                        placeholder="Ex.: Olá! Segue o acompanhamento do seu onboarding, com as gravações dos treinamentos."
                        className={campoTexto}
                      />
                      <span className="block text-[11px] text-brand-muted mt-1">
                        Vai no WhatsApp ou na cópia, antes do link. Não aparece na página. {d.mensagemLink.length}/{MAX_MENSAGEM_LINK}
                      </span>
                    </label>
                  </div>
                ) : (
                  <p className="text-[11px] text-brand-muted m-0">
                    Resumo, mensagem e ocultar etapa ficam disponíveis depois da atualização do banco.
                  </p>
                )}
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => hook.salvar()}
                    disabled={hook.salvando}
                    className={botaoPrimarioCls}
                  >
                    {hook.salvando ? "Salvando…" : "Salvar link do cliente"}
                  </button>
                </div>
                <div className="mt-4 rounded-2xl border border-brand-border bg-white/80 dark:bg-white/[0.03] p-4">
                  <CompartilharLink
                    kickoffId={d.id}
                    setToast={hook.setToast}
                    mensagem={camposLink ? d.mensagemLink : undefined}
                  />
                  {camposLink && (
                    <p className="text-[11px] text-brand-muted mt-2 m-0">
                      Salve antes de enviar: o link mostra o que está gravado.
                    </p>
                  )}
                </div>
              </Secao>
            )}

            {/* Dados gerais */}
            <Secao titulo="Dados gerais">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Campo label="CNPJ" valor={d.cnpj} />
                <Campo
                  label="Regime fiscal"
                  valor={formatarRegimesPorCnpj(h.regimesPorCnpj, d.regimeFiscal)}
                />
                {h.obsFiscal?.trim() && (
                  <Campo label="Observações fiscais" valor={h.obsFiscal} />
                )}
                <Campo
                  label="Módulos contratados"
                  valor={d.modulos.map(cap).join(", ")}
                />
                <Campo label="Nº de usuários" valor={d.numeroUsuarios} />
                <Campo label="Data de início" valor={fmtDataISO(d.dataInicio)} />
                <Campo label="Go-live pretendido" valor={fmtDataISO(d.goLivePretendido)} />
                <Campo label="Importa planilhas" valor={simNao(d.importaPlanilhas)} />
                <Campo label="Emite SPED" valor={simNao(d.emiteSped)} />
                <Campo label="Tipos de NF" valor={d.tiposNotaFiscal.join(", ")} />
                <Campo label="Tem integrações" valor={simNao(d.temIntegracoes)} />
                <Campo label="Integrações" valor={d.integracoes} />
                <Campo
                  label="Sistema anterior"
                  valor={d.temSistemaAnterior ? d.sistemaAnterior || "Sim" : "Não"}
                />
              </div>
            </Secao>

            {/* Contatos */}
            <Secao titulo="Contatos">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Campo
                  label="Ponto focal"
                  valor={
                    [d.pontoFocal.nome, d.pontoFocal.cargo, d.pontoFocal.telefone, d.pontoFocal.email]
                      .filter(Boolean)
                      .join(" · ")
                  }
                />
                <Campo
                  label="Usuário multiplicador"
                  valor={
                    [d.usuarioMultiplicador.nome, d.usuarioMultiplicador.cargo, d.usuarioMultiplicador.telefone, d.usuarioMultiplicador.email]
                      .filter(Boolean)
                      .join(" · ")
                  }
                />
              </div>
              {d.usuariosParticipantes.length > 0 && (
                <div className="mt-4">
                  <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wide mb-2">
                    Usuários participantes
                  </div>
                  <ul className="space-y-1.5">
                    {d.usuariosParticipantes.map((u, i) => (
                      <li key={i} className="text-sm text-brand-primary border border-brand-border rounded-lg px-3 py-2 bg-slate-100/60 dark:bg-white/[0.03]">
                        <span className="font-semibold">{u.nome || "—"}</span>
                        {u.cargo && <span className="text-brand-muted"> · {u.cargo}</span>}
                        {u.modulos.length > 0 && (
                          <span className="text-brand-muted"> · {u.modulos.map(cap).join(", ")}</span>
                        )}
                        {(u.telefone || u.email) && (
                          <span className="text-brand-muted"> · {[u.telefone, u.email].filter(Boolean).join(" / ")}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Secao>

            {/* Estratégia / Kickoff */}
            <Secao titulo="Estratégia & objetivos">
              <div className="grid grid-cols-1 gap-4">
                <Campo label="Dores" valor={d.dores} />
                <Campo label="Desafios" valor={d.desafios} />
                <Campo label="Primeiro sucesso do cliente" valor={d.primeiroSucessoCliente} />
                <Campo label="Customizações" valor={d.customizacoes} />
                <Campo label="Participantes por módulo" valor={d.participantesModulos} />
                <Campo label="Resumo da reunião" valor={d.resumoReuniao} />
                <Campo label="Observação do kickoff" valor={d.observacaoKickoff} />
                <Campo label="Notas" valor={d.notas} />
              </div>
            </Secao>

            {/* Handoff */}
            <Secao titulo="Handoff (contexto do comercial)">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Campo label="Participantes" valor={h.participantes} />
                <Campo label="Data do handoff" valor={fmtDataISO(h.data)} />
                <Campo label="Ramo de atividade" valor={h.ramoAtividade} />
                <Campo label="Múltiplos logins" valor={simNao(h.multiplosLogins)} />
                <Campo label="Obs. de acessos" valor={h.obsAcessos} />
                <Campo label="Obs. fiscais e tributárias" valor={h.obsFiscal} />
                <Campo label="Integrações necessárias" valor={h.integracoesNecessarias.join(", ")} />
                <Campo label="Origem dos dados (importação)" valor={h.origemDadosImportacao} />
                <Campo label="Tipo de produção" valor={h.tipoProducao} />
                <Campo label="Complexidade de composições" valor={h.complexidadeComposicoes} />
                <Campo label="Grades de produto" valor={simNao(h.gradesProduto)} />
                <Campo label="Roteiro de produção" valor={simNao(h.roteiroProducao)} />
                <Campo label="Controle de lote" valor={simNao(h.controleLote)} />
                <Campo label="Controle de série" valor={simNao(h.controleSerie)} />
                <Campo label="Acesso ao ambiente" valor={simNao(h.acessoAmbiente)} />
                <Campo label="Kickoff agendado" valor={simNao(h.kickoffAgendado)} />
                <Campo label="Funcionalidades não usadas" valor={h.funcionalidadesNaoUsadas} />
                <Campo label="Funcionalidade específica" valor={h.funcionalidadeEspecifica} />
                <Campo label="Obs. de produção" valor={h.obsProducao} />
              </div>
              {h.anotacoesEstrategicas && (
                <div className="mt-4">
                  <Campo label="Anotações estratégicas" valor={h.anotacoesEstrategicas} />
                </div>
              )}
            </Secao>

            <div className="text-center text-xs text-brand-muted pb-2">
              Fase atual:{" "}
              <span className="font-bold" style={{ color: fase?.cor }}>
                {fase?.icon} {FASE_LABEL[d.fasePipe] ?? d.fasePipe}
              </span>
            </div>
          </>
        )}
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
