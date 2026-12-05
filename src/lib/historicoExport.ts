import { todayISO, todayBR } from "./format";

export interface LinhaHistorico {
  cliente: string;
  fase: string;
  percentual: number;
  modulos: string;
  dataInicio: string;
  goLive: string;
  criadoEm: string;
}

const COLUNAS = [
  "Cliente",
  "Fase",
  "Progresso (%)",
  "Módulos",
  "Data início",
  "Go Live",
  "Criado em",
];

function valores(l: LinhaHistorico): (string | number)[] {
  return [
    l.cliente,
    l.fase,
    l.percentual,
    l.modulos,
    l.dataInicio,
    l.goLive,
    l.criadoEm,
  ];
}

// ───────────────────────── CSV (Excel) ─────────────────────────
export function exportarHistoricoCSV(linhas: LinhaHistorico[]): void {
  const sep = ";";
  const esc = (v: string | number) =>
    `"${String(v ?? "").replace(/"/g, '""')}"`;
  const corpo = linhas.map((l) => valores(l).map(esc).join(sep));
  const csv =
    "﻿" + [COLUNAS.map(esc).join(sep), ...corpo].join("\r\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `historico-onboarding-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ───────────────────────── PDF ─────────────────────────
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

export async function exportarHistoricoPDF(
  linhas: LinhaHistorico[],
): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });

  const PAGE_W = 297;
  const PAGE_H = 210;
  const MX = 12;
  const BOTTOM = 196;

  const PRIMARY: [number, number, number] = [30, 58, 95];
  const ACCENT: [number, number, number] = [45, 125, 210];
  const TEXT: [number, number, number] = [26, 26, 46];
  const MUTED: [number, number, number] = [110, 110, 130];
  const BG_ALT: [number, number, number] = [244, 247, 250];

  // Larguras das colunas (somam ~273)
  const W = [70, 52, 24, 60, 24, 24, 19];
  const X: number[] = [];
  let acc = MX;
  for (const w of W) {
    X.push(acc);
    acc += w;
  }

  let logo = "";
  try {
    logo = await toBase64("/logo-horizontal.png");
  } catch {
    /* sem logo */
  }

  let page = 1;
  let y = 0;

  const footer = () => {
    pdf.setFontSize(7.5);
    pdf.setTextColor(...MUTED);
    pdf.setFont("helvetica", "italic");
    pdf.text("develop by Sandro Luis", MX, PAGE_H - 7);
    pdf.setFont("helvetica", "normal");
    pdf.text(`${todayBR()}  |  Página ${page}`, PAGE_W - MX, PAGE_H - 7, {
      align: "right",
    });
  };

  const cabecalhoTabela = () => {
    pdf.setFillColor(...PRIMARY);
    pdf.rect(MX, y, PAGE_W - MX * 2, 8, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "bold");
    COLUNAS.forEach((c, i) => pdf.text(c, X[i] + 2, y + 5.4));
    y += 8;
  };

  const topoPagina = (primeira: boolean) => {
    if (logo) pdf.addImage(logo, "PNG", MX, 10.2, 28, 3.7);
    pdf.setTextColor(...PRIMARY);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.text("Histórico de Implementações", PAGE_W / 2, 14, { align: "center" });
    if (primeira) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(...MUTED);
      pdf.text(
        `${linhas.length} cliente(s)  ·  Gerado em ${todayBR()}`,
        PAGE_W - MX,
        14,
        { align: "right" },
      );
    }
    pdf.setDrawColor(...ACCENT);
    pdf.setLineWidth(0.5);
    pdf.line(MX, 19, PAGE_W - MX, 19);
    y = 24;
    cabecalhoTabela();
  };

  topoPagina(true);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);

  linhas.forEach((l, idx) => {
    const vals = valores(l);
    // altura da linha conforme wrap das colunas de texto
    const wrapped = vals.map((v, i) =>
      pdf.splitTextToSize(String(v), W[i] - 4) as string[],
    );
    const linhasMax = Math.max(...wrapped.map((w) => w.length));
    const h = Math.max(7, linhasMax * 4 + 3);

    if (y + h > BOTTOM) {
      footer();
      pdf.addPage();
      page++;
      topoPagina(false);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
    }

    if (idx % 2 === 0) {
      pdf.setFillColor(...BG_ALT);
      pdf.rect(MX, y, PAGE_W - MX * 2, h, "F");
    }
    pdf.setTextColor(...TEXT);
    wrapped.forEach((w, i) => {
      pdf.text(w, X[i] + 2, y + 4.5);
    });
    y += h;
  });

  // linha final
  pdf.setDrawColor(...MUTED);
  pdf.setLineWidth(0.2);
  pdf.line(MX, y, PAGE_W - MX, y);

  footer();
  pdf.save(`historico-onboarding-${todayISO()}.pdf`);
}
