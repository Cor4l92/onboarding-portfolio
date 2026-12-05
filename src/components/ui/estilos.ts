// Classes compartilhadas do padrão visual do Kickoff Apresentação (out/2026).
// Tema claro: campos em azul bem suave (branco só no foco) e caixas internas em
// cinza claro, para dar hierarquia sobre o fundo branco. O modo escuro continua
// vindo das classes dark: e dos overrides globais do index.css.

export const FOCO =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900";

const FOCO_CAMPO =
  "focus:outline-none focus:bg-white focus:border-brand-primary focus:ring-2 focus:ring-[#2d7dd2]/25";

/** Campo padrão (input, select, textarea) em formulários. */
export const campoCls = `w-full rounded-xl border-2 border-slate-300 bg-blue-50/70 dark:bg-slate-800 dark:text-white px-4 py-2.5 text-base placeholder:text-brand-muted/70 ${FOCO_CAMPO}`;

/** Campo compacto (tabelas, listas, filtros). */
export const campoMenorCls = `w-full rounded-lg border border-slate-300 bg-blue-50/70 dark:bg-slate-800 dark:text-white px-3 py-2 text-sm placeholder:text-brand-muted/70 ${FOCO_CAMPO}`;

/** Filtro/seletor em linha (sem largura total). */
export const campoFiltroCls = `rounded-lg border border-slate-300 bg-blue-50/70 dark:bg-slate-800 dark:text-white px-3 py-2 text-sm font-medium text-brand-primary ${FOCO_CAMPO}`;

/** Rótulo de campo. */
export const rotuloCls = "block text-xs font-bold uppercase tracking-wide text-brand-muted mb-1.5";

/** Caixa interna (dentro de um card): cinza suave no claro. */
export const caixaCls = "rounded-2xl border border-brand-border bg-slate-100/60 dark:bg-white/[0.03]";

/** Card principal de vidro (nível de seção). */
export const cardCls =
  "rounded-2xl border border-white/40 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-xl shadow-card";

/** Opção clicável não marcada (chip, card de escolha). */
export const opcaoCls =
  "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-white/[0.03] hover:border-brand-primary/50";

/** Botão principal (ação de salvar/confirmar). */
export const botaoPrimarioCls = `inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-primary text-white shadow-sm hover:bg-brand-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${FOCO}`;

/** Botão secundário (contorno). */
export const botaoSecundarioCls = `inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold border-2 border-brand-border bg-white/70 dark:bg-white/[0.03] text-brand-primary dark:text-white hover:border-brand-primary hover:bg-blue-50 dark:hover:bg-white/[0.06] transition-colors disabled:opacity-50 ${FOCO}`;


/** Botão de avanço no fluxo (ex.: "Avançar para Kickoff"): mesmo formato do principal, azul secundário. */
export const botaoAvancarCls = `inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-secondary text-white shadow-sm hover:bg-brand-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${FOCO}`;
