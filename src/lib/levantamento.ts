// Levantamento por perguntas-chave do kickoff.
// Fonte: fluxograma de onboarding v3 (24/09/2026), planilha "Analise de Onboarding.xlsx"
// (aba Checklist Onboarding) e as reuniões internas de 08/09 a 24/09/2026.
//
// As respostas ficam em kickoffs.levantamento (jsonb). Este arquivo é o catálogo: quais
// perguntas existem e o que cada resposta coloca em cada bloco do cronograma. Quando o
// time mudar o fluxo, é aqui que se ajusta.
//
// Regra de 08/09: resposta "Não" RISCA o item no bloco (não apaga); sem resposta, o item
// fica "a confirmar". Só o que entra vai para PDF, PPT e link do cliente.
// Clientes com levantamento vazio ({}) continuam no cronograma antigo (blocks.ts).

export const VERSAO_LEVANTAMENTO = 1;

export type SecaoId =
  | "abertura"
  | "cadastros"
  | "vendas"
  | "producao"
  | "compras"
  | "financeiro";

export type ValorResposta = boolean | string | string[];
export type EstadoItem = "entra" | "riscado" | "pendente";

export interface AjusteBloco {
  /** Tópicos adicionados à mão no bloco. */
  extras: string[];
  /** Item riscado ou liberado à mão, por cima do que a resposta decidiu. */
  forcar: Record<string, "entra" | "riscado">;
}

export interface Levantamento {
  /** Presente = cliente no modelo novo. Ausente ({}) = cronograma antigo. */
  versao?: number;
  /** false = cliente voltou ao cronograma antigo, mas as respostas ficam
   * guardadas (o toggle pode religar sem perder nada). Ausente = ativo. */
  ativo?: boolean;
  respostas: Record<string, ValorResposta>;
  /** Complemento de uma resposta (ex.: modelo da impressora, bancos). */
  detalhes: Record<string, string>;
  ajustes: Record<string, AjusteBloco>;
  /** Perguntas pré-marcadas a partir do Handoff e ainda não mexidas no kickoff. */
  doHandoff: string[];
}

/** Campos do cliente que o levantamento lê (DadosCliente satisfaz esta interface). */
export interface DadosLevantamento {
  modulos: string[];
  regimeFiscal: string;
  importaPlanilhas: boolean;
  temIntegracoes: boolean;
  integracoes: string;
  tiposNotaFiscal: string[];
  emiteSped: boolean;
  levantamento: Levantamento;
}

/** Campos do Handoff usados para pré-marcar respostas. */
export interface HandoffParaLevantamento {
  controleLote?: boolean;
  controleSerie?: boolean;
  gradesProduto?: boolean;
  roteiroProducao?: boolean;
  tipoProducao?: string;
  complexidadeComposicoes?: string;
}

export function levantamentoVazio(): Levantamento {
  return {
    respostas: {},
    detalhes: {},
    ajustes: {},
    doHandoff: [],
  };
}

/** Cliente novo já nasce no modelo novo. */
export function levantamentoNovo(): Levantamento {
  return { ...levantamentoVazio(), versao: VERSAO_LEVANTAMENTO };
}

export function modeloNovo(l: Levantamento | null | undefined): boolean {
  return typeof l?.versao === "number" && l.versao >= 1 && l.ativo !== false;
}

/** Há alguma resposta, detalhe ou ajuste já preenchido no levantamento? */
export function temDadosLevantamento(l: Levantamento | null | undefined): boolean {
  if (!l) return false;
  return (
    Object.keys(l.respostas ?? {}).length > 0 ||
    Object.values(l.detalhes ?? {}).some((v) => !!v?.trim()) ||
    Object.values(l.ajustes ?? {}).some(
      (a) => a.extras.length > 0 || Object.keys(a.forcar).length > 0,
    )
  );
}

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Leitura tolerante do jsonb (aceita {}, null e formatos parciais). */
export function normalizarLevantamento(raw: unknown): Levantamento {
  const base = levantamentoVazio();
  if (!ehObjeto(raw)) return base;
  const out: Levantamento = { ...base };
  if (typeof raw.versao === "number") out.versao = raw.versao;
  if (raw.ativo === false) out.ativo = false;
  if (ehObjeto(raw.respostas)) {
    for (const [k, v] of Object.entries(raw.respostas)) {
      if (typeof v === "boolean" || typeof v === "string") out.respostas[k] = v;
      else if (Array.isArray(v)) out.respostas[k] = v.filter((x) => typeof x === "string");
    }
  }
  if (ehObjeto(raw.detalhes)) {
    for (const [k, v] of Object.entries(raw.detalhes)) {
      if (typeof v === "string") out.detalhes[k] = v;
    }
  }
  // Formato da primeira versão (25/09): "processos em outras ferramentas" era texto solto
  // em abertas; agora é a pergunta 0.4 (Sim abre a caixa).
  if (ehObjeto(raw.abertas) && typeof raw.abertas.outrasFerramentas === "string") {
    const texto = raw.abertas.outrasFerramentas.trim();
    if (texto && out.respostas["0.4"] === undefined) {
      out.respostas["0.4"] = true;
      out.detalhes["0.4"] = out.detalhes["0.4"] || texto;
    }
  }
  if (ehObjeto(raw.ajustes)) {
    for (const [bloco, aj] of Object.entries(raw.ajustes)) {
      if (!ehObjeto(aj)) continue;
      const extras = Array.isArray(aj.extras)
        ? aj.extras.filter((x): x is string => typeof x === "string")
        : [];
      const forcar: AjusteBloco["forcar"] = {};
      if (ehObjeto(aj.forcar)) {
        for (const [item, estado] of Object.entries(aj.forcar)) {
          if (estado === "entra" || estado === "riscado") forcar[item] = estado;
        }
      }
      out.ajustes[bloco] = { extras, forcar };
    }
  }
  if (Array.isArray(raw.doHandoff)) {
    out.doHandoff = raw.doHandoff.filter((x): x is string => typeof x === "string");
  }
  return out;
}

// ---------------------------------------------------------------------------
// Contexto de avaliação
// ---------------------------------------------------------------------------

export interface Contexto {
  /** Resposta efetiva (resolve perguntas espelhadas e as que gravam em coluna própria). */
  r: (id: string) => ValorResposta | undefined;
  /** Módulo contratado. */
  tem: (modulo: string) => boolean;
  detalhe: (id: string) => string;
  integracoes: string;
  tiposNF: string[];
  ajustes: Record<string, AjusteBloco>;
}

/** Produção entra no cronograma: módulo contratado e a 3.0 não respondida como "Não". */
export function producaoPropria(c: Contexto): boolean {
  return c.tem("producao") && c.r("3.0") !== false;
}

/** Simples/MEI x regime normal (Lucro Presumido, Lucro Real, excesso de sublimite). */
export function ramoRegime(regime: string): "simples" | "normal" | undefined {
  const r = (regime || "").trim();
  if (!r) return undefined;
  if (r === "MEI") return "simples";
  if (/^simples/i.test(r) && !/excesso/i.test(r)) return "simples";
  return "normal";
}

// ---------------------------------------------------------------------------
// Perguntas
// ---------------------------------------------------------------------------

export interface OpcaoPergunta {
  valor: string;
  label: string;
  descricao?: string;
}

export interface Pergunta {
  id: string;
  secao: SecaoId;
  texto: string;
  tipo: "simnao" | "opcao" | "multi" | "texto";
  opcoes?: OpcaoPergunta[];
  /** Losango laranja do fluxograma: a resposta tira ou define um bloco inteiro. */
  portao?: boolean;
  /** Verde-água no fluxograma: sugestão nova, ainda em avaliação pelo time. */
  avaliar?: boolean;
  /** Nota amarela ("alinhar expectativa"). */
  alerta?: string;
  /** Quando mostrar o alerta. Sem esta função, aparece com "Sim". */
  alertaQuando?: (v: ValorResposta | undefined) => boolean;
  /** Campo de complemento que aparece com "Sim" (ou com a opção de detalheQuando). */
  detalhe?: string;
  detalheQuando?: (v: ValorResposta | undefined) => boolean;
  /** Complemento em caixa de texto maior (em vez de linha única). */
  detalheLongo?: boolean;
  /** Mostra o botão que traz ponto focal, multiplicador e usuários de Dados do cliente. */
  preencherComEquipe?: boolean;
  /** Pergunta repetida em outro módulo: grava na resposta de origem. */
  espelho?: { de: string; sim?: string; nao?: string };
  /** Linha de apoio abaixo da pergunta. */
  ajuda?: string;
  mostra?: (c: Contexto) => boolean;
}

const sempreVisivel = () => true;
/** Pergunta guardada no catálogo (para ler respostas antigas), mas fora da tela e dos documentos. */
const nuncaVisivel = () => false;
const alertaSempre = () => true;
const temProducaoPropria = (c: Contexto) => producaoPropria(c);

export const REGIMES = [
  "Simples Nacional",
  "Simples Nacional – Excesso de Sublimite",
  "Lucro Presumido",
  "Regime Normal",
  "MEI",
];

export const DOCUMENTOS_FISCAIS = [
  "NF-e",
  "NFS-e",
  "NFC-e",
  "CT-e",
  "MDF-e",
  "NF-e de importação",
  "NF-e de exportação",
  "NF-e de devolução",
  "NF-e de remessa",
];

export const PERGUNTAS: Pergunta[] = [
  // 0 · Abertura (handoff e início do kickoff)
  {
    id: "0.1",
    secao: "abertura",
    texto: "Perfil do cliente: concentrado ou segmentado?",
    tipo: "opcao",
    ajuda: "Definido no Handoff. Aparece aqui para confirmar.",
    opcoes: [
      {
        valor: "concentrado",
        label: "Concentrado",
        descricao: "Formato enxuto: um multiplicador acompanha todos os módulos",
      },
      {
        valor: "segmentado",
        label: "Segmentado",
        descricao: "Formato por área: um responsável por trecho",
      },
    ],
  },
  {
    id: "0.2",
    secao: "abertura",
    texto: "Qual o regime tributário?",
    tipo: "opcao",
    opcoes: REGIMES.map((r) => ({ valor: r, label: r })),
  },
  {
    id: "0.3",
    secao: "abertura",
    texto: "Entrega SPED (Fiscal e Contribuições)?",
    tipo: "simnao",
    ajuda:
      "Regime normal: SPED ICMS/IPI e Contribuições entram no escopo. Simples Nacional e MEI: marca Não sozinho ao escolher o regime.",
  },
  {
    id: "0.4",
    secao: "abertura",
    texto: "Vai ter processo ou função específica vindo de outra ferramenta?",
    tipo: "simnao",
    detalhe: "Quais processos e de quais ferramentas",
    detalheLongo: true,
    ajuda: "Pergunta aberta: registra o que vem de fora, não define módulo.",
    // Fora do fluxo desde 27/10/2026: abria customização, não é o intuito do levantamento.
    // A resposta já gravada continua em kickoffs.levantamento (não é apagada).
    mostra: nuncaVisivel,
  },

  // 1 · Cadastros gerais (reunião de implementação)
  {
    id: "1.1",
    secao: "cadastros",
    texto: "Vai importar dados?",
    tipo: "simnao",
    ajuda: "Sim: a implementação passa de 20 para 40 dias.",
  },
  {
    id: "1.2",
    secao: "cadastros",
    texto: "Quem vai usar o sistema e com qual permissão?",
    tipo: "texto",
    ajuda:
      "Sempre entra no treinamento. Use o botão para trazer ponto focal, multiplicador e usuários de Dados do cliente e complete com as permissões.",
    preencherComEquipe: true,
    // Fora do fluxo desde 27/10/2026: repetia Pessoas do projeto. Usuários e permissões
    // continuam sempre no treinamento (impl-usuarios), com a resposta antiga se houver.
    mostra: nuncaVisivel,
  },
  {
    id: "1.3",
    secao: "cadastros",
    texto: "Vai ter integração? Qual?",
    tipo: "simnao",
    detalhe:
      "Quais? Nativas: Bling, Nuvemshop, Loja Integrada, Mercado Livre, Tray, WooCommerce, Correios, RD Station, HubSpot",
    alerta: "O Bling integra vendas e estoque, não o financeiro.",
  },
  {
    id: "1.4",
    secao: "cadastros",
    texto: "Vai imprimir etiquetas?",
    tipo: "simnao",
    detalhe: "Modelo da impressora",
  },
  { id: "1.5", secao: "cadastros", texto: "Controla lote?", tipo: "simnao" },
  { id: "1.6", secao: "cadastros", texto: "Controla número de série?", tipo: "simnao" },

  // 2 · Vendas (colocar pedido e faturar)
  { id: "2.1", secao: "vendas", texto: "Trabalha com orçamento? Quem aprova?", tipo: "simnao", detalhe: "Quem aprova" },
  {
    id: "2.2",
    secao: "vendas",
    texto: "Tem aprovação do pedido?",
    tipo: "simnao",
    detalhe: "Quem aprova",
    alerta:
      "Quem não pode aprovar também não deveria poder editar o pedido depois: editar um pedido aprovado reabre a aprovação e ninguém vê que voltou.",
  },
  { id: "2.3", secao: "vendas", texto: "Trabalha com contratos?", tipo: "simnao" },
  {
    id: "2.4",
    secao: "vendas",
    texto: "Faz outros tipos de venda além da normal?",
    tipo: "opcao",
    opcoes: [
      { valor: "normal", label: "Só a normal" },
      { valor: "especiais", label: "Também especiais", descricao: "Venda futura, triangular, consignada, NF avulsa" },
    ],
    detalhe: "Quais tipos especiais",
    detalheQuando: (v) => v === "especiais",
  },
  {
    id: "2.5",
    secao: "vendas",
    texto: "Quais documentos fiscais emite?",
    tipo: "multi",
    opcoes: DOCUMENTOS_FISCAIS.map((d) => ({ valor: d, label: d })),
    alerta: "A NFS-e não é automática. Faturar não é emitir nota: no sistema são passos separados.",
    alertaQuando: alertaSempre,
  },
  {
    id: "2.5.1",
    secao: "vendas",
    texto: "Vai usar cenários fiscais por NCM e estado?",
    tipo: "simnao",
    ajuda: "Configurar os cenários antes do treinamento de faturamento.",
  },
  { id: "2.6", secao: "vendas", texto: "Trabalha com vale crédito?", tipo: "simnao" },
  {
    id: "2.7",
    secao: "vendas",
    texto: "Itens com variação?",
    tipo: "simnao",
    alerta: "Variação demais vira descontrole de estoque; a saída costuma ser o controle por lote.",
  },
  { id: "2.8", secao: "vendas", texto: "Tem vendedor externo? Controla comissão?", tipo: "simnao" },
  {
    id: "2.9",
    secao: "vendas",
    texto: "Trabalha com tabela de preço?",
    tipo: "simnao",
    alerta: "Tabela com data de vigência final vencida some sem aviso.",
  },
  {
    id: "2.10",
    secao: "vendas",
    texto: "Usa a condição de pagamento padrão?",
    tipo: "opcao",
    opcoes: [
      { valor: "padrao", label: "Padrão", descricao: "Usa as condições que já vêm no sistema" },
      { valor: "propria", label: "Própria", descricao: "Tem condições personalizadas" },
    ],
  },
  {
    id: "2.11",
    secao: "vendas",
    texto: "Tem expedição (separa, confere e monta carga)?",
    tipo: "simnao",
    detalhe: "Como separa, confere e monta a carga hoje",
    alerta:
      "Os estágios da carga são fixos e conferir a carga não mexe no estoque (quem baixa é o faturamento). Furo de estoque na venda: mostrar os pedidos em aberto.",
  },
  {
    id: "2.12",
    secao: "vendas",
    texto: "Fatura pedidos parcialmente?",
    tipo: "simnao",
    avaliar: true,
    alerta:
      "Cada faturamento parcial gera nova numeração. NF parcial automática por porcentagem não é permitida por lei.",
  },

  // 3 · Produção
  {
    id: "3.0",
    secao: "producao",
    texto: "Tem produção própria?",
    tipo: "simnao",
    portao: true,
    ajuda: "Não: o módulo sai do cronograma (revenda ou serviço, com foco em NFS-e).",
  },
  {
    id: "3.1",
    secao: "producao",
    texto: "Produz para estoque ou sob demanda?",
    tipo: "opcao",
    opcoes: [
      { valor: "estoque", label: "Para estoque" },
      { valor: "demanda", label: "Sob demanda" },
      { valor: "ambos", label: "Os dois" },
    ],
    alerta:
      "Validar com o cenário real: a OP manual não confere o estoque que já existe do item e das composições (cria a OP mesmo com saldo); só a OP gerada do pedido de venda faz essa conta.",
    alertaQuando: (v) => v === "estoque" || v === "ambos",
    mostra: temProducaoPropria,
  },
  {
    id: "3.2",
    secao: "producao",
    texto: "Usa roteiro ou kanban simples?",
    tipo: "opcao",
    portao: true,
    opcoes: [
      { valor: "kanban", label: "Kanban simples", descricao: "Bloco básico" },
      { valor: "roteiro", label: "Roteiro", descricao: "Bloco completo, em cadeia" },
      { valor: "validar", label: "Ainda vai validar", descricao: "Decide no treinamento de produção" },
    ],
    alerta: "É a pergunta que mais muda o treinamento: insistir até o cliente descrever como vai usar.",
    alertaQuando: alertaSempre,
    mostra: temProducaoPropria,
  },
  {
    id: "3.3",
    secao: "producao",
    texto: "Usa composição (lista de materiais)?",
    tipo: "simnao",
    alerta: "Essas opções bloqueiam a OP ou a finalização quando falta insumo.",
    mostra: temProducaoPropria,
  },
  {
    id: "3.4",
    secao: "producao",
    texto: "Gera requisição de material pela OP?",
    tipo: "simnao",
    alerta:
      "Dá para gerar mais de uma requisição por OP: o sistema libera só o saldo em aberto e dá para requisitar só o excedente, pelo botão de ação ou pela grade na OP.",
    mostra: temProducaoPropria,
  },
  {
    id: "3.5",
    secao: "producao",
    texto: "Gera ordem de compra direto pela OP?",
    tipo: "simnao",
    mostra: temProducaoPropria,
  },
  {
    id: "3.6",
    secao: "producao",
    texto: "Quem finaliza a OP, e em que momento?",
    tipo: "texto",
    avaliar: true,
    mostra: temProducaoPropria,
  },

  // 4 · Compras e estoque
  { id: "4.1", secao: "compras", texto: "Trabalha com pedido de compra?", tipo: "simnao" },
  {
    id: "4.2",
    secao: "compras",
    texto: "Importa NF-e de entrada (inclui comunicação e energia)?",
    tipo: "simnao",
    alerta: "Atualizar o custo na compra propaga o custo em cascata nas composições: explicar ao cliente.",
  },
  {
    id: "4.3",
    secao: "compras",
    texto: "Importa CT-e?",
    tipo: "simnao",
    alerta: "CT-e é bem opcional: revisar o que entra no treinamento.",
    alertaQuando: alertaSempre,
  },
  {
    id: "4.4",
    secao: "compras",
    texto: "Movimenta estoque manualmente?",
    tipo: "simnao",
    alerta: "Liberar a movimentação para uma pessoa só pode travar o faturamento.",
  },
  {
    id: "4.5",
    secao: "compras",
    texto: "Faz requisição de material (almoxarifado)?",
    tipo: "simnao",
    espelho: { de: "3.4" },
    mostra: temProducaoPropria,
  },
  { id: "4.6", secao: "compras", texto: "Usa o MRP?", tipo: "simnao", mostra: temProducaoPropria },
  { id: "4.7", secao: "compras", texto: "Analisa quantidades comprometidas?", tipo: "simnao" },
  { id: "4.8", secao: "compras", texto: "Vai configurar estoque crítico (mínimo e máximo)?", tipo: "simnao" },
  {
    id: "4.9",
    secao: "compras",
    texto: "Vai utilizar reserva de estoque (venda e produção)?",
    tipo: "simnao",
    avaliar: true,
    alerta:
      "No lugar de criar um depósito por máquina, a reserva resolve. No levantamento, mostrar só a pergunta, sem tela.",
    alertaQuando: alertaSempre,
  },
  { id: "4.10", secao: "compras", texto: "Precisa de inventário?", tipo: "simnao", avaliar: true },

  // 5 · Financeiro
  {
    id: "5.1",
    secao: "financeiro",
    texto: "Vai usar plano de contas próprio ou o padrão do sistema?",
    tipo: "opcao",
    opcoes: [
      { valor: "proprio", label: "Próprio", descricao: "O plano de contas do cliente" },
      { valor: "padrao", label: "Padrão do sistema", descricao: "O que já vem no sistema" },
    ],
  },
  {
    id: "5.2",
    secao: "financeiro",
    texto: "Usa DRE?",
    tipo: "simnao",
    alerta: "A DRE é gerencial, não contábil: ela sai das categorias financeiras.",
  },
  {
    id: "5.3",
    secao: "financeiro",
    texto: "Emite boleto? Por remessa ou integração?",
    tipo: "opcao",
    opcoes: [
      { valor: "nao", label: "Não emite" },
      { valor: "remessa", label: "Remessa" },
      { valor: "integracao", label: "Integração" },
    ],
    detalhe: "Quais bancos (listar todos)",
    detalheQuando: (v) => v === "remessa" || v === "integracao",
  },
  {
    id: "5.4",
    secao: "financeiro",
    texto: "Emite boleto em lote?",
    tipo: "simnao",
    mostra: (c) => c.r("5.3") !== "nao",
  },
  {
    id: "5.5",
    secao: "financeiro",
    texto: "Recebe em cartão de crédito?",
    tipo: "simnao",
    alerta:
      "Com o desconto da taxa marcado, o pedido e o financeiro já saem em valor líquido; a taxa pode ser gerada a pagar ou só descontada.",
  },
  { id: "5.6", secao: "financeiro", texto: "Vai lançar a folha de pagamento no sistema?", tipo: "simnao" },
  { id: "5.7", secao: "financeiro", texto: "Vai bloquear cliente inadimplente?", tipo: "simnao" },
  {
    id: "5.8",
    secao: "financeiro",
    texto: "Tem condições de pagamento personalizadas?",
    tipo: "simnao",
    espelho: { de: "2.10", sim: "propria", nao: "padrao" },
  },
  { id: "5.9", secao: "financeiro", texto: "Usa centro de custo?", tipo: "simnao", avaliar: true },
  {
    id: "5.10",
    secao: "financeiro",
    texto: "Controla limite de crédito do cliente?",
    tipo: "simnao",
    avaliar: true,
    alerta:
      "Na prática quase nenhum cliente usa limite de crédito (é controle de empresa maior): perguntar sem aprofundar.",
    alertaQuando: alertaSempre,
  },
];

export const PERGUNTA_POR_ID: Record<string, Pergunta> = Object.fromEntries(
  PERGUNTAS.map((p) => [p.id, p]),
);

export interface InfoSecao {
  id: SecaoId;
  titulo: string;
  /** Módulo contratado que libera a seção (abertura e cadastros sempre aparecem). */
  modulo?: string;
  /** Itens que não entram no treinamento básico (só informativo). */
  foraDoBasico?: string[];
}

export const SECOES: InfoSecao[] = [
  { id: "abertura", titulo: "Abertura" },
  { id: "cadastros", titulo: "Cadastros gerais" },
  { id: "vendas", titulo: "Vendas", modulo: "vendas" },
  { id: "producao", titulo: "Produção", modulo: "producao" },
  {
    id: "compras",
    titulo: "Compras e estoque",
    modulo: "compras",
    foraDoBasico: [
      "Tabela de preço de compra: ninguém usa",
      "Serviço em compras: já tratado em vendas",
      "Declarações fiscais: vêm do regime tributário",
    ],
  },
  { id: "financeiro", titulo: "Financeiro", modulo: "financeiro" },
];

// ---------------------------------------------------------------------------
// Itens de treinamento: o que cada resposta coloca em cada bloco
// ---------------------------------------------------------------------------

export interface ItemCatalogo {
  id: string;
  bloco: string;
  /** Coluna do fluxograma de onde o item vem (para listar "sempre entra" e "momento final"). */
  secao: SecaoId;
  /** Subgrupo dentro do bloco (Vendas: colocar pedido x faturar e emitir). */
  grupo?: string;
  /** "sempre" ou o id da pergunta que liga o item. */
  origem: string;
  texto: string | ((c: Contexto) => string);
  estado: (c: Contexto) => EstadoItem;
  mostra?: (c: Contexto) => boolean;
  /** Configuração a fazer na base do cliente quando o item entra. */
  acaoBase?: string;
}

function estadoSimNao(v: ValorResposta | undefined): EstadoItem {
  if (v === true) return "entra";
  if (v === false) return "riscado";
  return "pendente";
}

/** 3.2: com "ainda vai validar", roteiro e kanban simples ficam a confirmar. */
function estadoModoProducao(c: Contexto, modo: "kanban" | "roteiro"): EstadoItem {
  const v = c.r("3.2");
  if (v === undefined || v === "" || v === "validar") return "pendente";
  return v === modo ? "entra" : "riscado";
}

type Extra = Partial<Pick<ItemCatalogo, "grupo" | "mostra" | "acaoBase">>;

function sempre(
  id: string,
  bloco: string,
  secao: SecaoId,
  texto: ItemCatalogo["texto"],
  extra: Extra & { origem?: string } = {},
): ItemCatalogo {
  const { origem = "sempre", ...resto } = extra;
  return { id, bloco, secao, origem, texto, estado: () => "entra", ...resto };
}

function seSim(
  pergunta: string,
  id: string,
  bloco: string,
  texto: ItemCatalogo["texto"],
  extra: Extra = {},
): ItemCatalogo {
  return {
    id,
    bloco,
    secao: PERGUNTA_POR_ID[pergunta].secao,
    origem: pergunta,
    texto,
    estado: (c) => estadoSimNao(c.r(pergunta)),
    ...extra,
  };
}

function seOpcao(
  pergunta: string,
  valores: string[],
  id: string,
  bloco: string,
  texto: ItemCatalogo["texto"],
  extra: Extra = {},
): ItemCatalogo {
  return {
    id,
    bloco,
    secao: PERGUNTA_POR_ID[pergunta].secao,
    origem: pergunta,
    texto,
    estado: (c) => {
      const v = c.r(pergunta);
      if (v === undefined || v === "") return "pendente";
      return valores.includes(String(v)) ? "entra" : "riscado";
    },
    ...extra,
  };
}

const comDetalhe = (base: string, id: string, rotulo?: string) => (c: Contexto) => {
  const d = c.detalhe(id).trim();
  return d ? `${base} (${rotulo ? `${rotulo}: ` : ""}${d})` : base;
};

const PEDIDO = "Colocar pedido";
const FATURAR = "Faturar e emitir";
const temModulo = (m: string) => (c: Contexto) => c.tem(m);

export const ITENS: ItemCatalogo[] = [
  // Kickoff
  sempre("kick-expectativas", "kickoff", "abertura", "Alinhamento de expectativas e do cronograma"),
  sempre("kick-levantamento", "kickoff", "abertura", "Levantamento por perguntas-chave de cada módulo"),
  seOpcao(
    "0.1",
    ["concentrado"],
    "kick-formato-enxuto",
    "kickoff",
    "Formato enxuto: um multiplicador acompanha todos os módulos e repassa para o time",
  ),
  seOpcao(
    "0.1",
    ["segmentado"],
    "kick-formato-area",
    "kickoff",
    "Formato por área: responsável de cada trecho (tabela de preço, pedido, faturamento, compras, financeiro), com o multiplicador acompanhando o todo",
  ),
  sempre(
    "kick-abertas",
    "kickoff",
    "abertura",
    "Responsáveis, principais dores, pontos específicos e processos em outras ferramentas",
  ),
  sempre(
    "kick-suporte",
    "kickoff",
    "abertura",
    "Apresentar o suporte: canal de atendimento e a ajuda (?) do sistema",
  ),

  // Implementação (cadastros gerais)
  sempre(
    "impl-base",
    "implementacao",
    "cadastros",
    "Itens, pessoas e serviços (serviços como opcional): base de todos os módulos",
  ),
  sempre("impl-fiscal", "implementacao", "cadastros", "Configuração fiscal, certificado A1 e logo"),
  {
    id: "impl-fiscal-simples",
    bloco: "implementacao",
    secao: "abertura",
    origem: "0.2",
    texto: "Fiscal do Simples: cenários com CSOSN; em regra não entrega SPED Fiscal nem Contribuições",
    estado: (c) => {
      const ramo = ramoRegime(String(c.r("0.2") ?? ""));
      if (!ramo) return "pendente";
      return ramo === "simples" ? "entra" : "riscado";
    },
  },
  {
    id: "impl-fiscal-normal",
    bloco: "implementacao",
    secao: "abertura",
    origem: "0.2",
    texto: (c) =>
      "Fiscal do regime normal: SPED ICMS/IPI e Contribuições no escopo; IBS/CBS só vale aqui" +
      (producaoPropria(c) ? "; com produção própria, checar o Bloco K" : ""),
    estado: (c) => {
      const ramo = ramoRegime(String(c.r("0.2") ?? ""));
      if (!ramo) return "pendente";
      return ramo === "normal" ? "entra" : "riscado";
    },
  },
  sempre("impl-conta", "implementacao", "cadastros", "Conta bancária com saldo inicial correto"),
  seSim(
    "1.1",
    "impl-importacao",
    "implementacao",
    "Importação de dados: pedir as planilhas (uma informação por coluna, sem célula mesclada). Ordem: itens, pessoas, composições, plano de contas",
  ),
  sempre(
    "impl-usuarios",
    "implementacao",
    "cadastros",
    (c) => {
      const combinado = String(c.r("1.2") ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join("; ");
      return (
        "Usuários e permissões: perfil de cada um e as liberações individuais (tabelas de preço, depósitos, contas, estágios de OP)" +
        (combinado ? ` (combinado: ${combinado})` : "")
      );
    },
  ),
  seSim("1.3", "impl-integracoes", "implementacao", (c) => {
    const lista = c.integracoes.trim();
    return (
      `Integrações${lista ? `: ${lista}` : ""}. Outra integração: orçamento à parte. ` +
      "Via API: o fornecedor entrega a documentação e a integração é do cliente"
    );
  }),
  seSim(
    "1.4",
    "impl-etiquetas",
    "implementacao",
    comDetalhe(
      "Etiquetas: pedir o modelo da impressora (Zebra, linguagem ZPL; Argox não funciona)",
      "1.4",
      "modelo",
    ),
  ),
  seSim(
    "1.5",
    "impl-lote",
    "implementacao",
    "Lote: habilitar no cadastro do item (se não vier habilitado desde o cadastro, tem que voltar e habilitar depois)",
    { acaoBase: "Habilitar o controle de lote no cadastro dos itens" },
  ),
  seSim(
    "1.6",
    "impl-serie",
    "implementacao",
    "Número de série: habilitar no cadastro do item (normalmente já vem definido no contrato de venda)",
    { acaoBase: "Habilitar o número de série no cadastro dos itens" },
  ),
  seSim("2.7", "impl-variacoes", "implementacao", "Variações: cadastrar as variações do item", {
    mostra: temModulo("vendas"),
  }),

  // Validação da implementação
  sempre(
    "val-avancar",
    "validacao-implementacao",
    "cadastros",
    "Para avançar: fiscal, certificado, logo, usuários, itens, pessoas e conta bancária",
  ),
  seSim("2.7", "val-variacoes", "validacao-implementacao", "Variações cadastradas e testadas", {
    mostra: temModulo("vendas"),
  }),

  // Vendas: colocar pedido
  sempre("ven-pedido", "vendas", "vendas", "Pedido de venda, cliente e configuração do PDF do pedido", {
    grupo: PEDIDO,
  }),
  sempre(
    "ven-pedido-real",
    "vendas",
    "vendas",
    "Validar com um pedido real do cliente, não com um pedido genérico só para cumprir tarefa",
    { grupo: PEDIDO },
  ),
  seSim(
    "2.1",
    "ven-orcamento",
    "vendas",
    comDetalhe("Orçamento: fluxo de orçamento para pedido e quem aprova", "2.1", "aprova"),
    { grupo: PEDIDO },
  ),
  seSim(
    "2.2",
    "ven-aprovacao",
    "vendas",
    comDetalhe("Aprovação do pedido: definir quem aprova (evitar uma pessoa só)", "2.2", "aprova"),
    { grupo: PEDIDO },
  ),
  seSim(
    "2.3",
    "ven-contratos",
    "vendas",
    "Contratos: o contrato gera os pedidos; mostrar o que o layout padrão entrega",
    { grupo: PEDIDO },
  ),
  seSim(
    "2.8",
    "ven-vendedor",
    "vendas",
    "Perfil de vendedor: o que ele enxerga e os bloqueios de preço, desconto e comissão, configurados desde o início",
    { grupo: PEDIDO },
  ),
  seSim("2.9", "ven-tabela", "vendas", "Tabela de preço: cadastrar e liberar por usuário", {
    grupo: PEDIDO,
  }),
  seOpcao(
    "2.10",
    ["padrao"],
    "ven-cond-padrao",
    "vendas",
    "Condições de pagamento padrão: usar as que já vêm no sistema",
    { grupo: PEDIDO },
  ),
  seOpcao(
    "2.10",
    ["propria"],
    "ven-cond-propria",
    "vendas",
    "Condição de pagamento personalizada (única customização do bloco: primeira parcela em aberto)",
    { grupo: PEDIDO },
  ),

  // Vendas: faturar e emitir
  {
    id: "ven-documentos",
    bloco: "vendas",
    secao: "vendas",
    grupo: FATURAR,
    origem: "2.5",
    texto: (c) =>
      `Documentos fiscais${c.tiposNF.length ? `: ${c.tiposNF.join(", ")}` : ""}`,
    estado: (c) => (c.tiposNF.length ? "entra" : "pendente"),
  },
  seSim(
    "2.5.1",
    "ven-cenarios",
    "vendas",
    "Cenários fiscais por NCM e estado: configurar antes do treinamento de faturamento",
    { grupo: FATURAR },
  ),
  sempre(
    "ven-devolucao",
    "vendas",
    "vendas",
    "Devolução e nota de devolução (costuma ficar de fora do treinamento)",
    { grupo: FATURAR },
  ),
  seOpcao(
    "2.4",
    ["especiais"],
    "ven-especiais",
    "vendas",
    comDetalhe(
      "Tipos especiais: venda futura, triangular, consignada e nota fiscal avulsa (configurar os cenários antes do treinamento)",
      "2.4",
      "usa",
    ),
    { grupo: FATURAR },
  ),
  seSim("2.6", "ven-vale", "vendas", "Vale crédito: configurar e validar junto com o faturamento", {
    grupo: FATURAR,
  }),
  seSim(
    "2.11",
    "ven-carga",
    "vendas",
    "Separação, conferência e carga: levantar o fluxo físico e direcionar as telas; conferência em até 3 estágios, com leitor ou pelo app",
    { grupo: FATURAR },
  ),
  seSim(
    "2.12",
    "ven-parcial",
    "vendas",
    "Faturamento parcial: cada faturamento parcial gera nova numeração",
    { grupo: FATURAR },
  ),
  sempre(
    "ven-kanban",
    "vendas",
    "vendas",
    "Kanban de vendas no fim do treinamento, se fizer sentido (os estágios padrão já vêm ligados ao status do pedido; renomear o estágio desliga a ação automática)",
    { grupo: FATURAR },
  ),

  // Produção
  sempre(
    "prod-estagios",
    "producao",
    "producao",
    "Apresentar primeiro: estágios de produção (kanban), o que faz sentido visual para quem está começando",
  ),
  seOpcao(
    "3.1",
    ["estoque", "ambos"],
    "prod-op-manual",
    "producao",
    "OP manual: criar a produção a partir do item e do estoque",
  ),
  seOpcao(
    "3.1",
    ["demanda", "ambos"],
    "prod-op-pedido",
    "producao",
    "OP a partir do pedido de venda (se tudo vem de pedido, não precisa mostrar a OP manual)",
  ),
  {
    ...seOpcao(
      "3.2",
      ["kanban"],
      "prod-basico",
      "producao",
      "Bloco básico: desabilitar o modo roteiro em Configurações Gerais (a tela da OP fica enxuta)",
      { acaoBase: "Desabilitar o modo roteiro em Configurações Gerais" },
    ),
    estado: (c) => estadoModoProducao(c, "kanban"),
  },
  {
    ...seOpcao(
      "3.2",
      ["roteiro"],
      "prod-completo",
      "producao",
      "Bloco completo, em cadeia: operações, roteiro no item, operadores e máquinas (sem operação não há roteiro; sem roteiro não há operador; sem operador não há máquina)",
    ),
    estado: (c) => estadoModoProducao(c, "roteiro"),
  },
  sempre(
    "prod-definir-modo",
    "producao",
    "producao",
    "Definir no treinamento de produção: roteiro ou kanban simples (mostrar os dois caminhos e decidir com o cliente)",
    { origem: "3.2", mostra: (c) => producaoPropria(c) && c.r("3.2") === "validar" },
  ),
  seSim(
    "3.3",
    "prod-composicao",
    "producao",
    "Composição: cadastrar e decidir com o cliente reservar estoque das composições, checar estoque ao finalizar a OP e movimentar só o 1º nível",
  ),
  seSim("3.4", "prod-requisicao", "producao", "Requisição de material pela OP (o compras aprova)"),
  seSim("3.5", "prod-oc", "producao", "Ordem de compra direto pela OP"),
  sempre(
    "prod-finalizacao",
    "producao",
    "producao",
    (c) => {
      const quem = String(c.r("3.6") ?? "").trim();
      return (
        "Finalização da OP: total ou parcial, só com o produto pronto de fato (é o que dá entrada no estoque e baixa nos insumos)" +
        (quem ? `. Quem finaliza: ${quem}` : "")
      );
    },
    { origem: "3.6" },
  ),
  sempre("prod-sempre", "producao", "producao", "PDF de produção, relatórios e dashboard de produção"),

  // Compras e estoque
  sempre(
    "comp-custo",
    "compras",
    "compras",
    "Boa prática: trabalhar com custo na entrada (Configurações > Opções Gerais > Pedido de compra > atualizar valores)",
    {
      mostra: temProducaoPropria,
      acaoBase: "Configurar custo na entrada (Opções Gerais > Pedido de compra > atualizar valores)",
    },
  ),
  seSim(
    "4.1",
    "comp-pedido",
    "compras",
    "Pedido de compra: associar a NF-e ao pedido ou criar o pedido na importação da nota",
  ),
  seSim(
    "4.2",
    "comp-nfe",
    "compras",
    "Importação de NF-e de entrada (Sefaz ou XML), com conversão de unidade; inclui notas de comunicação e energia",
  ),
  seSim("4.3", "comp-cte", "compras", "Importação de CT-e: importar o frete e vincular à entrada"),
  seSim(
    "4.4",
    "comp-mov-manual",
    "compras",
    "Movimentação de estoque manual e em massa, com permissão definida por usuário",
  ),
  seSim("4.5", "comp-requisicao", "compras", "Requisição de material: requisição, aprovação e ordem de compra", {
    mostra: temProducaoPropria,
  }),
  seSim("4.6", "comp-mrp", "compras", "MRP: necessidade de material de todas as OPs", {
    mostra: temProducaoPropria,
  }),
  seSim(
    "4.7",
    "comp-comprometidas",
    "compras",
    "Quantidades comprometidas: pedidos e OPs em aberto que comprometem o estoque do item",
  ),
  seSim(
    "4.8",
    "comp-critico",
    "compras",
    "Estoque crítico: mínimo e máximo no item e planejamento de reposição",
  ),
  seSim(
    "4.9",
    "comp-reserva",
    "compras",
    "Reserva de estoque (venda e produção): é parâmetro, não tela; o efeito aparece nas quantidades comprometidas e no MRP",
    { acaoBase: "Ativar o parâmetro de reserva de estoque" },
  ),
  seSim("4.10", "comp-inventario", "compras", "Inventário: criar, data, descrição e aprovação"),

  // Financeiro
  sempre(
    "fin-base",
    "financeiro",
    "financeiro",
    "Contas a pagar e a receber, conciliação, fluxo de caixa, relatórios de pagamentos e de lançamentos",
  ),
  {
    id: "fin-plano",
    bloco: "financeiro",
    secao: "financeiro",
    origem: "5.1",
    texto: (c) => {
      const v = c.r("5.1");
      const padrao = v === "padrao" || v === false;
      return padrao
        ? "Plano de contas padrão do sistema: revisar as categorias financeiras com o cliente, mantendo as categorias enxutas (excesso atrapalha o DRE)"
        : "Plano de contas próprio: cadastrar (ou importar) o plano do cliente e as categorias financeiras, mantendo as categorias enxutas (excesso atrapalha o DRE)";
    },
    estado: (c) => (c.r("5.1") === undefined || c.r("5.1") === "" ? "pendente" : "entra"),
  },
  seSim(
    "5.2",
    "fin-dre",
    "financeiro",
    "DRE gerencial: definir com o cliente o regime (caixa ou competência)",
  ),
  seOpcao(
    "5.3",
    ["remessa"],
    "fin-boleto-remessa",
    "financeiro",
    comDetalhe(
      "Boleto por remessa: contas bancárias, remessa e importação do retorno",
      "5.3",
      "bancos",
    ),
  ),
  seOpcao(
    "5.3",
    ["integracao"],
    "fin-boleto-integracao",
    "financeiro",
    comDetalhe(
      "Boleto por integração: configurar a API do banco (ex.: Sicoob) e validar o retorno",
      "5.3",
      "bancos",
    ),
  ),
  seSim("5.4", "fin-boleto-lote", "financeiro", "Boleto em lote, para quem cobra muitos clientes de uma vez", {
    mostra: (c) => c.r("5.3") !== "nao",
  }),
  seSim(
    "5.5",
    "fin-cartao",
    "financeiro",
    "Cartão: cadastro da credenciadora e conciliação do recebimento",
  ),
  seSim("5.6", "fin-folha", "financeiro", "Folha de pagamento: lançamento da folha no financeiro"),
  seSim(
    "5.7",
    "fin-inadimplentes",
    "financeiro",
    "Bloqueio de clientes inadimplentes, conforme a política de crédito",
  ),
  seSim(
    "5.8",
    "fin-condicoes",
    "financeiro",
    "Condições de pagamento personalizadas: cadastrar as condições próprias do cliente",
  ),
  seSim("5.9", "fin-centro-custo", "financeiro", "Centro de custo, só se for fazer rateio de verdade"),
  seSim(
    "5.10",
    "fin-limite",
    "financeiro",
    "Limite de crédito por cliente: definir se o limite olha as parcelas em aberto e se a venda à vista fica fora do bloqueio de inadimplentes",
  ),

  // Momento final (com o cliente já usando o sistema)
  sempre(
    "mf-campos",
    "momento-final",
    "cadastros",
    "Campos personalizados e obrigatórios: mostrar as regras condicionais (obrigatório só em certo momento)",
  ),
  sempre("mf-tags", "momento-final", "cadastros", "Tags, com 1 ou 2 exemplos reais"),
  sempre(
    "mf-smtp",
    "momento-final",
    "cadastros",
    "Servidor de e-mail próprio (SMTP): configurar no início confunde e gera desgaste",
  ),
  sempre(
    "mf-metas",
    "momento-final",
    "vendas",
    "Metas de venda: cada cliente quer de um jeito; apresentar com a venda já rodando",
    { mostra: temModulo("vendas") },
  ),
  sempre(
    "mf-producao",
    "momento-final",
    "producao",
    "Setores, tipos de parada de máquina, pausas automáticas de operação, não conformidade e POPs (depois da produção rodando)",
    { mostra: temProducaoPropria },
  ),
  sempre(
    "mf-regua",
    "momento-final",
    "financeiro",
    "Réguas de cobrança: criar e definir os parâmetros; o aviso de vencimento fica dentro da régua, com regras condicionais",
    { mostra: temModulo("financeiro") },
  ),
  sempre(
    "mf-dashboards",
    "momento-final",
    "cadastros",
    "Dashboards personalizados: recurso liberado pelo administrativo do fornecedor, não vem ativo",
    { acaoBase: "Pedir ao administrativo do fornecedor a liberação dos dashboards personalizados" },
  ),
];

// ---------------------------------------------------------------------------
// Avaliação
// ---------------------------------------------------------------------------

export function criarContexto(d: DadosLevantamento): Contexto {
  const lev = d.levantamento;
  const resp = lev.respostas;
  const modulos = new Set(d.modulos);
  const r = (id: string): ValorResposta | undefined => {
    switch (id) {
      case "0.2":
        return d.regimeFiscal || undefined;
      case "0.3":
        return d.emiteSped ? true : resp["0.3"] === false ? false : undefined;
      case "1.1":
        return d.importaPlanilhas ? true : resp["1.1"] === false ? false : undefined;
      case "1.3":
        return d.temIntegracoes ? true : resp["1.3"] === false ? false : undefined;
      case "2.5":
        return d.tiposNotaFiscal.length ? d.tiposNotaFiscal : undefined;
    }
    const p = PERGUNTA_POR_ID[id];
    if (p?.espelho) {
      const v = resp[p.espelho.de];
      if (p.espelho.sim === undefined) return v;
      if (v === p.espelho.sim) return true;
      if (v === p.espelho.nao) return false;
      return undefined;
    }
    return resp[id];
  };
  return {
    r,
    tem: (m) => modulos.has(m),
    detalhe: (id) => (id === "1.3" ? d.integracoes : lev.detalhes[id] ?? ""),
    integracoes: d.integracoes,
    tiposNF: d.tiposNotaFiscal,
    ajustes: lev.ajustes,
  };
}

export interface ItemBlocoView {
  id: string;
  texto: string;
  /** "sempre", id da pergunta ou "manual". */
  origem: string;
  estado: EstadoItem;
  /** Estado que a resposta decidiu, antes de qualquer ajuste à mão. */
  estadoResposta?: EstadoItem;
  grupo?: string;
  /** Riscado, liberado ou adicionado à mão. */
  manual?: boolean;
  /** Índice em ajustes.extras (só para tópicos adicionados à mão). */
  extraIndice?: number;
  acaoBase?: string;
}

/**
 * Itens de um bloco no modelo novo. Blocos sem item no catálogo (validações por módulo,
 * Primeiro Sucesso) usam os tópicos de sempre como itens fixos.
 */
export function itensDoBloco(
  blocoId: string,
  c: Contexto,
  topicosBase: string[],
): ItemBlocoView[] {
  const doCatalogo = ITENS.filter((i) => i.bloco === blocoId && (i.mostra ? i.mostra(c) : true));
  let itens: ItemBlocoView[] = doCatalogo.length
    ? doCatalogo.map((i) => {
        const estado = i.estado(c);
        return {
          id: i.id,
          texto: typeof i.texto === "function" ? i.texto(c) : i.texto,
          origem: i.origem,
          estado,
          estadoResposta: estado,
          grupo: i.grupo,
          acaoBase: i.acaoBase,
        };
      })
    : topicosBase.map((t, k) => ({
        id: `${blocoId}-base-${k}`,
        texto: t,
        origem: "sempre",
        estado: "entra" as EstadoItem,
        estadoResposta: "entra" as EstadoItem,
      }));

  const aj = c.ajustes[blocoId];
  if (aj) {
    itens = itens.map((it) => {
      const f = aj.forcar[it.id];
      return f && f !== it.estado ? { ...it, estado: f, manual: true } : it;
    });
    aj.extras.forEach((texto, k) =>
      itens.push({
        id: `${blocoId}-extra-${k}`,
        texto,
        origem: "manual",
        estado: "entra",
        manual: true,
        extraIndice: k,
      }),
    );
  }
  return itens;
}

export function secoesVisiveis(c: Contexto): InfoSecao[] {
  return SECOES.filter((s) => !s.modulo || c.tem(s.modulo));
}

export function perguntasDaSecao(secao: SecaoId, c: Contexto): Pergunta[] {
  return PERGUNTAS.filter((p) => p.secao === secao && (p.mostra ?? sempreVisivel)(c));
}

export function respondida(p: Pergunta, c: Contexto): boolean {
  const v = c.r(p.id);
  if (v === undefined) return false;
  if (typeof v === "string") return v.trim() !== "";
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

export function progressoSecao(secao: SecaoId, c: Contexto): { feitas: number; total: number } {
  const lista = perguntasDaSecao(secao, c);
  return { feitas: lista.filter((p) => respondida(p, c)).length, total: lista.length };
}

export function progressoGeral(c: Contexto): { feitas: number; total: number } {
  return secoesVisiveis(c).reduce(
    (acc, s) => {
      const p = progressoSecao(s.id, c);
      return { feitas: acc.feitas + p.feitas, total: acc.total + p.total };
    },
    { feitas: 0, total: 0 },
  );
}

/** Itens "sempre entra" e "momento final" de uma coluna do fluxograma (para a tela). */
export function resumoDaSecao(
  secao: SecaoId,
  c: Contexto,
): { sempre: string[]; momentoFinal: string[] } {
  const daSecao = ITENS.filter((i) => i.secao === secao && (i.mostra ? i.mostra(c) : true));
  const txt = (i: ItemCatalogo) => (typeof i.texto === "function" ? i.texto(c) : i.texto);
  return {
    sempre: daSecao
      .filter((i) => i.origem === "sempre" && i.bloco !== "momento-final")
      .map(txt),
    momentoFinal: daSecao.filter((i) => i.bloco === "momento-final").map(txt),
  };
}

/**
 * Blocos que uma pergunta liga (para mostrar "Liga: Implementação" ao lado dela).
 * Inclui as perguntas repetidas em outro módulo (3.4 e 4.5, 2.10 e 5.8).
 */
export function blocosLigados(perguntaId: string): string[] {
  const p = PERGUNTA_POR_ID[perguntaId];
  const alvo = p?.espelho ? p.espelho.de : perguntaId;
  const relacionadas = new Set([
    perguntaId,
    alvo,
    ...PERGUNTAS.filter((q) => q.espelho?.de === alvo).map((q) => q.id),
  ]);
  const ids = ITENS.filter((i) => relacionadas.has(i.origem)).map((i) => i.bloco);
  return [...new Set(ids)];
}

/** O alerta amarelo da pergunta está valendo para a resposta atual? */
export function alertaAtivo(p: Pergunta, v: ValorResposta | undefined): boolean {
  if (!p.alerta) return false;
  return p.alertaQuando ? p.alertaQuando(v) : v === true;
}

/** O campo de complemento da pergunta aparece para a resposta atual? */
export function detalheAtivo(p: Pergunta, v: ValorResposta | undefined): boolean {
  if (!p.detalhe) return false;
  return p.detalheQuando ? p.detalheQuando(v) : p.tipo === "simnao" && v === true;
}

/**
 * Resposta pronta para mostrar em documento (PDF, roteiro). Devolve null quando a
 * pergunta ainda não foi respondida.
 */
export function formatarResposta(p: Pergunta, c: Contexto): string | null {
  const v = c.r(p.id);
  if (!respondida(p, c)) return null;
  let base: string;
  if (p.tipo === "simnao") base = v === true ? "Sim" : "Não";
  else if (p.tipo === "opcao") {
    base = p.opcoes?.find((o) => o.valor === v)?.label ?? String(v);
  } else if (p.tipo === "multi") {
    const lista = Array.isArray(v) ? v : [];
    base = lista
      .map((x) => p.opcoes?.find((o) => o.valor === x)?.label ?? x)
      .join(", ");
  } else {
    base = String(v)
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .join("; ");
  }
  const detalhe = detalheAtivo(p, v) ? c.detalhe(p.id).trim() : "";
  return detalhe ? `${base}. ${detalhe}` : base;
}

/** Perguntas visíveis que colocam ou riscam tópico no bloco (para o roteiro da etapa). */
export function perguntasDoBloco(blocoId: string, c: Contexto): Pergunta[] {
  return secoesVisiveis(c)
    .flatMap((s) => perguntasDaSecao(s.id, c))
    .filter((p) => blocosLigados(p.id).includes(blocoId));
}

/** Bloco "de casa" de cada seção (para não repetir "Liga: Vendas" na aba de Vendas). */
export const BLOCO_DA_SECAO: Record<SecaoId, string> = {
  abertura: "kickoff",
  cadastros: "implementacao",
  vendas: "vendas",
  producao: "producao",
  compras: "compras",
  financeiro: "financeiro",
};

// ---------------------------------------------------------------------------
// Alterações (funções puras usadas pelo hook)
// ---------------------------------------------------------------------------

/**
 * Grava uma resposta. Perguntas espelhadas gravam na pergunta de origem, e as que já têm
 * coluna própria (regime, SPED, importação, integrações, documentos fiscais) gravam nela,
 * para os cálculos e exports antigos continuarem funcionando.
 */
export function aplicarResposta<T extends DadosLevantamento>(
  d: T,
  id: string,
  valor: ValorResposta | undefined,
): T {
  const p = PERGUNTA_POR_ID[id];
  let alvo = id;
  let v = valor;
  if (p?.espelho) {
    alvo = p.espelho.de;
    if (p.espelho.sim !== undefined) {
      v = valor === true ? p.espelho.sim : valor === false ? p.espelho.nao : undefined;
    }
  }
  const respostas = { ...d.levantamento.respostas };
  if (v === undefined) delete respostas[alvo];
  else respostas[alvo] = v;
  const out: T = {
    ...d,
    levantamento: {
      ...d.levantamento,
      respostas,
      doHandoff: d.levantamento.doHandoff.filter((x) => x !== alvo),
    },
  };
  switch (alvo) {
    case "0.2":
      out.regimeFiscal = typeof v === "string" ? v : "";
      delete respostas["0.2"];
      // Simples Nacional e MEI: em regra não entregam SPED, já marca "Não" (dá para mudar).
      if (ramoRegime(out.regimeFiscal) === "simples") {
        out.emiteSped = false;
        respostas["0.3"] = false;
      }
      break;
    case "0.3":
      out.emiteSped = v === true;
      break;
    case "1.1":
      out.importaPlanilhas = v === true;
      break;
    case "1.3":
      out.temIntegracoes = v === true;
      break;
    case "2.5":
      out.tiposNotaFiscal = Array.isArray(v) ? v : [];
      delete respostas["2.5"];
      break;
  }
  return out;
}

export function aplicarDetalhe<T extends DadosLevantamento>(d: T, id: string, texto: string): T {
  if (id === "1.3") return { ...d, integracoes: texto };
  return {
    ...d,
    levantamento: { ...d.levantamento, detalhes: { ...d.levantamento.detalhes, [id]: texto } },
  };
}

function ajusteDe(l: Levantamento, blocoId: string): AjusteBloco {
  const a = l.ajustes[blocoId];
  return a ? { extras: [...a.extras], forcar: { ...a.forcar } } : { extras: [], forcar: {} };
}

/** Risca ou libera um item à mão. Se voltar ao que a resposta decidiu, some o ajuste. */
export function alternarItemManual(
  l: Levantamento,
  blocoId: string,
  item: ItemBlocoView,
  estadoPelaResposta: EstadoItem,
): Levantamento {
  const aj = ajusteDe(l, blocoId);
  const novo: "entra" | "riscado" = item.estado === "riscado" ? "entra" : "riscado";
  if (novo === estadoPelaResposta) delete aj.forcar[item.id];
  else aj.forcar[item.id] = novo;
  return { ...l, ajustes: { ...l.ajustes, [blocoId]: aj } };
}

export function adicionarExtra(l: Levantamento, blocoId: string, texto: string): Levantamento {
  const t = texto.trim();
  if (!t) return l;
  const aj = ajusteDe(l, blocoId);
  aj.extras.push(t);
  return { ...l, ajustes: { ...l.ajustes, [blocoId]: aj } };
}

export function removerExtra(l: Levantamento, blocoId: string, indice: number): Levantamento {
  const aj = ajusteDe(l, blocoId);
  aj.extras.splice(indice, 1);
  return { ...l, ajustes: { ...l.ajustes, [blocoId]: aj } };
}

/**
 * Pré-marca respostas com o que já veio do Handoff (só preenche o que está sem resposta).
 * Valores "falso" do Handoff não entram: nos campos sim/não dele, falso também é o padrão
 * de quem não respondeu.
 */
export function semearDoHandoff(
  l: Levantamento,
  h: HandoffParaLevantamento | null | undefined,
): Levantamento {
  if (!h) return l;
  const respostas = { ...l.respostas };
  const origem = new Set(l.doHandoff);
  const por = (id: string, v: ValorResposta) => {
    if (respostas[id] === undefined) {
      respostas[id] = v;
      origem.add(id);
    }
  };
  if (h.controleLote) por("1.5", true);
  if (h.controleSerie) por("1.6", true);
  if (h.gradesProduto) por("2.7", true);
  if (h.roteiroProducao) por("3.2", "roteiro");
  const tp = h.tipoProducao ?? "";
  if (tp === "Não utiliza") por("3.0", false);
  else if (tp === "Sob Demanda" || tp === "Para Estoque" || tp === "Ambos") {
    por("3.0", true);
    por("3.1", tp === "Sob Demanda" ? "demanda" : tp === "Para Estoque" ? "estoque" : "ambos");
  }
  const comp = h.complexidadeComposicoes ?? "";
  if (comp === "Simples" || comp === "Complexa") por("3.3", true);
  else if (comp === "Não utiliza") por("3.3", false);
  return { ...l, respostas, doHandoff: [...origem] };
}
