import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  blocosNaOrdemFinal,
  getBlocosVisiveis,
} from "../lib/blocks";
import type { Bloco, EtapaCronograma } from "../lib/blocks";
import { modeloNovo, normalizarLevantamento } from "../lib/levantamento";
import { Timeline } from "../components/Timeline";
import { ReguaProgresso } from "../components/ReguaProgresso";
import { StatCard } from "../components/ui/StatCard";
import { TreinamentosCliente } from "../components/TreinamentosCliente";
import { normalizarGravacoes, normalizarIds, percentualEtapas, semOcultas } from "../lib/progresso";

interface SharedPayload {
  cliente_nome: string | null;
  modulos: string[] | null;
  customizacoes: string | null;
  cronograma: EtapaCronograma[] | null;
  ordem_blocos: string[] | null;
  data_inicio: string | null;
  importa_planilhas: boolean | null;
  validacoes_separadas: boolean | null;
  primeiro_sucesso_cliente: string | null;
  etapas_concluidas: string[] | null;
  ponto_focal_nome: string | null;
  ponto_focal_cargo: string | null;
  multiplicador_nome: string | null;
  multiplicador_cargo: string | null;
  /** Links das gravações por etapa (só https; a RPC filtra). Ausente antes da migration. */
  gravacoes?: unknown;
  /** true quando o cliente chegou a Primeiro Sucesso Alcançado (régua completa). */
  onboarding_concluido?: boolean | null;
  /** Resumo do estado do cliente escrito pelo analista. Ausente antes da migration. */
  resumo_cliente?: string | null;
  /** Etapas que não se aplicam ao cliente: saem da régua, da lista e do cronograma. */
  etapas_ocultas?: unknown;
  /** versao, ativo, respostas e ajustes (o suficiente para desenhar as mesmas etapas).
   * Respostas e ajustes só vêm preenchidos quando o modelo novo está ligado. */
  levantamento?: unknown;
  /** Colunas do cliente que a regra do levantamento usa (perguntas 0.2, 0.3, 1.3 e 2.5).
   * null quando o cliente está no modelo antigo (ou com o toggle desligado). */
  levantamento_contexto?: {
    regime_fiscal: string | null;
    emite_sped: boolean | null;
    tem_integracoes: boolean | null;
    tipos_nota_fiscal: string[] | null;
  } | null;
}

const MODULO_INFO: Record<string, { cor: string; icone: string; label: string; descricao: string }> = {
  vendas: { cor: "#0426a1", icone: "🛒", label: "Vendas", descricao: "Pedidos, orçamentos e faturamento" },
  producao: { cor: "#7c3aed", icone: "🏭", label: "Produção", descricao: "OPs, composição e apontamentos" },
  compras: { cor: "#0891b2", icone: "📦", label: "Compras", descricao: "Pedidos de compra e entrada de notas" },
  financeiro: { cor: "#059669", icone: "💵", label: "Financeiro", descricao: "Contas, conciliação e DRE" },
};

export function ViewExterno() {
  const { token } = useParams();
  const [payload, setPayload] = useState<SharedPayload | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setErro("Token ausente.");
        setCarregando(false);
        return;
      }
      const { data, error } = await supabase.rpc("get_shared_kickoff", {
        p_token: token,
      });
      if (cancelled) return;
      if (error) {
        setErro(error.message);
        setCarregando(false);
        return;
      }
      if (!data) {
        setErro("Link inválido ou desativado.");
        setCarregando(false);
        return;
      }
      setPayload(data as SharedPayload);
      setCarregando(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (carregando) {
    return (
      <div className="landing-bg grain min-h-screen flex items-center justify-center text-brand-muted">
        Carregando...
      </div>
    );
  }

  if (erro || !payload) {
    return (
      <div className="landing-bg grain min-h-screen flex items-center justify-center px-4">
        <div className="rounded-3xl bg-[#020b2e] text-white shadow-xl p-8 max-w-sm text-center">
          <div className="text-sm font-bold tracking-wide mx-auto mb-5">Onboarding Kickoff</div>
          <div className="text-2xl font-extrabold mb-2">
            Link indisponível
          </div>
          <p className="text-sm text-white/75">
            {erro ?? "Este link de visualização não está mais ativo."}
          </p>
        </div>
      </div>
    );
  }

  const modulos = payload.modulos ?? [];
  const importaPlanilhas = !!payload.importa_planilhas;
  const validacoesSeparadas = !!payload.validacoes_separadas;
  // Mesma regra de modo da tela interna (modeloNovo: versao >= 1 e ativo !== false).
  // Toggle desligado => cronograma antigo, igual ao que o analista vê no /kickoff.
  const levantamento = normalizarLevantamento(payload.levantamento);
  const ctx = modeloNovo(levantamento) ? payload.levantamento_contexto ?? null : null;
  const visiveis = getBlocosVisiveis(
    modulos,
    importaPlanilhas,
    validacoesSeparadas,
    {
      modulos,
      regimeFiscal: ctx?.regime_fiscal ?? "",
      importaPlanilhas,
      temIntegracoes: !!ctx?.tem_integracoes,
      // Texto livre das integrações não sai no link público (fica só a decisão Sim/Não).
      integracoes: "",
      tiposNotaFiscal: Array.isArray(ctx?.tipos_nota_fiscal) ? ctx.tipos_nota_fiscal : [],
      emiteSped: !!ctx?.emite_sped,
      levantamento,
    },
  );
  const ordemBlocos = payload.ordem_blocos ?? [];
  const ocultas = normalizarIds(payload.etapas_ocultas);
  const blocosOrdenados: Bloco[] = semOcultas(blocosNaOrdemFinal(visiveis, ordemBlocos), ocultas);

  // Go-live continua o combinado (cronograma salvo); só as etapas ocultas saem da lista.
  const cronogramaSalvo = payload.cronograma ?? [];
  const cronograma = semOcultas(cronogramaSalvo, ocultas);
  const resumoCliente = (payload.resumo_cliente ?? "").trim();
  const totalDias = blocosOrdenados.reduce(
    (a, b) => a + (b.semData ? 0 : b.dias),
    0,
  );
  const goLive = cronogramaSalvo.length
    ? cronogramaSalvo[cronogramaSalvo.length - 1].fim
    : "—";

  const customizacoesLinhas = (payload.customizacoes ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const concluidas = payload.etapas_concluidas ?? [];
  const onboardingConcluido = payload.onboarding_concluido === true;
  const pctEtapas = percentualEtapas(blocosOrdenados, concluidas, onboardingConcluido);
  const gravacoes = normalizarGravacoes(payload.gravacoes);
  const cartao =
    "rounded-2xl border border-white/40 dark:border-white/10 bg-white/90 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-5 md:p-6";

  return (
    <div className="landing-bg grain min-h-screen flex flex-col">
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-5">
        {/* Abertura para o cliente */}
        <section className="relative overflow-hidden rounded-3xl text-white bg-[#020b2e] shadow-xl p-6 md:p-10">
          <div
            aria-hidden
            className="absolute inset-0 opacity-75 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at 12% 15%, rgba(30,79,216,.65), transparent 45%), radial-gradient(circle at 90% 90%, rgba(4,38,161,.95), transparent 55%)",
            }}
          />
          <div className="relative">
            <div className="text-sm font-bold tracking-wide mb-6">Onboarding Kickoff</div>
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-sky-200">
              ● Seu onboarding no ERP
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight m-0 mt-2 break-words">
              {payload.cliente_nome ?? "Cliente"}
            </h1>
            <p className="text-white/80 text-base m-0 mt-3 max-w-2xl">
              Este é o plano da sua implementação: o que vamos ativar, quando e com quem.
              {payload.primeiro_sucesso_cliente ? " Nosso objetivo juntos:" : ""}
            </p>
            {payload.primeiro_sucesso_cliente && (
              <p className="mt-3 inline-block max-w-2xl rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-sm md:text-base font-semibold m-0">
                🏆 {payload.primeiro_sucesso_cliente}
              </p>
            )}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              <StatCard tom="vidro" label="Progresso" valor={`${pctEtapas}%`} detalhe="das etapas concluídas" />
              <StatCard tom="vidro" label="Módulos" valor={modulos.length} detalhe="contratados" />
              <StatCard tom="vidro" label="Duração" valor={totalDias} detalhe="dias úteis previstos" />
              <StatCard tom="vidro" label="Go-live" valor={<span className="text-2xl md:text-3xl">{goLive}</span>} detalhe="data prevista" />
            </div>
          </div>
        </section>

        <ReguaProgresso
          blocos={blocosOrdenados}
          etapasConcluidas={concluidas}
          onboardingConcluido={onboardingConcluido}
        />

        {resumoCliente && (
          <section className={cartao}>
            <h2 className="text-sm font-extrabold text-brand-primary m-0 mb-3 uppercase tracking-wide">
              Como está seu onboarding
            </h2>
            <p className="text-sm md:text-base m-0 whitespace-pre-wrap break-words">{resumoCliente}</p>
          </section>
        )}

        {blocosOrdenados.length > 0 && (
          <section className={cartao}>
            <h2 className="text-sm font-extrabold text-brand-primary m-0 mb-1 uppercase tracking-wide">
              Seus treinamentos
            </h2>
            <p className="text-sm text-brand-muted m-0 mb-4">
              {gravacoes.length > 0
                ? "Acompanhe o que já foi feito e assista de novo às gravações quando precisar."
                : "Acompanhe o que já foi feito e o que vem a seguir."}
            </p>
            <TreinamentosCliente
              blocos={blocosOrdenados}
              etapasConcluidas={concluidas}
              gravacoes={gravacoes}
              onboardingConcluido={onboardingConcluido}
            />
          </section>
        )}

        {modulos.length > 0 && (
          <section className={cartao}>
            <h2 className="text-sm font-extrabold text-brand-primary m-0 mb-4 uppercase tracking-wide">
              O que vamos ativar
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {modulos.map((m) => {
                const info = MODULO_INFO[m] ?? { cor: "#0426a1", icone: "🧩", label: m.charAt(0).toUpperCase() + m.slice(1), descricao: "" };
                return (
                  <div
                    key={m}
                    className="flex items-center gap-4 rounded-2xl border-2 p-4"
                    style={{ borderColor: `${info.cor}55`, background: `${info.cor}0D` }}
                  >
                    <span
                      className="w-12 h-12 shrink-0 rounded-xl inline-flex items-center justify-center text-2xl text-white"
                      style={{ background: info.cor }}
                      aria-hidden
                    >
                      {info.icone}
                    </span>
                    <div>
                      <div className="font-extrabold text-lg" style={{ color: info.cor }}>{info.label}</div>
                      {info.descricao && <div className="text-sm text-brand-muted">{info.descricao}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <Timeline
          cronograma={cronograma}
          totalDias={totalDias}
          goLive={goLive}
        />

        {customizacoesLinhas.length > 0 && (
          <section className={cartao}>
            <h2 className="text-sm font-extrabold text-brand-primary m-0 mb-3 uppercase tracking-wide">
              Customizações previstas
            </h2>
            <ul className="space-y-2 m-0 p-0 list-none">
              {customizacoesLinhas.map((c, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="w-6 h-6 shrink-0 rounded-full bg-[#0426a1] text-white text-xs font-bold inline-flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{c}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={cartao}>
          <h2 className="text-sm font-extrabold text-brand-primary m-0 mb-4 uppercase tracking-wide">
            Quem faz acontecer do seu lado
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ["Ponto focal", payload.ponto_focal_nome, payload.ponto_focal_cargo],
              ["Usuário multiplicador", payload.multiplicador_nome, payload.multiplicador_cargo],
            ].map(([papel, nome, cargo]) => (
              <div key={papel ?? ""} className="flex items-center gap-4 rounded-2xl border border-brand-border p-4 bg-slate-100/60 dark:bg-white/[0.03]">
                <span className="w-12 h-12 shrink-0 rounded-full bg-gradient-to-br from-[#0426a1] to-[#1e4fd8] text-white font-extrabold inline-flex items-center justify-center">
                  {(nome || "?").trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-brand-muted">{papel}</div>
                  <div className="font-bold text-brand-primary truncate">{nome || "—"}</div>
                  <div className="text-sm text-brand-muted truncate">{cargo || "—"}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="py-6 text-center text-xs text-brand-muted">
        ERP Exemplo · Onboarding · suporte dedicado em horário comercial, por humanos
      </footer>
    </div>
  );
}
