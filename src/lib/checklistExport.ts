import {
  ETAPAS_CHECKLIST,
  ETAPAS_COM_CRITERIO,
  etapaOpcional,
  progressoEtapa,
} from "./checklist";
import type { EtapaChecklist, RespostasChecklist } from "./checklist";
import { slugify, todayISO, todayBR } from "./format";

function fileBase(nome: string): string {
  return `checklist-validacao-${slugify(nome || "cliente")}-${todayISO()}`;
}

function respostaLabel(r: "sim" | "nao" | "analise" | undefined): string {
  if (r === "sim") return "Sim";
  if (r === "nao") return "Não";
  if (r === "analise") return "Em análise";
  return "—";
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
/** Rótulo de progresso da etapa, igual ao da tela (etapa opcional não tem critério). */
function rotuloEtapa(etapa: EtapaChecklist, respostas: RespostasChecklist): string {
  if (etapaOpcional(etapa)) {
    const feitos = etapa.itens.filter((i) => respostas[i.id] === "sim").length;
    return `Etapa opcional · ${feitos}/${etapa.itens.length} feitos`;
  }
  const prog = progressoEtapa(etapa, respostas);
  return prog.criterioAtingido
    ? "✓ Critério atingido"
    : `${prog.essenciaisSim}/${prog.essenciaisTotal} essenciais`;
}

export async function exportarChecklistPDF(
  clienteNome: string,
  respostas: RespostasChecklist,
  pastaDrive: string,
): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  const PAGE_W = 210;
  const PAGE_H = 297;
  const MX = 15;
  const BOTTOM = 274;
  const CW = PAGE_W - MX * 2;

  const PRIMARY: [number, number, number] = [30, 58, 95];
  const ACCENT: [number, number, number] = [45, 125, 210];
  const TEXT: [number, number, number] = [26, 26, 46];
  const MUTED: [number, number, number] = [110, 110, 130];
  const BORDER: [number, number, number] = [221, 224, 240];
  const BG_ALT: [number, number, number] = [244, 247, 250];
  const GREEN: [number, number, number] = [22, 163, 74];
  const RED: [number, number, number] = [220, 38, 38];
  const ORANGE: [number, number, number] = [234, 88, 12];

  let y = 20;
  let page = 1;

  let verticalLogo = "";
  let horizontalLogo = "";
  try {
    verticalLogo = await toBase64("/logo-vertical.png");
  } catch { /* */ }
  try {
    horizontalLogo = await toBase64("/logo-horizontal.png");
  } catch { /* */ }

  const addFooter = () => {
    pdf.setFontSize(7.5);
    pdf.setTextColor(...MUTED);
    pdf.setFont("helvetica", "italic");
    pdf.text("develop by Sandro Luis", MX, PAGE_H - 8);
    pdf.setFont("helvetica", "normal");
    pdf.text(`${todayBR()}  |  Página ${page}`, PAGE_W - MX, PAGE_H - 8, {
      align: "right",
    });
  };

  const drawHeader = () => {
    if (horizontalLogo) {
      pdf.addImage(horizontalLogo, "PNG", MX, 10.2, 28, 3.7);
    }
    pdf.setDrawColor(...BORDER);
    pdf.setLineWidth(0.2);
    pdf.line(MX, 18, PAGE_W - MX, 18);
    y = 24;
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

  const tituloBloco = (texto: string, badge: string, atingido: boolean) => {
    ensure(16);
    pdf.setFillColor(...PRIMARY);
    pdf.rect(MX, y, CW, 9, "F");
    pdf.setFillColor(...ACCENT);
    pdf.rect(MX, y, 2.5, 9, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.text(texto, MX + 6, y + 6);
    // Badge à direita
    pdf.setFontSize(8.5);
    const badgeCor: [number, number, number] = atingido ? GREEN : [90, 100, 120];
    const bw = pdf.getTextWidth(badge) + 6;
    pdf.setFillColor(...badgeCor);
    pdf.roundedRect(PAGE_W - MX - bw - 2, y + 1.6, bw, 5.8, 1.2, 1.2, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.text(badge, PAGE_W - MX - bw / 2 - 2, y + 5.6, { align: "center" });
    y += 14;
  };

  const itemLinha = (label: string, opcional: boolean, r: "sim" | "nao" | "analise" | undefined) => {
    ensure(9);
    const cor: [number, number, number] =
      r === "sim" ? GREEN : r === "nao" ? RED : r === "analise" ? ORANGE : MUTED;
    const fill: [number, number, number] =
      r === "sim"
        ? [234, 250, 241]
        : r === "nao"
          ? [253, 236, 236]
          : r === "analise"
            ? [254, 243, 231]
            : [245, 245, 247];
    pdf.setDrawColor(...BORDER);
    pdf.setFillColor(...fill);
    pdf.roundedRect(MX, y, CW, 8, 1.5, 1.5, "FD");
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.setTextColor(...TEXT);
    const sufixo = opcional ? "  (opcional)" : "";
    const maxLabelW = CW - 26;
    const linhas = pdf.splitTextToSize(label + sufixo, maxLabelW) as string[];
    pdf.text(linhas[0], MX + 3, y + 5.3);
    // Resposta à direita
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9.5);
    pdf.setTextColor(...cor);
    pdf.text(respostaLabel(r), PAGE_W - MX - 3, y + 5.3, { align: "right" });
    y += 10;
  };

  const criterioBox = (texto: string) => {
    ensure(14);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    const linhas = pdf.splitTextToSize(`Criterio de Avanco: ${texto}`, CW - 8) as string[];
    const h = linhas.length * 5 + 5;
    pdf.setFillColor(...BG_ALT);
    pdf.setDrawColor(...ACCENT);
    pdf.setLineWidth(0.6);
    pdf.rect(MX, y, CW, h, "FD");
    pdf.setFillColor(...ACCENT);
    pdf.rect(MX, y, 2.5, h, "F");
    pdf.setTextColor(...PRIMARY);
    pdf.text(linhas, MX + 6, y + 5);
    y += h + 5;
  };

  // ===== CAPA =====
  pdf.setFillColor(...PRIMARY);
  pdf.rect(0, 0, PAGE_W, PAGE_H, "F");
  pdf.setFillColor(...ACCENT);
  pdf.rect(0, 0, PAGE_W, 4, "F");
  pdf.rect(0, PAGE_H - 4, PAGE_W, 4, "F");
  if (verticalLogo) {
    pdf.addImage(verticalLogo, "PNG", PAGE_W / 2 - 28, 63.5, 56, 17.1);
  }
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(13);
  pdf.setFont("helvetica", "normal");
  pdf.text("CHECKLIST DE", PAGE_W / 2, 120, { align: "center" });
  pdf.setFontSize(30);
  pdf.setFont("helvetica", "bold");
  pdf.text("Validação por Etapa", PAGE_W / 2, 134, { align: "center" });
  pdf.setDrawColor(...ACCENT);
  pdf.setLineWidth(0.8);
  pdf.line(PAGE_W / 2 - 30, 142, PAGE_W / 2 + 30, 142);
  pdf.setFontSize(18);
  pdf.setFont("helvetica", "normal");
  pdf.text(clienteNome || "Cliente", PAGE_W / 2, 156, { align: "center" });

  // Resumo na capa: etapas com critério atingido
  const atingidas = ETAPAS_COM_CRITERIO.filter(
    (e) => progressoEtapa(e, respostas).criterioAtingido,
  ).length;
  pdf.setFontSize(11);
  pdf.setTextColor(221, 224, 240);
  pdf.text(
    `${atingidas} de ${ETAPAS_COM_CRITERIO.length} etapas com critério atingido`,
    PAGE_W / 2,
    168,
    { align: "center" },
  );

  pdf.setFontSize(13);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(255, 255, 255);
  pdf.text("ERP Exemplo", PAGE_W / 2, 250, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(221, 224, 240);
  pdf.text("Onboarding · Validação por etapa", PAGE_W / 2, 257, {
    align: "center",
  });

  novaPagina();

  // ===== ETAPAS =====
  for (const etapa of ETAPAS_CHECKLIST) {
    const prog = progressoEtapa(etapa, respostas);
    const badge = rotuloEtapa(etapa, respostas).replace("✓ ", "").replace("Critério", "Criterio");
    tituloBloco(etapa.titulo, badge, prog.criterioAtingido);
    for (const item of etapa.itens) {
      itemLinha(item.label, !!item.opcional, respostas[item.id]);
    }
    y += 1;
    criterioBox(etapa.criterio);
  }

  // ===== Pasta no Drive =====
  if (pastaDrive && pastaDrive.trim()) {
    ensure(12);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9.5);
    pdf.setTextColor(...PRIMARY);
    pdf.text("Pasta do cliente no Drive:", MX, y + 4);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...ACCENT);
    const linhas = pdf.splitTextToSize(pastaDrive.trim(), CW) as string[];
    pdf.text(linhas, MX, y + 10);
    y += 10 + linhas.length * 5;
  }

  addFooter();
  pdf.save(`${fileBase(clienteNome)}.pdf`);
}

// ───────────────────────── DOCX ─────────────────────────
export async function exportarChecklistDOCX(
  clienteNome: string,
  respostas: RespostasChecklist,
  pastaDrive: string,
): Promise<void> {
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
    ExternalHyperlink,
  } = await import("docx");

  const PRIMARY = "1E3A5F";
  const LIGHT = "F4F7FA";
  const GREEN = "16A34A";
  const RED = "DC2626";
  const ORANGE = "EA580C";
  const MUTEDC = "6E6E82";

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
    left: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
    right: { style: BorderStyle.SINGLE, size: 4, color: "DDE0F0" },
  };

  const itemRow = (label: string, opcional: boolean, r: "sim" | "nao" | "analise" | undefined) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 78, type: WidthType.PERCENTAGE },
          borders: cellBorder,
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: label, size: 18 }),
                ...(opcional
                  ? [new TextRun({ text: "  (opcional)", size: 14, italics: true, color: MUTEDC })]
                  : []),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 22, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: LIGHT, color: "auto" },
          borders: cellBorder,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: respostaLabel(r),
                  bold: true,
                  size: 18,
                  color: r === "sim" ? GREEN : r === "nao" ? RED : r === "analise" ? ORANGE : MUTEDC,
                }),
              ],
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
          text: "Checklist de Validação por Etapa — ERP Exemplo",
          bold: true,
          color: PRIMARY,
          size: 32,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: clienteNome || "Cliente", bold: true, size: 26 })],
    }),
  );

  const atingidas = ETAPAS_COM_CRITERIO.filter(
    (e) => progressoEtapa(e, respostas).criterioAtingido,
  ).length;
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: `${atingidas} de ${ETAPAS_COM_CRITERIO.length} etapas com critério atingido   |   ${todayBR()}`,
          color: MUTEDC,
          size: 18,
        }),
      ],
    }),
  );

  for (const etapa of ETAPAS_CHECKLIST) {
    const prog = progressoEtapa(etapa, respostas);
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 100 },
        children: [
          new TextRun({ text: etapa.titulo, bold: true, color: PRIMARY, size: 24 }),
          new TextRun({
            text: `   ${rotuloEtapa(etapa, respostas)}`,
            bold: true,
            size: 18,
            color: prog.criterioAtingido ? GREEN : MUTEDC,
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: etapa.itens.map((i) => itemRow(i.label, !!i.opcional, respostas[i.id])),
      }),
      new Paragraph({
        spacing: { before: 100, after: 80 },
        children: [
          new TextRun({ text: "➡️ Critério de Avanço: ", bold: true, color: PRIMARY, size: 18 }),
          new TextRun({ text: etapa.criterio, size: 18 }),
        ],
      }),
    );
  }

  if (pastaDrive && pastaDrive.trim()) {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 40 },
        children: [
          new TextRun({ text: "Pasta do cliente no Drive: ", bold: true, color: PRIMARY, size: 18 }),
          new ExternalHyperlink({
            link: pastaDrive.trim(),
            children: [
              new TextRun({
                text: pastaDrive.trim(),
                style: "Hyperlink",
                size: 18,
              }),
            ],
          }),
        ],
      }),
    );
  }

  children.push(
    new Paragraph({
      spacing: { before: 360 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: "ERP Exemplo — Equipe de Onboarding · Checklist de validação por etapa.",
          italics: true,
          color: MUTEDC,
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
  a.download = `${fileBase(clienteNome)}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}
