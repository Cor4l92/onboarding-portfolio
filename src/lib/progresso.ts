import type { Bloco } from "./blocks";

/**
 * Progresso do onboarding pelas etapas marcadas, em qualquer ordem.
 *
 * Regra única usada por régua, cards do pipeline, detalhe do cliente e link público:
 * percentual = etapas marcadas que existem no cronograma do cliente / total de etapas.
 * A ordem dos treinamentos não importa. Quando o cliente chega a "Primeiro Sucesso
 * Alcançado" no CRM, o onboarding está encerrado e a régua aparece completa.
 */

/** Fase do CRM que encerra o onboarding (régua 100%). */
export const FASE_ONBOARDING_CONCLUIDO = "primeiro-sucesso-alcancado";

/** Etapas consideradas concluídas: as marcadas ou, com o onboarding encerrado, todas. */
export function etapasEfetivas(
  blocos: Bloco[],
  concluidas: string[],
  onboardingConcluido = false,
): Set<string> {
  if (onboardingConcluido) return new Set(blocos.map((b) => b.id));
  return new Set(concluidas);
}

export function percentualEtapas(
  blocos: Bloco[],
  concluidas: string[],
  onboardingConcluido = false,
): number {
  if (!blocos.length) return 0;
  const feitas = etapasEfetivas(blocos, concluidas, onboardingConcluido);
  const n = blocos.filter((b) => feitas.has(b.id)).length;
  return Math.round((n / blocos.length) * 100);
}

// ---------------------------------------------------------------------------
// Gravações dos treinamentos (coluna kickoffs.gravacoes, jsonb lista)
// ---------------------------------------------------------------------------

export interface Gravacao {
  /** id da etapa do cronograma (Bloco.id). */
  etapa: string;
  url: string;
  /** Rótulo opcional, ex.: "Parte 1". */
  titulo: string;
}

export const MAX_URL_GRAVACAO = 2048;
export const MAX_TITULO_GRAVACAO = 120;
export const MAX_GRAVACOES_POR_ETAPA = 10;

/**
 * Só aceita https (bloqueia javascript:, data:, http e afins). A mesma regra roda no
 * banco, na RPC do link público, então um valor gravado fora do app não chega ao cliente.
 */
export function urlGravacaoValida(url: string): boolean {
  const u = url.trim();
  if (!u || u.length > MAX_URL_GRAVACAO || /[\s"<>]/.test(u)) return false;
  try {
    const p = new URL(u);
    return p.protocol === "https:" && !!p.hostname;
  } catch {
    return false;
  }
}

/** Lê o jsonb com tolerância: ignora item fora do formato ou com URL inválida. */
export function normalizarGravacoes(raw: unknown): Gravacao[] {
  if (!Array.isArray(raw)) return [];
  const out: Gravacao[] = [];
  for (const g of raw) {
    if (!g || typeof g !== "object") continue;
    const o = g as Record<string, unknown>;
    const etapa = typeof o.etapa === "string" ? o.etapa : "";
    const url = typeof o.url === "string" ? o.url.trim() : "";
    const titulo =
      typeof o.titulo === "string" ? o.titulo.trim().slice(0, MAX_TITULO_GRAVACAO) : "";
    if (!etapa || !urlGravacaoValida(url)) continue;
    out.push({ etapa, url, titulo });
  }
  return out;
}

export function gravacoesDaEtapa(gravacoes: Gravacao[], etapa: string): Gravacao[] {
  return gravacoes.filter((g) => g.etapa === etapa);
}

// ---------------------------------------------------------------------------
// Etapas ocultas (coluna kickoffs.etapas_ocultas, text[] de ids)
// ---------------------------------------------------------------------------
// Etapa que não se aplica ao cliente (ex.: validação dispensada): sai da régua, do
// percentual, da lista de treinamentos e do cronograma do link. Não apaga nada:
// "Mostrar de novo" devolve a etapa com o que já estava marcado.

export function normalizarIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === "string" && x.length > 0))];
}

export function semOcultas<T extends { id: string }>(itens: T[], ocultas: string[]): T[] {
  if (!ocultas.length) return itens;
  const set = new Set(ocultas);
  return itens.filter((b) => !set.has(b.id));
}

// ---------------------------------------------------------------------------
// Textos do link do cliente
// ---------------------------------------------------------------------------
/** Resumo do estado do cliente, aparece no link público. */
export const MAX_RESUMO_CLIENTE = 2000;
/** Mensagem que vai junto com o link ao copiar ou enviar (não aparece no link). */
export const MAX_MENSAGEM_LINK = 1000;

/** Texto pronto para colar no WhatsApp ou e-mail: mensagem + link. */
export function montarMensagemComLink(mensagem: string, url: string): string {
  const m = mensagem.trim();
  return m ? `${m}\n\n${url}` : url;
}