import type { Bloco, EtapaCronograma } from "./blocks";
import { formatarRegimesPorCnpj, type DadosCliente } from "../hooks/useKickoff";
import { slugify, todayISO, todayBR } from "./format";
import { sanitizeTexto } from "./sanitize";
import {
  criarContexto,
  formatarResposta,
  modeloNovo,
  perguntasDaSecao,
  secoesVisiveis,
} from "./levantamento";
import { resultadoLevantamento } from "./resultadoLevantamento";

const MODULOS_LABEL: Record<string, string> = {
  vendas: "Vendas",
  producao: "Produção",
  compras: "Compras",
  financeiro: "Financeiro",
};

function fileBase(nome: string): string {
  const s = slugify(nome || "cliente");
  return `kickoff-${s}-${todayISO()}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(
    h.length === 3
      ? h.split("").map((c) => c + c).join("")
      : h,
    16,
  );
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function sanitizeDados(d: DadosCliente): DadosCliente {
  const c = sanitizeTexto;
  return {
    ...d,
    nome: c(d.nome),
    cnpj: c(d.cnpj),
    regimeFiscal: c(d.regimeFiscal),
    dataInicio: c(d.dataInicio),
    integracoes: c(d.integracoes),
    goLivePretendido: c(d.goLivePretendido),
    participantesModulos: c(d.participantesModulos),
    customizacoes: c(d.customizacoes),
    notas: c(d.notas),
    dores: c(d.dores),
    desafios: c(d.desafios),
    primeiroSucessoCliente: c(d.primeiroSucessoCliente),
    resumoReuniao: c(d.resumoReuniao),
    tiposNotaFiscal: d.tiposNotaFiscal.map(c),
    pontoFocal: {
      nome: c(d.pontoFocal.nome),
      cargo: c(d.pontoFocal.cargo),
      telefone: c(d.pontoFocal.telefone),
      email: c(d.pontoFocal.email),
    },
    usuarioMultiplicador: {
      nome: c(d.usuarioMultiplicador.nome),
      cargo: c(d.usuarioMultiplicador.cargo),
      telefone: c(d.usuarioMultiplicador.telefone),
      email: c(d.usuarioMultiplicador.email),
    },
    usuariosParticipantes: d.usuariosParticipantes.map((u) => ({
      ...u,
      nome: c(u.nome),
      cargo: c(u.cargo),
      telefone: c(u.telefone),
      email: c(u.email),
    })),
    handoff: d.handoff
      ? {
          ...d.handoff,
          regimesPorCnpj: (d.handoff.regimesPorCnpj ?? []).map((r) => ({
            cnpj: c(r.cnpj ?? ""),
            regime: c(r.regime ?? ""),
          })),
          obsFiscal: c(d.handoff.obsFiscal ?? ""),
        }
      : d.handoff,
  };
}

async function toBase64(url: string): Promise<string> {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function exportarPDF(
  dadosBruto: DadosCliente,
  blocos: Bloco[],
  cronograma: EtapaCronograma[],
  totalDias: number,
  goLive: string,
): Promise<void> {
  const dados = sanitizeDados(dadosBruto);
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  const PAGE_W = 210;
  const PAGE_H = 297;
  const MX = 15;
  const TOP = 20;
  const BOTTOM = 282;
  const CW = PAGE_W - MX * 2;

  // Branding: cor primária #3d3a8c [61, 58, 140]
  const PRIMARY: [number, number, number] = [61, 58, 140];
  const TEXT: [number, number, number] = [26, 26, 46];
  const MUTED: [number, number, number] = [110, 107, 158];
  const BORDER: [number, number, number] = [221, 224, 240];
  const BG_ALT: [number, number, number] = [244, 245, 255];

  let y = TOP;
  let page = 1;

  // Load logos in Base64 for PDF rendering
  let verticalLogoB64 = "";
  let horizontalLogoB64 = "";
  try {
    verticalLogoB64 = await toBase64("/logo-vertical.png");
  } catch (e) {
    console.error("Erro ao carregar logo vertical:", e);
  }
  try {
    horizontalLogoB64 = await toBase64("/logo-horizontal.png");
  } catch (e) {
    console.error("Erro ao carregar logo horizontal:", e);
  }

  const addFooter = () => {
    pdf.setFontSize(8);
    pdf.setTextColor(...MUTED);
    pdf.setFont("helvetica", "normal");
    pdf.text(
      `Kickoff ERP Exemplo — ${dados.nome || "Cliente"}`,
      MX,
      PAGE_H - 8,
    );
    pdf.text(
      `${todayBR()}   |   Página ${page}`,
      PAGE_W - MX,
      PAGE_H - 8,
      { align: "right" },
    );
  };

  const drawHeader = () => {
    if (page > 1) {
      if (horizontalLogoB64) {
        // Render horizontal logo in header
        pdf.addImage(horizontalLogoB64, "PNG", MX, 10.2, 28, 3.7);
      } else {
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(...PRIMARY);
        pdf.text("ERP Exemplo", MX, 13);
      }
      
      pdf.setDrawColor(...BORDER);
      pdf.setLineWidth(0.2);
      pdf.line(MX, 18, PAGE_W - MX, 18);
      
      y = 24; // Start content below header
    } else {
      y = TOP;
    }
  };

  const novaPagina = () => {
    addFooter();
    pdf.addPage();
    page++;
    drawHeader();
  };

  const ensure = (h: number) => {
    if (y + h > BOTTOM) novaPagina();
  };

  const tituloSecao = (texto: string) => {
    ensure(14);
    pdf.setFillColor(...PRIMARY);
    pdf.rect(MX, y, CW, 8, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.text(texto, MX + 3, y + 5.3);
    y += 12;
  };

  const linhaChaveValor = (chave: string, valor: string) => {
    const valorWrapped = pdf.splitTextToSize(valor || "—", CW - 55) as string[];
    const altura = Math.max(7, valorWrapped.length * 5 + 2);
    ensure(altura);
    pdf.setDrawColor(...BORDER);
    pdf.setFillColor(...BG_ALT);
    pdf.rect(MX, y, 50, altura, "FD");
    pdf.rect(MX + 50, y, CW - 50, altura, "D");
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...PRIMARY);
    pdf.text(chave, MX + 2, y + 4.8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...TEXT);
    pdf.text(valorWrapped, MX + 52, y + 4.8);
    y += altura;
  };

  const paragrafo = (texto: string) => {
    if (!texto || !texto.trim()) return;
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...TEXT);
    const linhas = pdf.splitTextToSize(texto.trim(), CW) as string[];
    for (const linha of linhas) {
      ensure(5);
      pdf.text(linha, MX, y);
      y += 5;
    }
    y += 2;
  };

  // ============ PÁGINA 1 — CAPA ============
  pdf.setFillColor(...PRIMARY);
  pdf.rect(0, 0, PAGE_W, PAGE_H, "F");

  // Center vertical logo in the cover
  if (verticalLogoB64) {
    pdf.addImage(verticalLogoB64, "PNG", PAGE_W / 2 - 28, 63.5, 56, 17.1);
  } else {
    // Fallback if logo loading fails
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(PAGE_W / 2 - 15, 50, 30, 30, 4, 4, "F");
    pdf.setTextColor(...PRIMARY);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(38);
    pdf.text("S", PAGE_W / 2, 72, { align: "center" });
  }

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(28);
  pdf.setFont("helvetica", "bold");
  pdf.text("Kickoff de Onboarding", PAGE_W / 2, 130, { align: "center" });

  pdf.setFontSize(20);
  pdf.setFont("helvetica", "normal");
  pdf.text(dados.nome || "Cliente", PAGE_W / 2, 145, { align: "center" });

  pdf.setFontSize(11);
  pdf.setTextColor(221, 224, 240);
  pdf.text(
    `Gerado em ${todayBR()}`,
    PAGE_W / 2,
    160,
    { align: "center" },
  );

  pdf.setFontSize(14);
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.text("ERP Exemplo", PAGE_W / 2, 250, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(221, 224, 240);
  pdf.text(
    "Equipe de Onboarding",
    PAGE_W / 2,
    257,
    { align: "center" },
  );

  novaPagina();

  // ============ PÁGINA 2 — DADOS DO CLIENTE ============
  tituloSecao("Dados do cliente");

  const modulosLabel = dados.modulos.length
    ? dados.modulos
        .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
        .join(", ")
    : "—";
  const tiposNF = dados.tiposNotaFiscal.length
    ? dados.tiposNotaFiscal.join(", ")
    : "—";
  const numUsuarios =
    dados.numeroUsuarios === "" ? "—" : String(dados.numeroUsuarios);

  linhaChaveValor("Cliente", dados.nome || "—");
  linhaChaveValor("CNPJ", dados.cnpj || "—");
  linhaChaveValor(
    "Regime fiscal",
    formatarRegimesPorCnpj(
      dados.handoff?.regimesPorCnpj,
      dados.regimeFiscal,
      "; ",
    ) || "—",
  );
  linhaChaveValor("Tipos de NF", tiposNF);
  linhaChaveValor("Emite SPED", dados.emiteSped ? "Sim" : "Não");
  linhaChaveValor("Nº de usuários", numUsuarios);
  linhaChaveValor("Módulos contratados", modulosLabel);
  linhaChaveValor(
    "Importa planilhas",
    dados.importaPlanilhas
      ? "Sim — Implementação leva 40 dias"
      : "Não — Implementação leva 20 dias",
  );
  linhaChaveValor("Início do onboarding", dados.dataInicio || "—");
  linhaChaveValor(
    "Integrações",
    dados.temIntegracoes ? dados.integracoes || "Sim" : "Não",
  );
  linhaChaveValor(
    "Pretensão de troca (Go Live)",
    dados.goLivePretendido || "—",
  );
  linhaChaveValor("Go Live estimado", goLive);
  linhaChaveValor("Duração total", `${totalDias} dias`);

  y += 4;
  tituloSecao("Equipe e responsáveis");

  const pf = dados.pontoFocal;
  const um = dados.usuarioMultiplicador;

  pdf.setFontSize(10);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(...PRIMARY);
  ensure(6);
  pdf.text("Ponto Focal", MX, y);
  y += 5;
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(...TEXT);
  linhaChaveValor("Nome", pf.nome || "—");
  linhaChaveValor("Cargo", pf.cargo || "—");
  linhaChaveValor("Telefone", pf.telefone || "—");
  linhaChaveValor("E-mail", pf.email || "—");

  y += 3;
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(...PRIMARY);
  ensure(6);
  pdf.text("Usuário Multiplicador", MX, y);
  y += 5;
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(...TEXT);
  linhaChaveValor("Nome", um.nome || "—");
  linhaChaveValor("Cargo", um.cargo || "—");
  linhaChaveValor("Telefone", um.telefone || "—");
  linhaChaveValor("E-mail", um.email || "—");

  // ============ USUÁRIOS PARTICIPANTES DOS MÓDULOS ============
  if (dados.usuariosParticipantes.length > 0) {
    y += 4;
    tituloSecao("Usuários participantes por módulo");

    const colX = [0, 38, 71, 99, 132];
    const colW = [36, 31, 26, 31, 46];
    const headersPart = ["Nome", "Cargo", "Telefone", "E-mail", "Módulos"];

    ensure(7);
    pdf.setFillColor(...PRIMARY);
    pdf.rect(MX, y, CW, 7, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    headersPart.forEach((h, i) => pdf.text(h, MX + colX[i] + 2, y + 4.8));
    y += 7;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(...TEXT);
    dados.usuariosParticipantes.forEach((u, idx) => {
      const modulosTxt = u.modulos.length
        ? u.modulos.map((m) => MODULOS_LABEL[m] ?? m).join(", ")
        : "—";
      const lNome = pdf.splitTextToSize(u.nome || "—", colW[0] - 3) as string[];
      const lCargo = pdf.splitTextToSize(u.cargo || "—", colW[1] - 3) as string[];
      const lTel = pdf.splitTextToSize(u.telefone || "—", colW[2] - 3) as string[];
      const lEmail = pdf.splitTextToSize(u.email || "—", colW[3] - 3) as string[];
      const lMod = pdf.splitTextToSize(modulosTxt, colW[4] - 3) as string[];
      const maxLinhas = Math.max(
        lNome.length,
        lCargo.length,
        lTel.length,
        lEmail.length,
        lMod.length,
        1,
      );
      const altura = maxLinhas * 4 + 2;
      ensure(altura);
      if (idx % 2 === 0) {
        pdf.setFillColor(...BG_ALT);
        pdf.rect(MX, y, CW, altura, "F");
      }
      pdf.setDrawColor(...BORDER);
      pdf.rect(MX, y, CW, altura, "D");
      pdf.text(lNome, MX + colX[0] + 2, y + 4);
      pdf.text(lCargo, MX + colX[1] + 2, y + 4);
      pdf.text(lTel, MX + colX[2] + 2, y + 4);
      pdf.text(lEmail, MX + colX[3] + 2, y + 4);
      pdf.text(lMod, MX + colX[4] + 2, y + 4);
      y += altura;
    });
    y += 3;
  }

  // ============ CRONOGRAMA RESUMIDO ============
  novaPagina();
  tituloSecao("Cronograma do projeto");

  pdf.setFontSize(9);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(255, 255, 255);
  pdf.setFillColor(...PRIMARY);
  pdf.rect(MX, y, CW, 7, "F");
  pdf.text("Etapa", MX + 2, y + 4.8);
  pdf.text("Dias", MX + 110, y + 4.8);
  pdf.text("Início", MX + 130, y + 4.8);
  pdf.text("Fim", MX + 160, y + 4.8);
  y += 7;

  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(...TEXT);
  for (let i = 0; i < cronograma.length; i++) {
    const c = cronograma[i];
    const nomeLinhas = pdf.splitTextToSize(c.nome, 105) as string[];
    const altura = Math.max(6, nomeLinhas.length * 4.5 + 2);
    ensure(altura);
    if (i % 2 === 0) {
      pdf.setFillColor(...BG_ALT);
      pdf.rect(MX, y, CW, altura, "F");
    }
    pdf.setDrawColor(...BORDER);
    pdf.rect(MX, y, CW, altura, "D");
    pdf.text(nomeLinhas, MX + 2, y + 4);
    pdf.text(`${c.dias}`, MX + 110, y + 4);
    pdf.text(c.inicio, MX + 130, y + 4);
    pdf.text(c.fim, MX + 160, y + 4);
    y += altura;
  }

  y += 3;
  ensure(10);
  pdf.setFillColor(...PRIMARY);
  pdf.rect(MX, y, CW, 10, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.text(
    `Go Live estimado: ${goLive}   |   Total: ${totalDias} dias`,
    MX + 3,
    y + 6.5,
  );
  y += 14;

  // ============ INFORMAÇÕES ADICIONAIS (contexto do cliente) ============
  const temAdicional =
    !!dados.dores?.trim() ||
    !!dados.desafios?.trim() ||
    !!dados.primeiroSucessoCliente?.trim() ||
    !!dados.participantesModulos?.trim() ||
    !!dados.customizacoes?.trim() ||
    !!dados.resumoReuniao?.trim();

  if (temAdicional) {
    novaPagina();

    const secaoTexto = (titulo: string, texto: string) => {
      if (!texto || !texto.trim()) return;
      tituloSecao(titulo);
      paragrafo(texto);
      y += 3;
    };

    secaoTexto("Dores do cliente", dados.dores);
    secaoTexto("Desafios da empresa", dados.desafios);
    secaoTexto(
      "Primeiro sucesso para o cliente",
      dados.primeiroSucessoCliente,
    );
    secaoTexto(
      "Participantes dos módulos / treinamentos",
      dados.participantesModulos,
    );
    secaoTexto("Customizações previstas", dados.customizacoes);
    secaoTexto("Resumo da reunião", dados.resumoReuniao);
  }

  // ============ LEVANTAMENTO POR PERGUNTAS-CHAVE (só no modelo novo) ============
  if (modeloNovo(dados.levantamento)) {
    const c = criarContexto(dados);

    // Pergunta à esquerda, resposta à direita ("a confirmar" quando não respondida).
    const linhaPergunta = (pergunta: string, resposta: string | null, idx: number) => {
      const W1 = 118;
      const W2 = CW - W1;
      // A quebra de linha depende da fonte ativa: medir cada coluna com a fonte dela.
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      const lP = pdf.splitTextToSize(sanitizeTexto(pergunta), W1 - 4) as string[];
      pdf.setFont("helvetica", resposta ? "bold" : "italic");
      const lR = pdf.splitTextToSize(
        resposta ? sanitizeTexto(resposta) : "a confirmar",
        W2 - 4,
      ) as string[];
      const altura = Math.max(lP.length, lR.length) * 4.2 + 3;
      ensure(altura);
      // A página nova (cabeçalho) muda a fonte: reaplicar antes de escrever.
      pdf.setFontSize(9);
      if (idx % 2 === 0) {
        pdf.setFillColor(...BG_ALT);
        pdf.rect(MX, y, CW, altura, "F");
      }
      pdf.setDrawColor(...BORDER);
      pdf.rect(MX, y, CW, altura, "D");
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(...TEXT);
      pdf.text(lP, MX + 2, y + 4.2);
      if (resposta) {
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(...PRIMARY);
      } else {
        pdf.setFont("helvetica", "italic");
        pdf.setTextColor(...MUTED);
      }
      pdf.text(lR, MX + W1 + 2, y + 4.2);
      y += altura;
    };

    const subtitulo = (texto: string) => {
      ensure(12);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10.5);
      pdf.setTextColor(...PRIMARY);
      pdf.text(texto, MX, y + 4);
      y += 7;
    };

    const listaSimples = (itens: string[]) => {
      const fonte = () => {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9.5);
        pdf.setTextColor(...TEXT);
      };
      fonte();
      for (const it of itens) {
        const linhas = pdf.splitTextToSize(`•  ${sanitizeTexto(it)}`, CW - 4) as string[];
        for (const l of linhas) {
          ensure(5);
          fonte();
          pdf.text(l, MX + 2, y + 3.5);
          y += 4.6;
        }
      }
      y += 2;
    };

    novaPagina();
    tituloSecao("Levantamento do kickoff");
    paragrafo(
      'Respostas às perguntas-chave de cada módulo. O que ainda não foi respondido aparece como "a confirmar".',
    );
    for (const secao of secoesVisiveis(c)) {
      const perguntas = perguntasDaSecao(secao.id, c);
      if (!perguntas.length) continue;
      subtitulo(secao.titulo);
      perguntas.forEach((p, idx) =>
        linhaPergunta(`${p.id}   ${p.texto}`, formatarResposta(p, c), idx),
      );
      y += 3;
    }

    const r = resultadoLevantamento(blocos);
    y += 2;
    ensure(30);
    tituloSecao("Resultado do levantamento");
    const colE = [0, 110, 135, 158];
    pdf.setFillColor(...PRIMARY);
    pdf.rect(MX, y, CW, 7, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    ["Etapa", "Entram", "Riscados", "A confirmar"].forEach((h, i) =>
      pdf.text(h, MX + colE[i] + 2, y + 4.8),
    );
    y += 7;
    r.etapas.forEach((e, i) => {
      ensure(6);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(...TEXT);
      if (i % 2 === 0) {
        pdf.setFillColor(...BG_ALT);
        pdf.rect(MX, y, CW, 6, "F");
      }
      pdf.setDrawColor(...BORDER);
      pdf.rect(MX, y, CW, 6, "D");
      pdf.text(e.selo ? `${e.nome} (${e.selo})` : e.nome, MX + 2, y + 4.2);
      pdf.text(String(e.entram), MX + colE[1] + 2, y + 4.2);
      pdf.text(String(e.riscados), MX + colE[2] + 2, y + 4.2);
      pdf.text(String(e.pendentes), MX + colE[3] + 2, y + 4.2);
      y += 6;
    });
    y += 4;
    if (r.fora.length) {
      subtitulo('Não entra no treinamento (resposta "não")');
      listaSimples(r.fora.map((f) => `${f.etapa}: ${f.texto}`));
    }
    if (r.acoes.length) {
      subtitulo("Configurações previstas no sistema");
      listaSimples(r.acoes);
    }
    if (r.pendentes) {
      paragrafo(
        `Ainda a confirmar: ${r.pendentes} ${r.pendentes === 1 ? "item" : "itens"}, respondidos ao longo das próximas reuniões.`,
      );
    }
  }

  // ============ DETALHES POR BLOCO ============
  novaPagina();
  tituloSecao("Detalhamento das etapas");

  for (const b of blocos) {
    const corBloco = hexToRgb(b.cor);
    const corTextoBloco = hexToRgb(b.corTexto);

    // No modelo com levantamento, os tópicos saem dos itens que entram, com o nome
    // da parte (Vendas: colocar pedido x faturar e emitir) quando houver.
    const topicosLinhas: { texto: string; grupo: boolean }[] = [];
    if (b.itens) {
      let grupoAtual: string | undefined;
      for (const it of b.itens.filter((i) => i.estado === "entra")) {
        if (it.grupo && it.grupo !== grupoAtual) {
          grupoAtual = it.grupo;
          topicosLinhas.push({ texto: it.grupo, grupo: true });
        }
        for (const l of pdf.splitTextToSize(`•  ${sanitizeTexto(it.texto)}`, CW - 6) as string[]) {
          topicosLinhas.push({ texto: l, grupo: false });
        }
      }
    } else {
      for (const t of b.topicos) {
        for (const l of pdf.splitTextToSize(`•  ${t}`, CW - 6) as string[]) {
          topicosLinhas.push({ texto: l, grupo: false });
        }
      }
    }
    const blocoH =
      9 + // header
      4 + // desc spacing
      (b.descricao ? 5 : 0) +
      topicosLinhas.length * 5 +
      8; // tarefa-chave
    ensure(blocoH + 3);

    // Header
    pdf.setFillColor(...corBloco);
    pdf.rect(MX, y, CW, 9, "F");
    pdf.setTextColor(...corTextoBloco);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(b.nome, MX + 3, y + 6.2);
    const diasTxt = b.semData
      ? b.selo ?? "sem data"
      : `${b.dias} dia${b.dias === 1 ? "" : "s"}`;
    pdf.setFontSize(9);
    pdf.text(diasTxt, MX + CW - 3, y + 6.2, { align: "right" });
    y += 13;

    // Descrição
    if (b.descricao) {
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(9);
      pdf.setTextColor(...MUTED);
      pdf.text(b.descricao, MX + 3, y);
      y += 6;
    }

    // Tópicos
    for (const linha of topicosLinhas) {
      ensure(5);
      if (linha.grupo) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(...PRIMARY);
        pdf.text(linha.texto.toUpperCase(), MX + 3, y);
      } else {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(...TEXT);
        pdf.text(linha.texto, MX + 3, y);
      }
      y += 5;
    }

    // Tarefa-chave
    y += 1;
    ensure(7);
    pdf.setDrawColor(...corBloco);
    pdf.setLineWidth(0.6);
    pdf.line(MX, y, MX + CW, y);
    pdf.setLineWidth(0.2);
    pdf.setFont("helvetica", "italic");
    pdf.setFontSize(9);
    pdf.setTextColor(...PRIMARY);
    const tk = pdf.splitTextToSize(
      `Tarefa-chave: ${b.tarefaChave}`,
      CW - 6,
    ) as string[];
    pdf.text(tk, MX + 3, y + 4);
    y += tk.length * 4.5 + 4;
  }

  addFooter();
  pdf.save(`${fileBase(dados.nome)}.pdf`);
}

export async function exportarPPTX(
  dadosBruto: DadosCliente,
  blocos: Bloco[],
  cronograma: EtapaCronograma[],
): Promise<void> {
  const dados = sanitizeDados(dadosBruto);
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";

  // Preload logos as base64 for PPTX (browser can't resolve relative paths)
  let vertLogoB64 = "";
  let horzLogoB64 = "";
  try {
    vertLogoB64 = await toBase64("/logo-vertical.png");
  } catch (e) {
    console.error("Erro ao carregar logo vertical para PPTX:", e);
  }
  try {
    horzLogoB64 = await toBase64("/logo-horizontal.png");
  } catch (e) {
    console.error("Erro ao carregar logo horizontal para PPTX:", e);
  }

  const modulosLabel = dados.modulos.length
    ? dados.modulos.map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join(", ")
    : "Nenhum módulo selecionado";

  // Shared internal header layout
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const applyInternalSlideLayout = (slide: any, title: string) => {
    // Header banner in brand primary #3d3a8c
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 1.2,
      fill: { color: "3D3A8C" }
    });
    
    // Horizontal brand logo in header
    if (horzLogoB64) {
      slide.addImage({
        data: horzLogoB64,
        x: 10.5,
        y: 0.45,
        w: 2.3,
        h: 0.3
      });
    }
    
    // Page Title
    slide.addText(title, {
      x: 0.6,
      y: 0.25,
      w: 9.5,
      h: 0.7,
      fontSize: 24,
      bold: true,
      color: "FFFFFF",
      valign: "middle"
    });
    
    // Footer line and page text
    slide.addText("ERP Exemplo — Onboarding", {
      x: 0.6,
      y: 7.1,
      w: 6.0,
      h: 0.3,
      fontSize: 10,
      color: "888888"
    });
    
    slide.addText(`Gerado em ${todayBR()}`, {
      x: 9.73,
      y: 7.1,
      w: 3.0,
      h: 0.3,
      fontSize: 10,
      color: "888888",
      align: "right"
    });
  };

  // 1) Capa
  const capa = pptx.addSlide();
  capa.background = { color: "3D3A8C" };
  
  // Vertical real brand logo on cover
  if (vertLogoB64) {
    capa.addImage({
      data: vertLogoB64,
      x: 5.51,
      y: 1.8,
      w: 2.3,
      h: 0.7
    });
  }

  capa.addText("Kickoff de Onboarding", {
    x: 0.5,
    y: 3.6,
    w: 12.33,
    h: 0.8,
    fontSize: 40,
    bold: true,
    color: "FFFFFF",
    align: "center",
  });
  capa.addText(dados.nome || "Cliente", {
    x: 0.5,
    y: 4.4,
    w: 12.33,
    h: 0.6,
    fontSize: 24,
    color: "FFFFFF",
    align: "center",
  });
  capa.addText(todayBR(), {
    x: 0.5,
    y: 5.0,
    w: 12.33,
    h: 0.4,
    fontSize: 14,
    color: "DDE0F0",
    align: "center",
  });
  capa.addText("ERP Exemplo", {
    x: 0.5,
    y: 6.4,
    w: 12.33,
    h: 0.4,
    fontSize: 16,
    bold: true,
    color: "FFFFFF",
    align: "center",
  });

  // 2) Dados do cliente
  const sDados = pptx.addSlide();
  sDados.background = { color: "F4F5FF" };
  applyInternalSlideLayout(sDados, "Dados do Cliente");

  const linhas = [
    ["Cliente", dados.nome || "—"],
    ["CNPJ", dados.cnpj || "—"],
    [
      "Regime fiscal",
      formatarRegimesPorCnpj(
        dados.handoff?.regimesPorCnpj,
        dados.regimeFiscal,
        "; ",
      ) || "—",
    ],
    ["Tipos de NF", dados.tiposNotaFiscal.length ? dados.tiposNotaFiscal.join(", ") : "—"],
    ["Emite SPED", dados.emiteSped ? "Sim" : "Não"],
    ["Nº de usuários", dados.numeroUsuarios === "" ? "—" : String(dados.numeroUsuarios)],
    ["Módulos contratados", modulosLabel],
    ["Importa planilhas", dados.importaPlanilhas ? "Sim — Implementação leva 40 dias" : "Não — Implementação leva 20 dias"],
    ["Integrações", dados.temIntegracoes ? dados.integracoes || "Sim" : "Não"],
    ["Pretensão de troca (Go Live)", dados.goLivePretendido || "—"],
    ["Início do onboarding", dados.dataInicio || "—"],
  ];
  sDados.addTable(
    linhas.map(([k, v]) => [
      {
        text: k,
        options: { bold: true, color: "FFFFFF", fill: { color: "3D3A8C" } },
      },
      { text: v, options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
    ]),
    {
      x: 0.6,
      y: 1.5,
      w: 12.13,
      colW: [3.5, 8.63],
      fontSize: 13,
      border: { type: "solid", color: "DDE0F0", pt: 1 },
    },
  );

  // Slides 3-5: contexto do cliente (dores, desafios, primeiro sucesso)
  const addTextoSlide = (titulo: string, texto: string) => {
    if (!texto || !texto.trim()) return;
    const s = pptx.addSlide();
    s.background = { color: "F4F5FF" };
    applyInternalSlideLayout(s, titulo);

    // Large white text card
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.5,
      w: 12.13,
      h: 5.3,
      fill: { color: "FFFFFF" },
      line: { color: "DDE0F0", width: 1 }
    });

    const itens = texto
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    s.addText(
      itens.length > 1
        ? itens.map((t) => ({ text: t, options: { bullet: true } }))
        : [{ text: texto, options: {} }],
      {
        x: 0.9,
        y: 1.8,
        w: 11.53,
        h: 4.7,
        fontSize: 16,
        color: "1A1A2E",
        lineSpacing: 24
      },
    );
  };

  addTextoSlide(
    "Participantes dos módulos / treinamentos",
    dados.participantesModulos,
  );
  addTextoSlide("Dores do cliente", dados.dores);
  addTextoSlide("Desafios da empresa", dados.desafios);
  addTextoSlide("Primeiro sucesso para o cliente", dados.primeiroSucessoCliente);

  // 3) Cronograma
  const sCrono = pptx.addSlide();
  sCrono.background = { color: "F4F5FF" };
  applyInternalSlideLayout(sCrono, "Cronograma do Projeto");

  const head = [
    { text: "Etapa", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
    { text: "Dias", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF", align: "center" as const } },
    { text: "Início", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
    { text: "Fim", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
  ];
  const rows = cronograma.map((c) => [
    { text: c.nome, options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
    { text: String(c.dias), options: { color: "1A1A2E", align: "center" as const, fill: { color: "FFFFFF" } } },
    { text: c.inicio, options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
    { text: c.fim, options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
  ]);
  
  sCrono.addTable([head, ...rows], {
    x: 0.6,
    y: 1.5,
    w: 12.13,
    colW: [6.13, 1.5, 2.25, 2.25],
    fontSize: 13,
    border: { type: "solid", color: "DDE0F0", pt: 1 },
  });

  // 4) Um slide por bloco arrastável visível (layout em colunas)
  const arrastaveis = blocos.filter((b) => b.tipo === "arrastavel");
  for (const b of arrastaveis) {
    const s = pptx.addSlide();
    s.background = { color: "F4F5FF" };
    applyInternalSlideLayout(s, b.nome);

    // Left card: Tópicos de Treinamento
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.5,
      w: 5.8,
      h: 5.3,
      fill: { color: "FFFFFF" },
      line: { color: "3D3A8C", width: 2 }
    });
    
    s.addText("Tópicos abordados:", {
      x: 0.9,
      y: 1.7,
      w: 5.2,
      h: 0.4,
      fontSize: 18,
      bold: true,
      color: "3D3A8C"
    });
    
    s.addText(
      b.topicos.map((t) => ({ text: t, options: { bullet: true } })),
      {
        x: 0.9,
        y: 2.2,
        w: 5.2,
        h: 4.2,
        fontSize: 14,
        color: "1A1A2E",
        lineSpacing: 22
      }
    );

    // Right card: Atividade e Critério de Sucesso
    s.addShape(pptx.ShapeType.roundRect, {
      x: 6.9,
      y: 1.5,
      w: 5.8,
      h: 5.3,
      fill: { color: "FFFFFF" },
      line: { color: b.cor.replace("#", "") || "3D3A8C", width: 2 }
    });
    
    s.addText("Atividade Prática:", {
      x: 7.2,
      y: 1.7,
      w: 5.2,
      h: 0.4,
      fontSize: 18,
      bold: true,
      color: b.cor.replace("#", "") || "3D3A8C"
    });
    
    s.addText(b.descricao || "Esta etapa visa capacitar a equipe no uso do sistema nos processos operacionais da empresa.", {
      x: 7.2,
      y: 2.2,
      w: 5.2,
      h: 1.1,
      fontSize: 14,
      color: "555577"
    });
    
    // Highlight inner card for success criteria
    s.addShape(pptx.ShapeType.rect, {
      x: 7.2,
      y: 3.5,
      w: 5.2,
      h: 3.0,
      fill: { color: "F4F5FF" },
      line: { color: "DDE0F0", width: 1 }
    });
    
    s.addText("Meta / Critério de Sucesso:", {
      x: 7.4,
      y: 3.7,
      w: 4.8,
      h: 0.35,
      fontSize: 14,
      bold: true,
      color: "3D3A8C"
    });
    
    s.addText(b.tarefaChave, {
      x: 7.4,
      y: 4.1,
      w: 4.8,
      h: 2.2,
      fontSize: 15,
      bold: true,
      italic: true,
      color: "1A1A2E"
    });
  }

  // 5) Equipe
  const sEq = pptx.addSlide();
  sEq.background = { color: "F4F5FF" };
  applyInternalSlideLayout(sEq, "Equipe e Responsáveis");
  
  const pf = dados.pontoFocal;
  const um = dados.usuarioMultiplicador;

  // Left card for Ponto Focal
  sEq.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 1.5,
    w: 5.8,
    h: 5.3,
    fill: { color: "FFFFFF" },
    line: { color: "3D3A8C", width: 1.5 }
  });
  sEq.addText(
    [
      { text: "Ponto Focal (Cliente)\n\n", options: { bold: true, fontSize: 20, color: "3D3A8C" } },
      { text: `Nome: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${pf.nome || "—"}\n\n`, options: { fontSize: 15 } },
      { text: `Cargo: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${pf.cargo || "—"}\n\n`, options: { fontSize: 15 } },
      { text: `Telefone: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${pf.telefone || "—"}\n\n`, options: { fontSize: 15 } },
      { text: `E-mail: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${pf.email || "—"}`, options: { fontSize: 15 } },
    ],
    { x: 0.9, y: 1.8, w: 5.2, h: 4.7 },
  );
  
  // Right card for Usuário Multiplicador
  sEq.addShape(pptx.ShapeType.roundRect, {
    x: 6.9,
    y: 1.5,
    w: 5.8,
    h: 5.3,
    fill: { color: "FFFFFF" },
    line: { color: "5B5BD6", width: 1.5 }
  });
  sEq.addText(
    [
      { text: "Multiplicador / Operacional\n\n", options: { bold: true, fontSize: 20, color: "5B5BD6" } },
      { text: `Nome: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${um.nome || "—"}\n\n`, options: { fontSize: 15 } },
      { text: `Cargo: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${um.cargo || "—"}\n\n`, options: { fontSize: 15 } },
      { text: `Telefone: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${um.telefone || "—"}\n\n`, options: { fontSize: 15 } },
      { text: `E-mail: `, options: { bold: true, fontSize: 15, color: "555555" } },
      { text: `${um.email || "—"}`, options: { fontSize: 15 } },
    ],
    { x: 7.2, y: 1.8, w: 5.2, h: 4.7 },
  );

  // 5b) Usuários participantes por módulo
  if (dados.usuariosParticipantes.length > 0) {
    const sPart = pptx.addSlide();
    sPart.background = { color: "F4F5FF" };
    applyInternalSlideLayout(sPart, "Usuários Participantes");

    const headPart = [
      { text: "Nome", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
      { text: "Cargo", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
      { text: "Telefone", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
      { text: "E-mail", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
      { text: "Módulos", options: { bold: true, fill: { color: "3D3A8C" }, color: "FFFFFF" } },
    ];
    const rowsPart = dados.usuariosParticipantes.map((u) => [
      { text: u.nome || "—", options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
      { text: u.cargo || "—", options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
      { text: u.telefone || "—", options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
      { text: u.email || "—", options: { color: "1A1A2E", fill: { color: "FFFFFF" } } },
      {
        text: u.modulos.length
          ? u.modulos.map((m) => MODULOS_LABEL[m] ?? m).join(", ")
          : "—",
        options: { color: "1A1A2E", fill: { color: "FFFFFF" } },
      },
    ]);

    sPart.addTable([headPart, ...rowsPart], {
      x: 0.6,
      y: 1.5,
      w: 12.13,
      colW: [2.8, 2.3, 2.1, 2.93, 2],
      fontSize: 11,
      border: { type: "solid", color: "DDE0F0", pt: 1 },
    });
  }

  // 6) Customizações
  if (dados.customizacoes && dados.customizacoes.trim().length > 0) {
    const sCust = pptx.addSlide();
    sCust.background = { color: "F4F5FF" };
    applyInternalSlideLayout(sCust, "Customizações previstas");
    
    sCust.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.5,
      w: 12.13,
      h: 5.3,
      fill: { color: "FFFFFF" },
      line: { color: "DDE0F0", width: 1 }
    });
    
    const itens = dados.customizacoes
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
      
    sCust.addText(
      itens.length
        ? itens.map((t) => ({ text: t, options: { bullet: true } }))
        : [{ text: dados.customizacoes, options: {} }],
      { 
        x: 0.9, 
        y: 1.8, 
        w: 11.53, 
        h: 4.7, 
        fontSize: 16, 
        color: "1A1A2E",
        lineSpacing: 24 
      },
    );
  }

  addTextoSlide("Resumo da reunião", dados.resumoReuniao);

  // 7) Encerramento
  const sFim = pptx.addSlide();
  sFim.background = { color: "3D3A8C" };
  
  // Real vertical brand logo on ending slide
  if (vertLogoB64) {
    sFim.addImage({
      data: vertLogoB64,
      x: 5.51,
      y: 1.8,
      w: 2.3,
      h: 0.7
    });
  }

  sFim.addText("Obrigado!", {
    x: 0.5,
    y: 3.6,
    w: 12.33,
    h: 0.8,
    fontSize: 48,
    bold: true,
    color: "FFFFFF",
    align: "center",
  });
  sFim.addText(
    "O treinamento ficará gravado e será enviado para o ponto focal.",
    {
      x: 0.5,
      y: 4.4,
      w: 12.33,
      h: 0.6,
      fontSize: 18,
      color: "FFFFFF",
      align: "center",
    },
  );
  sFim.addText("ERP Exemplo", {
    x: 0.5,
    y: 5.2,
    w: 12.33,
    h: 0.4,
    fontSize: 18,
    bold: true,
    color: "FFFFFF",
    align: "center",
  });
  sFim.addText("Equipe de Onboarding", {
    x: 0.5,
    y: 5.7,
    w: 12.33,
    h: 0.4,
    fontSize: 14,
    color: "B0BEC5",
    align: "center",
  });

  await pptx.writeFile({ fileName: `${fileBase(dados.nome)}.pptx` });
}

export function gerarResumoWhatsApp(
  dadosBruto: DadosCliente,
  cronograma: EtapaCronograma[],
  totalDias: number,
): string {
  const dados = sanitizeDados(dadosBruto);
  const modulos = dados.modulos.length
    ? dados.modulos
        .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
        .join(", ")
    : "—";
  const linhasCron = cronograma
    .map((c, i) => `${i + 1}. ${c.nome} — ${c.inicio} até ${c.fim}`)
    .join("\n");
  const goLive = cronograma.length ? cronograma[cronograma.length - 1].fim : "—";

  const tiposNF = dados.tiposNotaFiscal.length
    ? dados.tiposNotaFiscal.join(", ")
    : "—";
  const numUsuarios =
    dados.numeroUsuarios === "" ? "—" : String(dados.numeroUsuarios);
  const linhas: string[] = [
    `*Kickoff ERP Exemplo — ${dados.nome || "Cliente"}*`,
    "---",
    `*Regime:* ${formatarRegimesPorCnpj(dados.handoff?.regimesPorCnpj, dados.regimeFiscal, "; ") || "—"}`,
    `*Tipos de NF:* ${tiposNF}`,
    `*SPED:* ${dados.emiteSped ? "Sim" : "Não"}`,
    `*Usuários:* ${numUsuarios}`,
    `*Módulos:* ${modulos}`,
    `*Início:* ${dados.dataInicio || "—"}`,
    `*Importação de planilhas:* ${dados.importaPlanilhas ? "Sim" : "Não"}`,
    `*Integrações:* ${dados.temIntegracoes ? dados.integracoes || "Sim" : "Não"}`,
    `*Pretensão de troca (Go Live):* ${dados.goLivePretendido || "—"}`,
    "---",
    `*Cronograma personalizado:*`,
    linhasCron || "—",
    "---",
    `*Go Live estimado:* ${goLive}`,
    `*Total:* ${totalDias} dias`,
  ];
  if (dados.dores.trim()) linhas.push("---", `*Dores:* ${dados.dores}`);
  if (dados.desafios.trim()) linhas.push(`*Desafios:* ${dados.desafios}`);
  if (dados.primeiroSucessoCliente.trim())
    linhas.push(`*Primeiro sucesso:* ${dados.primeiroSucessoCliente}`);
  if (dados.participantesModulos.trim())
    linhas.push("---", `*Participantes dos módulos:*`, dados.participantesModulos);
  if (dados.resumoReuniao.trim())
    linhas.push("---", `*Resumo da reunião:*`, dados.resumoReuniao);
  linhas.push("---", `_Equipe de Onboarding — ERP Exemplo_`);
  return linhas.join("\n");
}
