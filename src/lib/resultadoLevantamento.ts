// Saída do levantamento (a "matriz do cliente" do fluxograma de onboarding v3): o que entra
// em cada etapa, o que ficou de fora e o que configurar na base do cliente. Usada pelo card
// "Resultado do levantamento" da tela de Kickoff, pelo "Copiar resumo" e pelo PDF do kickoff.
import type { Bloco } from "./blocks";

export interface EtapaResultado {
  id: string;
  nome: string;
  cor: string;
  selo?: string;
  entram: number;
  riscados: number;
  pendentes: number;
}

export interface ResultadoLevantamento {
  etapas: EtapaResultado[];
  /** Tópicos riscados (resposta "não" ou riscado à mão). */
  fora: { etapa: string; chave: string; texto: string }[];
  /** Configurações a fazer na base do cliente, sem repetir. */
  acoes: string[];
  pendentes: number;
}

/** "Contratos: o contrato gera..." vira "Contratos". */
export function rotuloCurto(texto: string): string {
  const ate = texto.indexOf(":");
  const base = ate > 0 ? texto.slice(0, ate) : texto.split(" (")[0];
  return base.length > 70 ? `${base.slice(0, 67)}...` : base;
}

export function resultadoLevantamento(blocos: Bloco[]): ResultadoLevantamento {
  const comItens = blocos.filter((b) => b.itens);
  const conta = (b: Bloco, e: string) => (b.itens ?? []).filter((i) => i.estado === e).length;
  return {
    etapas: comItens.map((b) => ({
      id: b.id,
      nome: b.nome,
      cor: b.cor,
      selo: b.selo,
      entram: conta(b, "entra"),
      riscados: conta(b, "riscado"),
      pendentes: conta(b, "pendente"),
    })),
    fora: comItens.flatMap((b) =>
      (b.itens ?? [])
        .filter((i) => i.estado === "riscado")
        .map((i) => ({ etapa: b.nome, chave: `${b.id}-${i.id}`, texto: rotuloCurto(i.texto) })),
    ),
    acoes: [
      ...new Set(
        comItens.flatMap((b) =>
          (b.itens ?? [])
            .filter((i) => i.estado === "entra" && i.acaoBase)
            .map((i) => i.acaoBase!),
        ),
      ),
    ],
    pendentes: comItens.reduce((n, b) => n + conta(b, "pendente"), 0),
  };
}

/** Texto do botão "Copiar resumo" (formato para WhatsApp e CRM). */
export function textoResumoLevantamento(cliente: string, blocos: Bloco[]): string {
  const r = resultadoLevantamento(blocos);
  const linhas: string[] = [`*Resultado do levantamento: ${cliente || "cliente"}*`, ""];
  linhas.push("*Etapas e o que entra*");
  for (const e of r.etapas) {
    linhas.push(`- ${e.nome}: ${e.entram} ${e.entram === 1 ? "item" : "itens"}`);
  }
  if (r.fora.length) {
    linhas.push("", "*Fica de fora*", ...r.fora.map((f) => `- ${f.etapa}: ${f.texto}`));
  }
  if (r.acoes.length) {
    linhas.push("", "*Configurar na base do cliente*", ...r.acoes.map((a) => `- ${a}`));
  }
  if (r.pendentes) {
    linhas.push("", `Ainda a confirmar: ${r.pendentes} ${r.pendentes === 1 ? "item" : "itens"}`);
  }
  return linhas.join("\n");
}
