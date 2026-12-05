import {
  criarContexto,
  itensDoBloco,
  modeloNovo,
  producaoPropria,
} from "./levantamento";
import type { DadosLevantamento, ItemBlocoView } from "./levantamento";

export type BlocoTipo = "fixo" | "arrastavel";

export type ModuloId = "vendas" | "producao" | "compras" | "financeiro";

export interface Bloco {
  id: string;
  nome: string;
  tipo: BlocoTipo;
  modulo: string | null;
  dias: number;
  cor: string;
  corTexto: string;
  /** Tópicos que entram no treinamento (é o que PDF, PPT e link do cliente mostram). */
  topicos: string[];
  tarefaChave: string;
  descricao: string;
  /** Só no modelo com levantamento: todos os itens, com o estado de cada um. */
  itens?: ItemBlocoView[];
  /** Fica fora do cálculo de datas do cronograma (ex.: Momento final ainda a validar). */
  semData?: boolean;
  /** Texto mostrado no lugar dos dias (ex.: "a validar"). */
  selo?: string;
}

export interface EtapaCronograma {
  id: string;
  nome: string;
  inicio: string;
  fim: string;
  dias: number;
}

export const BLOCOS_BASE: Bloco[] = [
  {
    id: "kickoff",
    nome: "Kickoff",
    tipo: "fixo",
    modulo: null,
    dias: 1,
    cor: "#1e3a5f",
    corTexto: "#ffffff",
    topicos: [
      "Alinhamento de expectativas",
      "Definição do cronograma",
      "Ponto focal e multiplicador",
      "Equipe e responsáveis",
    ],
    tarefaChave: "Confirmar equipe, criar grupo WhatsApp, enviar gravação",
    descricao: "Reunião oficial de início do projeto",
  },
  {
    id: "implementacao",
    nome: "Implementação",
    tipo: "fixo",
    modulo: null,
    dias: 20,
    cor: "#37474f",
    corTexto: "#ffffff",
    topicos: [
      "Configurações: configuração fiscal",
      "Configurações: certificado digital",
      "Configurações: logo da empresa",
      "Configurações: servidor de e-mail",
      "Configurações: integrações",
      "Configurações: breve explicação das opções gerais",
      "Conta: cadastro de usuários",
      "Cadastros: itens, pessoas, serviços, pedidos, lançamentos financeiros",
      "Cadastros: composições",
      "Cadastros: plano de contas / categorias financeiras",
      "Cadastros: contas bancárias e configuração de remessa",
      "Cadastros: depósitos",
      "Cadastros: tabelas de preço",
      "Cadastros: etiquetas",
      "Cadastros: tags",
      "Produção: personalizar os estágios da produção",
      "Produção: cadastrar operadores, operações e máquinas",
      "Produção: cadastrar os tipos de paradas de máquinas",
      "Produção: cadastrar nos itens o roteiro de produção",
    ],
    tarefaChave: "Fazer os cadastros ou enviar as planilhas para nós",
    descricao: "Estruturação da base de dados e parâmetros do sistema",
  },
  {
    id: "validacao-implementacao",
    nome: "Validação da Implementação",
    tipo: "fixo",
    modulo: null,
    dias: 1,
    cor: "#546e7a",
    corTexto: "#ffffff",
    topicos: [
      "Conferência dos cadastros",
      "Validação fiscal",
      "Testes de configuração",
    ],
    tarefaChave: "Validar 100% dos cadastros essenciais com checklist",
    descricao: "Garantir que o sistema está pronto para os treinamentos",
  },
  {
    id: "vendas",
    nome: "Vendas",
    tipo: "arrastavel",
    modulo: "vendas",
    dias: 8,
    cor: "#1565c0",
    corTexto: "#ffffff",
    topicos: [
      "Inserção de orçamentos, vendas, ordens de serviço",
      "Como configurar o PDF de pedidos, imprimir etiqueta",
      "Faturar uma venda",
      "Emitir uma nota",
      "Processo de devolução",
      "Mandar para a produção a partir da venda",
      "Cargas",
      "Dashboard",
    ],
    tarefaChave:
      "Configurar o PDF de pedido, gerar um pedido de venda, realizar um faturamento, gerar um rascunho de nota fiscal",
    descricao: "Ciclo comercial completo do orçamento ao faturamento",
  },
  {
    id: "producao",
    nome: "Produção",
    tipo: "arrastavel",
    modulo: "producao",
    dias: 8,
    cor: "#bf360c",
    corTexto: "#ffffff",
    topicos: [
      "Inserção de produções manuais",
      "Geração de PDF de produção",
      "Requisições",
      "Ativação, pausa e finalização de máquinas",
      "Finalização de OP",
      "Relatórios de produção",
    ],
    tarefaChave:
      "Inserir uma produção a partir da venda e/ou manual e finalizá-la",
    descricao: "Planejamento, execução e monitoramento da produção",
  },
  {
    id: "validacao-vendas",
    nome: "Validação Vendas",
    tipo: "arrastavel",
    modulo: "vendas",
    dias: 1,
    cor: "#42a5f5",
    corTexto: "#1a1a1a",
    topicos: [
      "Teste prático guiado",
      "Pedido de venda completo",
      "Simulação de faturamento",
    ],
    tarefaChave: "Cliente compartilha tela e executa ciclo completo de venda",
    descricao: "Validar autonomia do cliente no módulo de vendas",
  },
  {
    id: "validacao-producao",
    nome: "Validação Produção",
    tipo: "arrastavel",
    modulo: "producao",
    dias: 1,
    cor: "#ff8a65",
    corTexto: "#1a1a1a",
    topicos: ["Teste prático de OP", "Simulação do fluxo completo"],
    tarefaChave:
      "Cliente executa OP do início ao fim com compartilhamento de tela",
    descricao: "Validar autonomia do cliente no módulo de produção",
  },
  {
    id: "validacao-vendas-producao",
    nome: "Validação Vendas / Produção",
    tipo: "arrastavel",
    modulo: "vendas-producao",
    dias: 1,
    cor: "#b39ddb",
    corTexto: "#1a1a1a",
    topicos: [
      "Teste prático de venda guiado",
      "Pedido de venda completo",
      "Simulação de faturamento",
      "Teste prático de OP",
      "Simulação do fluxo de produção completo",
    ],
    tarefaChave:
      "Cliente executa ciclo de venda e OP completos com compartilhamento de tela",
    descricao: "Validar autonomia do cliente nos módulos de vendas e produção",
  },
  {
    id: "compras",
    nome: "Compras",
    tipo: "arrastavel",
    modulo: "compras",
    dias: 8,
    cor: "#2e7d32",
    corTexto: "#ffffff",
    topicos: [
      "Como criar uma compra manual",
      "Importar uma NFe",
      "Estoque e seus relatórios",
      "Inventário",
    ],
    tarefaChave:
      "Testar a importação de NFe e/ou inserir um pedido de compra manual, fazer a contagem do estoque: inventário",
    descricao: "Gestão de aquisições e controle de estoque",
  },
  {
    id: "financeiro",
    nome: "Financeiro",
    tipo: "arrastavel",
    modulo: "financeiro",
    dias: 8,
    cor: "#1b5e20",
    corTexto: "#ffffff",
    topicos: [
      "Lançamento de contas recorrentes",
      "Como anexar comprovantes e emitir recibos",
      "Como realizar a quitação manual de lançamentos e por conciliação",
      "Extrato, fluxo de caixa e DRE",
      "Dashboard financeiro",
    ],
    tarefaChave:
      "Lançar as contas recorrentes e realizar a quitação manual e/ou por conciliação",
    descricao: "Controle financeiro completo de ponta a ponta",
  },
  {
    id: "validacao-compras",
    nome: "Validação Compras",
    tipo: "arrastavel",
    modulo: "compras",
    dias: 1,
    cor: "#81c784",
    corTexto: "#1a1a1a",
    topicos: [
      "Teste importação de NF-e",
      "Pedido de compra completo",
      "Inventário simulado",
    ],
    tarefaChave:
      "Cliente importa NF-e e realiza inventário com compartilhamento de tela",
    descricao: "Validar autonomia do cliente no módulo de compras",
  },
  {
    id: "validacao-financeiro",
    nome: "Validação Financeiro",
    tipo: "arrastavel",
    modulo: "financeiro",
    dias: 1,
    cor: "#aed581",
    corTexto: "#1a1a1a",
    topicos: [
      "Simulação ciclo financeiro completo",
      "Quitação e conciliação",
      "Leitura de DRE / fluxo de caixa",
    ],
    tarefaChave:
      "Cliente executa ciclo financeiro completo com compartilhamento de tela",
    descricao: "Validar autonomia do cliente no módulo financeiro",
  },
  {
    id: "validacao-compras-financeiro",
    nome: "Validação Compras / Financeiro",
    tipo: "arrastavel",
    modulo: "compras-financeiro",
    dias: 1,
    cor: "#81c784",
    corTexto: "#1a1a1a",
    topicos: [
      "Teste importação de NF-e",
      "Simulação ciclo financeiro completo",
    ],
    tarefaChave:
      "Cliente realiza inventário e simula ciclo financeiro com compartilhamento de tela",
    descricao: "Validar autonomia do cliente em compras e financeiro",
  },
  {
    id: "primeiro-sucesso",
    nome: "Primeiro Sucesso",
    tipo: "fixo",
    modulo: null,
    dias: 30,
    cor: "#f57f17",
    corTexto: "#ffffff",
    topicos: [
      "Acompanhamento de 30 dias",
      "Meta: 2.000 eventos no Mixpanel",
      "Revisão dos módulos",
      "Consolidação das rotinas",
      "Apresentação de impactos",
    ],
    tarefaChave: "Atingir 2.000 eventos em 30 dias e validar adoção",
    descricao: "Consolidar a usabilidade e validar o sucesso da implantação",
  },
];

export const FIXOS_TOPO_IDS = [
  "kickoff",
  "implementacao",
  "validacao-implementacao",
] as const;
export const FIXO_RODAPE_ID = "primeiro-sucesso";

// Etapa nova do fluxograma v3: recursos avançados com o cliente já usando o sistema.
// Posição (antes do 1º Sucesso) e duração ainda a validar com o time, por isso fica
// fora das datas do cronograma e não mexe no Go Live.
export const BLOCO_MOMENTO_FINAL: Bloco = {
  id: "momento-final",
  nome: "Momento final",
  tipo: "fixo",
  modulo: null,
  dias: 0,
  cor: "#607d8b",
  corTexto: "#ffffff",
  topicos: [],
  tarefaChave:
    "Apresentar os recursos avançados que fizerem sentido para a rotina do cliente",
  descricao: "Recursos avançados, com o cliente já usando o sistema",
  semData: true,
  selo: "a validar",
};

// Ajustes de nome, descrição e tarefa-chave quando o cliente está no modelo com levantamento.
const META_MODELO_NOVO: Record<string, Partial<Bloco>> = {
  kickoff: {
    descricao: "Reunião de início: levantamento por perguntas-chave de cada módulo",
  },
  implementacao: {
    descricao:
      "Cadastros gerais e configurações. Os cadastros de produção foram para o treinamento de Produção",
  },
  vendas: {
    descricao: "Duas partes: colocar pedido e, depois, faturar e emitir",
    tarefaChave:
      "Configurar o PDF do pedido, colocar um pedido real do cliente e depois faturar e emitir a nota dele",
  },
  producao: {
    descricao: "Começa pelos estágios; o resto depende de roteiro ou kanban simples",
  },
  compras: {
    nome: "Compras e estoque",
    tarefaChave:
      "Importar uma NF-e real (ou lançar um pedido de compra) e conferir o estoque",
  },
};

export interface BlocosVisiveis {
  fixosTopo: Bloco[];
  arrastaveis: Bloco[];
  /** Fases fixas entre os módulos e o 1º Sucesso (só no modelo com levantamento). */
  fixosAntesRodape: Bloco[];
  fixoRodape: Bloco;
}

/**
 * Fases do cronograma. Sem levantamento (ou com levantamento vazio) monta o cronograma
 * antigo, só pelos módulos contratados. Com levantamento, os tópicos de cada bloco vêm
 * das respostas (ver lib/levantamento.ts).
 */
export function getBlocosVisiveis(
  modulos: string[],
  importaPlanilhas: boolean,
  validacoesSeparadas: boolean = false,
  dadosLevantamento?: DadosLevantamento | null,
): BlocosVisiveis {
  const legado = blocosLegado(modulos, importaPlanilhas, validacoesSeparadas);
  if (!dadosLevantamento || !modeloNovo(dadosLevantamento.levantamento)) {
    return legado;
  }
  return blocosModeloNovo(legado, dadosLevantamento);
}

function blocosModeloNovo(
  legado: BlocosVisiveis,
  d: DadosLevantamento,
): BlocosVisiveis {
  const c = criarContexto(d);
  const comProducao = producaoPropria(c);

  const montar = (b: Bloco): Bloco => {
    const meta = META_MODELO_NOVO[b.id] ?? {};
    let base = b.topicos;
    let nome = meta.nome ?? b.nome;
    // Sem produção própria, a validação agrupada fica só com a parte de vendas.
    if (b.id === "validacao-vendas-producao" && !comProducao) {
      base = base.filter((t) => !/\bOP\b|produção/i.test(t));
      nome = "Validação Vendas";
    }
    const itens = itensDoBloco(b.id, c, base);
    return {
      ...b,
      ...meta,
      nome,
      itens,
      topicos: itens.filter((i) => i.estado === "entra").map((i) => i.texto),
    };
  };

  const visivel = (b: Bloco) => {
    if (comProducao) return true;
    if (b.id === "producao" || b.id === "validacao-producao") return false;
    if (b.id === "validacao-vendas-producao") return c.tem("vendas");
    return true;
  };

  return {
    fixosTopo: legado.fixosTopo.map(montar),
    arrastaveis: legado.arrastaveis.filter(visivel).map(montar),
    fixosAntesRodape: [montar(BLOCO_MOMENTO_FINAL)],
    fixoRodape: montar(legado.fixoRodape),
  };
}

function blocosLegado(
  modulos: string[],
  importaPlanilhas: boolean,
  validacoesSeparadas: boolean,
): BlocosVisiveis {
  const fixosTopo = FIXOS_TOPO_IDS.map((id) => {
    const base = BLOCOS_BASE.find((b) => b.id === id)!;
    if (id === "implementacao") {
      return { ...base, dias: importaPlanilhas ? 40 : base.dias };
    }
    return { ...base };
  });

  const arrastaveis = BLOCOS_BASE.filter((b) => b.tipo === "arrastavel").filter(
    (b) => {
      // Treinamentos: sempre que o módulo for contratado
      if (b.id === "vendas") return modulos.includes("vendas");
      if (b.id === "producao") return modulos.includes("producao");
      if (b.id === "compras") return modulos.includes("compras");
      if (b.id === "financeiro") return modulos.includes("financeiro");

      // Validações combinadas (modo agrupado)
      if (b.id === "validacao-vendas-producao")
        return (
          !validacoesSeparadas &&
          (modulos.includes("vendas") || modulos.includes("producao"))
        );
      if (b.id === "validacao-compras-financeiro")
        return (
          !validacoesSeparadas &&
          (modulos.includes("compras") || modulos.includes("financeiro"))
        );

      // Validações por módulo (modo separado)
      if (b.id === "validacao-vendas")
        return validacoesSeparadas && modulos.includes("vendas");
      if (b.id === "validacao-producao")
        return validacoesSeparadas && modulos.includes("producao");
      if (b.id === "validacao-compras")
        return validacoesSeparadas && modulos.includes("compras");
      if (b.id === "validacao-financeiro")
        return validacoesSeparadas && modulos.includes("financeiro");

      return false;
    },
  );

  const fixoRodape = BLOCOS_BASE.find((b) => b.id === FIXO_RODAPE_ID)!;
  return {
    fixosTopo,
    arrastaveis,
    fixosAntesRodape: [],
    fixoRodape: { ...fixoRodape },
  };
}

export function ordenarArrastaveis(
  arrastaveis: Bloco[],
  ordem: string[],
): Bloco[] {
  const map = new Map(arrastaveis.map((b) => [b.id, b]));
  const result: Bloco[] = [];
  for (const id of ordem) {
    const b = map.get(id);
    if (b) {
      result.push(b);
      map.delete(id);
    }
  }
  for (const b of map.values()) result.push(b);
  return result;
}

export function blocosNaOrdemFinal(
  visiveis: BlocosVisiveis,
  ordem: string[],
): Bloco[] {
  return [
    ...visiveis.fixosTopo,
    ...ordenarArrastaveis(visiveis.arrastaveis, ordem),
    ...visiveis.fixosAntesRodape,
    visiveis.fixoRodape,
  ];
}

function parseDataInicio(dataInicio: string): Date | null {
  if (!dataInicio) return null;
  const [y, m, d] = dataInicio.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

function addDaysUTC(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

function formatDDMMYYYY(date: Date): string {
  const d = String(date.getUTCDate()).padStart(2, "0");
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const y = date.getUTCFullYear();
  return `${d}/${m}/${y}`;
}

export function calcularCronograma(
  blocosTodos: Bloco[],
  dataInicio: string,
): EtapaCronograma[] {
  // Fases sem data (Momento final a validar) não entram nas datas nem no Go Live.
  const blocos = blocosTodos.filter((b) => !b.semData);
  const start = parseDataInicio(dataInicio);
  if (!start) {
    return blocos.map((b) => ({
      id: b.id,
      nome: b.nome,
      inicio: "—",
      fim: "—",
      dias: b.dias,
    }));
  }
  const result: EtapaCronograma[] = [];
  let cursor = new Date(start.getTime());
  for (const b of blocos) {
    const inicio = cursor;
    const fim = addDaysUTC(inicio, Math.max(0, b.dias - 1));
    result.push({
      id: b.id,
      nome: b.nome,
      inicio: formatDDMMYYYY(inicio),
      fim: formatDDMMYYYY(fim),
      dias: b.dias,
    });
    cursor = addDaysUTC(fim, 1);
  }
  return result;
}

export function totalDias(blocos: Bloco[]): number {
  return blocos.reduce((acc, b) => acc + (b.semData ? 0 : b.dias), 0);
}
