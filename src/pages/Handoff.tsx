import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { HandoffForm } from "../components/HandoffForm";
import { Toast } from "../components/Toast";
import { Assinatura } from "../components/Assinatura";
import { useKickoff } from "../hooks/useKickoff";
import { supabase } from "../lib/supabase";
import { exportarHandoffPDF, exportarHandoffDOCX } from "../lib/handoffExport";
import { reloadOnChunkError } from "../lib/lazyReload";
import { PageHero } from "../components/ui/PageHero";
import { registrarAtividade } from "../lib/atividade";
import { botaoAvancarCls, botaoPrimarioCls, botaoSecundarioCls, cardCls } from "../components/ui/estilos";

export function Handoff() {
  const hook = useKickoff();
  const { id } = useParams();
  const navigate = useNavigate();
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!id) return;
    if (loadedFor.current === id) return;
    if (hook.dadosCliente.id === id) {
      loadedFor.current = id;
      return;
    }
    loadedFor.current = id;
    hook.carregar(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const salvar = async () => {
    const savedId = await hook.salvar();
    if (savedId) registrarAtividade("salvar", { entidade: "kickoffs", entidade_id: savedId, detalhes: { tela: "handoff" } });
    if (savedId && !id) {
      navigate(`/handoff/${savedId}`, { replace: true });
    }
  };

  const avancarParaKickoff = async () => {
    const anotacoes = hook.dadosCliente.handoff.anotacoesEstrategicas.trim();
    const notasAtuais = hook.dadosCliente.notas.trim();
    const notasMescladas =
      anotacoes && !notasAtuais.includes(anotacoes)
        ? notasAtuais
          ? `${notasAtuais}\n\n[Handoff] ${anotacoes}`
          : `[Handoff] ${anotacoes}`
        : null;
    if (notasMescladas) {
      hook.updateCliente("notas", notasMescladas);
    }

    const camposObs = [
      {
        label: "Observações fiscais e tributárias",
        valor: hook.dadosCliente.handoff.obsFiscal.trim(),
      },
      {
        label: "Funcionalidade específica solicitada",
        valor: hook.dadosCliente.handoff.funcionalidadeEspecifica.trim(),
      },
      {
        label: "Origem dos dados para importação",
        valor: hook.dadosCliente.handoff.origemDadosImportacao.trim(),
      },
      {
        label: "Observações de produção",
        valor: hook.dadosCliente.handoff.obsProducao.trim(),
      },
    ].filter((c) => c.valor);
    const blocoObs = camposObs.length
      ? camposObs.map((c) => `${c.label}: ${c.valor}`).join("\n")
      : "";
    const observacaoAtual = hook.dadosCliente.observacaoKickoff.trim();
    const observacaoMesclada =
      blocoObs && !observacaoAtual.includes(blocoObs)
        ? observacaoAtual
          ? `${observacaoAtual}\n\n[Handoff] ${blocoObs}`
          : `[Handoff] ${blocoObs}`
        : null;
    if (observacaoMesclada) {
      hook.updateCliente("observacaoKickoff", observacaoMesclada);
    }

    const savedId = await hook.salvar();
    if (!savedId) return;
    // Atualiza fase_pipe e, se preciso, as notas/observações mescladas
    // diretamente no banco: o estado do hook ainda não refletiu as mudanças
    // acima quando hook.salvar() rodou (setState é assíncrono), então
    // salvar() teria persistido os valores antigos.
    await supabase
      .from("kickoffs")
      .update({
        fase_pipe: "kickoff",
        atualizado_em: new Date().toISOString(),
        ...(notasMescladas ? { notas: notasMescladas } : {}),
        ...(observacaoMesclada ? { observacao_kickoff: observacaoMesclada } : {}),
      })
      .eq("id", savedId);
    navigate(`/kickoff/${savedId}`);
  };

  const gerarPDF = async () => {
    if (!hook.dadosCliente.nome.trim()) {
      hook.setToast({ msg: "Informe o nome do cliente.", tipo: "erro" });
      return;
    }
    try {
      await exportarHandoffPDF(hook.dadosCliente);
      registrarAtividade("export.pdf", { entidade: "kickoffs", entidade_id: hook.dadosCliente.id ?? undefined, detalhes: { tela: "handoff" } });
    } catch (e) {
      console.error("Falha ao gerar PDF do handoff:", e);
      if (reloadOnChunkError(e)) return;
      hook.setToast({ msg: "Erro ao gerar PDF.", tipo: "erro" });
    }
  };

  const gerarDOCX = async () => {
    if (!hook.dadosCliente.nome.trim()) {
      hook.setToast({ msg: "Informe o nome do cliente.", tipo: "erro" });
      return;
    }
    try {
      await exportarHandoffDOCX(hook.dadosCliente);
      registrarAtividade("export.docx", { entidade: "kickoffs", entidade_id: hook.dadosCliente.id ?? undefined, detalhes: { tela: "handoff" } });
    } catch (e) {
      console.error("Falha ao gerar DOCX do handoff:", e);
      if (reloadOnChunkError(e)) return;
      hook.setToast({ msg: "Erro ao gerar DOCX.", tipo: "erro" });
    }
  };

  return (
    <div className="landing-bg grain min-h-screen flex flex-col">

      <main className="relative z-10 flex-1 max-w-4xl w-full mx-auto px-4 py-4 space-y-5">
        <PageHero
          compacto
          eyebrow="● Handoff · Vendas → Onboarding"
          titulo={hook.dadosCliente.nome || "Novo cliente"}
          subtitulo="Tudo o que o time comercial levantou, antes do kickoff."
        />

        <HandoffForm hook={hook} />

        <section
          aria-label="Ações do handoff"
          className={`${cardCls} rounded-3xl p-5 md:p-6 space-y-4`}
        >
          <div className="flex flex-wrap gap-3 items-center">
            <button
              type="button"
              onClick={salvar}
              disabled={hook.salvando}
              className={botaoPrimarioCls}
            >
              {hook.salvando ? "Salvando..." : "Salvar Handoff"}
            </button>
            <button
              type="button"
              onClick={avancarParaKickoff}
              disabled={hook.salvando}
              className={botaoAvancarCls}
            >
              Avançar para Kickoff <span aria-hidden="true">→</span>
            </button>
            <span className="w-px h-8 bg-brand-border mx-1 hidden sm:inline-block" aria-hidden="true" />
            <button type="button" onClick={gerarPDF} className={botaoSecundarioCls}>
              <span aria-hidden="true">📄</span> Gerar PDF
            </button>
            <button type="button" onClick={gerarDOCX} className={botaoSecundarioCls}>
              <span aria-hidden="true">📝</span> Gerar DOCX
            </button>
          </div>
          {hook.dadosCliente.id && (
            <p className="text-xs text-brand-muted m-0 pt-3 border-t border-brand-border/60">
              ID: {hook.dadosCliente.id} · Fase atual:{" "}
              <span className="font-semibold">{hook.dadosCliente.fasePipe}</span>
            </p>
          )}
        </section>
      </main>

      <Assinatura />

      {hook.toast && (
        <Toast
          msg={hook.toast.msg}
          tipo={hook.toast.tipo}
          onClose={() => hook.setToast(null)}
        />
      )}
    </div>
  );
}
