// Estrutura da Checklist de Validação por Etapa do onboarding de ERP.
// Fonte: documento "Checklist de Validação por Etapa – Onboarding de ERP".
// As respostas são gravadas na coluna kickoffs.checklist_validacao (JSONB)
// como um mapa { [itemId]: "sim" | "nao" }. Item sem chave = não respondido.

export type Resposta = "sim" | "nao" | "analise";
export type RespostasChecklist = Record<string, Resposta>;

export interface ItemChecklist {
  id: string;
  label: string;
  opcional?: boolean;
  // Subgrupo opcional dentro da etapa (ex.: Implementação tem dois blocos).
  grupo?: string;
}

export interface EtapaChecklist {
  id: string;
  titulo: string;
  emoji: string;
  criterio: string;
  itens: ItemChecklist[];
}

export const ETAPAS_CHECKLIST: EtapaChecklist[] = [
  {
    id: "implementacao",
    titulo: "Implementação",
    emoji: "🔹",
    criterio: "Somente se todos os cadastros essenciais estiverem feitos.",
    itens: [
      // Conta / configurações
      { id: "impl-fiscal", label: "Configurou parte fiscal", grupo: "Conta / configurações" },
      { id: "impl-certificado", label: "Configurou o certificado digital", grupo: "Conta / configurações" },
      { id: "impl-nfse", label: "Configuramos NFSe", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-nfce", label: "Configurou NFCe", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-logo", label: "Cadastrou a logo da empresa", grupo: "Conta / configurações" },
      { id: "impl-integracoes", label: "Cadastrou a(s) integração(es)", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-usuarios", label: "Cadastrou os usuários", grupo: "Conta / configurações" },
      { id: "impl-itens", label: "Cadastrou itens", grupo: "Conta / configurações" },
      { id: "impl-composicao", label: "Cadastrou composição", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-pessoas", label: "Cadastrou pessoas", grupo: "Conta / configurações" },
      { id: "impl-servicos", label: "Cadastrou serviços", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-plano-contas", label: "Cadastrou o plano de contas / categorias financeiras", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-conta-bancaria", label: "Cadastrou conta bancária", grupo: "Conta / configurações" },
      { id: "impl-remessa", label: "Configurou remessa", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-centro-custos", label: "Cadastrou centro de custos", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-variacoes", label: "Criou as variações", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-depositos", label: "Criou mais depósitos", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-tabelas-preco", label: "Criou as tabelas de preços", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-etiquetas", label: "Criou as etiquetas", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-import-lancamentos", label: "Importou os lançamentos do sistema anterior", opcional: true, grupo: "Conta / configurações" },
      { id: "impl-import-pedidos", label: "Importou os pedidos do sistema anterior", opcional: true, grupo: "Conta / configurações" },
    ],
  },
  {
    id: "vendas",
    titulo: "Vendas",
    emoji: "🔹",
    criterio: "Quando consegue simular o ciclo completo de venda.",
    itens: [
      { id: "vend-pdf", label: "Configurar o PDF de pedido de venda" },
      { id: "vend-pedido-real", label: "Usou um pedido real do cliente (não um pedido genérico)", opcional: true },
      { id: "vend-pedido", label: "Gerou um pedido de venda" },
      { id: "vend-faturou", label: "Faturou o pedido" },
      { id: "vend-rascunho-nf", label: "Tirou um rascunho da nota fiscal" },
    ],
  },
  {
    id: "producao",
    titulo: "Produção",
    emoji: "🔹",
    criterio: "Quando simula pelo menos uma OP do início ao fim.",
    itens: [
      // Cadastros de produção (saíram da implementação no modelo de 25/09/2026; mesmos códigos)
      { id: "prod-estagios", label: "Personalizou os estágios da produção", opcional: true, grupo: "Cadastros de produção" },
      { id: "prod-operacoes", label: "Cadastrou as operações", opcional: true, grupo: "Cadastros de produção" },
      { id: "prod-roteiro", label: "Cadastrou nos itens o roteiro de produção", opcional: true, grupo: "Cadastros de produção" },
      { id: "prod-operadores", label: "Cadastrou os operadores", opcional: true, grupo: "Cadastros de produção" },
      { id: "prod-maquinas", label: "Cadastrou as máquinas", opcional: true, grupo: "Cadastros de produção" },
      // Treinamento
      { id: "prodc-op", label: "Gerou uma ordem de produção (OP) manual e/ou a partir de um pedido de venda", grupo: "Treinamento" },
      { id: "prodc-roteiro", label: "Testou roteiro de produção", opcional: true, grupo: "Treinamento" },
      { id: "prodc-finalizacao", label: "Testou a finalização da produção", grupo: "Treinamento" },
    ],
  },
  {
    id: "compras",
    titulo: "Compras",
    emoji: "🔹",
    criterio: "Quando fizer o processo de inventário.",
    itens: [
      { id: "comp-nfe", label: "Testou / importou uma NFe e/ou inseriu um pedido de compra manual" },
      { id: "comp-inventario", label: "Fazer a contagem do estoque: inventário" },
    ],
  },
  {
    id: "financeiro",
    titulo: "Financeiro",
    emoji: "🔹",
    criterio: "Quando consegue simular um ciclo financeiro completo.",
    itens: [
      { id: "fin-recorrentes", label: "Lançar as contas recorrentes" },
      { id: "fin-quitacao", label: "Realizar a quitação manual e/ou por conciliação" },
    ],
  },
  {
    // Etapa do fluxograma de onboarding v3 (25/09/2026), ainda a validar com o time.
    // Só itens opcionais: não conta no "X de Y etapas com critério atingido".
    id: "momento-final",
    titulo: "Momento final",
    emoji: "🔹",
    criterio: "Etapa opcional (a validar): recursos avançados apresentados com o cliente já usando o sistema.",
    itens: [
      { id: "impl-campos-personalizados", label: "Criou campos personalizados", opcional: true, grupo: "Cadastros gerais" },
      { id: "impl-tags", label: "Criou as tags", opcional: true, grupo: "Cadastros gerais" },
      { id: "impl-email", label: "Configurou o servidor de e-mail", opcional: true, grupo: "Cadastros gerais" },
      { id: "prod-setores", label: "Cadastrou os setores", opcional: true, grupo: "Produção (com a produção rodando)" },
      { id: "prod-paradas", label: "Cadastrou os tipos de paradas de máquinas", opcional: true, grupo: "Produção (com a produção rodando)" },
      { id: "prod-pausas", label: "Cadastrou as pausas automáticas de operações", opcional: true, grupo: "Produção (com a produção rodando)" },
    ],
  },
  {
    id: "primeiro-sucesso",
    titulo: "Primeiro Sucesso",
    emoji: "🔹",
    criterio: "Cliente é transicionado para Ongoing.",
    itens: [
      { id: "ps-tarefas", label: "Cliente concluiu as tarefas de vendas + produção + compras + financeiro" },
      { id: "ps-relatorios", label: "Relatórios integrados apresentados" },
      { id: "ps-decisor", label: "Decisor validou ganhos iniciais" },
    ],
  },
];

/** Etapa sem item essencial (ex.: Momento final): não tem critério de avanço. */
export function etapaOpcional(etapa: EtapaChecklist): boolean {
  return etapa.itens.every((i) => i.opcional);
}

/** Etapas que contam no "X de Y etapas com critério atingido". */
export const ETAPAS_COM_CRITERIO = ETAPAS_CHECKLIST.filter((e) => !etapaOpcional(e));

export interface ProgressoEtapa {
  essenciaisTotal: number;
  essenciaisSim: number;
  // Verdadeiro quando todos os itens essenciais (não opcionais) estão "sim".
  criterioAtingido: boolean;
}

// O critério de avanço considera apenas os itens essenciais (não opcionais).
export function progressoEtapa(
  etapa: EtapaChecklist,
  respostas: RespostasChecklist,
): ProgressoEtapa {
  const essenciais = etapa.itens.filter((i) => !i.opcional);
  const essenciaisSim = essenciais.filter((i) => respostas[i.id] === "sim").length;
  return {
    essenciaisTotal: essenciais.length,
    essenciaisSim,
    criterioAtingido: essenciais.length > 0 && essenciaisSim === essenciais.length,
  };
}
