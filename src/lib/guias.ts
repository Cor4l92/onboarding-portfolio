import { supabase } from "./supabase";

export interface Guia {
  id: string;
  titulo: string;
  slug: string;
  categoria: string;
  descricao: string;
  arquivo_path: string;
  mime: string;
  tamanho_bytes: number | null;
  ativo: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export const CATEGORIAS_GUIAS = [
  "Fiscal",
  "Vendas",
  "Produção",
  "Compras",
  "Financeiro",
  "Manutenção",
  "Cadastros",
  "Estoque",
  "Geral",
] as const;

export type CategoriaGuia = (typeof CATEGORIAS_GUIAS)[number];

export const TEMPO_EXPIRACAO_SEGUNDOS = 120; // 2 minutos

/**
 * Converte texto para slug alfanumérico em minúsculas com hífens.
 * Remove acentos e caracteres especiais, preservando apenas [a-z0-9-].
 */
export function slugify(texto: string): string {
  const limpo = texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo || "guia";
}

/**
 * Sanitiza o nome do arquivo para garantir apenas [A-Za-z0-9._-] e término em .pdf.
 */
export function sanitizarNomeArquivo(nome: string): string {
  const semExtensao = nome.replace(/\.pdf$/i, "");
  const limpo = semExtensao
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .replace(/^_+|_+$/g, "");
  const base = limpo || "documento";
  return `${base}.pdf`;
}

/**
 * Formata o tamanho do arquivo em bytes para formato legível (KB ou MB).
 */
export function formatarTamanho(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Gera URL assinada com expiração de 120 segundos (2 minutos).
 * NUNCA utiliza getPublicUrl nem URL permanente.
 */
export async function obterUrlAssinadaGuia(arquivoPath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from("guias")
    .createSignedUrl(arquivoPath, TEMPO_EXPIRACAO_SEGUNDOS);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || "Não foi possível gerar a URL assinada para o arquivo.");
  }

  return data.signedUrl;
}

/**
 * Dispara o download do arquivo via URL assinada de 120 segundos.
 * Faz fetch do blob para renomear com o título do guia; caso falhe, abre a URL diretamente.
 */
export async function baixarGuia(
  arquivoPath: string,
  nomeArquivoDownload: string
): Promise<void> {
  const signedUrl = await obterUrlAssinadaGuia(arquivoPath);
  try {
    const resposta = await fetch(signedUrl);
    if (!resposta.ok) {
      throw new Error("Falha ao obter o arquivo do servidor.");
    }
    const blob = await resposta.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = sanitizarNomeArquivo(nomeArquivoDownload);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    window.open(signedUrl, "_blank");
  }
}
