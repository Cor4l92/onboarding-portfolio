// Roteiro da reunião de uma etapa do cronograma (combinado na reunião interna de 08/09/2026:
// um PDF por etapa para servir de roteiro da reunião seguinte). Duas versões:
// - interna: o que vamos ver, perguntas ainda a confirmar, respostas do levantamento,
//   pontos de atenção (alertas amarelos) e o que não entra;
// - cliente: só o que vamos ver e a tarefa-chave, para mandar antes da reunião.
// Montado por código a partir dos dados (não captura a tela), no layout do app.
import type { Bloco, EtapaCronograma } from "./blocks";
import type { DadosCliente } from "../hooks/useKickoff";
import { slugify, todayISO, todayBR } from "./format";
import { sanitizeTexto } from "./sanitize";
import {
  alertaAtivo,
  criarContexto,
  formatarResposta,
  modeloNovo,
  perguntasDoBloco,
} from "./levantamento";

export type VersaoRoteiro = "interna" | "cliente";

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

function nomeCargo(nome: string, cargo: string): string {
  const n = sanitizeTexto(nome).trim();
  const c = sanitizeTexto(cargo).trim();
  return c ? `${n} (${c})` : n;
}

/** Ponto focal, multiplicador e usuários do módulo da etapa (todos, se a etapa é geral). */
function participantes(d: DadosCliente, b: Bloco): string[] {
  const linhas: string[] = [];
  if (d.pontoFocal.nome.trim()) {
    linhas.push(`Ponto focal: ${nomeCargo(d.pontoFocal.nome, d.pontoFocal.cargo)}`);
  }
  if (d.usuarioMultiplicador.nome.trim()) {
    linhas.push(
      `Multiplicador: ${nomeCargo(d.usuarioMultiplicador.nome, d.usuarioMultiplicador.cargo)}`,
    );
  }
  const modulos = b.modulo ? b.modulo.split("-") : null;
  for (const u of d.usuariosParticipantes) {
    if (!u.nome.trim()) continue;
    if (modulos && !u.modulos.some((m) => modulos.includes(m))) continue;
    linhas.push(nomeCargo(u.nome, u.cargo));
  }
  return linhas;
}

function dataPrevista(b: Bloco, cronograma: EtapaCronograma[]): string {
  if (b.semData) return b.selo ?? "sem data";
  const etapa = cronograma.find((e) => e.id === b.id);
  if (!etapa || etapa.inicio === "—") return "a definir (sem data de início do onboarding)";
  return etapa.inicio === etapa.fim ? etapa.inicio : `${etapa.inicio} a ${etapa.fim}`;
}

export async function exportarRoteiroEtapa(
  dadosBruto: DadosCliente,
  bloco: Bloco,
  cronograma: EtapaCronograma[],
  versao: VersaoRoteiro,
): Promise<void> {
  const cliente = sanitizeTexto(dadosBruto.nome) || "Cliente";
  const interna = versao === "interna";
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  const PAGE_W = 210;
  const PAGE_H = 297;
  const MX = 15;
  const BOTTOM = 282;
  const CW = PAGE_W - MX * 2;
  const PRIMARY: [number, number, number] = [61, 58, 140];
  const TEXT: [number, number, number] = [26, 26, 46];
  const MUTED: [number, number, number] = [110, 107, 158];
  const BORDER: [number, number, number] = [221, 224, 240];
  const BG_ALT: [number, number, number] = [244, 245, 255];
  const AMBAR_BG: [number, number, number] = [255, 248, 225];
  const AMBAR_TX: [number, number, number] = [133, 77, 14];

  let y = 0;
  let page = 1;

  // Logo é opcional: sem ele (ex.: sem rede), o cabeçalho sai só com o texto.
  const logo = await toBase64("/logo-vertical.png").catch(() => "");

  const rodape = () => {
    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...MUTED);
    pdf.text(`Roteiro ERP Exemplo · ${cliente} · ${sanitizeTexto(bloco.nome)}`, MX, PAGE_H - 8);
    pdf.text(`${todayBR()}   |   Página ${page}`, PAGE_W - MX, PAGE_H - 8, { align: "right" });
  };

  const novaPagina = () => {
    rodape();
    pdf.addPage();
    page++;
    pdf.setDrawColor(...BORDER);
    pdf.setLineWidth(0.2);
    pdf.line(MX, 14, PAGE_W - MX, 14);
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...PRIMARY);
    pdf.text(`Roteiro: ${sanitizeTexto(bloco.nome)}`, MX, 11);
    y = 20;
  };

  const ensure = (h: number) => {
    if (y + h > BOTTOM) novaPagina();
  };

  const tituloSecao = (texto: string) => {
    ensure(16);
    y += 3;
    pdf.setFillColor(...PRIMARY);
    pdf.rect(MX, y, CW, 8, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.text(texto, MX + 3, y + 5.3);
    y += 12;
  };

  const lista = (itens: string[], opts: { vazio?: string; cor?: [number, number, number] } = {}) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    if (!itens.length) {
      pdf.setFont("helvetica", "italic");
      pdf.setTextColor(...MUTED);
      ensure(6);
      pdf.text(opts.vazio ?? "Nada nesta etapa.", MX + 2, y + 3.5);
      y += 7;
      return;
    }
    const fonte = () => {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(...(opts.cor ?? TEXT));
    };
    fonte();
    for (const it of itens) {
      const linhas = pdf.splitTextToSize(`•  ${sanitizeTexto(it)}`, CW - 6) as string[];
      for (const l of linhas) {
        ensure(5.5);
        fonte();
        pdf.text(l, MX + 3, y + 3.5);
        y += 5;
      }
      y += 0.8;
    }
    y += 2;
  };

  const linhaChaveValor = (chave: string, valor: string, idx: number) => {
    pdf.setFontSize(9.5);
    pdf.setFont("helvetica", "normal");
    const v = pdf.splitTextToSize(sanitizeTexto(valor) || "-", CW - 50) as string[];
    const altura = Math.max(7, v.length * 4.6 + 2.5);
    ensure(altura);
    pdf.setFontSize(9.5);
    if (idx % 2 === 0) {
      pdf.setFillColor(...BG_ALT);
      pdf.rect(MX, y, CW, altura, "F");
    }
    pdf.setDrawColor(...BORDER);
    pdf.rect(MX, y, CW, altura, "D");
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...PRIMARY);
    pdf.text(chave, MX + 2, y + 4.8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...TEXT);
    pdf.text(v, MX + 47, y + 4.8);
    y += altura;
  };

  // ============ CABEÇALHO ============
  pdf.setFillColor(...PRIMARY);
  pdf.rect(0, 0, PAGE_W, 40, "F");
  if (logo) pdf.addImage(logo, "PNG", PAGE_W - MX - 22, 9, 22, 22);
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(interna ? "USO INTERNO · ROTEIRO DO ANALISTA" : "PREPARAÇÃO DA REUNIÃO", MX, 12);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(19);
  pdf.text(`Roteiro: ${sanitizeTexto(bloco.nome)}`, MX, 23);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  pdf.text(cliente, MX, 32);
  y = 50;

  // ============ DADOS DA REUNIÃO ============
  const parts = participantes(dadosBruto, bloco);
  const info: [string, string][] = [
    ["Cliente", cliente],
    ["Etapa", sanitizeTexto(bloco.nome)],
    ["Data prevista", dataPrevista(bloco, cronograma)],
    ["Duração da etapa", bloco.semData ? bloco.selo ?? "sem data" : `${bloco.dias} dia${bloco.dias === 1 ? "" : "s"}`],
    ["Participantes", parts.length ? parts.join("\n") : "A definir"],
  ];
  info.forEach(([k, v], i) => linhaChaveValor(k, v, i));
  y += 2;
  pdf.setFont("helvetica", "italic");
  pdf.setFontSize(8.5);
  pdf.setTextColor(...MUTED);
  pdf.text("Datas previstas: podem mudar conforme agendas e horários das reuniões.", MX, y + 3);
  y += 6;

  // ============ O QUE VAMOS VER ============
  tituloSecao("O que vamos ver");
  const entram = (bloco.itens ?? []).filter((i) => i.estado === "entra");
  if (bloco.itens) {
    const grupos: { grupo?: string; textos: string[] }[] = [];
    for (const it of entram) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.grupo === it.grupo) ultimo.textos.push(it.texto);
      else grupos.push({ grupo: it.grupo, textos: [it.texto] });
    }
    if (!grupos.length) lista([], { vazio: "Nenhum tópico confirmado ainda nesta etapa." });
    for (const g of grupos) {
      if (g.grupo) {
        ensure(9);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(...PRIMARY);
        pdf.text(g.grupo.toUpperCase(), MX + 2, y + 3.5);
        y += 6;
      }
      lista(g.textos);
    }
  } else {
    lista(bloco.topicos);
  }

  // ============ SÓ NA VERSÃO INTERNA ============
  if (interna && modeloNovo(dadosBruto.levantamento)) {
    const c = criarContexto(dadosBruto);
    const perguntas = perguntasDoBloco(bloco.id, c);
    const semResposta = perguntas.filter((p) => formatarResposta(p, c) === null);
    const respondidas = perguntas.filter((p) => formatarResposta(p, c) !== null);

    tituloSecao("Perguntas a confirmar nesta reunião");
    lista(
      semResposta.map((p) => `${p.id}  ${p.texto}`),
      { vazio: "Nenhuma: tudo o que esta etapa precisa já foi respondido no levantamento." },
    );

    if (respondidas.length) {
      tituloSecao("O que o cliente respondeu no levantamento");
      respondidas.forEach((p, i) =>
        linhaChaveValor(p.id, `${p.texto}\nResposta: ${formatarResposta(p, c)}`, i),
      );
      y += 2;
    }

    const alertas = perguntas.filter((p) => alertaAtivo(p, c.r(p.id)));
    if (alertas.length) {
      tituloSecao("Pontos de atenção");
      for (const p of alertas) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9.5);
        const linhas = pdf.splitTextToSize(
          `${p.id}: ${sanitizeTexto(p.alerta ?? "")}`,
          CW - 8,
        ) as string[];
        const altura = linhas.length * 4.6 + 4;
        ensure(altura + 2);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9.5);
        pdf.setFillColor(...AMBAR_BG);
        pdf.rect(MX, y, CW, altura, "F");
        pdf.setTextColor(...AMBAR_TX);
        pdf.text(linhas, MX + 4, y + 5);
        y += altura + 2;
      }
      y += 1;
    }

    const riscados = (bloco.itens ?? []).filter((i) => i.estado === "riscado");
    if (riscados.length) {
      tituloSecao("Não entra nesta etapa");
      lista(riscados.map((i) => i.texto), { cor: MUTED });
    }
  }

  // ============ TAREFA-CHAVE ============
  tituloSecao("Tarefa-chave");
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(...TEXT);
  const tk = pdf.splitTextToSize(sanitizeTexto(bloco.tarefaChave), CW - 6) as string[];
  for (const l of tk) {
    ensure(5.5);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...TEXT);
    pdf.text(l, MX + 3, y + 3.5);
    y += 5;
  }

  rodape();
  const sufixo = interna ? "interno" : "cliente";
  pdf.save(`roteiro-${slugify(bloco.nome)}-${slugify(cliente)}-${sufixo}-${todayISO()}.pdf`);
}
