// Texto da equipe do cliente (ponto focal, multiplicador e usuários), usado pelo levantamento
// para conferir as perguntas abertas e pelo botão "Trazer ponto focal, multiplicador e usuários".
import type { Contato, DadosCliente } from "../hooks/useKickoff";

const MODULO_LABEL: Record<string, string> = {
  vendas: "Vendas",
  producao: "Produção",
  compras: "Compras",
  financeiro: "Financeiro",
};

function contatoTexto(c: Contato, extra?: string): string {
  const nome = c.nome.trim();
  if (!nome) return "";
  const partes = [c.cargo.trim(), extra ?? ""].filter(Boolean);
  return partes.length ? `${nome} (${partes.join("; ")})` : nome;
}

/** Ponto focal, multiplicador e usuários participantes, como foram preenchidos em Dados do cliente. */
export function textoEquipe(d: DadosCliente): string {
  const linhas: string[] = [];
  const pf = contatoTexto(d.pontoFocal);
  if (pf) linhas.push(`Ponto focal: ${pf}`);
  const mu = contatoTexto(d.usuarioMultiplicador);
  if (mu) linhas.push(`Multiplicador: ${mu}`);
  const usuarios = d.usuariosParticipantes
    .map((u) => contatoTexto(u, u.modulos.map((m) => MODULO_LABEL[m] ?? m).join(", ")))
    .filter(Boolean);
  if (usuarios.length) linhas.push(`Usuários: ${usuarios.join("; ")}`);
  return linhas.join("\n");
}
