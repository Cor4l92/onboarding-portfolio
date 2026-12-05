import { useCallback, useState } from "react";

/**
 * Modo de exibição da tela de Kickoff com levantamento:
 * - "apresentacao": visual para a reunião com o cliente (perguntas grandes e mapa do cronograma);
 * - "analista": controles completos de edição (kanban, riscar, filtros).
 * Fica lembrado no navegador (vale para todos os kickoffs). Não grava nada no banco.
 */
export type ModoLevantamento = "apresentacao" | "analista";

const CHAVE = "kickoff.modoLevantamento";

function ler(): ModoLevantamento {
  try {
    return localStorage.getItem(CHAVE) === "analista" ? "analista" : "apresentacao";
  } catch {
    return "apresentacao";
  }
}

export function useModoLevantamento(): [ModoLevantamento, (m: ModoLevantamento) => void] {
  const [modo, setModoState] = useState<ModoLevantamento>(ler);
  const setModo = useCallback((m: ModoLevantamento) => {
    setModoState(m);
    try {
      localStorage.setItem(CHAVE, m);
    } catch {
      // Navegador sem localStorage (modo privado restrito): só não lembra.
    }
  }, []);
  return [modo, setModo];
}
