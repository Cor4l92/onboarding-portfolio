import type { ReactNode } from "react";
import type {
  Contato,
  DadosCliente,
  RegimePorCnpj,
  UseKickoff,
} from "../hooks/useKickoff";
import { maskCNPJ } from "../lib/format";
import { ListaCNPJ } from "./ListaCNPJ";
import { SimNao } from "./SimNao";
import { FOCO, caixaCls, campoCls, cardCls, opcaoCls, rotuloCls } from "./ui/estilos";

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
const TIPOS_NF = ["NF-e", "NFS-e", "NFC-e"];
const INTEGRACOES_NECESSARIAS = ["Bancária", "E-commerce / Marketplace"];
const MODULOS: { id: string; label: string; cor: string }[] = [
  { id: "vendas", label: "Vendas", cor: "#1565c0" },
  { id: "producao", label: "Produção", cor: "#bf360c" },
  { id: "compras", label: "Compras", cor: "#2e7d32" },
  { id: "financeiro", label: "Financeiro", cor: "#1b5e20" },
];

const SECOES_NAV = [
  ["identificacao", "🏢", "Empresa"],
  ["fiscal", "🧾", "Fiscal"],
  ["escopo", "🎯", "Escopo"],
  ["producao", "🏭", "Produção"],
  ["implementacao", "🗓️", "Implementação"],
  ["anotacoes", "📝", "Anotações"],
] as const;
type SecaoId = (typeof SECOES_NAV)[number][0];

/**
 * Campo com rótulo. Use `grupo` quando o conteúdo já tem rótulos próprios
 * (SimNao, chips, listas): evita <label> dentro de <label>.
 */
function Field({
  label,
  dica,
  grupo,
  children,
}: {
  label: string;
  dica?: string;
  grupo?: boolean;
  children: ReactNode;
}) {
  const conteudo = (
    <>
      <span className={rotuloCls}>{label}</span>
      {children}
      {dica && <span className="block text-xs text-brand-muted mt-1">{dica}</span>}
    </>
  );
  return grupo ? (
    <div role="group" aria-label={label} className="block">
      {conteudo}
    </div>
  ) : (
    <label className="block">{conteudo}</label>
  );
}

/** Seção do formulário: card de vidro numerado, mesmo cabeçalho do KickoffForm. */
function Secao({
  id,
  icone,
  titulo,
  resumo,
  children,
}: {
  id: SecaoId;
  icone: string;
  titulo: string;
  resumo?: ReactNode;
  children: ReactNode;
}) {
  const numero = SECOES_NAV.findIndex(([sid]) => sid === id) + 1;
  return (
    <section
      id={`hf-${id}`}
      aria-labelledby={`hf-${id}-titulo`}
      className={`scroll-mt-24 ${cardCls} rounded-3xl overflow-hidden`}
    >
      <header className="flex items-center gap-4 px-5 md:px-6 py-5">
        <span
          className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white inline-flex items-center justify-center text-2xl shadow-md"
          aria-hidden="true"
        >
          {icone}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-brand-muted tabular-nums">
            {numero} de {SECOES_NAV.length}
          </span>
          <h3
            id={`hf-${id}-titulo`}
            className="text-xl md:text-2xl font-extrabold leading-tight text-slate-900 dark:text-white m-0"
          >
            {titulo}
          </h3>
          {resumo && (
            <span className="block text-sm text-brand-muted truncate mt-0.5">{resumo}</span>
          )}
        </span>
      </header>
      <div className="px-5 md:px-6 pb-6 pt-5 border-t border-brand-border/60 space-y-5">
        {children}
      </div>
    </section>
  );
}

/** Caixa interna cinza suave para agrupar campos relacionados. */
function Caixa({
  titulo,
  icone,
  children,
}: {
  titulo?: string;
  icone?: string;
  children: ReactNode;
}) {
  return (
    <div className={`${caixaCls} p-4 md:p-5 space-y-4`}>
      {titulo && (
        <p className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white m-0">
          {icone && <span aria-hidden="true">{icone}</span>}
          {titulo}
        </p>
      )}
      {children}
    </div>
  );
}

/** Chip de múltipla escolha (tipos de NF, integrações). */
function Chip({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label
      className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border-2 cursor-pointer text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-brand-primary ${
        checked
          ? "border-brand-primary bg-blue-100 dark:bg-indigo-500/15 text-slate-900 dark:text-white"
          : `${opcaoCls} text-slate-700 dark:text-slate-200`
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="accent-brand-primary w-4 h-4"
      />
      {children}
      {checked && <span className="sr-only">(marcado)</span>}
    </label>
  );
}

const inputCls = campoCls;

function ListaLinhas({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const linhas = value.length ? value.split("\n") : [""];
  const atualizar = (novas: string[]) =>
    onChange(novas.filter((l, i) => l.trim() !== "" || i === 0).join("\n"));

  return (
    <div className="space-y-2">
      {linhas.map((linha, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            type="text"
            value={linha}
            onChange={(e) => {
              const novas = [...linhas];
              novas[i] = e.target.value;
              onChange(novas.join("\n"));
            }}
            className={inputCls}
            placeholder={placeholder}
          />
          {linhas.length > 1 && (
            <button
              type="button"
              onClick={() => atualizar(linhas.filter((_, j) => j !== i))}
              className={`shrink-0 w-11 h-11 rounded-xl border-2 border-brand-border bg-white/70 dark:bg-white/[0.03] text-lg text-brand-muted hover:border-red-400 hover:text-red-500 transition-colors ${FOCO}`}
              aria-label="Remover participante"
            >
              −
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...linhas, ""].join("\n"))}
        className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-sm font-semibold text-brand-primary dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-white/[0.06] transition-colors ${FOCO}`}
      >
        + Adicionar participante
      </button>
    </div>
  );
}

function ContatoFields({
  data,
  onChange,
}: {
  data: Contato;
  onChange: (c: keyof Contato, v: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="Nome">
        <input
          type="text"
          value={data.nome}
          onChange={(e) => onChange("nome", e.target.value)}
          className={inputCls}
        />
      </Field>
      <Field label="Cargo">
        <input
          type="text"
          value={data.cargo}
          onChange={(e) => onChange("cargo", e.target.value)}
          className={inputCls}
        />
      </Field>
      <Field label="Telefone">
        <input
          type="text"
          value={data.telefone}
          onChange={(e) => onChange("telefone", e.target.value)}
          className={inputCls}
        />
      </Field>
      <Field label="E-mail">
        <input
          type="email"
          value={data.email}
          onChange={(e) => onChange("email", e.target.value)}
          className={inputCls}
        />
      </Field>
    </div>
  );
}

export function HandoffForm({ hook }: Props) {
  const {
    dadosCliente,
    updateCliente,
    updateContato,
    updateHandoff,
    toggleModulo,
    toggleTipoNotaFiscal,
    toggleIntegracaoNecessaria,
  } = hook;
  const d: DadosCliente = dadosCliente;
  const h = d.handoff;
  const regimesPorCnpj = h.regimesPorCnpj ?? [];

  const extrairCnpjsCliente = (): string[] =>
    d.cnpj
      .split(/[,;\n]/)
      .map((c) => maskCNPJ(c.trim()))
      .filter(Boolean);

  const ativarMultiCnpj = () => {
    const cnpjs = extrairCnpjsCliente();
    const linhas: RegimePorCnpj[] =
      cnpjs.length >= 2
        ? cnpjs.map((cnpj, idx) => ({
            cnpj,
            regime: idx === 0 ? d.regimeFiscal : "",
          }))
        : [
            { cnpj: cnpjs[0] ?? "", regime: d.regimeFiscal },
            { cnpj: "", regime: "" },
          ];
    updateHandoff("regimesPorCnpj", linhas);
  };

  const atualizarRegimeCnpj = (
    indice: number,
    campo: keyof RegimePorCnpj,
    valor: string,
  ) => {
    const novas = regimesPorCnpj.map((item, i) =>
      i === indice ? { ...item, [campo]: valor } : item,
    );
    if (indice === 0 && campo === "regime") {
      hook.responder("0.2", valor || undefined);
    }
    updateHandoff("regimesPorCnpj", novas);
  };

  const adicionarRegimeCnpj = () => {
    const cnpjs = extrairCnpjsCliente();
    const jaUsados = new Set(
      regimesPorCnpj.map((r) => r.cnpj.trim()).filter(Boolean),
    );
    const proximoCnpj = cnpjs.find((c) => !jaUsados.has(c)) ?? "";
    updateHandoff("regimesPorCnpj", [
      ...regimesPorCnpj,
      { cnpj: proximoCnpj, regime: "" },
    ]);
  };

  const removerRegimeCnpj = (indice: number) => {
    const novas = regimesPorCnpj.filter((_, i) => i !== indice);
    if (indice === 0) {
      hook.responder("0.2", novas[0]?.regime || undefined);
    }
    updateHandoff("regimesPorCnpj", novas);
  };

  const desativarMultiCnpj = () => {
    const regimePrincipal = regimesPorCnpj[0]?.regime || d.regimeFiscal;
    hook.responder("0.2", regimePrincipal || undefined);
    updateHandoff("regimesPorCnpj", []);
  };

  const resumoFiscal = (() => {
    if (regimesPorCnpj.length > 1) {
      const preenchidos = regimesPorCnpj
        .map((r) => r.regime.trim())
        .filter(Boolean);
      return preenchidos.length > 0
        ? `${regimesPorCnpj.length} CNPJs: ${preenchidos.join(" / ")}`
        : `${regimesPorCnpj.length} CNPJs configurados`;
    }
    if (regimesPorCnpj.length === 1) {
      return (
        regimesPorCnpj[0].regime.trim() ||
        d.regimeFiscal ||
        "1 CNPJ configurado"
      );
    }
    return d.regimeFiscal || "Regime, SPED, notas e integrações";
  })();

  const contatosOk = [d.pontoFocal?.nome, d.usuarioMultiplicador?.nome].filter(
    (t) => !!(t ?? "").trim(),
  ).length;

  return (
    <div className="space-y-5">
      {/* Navegação entre as seções (mesma barra do KickoffForm) */}
      <nav
        aria-label="Seções do handoff"
        className="sticky top-2 z-20 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/40 dark:border-white/10 bg-white/85 dark:bg-[#0b0f1f]/85 backdrop-blur-xl shadow-card p-1.5 print:hidden"
      >
        {SECOES_NAV.map(([sid, ic, rot]) => (
          <a
            key={sid}
            href={`#hf-${sid}`}
            onClick={(e) => {
              e.preventDefault();
              document
                .getElementById(`hf-${sid}`)
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className={`shrink-0 inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-brand-primary hover:text-white transition-colors ${FOCO}`}
          >
            <span aria-hidden="true">{ic}</span>
            {rot}
          </a>
        ))}
      </nav>

      {/* Reunião de handoff */}
      <div className={`${cardCls} rounded-3xl p-5 md:p-6 space-y-4`}>
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold leading-tight text-slate-900 dark:text-white m-0">
            Formulário de Handoff
          </h2>
          <p className="text-sm text-brand-muted m-0 mt-1">
            Preencha antes da reunião de Kickoff. Os campos em comum já aparecem
            automaticamente na tela de Kickoff.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Participantes do Handoff" grupo>
            <ListaLinhas
              value={h.participantes}
              onChange={(v) => updateHandoff("participantes", v)}
              placeholder="Nome do participante"
            />
          </Field>
          <Field label="Data do Handoff">
            <input
              type="date"
              value={h.data}
              onChange={(e) => updateHandoff("data", e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
      </div>

      <Secao
        id="identificacao"
        icone="🏢"
        titulo="Identificação e dados da empresa"
        resumo={d.nome || "Nome, CNPJ e acessos"}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Nome da empresa *">
            <input
              type="text"
              value={d.nome}
              onChange={(e) => updateCliente("nome", e.target.value)}
              className={inputCls}
              placeholder="Razão social"
            />
          </Field>
          <Field label="Ramo de atividade">
            <input
              type="text"
              value={h.ramoAtividade}
              onChange={(e) => updateHandoff("ramoAtividade", e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
        <Field label="CNPJ(s) envolvidos" grupo>
          <ListaCNPJ
            value={d.cnpj}
            onChange={(v) => updateCliente("cnpj", v)}
          />
        </Field>
        <Caixa titulo="Usuários e acessos" icone="👥">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Quantidade de usuários">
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
                className={inputCls}
                placeholder="Ex.: 12"
              />
            </Field>
            <Field label="Múltiplos logins / licenças compartilhadas" grupo>
              <SimNao
                value={h.multiplosLogins}
                onChange={(v) => updateHandoff("multiplosLogins", v)}
              />
            </Field>
          </div>
          <Field label="Observações sobre acessos">
            <textarea
              value={h.obsAcessos}
              onChange={(e) => updateHandoff("obsAcessos", e.target.value)}
              rows={4}
              className={inputCls}
            />
          </Field>
        </Caixa>
      </Secao>

      <Secao
        id="fiscal"
        icone="🧾"
        titulo="Perfil fiscal e tributário"
        resumo={resumoFiscal}
      >
        {regimesPorCnpj.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Field label="Regime tributário">
                <select
                  value={d.regimeFiscal}
                  // Mesma regra do levantamento: Simples Nacional e MEI já marcam SPED "Não".
                  onChange={(e) =>
                    hook.responder("0.2", e.target.value || undefined)
                  }
                  className={inputCls}
                >
                  <option value="">Selecione...</option>
                  {REGIMES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
              <button
                type="button"
                onClick={ativarMultiCnpj}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-brand-primary dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-white/[0.06] transition-colors ${FOCO}`}
              >
                + Adicionar outro CNPJ com regime diferente
              </button>
            </div>
            <Field label="SPED (Fiscal / Contribuições)" grupo>
              <SimNao
                value={d.emiteSped}
                onChange={(v) => updateCliente("emiteSped", v)}
              />
            </Field>
          </div>
        ) : (
          <>
            <Caixa titulo="Regime tributário por CNPJ" icone="🏛️">
              <div className="space-y-3">
                {regimesPorCnpj.map((item, i) => (
                  <div
                    key={i}
                    className="flex flex-col sm:flex-row sm:items-end gap-2 sm:gap-3"
                  >
                    <div className="sm:w-56 shrink-0">
                      <Field label={i === 0 ? "CNPJ principal" : `CNPJ ${i + 1}`}>
                        <input
                          type="text"
                          value={item.cnpj}
                          onChange={(e) =>
                            atualizarRegimeCnpj(
                              i,
                              "cnpj",
                              maskCNPJ(e.target.value),
                            )
                          }
                          className={`${inputCls} font-mono`}
                          placeholder="00.000.000/0000-00"
                        />
                      </Field>
                    </div>
                    <div className="flex-1 min-w-0">
                      <Field
                        label={
                          i === 0
                            ? "Regime tributário (principal)"
                            : "Regime tributário"
                        }
                      >
                        <select
                          value={item.regime}
                          onChange={(e) =>
                            atualizarRegimeCnpj(i, "regime", e.target.value)
                          }
                          className={inputCls}
                        >
                          <option value="">Selecione...</option>
                          {REGIMES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    {regimesPorCnpj.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removerRegimeCnpj(i)}
                        className={`self-end sm:self-auto shrink-0 w-11 h-11 rounded-xl border-2 border-brand-border bg-white/70 dark:bg-white/[0.03] text-lg text-brand-muted hover:border-red-400 hover:text-red-500 transition-colors ${FOCO}`}
                        aria-label={`Remover CNPJ ${i + 1}`}
                        title="Remover CNPJ"
                      >
                        −
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={adicionarRegimeCnpj}
                  className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-sm font-semibold text-brand-primary dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-white/[0.06] transition-colors ${FOCO}`}
                >
                  + Adicionar CNPJ
                </button>
                <button
                  type="button"
                  onClick={desativarMultiCnpj}
                  className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-brand-muted hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.06] transition-colors ${FOCO}`}
                >
                  Usar regime único
                </button>
              </div>
            </Caixa>
            <Field label="SPED (Fiscal / Contribuições)" grupo>
              <SimNao
                value={d.emiteSped}
                onChange={(v) => updateCliente("emiteSped", v)}
              />
            </Field>
          </>
        )}
        <Field label="Tipos de nota fiscal" grupo>
          <div className="flex gap-2 flex-wrap">
            {TIPOS_NF.map((t) => (
              <Chip
                key={t}
                checked={d.tiposNotaFiscal.includes(t)}
                onChange={() => toggleTipoNotaFiscal(t)}
              >
                {t}
              </Chip>
            ))}
          </div>
        </Field>
        <Caixa titulo="Integrações" icone="🔌">
          <Field label="Integrações necessárias" grupo>
            <SimNao
              value={d.temIntegracoes}
              onChange={(v) => {
                updateCliente("temIntegracoes", v);
                if (!v) {
                  updateHandoff("integracoesNecessarias", []);
                  updateCliente("integracoes", "");
                }
              }}
              labelNao="Não vai ter integrações"
            />
          </Field>
          {d.temIntegracoes && (
            <>
              <Field label="Quais tipos de integração?" grupo>
                <div className="flex gap-2 flex-wrap">
                  {INTEGRACOES_NECESSARIAS.map((t) => (
                    <Chip
                      key={t}
                      checked={h.integracoesNecessarias.includes(t)}
                      onChange={() => toggleIntegracaoNecessaria(t)}
                    >
                      {t}
                    </Chip>
                  ))}
                </div>
              </Field>
              <Field label="Outras integrações">
                <textarea
                  value={d.integracoes}
                  onChange={(e) => updateCliente("integracoes", e.target.value)}
                  rows={4}
                  className={inputCls}
                  placeholder="Descreva outras integrações necessárias"
                />
              </Field>
            </>
          )}
        </Caixa>
        <Field label="Observações fiscais e tributárias">
          <textarea
            value={h.obsFiscal}
            onChange={(e) => updateHandoff("obsFiscal", e.target.value)}
            rows={4}
            className={inputCls}
            placeholder="Particularidades fiscais entre CNPJs, benefícios, substituição tributária, exceções, etc."
          />
        </Field>
      </Secao>

      <Secao
        id="escopo"
        icone="🎯"
        titulo="Diagnóstico e escopo"
        resumo={`${d.modulos.length} de ${MODULOS.length} módulo(s) selecionado(s)`}
      >
        <Field label="Principal dor (o que motivou a contratação?)">
          <textarea
            value={d.dores}
            onChange={(e) => updateCliente("dores", e.target.value)}
            rows={7}
            className={inputCls}
          />
        </Field>
        <Field label="Módulos que vão usar" grupo>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MODULOS.map((m) => {
              const checked = d.modulos.includes(m.id);
              return (
                <label
                  key={m.id}
                  className={`flex items-center gap-3 min-h-[56px] px-4 py-3 rounded-2xl border-2 cursor-pointer transition-all focus-within:ring-2 focus-within:ring-brand-primary ${
                    checked ? "shadow-sm" : opcaoCls
                  }`}
                  style={checked ? { borderColor: m.cor, background: `${m.cor}14` } : undefined}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModulo(m.id)}
                    className="accent-brand-primary w-4 h-4"
                  />
                  <span
                    className="inline-block w-3 h-3 rounded-full shrink-0"
                    style={{ background: m.cor }}
                    aria-hidden="true"
                  />
                  <span
                    className={`flex-1 text-base font-bold ${checked ? "" : "text-slate-800 dark:text-white"}`}
                    style={checked ? { color: m.cor } : undefined}
                  >
                    {m.label}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                      checked ? "text-white" : "text-brand-muted border border-brand-border"
                    }`}
                    style={checked ? { background: m.cor } : undefined}
                  >
                    {checked ? "✓ Vai usar" : "Não"}
                  </span>
                </label>
              );
            })}
          </div>
        </Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Funcionalidades que NÃO serão usadas">
            <textarea
              value={h.funcionalidadesNaoUsadas}
              onChange={(e) =>
                updateHandoff("funcionalidadesNaoUsadas", e.target.value)
              }
              rows={6}
              className={inputCls}
            />
          </Field>
          <Field label="Funcionalidade específica solicitada">
            <textarea
              value={h.funcionalidadeEspecifica}
              onChange={(e) =>
                updateHandoff("funcionalidadeEspecifica", e.target.value)
              }
              rows={6}
              className={inputCls}
            />
          </Field>
        </div>
        <Caixa titulo="Sistema anterior e importação" icone="🔁">
          <Field label="Já utiliza sistema anterior?" grupo>
            <SimNao
              value={d.temSistemaAnterior}
              onChange={(v) => updateCliente("temSistemaAnterior", v)}
            />
          </Field>
          {d.temSistemaAnterior && (
            <Field label="Qual sistema?">
              <input
                type="text"
                value={d.sistemaAnterior}
                onChange={(e) => updateCliente("sistemaAnterior", e.target.value)}
                className={inputCls}
                placeholder="Qual sistema o cliente usava?"
              />
            </Field>
          )}
          <Field label="Origem dos dados para importação">
            <textarea
              value={h.origemDadosImportacao}
              onChange={(e) =>
                updateHandoff("origemDadosImportacao", e.target.value)
              }
              rows={4}
              className={inputCls}
              placeholder="De onde virão os dados (planilhas, sistema legado, etc.)"
            />
          </Field>
        </Caixa>
      </Secao>

      <Secao
        id="producao"
        icone="🏭"
        titulo="Produção e estrutura"
        resumo={h.tipoProducao || "Se aplicável"}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Tipo de produção">
            <select
              value={h.tipoProducao}
              onChange={(e) => updateHandoff("tipoProducao", e.target.value)}
              className={inputCls}
            >
              <option value="">Selecione...</option>
              <option value="Sob Demanda">Sob Demanda</option>
              <option value="Para Estoque">Para Estoque</option>
              <option value="Ambos">Ambos</option>
              <option value="Não utiliza">Não utiliza</option>
              <option value="Verificar durante Kickoff">
                Verificar durante Kickoff
              </option>
            </select>
          </Field>
          <Field label="Complexidade das composições">
            <select
              value={h.complexidadeComposicoes}
              onChange={(e) =>
                updateHandoff("complexidadeComposicoes", e.target.value)
              }
              className={inputCls}
            >
              <option value="">Selecione...</option>
              <option value="Simples">Simples</option>
              <option value="Complexa">Complexa</option>
              <option value="Não utiliza">Não utiliza</option>
            </select>
          </Field>
        </div>
        <Caixa titulo="Controles de produção" icone="⚙️">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Grades de produto (variações)" grupo>
              <SimNao
                value={h.gradesProduto}
                onChange={(v) => updateHandoff("gradesProduto", v)}
              />
            </Field>
            <Field label="Roteiro de produção (etapas)" grupo>
              <SimNao
                value={h.roteiroProducao}
                onChange={(v) => updateHandoff("roteiroProducao", v)}
              />
            </Field>
            <Field label="Controle de lote / rastreabilidade" grupo>
              <SimNao
                value={h.controleLote}
                onChange={(v) => updateHandoff("controleLote", v)}
              />
            </Field>
            <Field label="Controle de série" grupo>
              <SimNao
                value={h.controleSerie}
                onChange={(v) => updateHandoff("controleSerie", v)}
              />
            </Field>
          </div>
        </Caixa>
        <Field label="Observações de produção">
          <textarea
            value={h.obsProducao}
            onChange={(e) => updateHandoff("obsProducao", e.target.value)}
            rows={6}
            className={inputCls}
          />
        </Field>
      </Secao>

      <Secao
        id="implementacao"
        icone="🗓️"
        titulo="Implementação e cronograma"
        resumo={`${contatosOk} de 2 contatos preenchidos`}
      >
        <Field label="Perfil do cliente (formato do onboarding)" grupo>
          <SimNao
            value={
              d.levantamento.respostas["0.1"] === "concentrado"
                ? true
                : d.levantamento.respostas["0.1"] === "segmentado"
                  ? false
                  : null
            }
            onChange={(v) =>
              hook.responder("0.1", v ? "concentrado" : "segmentado")
            }
            onLimpar={() => hook.responder("0.1", undefined)}
            labelSim="Concentrado"
            descricaoSim="Formato enxuto: um multiplicador acompanha todos os módulos"
            labelNao="Segmentado"
            descricaoNao="Formato por área: um responsável por trecho"
          />
        </Field>
        <Caixa titulo="Ponto focal / decisor" icone="⭐">
          <ContatoFields
            data={d.pontoFocal}
            onChange={(c, v) => updateContato("pontoFocal", c, v)}
          />
        </Caixa>
        <Caixa titulo="Multiplicador (quem treinará a equipe)" icone="🎓">
          <ContatoFields
            data={d.usuarioMultiplicador}
            onChange={(c, v) => updateContato("usuarioMultiplicador", c, v)}
          />
        </Caixa>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Já possuem acesso ao ambiente do ERP?" grupo>
            <SimNao
              value={h.acessoAmbiente}
              onChange={(v) => updateHandoff("acessoAmbiente", v)}
            />
          </Field>
          <Field label="Primeira reunião (Kickoff) agendada no calendário" grupo>
            <SimNao
              value={h.kickoffAgendado}
              onChange={(v) => updateHandoff("kickoffAgendado", v)}
            />
          </Field>
        </div>
      </Secao>

      <Secao
        id="anotacoes"
        icone="📝"
        titulo="Anotações estratégicas do analista"
        resumo="Vão para as notas do Kickoff ao avançar"
      >
        <Field label="Pontos de atenção, riscos identificados, observações gerais">
          <textarea
            value={h.anotacoesEstrategicas}
            onChange={(e) =>
              updateHandoff("anotacoesEstrategicas", e.target.value)
            }
            rows={10}
            className={inputCls}
          />
        </Field>
      </Secao>
    </div>
  );
}
