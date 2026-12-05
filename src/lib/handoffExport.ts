import type { DadosCliente } from "../hooks/useKickoff";
import { slugify, todayISO, todayBR } from "./format";

function fileBase(nome: string): string {
  return `handoff-${slugify(nome || "cliente")}-${todayISO()}`;
}

function simNao(v: boolean): string {
  return v ? "Sim" : "Não";
}

interface Secao {
  titulo: string;
  linhas: [string, string][];
  // Campos longos renderizados como parágrafo em vez de linha chave/valor.
  paragrafos?: { titulo: string; texto: string }[];
}

const MODULO_LABEL: Record<string, string> = {
  vendas: "Vendas",
  producao: "Produção",
  compras: "Compras",
  financeiro: "Financeiro",
};

function buildSecoes(d: DadosCliente): Secao[] {
  const h = d.handoff;
  const modulos = d.modulos.length
    ? d.modulos.map((m) => MODULO_LABEL[m] ?? m).join(", ")
    : "—";
  const tiposNF = d.tiposNotaFiscal.length ? d.tiposNotaFiscal.join(", ") : "—";
  const integracoesNec = h.integracoesNecessarias.length
    ? h.integracoesNecessarias.join(", ")
    : "—";
  const numUsuarios = d.numeroUsuarios === "" ? "—" : String(d.numeroUsuarios);
  const regimesValidos = (h.regimesPorCnpj ?? []).filter(
    (r) => (r?.cnpj ?? "").trim() !== "" || (r?.regime ?? "").trim() !== "",
  );
  const linhasRegime: [string, string][] = regimesValidos.length
    ? regimesValidos.map((r, i) => [
        r.cnpj.trim()
          ? `Regime tributário, CNPJ ${r.cnpj.trim()}`
          : `Regime tributário, CNPJ ${i + 1}`,
        r.regime.trim() || "—",
      ])
    : [["Regime tributário", d.regimeFiscal || "—"]];

  return [
    {
      titulo: "1. Identificação e Dados da Empresa",
      linhas: [
        ["Nome da empresa", d.nome || "—"],
        ["Ramo de atividade", h.ramoAtividade || "—"],
        ["CNPJ(s) envolvidos", d.cnpj || "—"],
        ["Quantidade de usuários", numUsuarios],
        ["Múltiplos logins / licenças", simNao(h.multiplosLogins)],
      ],
      paragrafos: [
        { titulo: "Observações sobre acessos", texto: h.obsAcessos },
      ],
    },
    {
      titulo: "2. Perfil Fiscal e Tributário",
      linhas: [
        ...linhasRegime,
        ["SPED (Fiscal / Contribuições)", simNao(d.emiteSped)],
        ["Tipos de nota fiscal", tiposNF],
        ["Integrações necessárias", integracoesNec],
      ],
      paragrafos: [
        { titulo: "Outras integrações", texto: d.integracoes },
        { titulo: "Observações fiscais e tributárias", texto: h.obsFiscal },
      ],
    },
    {
      titulo: "3. Diagnóstico e Escopo",
      linhas: [
        ["Módulos que vão usar", modulos],
        [
          "Já utiliza sistema anterior?",
          d.temSistemaAnterior ? d.sistemaAnterior || "Sim" : "Não",
        ],
      ],
      paragrafos: [
        { titulo: "Principal dor (motivação)", texto: d.dores },
        {
          titulo: "Funcionalidades que NÃO serão usadas",
          texto: h.funcionalidadesNaoUsadas,
        },
        {
          titulo: "Funcionalidade específica solicitada",
          texto: h.funcionalidadeEspecifica,
        },
        {
          titulo: "Origem dos dados para importação",
          texto: h.origemDadosImportacao,
        },
      ],
    },
    {
      titulo: "4. Produção e Estrutura",
      linhas: [
        ["Tipo de produção", h.tipoProducao || "—"],
        ["Complexidade das composições", h.complexidadeComposicoes || "—"],
        ["Grades de produto (variações)", simNao(h.gradesProduto)],
        ["Roteiro de produção (etapas)", simNao(h.roteiroProducao)],
        ["Controle de lote / rastreabilidade", simNao(h.controleLote)],
      ],
      paragrafos: [{ titulo: "Observações de produção", texto: h.obsProducao }],
    },
    {
      titulo: "5. Implementação e Cronograma",
      linhas: [
        ["Ponto focal / decisor", d.pontoFocal.nome || "—"],
        ["Cargo", d.pontoFocal.cargo || "—"],
        ["Telefone", d.pontoFocal.telefone || "—"],
        ["E-mail", d.pontoFocal.email || "—"],
        ["Multiplicador (treina a equipe)", d.usuarioMultiplicador.nome || "—"],
        ["Cargo", d.usuarioMultiplicador.cargo || "—"],
        ["Telefone", d.usuarioMultiplicador.telefone || "—"],
        ["E-mail", d.usuarioMultiplicador.email || "—"],
        ["Acesso ao ambiente do ERP?", simNao(h.acessoAmbiente)],
        ["Kickoff agendado no calendário?", simNao(h.kickoffAgendado)],
      ],
    },
    {
      titulo: "6. Anotações Estratégicas do Analista",
      linhas: [],
      paragrafos: [
        {
          titulo: "Pontos de atenção, riscos, observações",
          texto: h.anotacoesEstrategicas,
        },
      ],
    },
  ];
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

// ───────────────────────── PDF ─────────────────────────
export async function exportarHandoffPDF(d: DadosCliente): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  const PAGE_W = 210;
  const PAGE_H = 297;
  const MX = 15;
  const BOTTOM = 282;
  const CW = PAGE_W - MX * 2;

  // Tema azulado
  const PRIMARY: [number, number, number] = [61, 58, 140];
  const ACCENT: [number, number, number] = [54, 197, 208];
  const TEXT: [number, number, number] = [26, 26, 46];
  const MUTED: [number, number, number] = [110, 107, 158];
  const BORDER: [number, number, number] = [221, 224, 240];
  const BG_ALT: [number, number, number] = [244, 245, 255];

  let y = 20;
  let page = 1;

  let verticalLogoB64 = "";
  let horizontalLogoB64 = "";
  try {
    verticalLogoB64 = await toBase64("/logo-vertical.png");
  } catch {
    /* fallback abaixo */
  }
  try {
    horizontalLogoB64 = await toBase64("/logo-horizontal.png");
  } catch {
    /* fallback abaixo */
  }

  const addFooter = () => {
    pdf.setFontSize(8);
    pdf.setTextColor(...MUTED);
    pdf.setFont("helvetica", "normal");
    pdf.text(`Handoff ERP Exemplo — ${d.nome || "Cliente"}`, MX, PAGE_H - 8);
    pdf.text(`${todayBR()}   |   Página ${page}`, PAGE_W - MX, PAGE_H - 8, {
      align: "right",
    });
  };

  const drawHeader = () => {
    if (page > 1) {
      if (horizontalLogoB64) {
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
      y = 24;
    } else {
      y = 20;
    }
  };

  const novaPagina = () => {
    addFooter();
    pdf.addPage();
    page++;
    drawHeader();
  };

  const ensure = (hgt: number) => {
    if (y + hgt > BOTTOM) novaPagina();
  };

  const tituloSecao = (texto: string) => {
    ensure(14);
    pdf.setFillColor(...PRIMARY);
    pdf.rect(MX, y, CW, 8, "F");
    pdf.setFillColor(...ACCENT);
    pdf.rect(MX, y, 2.5, 8, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.text(texto, MX + 5, y + 5.4);
    y += 12;
  };

  const linhaChaveValor = (chave: string, valor: string) => {
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    const chaveWrapped = pdf.splitTextToSize(chave, 56) as string[];
    pdf.setFont("helvetica", "normal");
    const valorWrapped = pdf.splitTextToSize(valor || "—", CW - 65) as string[];
    const numLinhas = Math.max(chaveWrapped.length, valorWrapped.length);
    const altura = Math.max(7, numLinhas * 5 + 2);
    ensure(altura);
    pdf.setDrawColor(...BORDER);
    pdf.setFillColor(...BG_ALT);
    pdf.rect(MX, y, 60, altura, "FD");
    pdf.rect(MX + 60, y, CW - 60, altura, "D");
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...PRIMARY);
    pdf.text(chaveWrapped, MX + 2, y + 4.8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...TEXT);
    pdf.text(valorWrapped, MX + 62, y + 4.8);
    y += altura;
  };

  const paragrafo = (titulo: string, texto: string) => {
    if (!texto || !texto.trim()) return;
    ensure(10);
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...PRIMARY);
    pdf.text(titulo, MX, y);
    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...TEXT);
    const linhas = pdf.splitTextToSize(texto.trim(), CW) as string[];
    for (const linha of linhas) {
      ensure(5);
      pdf.text(linha, MX, y);
      y += 5;
    }
    y += 3;
  };

  // ===== CAPA =====
  pdf.setFillColor(...PRIMARY);
  pdf.rect(0, 0, PAGE_W, PAGE_H, "F");
  pdf.setFillColor(...ACCENT);
  pdf.rect(0, 0, PAGE_W, 4, "F");

  if (verticalLogoB64) {
    pdf.addImage(verticalLogoB64, "PNG", PAGE_W / 2 - 28, 68.5, 56, 17.1);
  } else {
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(PAGE_W / 2 - 15, 55, 30, 30, 4, 4, "F");
    pdf.setTextColor(...PRIMARY);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(38);
    pdf.text("S", PAGE_W / 2, 77, { align: "center" });
  }

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(28);
  pdf.setFont("helvetica", "bold");
  pdf.text("Formulário de Handoff", PAGE_W / 2, 135, { align: "center" });

  pdf.setFontSize(20);
  pdf.setFont("helvetica", "normal");
  pdf.text(d.nome || "Cliente", PAGE_W / 2, 150, { align: "center" });

  pdf.setFontSize(11);
  pdf.setTextColor(221, 224, 240);
  const participantes = d.handoff.participantes
    ? `Participantes: ${d.handoff.participantes}`
    : "";
  if (participantes)
    pdf.text(participantes, PAGE_W / 2, 165, { align: "center" });
  pdf.text(
    `Data do handoff: ${d.handoff.data || todayBR()}`,
    PAGE_W / 2,
    participantes ? 172 : 165,
    { align: "center" },
  );

  pdf.setFontSize(14);
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.text("ERP Exemplo", PAGE_W / 2, 250, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(221, 224, 240);
  pdf.text("Documento interno de onboarding", PAGE_W / 2, 257, {
    align: "center",
  });

  novaPagina();

  // ===== SEÇÕES =====
  for (const secao of buildSecoes(d)) {
    tituloSecao(secao.titulo);
    for (const [chave, valor] of secao.linhas) {
      linhaChaveValor(chave, valor);
    }
    if (secao.paragrafos) {
      y += 2;
      for (const p of secao.paragrafos) paragrafo(p.titulo, p.texto);
    }
    y += 4;
  }

  addFooter();
  pdf.save(`${fileBase(d.nome)}.pdf`);
}

// ───────────────────────── DOCX ─────────────────────────
export async function exportarHandoffDOCX(d: DadosCliente): Promise<void> {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    WidthType,
    BorderStyle,
    AlignmentType,
    HeadingLevel,
    ShadingType,
  } = await import("docx");

  const PRIMARY = "3D3A8C";
  const LIGHT = "F4F5FF";

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
    left: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
    right: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
  };

  const kvRow = (chave: string, valor: string) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 35, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: LIGHT, color: "auto" },
          borders: cellBorder,
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: chave, bold: true, color: PRIMARY, size: 18 }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 65, type: WidthType.PERCENTAGE },
          borders: cellBorder,
          children: [
            new Paragraph({
              children: [new TextRun({ text: valor || "—", size: 18 })],
            }),
          ],
        }),
      ],
    });

  const children: object[] = [];

  // Cabeçalho
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: "Formulário de Handoff — ERP Exemplo",
          bold: true,
          color: PRIMARY,
          size: 32,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({ text: d.nome || "Cliente", bold: true, size: 26 }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: `Participantes: ${d.handoff.participantes || "—"}   |   Data: ${d.handoff.data || todayBR()}`,
          color: "6E6B9E",
          size: 18,
        }),
      ],
    }),
  );

  for (const secao of buildSecoes(d)) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
        children: [
          new TextRun({ text: secao.titulo, bold: true, color: PRIMARY, size: 24 }),
        ],
      }),
    );
    if (secao.linhas.length) {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: secao.linhas.map(([k, v]) => kvRow(k, v)),
        }),
      );
    }
    if (secao.paragrafos) {
      for (const p of secao.paragrafos) {
        if (!p.texto || !p.texto.trim()) continue;
        children.push(
          new Paragraph({
            spacing: { before: 120, after: 40 },
            children: [
              new TextRun({ text: p.titulo, bold: true, color: PRIMARY, size: 18 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 80 },
            children: [new TextRun({ text: p.texto.trim(), size: 18 })],
          }),
        );
      }
    }
  }

  children.push(
    new Paragraph({
      spacing: { before: 360 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: "ERP Exemplo — Equipe de Onboarding · Documento interno, arquivar no CRM após o Handoff.",
          italics: true,
          color: "6E6B9E",
          size: 16,
        }),
      ],
    }),
  );

  const doc = new Document({
    sections: [{ properties: {}, children: children as never }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileBase(d.nome)}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}
