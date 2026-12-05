import { useState } from "react";
import type { ReactNode } from "react";
import type {
  Contato,
  DadosCliente,
  UseKickoff,
  UsuarioParticipante,
} from "../hooks/useKickoff";
import { ListaCNPJ } from "./ListaCNPJ";
import { SimNao } from "./SimNao";

interface Props {
  hook: UseKickoff;
}

const REGIMES = [
  "Simples Nacional",
  "Simples Nacional – Excesso de Sublimite",
  "Lucro Presumido",
  "Regime Normal",
  "MEI",
];
const MODULOS: { id: string; label: string; cor: string; icone: string; descricao: string }[] = [
  { id: "vendas", label: "Vendas", cor: "#0426a1", icone: "🛒", descricao: "Pedidos, orçamentos e faturamento" },
  { id: "producao", label: "Produção", cor: "#7c3aed", icone: "🏭", descricao: "OPs, BOM, apontamentos e Kanban" },
  { id: "compras", label: "Compras", cor: "#0891b2", icone: "📦", descricao: "Pedidos de compra e entrada de NF-e" },
  { id: "financeiro", label: "Financeiro", cor: "#059669", icone: "💵", descricao: "Contas, conciliação e DRE" },
];

// Mesma linguagem visual do levantamento em modo Apresentação: cards grandes, bordas
// de 2px, cantos arredondados, foco visível e caixas que funcionam no modo escuro.
const FOCO =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900";
const campoCls = `w-full rounded-xl border-2 border-slate-300 bg-blue-50/70 focus:bg-white dark:bg-slate-800 dark:text-white px-4 py-2.5 text-base placeholder:text-brand-muted/70 focus:border-brand-primary ${FOCO}`;
const campoMenorCls = `w-full rounded-lg border-2 border-slate-300 bg-blue-50/70 focus:bg-white dark:bg-slate-800 dark:text-white px-3 py-2 text-sm placeholder:text-brand-muted/70 focus:border-brand-primary ${FOCO}`;
const caixaCls = "rounded-2xl border-2 border-brand-border bg-slate-100/60 dark:bg-white/[0.03]";

const SECOES_NAV = [
  ["cliente", "🏢", "Cliente"],
  ["contexto", "🎯", "Contexto"],
  ["fiscal", "🧾", "Fiscal e sistema"],
  ["modulos", "🧩", "Módulos e prazos"],
  ["pessoas", "👥", "Pessoas"],
  ["reuniao", "📝", "Reunião e notas"],
] as const;
const TIPOS_NF = ["NF-e", "NFS-e", "NFC-e"];

const preenchido = (t: string | null | undefined) => !!(t ?? "").trim();

// Seção do formulário: card recolhível com âncora para a navegação do topo.
function Secao({
  id,
  icone,
  titulo,
  resumo,
  children,
  defaultOpen = true,
}: {
  id: string;
  icone: string;
  titulo: string;
  resumo?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const numero = SECOES_NAV.findIndex(([sid]) => sid === id) + 1;
  return (
    <section
      id={`kf-${id}`}
      className="scroll-mt-24 rounded-3xl border border-white/40 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-xl shadow-card overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`w-full flex items-center gap-4 px-5 md:px-6 py-5 text-left rounded-3xl ${FOCO}`}
      >
        <span
          className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white inline-flex items-center justify-center text-2xl shadow-md"
          aria-hidden="true"
        >
          {icone}
        </span>
        <span className="flex-1 min-w-0">
          {numero > 0 && (
            <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-brand-muted tabular-nums">
              {numero} de {SECOES_NAV.length}
            </span>
          )}
          <span className="block text-xl md:text-2xl font-extrabold leading-tight text-slate-900 dark:text-white">
            {titulo}
          </span>
          {resumo && (
            <span className="block text-sm text-brand-muted truncate mt-0.5">{resumo}</span>
          )}
        </span>
        <span
          className={`shrink-0 w-9 h-9 rounded-xl border border-brand-border inline-flex items-center justify-center text-brand-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>
      {open && (
        <div className="px-5 md:px-6 pb-6 pt-5 border-t border-brand-border/60 space-y-5">
          {children}
        </div>
      )}
    </section>
  );
}

/** Card interno com ícone e título, igual aos cards de pergunta da Apresentação. */
function Bloco({
  icone,
  titulo,
  dica,
  status,
  acao,
  children,
  className = "",
}: {
  icone: string;
  titulo: string;
  dica?: string;
  /** Selo à direita do título: verde quando preenchido. */
  status?: { ok: boolean; texto: string };
  acao?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`${caixaCls} p-5 flex flex-col gap-4 transition-colors ${
        status?.ok ? "border-emerald-300/70 dark:border-emerald-500/30" : ""
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <span
          className="w-11 h-11 shrink-0 rounded-xl bg-brand-primary/10 flex items-center justify-center text-2xl"
          aria-hidden="true"
        >
          {icone}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base md:text-lg font-bold leading-snug text-slate-900 dark:text-white">
              {titulo}
            </span>
            {status && (
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                  status.ok
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
                }`}
              >
                {status.ok ? "✓ " : ""}
                {status.texto}
              </span>
            )}
          </div>
          {dica && <p className="text-sm text-brand-muted m-0 mt-0.5">{dica}</p>}
        </div>
        {acao}
      </div>
      {children}
    </div>
  );
}

function Field({
  label,
  dica,
  children,
}: {
  label: string;
  dica?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
        {label}
      </span>
      {children}
      {dica && <span className="block text-xs text-brand-muted mt-1">{dica}</span>}
    </label>
  );
}

function ContatoFields({
  prefix,
  data,
  onChange,
}: {
  prefix: string;
  data: Contato;
  onChange: (c: keyof Contato, v: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Field label="Nome">
        <input
          type="text"
          value={data.nome}
          onChange={(e) => onChange("nome", e.target.value)}
          className={campoCls}
          aria-label={`${prefix} nome`}
        />
      </Field>
      <Field label="Cargo">
        <input
          type="text"
          value={data.cargo}
          onChange={(e) => onChange("cargo", e.target.value)}
          className={campoCls}
        />
      </Field>
      <Field label="Telefone">
        <input
          type="text"
          value={data.telefone}
          onChange={(e) => onChange("telefone", e.target.value)}
          className={campoCls}
        />
      </Field>
      <Field label="E-mail">
        <input
          type="email"
          value={data.email}
          onChange={(e) => onChange("email", e.target.value)}
          className={campoCls}
        />
      </Field>
    </div>
  );
}

function UsuariosParticipantes({
  lista,
  onChange,
}: {
  lista: UsuarioParticipante[];
  onChange: (l: UsuarioParticipante[]) => void;
}) {
  const atualizar = (
    i: number,
    campo: keyof Contato,
    valor: string,
  ) => {
    const novas = lista.map((u, j) =>
      j === i ? { ...u, [campo]: valor } : u,
    );
    onChange(novas);
  };
  const toggleModulo = (i: number, moduloId: string) => {
    const novas = lista.map((u, j) => {
      if (j !== i) return u;
      const has = u.modulos.includes(moduloId);
      return {
        ...u,
        modulos: has
          ? u.modulos.filter((m) => m !== moduloId)
          : [...u.modulos, moduloId],
      };
    });
    onChange(novas);
  };
  const limparModulos = (i: number) =>
    onChange(lista.map((u, j) => (j === i ? { ...u, modulos: [] } : u)));
  const adicionar = () =>
    onChange([
      ...lista,
      { nome: "", cargo: "", telefone: "", email: "", modulos: [] },
    ]);
  const remover = (i: number) => onChange(lista.filter((_, j) => j !== i));

  return (
    <div className="space-y-3">
      {lista.length === 0 && (
        <p className="text-sm text-brand-muted m-0 rounded-xl border-2 border-dashed border-brand-border px-4 py-4 text-center">
          Ninguém adicionado ainda. Inclua quem vai participar dos treinamentos.
        </p>
      )}
      {lista.map((u, i) => (
        <div
          key={i}
          className="rounded-xl border border-brand-border bg-slate-100/60 dark:bg-white/[0.02] p-4"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white">
              <span
                className="w-8 h-8 rounded-full bg-brand-primary/10 text-brand-primary dark:text-white inline-flex items-center justify-center text-xs font-extrabold tabular-nums"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              {u.nome.trim() || `Usuário ${i + 1}`}
            </span>
            <button
              type="button"
              onClick={() => remover(i)}
              className={`text-xs font-semibold text-brand-muted hover:text-red-500 rounded px-2 py-1 ${FOCO}`}
              aria-label={`Remover usuário ${i + 1}`}
            >
              Remover
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={u.nome}
              onChange={(e) => atualizar(i, "nome", e.target.value)}
              className={campoMenorCls}
              placeholder="Nome"
            />
            <input
              type="text"
              value={u.cargo}
              onChange={(e) => atualizar(i, "cargo", e.target.value)}
              className={campoMenorCls}
              placeholder="Cargo"
            />
            <input
              type="text"
              value={u.telefone}
              onChange={(e) => atualizar(i, "telefone", e.target.value)}
              className={campoMenorCls}
              placeholder="Telefone"
            />
            <input
              type="email"
              value={u.email}
              onChange={(e) => atualizar(i, "email", e.target.value)}
              className={campoMenorCls}
              placeholder="E-mail"
            />
          </div>
          <div className="mt-3">
            <span className="block text-xs font-semibold text-brand-muted mb-1.5">
              Módulos que vai participar
            </span>
            <div className="flex flex-wrap gap-2">
              {MODULOS.map((m) => {
                const checked = u.modulos.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 cursor-pointer text-xs font-semibold transition-colors ${
                      checked
                        ? "text-slate-900 dark:text-white"
                        : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-brand-primary/50"
                    }`}
                    style={checked ? { borderColor: m.cor, background: `${m.cor}1A` } : undefined}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleModulo(i, m.id)}
                      className="accent-brand-primary"
                    />
                    <span aria-hidden="true">{m.icone}</span>
                    {m.label}
                  </label>
                );
              })}
              <button
                type="button"
                onClick={() => limparModulos(i)}
                className={`px-3 py-1.5 rounded-full border-2 text-xs font-semibold ${FOCO} ${
                  u.modulos.length === 0
                    ? "border-brand-primary bg-brand-primary/10 text-brand-primary dark:text-white"
                    : "border-brand-border text-brand-muted hover:border-brand-primary/50"
                }`}
              >
                Nenhum
              </button>
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={adicionar}
        className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-brand-primary text-brand-primary dark:text-white text-sm font-bold hover:bg-brand-primary/10 ${FOCO}`}
      >
        + Adicionar usuário
      </button>
    </div>
  );
}

// Detecta se o valor salvo está no formato de data (yyyy-mm-dd).
function ehFormatoData(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v);
}

export function KickoffForm({ hook }: Props) {
  const {
    dadosCliente,
    updateCliente,
    updateContato,
    toggleModulo,
    toggleTipoNotaFiscal,
  } = hook;
  const d: DadosCliente = dadosCliente;

  const [mostrarNotas, setMostrarNotas] = useState(false);

  const preenchidos = [d.dores, d.desafios, d.primeiroSucessoCliente].filter(preenchido).length;
  const contatosOk = [d.pontoFocal?.nome, d.usuarioMultiplicador?.nome].filter(preenchido).length;

  return (
    <div className="space-y-5">
      {/* Navegação entre as seções */}
      <nav
        aria-label="Seções dos dados do cliente"
        className="sticky top-2 z-20 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/40 dark:border-white/10 bg-white/85 dark:bg-[#0b0f1f]/85 backdrop-blur-xl shadow-card p-1.5 print:hidden"
      >
        {SECOES_NAV.map(([sid, ic, rot]) => (
          <a
            key={sid}
            href={`#kf-${sid}`}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(`kf-${sid}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-brand-primary hover:text-white transition-colors ${FOCO}`}
          >
            <span aria-hidden="true">{ic}</span>
            {rot}
          </a>
        ))}
      </nav>

      <Secao id="cliente" icone="🏢" titulo="Dados do cliente" resumo={d.nome || "Nome e CNPJ"}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Bloco icone="🏷️" titulo="Nome do cliente *" dica="Razão social, como vai nos documentos">
            <input
              type="text"
              value={d.nome}
              onChange={(e) => updateCliente("nome", e.target.value)}
              className={campoCls}
              placeholder="Razão social"
              aria-label="Nome do cliente"
            />
          </Bloco>
          <Bloco icone="🧾" titulo="CNPJ(s)" dica="Um cliente pode ter mais de um CNPJ">
            <ListaCNPJ value={d.cnpj} onChange={(v) => updateCliente("cnpj", v)} />
          </Bloco>
        </div>
      </Secao>

      <Secao
        id="contexto"
        icone="🎯"
        titulo="Contexto do cliente"
        resumo={`${preenchidos} de 3 tópicos preenchidos`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Bloco
            icone="🩹"
            titulo="Dores"
            dica="O que mais incomoda hoje"
            status={{ ok: preenchido(d.dores), texto: preenchido(d.dores) ? "ok" : "a preencher" }}
          >
            <textarea
              value={d.dores}
              onChange={(e) => updateCliente("dores", e.target.value)}
              rows={6}
              className={campoCls}
              placeholder="O que está doendo hoje no dia-a-dia da empresa?"
              aria-label="Dores"
            />
          </Bloco>
          <Bloco
            icone="⛰️"
            titulo="Desafios"
            dica="O que precisa ser superado"
            status={{ ok: preenchido(d.desafios), texto: preenchido(d.desafios) ? "ok" : "a preencher" }}
          >
            <textarea
              value={d.desafios}
              onChange={(e) => updateCliente("desafios", e.target.value)}
              rows={6}
              className={campoCls}
              placeholder="Quais os principais desafios a serem superados?"
              aria-label="Desafios"
            />
          </Bloco>
          <Bloco
            icone="🏆"
            titulo="Primeiro sucesso"
            dica="A primeira vitória do cliente"
            status={{
              ok: preenchido(d.primeiroSucessoCliente),
              texto: preenchido(d.primeiroSucessoCliente) ? "ok" : "a preencher",
            }}
          >
            <textarea
              value={d.primeiroSucessoCliente}
              onChange={(e) =>
                updateCliente("primeiroSucessoCliente", e.target.value)
              }
              rows={6}
              className={campoCls}
              placeholder="Qual a primeira vitória que o cliente quer alcançar? (preencher marca a etapa final da régua automaticamente)"
              aria-label="Primeiro sucesso"
            />
          </Bloco>
        </div>
      </Secao>

      <Secao id="fiscal" icone="🧾" titulo="Fiscal e sistema" resumo={d.regimeFiscal || "Regime, notas, SPED, integrações"}>
        {hook.modeloNovo ? (
          <div className="flex items-start gap-3 rounded-2xl border-2 border-brand-primary/30 bg-brand-primary/5 px-4 py-3">
            <span className="text-xl" aria-hidden="true">💡</span>
            <p className="text-sm text-slate-700 dark:text-slate-200 m-0">
              Regime tributário, SPED, importação de dados, integrações e documentos
              fiscais agora são perguntas do <strong>Levantamento</strong>, logo abaixo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Bloco icone="🏛️" titulo="Regime fiscal">
              <select
                value={d.regimeFiscal}
                // Mesma regra do levantamento: Simples Nacional e MEI já marcam SPED "Não".
                onChange={(e) => hook.responder("0.2", e.target.value || undefined)}
                className={campoCls}
                aria-label="Regime fiscal"
              >
                <option value="">Selecione...</option>
                {REGIMES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Bloco>

            <Bloco icone="📄" titulo="Tipos de nota fiscal emitidos">
              <div className="flex gap-2 flex-wrap">
                {TIPOS_NF.map((t) => {
                  const checked = d.tiposNotaFiscal.includes(t);
                  return (
                    <label
                      key={t}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 cursor-pointer text-sm font-semibold transition-colors ${
                        checked
                          ? "border-brand-primary bg-brand-primary/10 text-slate-900 dark:text-white"
                          : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-brand-primary/50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTipoNotaFiscal(t)}
                        className="accent-brand-primary"
                      />
                      {t}
                    </label>
                  );
                })}
              </div>
            </Bloco>

            <Bloco icone="📚" titulo="Emite SPED?">
              <SimNao
                value={d.emiteSped}
                onChange={(v) => updateCliente("emiteSped", v)}
              />
            </Bloco>

            <Bloco icone="📥" titulo="Vai importar planilhas?">
              <SimNao
                value={d.importaPlanilhas}
                onChange={(v) => updateCliente("importaPlanilhas", v)}
                descricaoSim="Implementação leva 40 dias"
                descricaoNao="Implementação leva 20 dias"
              />
            </Bloco>

            <Bloco
              icone="🔌"
              titulo="Possui integrações?"
              className={d.temIntegracoes ? "md:col-span-2" : ""}
            >
              <SimNao
                value={d.temIntegracoes}
                onChange={(v) => updateCliente("temIntegracoes", v)}
              />
              {d.temIntegracoes && (
                <Field label="Quais integrações?">
                  <textarea
                    value={d.integracoes}
                    onChange={(e) => updateCliente("integracoes", e.target.value)}
                    rows={5}
                    className={campoCls}
                    placeholder="Descreva quais integrações o cliente possui"
                  />
                </Field>
              )}
            </Bloco>
          </div>
        )}

        <Bloco icone="🔁" titulo="Sistema anterior?" dica="De onde o cliente está vindo">
          <SimNao
            value={d.temSistemaAnterior}
            onChange={(v) => updateCliente("temSistemaAnterior", v)}
          />
          {d.temSistemaAnterior && (
            <Field label="Qual sistema anterior?">
              <input
                type="text"
                value={d.sistemaAnterior}
                onChange={(e) => updateCliente("sistemaAnterior", e.target.value)}
                className={campoCls}
                placeholder="Nome do sistema que o cliente usava"
              />
            </Field>
          )}
        </Bloco>
      </Secao>

      <Secao
        id="modulos"
        icone="🧩"
        titulo="Módulos e prazos"
        resumo={`${d.modulos.length} módulo(s) · ${d.numeroUsuarios || "?"} usuário(s)`}
      >
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <span className="text-base font-bold text-slate-900 dark:text-white">
              Módulos contratados
            </span>
            <span className="text-sm font-bold px-3 py-1 rounded-full bg-brand-primary/10 text-brand-primary dark:text-white tabular-nums">
              {d.modulos.length} de {MODULOS.length} contratados
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MODULOS.map((m) => {
              const checked = d.modulos.includes(m.id);
              return (
                <label
                  key={m.id}
                  className={`relative flex items-start gap-4 p-5 rounded-2xl border-2 cursor-pointer transition-all focus-within:ring-2 focus-within:ring-brand-primary ${
                    checked
                      ? "shadow-md -translate-y-0.5"
                      : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-white/[0.03] hover:border-brand-primary/40 hover:-translate-y-0.5"
                  }`}
                  style={checked ? { borderColor: m.cor, background: `${m.cor}12` } : undefined}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModulo(m.id)}
                    className="sr-only"
                  />
                  <span
                    className="w-12 h-12 shrink-0 rounded-2xl inline-flex items-center justify-center text-2xl"
                    style={{ background: checked ? m.cor : `${m.cor}1A` }}
                    aria-hidden
                  >
                    {m.icone}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span
                      className={`block text-lg font-extrabold ${checked ? "" : "text-slate-800 dark:text-white"}`}
                      style={{ color: checked ? m.cor : undefined }}
                    >
                      {m.label}
                    </span>
                    <span className="block text-sm text-brand-muted">{m.descricao}</span>
                    <span
                      className={`inline-block mt-2 text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                        checked ? "text-white" : "text-brand-muted border border-brand-border"
                      }`}
                      style={checked ? { background: m.cor } : undefined}
                    >
                      {checked ? "✓ Contratado" : "Não contratado"}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <Bloco icone="✅" titulo="Modo de validações" dica="Como as validações entram no cronograma">
          <SimNao
            value={d.validacoesSeparadas}
            onChange={(v) => updateCliente("validacoesSeparadas", v)}
            labelSim="Separadas por módulo"
            descricaoSim="Uma validação para cada módulo (Vendas, Produção, Compras, Financeiro)."
            labelNao="Agrupadas (padrão)"
            descricaoNao="Vendas + Produção juntas e Compras + Financeiro juntas."
          />
        </Bloco>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Bloco icone="🚀" titulo="Go Live pretendido" dica="Data para troca do sistema">
            <input
              type="date"
              value={ehFormatoData(d.goLivePretendido) ? d.goLivePretendido : ""}
              onChange={(e) => updateCliente("goLivePretendido", e.target.value)}
              className={campoCls}
              aria-label="Data de pretensão para troca do sistema (Go Live)"
            />
            {/* Registros antigos podiam ter texto livre; mostramos o valor salvo
                para não perder a informação até escolherem uma data. */}
            {d.goLivePretendido && !ehFormatoData(d.goLivePretendido) && (
              <p className="text-xs text-amber-700 dark:text-amber-300 m-0">
                Valor salvo anteriormente como texto: "{d.goLivePretendido}".
                Selecione uma data para substituir.
              </p>
            )}
          </Bloco>

          <Bloco icone="📅" titulo="Início do onboarding">
            <input
              type="date"
              value={d.dataInicio}
              onChange={(e) => updateCliente("dataInicio", e.target.value)}
              className={campoCls}
              aria-label="Data de início do onboarding"
            />
          </Bloco>

          <Bloco icone="👤" titulo="Número de usuários">
            <input
              type="number"
              min={1}
              value={d.numeroUsuarios}
              onChange={(e) =>
                updateCliente(
                  "numeroUsuarios",
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              className={campoCls}
              placeholder="Ex.: 12"
              aria-label="Número de usuários"
            />
          </Bloco>
        </div>
      </Secao>

      <Secao id="pessoas" icone="👥" titulo="Pessoas do projeto" resumo={`${contatosOk} de 2 contatos · ${d.usuariosParticipantes.length} participante(s)`}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Bloco
            icone="📌"
            titulo="Ponto focal"
            dica="Quem responde pelo projeto no cliente"
            status={{
              ok: preenchido(d.pontoFocal?.nome),
              texto: preenchido(d.pontoFocal?.nome) ? "ok" : "a preencher",
            }}
          >
            <ContatoFields
              prefix="Ponto Focal"
              data={d.pontoFocal}
              onChange={(c, v) => updateContato("pontoFocal", c, v)}
            />
          </Bloco>

          <Bloco
            icone="📣"
            titulo="Usuário multiplicador"
            dica="Quem aprende e repassa para o time"
            status={{
              ok: preenchido(d.usuarioMultiplicador?.nome),
              texto: preenchido(d.usuarioMultiplicador?.nome) ? "ok" : "a preencher",
            }}
          >
            <ContatoFields
              prefix="Usuário Multiplicador"
              data={d.usuarioMultiplicador}
              onChange={(c, v) => updateContato("usuarioMultiplicador", c, v)}
            />
          </Bloco>
        </div>

        <Bloco
          icone="👥"
          titulo="Usuários participantes"
          dica="Quem participa dos treinamentos e de quais módulos"
          status={{
            ok: d.usuariosParticipantes.length > 0,
            texto: `${d.usuariosParticipantes.length} na lista`,
          }}
        >
          <UsuariosParticipantes
            lista={d.usuariosParticipantes}
            onChange={(l) => updateCliente("usuariosParticipantes", l)}
          />
        </Bloco>
      </Secao>

      <Secao id="reuniao" icone="📝" titulo="Reunião e notas" resumo="Customizações, resumo, observações">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Bloco icone="🛠️" titulo="Customizações previstas">
            <textarea
              value={d.customizacoes}
              onChange={(e) => updateCliente("customizacoes", e.target.value)}
              rows={6}
              className={campoCls}
              placeholder="Descreva customizações combinadas"
              aria-label="Customizações previstas"
            />
          </Bloco>

          <Bloco icone="💬" titulo="Observação do kickoff">
            <textarea
              value={d.observacaoKickoff}
              onChange={(e) => updateCliente("observacaoKickoff", e.target.value)}
              rows={6}
              className={campoCls}
              placeholder="Observações gerais do kickoff"
              aria-label="Observação do kickoff"
            />
          </Bloco>
        </div>

        <Bloco icone="🗒️" titulo="Resumo da reunião / relatório" dica="Decisões, acordos e próximos passos">
          <textarea
            value={d.resumoReuniao}
            onChange={(e) => updateCliente("resumoReuniao", e.target.value)}
            rows={9}
            className={campoCls}
            placeholder="Decisões, acordos, próximos passos, observações da reunião"
            aria-label="Resumo da reunião"
          />
        </Bloco>

        <Bloco
          icone="🔒"
          titulo="Notas internas"
          dica="Não vão para os documentos exportados"
          acao={
            <button
              type="button"
              onClick={() => setMostrarNotas((v) => !v)}
              aria-expanded={mostrarNotas}
              className={`shrink-0 px-3 py-1.5 rounded-lg border-2 border-brand-border text-xs font-bold text-brand-primary dark:text-white hover:border-brand-primary ${FOCO}`}
            >
              {mostrarNotas ? "Ocultar" : "Mostrar"}
            </button>
          }
        >
          {mostrarNotas ? (
            <textarea
              value={d.notas}
              onChange={(e) => updateCliente("notas", e.target.value)}
              rows={5}
              className={campoCls}
              placeholder="Notas internas (não exportadas)"
              aria-label="Notas internas"
            />
          ) : (
            <p className="text-sm text-brand-muted m-0 italic">Notas ocultas.</p>
          )}
        </Bloco>
      </Secao>
    </div>
  );
}
