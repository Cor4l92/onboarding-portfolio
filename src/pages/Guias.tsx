import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { PageHero } from "../components/ui/PageHero";
import { EmptyState } from "../components/ui/SectionCard";
import { Toast } from "../components/Toast";
import {
  botaoPrimarioCls,
  botaoSecundarioCls,
  caixaCls,
  campoCls,
  campoMenorCls,
  cardCls,
  rotuloCls,
} from "../components/ui/estilos";
import {
  baixarGuia,
  CATEGORIAS_GUIAS,
  formatarTamanho,
  type Guia,
  obterUrlAssinadaGuia,
  sanitizarNomeArquivo,
  slugify,
} from "../lib/guias";

const LIMITE_TAMANHO_BYTES = 10 * 1024 * 1024; // 10 MB

function normaliza(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function formatarData(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export function Guias() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";

  const [guias, setGuias] = useState<Guia[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("");

  const [toast, setToast] = useState<{ msg: string; tipo: "ok" | "erro" } | null>(null);

  // Modal de envio / edição
  const [modalAberto, setModalAberto] = useState(false);
  const [guiaEmEdicao, setGuiaEmEdicao] = useState<Guia | null>(null);
  const [formTitulo, setFormTitulo] = useState("");
  const [formCategoria, setFormCategoria] = useState<string>(CATEGORIAS_GUIAS[0]);
  const [formDescricao, setFormDescricao] = useState("");
  const [formArquivo, setFormArquivo] = useState<File | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);

  // Ações de download/visualização em andamento por ID
  const [carregandoAcao, setCarregandoAcao] = useState<string | null>(null);

  const buscarGuias = useCallback(async () => {
    const { data, error } = await supabase
      .from("guias")
      .select("*")
      .order("titulo", { ascending: true });

    if (error) throw error;
    return (data as Guia[]) || [];
  }, []);

  const recarregarGuias = useCallback(async () => {
    try {
      setCarregando(true);
      const dados = await buscarGuias();
      setGuias(dados);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao carregar a lista de guias.";
      setToast({ msg, tipo: "erro" });
    } finally {
      setCarregando(false);
    }
  }, [buscarGuias]);

  useEffect(() => {
    let ativo = true;
    buscarGuias()
      .then((dados) => {
        if (ativo) setGuias(dados);
      })
      .catch((err) => {
        if (ativo) {
          const msg = err instanceof Error ? err.message : "Erro ao carregar a lista de guias.";
          setToast({ msg, tipo: "erro" });
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [buscarGuias]);

  const abrirModalNovo = () => {
    setGuiaEmEdicao(null);
    setFormTitulo("");
    setFormCategoria(CATEGORIAS_GUIAS[0]);
    setFormDescricao("");
    setFormArquivo(null);
    setErroForm(null);
    setModalAberto(true);
  };

  const abrirModalEdicao = (guia: Guia) => {
    setGuiaEmEdicao(guia);
    setFormTitulo(guia.titulo);
    setFormCategoria(guia.categoria);
    setFormDescricao(guia.descricao);
    setFormArquivo(null);
    setErroForm(null);
    setModalAberto(true);
  };

  const fecharModal = (forcar = false) => {
    if (salvando && !forcar) return;
    setModalAberto(false);
    setGuiaEmEdicao(null);
    setFormArquivo(null);
    setErroForm(null);
  };

  const handleVisualizar = async (guia: Guia) => {
    try {
      setCarregandoAcao(`ver-${guia.id}`);
      const url = await obterUrlAssinadaGuia(guia.arquivo_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao abrir o documento.";
      setToast({ msg, tipo: "erro" });
    } finally {
      setCarregandoAcao(null);
    }
  };

  const handleBaixar = async (guia: Guia) => {
    try {
      setCarregandoAcao(`baixar-${guia.id}`);
      await baixarGuia(guia.arquivo_path, `${guia.titulo}.pdf`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao baixar o documento.";
      setToast({ msg, tipo: "erro" });
    } finally {
      setCarregandoAcao(null);
    }
  };

  const handleAlternarAtivo = async (guia: Guia) => {
    if (!isAdmin) return;
    const novoStatus = !guia.ativo;
    try {
      const { error } = await supabase
        .from("guias")
        .update({
          ativo: novoStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", guia.id);

      if (error) throw error;

      setGuias((prev) =>
        prev.map((g) => (g.id === guia.id ? { ...g, ativo: novoStatus } : g))
      );
      setToast({
        msg: novoStatus ? "Guia reativado com sucesso." : "Guia desativado.",
        tipo: "ok",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao atualizar status do guia.";
      setToast({ msg, tipo: "erro" });
    }
  };

  const gerarSlugUnico = async (titulo: string, idAtual?: string): Promise<string> => {
    const slugBase = slugify(titulo);
    const { data } = await supabase
      .from("guias")
      .select("id, slug")
      .ilike("slug", `${slugBase}%`);

    const ocupados = new Set(
      ((data as Array<{ id: string; slug: string }>) || [])
        .filter((item) => item.id !== idAtual)
        .map((item) => item.slug)
    );

    if (!ocupados.has(slugBase)) return slugBase;

    let contador = 2;
    while (ocupados.has(`${slugBase}-${contador}`)) {
      contador += 1;
    }
    return `${slugBase}-${contador}`;
  };

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    const tituloTratado = formTitulo.trim();
    if (!tituloTratado) {
      setErroForm("Informe o título do guia.");
      setToast({ msg: "Informe o título do guia.", tipo: "erro" });
      return;
    }

    if (!guiaEmEdicao && !formArquivo) {
      setErroForm("Selecione um arquivo PDF para envio.");
      setToast({ msg: "Selecione um arquivo PDF para envio.", tipo: "erro" });
      return;
    }

    if (formArquivo) {
      if (formArquivo.type !== "application/pdf") {
        setErroForm("O arquivo deve estar no formato PDF.");
        setToast({ msg: "O arquivo deve estar no formato PDF.", tipo: "erro" });
        return;
      }
      if (formArquivo.size > LIMITE_TAMANHO_BYTES) {
        setErroForm("O arquivo deve ter no máximo 10 MB.");
        setToast({ msg: "O arquivo deve ter no máximo 10 MB.", tipo: "erro" });
        return;
      }
    }

    setErroForm(null);
    setSalvando(true);

    try {
      if (!guiaEmEdicao) {
        // Novo guia
        if (!formArquivo) throw new Error("Arquivo PDF obrigatório.");

        const id = crypto.randomUUID();
        const slug = await gerarSlugUnico(tituloTratado);
        const nomeSanitizado = sanitizarNomeArquivo(formArquivo.name);
        const path = `${id}/${nomeSanitizado}`;

        // 1. Upload no bucket guias
        const { error: uploadError } = await supabase.storage
          .from("guias")
          .upload(path, formArquivo, {
            contentType: "application/pdf",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Falha no upload do arquivo: ${uploadError.message}`);
        }

        // 2. Insert na tabela guias
        const { error: insertError } = await supabase.from("guias").insert({
          id,
          titulo: tituloTratado,
          slug,
          categoria: formCategoria,
          descricao: formDescricao.trim(),
          arquivo_path: path,
          mime: "application/pdf",
          tamanho_bytes: formArquivo.size,
          ativo: true,
          created_by: profile?.id || null,
        });

        if (insertError) {
          // Desfaz o upload para não deixar arquivo órfão
          await supabase.storage.from("guias").remove([path]);
          throw new Error(`Falha ao registrar guia: ${insertError.message}`);
        }

        setToast({ msg: "Guia enviado com sucesso.", tipo: "ok" });
      } else {
        // Edição de guia existente
        let novoPath = guiaEmEdicao.arquivo_path;
        let novoTamanho = guiaEmEdicao.tamanho_bytes;

        if (formArquivo) {
          const nomeSanitizado = sanitizarNomeArquivo(formArquivo.name);
          novoPath = `${guiaEmEdicao.id}/${nomeSanitizado}`;
          novoTamanho = formArquivo.size;

          const { error: uploadError } = await supabase.storage
            .from("guias")
            .upload(novoPath, formArquivo, {
              contentType: "application/pdf",
              upsert: true,
            });

          if (uploadError) {
            throw new Error(`Falha no upload do novo arquivo: ${uploadError.message}`);
          }

          if (novoPath !== guiaEmEdicao.arquivo_path) {
            await supabase.storage.from("guias").remove([guiaEmEdicao.arquivo_path]);
          }
        }

        const updateData: Record<string, unknown> = {
          titulo: tituloTratado,
          categoria: formCategoria,
          descricao: formDescricao.trim(),
          arquivo_path: novoPath,
          tamanho_bytes: novoTamanho,
          mime: "application/pdf",
          updated_at: new Date().toISOString(),
        };

        const { error: updateError } = await supabase
          .from("guias")
          .update(updateData)
          .eq("id", guiaEmEdicao.id);

        if (updateError) {
          throw new Error(`Falha ao atualizar dados: ${updateError.message}`);
        }

        setToast({ msg: "Guia atualizado com sucesso.", tipo: "ok" });
      }

      fecharModal(true);
      await recarregarGuias();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar guia.";
      setErroForm(msg);
      setToast({ msg, tipo: "erro" });
    } finally {
      setSalvando(false);
    }
  };

  const guiasFiltrados = useMemo(() => {
    const termo = normaliza(busca);
    return guias.filter((g) => {
      if (categoriaFiltro && g.categoria !== categoriaFiltro) {
        return false;
      }
      if (!termo) return true;
      const tituloNorm = normaliza(g.titulo);
      const descNorm = normaliza(g.descricao);
      const catNorm = normaliza(g.categoria);
      return (
        tituloNorm.includes(termo) ||
        descNorm.includes(termo) ||
        catNorm.includes(termo)
      );
    });
  }, [guias, busca, categoriaFiltro]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {toast && (
        <div className="relative z-[70]">
          <Toast
            msg={toast.msg}
            tipo={toast.tipo}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <PageHero
        eyebrow="Biblioteca interna"
        titulo="Guias"
        subtitulo="Documentos, manuais e procedimentos em PDF para a equipe. Material restrito ao uso interno, não compartilhado no link do cliente."
        acoes={
          isAdmin ? (
            <button
              type="button"
              onClick={abrirModalNovo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-white text-[#0426a1] hover:bg-sky-50 shadow-sm transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="w-4 h-4"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Enviar guia
            </button>
          ) : null
        }
      />

      {/* Barra de busca e filtros */}
      <div className={`${cardCls} p-4 md:p-5 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between`}>
        <div className="flex-1 relative">
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por título, categoria ou descrição..."
            className={campoMenorCls}
          />
          {busca && (
            <button
              type="button"
              onClick={() => setBusca("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-text text-sm"
              title="Limpar busca"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label htmlFor="filtro-categoria" className="text-xs font-bold uppercase tracking-wide text-brand-muted shrink-0">
            Categoria:
          </label>
          <select
            id="filtro-categoria"
            value={categoriaFiltro}
            onChange={(e) => setCategoriaFiltro(e.target.value)}
            className={`${campoMenorCls} w-auto min-w-[180px]`}
          >
            <option value="">Todas as categorias</option>
            {CATEGORIAS_GUIAS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista de guias */}
      {carregando ? (
        <div className="text-center py-16 text-brand-muted">
          Carregando biblioteca de guias...
        </div>
      ) : guiasFiltrados.length === 0 ? (
        <EmptyState
          icone="📚"
          titulo={guias.length === 0 ? "Nenhum guia cadastrado ainda" : "Nenhum guia nesta busca"}
          texto={
            guias.length === 0
              ? isAdmin
                ? "Utilize o botão 'Enviar guia' acima para publicar o primeiro PDF."
                : "A biblioteca de guias ainda não possui documentos publicados."
              : "Tente alterar os termos de busca ou remover o filtro de categoria."
          }
          acao={
            busca || categoriaFiltro ? (
              <button
                type="button"
                onClick={() => {
                  setBusca("");
                  setCategoriaFiltro("");
                }}
                className={botaoSecundarioCls}
              >
                Limpar filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {guiasFiltrados.map((guia) => {
            const desativado = !guia.ativo;
            const emAcaoVer = carregandoAcao === `ver-${guia.id}`;
            const emAcaoBaixar = carregandoAcao === `baixar-${guia.id}`;

            return (
              <div
                key={guia.id}
                className={`${cardCls} p-5 flex flex-col justify-between transition-all ${
                  desativado ? "opacity-70 border-dashed border-amber-500/40" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#0426a1]/10 text-brand-primary dark:bg-white/[0.08] dark:text-sky-300">
                      {guia.categoria}
                    </span>
                    {desativado && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        Desativado
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-brand-text dark:text-white leading-snug mb-2">
                    {guia.titulo}
                  </h3>

                  {guia.descricao ? (
                    <p className="text-sm text-brand-muted dark:text-slate-300 line-clamp-3 mb-4 leading-relaxed">
                      {guia.descricao}
                    </p>
                  ) : (
                    <p className="text-sm italic text-brand-muted/70 mb-4">
                      Sem descrição informada.
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-brand-border/50 dark:border-white/5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-brand-muted">
                    <span>{formatarTamanho(guia.tamanho_bytes)}</span>
                    <span>Atualizado em {formatarData(guia.updated_at || guia.created_at)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleVisualizar(guia)}
                      disabled={emAcaoVer}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-brand-primary text-white hover:bg-brand-secondary transition-colors disabled:opacity-60"
                      title="Abrir PDF em nova aba com URL assinada temporária"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {emAcaoVer ? "Abrindo..." : "Ver"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBaixar(guia)}
                      disabled={emAcaoBaixar}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-brand-border bg-white/70 dark:bg-white/[0.04] text-brand-text dark:text-white hover:border-brand-primary transition-colors disabled:opacity-60"
                      title="Baixar arquivo PDF assinado"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                      </svg>
                      {emAcaoBaixar ? "Baixando..." : "Baixar"}
                    </button>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-brand-border/40 dark:border-white/5">
                      <button
                        type="button"
                        onClick={() => abrirModalEdicao(guia)}
                        className="text-xs font-medium text-brand-muted hover:text-brand-primary transition-colors px-2 py-1"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAlternarAtivo(guia)}
                        className={`text-xs font-medium px-2 py-1 transition-colors ${
                          desativado
                            ? "text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                            : "text-amber-600 hover:text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {desativado ? "Reativar" : "Desativar"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de envio e edição (só admin) */}
      {modalAberto && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-brand-text dark:text-white">
                {guiaEmEdicao ? "Editar guia" : "Enviar novo guia"}
              </h2>
              <button
                type="button"
                onClick={() => fecharModal()}
                disabled={salvando}
                className="text-brand-muted hover:text-brand-text text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvar} className="space-y-4">
              <div>
                <label htmlFor="modal-titulo" className={rotuloCls}>
                  Título do guia *
                </label>
                <input
                  id="modal-titulo"
                  type="text"
                  required
                  value={formTitulo}
                  onChange={(e) => setFormTitulo(e.target.value)}
                  placeholder="Ex.: Emissão de NF-e no sistema"
                  className={campoCls}
                />
              </div>

              <div>
                <label htmlFor="modal-categoria" className={rotuloCls}>
                  Categoria *
                </label>
                <select
                  id="modal-categoria"
                  required
                  value={formCategoria}
                  onChange={(e) => setFormCategoria(e.target.value)}
                  className={campoCls}
                >
                  {CATEGORIAS_GUIAS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="modal-descricao" className={rotuloCls}>
                  Descrição curta
                </label>
                <textarea
                  id="modal-descricao"
                  rows={4}
                  value={formDescricao}
                  onChange={(e) => setFormDescricao(e.target.value)}
                  placeholder="Instruções gerais, pré-requisitos ou tópicos abordados neste guia..."
                  className={campoCls}
                />
              </div>

              <div className={`${caixaCls} p-4 space-y-2`}>
                <label htmlFor="modal-arquivo" className={rotuloCls}>
                  {guiaEmEdicao ? "Substituir arquivo PDF (opcional)" : "Arquivo PDF *"}
                </label>
                <input
                  id="modal-arquivo"
                  type="file"
                  accept="application/pdf"
                  required={!guiaEmEdicao}
                  onChange={(e) => {
                    const files = e.target.files;
                    setFormArquivo(files && files[0] ? files[0] : null);
                  }}
                  className="w-full text-sm text-brand-muted file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand-primary file:text-white hover:file:bg-brand-secondary cursor-pointer"
                />
                <p className="text-xs text-brand-muted">
                  Formato permitido: apenas PDF. Tamanho máximo: 10 MB.
                </p>
                {guiaEmEdicao && (
                  <p className="text-xs text-brand-primary dark:text-sky-300">
                    Arquivo atual: {guiaEmEdicao.arquivo_path.split("/")[1] || guiaEmEdicao.arquivo_path}
                  </p>
                )}
              </div>

              {erroForm && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-500/10 dark:border-red-500/40 px-3 py-2 text-sm font-medium text-red-700 dark:text-red-300"
                >
                  {erroForm}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-brand-border/40 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => fecharModal()}
                  disabled={salvando}
                  className={botaoSecundarioCls}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className={botaoPrimarioCls}
                >
                  {salvando ? "Salvando..." : guiaEmEdicao ? "Atualizar guia" : "Enviar guia"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
