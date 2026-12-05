import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Assinatura } from "../components/Assinatura";
import { Toast } from "../components/Toast";
import { supabase } from "../lib/supabase";
import {
  ETAPAS_CHECKLIST,
  ETAPAS_COM_CRITERIO,
  etapaOpcional,
  progressoEtapa,
} from "../lib/checklist";
import {
  exportarChecklistDOCX,
  exportarChecklistPDF,
} from "../lib/checklistExport";
import type {
  EtapaChecklist,
  ItemChecklist,
  Resposta,
  RespostasChecklist,
} from "../lib/checklist";
import { PageHero } from "../components/ui/PageHero";
import { StatCard } from "../components/ui/StatCard";
import { registrarAtividade } from "../lib/atividade";
import { botaoPrimarioCls, botaoSecundarioCls } from "../components/ui/estilos";

interface ClienteOpcao {
  id: string;
  cliente_nome: string;
}

// ─────────── UI ───────────

function BotaoResposta({
  ativo,
  cor,
  onClick,
  children,
}: {
  ativo: boolean;
  cor: "sim" | "nao" | "analise";
  onClick: () => void;
  children: React.ReactNode;
}) {
  const base =
    "px-3 py-1 rounded-md text-xs font-bold border transition-colors select-none";
  const estilo = ativo
    ? cor === "sim"
      ? "bg-emerald-600 border-emerald-600 text-white"
      : cor === "nao"
        ? "bg-red-500 border-red-500 text-white"
        : "bg-orange-500 border-orange-500 text-white"
    : "bg-blue-50/70 hover:bg-blue-50 dark:bg-transparent border-brand-border text-brand-muted hover:border-brand-primary";
  return (
    <button type="button" onClick={onClick} className={`${base} ${estilo}`}>
      {children}
    </button>
  );
}

function LinhaItem({
  item,
  resposta,
  onResponder,
  destacarEssencial,
}: {
  item: ItemChecklist;
  resposta: Resposta | undefined;
  onResponder: (r: Resposta) => void;
  destacarEssencial?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 border rounded-lg px-3 py-2 ${
        destacarEssencial && !item.opcional
          ? "border-orange-200 bg-orange-50 dark:bg-orange-500/10 dark:border-orange-500/20"
          : "border-brand-border bg-slate-100/60 dark:bg-white/[0.03]"
      }`}
    >
      <span className="text-sm leading-snug">
        {item.label}
        {item.opcional && (
          <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-brand-muted bg-brand-bg dark:bg-white/10 rounded px-1.5 py-0.5">
            opcional
          </span>
        )}
      </span>
      <div className="flex gap-1.5 shrink-0">
        <BotaoResposta
          ativo={resposta === "sim"}
          cor="sim"
          onClick={() => onResponder("sim")}
        >
          Sim
        </BotaoResposta>
        <BotaoResposta
          ativo={resposta === "nao"}
          cor="nao"
          onClick={() => onResponder("nao")}
        >
          Não
        </BotaoResposta>
        <BotaoResposta
          ativo={resposta === "analise"}
          cor="analise"
          onClick={() => onResponder("analise")}
        >
          Em análise
        </BotaoResposta>
      </div>
    </div>
  );
}

function CardEtapa({
  etapa,
  respostas,
  onResponder,
}: {
  etapa: EtapaChecklist;
  respostas: RespostasChecklist;
  onResponder: (itemId: string, r: Resposta) => void;
}) {
  const prog = progressoEtapa(etapa, respostas);
  // Etapa só com itens opcionais (Momento final): mostra quantos foram feitos, sem critério.
  const opcional = etapaOpcional(etapa);
  const feitos = etapa.itens.filter((i) => respostas[i.id] === "sim").length;
  const pct = opcional
    ? Math.round((feitos / etapa.itens.length) * 100)
    : prog.essenciaisTotal
      ? Math.round((prog.essenciaisSim / prog.essenciaisTotal) * 100)
      : 0;

  // Agrupa itens por subgrupo, preservando a ordem.
  const grupos = useMemo(() => {
    const mapa = new Map<string, ItemChecklist[]>();
    for (const it of etapa.itens) {
      const g = it.grupo ?? "";
      if (!mapa.has(g)) mapa.set(g, []);
      mapa.get(g)!.push(it);
    }
    return Array.from(mapa.entries());
  }, [etapa]);

  return (
    <section className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-5 md:p-6">
      <div className="flex items-center justify-between gap-3 mb-1 flex-wrap">
        <h2 className="text-xl font-extrabold m-0 text-brand-primary">
          {etapa.emoji} {etapa.titulo}
        </h2>
        <span
          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
            prog.criterioAtingido
              ? "bg-emerald-600 text-white"
              : "bg-brand-bg dark:bg-white/10 text-brand-muted"
          }`}
        >
          {opcional
            ? `Etapa opcional · ${feitos}/${etapa.itens.length} feitos`
            : prog.criterioAtingido
              ? "✓ Critério atingido"
              : `${prog.essenciaisSim}/${prog.essenciaisTotal} essenciais`}
        </span>
      </div>

      {/* Barra de progresso (itens essenciais) */}
      <div className="h-2 rounded-full bg-brand-bg dark:bg-white/10 overflow-hidden mb-4">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            prog.criterioAtingido ? "bg-emerald-500" : "bg-brand-primary"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="space-y-4">
        {grupos.map(([nomeGrupo, itens]) => (
          <div key={nomeGrupo}>
            {nomeGrupo && (
              <h3 className="text-xs font-bold text-brand-muted uppercase tracking-wide mb-2">
                {nomeGrupo}
              </h3>
            )}
            <div className="space-y-2">
              {itens.map((it) => (
                <LinhaItem
                  key={it.id}
                  item={it}
                  resposta={respostas[it.id]}
                  onResponder={(r) => onResponder(it.id, r)}
                  destacarEssencial={etapa.id === "implementacao"}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl bg-brand-primary/5 border-l-4 border-brand-primary px-4 py-3">
        <p className="text-sm m-0">
          <span className="font-bold text-brand-primary">
            ➡️ Critério de Avanço:
          </span>{" "}
          {etapa.criterio}
        </p>
      </div>
    </section>
  );
}

// ─────────── Página ───────────

export function Checklist() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [respostas, setRespostas] = useState<RespostasChecklist>({});
  const [clienteNome, setClienteNome] = useState("");
  const [pastaDrive, setPastaDrive] = useState("");
  const [opcoes, setOpcoes] = useState<ClienteOpcao[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [gerando, setGerando] = useState<"pdf" | "docx" | null>(null);
  const [toast, setToast] = useState<{ msg: string; tipo: "ok" | "erro" } | null>(
    null,
  );
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    supabase
      .from("kickoffs")
      .select("id, cliente_nome")
      .order("criado_em", { ascending: false })
      .then(({ data }) => setOpcoes((data ?? []) as ClienteOpcao[]));
  }, []);

  useEffect(() => {
    if (!id || loadedFor.current === id) return;
    loadedFor.current = id;
    setCarregando(true);
    supabase
      .from("kickoffs")
      .select("cliente_nome, checklist_validacao, pasta_drive")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        setCarregando(false);
        if (error || !data) {
          setToast({ msg: "Erro ao carregar cliente.", tipo: "erro" });
          return;
        }
        setClienteNome(data.cliente_nome ?? "");
        setPastaDrive(data.pasta_drive ?? "");
        setRespostas((data.checklist_validacao ?? {}) as RespostasChecklist);
      });
  }, [id]);

  const responder = (itemId: string, r: Resposta) => {
    setRespostas((prev) => {
      // Clicar de novo na mesma resposta limpa (volta a "não respondido").
      if (prev[itemId] === r) {
        const resto = { ...prev };
        delete resto[itemId];
        return resto;
      }
      return { ...prev, [itemId]: r };
    });
  };

  const salvar = async () => {
    if (!id) {
      setToast({ msg: "Selecione um cliente primeiro.", tipo: "erro" });
      return;
    }
    setSalvando(true);
    const { error } = await supabase
      .from("kickoffs")
      .update({
        checklist_validacao: respostas,
        pasta_drive: pastaDrive.trim() || null,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", id);
    setSalvando(false);
    if (!error) registrarAtividade("salvar", { entidade: "kickoffs", entidade_id: id, detalhes: { tela: "checklist" } });
    setToast(
      error
        ? { msg: error.message, tipo: "erro" }
        : { msg: "Checklist salva.", tipo: "ok" },
    );
  };

  const normalizarLink = (l: string) =>
    /^https?:\/\//i.test(l) ? l : `https://${l}`;

  const abrirDrive = () => {
    if (!pastaDrive.trim()) return;
    window.open(normalizarLink(pastaDrive.trim()), "_blank", "noopener,noreferrer");
  };

  const gerarPDF = async () => {
    setGerando("pdf");
    try {
      await exportarChecklistPDF(clienteNome, respostas, pastaDrive);
      registrarAtividade("export.pdf", { entidade: "kickoffs", entidade_id: id ?? undefined, detalhes: { tela: "checklist" } });
    } catch {
      setToast({ msg: "Erro ao gerar PDF.", tipo: "erro" });
    } finally {
      setGerando(null);
    }
  };

  const gerarDOCX = async () => {
    setGerando("docx");
    try {
      await exportarChecklistDOCX(clienteNome, respostas, pastaDrive);
      registrarAtividade("export.docx", { entidade: "kickoffs", entidade_id: id ?? undefined, detalhes: { tela: "checklist" } });
    } catch {
      setToast({ msg: "Erro ao gerar DOCX.", tipo: "erro" });
    } finally {
      setGerando(null);
    }
  };

  const etapasAtingidas = ETAPAS_COM_CRITERIO.filter(
    (e) => progressoEtapa(e, respostas).criterioAtingido,
  ).length;

  return (
    <div className="landing-bg grain min-h-screen flex flex-col">

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 py-4 space-y-4">
        <PageHero
          compacto
          eyebrow="● Checklist de validação"
          titulo={clienteNome || "Selecione um cliente"}
          subtitulo="Critérios de cada etapa para confirmar que a implementação está pronta."
          acoes={
            clienteNome ? (
              <div className="w-44">
                <StatCard
                  tom="vidro"
                  label="Etapas atingidas"
                  valor={`${etapasAtingidas}/${ETAPAS_COM_CRITERIO.length}`}
                />
              </div>
            ) : undefined
          }
        />
        {/* Barra de controle: seletor de cliente + salvar */}
        <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4 flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[220px]">
            <span className="block text-[11px] font-semibold text-brand-muted mb-1 uppercase tracking-wide">
              Cliente
            </span>
            <select
              value={id ?? ""}
              onChange={(e) =>
                navigate(
                  e.target.value
                    ? `/checklist/${e.target.value}`
                    : "/checklist",
                )
              }
              className="w-full border border-slate-300 rounded-md px-2 py-2 bg-blue-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary dark:bg-slate-800"
            >
              <option value="">Selecione um cliente…</option>
              {opcoes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.cliente_nome}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={salvar}
            disabled={salvando || !id}
            className={botaoPrimarioCls}
          >
            {salvando ? "Salvando…" : "Salvar"}
          </button>

          {/* Pasta do cliente no Drive */}
          {id && (
            <label className="w-full block">
              <span className="block text-[11px] font-semibold text-brand-muted mb-1 uppercase tracking-wide">
                Pasta do cliente no Drive
              </span>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={pastaDrive}
                  onChange={(e) => setPastaDrive(e.target.value)}
                  placeholder="Cole aqui o link da pasta do Drive…"
                  className="flex-1 min-w-0 border border-slate-300 rounded-md px-2 py-2 bg-blue-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={abrirDrive}
                  disabled={!pastaDrive.trim()}
                  title="Abrir a pasta do Drive em outra aba"
                  className={`${botaoSecundarioCls} whitespace-nowrap`}
                >
                  📁 Abrir pasta
                </button>
              </div>
            </label>
          )}
        </div>

        {carregando && (
          <p className="text-center text-brand-muted text-sm">Carregando…</p>
        )}

        {!id && (
          <p className="text-center text-brand-muted text-sm py-8">
            Selecione um cliente para preencher a checklist de validação por
            etapa.
          </p>
        )}

        {id &&
          ETAPAS_CHECKLIST.map((etapa) => (
            <CardEtapa
              key={etapa.id}
              etapa={etapa}
              respostas={respostas}
              onResponder={responder}
            />
          ))}

        {id && (
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl shadow-card p-4 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={gerarDOCX}
              disabled={gerando !== null}
              className={botaoSecundarioCls}
            >
              {gerando === "docx" ? "Gerando…" : "📝 Extrair DOCX"}
            </button>
            <button
              type="button"
              onClick={gerarPDF}
              disabled={gerando !== null}
              className={botaoSecundarioCls}
            >
              {gerando === "pdf" ? "Gerando…" : "📄 Extrair PDF"}
            </button>
            <button
              type="button"
              onClick={salvar}
              disabled={salvando || !id}
              className={botaoPrimarioCls}
            >
              {salvando ? "Salvando…" : "Salvar"}
            </button>
          </div>
        )}
      </main>

      <Assinatura />

      {toast && (
        <Toast msg={toast.msg} tipo={toast.tipo} onClose={() => setToast(null)} />
      )}
    </div>
  );
}
