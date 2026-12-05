import { useState } from "react";
import { useSharedLink } from "../hooks/useSharedLink";
import { montarMensagemComLink } from "../lib/progresso";

interface Props {
  kickoffId: string;
  setToast: (t: { msg: string; tipo: "ok" | "erro" } | null) => void;
  /** Texto que vai junto com o link (Copiar mensagem + link / WhatsApp). */
  mensagem?: string;
}

function buildUrl(token: string): string {
  return `${window.location.origin}/view/${encodeURIComponent(token)}`;
}

function formatarData(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("pt-BR");
  } catch {
    return iso;
  }
}

export function CompartilharLink({ kickoffId, setToast, mensagem }: Props) {
  const { link, carregando, erro, gerar, alternarAtivo, revogarEGerarNovo } =
    useSharedLink(kickoffId);
  const [confirmandoNovo, setConfirmandoNovo] = useState(false);

  const url = link ? buildUrl(link.token) : "";

  const copiar = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setToast({ msg: "Link copiado para o clipboard.", tipo: "ok" });
    } catch {
      setToast({ msg: "Não foi possível copiar o link.", tipo: "erro" });
    }
  };

  const textoCompleto = url ? montarMensagemComLink(mensagem ?? "", url) : "";
  const temMensagem = !!mensagem?.trim();

  const copiarComMensagem = async () => {
    if (!textoCompleto) return;
    try {
      await navigator.clipboard.writeText(textoCompleto);
      setToast({ msg: "Mensagem e link copiados.", tipo: "ok" });
    } catch {
      setToast({ msg: "Não foi possível copiar.", tipo: "erro" });
    }
  };

  const onGerar = async () => {
    const novo = await gerar();
    if (novo) setToast({ msg: "Link gerado.", tipo: "ok" });
  };

  const onTrocar = async () => {
    setConfirmandoNovo(false);
    const novo = await revogarEGerarNovo();
    if (novo) setToast({ msg: "Novo link gerado e antigo revogado.", tipo: "ok" });
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0426a1] to-[#1e4fd8] text-white flex items-center justify-center shrink-0" aria-hidden="true">🔗</span>
        <div className="min-w-0">
          <h3 className="text-sm font-extrabold text-brand-primary dark:text-white m-0">
            Compartilhar visualização
          </h3>
          <p className="text-[11px] text-brand-muted m-0">
            Link só leitura para o cliente acompanhar o plano.
          </p>
        </div>
        {link && (
          <span className={`ml-auto shrink-0 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${link.ativo ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200" : "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`}>
            {link.ativo ? "● ativo" : "○ desativado"}
          </span>
        )}
      </div>

      {erro && <p className="text-xs text-red-600 mb-2">{erro}</p>}

      {!link ? (
        <button
          type="button"
          onClick={onGerar}
          disabled={carregando}
          className="w-full px-3 py-2.5 rounded-xl text-sm font-bold border-2 border-dashed border-brand-primary/40 text-brand-primary dark:text-white hover:bg-brand-primary hover:text-white hover:border-brand-primary disabled:opacity-60 transition-colors"
        >
          {carregando ? "Gerando..." : "Gerar link de compartilhamento"}
        </button>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-0 rounded-xl border border-brand-border overflow-hidden focus-within:ring-2 focus-within:ring-brand-primary/40">
            <input
              type="text"
              readOnly
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-brand-bg dark:bg-white/[0.04] outline-none focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2d7dd2]/25 focus:border-brand-primary"
              aria-label="Link de compartilhamento"
            />
            <button
              type="button"
              onClick={copiar}
              className="px-4 py-2 text-xs font-bold bg-brand-primary text-white hover:bg-brand-secondary"
            >
              📋 Copiar
            </button>
          </div>

          {mensagem !== undefined && link.ativo && (
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={copiarComMensagem}
                disabled={!temMensagem}
                title={temMensagem ? undefined : "Escreva a mensagem acima para enviar junto com o link"}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border border-brand-primary/30 text-brand-primary dark:text-sky-200 hover:bg-brand-primary/10 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                📝 Copiar mensagem + link
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(textoCompleto)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#25D366] text-white hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]/50"
              >
                💬 Enviar pelo WhatsApp
              </a>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={link.ativo}
                onChange={alternarAtivo}
                disabled={carregando}
                className="accent-brand-primary"
              />
              <span
                className={`font-semibold ${link.ativo ? "text-emerald-700" : "text-brand-muted"}`}
              >
                {link.ativo ? "Ativo" : "Desativado"}
              </span>
            </label>

            {!confirmandoNovo ? (
              <button
                type="button"
                onClick={() => setConfirmandoNovo(true)}
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Gerar novo link (revoga o atual)
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onTrocar}
                  className="text-xs font-semibold px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmandoNovo(false)}
                  className="text-xs font-semibold px-2 py-1 rounded bg-brand-bg text-brand-muted hover:bg-brand-border"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>

          <p className="text-[11px] text-brand-muted">
            Último acesso: {formatarData(link.ultimo_acesso)}
          </p>

          {!link.ativo && (
            <p className="text-[11px] text-amber-700">
              Link desativado. Quem abrir verá &quot;link inválido&quot;.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
