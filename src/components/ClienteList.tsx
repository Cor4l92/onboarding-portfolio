import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { KickoffRow, UseKickoff } from "../hooks/useKickoff";
import { supabase } from "../lib/supabase";
import {
  FASES_KANBAN,
  FASE_LABEL,
  percentualCliente,
} from "../lib/fases";
import {
  exportarHistoricoCSV,
  exportarHistoricoPDF,
  type LinhaHistorico,
} from "../lib/historicoExport";
import { useKanbanScroll } from "../hooks/useKanbanScroll";
import { BotoesRolarKanban } from "./BotoesRolarKanban";
import { EmptyState } from "./ui/SectionCard";
import { botaoPrimarioCls, botaoSecundarioCls } from "./ui/estilos";

interface Props {
  hook: UseKickoff;
  readOnly?: boolean;
}

const MODULO_CORES: Record<string, string> = {
  vendas: "#1565c0",
  producao: "#bf360c",
  compras: "#2e7d32",
  financeiro: "#1b5e20",
};

function fmtDataISO(iso: string | null): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

function montarLinhaHistorico(r: KickoffRow): LinhaHistorico {
  const modulos = (r.modulos ?? [])
    .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
    .join(", ");
  return {
    cliente: r.cliente_nome ?? "—",
    fase: FASE_LABEL[r.fase_pipe ?? "kickoff"] ?? (r.fase_pipe ?? "—"),
    percentual: percentualCliente(r),
    modulos: modulos || "—",
    dataInicio: fmtDataISO(r.data_inicio),
    goLive: fmtDataISO(r.go_live_pretendido),
    criadoEm: r.criado_em
      ? new Date(r.criado_em).toLocaleDateString("pt-BR")
      : "—",
  };
}

// O botão "1º Sucesso" só faz sentido a partir da fase de Primeiro Sucesso.
const FASES_MOSTRA_1SUCESSO = new Set([
  "primeiro-sucesso",
  "primeiro-sucesso-alcancado",
]);

async function gerarOuBuscarLink(kickoffId: string): Promise<string | null> {
  const { data: existente } = await supabase
    .from("shared_links")
    .select("token, ativo")
    .eq("kickoff_id", kickoffId)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existente?.ativo && existente.token) {
    return existente.token as string;
  }

  const { data: novo, error } = await supabase
    .from("shared_links")
    .insert({ kickoff_id: kickoffId, ativo: true })
    .select("token")
    .single();

  if (error || !novo) return null;
  return novo.token as string;
}

function ProgressBar({ pct }: { pct: number }) {
  const cor = pct === 100 ? "#22c55e" : pct > 50 ? "#3b82f6" : pct > 0 ? "#f59e0b" : "#e5e7eb";
  return (
    <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${Math.max(pct, 3)}%`, backgroundColor: cor }}
      />
    </div>
  );
}

export function ClienteList({ hook, readOnly = false }: Props) {
  const [rows, setRows] = useState<KickoffRow[]>([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [viewMode, setViewMode] = useState<"kanban" | "lista">("kanban");
  const [faseAtiva, setFaseAtiva] = useState<string | null>(null);
  const [compartilhandoId, setCompartilhandoId] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const copiadoTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const { kanbanRef, scrollEdge, atualizarEdges, iniciarScroll, pararScroll, saltar } = useKanbanScroll();

  useEffect(() => {
    if (viewMode !== "kanban") return;
    const t = setTimeout(atualizarEdges, 100);
    return () => {
      clearTimeout(t);
      pararScroll();
    };
  }, [viewMode, rows, faseAtiva, atualizarEdges, pararScroll]);

  // Força o sync com o CRM (edge function de sincronização com o CRM) e depois relê a tabela.
  const recarregar = async () => {
    setSincronizando(true);
    try {
      const { error } = await supabase.functions.invoke("crm-sync");
      if (error) throw error;
    } catch {
      hook.setToast({
        msg: "Não foi possível sincronizar com o CRM agora — mostrando os dados atuais.",
        tipo: "erro",
      });
    }
    setCarregando(true);
    const list = await hook.listar();
    setRows(list);
    setCarregando(false);
    setSincronizando(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const list = await hook.listar();
      if (!cancelled) {
        setRows(list);
        setCarregando(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Realtime: mudanças vindas do CRM (via sincronização) refletem na tela sem refresh
  useEffect(() => {
    const channel = supabase
      .channel("kickoffs-sync")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "kickoffs" },
        (payload) => {
          const novo = payload.new as KickoffRow;
          setRows((prev) =>
            prev.map((r) => (r.id === novo.id ? { ...r, ...novo } : r)),
          );
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.cliente_nome?.toLowerCase().includes(q));
  }, [rows, busca]);

  // Contagem por fase
  const contagemPorFase = useMemo(() => {
    const contagem: Record<string, number> = {};
    FASES_KANBAN.forEach((f) => { contagem[f.id] = 0; });
    filtradas.forEach((r) => {
      const fase = r.fase_pipe ?? "kickoff";
      if (contagem[fase] !== undefined) {
        contagem[fase]++;
      } else {
        contagem["kickoff"]++;
      }
    });
    return contagem;
  }, [filtradas]);

  // Clientes agrupados por fase
  const clientesPorColuna = useMemo(() => {
    const grupos: Record<string, KickoffRow[]> = {};
    FASES_KANBAN.forEach((f) => { grupos[f.id] = []; });

    filtradas.forEach((r) => {
      const fase = r.fase_pipe ?? "kickoff";
      if (grupos[fase]) {
        grupos[fase].push(r);
      } else {
        grupos["kickoff"].push(r);
      }
    });

    return grupos;
  }, [filtradas]);

  // Fases visíveis (filtro por aba)
  const fasesVisiveis = useMemo(() => {
    if (faseAtiva) return FASES_KANBAN.filter((f) => f.id === faseAtiva);
    return FASES_KANBAN.filter((f) => (clientesPorColuna[f.id]?.length ?? 0) > 0);
  }, [faseAtiva, clientesPorColuna]);

  const excluir = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir kickoff de ${nome}?`)) return;
    const ok = await hook.excluir(id);
    if (ok) setRows((r) => r.filter((x) => x.id !== id));
  };

  const compartilhar = async (id: string) => {
    setCompartilhandoId(id);
    try {
      const token = await gerarOuBuscarLink(id);
      if (!token) {
        hook.setToast({ msg: "Não foi possível gerar o link.", tipo: "erro" });
        return;
      }
      const url = `${window.location.origin}/view/${token}`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        hook.setToast({ msg: "Não foi possível copiar — permissão de área de transferência negada.", tipo: "erro" });
        return;
      }
      if (copiadoTimerRef.current) clearTimeout(copiadoTimerRef.current);
      setCopiadoId(id);
      hook.setToast({ msg: "Link copiado para o clipboard.", tipo: "ok" });
      copiadoTimerRef.current = setTimeout(() => setCopiadoId(null), 2500);
    } catch {
      hook.setToast({ msg: "Erro ao gerar link de compartilhamento.", tipo: "erro" });
    } finally {
      setCompartilhandoId(null);
    }
  };

  const handleMudarFase = async (id: string, novaFase: string) => {
    try {
      const { error } = await supabase
        .from("kickoffs")
        .update({
          fase_pipe: novaFase,
          atualizado_em: new Date().toISOString()
        })
        .eq("id", id);
      if (error) throw error;
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, fase_pipe: novaFase } : r))
      );
      hook.setToast({ msg: "Fase do pipeline atualizada.", tipo: "ok" });
    } catch (err) {
      hook.setToast({
        msg: err instanceof Error ? err.message : "Erro ao atualizar fase.",
        tipo: "erro"
      });
    }
  };

  // ─── Summary stats ───
  const totalClientes = filtradas.length;
  const emAndamento = filtradas.filter((r) => {
    const f = r.fase_pipe ?? "kickoff";
    return !["primeiro-sucesso", "churn", "em-pausa"].includes(f);
  }).length;
  const concluidos = filtradas.filter((r) => r.fase_pipe === "primeiro-sucesso").length;

  return (
    <div>
      {/* ─── Summary Cards ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl p-4 shadow-card hover:shadow-cardHover hover:-translate-y-0.5 transition-all">
          <div className="text-xs font-semibold text-brand-muted uppercase tracking-wide">Total Clientes</div>
          <div className="text-3xl font-bold text-brand-primary mt-1">{totalClientes}</div>
        </div>
        <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl p-4 shadow-card hover:shadow-cardHover hover:-translate-y-0.5 transition-all">
          <div className="text-xs font-semibold text-brand-muted uppercase tracking-wide">Em Andamento</div>
          <div className="text-3xl font-bold text-blue-600 mt-1">{emAndamento}</div>
        </div>
        <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl p-4 shadow-card hover:shadow-cardHover hover:-translate-y-0.5 transition-all">
          <div className="text-xs font-semibold text-brand-muted uppercase tracking-wide">1° Sucesso</div>
          <div className="text-3xl font-bold text-green-600 mt-1">{concluidos}</div>
        </div>
        <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl p-4 shadow-card hover:shadow-cardHover hover:-translate-y-0.5 transition-all">
          <div className="text-xs font-semibold text-brand-muted uppercase tracking-wide">Fases Ativas</div>
          <div className="text-3xl font-bold text-purple-600 mt-1">
            {FASES_KANBAN.filter((f) => (contagemPorFase[f.id] ?? 0) > 0).length}
          </div>
        </div>
      </div>

      {/* ─── Controls Bar ─── */}
      <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 mb-5 flex items-center justify-between gap-3 flex-wrap bg-white dark:bg-slate-900 border-b border-brand-border shadow-md">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome do cliente..."
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary max-w-sm shadow-sm bg-blue-50/70 text-sm focus:bg-white dark:bg-slate-800"
        />
        
        <div className="flex items-center gap-3">
          <div className="flex bg-white border border-brand-border rounded-lg p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === "kanban"
                  ? "bg-brand-primary text-white shadow-sm"
                  : "text-brand-muted hover:text-brand-primary"
              }`}
            >
              ▦ Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("lista")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === "lista"
                  ? "bg-brand-primary text-white shadow-sm"
                  : "text-brand-muted hover:text-brand-primary"
              }`}
            >
              ☰ Lista
            </button>
          </div>

          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => exportarHistoricoPDF(filtradas.map(montarLinhaHistorico))}
                disabled={filtradas.length === 0}
                className={`${botaoSecundarioCls} shadow-sm`}
                title="Exportar relatório em PDF"
              >
                📄 PDF
              </button>
              <button
                type="button"
                onClick={() => exportarHistoricoCSV(filtradas.map(montarLinhaHistorico))}
                disabled={filtradas.length === 0}
                className={`${botaoSecundarioCls} shadow-sm`}
                title="Exportar para Excel (CSV)"
              >
                📊 Excel
              </button>
              <button
                type="button"
                onClick={recarregar}
                disabled={sincronizando}
                className={`${botaoPrimarioCls} disabled:cursor-wait`}
                title="Sincroniza com o CRM agora e recarrega"
              >
                {sincronizando ? "⟳ Sincronizando..." : "↻ Atualizar"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* ─── Phase Tabs ─── */}
      <div className="flex gap-2 flex-wrap mb-5 bg-white border border-brand-border rounded-xl p-2 shadow-sm">
        <button
          type="button"
          onClick={() => setFaseAtiva(null)}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
            faseAtiva === null
              ? "bg-brand-primary text-white shadow-sm"
              : "text-brand-muted hover:bg-brand-bg hover:text-brand-primary"
          }`}
        >
          Todas ({totalClientes})
        </button>
        {FASES_KANBAN.map((fase) => {
          const count = contagemPorFase[fase.id] ?? 0;
          if (count === 0 && faseAtiva !== fase.id) return null;
          return (
            <button
              key={fase.id}
              type="button"
              onClick={() => setFaseAtiva(faseAtiva === fase.id ? null : fase.id)}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                faseAtiva === fase.id
                  ? "text-white shadow-sm"
                  : "hover:opacity-80"
              }`}
              style={{
                backgroundColor: faseAtiva === fase.id ? fase.cor : `${fase.cor}1A`,
                color: faseAtiva === fase.id ? "#fff" : fase.cor,
              }}
            >
              <span>{fase.icon}</span>
              <span>{fase.label}</span>
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                style={{
                  backgroundColor: faseAtiva === fase.id ? "rgba(255,255,255,0.25)" : `${fase.cor}20`,
                  color: faseAtiva === fase.id ? "#fff" : fase.cor,
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ─── Content ─── */}
      {carregando ? (
        <div className="text-brand-muted flex items-center justify-center py-20 font-medium">
          <span className="animate-pulse text-lg">Carregando clientes...</span>
        </div>
      ) : filtradas.length === 0 ? (
        <EmptyState icone="🚀" titulo="Nenhum kickoff encontrado" texto="Ajuste a busca ou os filtros, ou crie um novo kickoff." />
      ) : viewMode === "lista" ? (
        /* ─── LIST VIEW ─── */
        <div className="space-y-2">
          {fasesVisiveis.map((fase) => {
            const lista = clientesPorColuna[fase.id] || [];
            if (lista.length === 0) return null;
            return (
              <div key={fase.id} className="mb-6">
                <div
                  className="flex items-center gap-2 px-4 py-2.5 rounded-t-xl border-b-2"
                  style={{ backgroundColor: `${fase.cor}1F`, borderBottomColor: fase.cor }}
                >
                  <span className="text-base">{fase.icon}</span>
                  <h3 className="font-bold text-sm uppercase tracking-wide m-0" style={{ color: fase.cor }}>
                    {fase.label}
                  </h3>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: `${fase.cor}20`, color: fase.cor }}
                  >
                    {lista.length}
                  </span>
                </div>
                <ul className="list-none m-0 p-0">
                  {lista.map((r) => {
                    const pct = percentualCliente(r);
                    const modulos = r.modulos ?? [];
                    const data = r.criado_em
                      ? new Date(r.criado_em).toLocaleDateString("pt-BR")
                      : "—";
                    return (
                      <li
                        key={r.id}
                        className="bg-white border border-brand-border border-t-0 p-4 hover:bg-blue-50/60 dark:hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-4 flex-wrap last:rounded-b-xl"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              to={`/cliente/${r.id}`}
                              className="font-bold text-sm text-brand-primary truncate hover:underline"
                              title="Abrir detalhes do cliente"
                            >
                              {r.cliente_nome}
                            </Link>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                pct === 100 ? "bg-green-100 text-green-800" : pct > 0 ? "bg-blue-50 text-brand-primary" : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {pct}%
                            </span>
                            {r.pasta_drive && (
                              <a href={r.pasta_drive} target="_blank" rel="noopener noreferrer" className="text-[11px] text-blue-600 hover:underline font-medium" title="Abrir Google Drive">
                                📂 Drive
                              </a>
                            )}
                          </div>
                          <div className="text-[11px] text-brand-muted mt-0.5">Criado em {data}</div>
                          <div className="flex gap-1 flex-wrap mt-1.5">
                            {modulos.map((m) => (
                              <span
                                key={m}
                                className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold"
                                style={{ background: `${MODULO_CORES[m] ?? "#666"}18`, color: MODULO_CORES[m] ?? "#666" }}
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        </div>
                        {!readOnly && (
                        <div className="flex gap-2 items-center flex-wrap justify-end">
                          <select
                            value={r.fase_pipe ?? "kickoff"}
                            onChange={(e) => handleMudarFase(r.id, e.target.value)}
                            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-blue-50/70 text-brand-primary font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary dark:bg-slate-800"
                          >
                            {FASES_KANBAN.map((f) => (
                              <option key={f.id} value={f.id}>{f.icon} {f.label}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={compartilhandoId === r.id}
                            onClick={() => compartilhar(r.id)}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-bg border border-brand-border text-brand-primary hover:bg-brand-primary hover:text-white transition-colors disabled:opacity-60"
                          >
                            {copiadoId === r.id ? "✓ Copiado" : compartilhandoId === r.id ? "..." : "Link"}
                          </button>
                          <Link
                            to={`/handoff/${r.id}`}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-bg border border-brand-border text-brand-primary hover:bg-brand-primary hover:text-white transition-colors"
                          >
                            Handoff
                          </Link>
                          <Link
                            to={`/kickoff/${r.id}`}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-secondary text-white hover:bg-brand-primary transition-colors"
                          >
                            Kickoff
                          </Link>
                          {FASES_MOSTRA_1SUCESSO.has(r.fase_pipe ?? "") && (
                            <Link
                              to={`/handoff-sucesso/${r.id}`}
                              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-violet-50 border border-violet-200 text-violet-700 hover:bg-violet-100 transition-colors"
                            >
                              🔁 Handoff 1º Sucesso
                            </Link>
                          )}
                          {FASES_MOSTRA_1SUCESSO.has(r.fase_pipe ?? "") && (
                            <Link
                              to={`/primeiro-sucesso/${r.id}`}
                              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              🎉 1º Sucesso
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => excluir(r.id, r.cliente_nome)}
                            className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        /* ─── KANBAN BOARD ─── */
        <div className="relative group">
        <BotoesRolarKanban
          scrollEdge={scrollEdge}
          onHoverEsquerda={() => scrollEdge.left && iniciarScroll(-1)}
          onHoverDireita={() => scrollEdge.right && iniciarScroll(1)}
          onSairHover={pararScroll}
          onClickEsquerda={() => saltar(-1)}
          onClickDireita={() => saltar(1)}
        />
        <div
          ref={kanbanRef}
          onScroll={atualizarEdges}
          className="flex gap-4 overflow-x-auto pb-6 pt-1 select-none"
          style={{ minHeight: "550px" }}
        >
          {fasesVisiveis.map((fase) => {
            const lista = clientesPorColuna[fase.id] || [];
            return (
              <div
                key={fase.id}
                className="flex-shrink-0 bg-slate-100/70 dark:bg-white/[0.03] backdrop-blur border border-brand-border rounded-2xl flex flex-col shadow-sm overflow-hidden"
                style={{ width: faseAtiva ? "100%" : "320px", maxWidth: faseAtiva ? "none" : "320px", maxHeight: "720px" }}
              >
                {/* Column Header */}
                <div
                  className="px-4 py-3 flex items-center justify-between border-b-2"
                  style={{ backgroundColor: `${fase.cor}1F`, borderBottomColor: fase.cor }}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{fase.icon}</span>
                    <h3 className="font-bold text-xs uppercase tracking-wider m-0" style={{ color: fase.cor }}>
                      {fase.label}
                    </h3>
                  </div>
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                    style={{ backgroundColor: `${fase.cor}25`, color: fase.cor }}
                  >
                    {lista.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2.5" style={{ backgroundColor: `${fase.cor}12` }}>
                  {lista.length === 0 ? (
                    <div className="text-center text-xs font-medium text-brand-muted py-10 border-2 border-dashed border-brand-border bg-slate-100/60 dark:bg-white/[0.02] rounded-xl">
                      Nenhum cliente
                    </div>
                  ) : (
                    lista.map((r) => {
                      const pct = percentualCliente(r);
                      const modulos = r.modulos ?? [];
                      const data = r.criado_em
                        ? new Date(r.criado_em).toLocaleDateString("pt-BR")
                        : "—";

                      return (
                        <div
                          key={r.id}
                          className="bg-white border border-gray-200/80 rounded-xl p-3.5 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-brand-primary/40 transition-all flex flex-col gap-2"
                        >
                          {/* Name and pct */}
                          <div className="flex items-start justify-between gap-1.5">
                            <Link
                              to={`/cliente/${r.id}`}
                              className="font-bold text-[13px] text-brand-primary leading-snug line-clamp-2 hover:underline"
                              title="Abrir detalhes do cliente"
                            >
                              {r.cliente_nome}
                            </Link>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap ${
                                pct === 100 ? "bg-emerald-100 text-emerald-800" : pct > 0 ? "bg-blue-50 text-brand-primary" : "bg-gray-100 text-gray-400"
                              }`}
                            >
                              {pct}%
                            </span>
                          </div>

                          {/* Progress bar */}
                          <ProgressBar pct={pct} />

                          {/* Drive link */}
                          {r.pasta_drive && (
                            <a
                              href={r.pasta_drive}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 font-semibold"
                            >
                              📂 Pasta do Drive
                            </a>
                          )}

                          {/* Metadata + Tags */}
                          <div className="flex items-center justify-between">
                            <div className="text-[10px] text-brand-muted/70">{data}</div>
                            <div className="flex gap-1 flex-wrap justify-end">
                              {modulos.map((m) => (
                                <span
                                  key={m}
                                  className="text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider"
                                  style={{ background: `${MODULO_CORES[m] ?? "#666"}15`, color: MODULO_CORES[m] ?? "#666" }}
                                >
                                  {m.substring(0, 4)}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Divider + Actions */}
                          {!readOnly && (
                          <div className="border-t border-gray-100 pt-2 flex flex-col gap-1.5">
                            {/* Phase switcher */}
                            <select
                              value={r.fase_pipe ?? "kickoff"}
                              onChange={(e) => handleMudarFase(r.id, e.target.value)}
                              className="text-[11px] border border-slate-300 rounded-md px-1.5 py-1 bg-blue-50/70 text-brand-primary font-medium focus:outline-none focus:border-brand-primary w-full focus:bg-white focus:ring-2 focus:ring-[#2d7dd2]/25 dark:bg-slate-800"
                            >
                              {FASES_KANBAN.map((f) => (
                                <option key={f.id} value={f.id}>{f.icon} {f.label}</option>
                              ))}
                            </select>

                            {/* Buttons row */}
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                disabled={compartilhandoId === r.id}
                                onClick={() => compartilhar(r.id)}
                                className="flex-1 px-2 py-1.5 rounded-md bg-gray-50 hover:bg-brand-primary/10 border border-gray-200 text-brand-primary text-center text-[11px] font-semibold transition-colors disabled:opacity-60"
                                title="Copiar link"
                              >
                                {copiadoId === r.id ? "✓" : "🔗"}
                              </button>
                              <Link
                                to={`/handoff/${r.id}`}
                                className="flex-1 px-2 py-1.5 rounded-md bg-slate-50 hover:bg-slate-200 border border-slate-200 text-slate-600 text-center text-[11px] font-semibold transition-colors"
                              >
                                📝 Handoff
                              </Link>
                              <Link
                                to={`/kickoff/${r.id}`}
                                className="flex-1 px-2 py-1.5 rounded-md bg-brand-primary/5 hover:bg-brand-primary/15 border border-brand-primary/20 text-brand-primary text-center text-[11px] font-semibold transition-colors"
                              >
                                🚀 Kickoff
                              </Link>
                              <button
                                type="button"
                                onClick={() => excluir(r.id, r.cliente_nome)}
                                className="px-2 py-1.5 rounded-md bg-red-50 hover:bg-red-100 border border-red-200 text-red-500 text-[11px] transition-colors"
                                title="Excluir"
                              >
                                🗑
                              </button>
                            </div>
                            {FASES_MOSTRA_1SUCESSO.has(r.fase_pipe ?? "") && (
                              <Link
                                to={`/handoff-sucesso/${r.id}`}
                                className="block px-2 py-1.5 rounded-md bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 text-center text-[11px] font-semibold transition-colors"
                              >
                                🔁 Handoff 1º Sucesso
                              </Link>
                            )}
                            {FASES_MOSTRA_1SUCESSO.has(r.fase_pipe ?? "") && (
                              <Link
                                to={`/primeiro-sucesso/${r.id}`}
                                className="block px-2 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-center text-[11px] font-semibold transition-colors"
                              >
                                🎉 1º Sucesso
                              </Link>
                            )}
                          </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      )}
    </div>
  );
}
