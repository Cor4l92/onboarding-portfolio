// Cliente "fake" com a mesma interface mínima do supabase-js, usado no MODO DEMO
// (quando VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY não estão definidas).
//
// Por que existe: permite rodar e demonstrar o app sem nenhum banco real.
// Tudo fica em memória (e em localStorage, para sobreviver ao F5). Não é
// segurança nem um substituto do Postgres: é só um dublê para a vitrine.
//
// Suporta o subconjunto usado pelas telas: select/insert/update/delete/upsert,
// eq/neq/in/is/order/limit/single/maybeSingle, rpc (no-op), auth e storage.
import { seedTabelas, seedUsuario, PDF_DEMO_BASE64 } from "./seed";

type Linha = Record<string, unknown>;
type Resultado<T = unknown> = { data: T; error: { message: string } | null };

const CHAVE = "demo-db-v1";

function carregar(): Record<string, Linha[]> {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) return JSON.parse(bruto);
  } catch {
    /* ignora */
  }
  return structuredClone(seedTabelas);
}

const db: Record<string, Linha[]> = carregar();
const persistir = () => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(db));
  } catch {
    /* quota cheia: segue só em memória */
  }
};

type Filtro = (l: Linha) => boolean;

class Consulta implements PromiseLike<Resultado> {
  private filtros: Filtro[] = [];
  private ordem: { col: string; asc: boolean } | null = null;
  private limite: number | null = null;
  private acao: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private payload: Linha | Linha[] | null = null;
  private retornaLinhas = false;
  private modoUnico: "single" | "maybe" | null = null;

  private tabela: string;
  constructor(tabela: string) {
    this.tabela = tabela;
  }

  select() {
    if (this.acao !== "select") this.retornaLinhas = true;
    return this;
  }
  insert(p: Linha | Linha[]) { this.acao = "insert"; this.payload = p; return this; }
  update(p: Linha) { this.acao = "update"; this.payload = p; return this; }
  upsert(p: Linha | Linha[]) { this.acao = "upsert"; this.payload = p; return this; }
  delete() { this.acao = "delete"; return this; }

  eq(c: string, v: unknown) { this.filtros.push((l) => l[c] === v); return this; }
  neq(c: string, v: unknown) { this.filtros.push((l) => l[c] !== v); return this; }
  in(c: string, vs: unknown[]) { this.filtros.push((l) => vs.includes(l[c])); return this; }
  is(c: string, v: unknown) { this.filtros.push((l) => (l[c] ?? null) === v); return this; }
  order(col: string, op?: { ascending?: boolean }) { this.ordem = { col, asc: op?.ascending !== false }; return this; }
  limit(n: number) { this.limite = n; return this; }
  single() { this.modoUnico = "single"; return this; }
  maybeSingle() { this.modoUnico = "maybe"; return this; }

  private executar(): Resultado {
    const linhas = (db[this.tabela] ??= []);
    const passa = (l: Linha) => this.filtros.every((f) => f(l));
    let saida: Linha[] = [];

    if (this.acao === "insert" || this.acao === "upsert") {
      const lote = Array.isArray(this.payload) ? this.payload : [this.payload as Linha];
      for (const item of lote) {
        const nova: Linha = {
          id: crypto.randomUUID(),
          criado_em: new Date().toISOString(),
          ...item,
        };
        const idx = this.acao === "upsert" ? linhas.findIndex((l) => l.id === nova.id) : -1;
        if (idx >= 0) linhas[idx] = { ...linhas[idx], ...nova };
        else linhas.push(nova);
        saida.push(nova);
      }
      persistir();
    } else if (this.acao === "update") {
      for (const l of linhas.filter(passa)) {
        Object.assign(l, this.payload as Linha);
        saida.push(l);
      }
      persistir();
    } else if (this.acao === "delete") {
      saida = linhas.filter(passa);
      db[this.tabela] = linhas.filter((l) => !passa(l));
      persistir();
    } else {
      saida = linhas.filter(passa);
    }

    if (this.ordem) {
      const { col, asc } = this.ordem;
      saida = [...saida].sort((a, b) => {
        const x = a[col] as string | number, y = b[col] as string | number;
        if (x === y) return 0;
        return (x > y ? 1 : -1) * (asc ? 1 : -1);
      });
    }
    if (this.limite != null) saida = saida.slice(0, this.limite);

    const devolve = this.acao === "select" || this.retornaLinhas;
    if (this.modoUnico) {
      if (!saida.length && this.modoUnico === "single") {
        return { data: null, error: { message: "Registro não encontrado (demo)." } };
      }
      return { data: devolve ? (saida[0] ?? null) : null, error: null };
    }
    return { data: devolve ? structuredClone(saida) : null, error: null };
  }

  then<R1 = Resultado, R2 = never>(
    ok?: ((v: Resultado) => R1 | PromiseLike<R1>) | null,
    err?: ((e: unknown) => R2 | PromiseLike<R2>) | null,
  ): PromiseLike<R1 | R2> {
    return Promise.resolve().then(() => this.executar()).then(ok, err);
  }
}

// ---- Storage fake: guarda os arquivos enviados como blobs em memória -------
const arquivos = new Map<string, Blob>();

function pdfDemo(): Blob {
  const bin = atob(PDF_DEMO_BASE64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: "application/pdf" });
}

const storage = {
  from(bucket: string) {
    return {
      async upload(path: string, file: Blob) {
        arquivos.set(`${bucket}/${path}`, file);
        return { data: { path }, error: null };
      },
      async remove(paths: string[]) {
        paths.forEach((p) => arquivos.delete(`${bucket}/${p}`));
        return { data: [], error: null };
      },
      // Imita a URL assinada (que no Supabase real expira em N segundos).
      async createSignedUrl(path: string) {
        const blob = arquivos.get(`${bucket}/${path}`) ?? pdfDemo();
        return { data: { signedUrl: URL.createObjectURL(blob) }, error: null };
      },
    };
  },
};

// ---- Auth fake: sempre logado como o usuário de demonstração ---------------
const sessao = {
  access_token: "demo-token",
  user: { id: seedUsuario.id, email: seedUsuario.email },
};

const auth = {
  async getSession() { return { data: { session: sessao }, error: null }; },
  onAuthStateChange() {
    return { data: { subscription: { unsubscribe() {} } } };
  },
  async signInWithPassword() { return { data: { session: sessao }, error: null }; },
  async signOut() { return { error: null }; },
};

export const mockSupabase = {
  from: (tabela: string) => new Consulta(tabela),
  // RPCs: só a do link público tem comportamento (devolve uma "foto" mínima do
  // kickoff, como a função SQL real faria); as demais são no-op.
  rpc: async (nome?: string, args?: { p_token?: string }): Promise<Resultado> => {
    if (nome === "get_shared_kickoff") {
      const link = (db.shared_links ?? []).find((l) => l.token === args?.p_token && l.ativo);
      const k = link && (db.kickoffs ?? []).find((r) => r.id === link.kickoff_id);
      if (!k) return { data: null, error: null };
      const pf = (k.ponto_focal ?? {}) as { nome?: string; cargo?: string };
      return {
        data: {
          cliente_nome: k.cliente_nome,
          modulos: k.modulos,
          customizacoes: k.customizacoes ?? null,
          cronograma: k.cronograma ?? null,
          ordem_blocos: k.ordem_blocos,
          data_inicio: k.data_inicio,
          importa_planilhas: k.importa_planilhas,
          validacoes_separadas: k.validacoes_separadas,
          primeiro_sucesso_cliente: k.primeiro_sucesso_cliente ?? null,
          etapas_concluidas: k.etapas_concluidas,
          ponto_focal_nome: pf.nome ?? null,
          ponto_focal_cargo: pf.cargo ?? null,
          multiplicador_nome: null,
          multiplicador_cargo: null,
          gravacoes: k.gravacoes ?? [],
          resumo_cliente: k.resumo_cliente ?? null,
          etapas_ocultas: k.etapas_ocultas ?? [],
          levantamento: k.levantamento,
          levantamento_contexto: {
            regime_fiscal: k.regime_fiscal,
            emite_sped: k.emite_sped ?? false,
            tem_integracoes: k.tem_integracoes ?? false,
            tipos_nota_fiscal: k.tipos_nota_fiscal ?? [],
          },
        },
        error: null,
      };
    }
    return { data: null, error: null };
  },
  // Edge functions e realtime: no-ops no modo demo.
  functions: { invoke: async () => ({ data: null, error: null }) },
  channel() {
    const canal = { on: () => canal, subscribe: () => canal };
    return canal;
  },
  removeChannel: async () => "ok",
  auth,
  storage,
};
