import { blocosNaOrdemFinal, getBlocosVisiveis } from "./blocks";
import type { Bloco } from "./blocks";
import { normalizarLevantamento } from "./levantamento";
import {
  FASE_ONBOARDING_CONCLUIDO,
  normalizarIds,
  percentualEtapas,
  semOcultas,
} from "./progresso";

// Fases espelhadas do funil de Onboarding do CRM.
// Nomes do CRM têm prioridade. "Handoff" é fase exclusiva do site (pré-CRM).
// Sincronização CRM -> Site: edge function de sincronização com o CRM (cron a cada 2 min).
export interface FaseKanban {
  id: string;
  label: string;
  cor: string;
  corBg: string;
  icon: string;
}

export const FASES_KANBAN: FaseKanban[] = [
  { id: "handoff", label: "Handoff", cor: "#64748b", corBg: "#f1f5f9", icon: "📝" },
  { id: "kickoff", label: "Kickoff", cor: "#3b82f6", corBg: "#eff6ff", icon: "🚀" },
  { id: "cadastro-configuracao", label: "Cadastro/Configuração", cor: "#6366f1", corBg: "#eef2ff", icon: "⚙️" },
  { id: "importacao-planilhas", label: "Importação de Planilhas", cor: "#0891b2", corBg: "#ecfeff", icon: "📊" },
  { id: "validacao-implementacao", label: "Validação de Implementação", cor: "#8b5cf6", corBg: "#f5f3ff", icon: "✅" },
  { id: "vendas", label: "Vendas", cor: "#0ea5e9", corBg: "#f0f9ff", icon: "💰" },
  { id: "producao", label: "Produção", cor: "#f97316", corBg: "#fff7ed", icon: "🏭" },
  { id: "validacao-vendas-producao", label: "Validação: Vendas e Produção", cor: "#7c3aed", corBg: "#f5f3ff", icon: "🧪" },
  { id: "compras", label: "Compras", cor: "#10b981", corBg: "#ecfdf5", icon: "📦" },
  { id: "financeiro", label: "Financeiro", cor: "#059669", corBg: "#ecfdf5", icon: "💵" },
  { id: "validacao-compras-financeiro", label: "Validação: Compras e Financeiro", cor: "#0d9488", corBg: "#f0fdfa", icon: "🧪" },
  { id: "primeiro-sucesso", label: "Primeiro Sucesso", cor: "#22c55e", corBg: "#f0fdf4", icon: "🏆" },
  { id: "em-pausa", label: "Em pausa", cor: "#f59e0b", corBg: "#fffbeb", icon: "⏸️" },
  { id: "sem-treinamento", label: "Sem Treinamento", cor: "#a855f7", corBg: "#faf5ff", icon: "📋" },
  { id: "churn", label: "Churn", cor: "#ef4444", corBg: "#fef2f2", icon: "❌" },
  { id: "primeiro-sucesso-alcancado", label: "Primeiro Sucesso Alcançado", cor: "#16a34a", corBg: "#f0fdf4", icon: "🎉" },
  { id: "perdidos", label: "Perdidos", cor: "#9f1239", corBg: "#fff1f2", icon: "🚫" },
  { id: "churn-onboarding", label: "Churn Onboading", cor: "#b91c1c", corBg: "#fef2f2", icon: "💔" },
];

export const FASE_LABEL: Record<string, string> = Object.fromEntries(
  FASES_KANBAN.map((f) => [f.id, f.label]),
);

// Percentual do onboarding: etapas marcadas, em qualquer ordem (regra em lib/progresso.ts).
// Antes o card seguia a posição da fase no funil, então treinar fora da ordem fazia o
// percentual subir e descer e nunca fechar em 100%.

export interface ProgressoInput {
  fase_pipe?: string | null;
  modulos?: string[] | null;
  importa_planilhas?: boolean | null;
  validacoes_separadas?: boolean | null;
  ordem_blocos?: string[] | null;
  etapas_concluidas?: string[] | null;
  // Contexto do levantamento (modelo novo): define quais etapas existem.
  regime_fiscal?: string | null;
  tem_integracoes?: boolean | null;
  integracoes?: string | null;
  tipos_nota_fiscal?: string[] | null;
  emite_sped?: boolean | null;
  levantamento?: unknown;
  /** Etapas que não se aplicam ao cliente (coluna etapas_ocultas). */
  etapas_ocultas?: unknown;
}

/** Etapas do cronograma do cliente, na mesma regra da tela interna e do link público.
 * Etapas ocultas ficam de fora (régua, percentual e link). */
export function blocosDoCliente(r: ProgressoInput): Bloco[] {
  const modulos = r.modulos ?? [];
  const importaPlanilhas = !!r.importa_planilhas;
  const visiveis = getBlocosVisiveis(modulos, importaPlanilhas, !!r.validacoes_separadas, {
    modulos,
    regimeFiscal: r.regime_fiscal ?? "",
    importaPlanilhas,
    temIntegracoes: !!r.tem_integracoes,
    integracoes: r.integracoes ?? "",
    tiposNotaFiscal: Array.isArray(r.tipos_nota_fiscal) ? r.tipos_nota_fiscal : [],
    emiteSped: !!r.emite_sped,
    levantamento: normalizarLevantamento(r.levantamento),
  });
  return semOcultas(
    blocosNaOrdemFinal(visiveis, r.ordem_blocos ?? []),
    normalizarIds(r.etapas_ocultas),
  );
}

/** Percentual exibido nos cards, no detalhe e no export do pipeline. */
export function percentualCliente(r: ProgressoInput): number {
  return percentualEtapas(
    blocosDoCliente(r),
    r.etapas_concluidas ?? [],
    r.fase_pipe === FASE_ONBOARDING_CONCLUIDO,
  );
}