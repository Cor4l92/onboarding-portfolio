import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { UseKickoff } from "../hooks/useKickoff";
import {
  exportarPDF,
  exportarPPTX,
  gerarResumoWhatsApp,
} from "../lib/export";
import { registrarAtividade } from "../lib/atividade";

interface Props {
  hook: UseKickoff;
  /** Rota de destino depois de salvar (padrão /kickoff). */
  rotaBase?: string;
}

export function ExportButtons({ hook, rotaBase = "/kickoff" }: Props) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);

  const onSalvar = async () => {
    setBusy("salvar");
    const id = await hook.salvar();
    if (id) registrarAtividade("salvar", { entidade: "kickoffs", entidade_id: id, detalhes: { tela: "kickoff" } });
    if (id) navigate(`${rotaBase}/${id}`, { replace: true });
    setBusy(null);
  };

  const onPDF = async () => {
    setBusy("pdf");
    try {
      await exportarPDF(
        hook.dadosCliente,
        hook.blocosOrdenados,
        hook.cronograma,
        hook.totalDias,
        hook.goLive,
      );
      registrarAtividade("export.pdf", { entidade: "kickoffs", entidade_id: hook.dadosCliente.id ?? undefined, detalhes: { tela: "kickoff" } });
      hook.setToast({ msg: "PDF gerado.", tipo: "ok" });
    } catch (err) {
      hook.setToast({
        msg: err instanceof Error ? err.message : "Erro no PDF.",
        tipo: "erro",
      });
    }
    setBusy(null);
  };

  const onPPTX = async () => {
    setBusy("pptx");
    try {
      await exportarPPTX(
        hook.dadosCliente,
        hook.blocosOrdenados,
        hook.cronograma,
      );
      registrarAtividade("export.pptx", { entidade: "kickoffs", entidade_id: hook.dadosCliente.id ?? undefined, detalhes: { tela: "kickoff" } });
      hook.setToast({ msg: "PowerPoint gerado.", tipo: "ok" });
    } catch (err) {
      hook.setToast({
        msg: err instanceof Error ? err.message : "Erro no PPTX.",
        tipo: "erro",
      });
    }
    setBusy(null);
  };

  const onWhats = async () => {
    setBusy("whats");
    try {
      const texto = gerarResumoWhatsApp(
        hook.dadosCliente,
        hook.cronograma,
        hook.totalDias,
      );
      await navigator.clipboard.writeText(texto);
      hook.setToast({ msg: "Resumo copiado para o clipboard.", tipo: "ok" });
    } catch (err) {
      hook.setToast({
        msg: err instanceof Error ? err.message : "Não foi possível copiar.",
        tipo: "erro",
      });
    }
    setBusy(null);
  };

  const sec =
    "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-brand-border bg-white dark:bg-white/[0.06] text-slate-700 dark:text-slate-100 hover:border-brand-primary hover:text-brand-primary dark:hover:text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onSalvar}
        disabled={busy === "salvar" || hook.salvando}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-[#0426a1] to-[#1e4fd8] shadow-card hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span aria-hidden="true">💾</span>
        {busy === "salvar" ? "Salvando..." : "Salvar kickoff"}
      </button>
      <span className="hidden sm:block w-px h-7 bg-brand-border mx-1" aria-hidden="true" />
      <button type="button" onClick={onPDF} disabled={busy === "pdf"} className={sec}>
        <span aria-hidden="true">📄</span>
        {busy === "pdf" ? "Gerando..." : "Exportar PDF"}
      </button>
      <button type="button" onClick={onPPTX} disabled={busy === "pptx"} className={sec}>
        <span aria-hidden="true">📊</span>
        {busy === "pptx" ? "Gerando..." : "Exportar PowerPoint"}
      </button>
      <button type="button" onClick={onWhats} disabled={busy === "whats"} className={sec}>
        <span aria-hidden="true">💬</span>
        {busy === "whats" ? "Copiando..." : "Copiar resumo WhatsApp"}
      </button>
    </div>
  );
}
