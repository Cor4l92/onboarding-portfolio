import { useCallback, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  BLOCOS_BASE,
  blocosNaOrdemFinal,
  calcularCronograma,
  getBlocosVisiveis,
} from "../lib/blocks";
import type { Bloco, EtapaCronograma } from "../lib/blocks";
import {
  adicionarExtra,
  alternarItemManual,
  aplicarDetalhe,
  aplicarResposta,
  levantamentoNovo,
  modeloNovo,
  temDadosLevantamento,
  normalizarLevantamento,
  removerExtra,
  semearDoHandoff,
  VERSAO_LEVANTAMENTO,
} from "../lib/levantamento";
import type {
  EstadoItem,
  ItemBlocoView,
  Levantamento,
  ValorResposta,
} from "../lib/levantamento";
import {
  gravacoesDaEtapa,
  MAX_GRAVACOES_POR_ETAPA,
  MAX_MENSAGEM_LINK,
  MAX_RESUMO_CLIENTE,
  MAX_TITULO_GRAVACAO,
  normalizarGravacoes,
  normalizarIds,
  urlGravacaoValida,
} from "../lib/progresso";
import type { Gravacao } from "../lib/progresso";

// Normalização de nomes para evitar cards duplicados.
function normalizarNome(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export interface Contato {
  nome: string;
  cargo: string;
  telefone: string;
  email: string;
}

export interface UsuarioParticipante extends Contato {
  modulos: string[];
}

export interface RegimePorCnpj {
  cnpj: string;
  regime: string;
}

export function formatarRegimesPorCnpj(
  regimesPorCnpj: RegimePorCnpj[] | undefined | null,
  regimeFallback: string,
  separador = "\n",
): string {
  const validos = (regimesPorCnpj ?? []).filter(
    (r) => (r?.cnpj ?? "").trim() !== "" || (r?.regime ?? "").trim() !== "",
  );
  if (!validos.length) return regimeFallback;
  return validos
    .map((r) => {
      const cnpj = (r.cnpj ?? "").trim();
      const regime = (r.regime ?? "").trim() || "Não informado";
      return cnpj ? `${cnpj}: ${regime}` : regime;
    })
    .join(separador);
}

// Campos exclusivos da fase de Handoff (preenchidos antes do Kickoff).
// Os campos em comum com o Kickoff (nome, cnpj, regime, módulos, contatos,
// dores, tipos de NF, SPED, nº de usuários, integrações) ficam no nível
// do DadosCliente e são compartilhados entre as duas telas.
export interface HandoffData {
  participantes: string;
  data: string;
  ramoAtividade: string;
  multiplosLogins: boolean;
  obsAcessos: string;
  regimesPorCnpj: RegimePorCnpj[];
  obsFiscal: string;
  integracoesNecessarias: string[];
  funcionalidadesNaoUsadas: string;
  funcionalidadeEspecifica: string;
  sistemaAnterior: string;
  origemDadosImportacao: string;
  tipoProducao: string;
  complexidadeComposicoes: string;
  gradesProduto: boolean;
  roteiroProducao: boolean;
  controleLote: boolean;
  controleSerie: boolean;
  obsProducao: string;
  acessoAmbiente: boolean;
  kickoffAgendado: boolean;
  anotacoesEstrategicas: string;
}

export const handoffInicial: HandoffData = {
  participantes: "",
  data: "",
  ramoAtividade: "",
  multiplosLogins: false,
  obsAcessos: "",
  regimesPorCnpj: [],
  obsFiscal: "",
  integracoesNecessarias: [],
  funcionalidadesNaoUsadas: "",
  funcionalidadeEspecifica: "",
  sistemaAnterior: "",
  origemDadosImportacao: "",
  tipoProducao: "",
  complexidadeComposicoes: "",
  gradesProduto: false,
  roteiroProducao: false,
  controleLote: false,
  controleSerie: false,
  obsProducao: "",
  acessoAmbiente: false,
  kickoffAgendado: false,
  anotacoesEstrategicas: "",
};

export interface DadosCliente {
  id?: string;
  nome: string;
  cnpj: string;
  regimeFiscal: string;
  modulos: string[];
  importaPlanilhas: boolean;
  validacoesSeparadas: boolean;
  dataInicio: string;
  temIntegracoes: boolean;
  integracoes: string;
  goLivePretendido: string;
  participantesModulos: string;
  usuariosParticipantes: UsuarioParticipante[];
  pontoFocal: Contato;
  usuarioMultiplicador: Contato;
  customizacoes: string;
  notas: string;
  tiposNotaFiscal: string[];
  emiteSped: boolean;
  numeroUsuarios: number | "";
  dores: string;
  desafios: string;
  primeiroSucessoCliente: string;
  resumoReuniao: string;
  observacaoKickoff: string;
  temSistemaAnterior: boolean;
  sistemaAnterior: string;
  etapasConcluidas: string[];
  etapasOcultas: string[];
  fasePipe: string;
  handoff: HandoffData;
  /** Levantamento por perguntas-chave (ver lib/levantamento.ts). */
  levantamento: Levantamento;
  /** Links das gravações de cada treinamento (coluna kickoffs.gravacoes). */
  gravacoes: Gravacao[];
  /** Resumo do estado do cliente, aparece no link público. */
  resumoCliente: string;
  /** Texto que vai junto com o link ao copiar/enviar (não aparece no link). */
  mensagemLink: string;
}

const contatoVazio: Contato = { nome: "", cargo: "", telefone: "", email: "" };

export const dadosInicial: DadosCliente = {
  nome: "",
  cnpj: "",
  regimeFiscal: "",
  modulos: [],
  importaPlanilhas: false,
  validacoesSeparadas: false,
  dataInicio: "",
  temIntegracoes: false,
  integracoes: "",
  goLivePretendido: "",
  participantesModulos: "",
  usuariosParticipantes: [],
  pontoFocal: { ...contatoVazio },
  usuarioMultiplicador: { ...contatoVazio },
  customizacoes: "",
  notas: "",
  tiposNotaFiscal: [],
  emiteSped: false,
  numeroUsuarios: "",
  dores: "",
  desafios: "",
  primeiroSucessoCliente: "",
  resumoReuniao: "",
  observacaoKickoff: "",
  temSistemaAnterior: false,
  sistemaAnterior: "",
  etapasConcluidas: [],
  etapasOcultas: [],
  fasePipe: "handoff",
  handoff: { ...handoffInicial },
  // Cliente novo já nasce no modelo com levantamento; os antigos ({} no banco) não mudam.
  levantamento: levantamentoNovo(),
  gravacoes: [],
  resumoCliente: "",
  mensagemLink: "",
};

const ARRASTAVEIS_DEFAULT_ORDER = BLOCOS_BASE.filter(
  (b) => b.tipo === "arrastavel",
).map((b) => b.id);

export interface KickoffRow {
  id: string;
  cliente_nome: string;
  cliente_cnpj: string | null;
  regime_fiscal: string | null;
  modulos: string[] | null;
  ordem_blocos: string[] | null;
  importa_planilhas: boolean | null;
  validacoes_separadas: boolean | null;
  data_inicio: string | null;
  tem_integracoes: boolean | null;
  integracoes: string | null;
  go_live_pretendido: string | null;
  participantes_modulos: string | null;
  usuarios_participantes: UsuarioParticipante[] | null;
  cronograma: EtapaCronograma[] | null;
  customizacoes: string | null;
  ponto_focal: Contato | null;
  usuario_multiplicador: Contato | null;
  notas: string | null;
  tipos_nota_fiscal: string[] | null;
  emite_sped: boolean | null;
  numero_usuarios: number | null;
  dores: string | null;
  desafios: string | null;
  primeiro_sucesso_cliente: string | null;
  resumo_reuniao: string | null;
  observacao_kickoff: string | null;
  tem_sistema_anterior: boolean | null;
  sistema_anterior: string | null;
  etapas_concluidas: string[] | null;
  etapas_ocultas?: string[] | null;
  resumo_cliente?: string | null;
  mensagem_link?: string | null;
  fase_pipe: string | null;
  handoff: Partial<HandoffData> | null;
  levantamento: unknown;
  /** Ausente enquanto a migration da coluna não foi aplicada. */
  gravacoes?: unknown;
  crm_deal_id: number | null;
  pasta_drive: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface UseKickoff {
  dadosCliente: DadosCliente;
  ordemBlocos: string[];
  blocosOrdenados: Bloco[];
  blocosArrastaveis: Bloco[];
  blocosFixosTopo: Bloco[];
  /** Fases fixas antes do 1º Sucesso (Momento final, no modelo com levantamento). */
  blocosAntesRodape: Bloco[];
  blocoFixoRodape: Bloco;
  /** Cliente no modelo com levantamento por perguntas-chave. */
  modeloNovo: boolean;
  cronograma: EtapaCronograma[];
  totalDias: number;
  goLive: string;
  carregando: boolean;
  salvando: boolean;
  toast: { msg: string; tipo: "ok" | "erro" } | null;
  setOrdemBlocos: (ids: string[]) => void;
  updateCliente: <K extends keyof DadosCliente>(
    key: K,
    value: DadosCliente[K],
  ) => void;
  updateContato: (
    qual: "pontoFocal" | "usuarioMultiplicador",
    campo: keyof Contato,
    valor: string,
  ) => void;
  updateHandoff: <K extends keyof HandoffData>(
    key: K,
    value: HandoffData[K],
  ) => void;
  toggleIntegracaoNecessaria: (valor: string) => void;
  toggleModulo: (modulo: string) => void;
  toggleTipoNotaFiscal: (tipo: string) => void;
  toggleEtapaConcluida: (id: string) => void;
  toggleEtapaOculta: (id: string) => void;
  /** Adiciona link de gravação a uma etapa; devolve a mensagem de erro, ou null se entrou. */
  adicionarGravacao: (etapa: string, url: string, titulo: string) => string | null;
  removerGravacao: (etapa: string, url: string) => void;
  /** false enquanto a coluna kickoffs.gravacoes não existe no banco. */
  gravacoesDisponiveis: boolean;
  /** false enquanto as colunas de resumo e etapas ocultadas não existem no banco. */
  camposCompartilhamentoDisponiveis: boolean;
  /** Levantamento: grava a resposta de uma pergunta (undefined limpa). */
  responder: (id: string, valor: ValorResposta | undefined) => void;
  setDetalheLevantamento: (id: string, texto: string) => void;
  /** Risca ou libera à mão um item de um bloco. */
  alternarItemBloco: (
    blocoId: string,
    item: ItemBlocoView,
    estadoPelaResposta: EstadoItem,
  ) => void;
  adicionarTopicoBloco: (blocoId: string, texto: string) => void;
  removerTopicoBloco: (blocoId: string, indice: number) => void;
  /** Passa um cliente antigo para o modelo com levantamento (puxa o Handoff). */
  iniciarLevantamento: () => void;
  /** Cliente que estava no modelo antigo e foi convertido só em memória
   * (ainda não salvo): dá para voltar ao modelo antigo sem gravar nada. */
  podeVoltarModeloAntigo: boolean;
  /** Desfaz a conversão em memória; as respostas ficam guardadas na sessão
   * e voltam se o levantamento for iniciado de novo. */
  voltarModeloAntigo: () => void;
  reset: () => void;
  salvar: () => Promise<string | null>;
  carregar: (id: string) => Promise<boolean>;
  excluir: (id: string) => Promise<boolean>;
  listar: () => Promise<KickoffRow[]>;
  setToast: (t: { msg: string; tipo: "ok" | "erro" } | null) => void;
}

export interface KickoffOpcoes {
  /** Tela nova (/kickoff-novo): todo cliente aberto nela entra no modelo com
   * levantamento. O cliente antigo converte só em memória e é gravado no
   * próximo "Salvar" (a tela antiga e os demais clientes não mudam). */
  forcarModeloNovo?: boolean;
}

function semVersao(l: Levantamento): Levantamento {
  const c = { ...l } as Levantamento & { versao?: number };
  delete c.versao;
  return c;
}

export function useKickoff(opcoes?: KickoffOpcoes): UseKickoff {
  const forcarModeloNovo = opcoes?.forcarModeloNovo ?? false;
  const [dadosCliente, setDadosCliente] = useState<DadosCliente>(dadosInicial);
  /** Levantamento como está gravado (ou como nasce, no cliente novo). */
  const [levOriginal, setLevOriginal] = useState<Levantamento>(dadosInicial.levantamento);
  const [ordemUsuario, setOrdemUsuario] = useState<string[]>(
    ARRASTAVEIS_DEFAULT_ORDER,
  );
  const [carregando, setCarregando] = useState(false);
  // A coluna gravacoes chega por migration: até ela existir, o Salvar não a envia
  // (senão o update inteiro falha com coluna inexistente).
  const [gravacoesDisponiveis, setGravacoesDisponiveis] = useState(false);
  const [camposCompartilhamentoDisponiveis, setCamposCompartilhamentoDisponiveis] =
    useState(false);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<{
    msg: string;
    tipo: "ok" | "erro";
  } | null>(null);

  const visiveis = useMemo(
    () =>
      getBlocosVisiveis(
        dadosCliente.modulos,
        dadosCliente.importaPlanilhas,
        dadosCliente.validacoesSeparadas,
        dadosCliente,
      ),
    [dadosCliente],
  );

  // ordemBlocos é derivada: filtra os ids do usuário que ainda são visíveis
  // e adiciona ao fim os ids que entraram (novo módulo marcado).
  const ordemBlocos = useMemo(() => {
    const idsVisiveis = visiveis.arrastaveis.map((b) => b.id);
    const filtrado = ordemUsuario.filter((id) => idsVisiveis.includes(id));
    const adicionar = idsVisiveis.filter((id) => !filtrado.includes(id));
    return [...filtrado, ...adicionar];
  }, [visiveis, ordemUsuario]);

  const blocosOrdenados = useMemo(
    () => blocosNaOrdemFinal(visiveis, ordemBlocos),
    [visiveis, ordemBlocos],
  );

  const cronograma = useMemo(
    () => calcularCronograma(blocosOrdenados, dadosCliente.dataInicio),
    [blocosOrdenados, dadosCliente.dataInicio],
  );

  const totalDias = useMemo(
    () => blocosOrdenados.reduce((acc, b) => acc + b.dias, 0),
    [blocosOrdenados],
  );

  const goLive = cronograma.length
    ? cronograma[cronograma.length - 1].fim
    : "—";

  const updateCliente: UseKickoff["updateCliente"] = useCallback(
    (key, value) => {
      setDadosCliente((d) => ({ ...d, [key]: value }));
    },
    [],
  );

  const updateContato: UseKickoff["updateContato"] = useCallback(
    (qual, campo, valor) => {
      setDadosCliente((d) => ({ ...d, [qual]: { ...d[qual], [campo]: valor } }));
    },
    [],
  );

  const updateHandoff: UseKickoff["updateHandoff"] = useCallback(
    (key, value) => {
      setDadosCliente((d) => ({ ...d, handoff: { ...d.handoff, [key]: value } }));
    },
    [],
  );

  const toggleIntegracaoNecessaria = useCallback((valor: string) => {
    setDadosCliente((d) => {
      const lista = d.handoff.integracoesNecessarias;
      const has = lista.includes(valor);
      return {
        ...d,
        handoff: {
          ...d.handoff,
          integracoesNecessarias: has
            ? lista.filter((v) => v !== valor)
            : [...lista, valor],
        },
      };
    });
  }, []);

  const toggleModulo = useCallback((modulo: string) => {
    setDadosCliente((d) => {
      const has = d.modulos.includes(modulo);
      return {
        ...d,
        modulos: has
          ? d.modulos.filter((m) => m !== modulo)
          : [...d.modulos, modulo],
      };
    });
  }, []);

  const toggleTipoNotaFiscal = useCallback((tipo: string) => {
    setDadosCliente((d) => {
      const has = d.tiposNotaFiscal.includes(tipo);
      return {
        ...d,
        tiposNotaFiscal: has
          ? d.tiposNotaFiscal.filter((t) => t !== tipo)
          : [...d.tiposNotaFiscal, tipo],
      };
    });
  }, []);

  const toggleEtapaConcluida = useCallback((id: string) => {
    setDadosCliente((d) => {
      const has = d.etapasConcluidas.includes(id);
      return {
        ...d,
        etapasConcluidas: has
          ? d.etapasConcluidas.filter((e) => e !== id)
          : [...d.etapasConcluidas, id],
      };
    });
  }, []);

  const toggleEtapaOculta = useCallback((id: string) => {
    setDadosCliente((d) => {
      const has = d.etapasOcultas.includes(id);
      return {
        ...d,
        etapasOcultas: has
          ? d.etapasOcultas.filter((etapa) => etapa !== id)
          : [...d.etapasOcultas, id],
      };
    });
  }, []);

  const adicionarGravacao: UseKickoff["adicionarGravacao"] = useCallback(
    (etapa, url, titulo) => {
      const u = url.trim();
      if (!urlGravacaoValida(u)) {
        return "Cole um link completo começando com https://";
      }
      const atuais = gravacoesDaEtapa(dadosCliente.gravacoes, etapa);
      if (atuais.some((g) => g.url === u)) return "Esse link já está nesta etapa.";
      if (atuais.length >= MAX_GRAVACOES_POR_ETAPA) {
        return `Limite de ${MAX_GRAVACOES_POR_ETAPA} gravações por etapa.`;
      }
      setDadosCliente((d) => ({
        ...d,
        gravacoes: [
          ...d.gravacoes,
          { etapa, url: u, titulo: titulo.trim().slice(0, MAX_TITULO_GRAVACAO) },
        ],
      }));
      return null;
    },
    [dadosCliente.gravacoes],
  );

  const removerGravacao: UseKickoff["removerGravacao"] = useCallback((etapa, url) => {
    setDadosCliente((d) => ({
      ...d,
      gravacoes: d.gravacoes.filter((g) => !(g.etapa === etapa && g.url === url)),
    }));
  }, []);

  const responder: UseKickoff["responder"] = useCallback((id, valor) => {
    setDadosCliente((d) => aplicarResposta(d, id, valor));
  }, []);

  const setDetalheLevantamento: UseKickoff["setDetalheLevantamento"] =
    useCallback((id, texto) => {
      setDadosCliente((d) => aplicarDetalhe(d, id, texto));
    }, []);

  const alternarItemBloco: UseKickoff["alternarItemBloco"] = useCallback(
    (blocoId, item, estadoPelaResposta) => {
      setDadosCliente((d) => ({
        ...d,
        levantamento: alternarItemManual(
          d.levantamento,
          blocoId,
          item,
          estadoPelaResposta,
        ),
      }));
    },
    [],
  );

  const adicionarTopicoBloco: UseKickoff["adicionarTopicoBloco"] = useCallback(
    (blocoId, texto) => {
      setDadosCliente((d) => ({
        ...d,
        levantamento: adicionarExtra(d.levantamento, blocoId, texto),
      }));
    },
    [],
  );

  const removerTopicoBloco: UseKickoff["removerTopicoBloco"] = useCallback(
    (blocoId, indice) => {
      setDadosCliente((d) => ({
        ...d,
        levantamento: removerExtra(d.levantamento, blocoId, indice),
      }));
    },
    [],
  );

  /** Toggle "terá levantamento": liga (modelo novo) mantendo o que já foi
   * respondido; só grava no Salvar. */
  const iniciarLevantamento = useCallback(() => {
    setDadosCliente((d) => {
      const l = { ...d.levantamento, versao: VERSAO_LEVANTAMENTO } as Levantamento;
      delete l.ativo;
      return { ...d, levantamento: semearDoHandoff(l, d.handoff) };
    });
  }, []);

  /** Toggle desligado: volta ao cronograma antigo sem apagar as respostas
   * (ficam no jsonb com ativo=false); só grava no Salvar. */
  const voltarModeloAntigo = useCallback(() => {
    setDadosCliente((d) => {
      const l = d.levantamento;
      // Nada respondido e nunca salvo no modelo novo: volta ao {} de antes.
      if (!temDadosLevantamento(l) && !modeloNovo(levOriginal) && levOriginal.ativo !== false) {
        return { ...d, levantamento: semVersao(levOriginal) };
      }
      return { ...d, levantamento: { ...l, ativo: false } };
    });
  }, [levOriginal]);

  const reset = useCallback(() => {
    setLevOriginal(dadosInicial.levantamento);
    setDadosCliente(dadosInicial);
    setOrdemUsuario(ARRASTAVEIS_DEFAULT_ORDER);
  }, []);

  const salvar: UseKickoff["salvar"] = useCallback(async () => {
    if (!dadosCliente.nome.trim()) {
      setToast({ msg: "Informe o nome do cliente.", tipo: "erro" });
      return null;
    }
    setSalvando(true);
    const payload = {
      cliente_nome: dadosCliente.nome.trim(),
      cliente_cnpj: dadosCliente.cnpj || null,
      regime_fiscal: dadosCliente.regimeFiscal || null,
      modulos: dadosCliente.modulos,
      ordem_blocos: ordemBlocos,
      importa_planilhas: dadosCliente.importaPlanilhas,
      validacoes_separadas: dadosCliente.validacoesSeparadas,
      data_inicio: dadosCliente.dataInicio || null,
      tem_integracoes: dadosCliente.temIntegracoes,
      integracoes: dadosCliente.integracoes || null,
      go_live_pretendido: dadosCliente.goLivePretendido || null,
      participantes_modulos: dadosCliente.participantesModulos || null,
      usuarios_participantes: dadosCliente.usuariosParticipantes,
      cronograma,
      customizacoes: dadosCliente.customizacoes || null,
      ponto_focal: dadosCliente.pontoFocal,
      usuario_multiplicador: dadosCliente.usuarioMultiplicador,
      notas: dadosCliente.notas || null,
      tipos_nota_fiscal: dadosCliente.tiposNotaFiscal,
      emite_sped: dadosCliente.emiteSped,
      numero_usuarios:
        dadosCliente.numeroUsuarios === "" ? null : dadosCliente.numeroUsuarios,
      dores: dadosCliente.dores || null,
      desafios: dadosCliente.desafios || null,
      primeiro_sucesso_cliente: dadosCliente.primeiroSucessoCliente || null,
      resumo_reuniao: dadosCliente.resumoReuniao || null,
      observacao_kickoff: dadosCliente.observacaoKickoff || null,
      tem_sistema_anterior: dadosCliente.temSistemaAnterior,
      sistema_anterior: dadosCliente.temSistemaAnterior
        ? dadosCliente.sistemaAnterior || null
        : null,
      etapas_concluidas: dadosCliente.etapasConcluidas,
      ...(camposCompartilhamentoDisponiveis
        ? {
            etapas_ocultas: dadosCliente.etapasOcultas,
            resumo_cliente: dadosCliente.resumoCliente.trim().slice(0, MAX_RESUMO_CLIENTE),
            mensagem_link: dadosCliente.mensagemLink.trim().slice(0, MAX_MENSAGEM_LINK),
          }
        : {}),
      fase_pipe: dadosCliente.fasePipe || "handoff",
      handoff: dadosCliente.handoff,
      levantamento: dadosCliente.levantamento,
      ...(gravacoesDisponiveis ? { gravacoes: dadosCliente.gravacoes } : {}),
      atualizado_em: new Date().toISOString(),
    };

    try {
      if (dadosCliente.id) {
        const { error } = await supabase
          .from("kickoffs")
          .update(payload)
          .eq("id", dadosCliente.id);
        if (error) throw error;
        setToast({ msg: "Kickoff atualizado.", tipo: "ok" });
        return dadosCliente.id;
      }
      // Evita card duplicado: se já existe cliente com nome equivalente
      // (ex.: criado antes do handoff ou vindo da sincronização com o CRM),
      // atualiza o card existente — preservando crm_deal_id e pasta_drive,
      // que não fazem parte do payload.
      const { data: existentes } = await supabase
        .from("kickoffs")
        .select("id, cliente_nome");
      const alvo = normalizarNome(dadosCliente.nome);
      const existente = (existentes ?? []).find((r) => {
        const n = normalizarNome(r.cliente_nome ?? "");
        return n && alvo && (n.includes(alvo) || alvo.includes(n));
      });
      if (existente) {
        const { error } = await supabase
          .from("kickoffs")
          .update(payload)
          .eq("id", existente.id);
        if (error) throw error;
        setDadosCliente((d) => ({ ...d, id: existente.id }));
        setToast({
          msg: `Cliente "${existente.cliente_nome}" já existia — card atualizado.`,
          tipo: "ok",
        });
        return existente.id as string;
      }
      const { data, error } = await supabase
        .from("kickoffs")
        .insert(payload)
        .select("id")
        .single();
      if (error) throw error;
      setDadosCliente((d) => ({ ...d, id: data.id }));
      setToast({ msg: "Kickoff criado.", tipo: "ok" });
      return data.id as string;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar.";
      setToast({ msg, tipo: "erro" });
      return null;
    } finally {
      setSalvando(false);
    }
  }, [
    dadosCliente,
    ordemBlocos,
    cronograma,
    gravacoesDisponiveis,
    camposCompartilhamentoDisponiveis,
  ]);

  const carregar: UseKickoff["carregar"] = useCallback(async (id) => {
    setCarregando(true);
    try {
      const { data, error } = await supabase
        .from("kickoffs")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      const row = data as KickoffRow;
      const rawHandoff = row.handoff ?? {};
      const handoff: HandoffData = {
        ...handoffInicial,
        ...rawHandoff,
        regimesPorCnpj: Array.isArray(rawHandoff.regimesPorCnpj)
          ? rawHandoff.regimesPorCnpj.map((r) => ({
              cnpj: typeof r?.cnpj === "string" ? r.cnpj : "",
              regime: typeof r?.regime === "string" ? r.regime : "",
            }))
          : [],
        obsFiscal: typeof rawHandoff.obsFiscal === "string" ? rawHandoff.obsFiscal : "",
      };
      let levantamento = normalizarLevantamento(row.levantamento);
      setLevOriginal(levantamento);
        // Tela nova: cliente que ainda está no modelo antigo entra já no modelo
      // com levantamento (conversão só em memória; grava no próximo "Salvar").
      if (forcarModeloNovo && !modeloNovo(levantamento) && levantamento.ativo !== false) {
        levantamento = { ...levantamento, versao: VERSAO_LEVANTAMENTO };
      }
      // No modelo novo, o que já foi respondido no Handoff chega pré-marcado
      // (só preenche pergunta sem resposta; salva junto no próximo "Salvar").
      if (modeloNovo(levantamento)) {
        levantamento = semearDoHandoff(levantamento, handoff);
      }
      setDadosCliente({
        id: row.id,
        nome: row.cliente_nome ?? "",
        cnpj: row.cliente_cnpj ?? "",
        regimeFiscal: row.regime_fiscal ?? "",
        modulos: row.modulos ?? [],
        importaPlanilhas: !!row.importa_planilhas,
        validacoesSeparadas: !!row.validacoes_separadas,
        dataInicio: row.data_inicio ?? "",
        temIntegracoes: !!row.tem_integracoes,
        integracoes: row.integracoes ?? "",
        goLivePretendido: row.go_live_pretendido ?? "",
        participantesModulos: row.participantes_modulos ?? "",
        usuariosParticipantes: (row.usuarios_participantes ?? []).map((u) => ({
          nome: u.nome ?? "",
          cargo: u.cargo ?? "",
          telefone: u.telefone ?? "",
          email: u.email ?? "",
          modulos: u.modulos ?? [],
        })),
        pontoFocal: row.ponto_focal ?? { ...contatoVazio },
        usuarioMultiplicador: row.usuario_multiplicador ?? { ...contatoVazio },
        customizacoes: row.customizacoes ?? "",
        notas: row.notas ?? "",
        tiposNotaFiscal: row.tipos_nota_fiscal ?? [],
        emiteSped: !!row.emite_sped,
        numeroUsuarios: row.numero_usuarios ?? "",
        dores: row.dores ?? "",
        desafios: row.desafios ?? "",
        primeiroSucessoCliente: row.primeiro_sucesso_cliente ?? "",
        resumoReuniao: row.resumo_reuniao ?? "",
        observacaoKickoff: row.observacao_kickoff ?? "",
        temSistemaAnterior: !!row.tem_sistema_anterior,
        sistemaAnterior: row.sistema_anterior ?? "",
        etapasConcluidas: row.etapas_concluidas ?? [],
        etapasOcultas: normalizarIds(row.etapas_ocultas),
        fasePipe: row.fase_pipe ?? "handoff",
        handoff,
        levantamento,
        gravacoes: normalizarGravacoes(row.gravacoes),
        resumoCliente: row.resumo_cliente ?? "",
        mensagemLink: row.mensagem_link ?? "",
      });
      setGravacoesDisponiveis(Object.prototype.hasOwnProperty.call(row, "gravacoes"));
      setCamposCompartilhamentoDisponiveis(
        Object.prototype.hasOwnProperty.call(row, "resumo_cliente") &&
          Object.prototype.hasOwnProperty.call(row, "mensagem_link") &&
          Object.prototype.hasOwnProperty.call(row, "etapas_ocultas"),
      );
      if (row.ordem_blocos && row.ordem_blocos.length) {
        setOrdemUsuario(row.ordem_blocos);
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao carregar.";
      setToast({ msg, tipo: "erro" });
      return false;
    } finally {
      setCarregando(false);
    }
  }, [forcarModeloNovo]);

  const excluir: UseKickoff["excluir"] = useCallback(async (id) => {
    try {
      const { error } = await supabase.from("kickoffs").delete().eq("id", id);
      if (error) throw error;
      setToast({ msg: "Kickoff excluído.", tipo: "ok" });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao excluir.";
      setToast({ msg, tipo: "erro" });
      return false;
    }
  }, []);

  const listar: UseKickoff["listar"] = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("kickoffs")
        .select("*")
        .order("criado_em", { ascending: false });
      if (error) throw error;
      return (data ?? []) as KickoffRow[];
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao listar.";
      setToast({ msg, tipo: "erro" });
      return [];
    }
  }, []);

  const salvarEMarcar: UseKickoff["salvar"] = async () => {
    const id = await salvar();
    if (id) {
      setLevOriginal(dadosCliente.levantamento);
      }
    return id;
  };

  return {
    dadosCliente,
    ordemBlocos,
    blocosOrdenados,
    blocosArrastaveis: visiveis.arrastaveis,
    blocosFixosTopo: visiveis.fixosTopo,
    blocosAntesRodape: visiveis.fixosAntesRodape,
    blocoFixoRodape: visiveis.fixoRodape,
    modeloNovo: modeloNovo(dadosCliente.levantamento),
    podeVoltarModeloAntigo:
      modeloNovo(dadosCliente.levantamento) !== modeloNovo(levOriginal),
    voltarModeloAntigo,
    cronograma,
    totalDias,
    goLive,
    carregando,
    salvando,
    toast,
    setOrdemBlocos: setOrdemUsuario,
    updateCliente,
    updateContato,
    updateHandoff,
    toggleIntegracaoNecessaria,
    toggleModulo,
    toggleTipoNotaFiscal,
    toggleEtapaConcluida,
    toggleEtapaOculta,
    adicionarGravacao,
    removerGravacao,
    gravacoesDisponiveis,
    camposCompartilhamentoDisponiveis,
    responder,
    setDetalheLevantamento,
    alternarItemBloco,
    adicionarTopicoBloco,
    removerTopicoBloco,
    iniciarLevantamento,
    reset,
    salvar: salvarEMarcar,
    carregar,
    excluir,
    listar,
    setToast,
  };
}
