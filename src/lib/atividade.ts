// Telemetria do painel (Fase 4): navegação, ações e erros do front, gravados em
// public.activity_log pela RPC registrar_atividade (SECURITY DEFINER; quem, quando e o
// e-mail são preenchidos NO SERVIDOR). Alterações de dados vêm dos triggers do banco.
//
// Regras:
// - Nunca enviar conteúdo de campo, CNPJ, contato, texto livre nem senha em `detalhes`.
// - Falha silenciosa: telemetria nunca quebra a tela.
// - Se a RPC ainda não existe (migration não aplicada) ou VITE_TELEMETRIA=off, desliga sozinha.
import { supabase, MODO_DEMO } from "./supabase";

export type CategoriaAtividade = "navegacao" | "acao" | "erro";

export interface EventoAtividade {
  categoria: CategoriaAtividade;
  acao: string;
  entidade?: string;
  entidade_id?: string;
  rota?: string;
  detalhes?: Record<string, string | number | boolean | null>;
  sessao_id?: string;
}

const LIGADA = !MODO_DEMO && import.meta.env.VITE_TELEMETRIA !== "off";
const URL_RPC = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/registrar_atividade`;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const MAX_FILA = 200;
const LOTE = 20;
const INTERVALO_MS = 5000;

let fila: EventoAtividade[] = [];
let desligada = !LIGADA;
let token: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let enviando = false;

function idSessao(): string {
  try {
    let s = sessionStorage.getItem("app_sessao_atividade");
    if (!s) {
      s = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem("app_sessao_atividade", s);
    }
    return s;
  } catch {
    return "sem-sessao";
  }
}
const SESSAO = idSessao();

/** Troca ids (uuid ou número) da URL por ":id", para agrupar telas iguais. */
export function rotaModelo(pathname: string): { rota: string; id?: string } {
  let id: string | undefined;
  const rota = pathname
    .split("/")
    .map((parte) => {
      if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(parte) || /^\d+$/.test(parte)) {
        id = parte;
        return ":id";
      }
      return parte;
    })
    .join("/");
  return { rota: rota || "/", id };
}

function agendar() {
  if (timer || desligada) return;
  timer = setTimeout(() => {
    timer = null;
    void enviar();
  }, INTERVALO_MS);
}

async function enviar(): Promise<void> {
  if (desligada || enviando || !fila.length || !token) return;
  enviando = true;
  const lote = fila.slice(0, LOTE);
  try {
    const { error } = await supabase.rpc("registrar_atividade", { p_eventos: lote });
    if (error) {
      // Função inexistente (migration não aplicada) ou sem permissão: desliga nesta sessão.
      if (error.code === "PGRST202" || error.code === "42883" || error.code === "42501") {
        desligada = true;
        fila = [];
        return;
      }
      return; // erro transitório: tenta de novo no próximo ciclo
    }
    fila = fila.slice(lote.length);
  } catch {
    /* rede: tenta de novo depois */
  } finally {
    enviando = false;
    if (fila.length) agendar();
  }
}

/** Envio de emergência ao fechar ou esconder a aba (fetch keepalive). */
function enviarAoSair() {
  if (desligada || !fila.length || !token) return;
  try {
    void fetch(URL_RPC, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        apikey: ANON,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ p_eventos: fila.slice(0, 50) }),
    });
    fila = [];
  } catch {
    /* ignora */
  }
}

/** Registra um evento. Não bloqueia; envia em lote. */
export function registrarAtividade(
  acao: string,
  opcoes: Omit<EventoAtividade, "acao" | "categoria" | "sessao_id"> & {
    categoria?: CategoriaAtividade;
  } = {},
): void {
  if (desligada) return;
  const { categoria = "acao", ...resto } = opcoes;
  if (fila.length >= MAX_FILA) fila.shift();
  fila.push({ ...resto, categoria, acao, sessao_id: SESSAO });
  agendar();
}

/** Envia o que estiver na fila agora (ex.: antes do logout). */
export async function descarregarAtividade(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  await enviar();
}

// Mantém o token atual para o envio ao sair; sem sessão, a fila espera.
supabase.auth.getSession().then(({ data }) => {
  token = data.session?.access_token ?? null;
  if (token) agendar();
});
supabase.auth.onAuthStateChange((_evt, sess) => {
  token = sess?.access_token ?? null;
  if (token) agendar();
});

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", enviarAoSair);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") enviarAoSair();
  });

  // Erros do front: mensagem curta e local (arquivo:linha), no máximo 20 por sessão,
  // sem repetir a mesma mensagem.
  const vistos = new Set<string>();
  const registrarErro = (mensagem: string, local?: string) => {
    const msg = (mensagem || "erro").slice(0, 300);
    const chave = `${msg}|${local ?? ""}`;
    if (vistos.has(chave) || vistos.size >= 20) return;
    vistos.add(chave);
    registrarAtividade("erro.front", {
      categoria: "erro",
      rota: rotaModelo(window.location.pathname).rota,
      detalhes: { mensagem: msg, local: (local ?? "").slice(0, 200) },
    });
  };
  window.addEventListener("error", (e) => {
    registrarErro(e.message, e.filename ? `${e.filename.split("/").pop()}:${e.lineno}` : undefined);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    registrarErro(r instanceof Error ? r.message : String(r ?? "promise rejeitada"));
  });
}
