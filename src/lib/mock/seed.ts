// Dados 100% FICTÍCIOS para o modo demo. Nada aqui vem de cliente real.
export const PDF_DEMO_BASE64 =
  "JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1OTUgODQyXSAvQ29udGVudHMgNCAwIFIgL1Jlc291cmNlcyA8PCAvRm9udCA8PCAvRjEgNSAwIFIgPj4gPj4gPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCAxNTggPj4Kc3RyZWFtCkJUIC9GMSAxNiBUZiA3MiA3NDAgVGQgKEd1aWEgZGUgZGVtb25zdHJhY2FvIC0gZG9jdW1lbnRvIGZpY3RpY2lvIChwb3J0Zm9saW8pLiBOZW5odW0gZGFkbyByZWFsLikgVGogMCAtMjggVGQgKEVzdGUgUERGIGUgZ2VyYWRvIHBlbG8gbW9kbyBkZW1vIGRvIGFwcC4pIFRqIEVUCmVuZHN0cmVhbQplbmRvYmoKNSAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9IZWx2ZXRpY2EgPj4KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMTUgMDAwMDAgbiAKMDAwMDAwMDI0MSAwMDAwMCBuIAowMDAwMDAwNDUwIDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNiAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNTIwCiUlRU9GCg==";

export const seedUsuario = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "demo@example.com",
};

const agora = "2026-12-01T12:00:00.000Z";
const dia = (n: number) => new Date(Date.parse(agora) - n * 86_400_000).toISOString();

const handoffBase = {
  participantes: "Ana Exemplo (Comercial), Bruno Modelo (Implantação)",
  data: "2026-11-20",
  integracoesNecessarias: [],
  acessoAmbiente: true,
  kickoffAgendado: true,
};


const clienteExtra = (n: number, nome: string, fase: string, modulos: string[], concluidas: string[]) => ({
  id: `4444444${n}-4444-4444-8444-44444444444${n}`,
  cliente_nome: nome,
  cliente_cnpj: null,
  regime_fiscal: "Simples Nacional",
  modulos,
  ordem_blocos: null,
  importa_planilhas: false,
  validacoes_separadas: false,
  data_inicio: "2026-11-02",
  numero_usuarios: 5,
  fase_pipe: fase,
  etapas_concluidas: concluidas,
  handoff: { ...handoffBase },
  levantamento: null,
  crm_deal_id: null,
  pasta_drive: null,
  checklist_validacao: {},
  criado_em: dia(30 + n),
  atualizado_em: dia(n),
});

export const seedTabelas: Record<string, Record<string, unknown>[]> = {
  profiles: [
    {
      id: seedUsuario.id,
      email: seedUsuario.email,
      role: "admin",
      allowed_pages: [],
      avatar_url: null,
    },
  ],

  kickoffs: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      cliente_nome: "Empresa Exemplo Ltda",
      cliente_cnpj: null,
      regime_fiscal: "Simples Nacional",
      modulos: ["vendas", "producao", "financeiro"],
      ordem_blocos: null,
      importa_planilhas: true,
      validacoes_separadas: false,
      data_inicio: "2026-11-24",
      go_live_pretendido: "2027-01-15",
      numero_usuarios: 8,
      ponto_focal: { nome: "Carla Fictícia", cargo: "Gerente", telefone: "", email: "" },
      dores: "Controle de pedidos feito em planilhas.",
      fase_pipe: "kickoff",
      etapas_concluidas: ["kickoff"],
      handoff: { ...handoffBase, ramoAtividade: "Indústria de móveis (exemplo)" },
      levantamento: {
        versao: 1,
        ativo: true,
        respostas: {
          "0.1": "concentrado",
          "0.2": "Simples Nacional",
          "0.3": false,
          "1.1": true,
          "1.5": true,
          "1.6": false,
        },
        detalhes: {},
        ajustes: {},
        doHandoff: [],
      },
      gravacoes: [
        { etapa: "kickoff", url: "https://example.com/gravacao-kickoff", titulo: "Reunião de kickoff (exemplo)" },
      ],
      resumo_cliente: "Texto de exemplo: o cadastro base foi concluído e a próxima etapa é a importação de planilhas.",
      mensagem_link: "",
      etapas_ocultas: [],
      checklist_validacao: {
        "impl-fiscal": "sim",
        "impl-certificado": "sim",
        "impl-logo": "sim",
        "impl-usuarios": "sim",
        "impl-itens": "analise",
        "impl-pessoas": "sim",
        "impl-conta-bancaria": "nao",
      },
      criado_em: dia(12),
      atualizado_em: dia(1),
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      cliente_nome: "Comércio Demo ME",
      cliente_cnpj: null,
      regime_fiscal: "Lucro Presumido",
      modulos: ["vendas", "compras", "financeiro"],
      ordem_blocos: null,
      importa_planilhas: false,
      validacoes_separadas: true,
      data_inicio: "2026-11-10",
      go_live_pretendido: "2026-12-20",
      numero_usuarios: 4,
      ponto_focal: { nome: "Diego Teste", cargo: "Sócio", telefone: "", email: "" },
      dores: "Estoque sem controle por depósito.",
      fase_pipe: "vendas",
      etapas_concluidas: ["kickoff", "implementacao"],
      handoff: { ...handoffBase, ramoAtividade: "Comércio varejista (exemplo)" },
      levantamento: null,
      crm_deal_id: null,
      pasta_drive: null,
      checklist_validacao: {},
      criado_em: dia(25),
      atualizado_em: dia(3),
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      cliente_nome: "Indústria Modelo S.A.",
      cliente_cnpj: null,
      regime_fiscal: "Lucro Real",
      modulos: ["vendas", "producao", "compras", "financeiro"],
      ordem_blocos: null,
      importa_planilhas: true,
      validacoes_separadas: false,
      data_inicio: "2026-10-05",
      go_live_pretendido: "2026-12-01",
      numero_usuarios: 22,
      ponto_focal: { nome: "Elisa Amostra", cargo: "Diretora", telefone: "", email: "" },
      dores: "Roteiro de produção manual.",
      fase_pipe: "primeiro-sucesso",
      etapas_concluidas: ["kickoff", "implementacao", "vendas", "producao"],
      handoff: { ...handoffBase, ramoAtividade: "Metalurgia (exemplo)" },
      levantamento: null,
      crm_deal_id: null,
      pasta_drive: null,
      checklist_validacao: {},
      criado_em: dia(60),
      atualizado_em: dia(6),
    },
  ],

  // (clientes extras abaixo são concatenados ao final do arquivo)
  shared_links: [
    {
      id: "bbbbbbbb-0000-4000-8000-000000000001",
      kickoff_id: "11111111-1111-4111-8111-111111111111",
      token: "demo-token-ficticio",
      ativo: true,
      criado_em: dia(2),
    },
  ],

  guias: [
    ["Emissão de nota fiscal (modelo)", "Fiscal", "Passo a passo genérico para emitir e cancelar uma nota fiscal."],
    ["Pedido de venda do zero ao faturamento", "Vendas", "Fluxo completo: orçamento, pedido, faturamento e baixa."],
    ["Ordem de produção e roteiro", "Produção", "Como abrir uma OP, apontar etapas e finalizar a produção."],
    ["Conciliação bancária", "Financeiro", "Importar extrato, conciliar lançamentos e tratar divergências."],
    ["Cadastro de itens e variações", "Cadastros", "Boas práticas para cadastrar itens, unidades e grades."],
    ["Inventário e ajustes de estoque", "Estoque", "Contagem, ajuste e relatório de divergências."],
    ["Primeiros passos no sistema", "Geral", "Roteiro de boas-vindas para novos usuários."],
  ].map(([titulo, categoria, descricao], i) => ({
    id: `aaaaaaaa-0000-4000-8000-00000000000${i + 1}`,
    titulo,
    slug: String(titulo).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    categoria,
    descricao,
    arquivo_path: `aaaaaaaa-0000-4000-8000-00000000000${i + 1}/guia-demo.pdf`,
    mime: "application/pdf",
    tamanho_bytes: 940 + i * 1337,
    ativo: true,
    created_at: dia(20 - i),
    updated_at: dia(20 - i),
    created_by: seedUsuario.id,
  })),
};

seedTabelas.kickoffs.push(
  clienteExtra(1, "Serviços Teste Ltda", "cadastro-configuracao", ["vendas"], ["kickoff"]),
  clienteExtra(2, "Distribuidora Amostra Ltda", "producao", ["vendas", "producao"], ["kickoff", "implementacao", "vendas"]),
  clienteExtra(3, "Fábrica Fictícia Ltda", "financeiro", ["vendas", "compras", "financeiro"], ["kickoff", "implementacao", "vendas", "compras"]),
);
